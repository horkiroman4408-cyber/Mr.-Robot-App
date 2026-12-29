/* Lightweight per-profile inbox. Only read markers are persisted, never notification payloads. */
(function(root){
'use strict';
const LIMIT=30,READ_LIMIT=256,INTERVAL=120000;
function create({reactive=x=>x,connect,profile,cloudId,eligible,visible=()=>true,online=()=>true,storage,now=()=>Date.now()}){
 const s=reactive({profile:'',remote:[],local:[],read:[],floor:null,busy:false,error:'',filter:'all'});
 let epoch=0,last=-Infinity;
 const key=id=>'mrrobot.notification-read:v1:'+id;
 function persist(){if(!s.profile)return;try{storage?.setItem(key(s.profile),JSON.stringify({floor:s.floor,read:s.read.slice(-READ_LIMIT)}));}catch(_){}}
 function sync(){
  const id=profile()||'';if(s.profile===id)return;
  epoch++;last=-Infinity;let saved={};if(id)try{saved=JSON.parse(storage?.getItem(key(id))||'{}')||{};}catch(_){}
  Object.assign(s,{profile:id,remote:[],local:[],read:Array.isArray(saved.read)?saved.read.filter(x=>typeof x==='string').slice(-READ_LIMIT):[],floor:Number.isSafeInteger(saved.floor)&&saved.floor>=0?saved.floor:null,busy:false,error:'',filter:'all'});
 }
 function isRead(e){return s.read.includes(e.id)||(e.source==='obsada'&&e.revision<=Number(s.floor||0));}
 function mark(id){if(!s.read.includes(id)){s.read=[...s.read,id].slice(-READ_LIMIT);persist();}}
 function markAll(){const rev=Math.max(s.floor||0,...s.remote.map(x=>x.revision));s.floor=rev||s.floor;for(const e of s.local)if(!s.read.includes(e.id))s.read.push(e.id);s.read=s.read.slice(-READ_LIMIT);persist();}
 function put(event){
  sync();if(!s.profile||!event?.id)return;
  const old=s.local.find(x=>x.id===event.id);
  if(old)return;
  s.local=[{...event,date:event.date||new Date(now()).toISOString()},...s.local].slice(0,LIMIT);
 }
 function remove(id){s.local=s.local.filter(e=>e.id!==id);}
 function clearRemote(){epoch++;last=-Infinity;s.remote=[];s.busy=false;s.error='';}
 async function refresh(force=false){
  sync();const id=cloudId();
  if(!s.profile||!id||!eligible()||!visible()||!online()||s.busy)return false;
  if(now()-last<(force?10000:INTERVAL))return false;
  last=now();const t=epoch;s.busy=true;s.error='';
  const valid=()=>t===epoch&&id===cloudId()&&s.profile===profile()&&eligible();
  try{
   const c=await connect();if(!valid()||c?.id!==id)return false;
   const since=new Date(now()-7*86400000).toISOString();
   const r=await c.client.rpc('mr_obsada_activity',{p_before:null,p_author:null,p_kind:'all',p_since:since});
   if(!valid())return false;
   if(r?.error)throw r.error;
   const all=(Array.isArray(r?.data?.events)?r.data.events:[]).slice(0,30).filter(e=>Number.isSafeInteger(e.revision)&&e.revision>0);
   if(s.floor===null){s.floor=Math.max(0,...all.map(x=>x.revision));persist();}
   const normalize=root.MRObsadaActivity?.normalized||((e)=>e);
   // No employee-level details in the inbox; full audit log is available separately.
   s.remote=all.filter(e=>e.actor_id!==id).map(e=>{const n=normalize(e);return {id:'obsada:'+e.revision,revision:e.revision,source:'obsada',date:e.published_at,author:e.author||'',avatar:e.avatar,restored_from:e.restored_from,summary:n.summary?{counts:n.summary.counts,other:n.summary.other}:null};});
   return true;
  }catch(e){if(valid()){s.error=e?.code==='42501'?'denied':'failed';if(s.error==='denied')s.remote=[];}return false;}
  finally{if(t===epoch)s.busy=false;}
 }
 function events(){return [...s.remote,...s.local].sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)||Number(b.revision||0)-Number(a.revision||0));}
 return {s,sync,put,remove,refresh,clearRemote,mark,markAll,isRead,events,unread:()=>events().filter(e=>!isRead(e)).length};
}
root.MRNotificationCenter={create};if(typeof module==='object'&&module.exports)module.exports=root.MRNotificationCenter;
})(typeof window==='undefined'?globalThis:window);
