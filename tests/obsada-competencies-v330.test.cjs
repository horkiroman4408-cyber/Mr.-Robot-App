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
 app.state.records=[row];
 app.state.teamTemplates={'Mój A':['PD15','PD88'],'Mój B':['PD16','PD15'],'Tylko szablon':['PD99']};
 const today=app.competenceToday.value;
 assert.equal(app.competenceTeamTotal.value,0); // templates alone don't count
 app.state.teamGroups=[{id:'a',day:today,shift:'06-16',name:'Mój A',members:['PD15']},{id:'b',day:today,shift:'16-02',name:'Mój B',members:['PD15','PD16']},{id:'tomorrow',day:'2099-01-01',shift:'06-16',name:'Future',members:['PD99']}];
 app.state.shiftTeams={ [today+'|06-16']:['PD15'],[today+'|16-02']:['PD15','PD16'],[today+'|06-14']:['PD16']};
 assert.equal(app.competenceTodayTeams.value.length,3); // includes legacy scheduled group
 assert.equal(app.competenceTeamTotal.value,2); // unique across all scheduled shifts
 const planDay=app.state.day;app.state.day='2099-01-01';assert.equal(app.competenceTeamTotal.value,2);app.state.day=planDay;
 assert(!app.competenceTeams.value.some(g=>g.id==='saved:Mój A'));
 assert(app.competenceTeams.value.some(g=>g.id==='saved:Tylko szablon'));
 assert.equal(app.competenceRosterTotal.value,4);
 assert.equal(app.competencePeople.value.length,0); // process-first view
 app.selectCompetenceTeam('today:a');assert.deepEqual(app.competenceScopePeople.value.map(x=>x.login),['PD15']);app.selectCompetenceTeam('mine');
 app.state.importedHistory=[{date:'2026-11-12',login:'PD16',process:'VAS',hours:2,source:'Listopad',sourceType:'main',raw:'VAS'}];
 const excluded={date:'2026-11-10',login:'PD15',process:'VAS',hours:2,source:'Listopad',sourceType:'main',raw:'VAS'};
 app.state.importedHistory.push(excluded);app.state.excludedHistory=[p.historyExclusionKey(excluded)];
 const future={...row,day:'2099-01-01',login:'PD15',process:'VAS'};
 app.state.records.push(future);
 assert.equal(app.competenceLevel('PD16','VAS'),'independent');
 assert.equal(app.competenceLevel('PD15','VAS'),'untrained');
 assert.equal(app.competenceOrigin('PD16','VAS'),'history');
app.state.additionalProcesses=['VAS','Metki','URLOP','N/N','W DOMU','INNE DZIAŁY','PRZERWA','L4','WOLNY'];
 assert.deepEqual(app.competenceProcesses.value.map(x=>x.toUpperCase()),['METKI','VAS']);
 app.state.importedHistory.push({date:'2026-11-12',login:'PD99',process:'VAS',hours:2,source:'Listopad',sourceType:'main',raw:'VAS'},{date:'2026-11-13',login:'PD99',process:'METKI',hours:1,source:'Listopad',sourceType:'main',raw:'METKI'});
 app.selectCompetenceTeam('all');
 app.toggleCompetenceProcess('VAS');assert.deepEqual(app.competencePeople.value.map(x=>x.login),['PD15','PD16','PD88','PD99']);
 app.toggleCompetenceProcess('METKI');assert.deepEqual(app.competencePeople.value.map(x=>x.login),['PD15','PD16','PD88','PD99']);
 assert.equal(app.competenceCoverage.value.find(x=>x.process==='VAS').total,4);
 app.selectCompetenceTeam('mine');assert.deepEqual(app.competencePeople.value.map(x=>x.login),['PD15','PD16']);
 const beforeHide=json([app.state.records,app.state.importedHistory,app.state.competencies]);
 app.removeCompetenceProcess('METKI');assert.deepEqual(app.competenceVisibleProcesses.value,['VAS']);
 assert.deepEqual(json([app.state.records,app.state.importedHistory,app.state.competencies]),beforeHide);
 app.clearCompetenceProcesses();assert.equal(app.competencePeople.value.length,0);
 app.state.competenceProcessSearch='metki';app.selectAllCompetenceProcesses();assert.equal(app.competenceVisibleProcesses.value.length,1);
 app.state.competenceProcessSearch='';app.toggleCompetenceProcess('VAS');

 assert.equal(app.competenceLevel('PD15','METKI'),'independent');
 const oldAssignments=json(app.state.records);
 assert(await app.setCompetence('pd15','metki','independent'));
 assert.deepEqual(json(app.state.records),oldAssignments);
 const file=root.dirs.get('Obsada').files.get('MrRobot_Obsada_Baza.xlsx');
 const load=()=>p.readDatabase(X,X.read(file.bytes,{type:'array',cellDates:false}));
 assert.equal(load().competencies[0].level,'independent');
 assert.equal(memory.get('records').competencies[0].login,'PD15');
 assert.equal(app.competenceCoverage.value.find(x=>x.process.toUpperCase()==='METKI').qualified,1);assert.equal(app.competenceOrigin('PD15','METKI'),'manual');
 assert.equal(await app.setCompetence('PD15','URLOP','advanced'),false);
 assert.equal(await app.setCompetence('PD15','VAS','invalid'),false);
 assert(await app.setCompetence('PD16','VAS','untrained'));
 const reloaded=p.create(opts);await wait();assert.equal(reloaded.competenceLevel('PD15','METKI'),'independent');assert.equal(reloaded.competenceLevel('PD16','VAS'),'untrained');
 assert.equal(merge.plan({competencies:[{login:'PD15',process:'METKI',level:'independent',updated:'2026-11-12'}]},{competencies:[{login:'PD15',process:'METKI',level:'advanced',updated:'2026-11-13'}]}).conflicts.length,0);
 const old=X.utils.book_new();
 const legacy=p.buildWorkbook(X,[row]);legacy.SheetNames=legacy.SheetNames.filter(x=>x!=='KOMPETENCJE');delete legacy.Sheets.KOMPETENCJE;
 assert.equal(p.readDatabase(X,legacy).competencies.length,0);
 const comp={login:'PD15',process:'METKI',level:'untrained',updated:'2026-12-21T11:00:00Z'};
 const remote=p.buildWorkbook(X,[row],[],[],{},null,[],{},[],{},[],[],[comp]);
 const bytes=X.write(remote,{type:'array',bookType:'xlsx'});
 await app.previewColleagueFile({target:{files:[{name:'MrRobot_Obsada_Baza.xlsx',size:bytes.byteLength,arrayBuffer:async()=>bytes}]}});
 const conflict=app.state.mergePreview.conflicts.find(x=>x.kind==='competencies');assert(conflict);assert.equal(app.mergeCompetenceLevel(conflict,'mine'),'Zna');
 app.state.mergeChoices[conflict.id]='theirs';
 assert(await app.applyColleagueMerge(),app.state.error);assert.equal(load().competencies.find(x=>x.login==='PD15').level,'untrained');assert.equal(load().competencies.length,2);
 assert(await app.setCompetence('PD15','METKI','unknown'));assert.equal(load().competencies.find(x=>x.login==='PD15').level,'unknown');assert.equal(app.competenceLevel('PD15','METKI'),'independent');
 assert.equal(merge.plan({competencies:load().competencies},{}).apply().competencies.length,2);
 const exported=[];X.writeFile=(wb,name)=>exported.push([wb,name]);assert(app.exportCompetences());
 const matrix=X.utils.sheet_to_json(exported[0][0].Sheets.Matryca,{header:1});
 assert(matrix.some(line=>line.includes('Zna')));assert(matrix.some(line=>line.includes('Nie zna')));
 // The backup created before merge retains the previous competence values.
 assert(await app.backupsRefresh(),app.state.backupsError);
 const oldBackup=[...root.dirs.get('Backup').files.keys()][0];
 assert(await app.backupsPreview(oldBackup),app.state.backupsError);
 assert.equal(app.state.backupPreview.competencies,2);
 assert(await app.backupsRestore(),app.state.backupsError);
 assert.equal(load().competencies.find(x=>x.login==='PD15').level,'independent');
 assert.equal(memory.get('records').competencies.find(x=>x.login==='PD15').level,'independent');
 // A disk-only competence modification must be detected even when hours match.
 file.bytes=bytes;await app.syncIfAllowed(true);assert.equal(app.state.status,'EXTERNAL_CHANGES_DETECTED');assert.equal(load().competencies[0].level,'untrained');
 assert.throws(()=>p.normalizeCompetencies([comp,{...comp,login:'pd15'}],true),/DUPLICATE/);
 console.log('PASS competencies: real XLSX, browser persistence, reload, binary historical knowledge and saved teams, status exclusion, merge conflict, reset, export and external protection');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Object.assign(global,previous)});
