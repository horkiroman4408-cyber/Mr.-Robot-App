/* Summaries are derived from committed workbook snapshots, not click tracking. */
(function(root){
'use strict';
const fields=['history','statuses','shiftTeams','teamGroups','teamTemplates','stan','hiddenProcesses','confirmations','excludedHistory','tombstones','competencies'];
const clip=(x,n)=>String(x??'').slice(0,n);
function summarize(before,after,compare){
 if(!before||!after)return null;
 const diff=compare(before,after,50);
 return {v:1,counts:diff.counts,other:diff.other.filter(x=>fields.includes(x)),rows:diff.rows.map(r=>({day:clip(r.day,10),shift:clip(r.shift,12),slot:Number(r.slot),login:clip(r.login,64),before:clip(r.before,80),after:clip(r.after,80),type:r.type}))};
}
function normalized(event){
 const raw=event.summary;
 const counts={added:0,removed:0,changed:0};
 if(raw?.v!==1||!raw.counts||!Array.isArray(raw.rows)||!Array.isArray(raw.other))return {...event,summary:null};
 for(const k of Object.keys(counts)){const n=Number(raw.counts[k]);counts[k]=Number.isSafeInteger(n)&&n>=0?n:0;}
 return {...event,summary:{counts,other:raw.other.filter(x=>fields.includes(x)),rows:raw.rows.slice(0,50).filter(r=>r&&['added','changed','removed'].includes(r.type)).map(r=>({day:clip(r.day,10),shift:clip(r.shift,12),slot:Number.isInteger(r.slot)&&r.slot>=0&&r.slot<48?r.slot:null,login:clip(r.login,64),before:clip(r.before,80),after:clip(r.after,80),type:r.type}))}};
}
function create({reactive=x=>x,connect,identity,now=()=>new Date()}){
 const s=reactive({status:'idle',busy:false,events:[],authors:[],author:'',kind:'all',period:'all',hasMore:false,error:'',expanded:{},});
 let epoch=0,request=0,queued=false;
 const valid=(t,r,id)=>epoch===t&&request===r&&id&&identity()===id;
 function reset(){epoch++;request++;queued=false;Object.assign(s,{status:'idle',busy:false,events:[],authors:[],author:'',kind:'all',period:'all',hasMore:false,error:'',expanded:{}});}
 function since(){if(s.period==='all')return null;const d=new Date(now());d.setHours(0,0,0,0);if(s.period==='week')d.setDate(d.getDate()-6);else if(s.period==='month')d.setDate(d.getDate()-29);return d.toISOString();}
 async function refresh(more=false,force=false){
  if(!identity())return false;
  if(s.busy&&!force){if(!more)queued=true;return false;}
  const t=epoch,r=++request,id=identity();s.busy=true;s.error='';
  const args={p_before:more?s.events.at(-1)?.revision:null,p_author:s.author||null,p_kind:s.kind,p_since:since()};
  try{
   const c=await connect();if(!valid(t,r,id)||c?.id!==id)return false;
   const response=await c.client.rpc('mr_obsada_activity',args);if(!valid(t,r,id))return false;
   if(response?.error)throw response.error;
   const rows=(response.data?.events||[]).slice(0,30).map(normalized);
   s.events=more?[...s.events,...rows.filter(x=>!s.events.some(y=>y.revision===x.revision))]:rows;
   s.authors=response.data?.authors||[];s.hasMore=(response.data?.events||[]).length>30;s.status='ready';return true;
  }catch(e){if(valid(t,r,id)){s.error=e?.code==='42501'?'denied':e?.code==='PGRST202'?'unavailable':'failed';s.status=s.error==='denied'?'denied':'error';s.events=[];s.authors=[];s.hasMore=false;}return false;}
  finally{if(valid(t,r,id)){s.busy=false;if(queued){queued=false;void refresh();}}}
 }
 function filter(){s.events=[];s.expanded={};s.hasMore=false;return refresh(false,true);}
 function toggle(rev){s.expanded[rev]=!s.expanded[rev];}
 return {s,reset,refresh,filter,toggle};
}
root.MRObsadaActivity={create,summarize,normalized};if(typeof module==='object'&&module.exports)module.exports=root.MRObsadaActivity;
})(typeof window==='undefined'?globalThis:window);
