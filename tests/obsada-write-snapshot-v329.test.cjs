'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.MR_TEST_ROOT||path.resolve(__dirname,'..');
const memory=new Map();
const filename='MrRobot_Obsada_Baza.xlsx';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){for(let i=0;i<200;i++){if(fn())return;await delay(5);}throw Error('Timeout: '+label);}
let pauseNextWrite=null,paused=false,activeWrites=0,maxActiveWrites=0,confirmResult=true,downloads=0,failBackup=false,changeAfterBackup=null;
const notFound=()=>Object.assign(Error('Missing'),{name:'NotFoundError'});
function directory(name){
 return {name,dirs:new Map(),files:new Map(),async requestPermission(){return 'granted'},async queryPermission(){return 'granted'},
 async getDirectoryHandle(n,{create=false}={}){if(!this.dirs.has(n)&&create)this.dirs.set(n,directory(n));if(!this.dirs.has(n))throw notFound();return this.dirs.get(n)},
 async getFileHandle(n,{create=false}={}){
  if(!this.files.has(n)&&create){
   const f={bytes:null,async getFile(){const snapshot=f.bytes;return {arrayBuffer:async()=>snapshot}},async createWritable(){
    if(name==='Backup'&&failBackup)throw Error('Backup unavailable');
    const main=name==='Obsada'&&n===filename;
    if(main){activeWrites++;maxActiveWrites=Math.max(maxActiveWrites,activeWrites);}
    let staged=null;
    return {async write(v){staged=v;if(main&&pauseNextWrite){const gate=pauseNextWrite;pauseNextWrite=null;paused=true;await gate;}},
     async close(){f.bytes=staged;if(main)activeWrites--;if(name==='Backup'&&changeAfterBackup){const cb=changeAfterBackup;changeAfterBackup=null;cb();}},
     async abort(){if(main)activeWrites--;}};
   }};
   this.files.set(n,f);
  }
  if(!this.files.has(n))throw notFound();
  return this.files.get(n);
 }};
}
const top=directory('MrRobot');
const indexedDB={open(){const req={};queueMicrotask(()=>{req.result={close(){},createObjectStore(){},transaction(){const tx={};tx.objectStore=()=>({get(k){const r={result:memory.get(k)};queueMicrotask(()=>r.onsuccess?.());return r;},put(v,k){memory.set(k,v);queueMicrotask(()=>tx.oncomplete?.());return {};}});return tx;}};req.onsuccess?.();});return req;}};
const ctx={console,setTimeout,clearTimeout,setInterval:()=>0,queueMicrotask,Uint8Array,ArrayBuffer,Date,indexedDB,showDirectoryPicker:async()=>top,confirm:()=>confirmResult};
vm.runInNewContext(fs.readFileSync(path.join(root,'js/xlsx.js'),'utf8'),ctx);
ctx.XLSX.writeFile=()=>{downloads++;};
let src=fs.readFileSync(path.join(root,'js/obsada-planner.js'),'utf8');
src=src.replace('return {workerExt,','return {save,workerExt,'); // test access to the existing internal save operation
vm.runInNewContext(src,ctx);
const X=ctx.XLSX,P=ctx.MRObsadaPlanner;
const db=P.create({reactive:x=>x,computed:f=>({get value(){return f();}}),roster:()=>[],source:()=>null,language:()=> 'pl'});
const day='2026-12-21',shift='06-16';
const records=(process,login='PD101')=>P.applyAssignment([],{day,shift,from:0,to:1,login,process});
const fileModel=f=>P.readDatabase(X,X.read(f.bytes,{type:'array',cellDates:false}));
const bytes=(rows,groups=[])=>X.write(P.buildWorkbook(X,rows,[],[],{},null,[],{},[],{},[],groups),{type:'array',bookType:'xlsx'});
const bytesEqual=(a,b)=>assert.deepEqual(Buffer.from(a),Buffer.from(b));
(async()=>{
 await until(()=>db.state.active,'startup');
 assert(await db.chooseFolder());
 const folder=top.dirs.get('Obsada'),file=folder.files.get(filename);
 db.state.records=records('BASE');await db.save();
 assert.equal(db.state.status,'XLSX_SYNCED');
 // Force the first write to remain open while the next local edit is saved.
 let release;pauseNextWrite=new Promise(r=>{release=r;});
 db.state.records=records('FIRST');const a=db.save();
 await until(()=>paused,'first write paused');
 db.state.records=records('SECOND');await db.save();
 release();await a;
 await until(()=>!db.state.busy,'queued sync completed');
 assert.equal(db.state.status,'XLSX_SYNCED','own prior write must not become an external conflict');
 assert.equal(fileModel(file).records[0].process,'SECOND');
 assert.equal(db.state.dirty,false);
 assert.equal(JSON.parse(memory.get('lastExportHash')).records[0][4],'SECOND');
 // Two calls before the permission promise resolves must serialize.
 maxActiveWrites=0;db.state.records=records('THIRD');
 await Promise.all([db.syncIfAllowed(true),db.syncIfAllowed(true)]);
 await until(()=>!db.state.busy,'simultaneous sync completed');
 assert.equal(maxActiveWrites,1);assert.equal(fileModel(file).records[0].process,'THIRD');
 // Real external change, including parallel team metadata, remains protected.
 const groups=[{id:'a',day,shift,name:'Group A',members:['PD101']},{id:'b',day,shift,name:'Group B',members:['PD102']}];
 file.bytes=bytes(records('EXTERNAL','PD102'),groups);
 const external=file.bytes;
 await db.syncIfAllowed(true);assert.equal(db.state.status,'EXTERNAL_CHANGES_DETECTED');bytesEqual(file.bytes,external);
 // Downloading a copy is independent of sync status.
 db.download();assert.equal(downloads,1);assert.equal(db.state.status,'EXTERNAL_CHANGES_DETECTED');
 confirmResult=false;assert.equal(await db.resolveConflictWithBackup(),false);bytesEqual(file.bytes,external);
 confirmResult=true;failBackup=true;assert.equal(await db.resolveConflictWithBackup(),false);bytesEqual(file.bytes,external);
 failBackup=false;await db.syncIfAllowed(true);assert.equal(db.state.status,'EXTERNAL_CHANGES_DETECTED');
 const backupDir=top.dirs.get('Backup');
 assert.equal(await db.resolveConflictWithBackup(),true,'repair must include parallel team metadata');
 assert.equal(db.state.status,'XLSX_SYNCED');assert.equal(fileModel(file).records[0].process,'THIRD');
 assert([...backupDir.files.values()].some(f=>f.bytes&&Buffer.from(f.bytes).equals(Buffer.from(external))),'original disk version backed up intact');
 // An external writer changes the file after the backup; never overwrite it.
 file.bytes=bytes(records('EXTERNAL2'),groups);await db.syncIfAllowed(true);assert.equal(db.state.status,'EXTERNAL_CHANGES_DETECTED');
 const later=bytes(records('EXTERNAL3'),groups);changeAfterBackup=()=>{file.bytes=later;};
 assert.equal(await db.resolveConflictWithBackup(),false);
 assert.equal(db.state.status,'EXTERNAL_CHANGES_DETECTED');bytesEqual(file.bytes,later);
 console.log('PASS concurrent pending edits, serialized writers, true external change protection, cancelled/failed backup, exact backup incl. parallel teams, external change after backup, standalone download');
})().catch(err=>{console.error(err);process.exitCode=1;});
