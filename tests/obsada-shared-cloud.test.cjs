const {test}=require('node:test');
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
 let network=true,lost=false,uploadCount=0;
 const client=id=>({
  from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{if(!network)throw Error('offline');return {data:members.has(id)?{...head}:null};}})})}),
  channel:()=>({on(){return this},subscribe(){return this}}),removeChannel:async()=>{},
  storage:{from:()=>({
   async upload(path,blob){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};if(objects.has(path))return {error:{message:'already exists',statusCode:'409'}};objects.set(path,await blob.arrayBuffer());uploadCount++;return {data:{path}}},
   async download(path){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};return {data:new Blob([objects.get(path)])}}
  })},
  async rpc(_name,{p_expected,p_path}){if(!network)throw Error('offline');if(!members.has(id))return {error:{code:'42501'}};if(head.revision!==p_expected)return {error:{code:'40001',message:'OBSADA_REVISION_CONFLICT'}};head={revision:head.revision+1,object_path:p_path,updated_at:new Date().toISOString()};if(lost){lost=false;throw Error('response lost');}return {data:head.revision};}
 });
 return {client,members,get head(){return head},get uploadCount(){return uploadCount},offline(){network=false},online(){network=true},loseResponse(){lost=true}};
}
let counter=0;
function viewer(s,id,localCache=cache()){
 let model=null,saved=0;
 const c=api.create({connect:async()=>({client:s.client(id),id}),validate:parse,adopt:m=>{model=m},markSaved:()=>saved++,closeView:()=>{model=null},cache:localCache,uuid:()=>String(++counter),setTimer:()=>0,clearTimer(){},setIntervalFn:()=>0,clearIntervalFn(){},confirmDiscard:()=>true});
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
