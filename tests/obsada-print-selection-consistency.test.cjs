'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const planner=require('../js/obsada-planner.js');
const day='2027-01-03',shift='06-14';
const key=(login,process)=>JSON.stringify([login,process]);
function fixture(saved={excludedWorkers:{},excludedProcesses:{}}){
 const old={localStorage:global.localStorage,setInterval:global.setInterval};
 const storage={'mr_obsada_print_selection_v1':JSON.stringify(saved)};
 global.localStorage={getItem:k=>storage[k]||null,setItem:(k,v)=>{storage[k]=v}};
 global.setInterval=()=>0;
 let app;
 try{app=planner.create({reactive:x=>x,computed:f=>({get value(){return f()}}),roster:()=>[],source:()=>({employees:[],intervals:[]}),sourceName:()=>'',language:()=> 'pl'});}
 finally{global.setInterval=old.setInterval;if(old.localStorage===undefined)delete global.localStorage;else global.localStorage=old.localStorage;}
 app.state.printDay=day;
 app.state.shiftTeams={[`${day}|${shift}`]:Array.from({length:13},(_,i)=>'TEST'+String(i+1).padStart(2,'0'))};
 app.state.records=app.state.shiftTeams[`${day}|${shift}`].flatMap((login,i)=>[
  {day,shift,slot:0,login,process:i===0?'QC':i===1?'NADWE':'PACK'},
  ...(i===1?[{day,shift,slot:1,login,process:'PACK'}]:[])
 ]);
 app.openTomorrowPrint();
 return app;
}
const worker=(app,id)=>app.exportCandidates.value.workers.find(p=>p.login===id);
const snapshot=app=>JSON.stringify([app.state.records,app.state.shiftTeams,app.state.importedStatuses,app.state.importedHistory]);
function print(app){
 let html='';const old=global.open;
 global.open=()=>({document:{open(){},write(x){html=x},close(){}},focus(){}});
 try{assert.equal(app.printTomorrowPlan(true),true);return html;}
 finally{global.open=old;}
}
test('saved hidden QC exclusion does not omit a checked single-process employee: nine checked, nine printed',()=>{
 const app=fixture({excludedWorkers:Object.fromEntries(['TEST10','TEST11','TEST12','TEST13'].map(x=>['worker:'+x,true])),excludedProcesses:{[key('TEST01','QC')]:true,[key('TEST02','NADWE')]:true}});
 const before=snapshot(app);
 assert.equal(app.exportCandidates.value.total,13);
 assert.equal(app.exportWorkerChecked(worker(app,'TEST01')),true);
 assert.equal(app.exportSelectedCount.value,9);
 let html=print(app);assert.match(html,/<td>TEST01<\/td><td><span class="entry">QC<\/span>/);assert.match(html,/9 osób/);
 assert.equal((html.match(/<tr>/g)||[]).length,9);assert.doesNotMatch(html,/>NADWE</);
 app.setExportWorker(worker(app,'TEST01'),false);
 html=print(app);assert.doesNotMatch(html,/TEST01/);assert.equal(app.exportSelectedCount.value,8);
 app.setExportWorker(worker(app,'TEST01'),true);assert.equal(app.exportSelectedCount.value,9);assert.match(print(app),/>QC</);
 assert.equal(snapshot(app),before);
});
test('multi-process worker with every part excluded is unchecked, and selecting it restores both processes',()=>{
 const app=fixture();const p=worker(app,'TEST02'),before=snapshot(app);
 app.setExportPart(p,'NADWE',false);app.setExportPart(p,'PACK',false);
 assert.equal(app.exportWorkerChecked(p),false);assert.equal(app.exportSelectedCount.value,12);assert.doesNotMatch(print(app),/TEST02/);
 app.setExportWorker(p,true);assert.equal(app.exportWorkerChecked(p),true);assert.equal(app.exportSelectedCount.value,13);
 assert.equal(app.exportPartChecked(p,'NADWE'),true);assert.equal(app.exportPartChecked(p,'PACK'),true);
 assert.match(print(app),/<td>TEST02<\/td><td><span class="entry">NADWE<\/span><span class="entry">PACK<\/span>/);
 // Partial preferences remain even after toggling the employee.
 app.setExportPart(p,'NADWE',false);app.setExportWorker(p,false);app.setExportWorker(p,true);
 assert.equal(app.exportPartChecked(p,'NADWE'),false);assert.equal(app.exportPartChecked(p,'PACK'),true);
 assert.equal(snapshot(app),before);
});
test('filtered bulk select leaves unrelated people excluded; print preferences do not affect Excel',()=>{
 const app=fixture({excludedWorkers:{'worker:TEST01':true,'worker:TEST03':true},excludedProcesses:{[key('TEST01','QC')]:true,[key('TEST02','NADWE')]:true,[key('TEST02','PACK')]:true}});
 const before=snapshot(app);
 app.state.exportSearch='TEST01';app.toggleVisibleExport(true);assert.equal(app.exportWorkerChecked(worker(app,'TEST01')),true);
 assert.equal(app.exportWorkerChecked(worker(app,'TEST03')),false);
 app.state.exportSearch='TEST02';app.toggleVisibleExport(true);assert.equal(app.exportWorkerChecked(worker(app,'TEST02')),true);
 assert.equal(app.exportWorkerChecked(worker(app,'TEST03')),false);
 app.openTomorrowExport();assert.equal(app.exportSelectedCount.value,13);assert.equal(app.exportPartChecked(worker(app,'TEST02'),'NADWE'),true);
 app.closeTomorrowExport();app.openTomorrowPrint();assert.equal(app.exportWorkerChecked(worker(app,'TEST03')),false);
 assert.equal(snapshot(app),before);
});
