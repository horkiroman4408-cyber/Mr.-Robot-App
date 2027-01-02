// Issue #7: migration coverage replaces the removed STAN review path.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('../js/obsada-planner.js');
const ctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};
vm.runInNewContext(fs.readFileSync(__dirname+'/../js/xlsx.js','utf8'),ctx);
const X=ctx.XLSX;
const day='2030-01-01',shift='18-06';
const records=Array.from({length:12},(_,slot)=>({day,shift,slot,login:'PD001',process:'METKI',updated:'2029-12-31T00:00:00Z'}));
const stan={day,shift,updatedAt:'2030-01-01T22:00:00Z',intervals:[{label:'18:00–19:00',people:[{login:'PD001',process:'METKI'}]},{label:'22:00–23:00',people:[{login:'PD002',process:'AUDYT'}]}]};
const history=[{date:day,login:'PD001',process:'METKI',hours:4,source:'Styczeń',sourceType:'main',raw:'METKI (4h)'}];
const bytes=X.write(P.buildWorkbook(X,records,history,[],{[day+'|'+shift]:['PD001']},stan),{type:'array',bookType:'xlsx'});
const old={indexedDB:global.indexedDB,setInterval:global.setInterval,XLSX:global.XLSX};
const storage=new Map();
global.setInterval=()=>0;global.XLSX=X;
global.indexedDB={open(){const req={};queueMicrotask(()=>{req.result={createObjectStore(){},close(){},transaction(){const tx={objectStore(){return {get(k){const r={};queueMicrotask(()=>{r.result=storage.get(k);r.onsuccess?.()});return r;},put(v,k){storage.set(k,v);queueMicrotask(()=>tx.oncomplete?.());return {};}};}};return tx;}};req.onsuccess?.();});return req;}};
const create=()=>P.create({reactive:x=>x,computed:fn=>({get value(){return fn();}}),roster:()=>[],source:()=>({intervals:[],history:[]}),language:()=> 'ru'});
(async()=>{
 try{
  const p=create();await new Promise(r=>setTimeout(r,10));
  await p.importFile({target:{files:[{name:'legacy.xlsx',arrayBuffer:async()=>bytes}],value:'legacy.xlsx'}});
  assert.equal(p.state.error,'');
  assert.equal(p.state.records.length,12,'legacy local plan is not overwritten by snapshot');
  assert.ok(p.state.records.every(r=>r.login==='PD001'&&r.process==='METKI'));
  assert.equal(p.state.importedHistory.length,1);
  assert.deepEqual(p.state.stanSnapshot,stan);
  assert.equal(storage.get('records').records.length,12);
  const reopened=create();await new Promise(r=>setTimeout(r,10));
  assert.equal(reopened.state.records.length,12);
  assert.deepEqual(reopened.state.stanSnapshot,stan);
  let out;const originalWrite=X.writeFile;
  try{X.writeFile=(wb)=>{out=X.write(wb,{type:'array',bookType:'xlsx'});};reopened.download();}finally{X.writeFile=originalWrite;}
  assert.ok(out);
  const round=P.readDatabase(X,X.read(out,{type:'array'}));
  assert.deepEqual(round.stan,stan);
  assert.equal(round.records.length,12);
  assert.equal(round.history.length,1);
  console.log('PASS: legacy STAN snapshot, manual plan, and history imported, persisted, reopened and exported without reconciliation');
 }finally{Object.assign(global,old);}
})().catch(e=>{console.error(e);process.exitCode=1;});
