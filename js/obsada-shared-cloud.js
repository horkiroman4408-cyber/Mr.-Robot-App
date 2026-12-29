/* Shared Obsada: immutable XLSX objects and an atomic revision pointer.
 * Cloud drafts are isolated from the existing local planner database. */
(function(root){
'use strict';
const BUCKET='mr-obsada-shared', FILE='MrRobot_Obsada_Baza.xlsx', MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', MAX=30*1024*1024;
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
const isConflict=e=>e?.code==='40001'||String(e?.message||'').includes('OBSADA_REVISION_CONFLICT');
const isDenied=e=>e?.code==='42501'||e?.status===401||e?.status===403||/OBSADA_ACCESS_DENIED|JWT expired/i.test(e?.message||'');
const checkBytes=b=>{if(!b||!Number.isInteger(b.byteLength)||b.byteLength===0||b.byteLength>MAX)throw Error('OBSADA_FILE_SIZE');return b;};
// Exact-byte delta v1. The authoritative object is always the uploaded XLSX.
// Fixed base blocks + rolling target hash recover matches after insertion/deletion.
// SHA-256 checks the entire reconstructed workbook, not just individual sheets.
const BLOCK=512, DELTA_LIMIT=120000, MAX_CHAIN=8, MAX_OPS=2048;
const SYNC={fallbackMs:5000,healthyMs:30000,debounceMs:1500,maxBatchMs:5000};
const asBytes=b=>b instanceof Uint8Array?b:new Uint8Array(b);
// Strict equality of all parsed persisted fields (including edit timestamps,
// tombstones, skills and imported history). Only for planner-generated files.
function sameModel(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const ak=Object.keys(a),bk=Object.keys(b);
 return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&sameModel(a[k],b[k]));
}
function sameBytes(a,b){if(!a||!b||a.byteLength!==b.byteLength)return false;const x=asBytes(a),y=asBytes(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;}
const hashBytes=async b=>Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function encode(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return root.btoa(s);}
function decode(s){const raw=root.atob(s);return Uint8Array.from(raw,c=>c.charCodeAt(0));}
function blockHash(b,start){let h=0;for(let i=start;i<start+BLOCK;i++)h=(Math.imul(h,31)+b[i])|0;return h;}
async function makeDelta(base,target){
 if(!root.crypto?.subtle||!root.btoa||!root.atob)return null;
 const a=asBytes(checkBytes(base)),b=asBytes(checkBytes(target));
 if(a.length<BLOCK||b.length<BLOCK)return null;
 const index=new Map(),ops=[];let power=1,literalBytes=0;
 for(let i=1;i<BLOCK;i++)power=Math.imul(power,31);
 for(let i=0;i+BLOCK<=a.length;i+=BLOCK){const h=blockHash(a,i),list=index.get(h);if(!list)index.set(h,[i]);else if(list.length<4)list.push(i);}
 let p=0,literal=0,h=blockHash(b,0);
 function emitLiteral(end){if(end===literal)return true;literalBytes+=end-literal;if(literalBytes>85000)return false;ops.push(encode(b.subarray(literal,end)));return ops.length<=MAX_OPS;}
 while(p+BLOCK<=b.length){
  let match=-1,run=0;
  for(const off of index.get(h)||[]){
   let n=0;while(n<BLOCK&&a[off+n]===b[p+n])n++;
   if(n===BLOCK){
    while(off+n<a.length&&p+n<b.length&&a[off+n]===b[p+n])n++;
    if(n>run){run=n;match=off;}
    if(p+n===b.length)break;
   }
  }
  if(match<0){
   if(p+1+BLOCK<=b.length)h=(Math.imul((h-Math.imul(b[p],power))|0,31)+b[p+BLOCK])|0;
   p++;if(literalBytes+p-literal>85000)return null;continue;
  }
  if(!emitLiteral(p))return null;
  const prev=ops[ops.length-1];
  if(Array.isArray(prev)&&prev[0]+prev[1]===match)prev[1]+=run;else ops.push([match,run]);
  if(ops.length>MAX_OPS)return null;
  p+=run;literal=p;if(p+BLOCK<=b.length)h=blockHash(b,p);
 }
 if(!emitLiteral(b.length))return null;
 const delta={v:1,base:await hashBytes(a),hash:await hashBytes(b),size:b.length,ops};
 const size=JSON.stringify(delta).length;
 return size<=DELTA_LIMIT&&size<b.length*0.75?delta:null;
}
async function applyDelta(base,d){
 const a=asBytes(checkBytes(base));
 if(!d||d.v!==1||!Number.isInteger(d.size)||d.size<=0||d.size>MAX||!Array.isArray(d.ops)||d.ops.length>MAX_OPS||JSON.stringify(d).length>DELTA_LIMIT||!/^([a-f0-9]{64})$/.test(d.base)||!/^([a-f0-9]{64})$/.test(d.hash))throw Error('OBSADA_INVALID_DELTA');
 if(await hashBytes(a)!==d.base)throw Error('OBSADA_DELTA_BASE');
 const b=new Uint8Array(d.size);let p=0;
 for(const op of d.ops){
  let bytes;
  if(Array.isArray(op)&&op.length===2){
   const [off,len]=op;if(!Number.isSafeInteger(off)||!Number.isSafeInteger(len)||off<0||len<=0||off+len>a.length)throw Error('OBSADA_INVALID_DELTA_COPY');
   bytes=a.subarray(off,off+len);
  }else if(typeof op==='string'&&op.length>0&&op.length<=DELTA_LIMIT){bytes=decode(op);}
  else throw Error('OBSADA_INVALID_DELTA_OP');
  if(p+bytes.length>b.length)throw Error('OBSADA_DELTA_OVERFLOW');b.set(bytes,p);p+=bytes.length;
 }
 if(p!==b.length||await hashBytes(b)!==d.hash)throw Error('OBSADA_DELTA_CHECKSUM');
 return b.buffer;
}
const rejectedDeltaRpc=e=>typeof e?.code==='string'&&/^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(e.code)&&!isConflict(e);

function createCache(){
 const open=()=>new Promise((res,rej)=>{const r=root.indexedDB.open('mrrobot-obsada-shared-drafts-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
 async function tx(id,mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('drafts',mode),r=fn(t.objectStore('drafts'));let data;r.onsuccess=()=>{data=r.result};t.oncomplete=()=>resolve(data);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}finally{db.close();}}
 return {read:id=>tx(id,'readonly',s=>s.get(id)),write:(id,d)=>tx(id,'readwrite',s=>d?s.put(d,id):s.delete(id))};
}
function create({reactive=x=>x,connect,validate,validateAsync=validate,summarize=null,adopt,markSaved,closeView,cache=createCache(),uuid=()=>root.crypto.randomUUID(),setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id),setIntervalFn=(fn,ms)=>setInterval(fn,ms),clearIntervalFn=id=>clearInterval(id),confirmDiscard=()=>false,now=()=>Date.now(),visible=()=>root.document?.visibilityState!=='hidden',online=()=>root.navigator?.onLine!==false}){
 const state=reactive({active:false,hasWorkbook:false,status:'local',revision:0,updatedAt:'',dirty:false,cacheError:false,hasBackup:false,error:'',busy:false});
 let client=null,account='',epoch=0,head=null,baseline=null,pending=null,channel=null,interval=null,timer=null,operation=null,cacheTail=Promise.resolve();
 const models=new WeakMap();
 let realtime=false,lastCheck=-Infinity,queuedRemote=false,batchStart=null;
 const current=t=>epoch===t&&!!client&&state.active;
 const recordError=e=>{state.error=String(e?.message||e||'unknown');state.status=isConflict(e)?'conflict':isDenied(e)?'denied':'offline';};
 function cacheWrite(id,data){const task=cacheTail.catch(()=>{}).then(()=>cache.write(id,data));cacheTail=task;return task;}
 function persist(){const t=epoch,id=account,draft=pending;return cacheWrite(id,draft).then(()=>{if(current(t))state.cacheError=false;return true;},()=>{if(current(t))state.cacheError=true;return false;});}
 async function fetchHead(c=client){const t=epoch;lastCheck=now();const result=ok(await c.from('mr_obsada_shared_head').select('revision,object_path,updated_at').eq('id','main').maybeSingle());if(t===epoch)lastCheck=now();return result;}
 function normalize(h){if(!h)return null;const revision=Number(h.revision);if(!Number.isSafeInteger(revision)||revision<0||((revision===0)!==!h.object_path))throw Error('OBSADA_INVALID_HEAD');return {revision,path:h.object_path||null,updatedAt:h.updated_at||''};}
 async function readWorkbook(h,c=client){const blob=ok(await c.storage.from(BUCKET).download(h.path));const bytes=checkBytes(await blob.arrayBuffer());return {bytes,model:await validateAsync(bytes)};}
 // Read only a short contiguous chain; any missing/invalid delta returns to XLSX.
 async function readLatest(h,c=client){
  const base=baseline;
  if(base&&h.revision>base.revision&&h.revision-base.revision<=MAX_CHAIN&&root.crypto?.subtle){
   try{
    const rows=ok(await c.rpc('mr_obsada_get_deltas',{p_from:base.revision,p_to:h.revision}));
    if(!Array.isArray(rows)||rows.length!==h.revision-base.revision)throw Error('OBSADA_DELTA_GAP');
    let bytes=base.bytes;
    for(let i=0;i<rows.length;i++){
     if(Number(rows[i].revision)!==base.revision+i+1)throw Error('OBSADA_DELTA_GAP');
     bytes=await applyDelta(bytes,rows[i].delta);
    }
    if(rows[rows.length-1].object_path!==h.path)throw Error('OBSADA_DELTA_PATH');
    return {bytes,model:await validateAsync(bytes)};
   }catch(_){/* any auxiliary read failure: original storage ACL still applies */}
  }
  return readWorkbook(h,c);
 }
 function remember(h,bytes,model){baseline={revision:h.revision,bytes,model};}
 async function publish(c,sent,t){
  let delta=null;
  if(baseline?.revision===sent.base){
   try{delta=await makeDelta(baseline.bytes,sent.bytes);}catch(_){/* optimization only */}
  }
  if(!current(t))throw Error('OBSADA_DISCONNECTED');
  if(summarize){
   let summary=null;
   try{if(baseline?.revision===sent.base)summary=summarize(baseline.model||validate(baseline.bytes),models.get(sent)||validate(sent.bytes));else if(sent.base===0)summary=summarize({},models.get(sent)||validate(sent.bytes));}catch(_){/* activity metadata remains optional */}
   if(!current(t))throw Error('OBSADA_DISCONNECTED');
   const r=await c.rpc('mr_obsada_publish_activity',{p_expected:sent.base,p_path:sent.path,p_delta:delta,p_summary:summary});
   if(!r?.error)return ok(r);
   if(r.error.code!=='PGRST202'&&r.error.code!=='42883')throw r.error;
  }
  if(delta){
   const r=await c.rpc('mr_obsada_publish_delta',{p_expected:sent.base,p_path:sent.path,p_delta:delta});
   if(!r?.error)return ok(r);
   if(!rejectedDeltaRpc(r.error))throw r.error;
   // Retry the original RPC after a definitive server rejection (it still checks CAS and auth).
   // A lost response is handled by the existing immutable-path recovery.
  }
  if(!current(t))throw Error('OBSADA_DISCONNECTED');
  return ok(await c.rpc('mr_obsada_publish',{p_expected:sent.base,p_path:sent.path}));
 }
 function disconnect({status='local'}={}){
  epoch++;realtime=false;queuedRemote=false;batchStart=null;lastCheck=-Infinity;if(timer!==null)clearTimer(timer);timer=null;if(interval!==null)clearIntervalFn(interval);interval=null;
  if(client&&channel)void Promise.resolve(client.removeChannel(channel)).catch(()=>{});channel=null;client=null;account='';head=null;baseline=null;pending=null;operation=null;
  closeView();Object.assign(state,{active:false,hasWorkbook:false,status,revision:0,updatedAt:'',dirty:false,cacheError:false,hasBackup:false,busy:false,error:''});
 }
 function schedule(){
  if(!state.active||!pending||state.status==='conflict')return;
  if(timer!==null)clearTimer(timer);
  if(batchStart===null)batchStart=now();
  const delay=Math.max(0,Math.min(SYNC.debounceMs,SYNC.maxBatchMs-(now()-batchStart)));
  timer=setTimer(()=>{timer=null;batchStart=null;if(online())void flush();},delay);
 }
 function requestRemote(t=epoch){
  if(!current(t)||!online())return;
  if(operation){queuedRemote=true;return;}
  void refresh();
 }
 function finish(task,t){
  if(operation===task)operation=null;
  if(!current(t))return;
  if(queuedRemote){queuedRemote=false;requestRemote(t);}
  else if(pending&&state.status==='pending'&&timer===null)schedule();
 }
 function poll(t){
  if(!current(t)||!online()||operation)return;
  if(pending&&state.status!=='conflict'){
   // An active debounce owns the next upload; poll is a retry, not a second publisher.
   if(timer===null)void flush();
   return;
  }
  if(!visible())return;
  if(now()-lastCheck>=(realtime?SYNC.healthyMs:SYNC.fallbackMs))void refresh();
 }
 function resume(){
  if(!state.active||!online())return;
  if(pending&&state.status!=='conflict'){if(!operation&&timer===null)void flush();else if(operation)queuedRemote=true;}
  else requestRemote();
 }
 function setHead(h){head=h;state.revision=h.revision;state.updatedAt=h.updatedAt;}
 async function join(){
  if(state.active||state.busy)return false;
  const t=++epoch;state.busy=true;state.status='connecting';state.error='';
  try{
   const identity=await connect();if(t!==epoch)return false;
   if(!identity?.client||!identity?.id)throw Object.assign(Error('OBSADA_ACCESS_DENIED'),{code:'42501'});
   const h=normalize(await fetchHead(identity.client));if(t!==epoch)return false;
   if(!h)throw Object.assign(Error('OBSADA_ACCESS_DENIED'),{code:'42501'});
   client=identity.client;account=identity.id;state.active=true;setHead(h);
   let draft=null;try{draft=await cache.read(account);const backup=await cache.read(account+'|conflict-backup');if(current(t))state.hasBackup=!!backup?.bytes;}catch(_){state.cacheError=true;}
   if(!current(t))return false;
   if(draft?.bytes&&Number.isSafeInteger(draft.base)){
    const model=await validateAsync(checkBytes(draft.bytes));if(!current(t))return false;adopt(model);pending=draft;models.set(draft,model);state.dirty=true;state.hasWorkbook=true;state.status=draft.base===h.revision?'pending':'conflict';
   }else if(h.path){
    const data=await readWorkbook(h);if(!current(t))return false;adopt(data.model);remember(h,data.bytes,data.model);state.hasWorkbook=true;state.status='ready';
   }else state.status='empty';
   if(!current(t))return false;
   channel=client.channel('mr-obsada-shared-head-'+uuid()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'mr_obsada_shared_head',filter:'id=eq.main'},()=>requestRemote(t)).subscribe(status=>{
    if(!current(t))return;
    if(status==='SUBSCRIBED'){realtime=true;requestRemote(t);}
    else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){realtime=false;if(visible())requestRemote(t);}
   });
   interval=setIntervalFn(()=>poll(t),SYNC.fallbackMs);
   if(pending&&state.status!=='conflict')schedule();
   return true;
  }catch(e){if(t===epoch){const status=isDenied(e)?'denied':'error';disconnect({status});state.error=String(e?.message||e);}return false;}
  finally{if(t===epoch)state.busy=false;}
 }
 // Capture before the first await. Even edits made while an earlier upload is
 // running replace only the local draft; the earlier upload remains immutable.
 async function save(bytes,{generated=false}={}){
  if(!state.active||!client||!state.hasWorkbook)return false;
  checkBytes(bytes);const model=validate(bytes);
  const old=pending;pending={bytes:bytes.slice(0),base:old?.base??head.revision,path:null,generated:generated===true};models.set(pending,model);
  state.dirty=true;if(state.status!=='conflict')state.status='pending';
  const t=epoch;const persisted=await persist();if(current(t)&&state.status!=='conflict')schedule();return persisted;
 }
 async function initialize(bytes){
  if(!state.active||state.hasWorkbook||head?.revision!==0)return false;
  try{const model=validate(checkBytes(bytes));adopt(model);state.hasWorkbook=true;return await save(bytes);}catch(e){state.error=String(e?.message||e);return false;}
 }
 async function flush(){
  if(!state.active||!pending||state.status==='conflict'||operation)return false;
  if(timer!==null)clearTimer(timer);timer=null;batchStart=null;
  const t=epoch,c=client,id=account,sent=pending;
  const task=(async()=>{
   try{
    state.status='saving';state.error='';
    // A previous response may have been lost. Compare the immutable object path
    // before retrying instead of committing a duplicate revision.
    const remote=normalize(await fetchHead(c));if(!current(t))return false;
    if(!remote){disconnect({status:'denied'});return false;}
    if(sent.path&&remote.path===sent.path&&remote.revision===sent.base+1){
     setHead(remote);
    }else{
     if(remote.revision!==sent.base){setHead(remote);state.status='conflict';return false;}
     if((summarize||sent.generated)&&sent.base>0&&baseline?.revision!==sent.base){try{const baseData=await readWorkbook(remote,c);if(current(t))remember(remote,baseData.bytes,baseData.model);}catch(_){/* no details, still publish */}}
     if(!current(t))return false;
     // Recheck the server head first: never discard a conflicting draft.
     // Generated XLSX headers and automatic time-status cells can differ while
     // every persisted planner field remains identical to the committed model.
     if(sent.base>0&&baseline?.revision===sent.base&&(sameBytes(baseline.bytes,sent.bytes)||
       (sent.generated===true&&sameModel(baseline.model,models.get(sent)||validate(sent.bytes))))){
      if(pending===sent){pending=null;state.dirty=false;markSaved();state.status='ready';}
      else state.status='pending';
      await persist();return true;
     }
     // Store the unique path in the draft before sending it.
     if(!sent.path){sent.path='main/'+id+'/'+uuid()+'/'+FILE;await persist();}
     if(!current(t))return false;
     const upload=await c.storage.from(BUCKET).upload(sent.path,new Blob([sent.bytes],{type:MIME}),{contentType:MIME,upsert:false,cacheControl:'0'});
     if(upload?.error&&!/already exists|duplicate/i.test(String(upload.error.message||''))&&String(upload.error.statusCode)!=='409')throw upload.error;
     if(!current(t))return false;
     const next=Number(await publish(c,sent,t));
     if(!current(t))return false;
     if(next!==sent.base+1)throw Error('OBSADA_INVALID_REVISION');
     setHead({revision:next,path:sent.path,updatedAt:new Date().toISOString()});
    }
    remember(head,sent.bytes,models.get(sent));
    if(pending===sent){pending=null;state.dirty=false;markSaved();state.status='ready';}
    else{pending.base=head.revision;pending.path=null;state.status='pending';}
    await persist();return true;
   }catch(e){if(current(t)){recordError(e);if(isDenied(e))disconnect({status:'denied'});}return false;}
  })();
  operation=task;try{return await task;}finally{finish(task,t);}
 }
 async function refresh(){
  if(!state.active||operation)return false;
  const t=epoch,c=client;
  const task=(async()=>{
   try{
    const remote=normalize(await fetchHead(c));if(!current(t))return false;if(!remote){disconnect({status:'denied'});return false;}
    if(pending){
     if(pending.path&&remote.path===pending.path&&remote.revision===pending.base+1){setHead(remote);remember(remote,pending.bytes,models.get(pending));pending=null;state.dirty=false;markSaved();state.status='ready';await persist();}
     else if(remote.revision!==pending.base){setHead(remote);state.status='conflict';}
     else if(state.status!=='conflict'){state.status='pending';if(timer===null)schedule();}
     return true;
    }
    if(remote.revision!==head?.revision||(!state.hasWorkbook&&remote.path)){
     if(remote.path){const data=await readLatest(remote,c);if(!current(t)||pending)return false;adopt(data.model);remember(remote,data.bytes,data.model);state.hasWorkbook=true;}
     setHead(remote);
    }
    state.status=remote.path?'ready':'empty';state.error='';return true;
   }catch(e){if(current(t)){recordError(e);if(isDenied(e))disconnect({status:'denied'});}return false;}
  })();
  operation=task;try{return await task;}finally{finish(task,t);}
 }
 async function acceptRemote(){
  if(!state.active||!pending||operation||!confirmDiscard())return false;
  const t=epoch,c=client,original=pending;
  const task=(async()=>{
   try{const remote=normalize(await fetchHead(c));if(!current(t))return false;
    if(!remote?.path)throw Error('OBSADA_NO_REMOTE');
    const data=await readWorkbook(remote,c);if(!current(t)||pending!==original)return false;
    // Preserve the unsent workbook as a separate recoverable local backup.
    await cacheWrite(account+'|conflict-backup',original);if(!current(t)||pending!==original)return false;state.hasBackup=true;
    adopt(data.model);remember(remote,data.bytes,data.model);pending=null;setHead(remote);state.hasWorkbook=true;state.dirty=false;state.status='ready';await persist();return true;
   }catch(e){if(current(t))recordError(e);return false;}
  })();operation=task;try{return await task;}finally{finish(task,t);}
 }
 async function readBackup(){const t=epoch,id=account;if(!state.active||!id)return null;const item=await cache.read(id+'|conflict-backup');return current(t)?item?.bytes||null:null;}
 return {state,join,disconnect,save,initialize,refresh,flush,resume,acceptRemote,readBackup};
}
function workbookReader({validate,WorkerCtor=root.Worker,url='js/obsada-workbook-worker.js?v=4.2.1',timeoutMs=45000}){
 return bytes=>{
  if(typeof WorkerCtor!=='function')return Promise.resolve().then(()=>validate(bytes));
  return new Promise((resolve,reject)=>{
   let worker=null,timer=null,done=false;
   const finish=(fn,value)=>{if(done)return;done=true;clearTimeout(timer);worker?.terminate();fn(value);};
   const fallback=()=>{if(done)return;finish(resolve,Promise.resolve().then(()=>validate(bytes)));};
   try{
    worker=new WorkerCtor(url);
    worker.onmessage=e=>{if(e.data?.ok===true)finish(resolve,e.data.model);else if(e.data?.ok===false)finish(reject,Error(e.data.error||'INVALID_OBSADA_WORKBOOK'));else fallback();};
    worker.onerror=fallback;worker.onmessageerror=fallback;
    timer=setTimeout(fallback,timeoutMs);
    const copy=asBytes(bytes).slice().buffer;worker.postMessage(copy,[copy]);
   }catch(_){fallback();}
  });
 };
}
root.MRObsadaShared={create,createCache,FILE,MAX,makeDelta,applyDelta,workbookReader};
if(typeof module==='object'&&module.exports)module.exports=root.MRObsadaShared;
})(typeof window!=='undefined'?window:globalThis);
