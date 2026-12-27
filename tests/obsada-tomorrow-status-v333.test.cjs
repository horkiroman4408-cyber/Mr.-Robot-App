'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const planner=require('../js/obsada-planner.js');

const day='2026-12-28', shift='06-14';
function fixture(){
 const old=global.setInterval;global.setInterval=()=>1;
 let app;
 try{app=planner.create({reactive:x=>x,computed:f=>({get value(){return f()}}),roster:()=>[],source:()=>({employees:[],intervals:[]}),sourceName:()=>'',language:()=> 'pl'});}
 finally{global.setInterval=old;}
 app.state.printDay=day;
 app.state.shiftTeams={[`${day}|${shift}`]:['36001168','PD2','PD3','PD4','PD5'],[`${day}|14-22`]:['PD6']};
 const add=(login,process,slots,code=shift)=>slots.map(slot=>({day,shift:code,login,slot,process,updated:'2026-12-27T12:00:00Z'}));
 app.state.records=[
  ...add('36001168','BRYGADZISTA',[0,1,2,3]),
  ...add('36001168','VAS',[4,5,6,7]),
  ...add('PD2','LATE_ARRIVAL',[0]),...add('PD2','WCZEŚNIEJSZE_WYJŚCIE@12:00',[1]),
  ...add('PD2','N/N',[2]),...add('PD2','PRZERWA',[3]),...add('PD2','URLOP',[4]),
  ...add('PD2','POTWIERDZONE_AUTO',[5]),...add('PD2','AUDYT GEEK',[6,7]),
  ...add('PD3','EARLY_EXIT',[0]),...add('PD3','Spóźnienie',[1]),...add('PD3','WOLNY',[2]),
  ...add('PD4','METKI',[0,1,2,3,4,5,6,7]),
  ...add('PD6','ML. BRYGADZISTA',[0,1,2,3,4,5,6,7],'14-22')
 ];
 app.state.importedStatuses=[
  {date:day,login:'36001168',source:'Planowanie',status:'SPOZNIENIE@06-14|08:00'},
  {date:day,login:'36001168',source:'Planowanie',status:'WCZESNIEJSZE_WYJSCIE@13:00'},
  {date:day,login:'PD4',source:'Planowanie',status:'WOLNY'}
 ];
 app.state.importedHistory=[{date:'2026-12-21',login:'36001168',source:'Grudzien',process:'VAS',hours:4}];
 return app;
}
const worker=(app,login)=>app.tomorrowPlan.value.teams.flatMap(t=>t.people).find(p=>p.login===login);
const candidate=(app,login)=>app.exportCandidates.value.workers.find(p=>p.login===login);
function print(app,selected){
 let html='';const old=global.open;
 global.open=()=>({document:{open(){},write(x){html=x},close(){}},focus(){}});
 try{assert.equal(app.printTomorrowPlan(selected),true);return html;}finally{global.open=old;}
}
const ctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/xlsx.js'),'utf8'),ctx,{timeout:12000});
function excel(app){
 const old=global.XLSX,oldWrite=ctx.XLSX.writeFile;
 let bytes;
 global.XLSX=ctx.XLSX;
 ctx.XLSX.writeFile=(book,name,options)=>{assert.match(name,/Stan Osobowy Incydenty/);bytes=ctx.XLSX.write(book,{...options,type:'array'});};
 try{assert.equal(app.exportTomorrowExcel(),true);const book=ctx.XLSX.read(bytes,{type:'array'});return JSON.parse(JSON.stringify(ctx.XLSX.utils.sheet_to_json(book.Sheets.STAN,{header:1,defval:''})));}finally{global.XLSX=old;ctx.XLSX.writeFile=oldWrite;}
}
const dataSnapshot=app=>JSON.stringify([app.state.records,app.state.importedStatuses,app.state.importedHistory,app.state.shiftTeams]);
test('preview and both selection modes separate real processes from technical statuses',()=>{
 const app=fixture(),before=dataSnapshot(app);
 for(const show of [false,true]){
  app.state.printShowAbsent=show;
  assert.deepEqual(worker(app,'36001168').parts.map(p=>[p.key,p.from,p.to]),[['BRYGADZISTA','08:00','10:00'],['VAS','10:00','13:00']]);
  assert.deepEqual(worker(app,'36001168').absences.map(p=>[p.key,p.from,p.to]),[['LATE_ARRIVAL','06:00','08:00'],['EARLY_EXIT','13:00','14:00']]);
  assert.deepEqual(worker(app,'PD2').parts.map(p=>p.key),['AUDYT GEEK']);
  assert.equal(worker(app,'PD3').unassigned,true);
  assert.equal(worker(app,'PD4'),undefined);
  assert.deepEqual(app.tomorrowPlan.value.absentPeople.map(p=>p.login),show?['PD4']:[]);
  for(const open of [app.openTomorrowPrint,app.openTomorrowExport]){
   assert.equal(open(),true);
   assert.deepEqual(candidate(app,'36001168').processes,['BRYGADZISTA','VAS']);
   assert.deepEqual(candidate(app,'PD2').processes,['AUDYT GEEK']);
   assert.deepEqual(candidate(app,'PD3').processes,[]);
   assert.deepEqual(candidate(app,'PD6').processes,['ML. BRYGADZISTA']);
   app.state.exportSearch='LATE_ARRIVAL';assert.equal(app.exportVisiblePeople.value.length,0);
   assert.equal(app.exportSelectedCount.value,show?6:5);
  }
 }
 assert.equal(dataSnapshot(app),before);
});
test('print document and real XLSX round trip never contain technical statuses; optional leave remains separate',()=>{
 const app=fixture(),before=dataSnapshot(app);
 for(const show of [false,true]){
  app.state.printShowAbsent=show;
  assert.equal(app.openTomorrowPrint(),true);
  const html=print(app,false);
  assert.match(html,/BRYGADZISTA/);assert.match(html,/AUDYT GEEK/);assert.match(html,/ML\. BRYGADZISTA/);
  assert.doesNotMatch(html,/LATE_ARRIVAL|EARLY_EXIT|Spóźnienie|Wcześniejsze wyjście|POTWIERDZONE_AUTO|PRZERWA|N\/N/);
  assert.equal(html.includes('PD4'),show);
  assert.equal(html.includes('WOLNY'),show);
  app.setExportPart(candidate(app,'36001168'),'VAS',false);
  const selected=print(app,true);
  assert.match(selected,/BRYGADZISTA/);assert.doesNotMatch(selected,/>VAS</);
  assert.equal(app.openTomorrowExport(),true);
  let rows=excel(app),text=JSON.stringify(rows);
  assert.match(text,/BRYGADZISTA/);assert.match(text,/VAS/);assert.match(text,/AUDYT GEEK/);
  assert.doesNotMatch(text,/LATE_ARRIVAL|EARLY_EXIT|Spóźnienie|Wcześniejsze wyjście|POTWIERDZONE_AUTO|PRZERWA|N\/N/);
  assert.equal(text.includes('PD4'),show);assert.equal(text.includes('WOLNY'),show);
  app.setExportPart(candidate(app,'36001168'),'VAS',false);
  rows=excel(app);assert.doesNotMatch(JSON.stringify(rows),/VAS/);
  app.setExportPart(candidate(app,'36001168'),'VAS',true);
 }
 assert.equal(dataSnapshot(app),before);
});
test('selected print and Excel do not retain an employee merely because an attendance event exists',()=>{
 const app=fixture();app.state.printShowAbsent=true;
 for(const mode of ['print','excel']){
  if(mode==='print')app.openTomorrowPrint();else app.openTomorrowExport();
  const p=candidate(app,'36001168');
  app.setExportPart(p,'BRYGADZISTA',false);app.setExportPart(p,'VAS',false);
  const out=mode==='print'?print(app,true):JSON.stringify(excel(app));
  assert.doesNotMatch(out,/36001168/);
  assert.match(out,/PD3/);assert.match(out,/PD4/);
 }
});
test('legacy saved Excel exclusions are ignored and new dates start with everyone selected',()=>{
 const old=global.localStorage;
 const saved={
  mr_obsada_excel_selection_v1:JSON.stringify({excludedWorkers:{'worker:PD6':true},excludedProcesses:{[JSON.stringify(['36001168','VAS'])]:true}}),
  mr_obsada_print_selection_v1:JSON.stringify({excludedWorkers:{'worker:PD6':true},excludedProcesses:{}})
 };
 const writes=[];
 global.localStorage={getItem:k=>saved[k]||null,setItem:(k,v)=>{writes.push(k);saved[k]=v;}};
 try{
  const app=fixture();
  app.openTomorrowExport();
  assert.equal(app.exportSelectedCount.value,app.exportCandidates.value.total);
  assert.match(JSON.stringify(excel(app)),/PD6/);
  const p=candidate(app,'36001168');
  app.setExportPart(p,'VAS',false);
  app.setExportWorker(candidate(app,'PD6'),false);
  const previous=JSON.stringify(excel(app));
  assert.doesNotMatch(previous,/VAS|PD6/);
  // Same date, new export dialog: no old exclusions.
  app.closeTomorrowExport();app.openTomorrowExport();
  assert.match(JSON.stringify(excel(app)),/VAS/);
  assert.match(JSON.stringify(excel(app)),/PD6/);
  // Reproduce the original hidden checkbox defect, after changing shift date.
  app.setExportPart(candidate(app,'36001168'),'VAS',false);
  const next='2026-12-29';app.state.printDay=next;
  app.state.shiftTeams={[`${next}|${shift}`]:['36001168','PD2','PD3']};
  app.state.records=[{day:next,shift,slot:0,login:'36001168',process:'VAS'},{day:next,shift,slot:0,login:'PD2',process:'AUDYT'}];
  app.openTomorrowExport();
  assert.equal(app.exportSelectedCount.value,3);
  assert.equal(app.exportWorkerChecked(candidate(app,'36001168')),true);
  assert.deepEqual(candidate(app,'36001168').processes,['VAS']);
  const rows=excel(app);
  assert.ok(rows.some(r=>r[0]==='36001168'&&r[1]==='VAS'));
  assert.ok(rows.some(r=>r[0]==='PD3'&&r[1]==='Bez przydziału'));
  assert.ok(!writes.includes('mr_obsada_excel_selection_v1'));
  // Existing PDF preference was neither cleared nor overwritten by Excel.
  app.state.printDay=day;app.state.shiftTeams={[`${day}|${shift}`]:['PD6']};
  app.openTomorrowPrint();
  assert.equal(app.exportWorkerChecked(candidate(app,'PD6')),false);
 }finally{if(old===undefined)delete global.localStorage;else global.localStorage=old;}
});
test('all processes excluded means unchecked; selecting visible restores processes but respects filters',()=>{
 const app=fixture(),before=dataSnapshot(app);
 app.openTomorrowExport();
 const p=candidate(app,'36001168');
 app.setExportPart(p,'VAS',false);
 app.setExportPart(p,'BRYGADZISTA',false);
 assert.equal(app.exportWorkerChecked(p),false);
 assert.doesNotMatch(JSON.stringify(excel(app)),/36001168/);
 app.setExportWorker(candidate(app,'PD6'),false);
 app.state.exportSearch='36001168';
 app.toggleVisibleExport(true);
 assert.equal(app.exportWorkerChecked(p),true);
 assert.equal(app.exportPartChecked(p,'VAS'),true);
 assert.equal(app.exportPartChecked(p,'BRYGADZISTA'),true);
 assert.equal(app.exportWorkerChecked(candidate(app,'PD6')),false);
 assert.ok(excel(app).some(r=>r.includes('36001168')&&r.includes('BRYGADZISTA\nVAS')));
 app.state.exportSearch='';
 app.toggleVisibleExport(true);
 assert.equal(app.exportSelectedCount.value,app.exportCandidates.value.total);
 assert.match(JSON.stringify(excel(app)),/PD6/);
 assert.equal(dataSnapshot(app),before);
});
test('Excel preserves an unassigned team row when a selected worker has a different assigned team',()=>{
 const app=fixture();
 app.state.importedStatuses=[];
 app.state.shiftTeams={[`${day}|06-14`]:['PD2'],[`${day}|14-22`]:['PD2']};
 app.state.records=[{day,shift:'06-14',slot:0,login:'PD2',process:'AUDYT'}];
 app.openTomorrowExport();
 const rows=excel(app);
 assert.equal(rows.filter(r=>r.includes('PD2')).length,1); // parallel blocks share the same worksheet row
 const row=rows.find(r=>r.includes('PD2'));
 assert.deepEqual(row,['PD2','AUDYT','','PD2','Bez przydziału']);
});
