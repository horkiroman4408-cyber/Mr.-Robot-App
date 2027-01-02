'use strict';
const assert=require('node:assert/strict');
const p=require('../js/obsada-planner.js');
const mem=new Map();
const originals={indexedDB:global.indexedDB,confirm:global.confirm,setInterval:global.setInterval};
let confirmValue=true;
global.confirm=()=>confirmValue;
global.setInterval=()=>1;
global.indexedDB={open(){
 const req={result:null};queueMicrotask(()=>{
  const db={createObjectStore(){},close(){},transaction(){const tx={oncomplete:null,onerror:null,onabort:null};tx.objectStore=()=>({get(key){const r={result:mem.get(key)};queueMicrotask(()=>r.onsuccess?.());return r;},put(value,key){mem.set(key,value);queueMicrotask(()=>tx.oncomplete?.());return {};}});return tx;}};
  req.result=db;req.onupgradeneeded?.();req.onsuccess?.();
 });return req;
}};
const computed=fn=>({get value(){return fn();}});
const model={intervals:[{label:'18:00-19:00',people:[{login:'PD1',process:'AUDYT'},{login:'PD2',process:'METKI'}]}],history:[{date:'2026-11-14',login:'PD1',process:'METKI',hours:8,source:'Listopad'}],statuses:[],sheetNames:['STAN','Listopad'],unexpected:[]};
(async()=>{
 const app=p.create({reactive:x=>x,computed,roster:()=>[],source:()=>model,language:()=> 'ru'});
 await new Promise(r=>setTimeout(r,10));
 app.state.day='2026-11-15';app.state.shift='18-06';
 app.state.teamTemplates={'TEAM A':['PD1','PD2'],'TEAM B':['PD3','PD4']};
 // 4.2.1: a saved team is first added to the day via setupDayTeam;
 // loadTeamTemplate only replaces members of an existing day team.
 app.state.teamSetupMode='saved';app.state.teamSetupTemplate='TEAM A';app.state.teamSetupShift='18-06';
 assert.equal(await app.setupDayTeam(),true);
 assert.deepEqual([...app.team.value],['PD1','PD2']);
 app.state.selectedTemplate='TEAM B';
 assert.equal(await app.loadTeamTemplate(),true);
 assert.deepEqual([...app.team.value],['PD3','PD4'],'switching templates replaces staff');
 app.state.records=[{day:'2026-11-15',shift:'18-06',slot:0,login:'PD3',process:'VAS'}];
 confirmValue=false;app.state.selectedTemplate='TEAM A';
 assert.equal(await app.loadTeamTemplate(),false,'cancel destructive roster change');
 assert.equal(app.state.records.length,1);
 assert.ok(app.team.value.includes('PD3'));
 confirmValue=true;app.state.selectedTemplate='TEAM A';
 assert.equal(await app.loadTeamTemplate(),true);
 assert.deepEqual([...app.team.value],['PD1','PD2']);
 assert.equal(app.state.records.length,0,'removed member assignments are deleted immediately');
 assert.ok(!app.dayTeams.value.some(g=>g.members.includes('PD3')),'no phantom legacy team');
 // The active history import must never create assignments from a STAN snapshot.
 await app.assign('PD1','NADWE');
 const edited=JSON.stringify(app.state.records);
 assert.ok(app.state.records.length);
 assert.equal(await app.importFromCurrent(),true);
 assert.equal(JSON.stringify(app.state.records),edited,'history import preserves all manual assignments');
 assert.equal(app.state.importedHistory.length,1);
 assert.equal(await app.importFromCurrent(),true);
 assert.equal(JSON.stringify(app.state.records),edited,'re-import preserves all manual assignments');
 assert.equal(app.state.importedHistory.length,1,'no duplicate history');
 console.log('PASS: saved teams, cancel, current history import, manual plan preserved and re-import safe');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{global.indexedDB=originals.indexedDB;global.confirm=originals.confirm;global.setInterval=originals.setInterval;});
