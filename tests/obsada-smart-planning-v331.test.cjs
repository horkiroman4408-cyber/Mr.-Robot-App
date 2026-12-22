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
 const app=p.create(opts);await wait();
 const day='2099-01-02',shift='06-16',members=['PD15','PD16','PD99','PD88','OUT','MIXED','FREE','LOCKED'];
 app.state.day=day;app.state.shift=shift;app.state.from=2;app.state.to=3;app.state.combinedView=true;
 app.state.teamGroups=[{id:'g',day,shift,name:'A',members},{id:'other',day,shift:'16-02',name:'B',members:['OTHER']}];app.state.activeTeamId='g';app.state.shiftTeams={[day+'|'+shift]:members,[day+'|16-02']:['OTHER']};
 const stamp='2026-12-01T10:00:00Z',h=(login,process,date)=>({login,process,date,hours:4,source:'Listopad',sourceType:'main',raw:process});
 app.state.importedHistory=[...['2026-11-10','2026-11-11','2026-11-12'].map(d=>h('PD15','METKI',d)),h('PD16','VAS','2026-11-12'),h('PD99','METKI','2026-11-11')];
 app.state.competencies=[['PD15','VAS'],['PD16','METKI'],['FREE','AUDYT'],['PD99','AUDYT'],['PD88','AUDYT'],['LOCKED','METKI'],['MIXED','VAS']].map(([login,process])=>({login,process,level:'independent',updated:stamp}));
 const row=(login,process,slot,shift=app.state.shift)=>({day,shift,slot,login,process,updated:stamp});
 app.state.records=[...Array.from({length:10},(_,i)=>[row('PD15','METKI',i),row('PD16','VAS',i),row('PD99','METKI',i),row('PD88','METKI',i),row('LOCKED','VAS',i),row('MIXED',i<4?'METKI':'VAS',i)]).flat(),row('OTHER','AUDYT',0,'16-02')];
 app.state.importedStatuses=[{date:day,login:'PD88',status:'WOLNY',source:'Planowanie'}];
 app.state.smartPinned=['LOCKED'];app.state.smartGoal='rotation';app.toggleSmart();
 const prior=json(app.state.records),gs=app.smartGroups.value;
 assert.equal(gs.length,1);assert.equal(app.smartDiagnostics.value.candidates,1);assert.deepEqual(gs[0].moves.map(x=>x.login).sort(),['PD15','PD16']);assert.equal(gs[0].moves[0].hours.length,8);
 assert.deepEqual(json(app.state.records),prior,'preview cannot write');
 app.smartToggle('smartExcluded',gs[0].id);assert.equal(app.smartChosen.value.length,0);app.smartToggle('smartExcluded',gs[0].id);assert.equal(app.smartChosen.value.length,1);
 app.smartReviewMove('PD15');assert.equal(app.smartReviewPerson.value.login,'PD15');assert(app.smartReviewPerson.value.knownSkills.includes('METKI'));
 assert(await app.applySmart([gs[0].id]));assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===2).process,'VAS');assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===1).process,'METKI');
 assert.equal(app.state.records.find(r=>r.login==='OTHER').process,'AUDYT');
 assert(app.undoSmart());await wait();assert.deepEqual(json(app.state.records),prior);
 app.state.smartGoal='balance';app.setSmartMin('AUDYT',1);app.resetSmartPreview();
 const bal=app.smartGroups.value;assert.equal(bal.length,1);assert.equal(bal[0].moves[0].login,'FREE','free worker preferred, absence/locks/mixed excluded');
 assert.equal(app.smartSummary.value.before,8);assert.equal(app.smartSummary.value.after,0);assert(await app.applySmart([bal[0].id]));assert.equal(app.state.records.filter(r=>r.login==='FREE').length,8);
 assert(app.undoSmart());await wait();assert.deepEqual(json(app.state.records),prior);
 // Reject stale proposal after manual skill override; no assignment changes.
 app.state.smartGoal='rotation';app.resetSmartPreview();const stale=app.smartGroups.value[0].id;
 app.state.competencies.push({login:'PD15',process:'VAS',level:'untrained',updated:'2026-12-22T10:00:00Z'});
 assert.equal(await app.applySmart([stale]),false);assert.deepEqual(json(app.state.records),prior);
 // Old hours never receive proposals.
 app.state.day='2026-11-10';assert.equal(app.smartActive.value,false);app.toggleSmart();assert.equal(app.smartGroups.value.length,0);
 console.log('PASS smart planning: real team/skills/history, future hours, preview, locks, exclusions, atomic group rotation, balance, undo, stale-skill and historical guard');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Object.assign(global,previous)});
{
 const w=(login,from,to,hours=[0,1],locked=false)=>({login,from,skills:[to],hours,streak:3,locked});
 const idx=(p,h)=>JSON.stringify([p,h]);
 const workers=[w('A','A','B'),{...w('B','B','C'),streak:0},{...w('C','C','A'),streak:1}],counts=new Map(workers.flatMap(w=>w.hours.map(h=>[idx(w.from,h),1])));
 const input={workers,counts,targets:{},hours:[0,1],goal:'rotation',threshold:2,three:true};
 const g=p.buildSmartPlan(input);assert.equal(g.length,1);assert.equal(g[0].moves.length,3);assert.equal(p.smartImpact(input,g).people,3);assert.equal(p.smartImpact(input,g).remaining,0);assert.equal(p.smartDiagnosis(input).candidates,1);
 assert.equal(p.buildSmartPlan({...input,three:false}).length,0);
 assert.equal(p.buildSmartPlan({...input,workers:[workers[0],workers[1],{...w('C','C','A',[0]),streak:1}]}).length,0);
 assert.equal(p.buildSmartPlan({...input,workers:[workers[0],workers[1],{...w('C','C','A',[0,1],true),streak:1}]}).length,0);
 const d={workers:[w('A','A','B')],counts:new Map([[idx('A',0),1],[idx('A',1),1]]),targets:{B:1},hours:[0,1],goal:'balance',threshold:2};
 assert.equal(p.buildSmartPlan(d).length,0,'donor minimum default one');
 console.log('PASS algorithm: 3-cycle with identical hours, disabled cycles, unequal windows, locks, donor minimum');
}
{
 const a={login:'A',from:'METKI',skills:['VAS'],hours:[0,1],streak:3,locked:false};
 const b={login:'B',from:'VAS',skills:['AUDYT'],hours:[0,1],streak:0,locked:false};
 const input={workers:[a,b],counts:new Map(),targets:{},hours:[0,1],goal:'rotation',threshold:2,three:true};
 assert.equal(p.buildSmartPlan(input).length,0);
 assert.deepEqual(p.smartDiagnosis(input),{candidates:1,partners:2,windows:1,forward:1,targets:0});
 assert.equal(p.smartDiagnosis({...input,workers:[a,{...b,hours:[1]}]}).windows,0);
 assert.equal(p.smartDiagnosis({...input,workers:[a,{...b,locked:true}]}).partners,1);
 assert.equal(p.smartDiagnosis({...input,workers:[{...a,skills:[]},b]}).forward,0);
 console.log('PASS empty result diagnostics, no unqualified swap');
}
