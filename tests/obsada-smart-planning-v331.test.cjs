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
 app.state.teamGroups=[{id:'g',day,shift,name:'A',members:members.filter(l=>l!=='PD16')},{id:'same',day,shift,name:'B',members:['PD16']},{id:'other',day,shift:'16-02',name:'C',members:['OTHER']}];app.state.activeTeamId='g';app.state.shiftTeams={[day+'|'+shift]:members,[day+'|16-02']:['OTHER']};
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
 assert.equal(app.smartSummary.value.staffingPreserved,true);assert.equal(app.smartReviewPerson.value.skillDates.METKI,'2026-11-12');
 assert.equal(app.smartReviewSingleSafe.value,true);
 assert(await app.applySmart([gs[0].id],'PD15'));assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===2).process,'VAS');assert.equal(app.state.records.find(r=>r.login==='PD16'&&r.slot===2).process,'VAS');assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===1).process,'METKI');
 assert(app.undoSmart());await wait();assert.deepEqual(json(app.state.records),prior);
 app.setSmartMin('METKI',4);app.smartReviewMove('PD15');assert.equal(app.smartReviewSingleSafe.value,false);assert.equal(await app.applySmart([gs[0].id],'PD15'),false);assert.deepEqual(json(app.state.records),prior);app.setSmartMin('METKI',0);
 // All teams contribute to the same plan and targets, independent of selected team.
 app.setSmartMin('METKI',2);app.selectPlanningTeam(shift,'same');assert.equal(app.smartActive.value,true);assert.equal(app.smartTeamCount.value,3);assert.equal(app.smartGroups.value[0].id,gs[0].id);assert.equal(app.smartMin('METKI'),2);assert(app.smartMembers.value.includes('OTHER'));
 app.selectPlanningTeam(shift,'g');assert.equal(app.smartActive.value,true);assert.equal(app.smartMin('METKI'),2);assert(app.state.smartPinned.includes('LOCKED'));
 app.chooseSharedHour(app.slots.value[2].start);app.setSmartMin('METKI',0);
 assert.equal(app.smartGroups.value[0].id,gs[0].id);
 assert(await app.applySmart([gs[0].id]));assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===2).process,'VAS');assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===1).process,'METKI');
 assert.equal(app.state.records.find(r=>r.login==='OTHER').process,'AUDYT');
 assert(app.undoSmart());await wait();assert.deepEqual(json(app.state.records),prior);
 app.state.smartGoal='balance';app.setSmartMin('AUDYT',1);app.resetSmartPreview();
 const bal=app.smartGroups.value;assert.equal(bal.length,1);assert.equal(bal[0].moves[0].login,'FREE','free worker preferred, absence/locks/mixed excluded');
 assert.equal(app.smartSummary.value.staffingPreserved,false);assert.equal(app.smartSummary.value.before,17);assert.equal(app.smartSummary.value.after,9);assert(await app.applySmart([bal[0].id]));assert.equal(app.state.records.filter(r=>r.login==='FREE').length,8);
 assert(app.undoSmart());await wait();assert.deepEqual(json(app.state.records),prior);
 // A later team's free worker may fill a target: future arrows and proper shift keys.
 app.state.records=app.state.records.filter(r=>r.login!=='OTHER');app.state.competencies.push({login:'OTHER',process:'AUDYT',level:'independent',updated:stamp});
 app.state.smartGoal='smart';app.setSmartMin('AUDYT',1);app.resetSmartPreview();
 const later=app.smartGroups.value.find(g=>g.moves.some(m=>m.login==='OTHER'));assert(later);assert(app.smartIncoming('AUDYT').some(m=>m.login==='OTHER'));
 assert(await app.applySmart([later.id]));assert.equal(app.state.records.filter(r=>r.login==='OTHER'&&r.shift==='16-02').length,10);assert.equal(app.state.records.filter(r=>r.login==='OTHER'&&r.shift==='06-16').length,0);
 assert(app.undoSmart());await wait();app.state.records=json(prior);app.state.competencies=app.state.competencies.filter(r=>r.login!=='OTHER');app.setSmartMin('AUDYT',0);
 // Future rotation arrows appear on both processes even before this team's shift.
 const originalHistory=json(app.state.importedHistory),originalGroups=json(app.state.teamGroups),originalTeams=json(app.state.shiftTeams),originalSkills=json(app.state.competencies);
 app.state.teamGroups=app.state.teamGroups.map(g=>g.id==='other'?{...g,members:['OTHER','LATE']}:g);app.state.shiftTeams={...app.state.shiftTeams,[day+'|16-02']:['OTHER','LATE']};
 app.state.importedHistory.push(h('OTHER','METKI','2026-11-10'),h('OTHER','METKI','2026-11-11'),h('LATE','VAS','2026-11-11'));
 app.state.competencies.push({login:'OTHER',process:'VAS',level:'independent',updated:stamp},{login:'LATE',process:'METKI',level:'independent',updated:stamp});
 app.state.records=[...prior.filter(r=>r.login!=='OTHER'),...Array.from({length:10},(_,i)=>[row('OTHER','METKI',i,'16-02'),row('LATE','VAS',i,'16-02')]).flat()];
 app.state.smartGoal='rotation';app.resetSmartPreview();const future=app.smartGroups.value.find(g=>g.moves.some(m=>m.login==='OTHER'));assert(future);assert.equal(future.moves.length,2);
 assert(app.smartOutgoing('METKI').some(m=>m.login==='OTHER'));assert(app.smartIncoming('VAS').some(m=>m.login==='OTHER'));assert(app.smartOutgoing('VAS').some(m=>m.login==='LATE'));
 assert(await app.applySmart([future.id]));assert.equal(app.state.records.find(r=>r.login==='OTHER'&&r.shift==='16-02'&&r.slot===0).process,'VAS');assert.equal(app.state.records.find(r=>r.login==='LATE'&&r.shift==='16-02'&&r.slot===0).process,'METKI');assert.equal(app.state.records.find(r=>r.login==='PD15'&&r.slot===2).process,'METKI');
 assert(app.undoSmart());await wait();app.state.records=json(prior);app.state.importedHistory=originalHistory;app.state.teamGroups=originalGroups;app.state.shiftTeams=originalTeams;app.state.competencies=originalSkills;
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

{
 const idx=(p,h)=>JSON.stringify([p,h]);const input={workers:[{login:'A',from:'METKI',skills:['VAS'],hours:[0,1],streak:3,locked:false}],counts:new Map([0,1].flatMap(h=>[[idx('METKI',h),3],[idx('VAS',h),1]])),targets:{},hours:[0,1],goal:'rotation',threshold:2,three:true};
 const g=p.buildSmartPlan(input);assert.equal(g.length,1);assert.equal(g[0].kind,'single');assert.equal(g[0].moves.length,1);assert.equal(p.smartImpact(input,g).staffingPreserved,false);assert.equal(p.buildSmartPlan({...input,targets:{METKI:3}}).length,0);
 console.log('PASS safe independent rotation and staffing metrics');
}
