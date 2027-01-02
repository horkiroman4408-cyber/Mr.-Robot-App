'use strict';
const assert=require('node:assert/strict');
const p=require('../js/obsada-planner.js');
const old={indexedDB:global.indexedDB,confirm:global.confirm,setInterval:global.setInterval};
const memory=new Map();global.confirm=()=>true;global.setInterval=()=>0;
global.indexedDB={open(){const req={};queueMicrotask(()=>{const db={createObjectStore(){},close(){},transaction(){const tx={};tx.objectStore=()=>({get(key){const ret={result:memory.get(key)};queueMicrotask(()=>ret.onsuccess?.());return ret;},put(v,key){memory.set(key,v);queueMicrotask(()=>tx.oncomplete?.());}});return tx;}};req.result=db;req.onupgradeneeded?.();req.onsuccess?.();});return req;}};
const computed=fn=>({get value(){return fn()}});
(async()=>{
 const app=p.create({reactive:x=>x,computed,roster:()=>[],source:()=>null,language:()=> 'ru'});
 await new Promise(r=>setTimeout(r,10));
 const day='2099-11-16';app.state.day=day;app.state.shift='06-18';app.state.from=8;
 app.state.teamTemplates={MAIN:['PD1'],AGENCY:['PD2']};
 app.state.shiftTeams={[day+'|06-18']:['PD1']};
 app.state.records=p.assignFromHour([],{day,shift:'06-18',from:8,login:'PD1',process:'AUDYT'});
 app.state.extraTemplate='AGENCY';app.state.extraShift='14-22';
 // 14-22 overlaps the existing 06-18 team: adding is no longer silent, it
 // first returns a preview for review and changes nothing until confirmed.
 assert.equal(await app.addParallelTeam(),false);
 assert.deepEqual(app.state.teamConflictPreview.overlapShifts.map(x=>x.shift),['06-18']);
 assert.equal(app.state.teamConflictPreview.conflicts.length,0);
 assert.equal(app.state.shiftTeams[day+'|14-22'],undefined);
 app.state.teamSetupTemplate='AGENCY';app.state.teamSetupShift='14-22';
 assert.equal(await app.confirmParallelTeamConflicts(),true);
 assert.deepEqual(app.state.shiftTeams[day+'|14-22'],['PD2']);
 assert.deepEqual(app.state.shiftTeams[day+'|06-18'],['PD1']);
 assert.equal(memory.get('records').shiftTeams[day+'|14-22'][0],'PD2');
 app.state.shift='14-22';app.state.from=0;
 assert.equal(await app.assign('PD2','AUDYT'),true);
 assert.equal(app.displayedAssignments.value.length,2);
 assert.equal(app.combinedConflicts.value.length,0);
 assert.equal(app.combinedScheduled.value.length,2);
 assert.equal(await app.assign('PD1','METKI'),false);
 assert.equal(app.state.error,'TEAM_HOUR_CONFLICT');
 app.state.extraTemplate='MAIN';
 assert.equal(await app.addParallelTeam(),false);
 // PD1 already works 06-18, so the preview flags the roster conflict and
 // nothing is moved/added until the user resolves it.
 assert.deepEqual(app.state.teamConflictPreview.conflicts.map(x=>x.login),['PD1']);
 app.cancelTeamConflicts();assert.equal(app.state.teamConflictPreview,null);
 assert.equal(app.state.records.filter(r=>r.login==='PD1').length,4);
 assert.equal(app.state.records.filter(r=>r.login==='PD2').length,8);
 console.log('PASS non-destructive parallel roster, IndexedDB, combined processes, cross-shift collision');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.indexedDB=old.indexedDB;global.confirm=old.confirm;global.setInterval=old.setInterval;});
