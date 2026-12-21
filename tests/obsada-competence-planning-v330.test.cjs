'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const p=require('../js/obsada-planner.js');const merge=require('../js/obsada-merge.js');
const ctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/xlsx.js'),'utf8'),ctx,{timeout:12000});
const previous={indexedDB:global.indexedDB,showDirectoryPicker:global.showDirectoryPicker,XLSX:global.XLSX,MRObsadaMerge:global.MRObsadaMerge,setInterval:global.setInterval,confirm:global.confirm};
const memory=new Map();global.XLSX=ctx.XLSX;global.MRObsadaMerge=merge;global.setInterval=()=>1;global.confirm=()=>true;
const directory=name=>({name,dirs:new Map(),files:new Map(),entries(){return this.files.entries()},async requestPermission(){return 'granted'},async queryPermission(){return 'granted'},async getDirectoryHandle(n,{create=false}={}){if(!this.dirs.has(n)&&create)this.dirs.set(n,directory(n));if(!this.dirs.has(n))throw Object.assign(Error('missing'),{name:'NotFoundError'});return this.dirs.get(n)},async getFileHandle(n,{create=false}={}){if(!this.files.has(n)&&create){const file={kind:"file",bytes:null,async createWritable(){return {write:async b=>{file.bytes=b},close:async()=>{},abort:async()=>{}}},async getFile(){return {size:file.bytes?.byteLength||0,lastModified:1,arrayBuffer:async()=>file.bytes}}};this.files.set(n,file)}if(!this.files.has(n))throw Object.assign(Error('missing'),{name:'NotFoundError'});return this.files.get(n)}});
const root=directory('MrRobot');global.showDirectoryPicker=async()=>root;
global.indexedDB={open(){const req={};queueMicrotask(()=>{req.result={createObjectStore(){},close(){},transaction(){const tx={};tx.objectStore=()=>({get(k){const r={result:memory.get(k)};queueMicrotask(()=>r.onsuccess?.());return r},put(v,k){memory.set(k,v);queueMicrotask(()=>tx.oncomplete?.());return {}}});return tx}};req.onupgradeneeded?.();req.onsuccess?.()});return req}};
const row={day:'2026-11-13',shift:'18-06',slot:0,login:'PD15',process:'METKI',updated:'2026-11-14T02:00:00Z'};

const X=ctx.XLSX, json=x=>JSON.parse(JSON.stringify(x));
const opts={reactive:x=>x,computed:f=>({get value(){return f()}}),roster:()=>[{id:'PD15',name:'Test',brand:'SINSAY',source:'grafik'},{id:'PD16',name:'Test 2',brand:'MOHITO',source:'grafik'},{id:'PD99',name:'Outside',brand:'SINSAY',source:'grafik'},{id:'PD88',name:'Unknown',brand:'MOHITO',source:'grafik'},{id:'PD77',name:'Former',brand:'SINSAY',source:'rezygnacje'}],source:()=>null,language:()=> 'pl'};
const wait=()=>new Promise(r=>setTimeout(r,25));

(async()=>{
 const app=p.create(opts);await wait();assert(app.state.active);await app.chooseFolder();
 const day='2099-01-02',shift='06-16';
 app.state.day=day;app.state.shift=shift;app.state.from=1;app.state.to=2;app.state.combinedView=false;
 app.state.teamGroups=[{id:'g',day,shift,name:'A',members:['PD15','PD16','PD99','PD88']}];app.state.activeTeamId='g';app.state.shiftTeams={[day+'|'+shift]:['PD15','PD16','PD99','PD88']};
 const history=(login,process,date)=>({login,process,date,hours:1,source:'Listopad',sourceType:'main',raw:process});
 app.state.importedHistory=[history('PD15','METKI','2026-11-10'),history('PD15','VAS','2026-11-12'),history('PD16','METKI','2026-11-11'),history('PD99','METKI','2026-11-11'),history('PD88','METKI','2026-11-11')];
 app.state.competencies=[{login:'PD15',process:'AUDYT',level:'independent',updated:'2026-12-01T10:00:00Z'},{login:'PD15',process:'PICK',level:'untrained',updated:'2026-12-01T10:00:00Z'}];
 app.state.records=[{day,shift,slot:0,login:'PD15',process:'METKI',updated:'2026-12-21T09:00:00Z'},{day,shift,slot:1,login:'PD99',process:'VAS',updated:'2026-12-21T09:00:00Z'},{day,shift,slot:2,login:'PD15',process:'NEW',updated:'2026-12-21T09:00:00Z'}];
 app.state.importedStatuses=[{date:day,login:'PD88',status:'WOLNY',source:'Planowanie'}];
 const old=json(app.state.records),info=app.competencePlanningInfo('METKI');
 assert.equal(info.total,3);assert.equal(info.known,3);assert.deepEqual(info.free.map(x=>x.login),['PD15','PD16']);
 assert(app.toggleCompetenceAdvisor('METKI'));assert(app.isCompetenceAdvisorOpen('METKI'));
 assert(app.selectCompetenceCandidate(info.free.find(x=>x.login==='PD15'),'METKI'));assert.deepEqual(json(app.state.records),old);assert.equal(app.state.selectedLogin,'PD15');
 assert.deepEqual(app.competenceRecommendations.value.map(x=>[x.process,x.reason]),[['METKI','previous'],['VAS','history'],['AUDYT','known']]);
 assert.equal(await app.assignCompetenceRecommendation('NEW'),false);assert.deepEqual(json(app.state.records),old);
 assert(await app.assignCompetenceRecommendation('VAS'));assert(app.state.records.some(x=>x.login==='PD15'&&x.slot===1&&x.process==='VAS'));assert.equal(app.competencePlanningNotice.value,null);
 assert(!app.competencePlanningInfo('METKI').free.some(x=>x.login==='PD15'));
 assert(await app.assign('PD16','VAS'));assert.equal(app.competencePlanningNotice.value.login,'PD16');assert(app.state.records.some(x=>x.login==='PD16'&&x.slot===1&&x.process==='VAS'));
 assert.equal(await app.assign('PD88','METKI'),false); // existing absence guard not bypassed
 console.log('PASS planning recommendations: previous, latest real history, manual knowledge, no future experience, free-only candidates, explicit assignment and nonblocking warning');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Object.assign(global,previous)});
