const {test}=require('node:test');
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
const assert=require('node:assert/strict');
const fs=require('node:fs');
const api=require('../js/obsada-shared-cloud.js');
const vm=require('node:vm');
const xctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/xlsx.js'),'utf8'),xctx,{timeout:12000});
const XLSX=xctx.XLSX;
const planner=require('../js/obsada-planner.js');
const bytes=(login,process)=>XLSX.write(planner.buildWorkbook(XLSX,[{day:'2026-12-29',shift:'06-18',slot:0,login,process,updated:'2026-12-29T05:00:00Z'}]),{type:'array',bookType:'xlsx'});
const parse=b=>planner.readDatabase(XLSX,XLSX.read(b,{type:'array'}));
const cache=()=>{const m=new Map();return {read:async k=>m.get(k),write:async(k,v)=>{if(v)m.set(k,structuredClone(v));else m.delete(k)},m};};
function server(){
 let head={revision:0,object_path:null,updated_at:null};
 const objects=new Map(),members=new Set(['a','b']);
 let network=true,lost=false,uploadCount=0,downloadCount=0,deltaEnabled=true,deltaBytes=0,headReads=0;
 const deltas=new Map(),activityLog=new Map();
 const client=id=>({
  from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{headReads++;if(!network)throw Error('offline');return {data:members.has(id)?{...head}:null};}})})}),
  channel:()=>({on(){return this},subscribe(){return this}}),removeChannel:async()=>{},
  storage:{from:()=>({
   async upload(path,blob){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};if(objects.has(path))return {error:{message:'already exists',statusCode:'409'}};objects.set(path,await blob.arrayBuffer());uploadCount++;return {data:{path}}},
   async download(path){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};downloadCount++;return {data:new Blob([objects.get(path)])}}
  })},
  async rpc(name,{p_expected,p_path,p_delta,p_from,p_to,p_summary}){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};if(name!=='mr_obsada_publish'&&!deltaEnabled)return {error:{code:'PGRST202'}};if(name==='mr_obsada_get_deltas'){const data=[...deltas.values()].filter(x=>x.revision>p_from&&x.revision<=p_to);deltaBytes+=JSON.stringify(data).length;return {data:structuredClone(data)}};if(head.revision!==p_expected)return {error:{code:'40001',message:'OBSADA_REVISION_CONFLICT'}};head={revision:head.revision+1,object_path:p_path,updated_at:new Date().toISOString()};if(name==='mr_obsada_publish_activity')activityLog.set(head.revision,structuredClone(p_summary));if((name==='mr_obsada_publish_delta'||name==='mr_obsada_publish_activity')&&p_delta)deltas.set(head.revision,{revision:head.revision,object_path:p_path,delta:structuredClone(p_delta)});if(lost){lost=false;throw Error('response lost');}return {data:head.revision};}
 });
 return {client,members,get head(){return head},get headReads(){return headReads},get uploadCount(){return uploadCount},get downloadCount(){return downloadCount},get deltaBytes(){return deltaBytes},deltas,objects,activityLog,disableDelta(){deltaEnabled=false},enableDelta(){deltaEnabled=true},offline(){network=false},online(){network=true},loseResponse(){lost=true}};
}
let counter=0;
function viewer(s,id,localCache=cache(),summarize=null){
 let model=null,saved=0;
 const c=api.create({connect:async()=>({client:s.client(id),id}),validate:parse,summarize,adopt:m=>{model=m},markSaved:()=>saved++,closeView:()=>{model=null},cache:localCache,uuid:()=>String(++counter),setTimer:()=>0,clearTimer(){},setIntervalFn:()=>0,clearIntervalFn(){},confirmDiscard:()=>true});
 return {c,get model(){return model},get saved(){return saved},cache:localCache};
}
test('real XLSX is uploaded unchanged, other approved editor downloads latest, unauthorized account cannot see data',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b'),stranger=viewer(s,'stranger');
 assert.equal(await stranger.c.join(),false);assert.equal(stranger.c.state.status,'denied');assert.equal(stranger.model,null);
 assert.equal(await a.c.join(),true);assert.equal(a.c.state.status,'empty');
 const initial=bytes('P001','AUDIT');assert.equal(await a.c.initialize(initial),true);
 assert.equal(s.head.revision,0);assert.equal(await a.c.flush(),true);assert.equal(s.head.revision,1);
 assert.equal(await b.c.join(),true);assert.equal(b.model.records[0].login,'P001');
 const next=bytes('P001','PACK');await a.c.save(next);await a.c.flush();await b.c.refresh();
 assert.equal(b.c.state.revision,2);assert.equal(b.model.records[0].process,'PACK');
 s.members.delete('b');await b.c.refresh();assert.equal(b.c.state.active,false);assert.equal(b.model,null);
});
test('simultaneous work never overwrites newer workbook; conflict draft survives restart and has a recoverable backup',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b');
 await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));await a.c.flush();await b.c.join();
 await a.c.save(bytes('P001','PACK'));await b.c.save(bytes('P001','PICK'));
 await a.c.flush();assert.equal(await b.c.flush(),false);assert.equal(b.c.state.status,'conflict');assert.equal(s.head.revision,2);
 b.c.disconnect();const b2=viewer(s,'b',b.cache);await b2.c.join();assert.equal(b2.c.state.status,'conflict');assert.equal(b2.model.records[0].process,'PICK');
 await b2.c.acceptRemote();assert.equal(b2.model.records[0].process,'PACK');assert.equal(b2.c.state.hasBackup,true);assert.equal(parse(await b2.c.readBackup()).records[0].process,'PICK');
 assert.equal(s.head.revision,2);
});
test('offline edit stays local and retry publishes; lost response is not a double revision',async()=>{
 const s=server(),a=viewer(s,'a');await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));await a.c.flush();
 s.offline();await a.c.save(bytes('P002','PICK'));assert.equal(await a.c.flush(),false);assert.equal(a.c.state.dirty,true);assert.equal(s.head.revision,1);
 s.online();s.loseResponse();assert.equal(await a.c.flush(),false);assert.equal(s.head.revision,2);
 const uploads=s.uploadCount;assert.equal(await a.c.flush(),true);assert.equal(s.head.revision,2);assert.equal(s.uploadCount,uploads);assert.equal(a.c.state.dirty,false);
});
test('initialization refuses invalid files and local planner storage is not used by shared saves',async()=>{
 const s=server(),a=viewer(s,'a');await a.c.join();
 assert.equal(await a.c.initialize(new Uint8Array([0,1,2]).buffer),false);assert.equal(a.c.state.hasWorkbook,false);assert.equal(s.head.revision,0);
 const src=fs.readFileSync(require.resolve('../js/obsada-planner.js'),'utf8');
 assert.match(src,/async function init\(\)\{if\(shared\)return;try/);
 assert.match(src,/if\(shared\)\{\s*try\{const bytes=sharedWorkbookBytes\(\)/);
 assert.match(src,/if\(shared\)return shared\.flush/);
 const sql=fs.readFileSync(require.resolve('../supabase/obsada_shared_setup.sql'),'utf8');
 assert.match(sql,/revision=p_expected/);assert.match(sql,/revoke all on public\.mr_obsada_shared_head from anon, authenticated/);assert.match(sql,/false,31457280/);
});
test('two actual concurrent uploads race on the server CAS, not only on a prior read',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b');
 await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));await a.c.flush();await b.c.join();
 await a.c.save(bytes('P001','PACK'));await b.c.save(bytes('P001','PICK'));
 const results=await Promise.all([a.c.flush(),b.c.flush()]);
 assert.equal(results.filter(Boolean).length,1);assert.equal(s.head.revision,2);
 assert.equal([a.c.state.status,b.c.state.status].filter(x=>x==='conflict').length,1);
});
test('existing planner writes exact working XLSX in shared mode without opening local IndexedDB',async()=>{
 let localTouches=0,uploaded=null;
 const ctx={console,setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},Uint8Array,ArrayBuffer,Date,indexedDB:{open(){localTouches++;throw Error('local database must not open')}}};
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(require.resolve('../js/xlsx.js'),'utf8'),ctx);
 vm.runInContext(fs.readFileSync(require.resolve('../js/obsada-planner.js'),'utf8').replace('return {workerExt,','return {save,workerExt,'),ctx);
 const P=ctx.MRObsadaPlanner;
 const shared=P.create({reactive:x=>x,computed:f=>({get value(){return f()}}),roster:()=>[],source:()=>null,language:()=> 'en',shared:{save:async b=>{uploaded=b;return true},flush:async()=>true}});
 shared.adoptSharedDatabase(P.readDatabase(ctx.XLSX,ctx.XLSX.read(bytes('P001','AUDIT'),{type:'array'})));
 shared.state.records[0].process='PICK';await shared.save();
 assert.equal(P.readDatabase(ctx.XLSX,ctx.XLSX.read(uploaded,{type:'array'})).records[0].process,'PICK');
 shared.markSharedSaved();assert.equal(shared.state.dirty,false);
 assert.equal(await shared.chooseFolder(),false);assert.equal(localTouches,0);
 shared.disposeShared();assert.equal(shared.state.active,false);
});

function bigBytes({change=false,remove=false,append=false,complex=false,count=6500}={}){
 const records=Array.from({length:count},(_,i)=>({day:'2026-12-29',shift:'06-18',slot:0,login:'TEST'+String(i).padStart(6,'0'),process:'AUDIT',updated:'2026-12-29T05:00:00Z'}));
 if(change){records[200].process='NADWE';records[200].updated='2026-12-29T06:00:00Z';}
 if(remove)records.splice(500,1);
 if(append)records.push({day:'2026-12-29',shift:'06-18',slot:0,login:'TEST999999',process:'PICK',updated:'2026-12-29T06:00:00Z'});
 const wb=planner.buildWorkbook(XLSX,records);
 if(complex){XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['EXTRA'],['Arbitrary sheet bytes']]),'EXTRA_TEST');}
 return XLSX.write(wb,{type:'array',bookType:'xlsx'});
}
const exact=(a,b)=>assert.equal(Buffer.compare(Buffer.from(a),Buffer.from(b)),0);
test('byte delta recovers a megabyte-scale XLSX exactly: edit and additional sheet',async()=>{
 const base=bigBytes(),next=bigBytes({change:true,complex:true});
 const d=await api.makeDelta(base,next);assert.ok(d);const recovered=await api.applyDelta(base,d);exact(recovered,next);
 assert.deepEqual(parse(recovered),parse(next));assert.ok(JSON.stringify(d).length<50000);
 console.log('Synthetic workbook bytes:',base.byteLength,'delta JSON bytes:',JSON.stringify(d).length);
 const broken=structuredClone(d);broken.hash='0'.repeat(64);await assert.rejects(api.applyDelta(base,broken),/CHECKSUM/);
 await assert.rejects(api.applyDelta(next,d),/BASE/);
});
test('new clients receive a contiguous delta chain without a full download; legacy and damaged/missing deltas fall back',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b');
 await a.c.join();await a.c.initialize(bigBytes({count:1000}));await a.c.flush();await b.c.join();
 const downloads=s.downloadCount;
 for(const opts of [{change:true},{change:true,append:true},{change:true}]){
  await a.c.save(bigBytes({...opts,count:1000}));assert.equal(await a.c.flush(),true);
 }
 assert.equal(s.deltas.size,3);assert.equal(await b.c.refresh(),true);assert.equal(s.downloadCount,downloads);
 assert.equal(b.model.records.find(r=>r.login==='TEST000200').process,'NADWE');assert.ok(b.model.records.some(r=>r.login==='TEST000500'));assert.ok(!b.model.records.some(r=>r.login==='TEST999999'));
 await a.c.save(bigBytes({count:1000,change:false}));await a.c.flush();s.deltas.get(s.head.revision).delta.hash='0'.repeat(64);
 assert.equal(await b.c.refresh(),true);assert.equal(s.downloadCount,downloads+1);
 s.disableDelta();await a.c.save(bigBytes({count:1000,change:true}));assert.equal(await a.c.flush(),true);
 s.enableDelta();assert.equal(await b.c.refresh(),true);assert.equal(s.downloadCount,downloads+2);
 assert.equal(b.model.records.find(r=>r.login==='TEST000200').process,'NADWE');
 const beforeDelete=s.downloadCount;await a.c.save(bigBytes({count:1000,remove:true}));assert.equal(await a.c.flush(),true);assert.equal(await b.c.refresh(),true);assert.ok(!b.model.records.some(r=>r.login==='TEST000500'));assert.ok(s.downloadCount===beforeDelete||s.downloadCount===beforeDelete+1);
});
test('lost delta publication response recovers exact revision; resumed drafts publish through existing full-file path',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b');
 await a.c.join();await a.c.initialize(bigBytes({count:1000}));await a.c.flush();await b.c.join();
 await a.c.save(bigBytes({count:1000,change:true}));s.loseResponse();
 assert.equal(await a.c.flush(),false);assert.equal(s.head.revision,2);assert.equal(s.deltas.size,1);
 assert.equal(await a.c.flush(),true);assert.equal(s.head.revision,2);
 await b.c.refresh();assert.equal(b.model.records.find(r=>r.login==='TEST000200').process,'NADWE');
 await a.c.save(bigBytes({count:1000,remove:true}));a.c.disconnect();
 const a2=viewer(s,'a',a.cache);await a2.c.join();assert.equal(await a2.c.flush(),true);assert.equal(s.head.revision,3);assert.equal(s.deltas.size,1);
 await b.c.refresh();assert.ok(!b.model.records.some(r=>r.login==='TEST000500'));
});
test('random binary changes and offsets reconstruct exactly or cleanly decline oversized deltas',async()=>{
 const {randomBytes}=require('node:crypto');
 const a=randomBytes(450000);for(let n=0;n<12;n++){
  const position=(n*31817)%a.length;
  const b=Buffer.concat([a.subarray(0,position),randomBytes(100+n),a.subarray(position+17)]);
  const d=await api.makeDelta(a,b);assert.ok(d);exact(await api.applyDelta(a,d),b);
 }
 assert.equal(await api.makeDelta(a,randomBytes(a.length)),null);
});

test('adaptive polling, realtime events, offline and foreground recovery, batched saves',async()=>{
 const s=server(),client=s.client('a');let status,event,tick,timer,time=1000,shown=true,network=true;
 client.channel=()=>({on(_kind,_opts,fn){event=fn;return this},subscribe(fn){status=fn;return this}});
 const c=api.create({connect:async()=>({client,id:'a'}),validate:parse,adopt(){},markSaved(){},closeView(){},cache:cache(),uuid:()=>String(++counter),now:()=>time,visible:()=>shown,online:()=>network,setTimer:(fn,delay)=>{timer={fn,delay};return timer},clearTimer(){timer=null},setIntervalFn:fn=>{tick=fn;return 1},clearIntervalFn(){}});
 const settle=()=>new Promise(r=>setImmediate(r));
 await c.join();status('SUBSCRIBED');await settle();let n=s.headReads;
 time+=5000;tick();await settle();assert.equal(s.headReads,n);
 time+=25000;tick();await settle();assert.equal(s.headReads,++n);
 shown=false;time+=30000;tick();await settle();assert.equal(s.headReads,n);
 shown=true;network=false;tick();await settle();assert.equal(s.headReads,n);
 network=true;c.resume();await settle();assert.equal(s.headReads,++n);
 status('CHANNEL_ERROR');await settle();assert.equal(s.headReads,++n);
 time+=5000;tick();await settle();assert.equal(s.headReads,++n);
 event();event();await settle();await settle();assert.equal(s.headReads,n+2);
 await c.initialize(bytes('P001','AUDIT'));assert.equal(timer.delay,1500);
 time+=800;await c.save(bytes('P001','PICK'));assert.equal(timer.delay,1500);
 time+=800;await c.save(bytes('P001','PACK'));assert.equal(timer.delay,1500);
 assert.equal(s.head.revision,0);assert.equal(await c.flush(),true);assert.equal(s.head.revision,1);
 assert.equal(parse(s.objects.get(s.head.object_path)).records[0].process,'PACK');
 c.disconnect();n=s.headReads;event();status('SUBSCRIBED');tick();await settle();assert.equal(s.headReads,n);
});

test('activity summary describes only confirmed XLSX revision; conflict and lost response never create duplicates',async()=>{
 const {summarize}=require('../js/obsada-activity.js'),{compare}=require('../js/obsada-version-history.js');
 const fn=(a,b)=>summarize(a,b,compare),s=server(),a=viewer(s,'a',cache(),fn),b=viewer(s,'b',cache(),fn);
 await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));await a.c.flush();await b.c.join();
 await a.c.save(bytes('P001','PACK'));await b.c.save(bytes('P001','PICK'));assert.equal(s.activityLog.size,1);
 s.loseResponse();assert.equal(await a.c.flush(),false);assert.equal(s.activityLog.size,2);
 assert.equal(await a.c.flush(),true);assert.equal(s.activityLog.size,2);
 assert.equal(s.activityLog.get(2).rows[0].before,'AUDIT');assert.equal(s.activityLog.get(2).rows[0].after,'PACK');
 assert.equal(await b.c.flush(),false);assert.equal(s.activityLog.size,2);assert.equal(s.head.revision,2);
});
test('old backend fallback publishes workbook even without activity endpoint',async()=>{
 const s=server(),a=viewer(s,'a',cache(),()=>({v:1,counts:{},rows:[],other:[]}));s.disableDelta();
 await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));assert.equal(await a.c.flush(),true);
 assert.equal(s.head.revision,1);assert.equal(s.activityLog.size,0);
});

test('repeating an assignment preserves timestamps and changes only the affected hours',()=>{
 const day='2026-12-29',shift='06-18',login='P001',updated='2026-12-29T05:00:00Z';
 const rows=[0,1,2].map(slot=>({day,shift,slot,login,process:'AUDIT',updated}));
 assert.equal(planner.applyAssignment(rows,{day,shift,login,from:0,to:3,process:'AUDIT'}),rows);
 const more=planner.applyAssignment(rows,{day,shift,login,from:1,to:4,process:'AUDIT'});
 assert.equal(more.length,4);assert.equal(more.find(r=>r.slot===1).updated,updated);assert.equal(more.find(r=>r.slot===2).updated,updated);
 const changed=planner.applyAssignment(rows,{day,shift,login,from:1,to:3,process:'PACK'});
 assert.equal(changed.find(r=>r.slot===0).updated,updated);assert.equal(changed.find(r=>r.slot===1).process,'PACK');assert.notEqual(changed.find(r=>r.slot===1).updated,updated);
});

test('generated XLSX no-op, restarted draft and reverted batch never create revisions; actual metadata changes still publish',async()=>{
 const s=server(),a=viewer(s,'a');await a.c.join();
 const initial=bytes('P001','AUDIT');await a.c.initialize(initial);await a.c.flush();
 const uploads=s.uploadCount;
 await a.c.save(initial);await a.c.flush();assert.equal(s.head.revision,1);assert.equal(s.uploadCount,uploads);
 // Different XLSX generation metadata, same persisted planner data.
 await new Promise(r=>setTimeout(r,5));
 const regenerated=bytes('P001','AUDIT');
 assert.notEqual(Buffer.compare(Buffer.from(initial),Buffer.from(regenerated)),0);
 await a.c.save(regenerated,{generated:true});await a.c.flush();assert.equal(s.head.revision,1);assert.equal(s.uploadCount,uploads);assert.equal(a.c.state.dirty,false);
 await a.c.save(bytes('P001','PACK'),{generated:true});await a.c.save(regenerated,{generated:true});await a.c.flush();assert.equal(s.head.revision,1);
 await a.c.save(regenerated,{generated:true});a.c.disconnect();
 const a2=viewer(s,'a',a.cache);await a2.c.join();await a2.c.flush();assert.equal(s.head.revision,1);assert.equal(a2.c.state.dirty,false);assert.equal(await a.cache.read('a'),undefined);
 const model=parse(initial);model.records[0].updated='2026-12-29T05:30:00Z';
 const build=m=>XLSX.write(planner.buildWorkbook(XLSX,m.records,m.history,m.statuses,m.shiftTeams,m.stan,m.hiddenProcesses,m.confirmations,m.excludedHistory,m.teamTemplates,m.tombstones,m.teamGroups,m.competencies),{type:'array',bookType:'xlsx'});
 await a2.c.save(build(model),{generated:true});await a2.c.flush();assert.equal(s.head.revision,2,'persisted assignment timestamp is not ignored');
 model.competencies=[{login:'P001',process:'PACK',level:'independent',updated:'2026-12-29T05:30:00Z'}];
 await a2.c.save(build(model),{generated:true});await a2.c.flush();assert.equal(s.head.revision,3,'skills are not ignored');
 model.excludedHistory=['entry'];
 await a2.c.save(build(model),{generated:true});await a2.c.flush();assert.equal(s.head.revision,4,'exclusions are not ignored');
});

test('same-model guard refuses stale base and retains the conflicting draft',async()=>{
 const s=server(),a=viewer(s,'a'),b=viewer(s,'b');
 await a.c.join();await a.c.initialize(bytes('P001','AUDIT'));await a.c.flush();await b.c.join();
 await a.c.save(bytes('P001','AUDIT'),{generated:true});await b.c.save(bytes('P001','PACK'),{generated:true});await b.c.flush();
 assert.equal(await a.c.flush(),false);assert.equal(a.c.state.status,'conflict');assert.equal(a.c.state.dirty,true);assert.ok(await a.cache.read('a'));assert.equal(s.head.revision,2);
});

test('workbook worker executes real parser; fallback preserves bytes and invalid input is rejected without fallback',async()=>{
 const ctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};ctx.self=ctx;
 vm.createContext(ctx);
 ctx.importScripts=(...files)=>{for(const f of files)vm.runInContext(fs.readFileSync(require.resolve('../js/'+f.split('?')[0]),'utf8'),ctx);};
 let result;ctx.postMessage=m=>{result=m};
 vm.runInContext(fs.readFileSync(require.resolve('../js/obsada-workbook-worker.js'),'utf8'),ctx);
 const data=bytes('P001','AUDIT');ctx.onmessage({data});assert.equal(result.ok,true);assert.equal(JSON.stringify(result.model),JSON.stringify(parse(data)));
 let fallbackCalls=0,stops=0;
 class GoodWorker{postMessage(copy){ctx.onmessage({data:copy});queueMicrotask(()=>this.onmessage({data:result}));}terminate(){stops++}}
 const reader=api.workbookReader({validate:b=>{fallbackCalls++;return parse(b)},WorkerCtor:GoodWorker});
 assert.equal((await reader(data)).records[0].process,'AUDIT');assert.equal(fallbackCalls,0);assert.equal(stops,1);
 await assert.rejects(reader(new Uint8Array([0,1,2]).buffer));assert.equal(fallbackCalls,0);
 class BadWorker{constructor(){throw Error('worker blocked')}}
 const fallback=api.workbookReader({validate:b=>{fallbackCalls++;return parse(b)},WorkerCtor:BadWorker});
 assert.equal((await fallback(data)).records[0].process,'AUDIT');assert.equal(fallbackCalls,1);assert.ok(data.byteLength>0);
});
