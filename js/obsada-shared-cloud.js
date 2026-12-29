/* Shared Obsada: immutable XLSX objects and an atomic revision pointer.
 * Cloud drafts are isolated from the existing local planner database. */
(function(root){
'use strict';
const BUCKET='mr-obsada-shared', FILE='MrRobot_Obsada_Baza.xlsx', MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', MAX=30*1024*1024;
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
const isConflict=e=>e?.code==='40001'||String(e?.message||'').includes('OBSADA_REVISION_CONFLICT');
const isDenied=e=>e?.code==='42501'||e?.status===401||e?.status===403||/OBSADA_ACCESS_DENIED|JWT expired/i.test(e?.message||'');
const checkBytes=b=>{if(!b||!Number.isInteger(b.byteLength)||b.byteLength===0||b.byteLength>MAX)throw Error('OBSADA_FILE_SIZE');return b;};
function createCache(){
 const open=()=>new Promise((res,rej)=>{const r=root.indexedDB.open('mrrobot-obsada-shared-drafts-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
 async function tx(id,mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('drafts',mode),r=fn(t.objectStore('drafts'));let data;r.onsuccess=()=>{data=r.result};t.oncomplete=()=>resolve(data);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}finally{db.close();}}
 return {read:id=>tx(id,'readonly',s=>s.get(id)),write:(id,d)=>tx(id,'readwrite',s=>d?s.put(d,id):s.delete(id))};
}
function create({reactive=x=>x,connect,validate,adopt,markSaved,closeView,cache=createCache(),uuid=()=>root.crypto.randomUUID(),setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id),setIntervalFn=(fn,ms)=>setInterval(fn,ms),clearIntervalFn=id=>clearInterval(id),confirmDiscard=()=>false}){
 const state=reactive({active:false,hasWorkbook:false,status:'local',revision:0,updatedAt:'',dirty:false,cacheError:false,hasBackup:false,error:'',busy:false});
 let client=null,account='',epoch=0,head=null,pending=null,channel=null,interval=null,timer=null,operation=null,cacheTail=Promise.resolve();
 const current=t=>epoch===t&&!!client&&state.active;
 const recordError=e=>{state.error=String(e?.message||e||'unknown');state.status=isConflict(e)?'conflict':isDenied(e)?'denied':'offline';};
 function cacheWrite(id,data){const task=cacheTail.catch(()=>{}).then(()=>cache.write(id,data));cacheTail=task;return task;}
 function persist(){const t=epoch,id=account,draft=pending;return cacheWrite(id,draft).then(()=>{if(current(t))state.cacheError=false;return true;},()=>{if(current(t))state.cacheError=true;return false;});}
 async function fetchHead(c=client){return ok(await c.from('mr_obsada_shared_head').select('revision,object_path,updated_at').eq('id','main').maybeSingle());}
 function normalize(h){if(!h)return null;const revision=Number(h.revision);if(!Number.isSafeInteger(revision)||revision<0||((revision===0)!==!h.object_path))throw Error('OBSADA_INVALID_HEAD');return {revision,path:h.object_path||null,updatedAt:h.updated_at||''};}
 async function readWorkbook(h,c=client){const blob=ok(await c.storage.from(BUCKET).download(h.path));const bytes=checkBytes(await blob.arrayBuffer());return {bytes,model:validate(bytes)};}
 function disconnect({status='local'}={}){
  epoch++;if(timer!==null)clearTimer(timer);timer=null;if(interval!==null)clearIntervalFn(interval);interval=null;
  if(client&&channel)void Promise.resolve(client.removeChannel(channel)).catch(()=>{});channel=null;client=null;account='';head=null;pending=null;operation=null;
  closeView();Object.assign(state,{active:false,hasWorkbook:false,status,revision:0,updatedAt:'',dirty:false,cacheError:false,hasBackup:false,busy:false,error:''});
 }
 function schedule(){if(timer!==null)clearTimer(timer);timer=setTimer(()=>{timer=null;void flush();},500);}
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
    const model=validate(checkBytes(draft.bytes));adopt(model);pending=draft;state.dirty=true;state.hasWorkbook=true;state.status=draft.base===h.revision?'pending':'conflict';
   }else if(h.path){
    const model=(await readWorkbook(h)).model;if(!current(t))return false;adopt(model);state.hasWorkbook=true;state.status='ready';
   }else state.status='empty';
   if(!current(t))return false;
   channel=client.channel('mr-obsada-shared-head-'+uuid()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'mr_obsada_shared_head',filter:'id=eq.main'},()=>{void refresh();}).subscribe();
   interval=setIntervalFn(()=>{if(state.dirty&&state.status!=='conflict')void flush();else void refresh();},5000);
   if(pending&&state.status!=='conflict')schedule();
   return true;
  }catch(e){if(t===epoch){const status=isDenied(e)?'denied':'error';disconnect({status});state.error=String(e?.message||e);}return false;}
  finally{if(t===epoch)state.busy=false;}
 }
 // Capture before the first await. Even edits made while an earlier upload is
 // running replace only the local draft; the earlier upload remains immutable.
 async function save(bytes){
  if(!state.active||!client||!state.hasWorkbook)return false;
  checkBytes(bytes);validate(bytes);
  const old=pending;pending={bytes:bytes.slice(0),base:old?.base??head.revision,path:null};
  state.dirty=true;if(state.status!=='conflict')state.status='pending';
  const persisted=await persist();if(state.active&&state.status!=='conflict')schedule();return persisted;
 }
 async function initialize(bytes){
  if(!state.active||state.hasWorkbook||head?.revision!==0)return false;
  try{const model=validate(checkBytes(bytes));adopt(model);state.hasWorkbook=true;return await save(bytes);}catch(e){state.error=String(e?.message||e);return false;}
 }
 async function flush(){
  if(!state.active||!pending||state.status==='conflict'||operation)return false;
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
     // Store the unique path in the draft before sending it.
     if(!sent.path){sent.path='main/'+id+'/'+uuid()+'/'+FILE;await persist();}
     if(!current(t))return false;
     const upload=await c.storage.from(BUCKET).upload(sent.path,new Blob([sent.bytes],{type:MIME}),{contentType:MIME,upsert:false,cacheControl:'0'});
     if(upload?.error&&!/already exists|duplicate/i.test(String(upload.error.message||''))&&String(upload.error.statusCode)!=='409')throw upload.error;
     if(!current(t))return false;
     const next=Number(ok(await c.rpc('mr_obsada_publish',{p_expected:sent.base,p_path:sent.path})));
     if(!current(t))return false;
     if(next!==sent.base+1)throw Error('OBSADA_INVALID_REVISION');
     setHead({revision:next,path:sent.path,updatedAt:new Date().toISOString()});
    }
    if(pending===sent){pending=null;state.dirty=false;markSaved();state.status='ready';}
    else{pending.base=head.revision;pending.path=null;state.status='pending';}
    await persist();return true;
   }catch(e){if(current(t)){recordError(e);if(isDenied(e))disconnect({status:'denied'});}return false;}
  })();
  operation=task;try{return await task;}finally{if(operation===task)operation=null;if(current(t)&&pending&&state.status==='pending')schedule();}
 }
 async function refresh(){
  if(!state.active||operation)return false;
  const t=epoch,c=client;
  const task=(async()=>{
   try{
    const remote=normalize(await fetchHead(c));if(!current(t))return false;if(!remote){disconnect({status:'denied'});return false;}
    if(pending){
     if(pending.path&&remote.path===pending.path&&remote.revision===pending.base+1){setHead(remote);pending=null;state.dirty=false;markSaved();state.status='ready';await persist();}
     else if(remote.revision!==pending.base){setHead(remote);state.status='conflict';}
     else if(state.status!=='conflict'){state.status='pending';schedule();}
     return true;
    }
    if(remote.revision!==head?.revision||(!state.hasWorkbook&&remote.path)){
     if(remote.path){const model=(await readWorkbook(remote,c)).model;if(!current(t)||pending)return false;adopt(model);state.hasWorkbook=true;}
     setHead(remote);
    }
    state.status=remote.path?'ready':'empty';state.error='';return true;
   }catch(e){if(current(t)){recordError(e);if(isDenied(e))disconnect({status:'denied'});}return false;}
  })();
  operation=task;try{return await task;}finally{if(operation===task)operation=null;}
 }
 async function acceptRemote(){
  if(!state.active||!pending||operation||!confirmDiscard())return false;
  const t=epoch,c=client,original=pending;
  const task=(async()=>{
   try{const remote=normalize(await fetchHead(c));if(!current(t))return false;
    if(!remote?.path)throw Error('OBSADA_NO_REMOTE');
    const model=(await readWorkbook(remote,c)).model;if(!current(t)||pending!==original)return false;
    // Preserve the unsent workbook as a separate recoverable local backup.
    await cacheWrite(account+'|conflict-backup',original);if(!current(t)||pending!==original)return false;state.hasBackup=true;
    adopt(model);pending=null;setHead(remote);state.hasWorkbook=true;state.dirty=false;state.status='ready';await persist();return true;
   }catch(e){if(current(t))recordError(e);return false;}
  })();operation=task;try{return await task;}finally{if(operation===task)operation=null;}
 }
 async function readBackup(){const t=epoch,id=account;if(!state.active||!id)return null;const item=await cache.read(id+'|conflict-backup');return current(t)?item?.bytes||null:null;}
 return {state,join,disconnect,save,initialize,refresh,flush,acceptRemote,readBackup};
}
root.MRObsadaShared={create,createCache,FILE,MAX};
if(typeof module==='object'&&module.exports)module.exports=root.MRObsadaShared;
})(typeof window!=='undefined'?window:globalThis);
