/* Read-only published Obsada assignments for employee profiles.
 * No draft access, uploads, publish RPCs, planner instance or persistent cache. */
(function(root){
'use strict';
const BUCKET='mr-obsada-shared',MAX=30*1024*1024;
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
const denied=e=>e?.code==='42501'||e?.status===401||e?.status===403||/OBSADA_ACCESS_DENIED|JWT expired/i.test(e?.message||'');
function create({reactive=x=>x,connect,identity,validate,online=()=>root.navigator?.onLine!==false}){
 const state=reactive({status:'idle',revision:0,records:[],busy:false});
 let epoch=0,cache=null,pending=null;
 const valid=(t,id)=>t===epoch&&!!id&&identity()===id;
 function reset(){epoch++;cache=null;pending=null;Object.assign(state,{status:'idle',revision:0,records:[],busy:false});}
 function refresh(){
  const id=identity();
  if(!id){reset();return Promise.resolve(false);}
  if(pending?.id===id)return pending.task;
  if(cache&&cache.id!==id)reset();
  const t=++epoch;
  // Do not display a cached snapshot until the server rechecks membership and head.
  Object.assign(state,{status:'loading',busy:true,records:[],revision:0});
  const task=(async()=>{
   try{
    if(!online())throw Error('OFFLINE');
    const connection=await connect();
    if(!valid(t,id))return false;
    if(connection?.id!==id||!connection.client)throw Object.assign(Error('OBSADA_ACCESS_DENIED'),{code:'42501'});
    const client=connection.client;
    const h=ok(await client.from('mr_obsada_shared_head').select('revision,object_path').eq('id','main').maybeSingle());
    if(!valid(t,id))return false;
    if(!h)throw Object.assign(Error('OBSADA_ACCESS_DENIED'),{code:'42501'});
    const revision=Number(h.revision),path=h.object_path||null;
    if(!Number.isSafeInteger(revision)||revision<0||((revision===0)!==!path)|| (path&&typeof path!=='string'))throw Error('INVALID_OBSADA_HEAD');
    if(!path){cache=null;Object.assign(state,{status:'empty',revision,records:[]});return true;}
    if(!cache||cache.id!==id||cache.revision!==revision||cache.path!==path){
     const blob=ok(await client.storage.from(BUCKET).download(path));
     if(!valid(t,id))return false;
     if(!blob||blob.size>MAX)throw Error('OBSADA_FILE_SIZE');
     const bytes=await blob.arrayBuffer();
     if(!valid(t,id))return false;
     if(!bytes?.byteLength||bytes.byteLength>MAX)throw Error('OBSADA_FILE_SIZE');
     const model=await validate(bytes);
     if(!valid(t,id))return false;
     if(!Array.isArray(model?.records))throw Error('INVALID_OBSADA_RECORDS');
     cache={id,revision,path,records:model.records};
    }
    Object.assign(state,{status:'ready',revision,records:cache.records});
    return true;
   }catch(e){
    if(valid(t,id)){
     // Access may have been revoked; never show unverified old records.
     cache=null;Object.assign(state,{status:denied(e)?'denied':(!online()||e?.message==='OFFLINE'?'offline':'error'),records:[],revision:0});
    }
    return false;
   }finally{
    if(valid(t,id))state.busy=false;
   }
  })();
  pending={id,task};
  task.then(()=>{if(pending?.task===task)pending=null;},()=>{if(pending?.task===task)pending=null;});
  return task;
 }
 return {state,refresh,reset};
}
root.MREmployeeProcessCloud={create};
if(typeof module==='object'&&module.exports)module.exports=root.MREmployeeProcessCloud;
})(typeof window==='undefined'?globalThis:window);
