/* Per-profile inbox. Persistent history contains safe catalog metadata only; raw messages never leave memory. */
(function(root){
'use strict';
const LIMIT=100,READ_LIMIT=256,INTERVAL=60000,RETENTION=7*86400000;
const catalog=root.MRNotificationCatalog||(typeof module==="object"&&module.exports?require("./notification-catalog.js"):null);
const MODULES=new Set(["hub","settings","obsada","kpi","rs","mp","tote","audyt","mdt","stock","inne","kreseczki","artltt","przestoje","changelog","employees","profile","bridge","cloud","pracownicy"]);
const LEVELS=new Set(["error","warning","success","info"]);
// The originating operation owns its severity; message content is display-only.
function severity(_message,preferred){return LEVELS.has(preferred)?preferred:'info';}
const REPORT_TARGETS=new Set(['kpi-dec','kpi-audit','kpi-scalanie','kpi-rozk','kpi-nv','kpi-roster','rs-tote','rs-geek','mp-audit','mp-mdt','mp-stock','przestoje']);
const METRICS=new Set(['records','rows','employees','companies','processes','shiftAB','shiftCD','nadwe','vas','totes','correct','incorrect','shortage','surplus','overflow','damage','discrepancyRate','compartments']);
function reportDetails(report){
 if(!report||!REPORT_TARGETS.has(report.target))return undefined;
 const metrics={};
 for(const [key,value] of Object.entries(report.metrics||{}))if(METRICS.has(key)&&typeof value==='number'&&Number.isFinite(value)&&value>=0)metrics[key]=value;
 return {target:report.target,name:String(report.name||'').slice(0,100),file:String(report.file||'').slice(0,260),metrics};
}
function eventSeverity(e){return e?.severity||({conflict:"warning",syncError:"error",syncReady:"success",bridgeDisconnected:"warning"}[e?.kind])||"info";}
function create({reactive=x=>x,connect,profile,cloudId,eligible,visible=()=>true,online=()=>true,storage,now=()=>Date.now(),onNew=()=>{}}){
 const s=reactive({profile:'',remote:[],local:[],read:[],floor:null,busy:false,error:'',filter:'all',category:'all',query:'',dismissed:[],detail:{event:null,data:null,busy:false,error:''}});
 let epoch=0,last=-Infinity,seenRevision=null,detailTicket=0,appSequence=0;
 const appInstance=Math.random().toString(36).slice(2);
 const key=id=>'mrrobot.notification-read:v1:'+id;
 const historyKey=id=>'mrrobot.notification-history:v1:'+id;
 const safeModule=m=>MODULES.has(m)?m:'hub';
 function safeHistory(e){
  if(!e||!Number.isFinite(Date.parse(e.date))||Date.parse(e.date)<now()-RETENTION||Date.parse(e.date)>now()+60000)return null;
  const systemKinds={sync:['conflict','syncError','syncReady'],bridge:['bridgeUpdate','bridgeDisconnected'],release:['release']};
  const isApp=e.source==='app';
  if(isApp?(!/^app:[a-z0-9]+:\d+$/.test(e.id||'')||!LEVELS.has(e.severity)):(!systemKinds[e.source]?.includes(e.kind)||! /^(sync|bridge|release):[a-zA-Z0-9:.-]{1,140}$/.test(e.id||'')))return null;
  const level=LEVELS.has(eventSeverity(e))?eventSeverity(e):'info';
  const known=catalog?.hasKey(e.diagnostic?.key)?e.diagnostic.key:catalog?.diagnose('',level,e.kind)?.key;
  const diagnostic={key:known||({error:'UNKNOWN',warning:'WARNING',success:'DONE',info:'INFO'}[level]),technical:catalog?.safeCode(e.diagnostic?.technical)||''};
  const result={id:e.id,source:e.source,kind:isApp?'app':e.kind,module:safeModule(e.module),severity:level,diagnostic,date:e.date,repeat:Math.min(999,Math.max(1,Number(e.repeat)||1))};
  if(isApp&&REPORT_TARGETS.has(e.target||e.report?.target))result.target=e.target||e.report.target;
  if(!isApp){if(Number.isSafeInteger(e.revision)&&e.revision>=0)result.revision=e.revision;if(/^\d+\.\d+\.\d+$/.test(e.version||''))result.version=e.version; if(!e.diagnostic)delete result.diagnostic;}
  return result;
 }
 function loadHistory(id){try{const list=JSON.parse(storage?.getItem(historyKey(id))||'[]');return Array.isArray(list)?list.slice(0,LIMIT).map(safeHistory).filter(Boolean).map(e=>({...e,restored:e.source==='app'})):[];}catch(_){return [];}}
 function saveHistory(){if(!s.profile)return;try{storage?.setItem(historyKey(s.profile),JSON.stringify(s.local.map(safeHistory).filter(Boolean).slice(0,LIMIT)));}catch(_){}}

 function persist(){if(!s.profile)return;try{storage?.setItem(key(s.profile),JSON.stringify({floor:s.floor,read:s.read.slice(-READ_LIMIT),dismissed:s.dismissed.slice(-READ_LIMIT)}));}catch(_){}}
 function sync(){
  const id=profile()||'';if(s.profile===id)return;
  epoch++;last=-Infinity;seenRevision=null;closeDetail();let saved={};if(id)try{saved=JSON.parse(storage?.getItem(key(id))||'{}')||{};}catch(_){}
  Object.assign(s,{profile:id,remote:[],local:id?loadHistory(id):[],read:Array.isArray(saved.read)?saved.read.filter(x=>typeof x==='string').slice(-READ_LIMIT):[],floor:Number.isSafeInteger(saved.floor)&&saved.floor>=0?saved.floor:null,busy:false,error:'',filter:'all',category:'all',query:'',dismissed:Array.isArray(saved.dismissed)?saved.dismissed.filter(x=>typeof x==='string').slice(-READ_LIMIT):[]});
 }
 function isRead(e){return s.read.includes(e.id)||(e.source==='obsada'&&e.revision<=Number(s.floor||0));}
 function mark(id){if(!s.read.includes(id)){s.read=[...s.read,id].slice(-READ_LIMIT);persist();}}
 function markAll(){const rev=Math.max(s.floor||0,...s.remote.map(x=>x.revision));s.floor=rev||s.floor;for(const e of s.local)if(!s.read.includes(e.id))s.read.push(e.id);s.read=s.read.slice(-READ_LIMIT);persist();}
 function put(event){
  sync();if(!s.profile||!event?.id||s.dismissed.includes(event.id))return;
  const old=s.local.find(x=>x.id===event.id);
  if(old)return;
  s.local=[{...event,date:event.date||new Date(now()).toISOString()},...s.local].slice(0,LIMIT);
  saveHistory();
  if(!isRead(s.local[0]))emitNew([s.local[0]]);
  return s.local[0];
 }
 // Application feedback is private to the active profile and kept in memory.
 function notify(message,{module="hub",level,code,report}={}){
  sync();if(!s.profile||message==null)return null;
  const text=String(message).trim().slice(0,4000);if(!text)return null;
  const type=severity(text,level);const diagnostic=catalog?.diagnose("",type,code)||{key:"INFO",technical:""};
  const details=reportDetails(report);module=safeModule(module);
  const same=s.local.find(x=>x.source==="app"&&x.module===module&&x.message===text&&x.severity===type&&x.diagnostic?.key===diagnostic.key&&JSON.stringify(x.report)===JSON.stringify(details)&&now()-Date.parse(x.date)<5000);
  if(same){same.repeat=Math.min(999,(same.repeat||1)+1);saveHistory();return same;}
  return put({id:"app:"+appInstance+":"+(++appSequence),source:"app",kind:"app",module,message:text,severity:type,diagnostic,report:details,repeat:1});
 }
 function remove(id){s.local=s.local.filter(e=>e.id!==id);saveHistory();}
 function dismissRead(){
  const read=events().filter(isRead);const ids=new Set(read.map(e=>e.id));
  s.dismissed=[...new Set([...s.dismissed,...read.filter(e=>e.source!=='app').map(e=>e.id)])].slice(-READ_LIMIT);
  s.local=s.local.filter(e=>!ids.has(e.id));if(ids.has(s.detail.event?.id))closeDetail();saveHistory();persist();return read.length;
 }
 function filtered(searchText=()=>'',list=events()){
  const term=s.query.trim().toLocaleLowerCase();
  return list.filter(e=>(s.filter!=='unread'||!isRead(e))&&(s.category==='all'||(s.category==='team'?e.source==='obsada':s.category==='system'?e.source!=='obsada'&&e.source!=='app':s.category===eventSeverity(e)&&e.source!=='obsada'))&&(!term||String(searchText(e)).toLocaleLowerCase().includes(term)));
 }

 function clearRemote(){epoch++;last=-Infinity;s.remote=[];s.busy=false;s.error='';if(s.detail.event?.source==='obsada')closeDetail();}
 function emitNew(events){if(events.length&&visible())try{onNew(events);}catch(_){}}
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
   const previous=seenRevision;seenRevision=Math.max(seenRevision||0,...all.map(x=>x.revision));
   if(previous!==null)emitNew(s.remote.filter(e=>e.revision>previous&&!isRead(e)&&!s.dismissed.includes(e.id)));
   return true;
  }catch(e){if(valid()){s.error=e?.code==='42501'?'denied':'failed';if(s.error==='denied'){s.remote=[];if(s.detail.event?.source==='obsada')closeDetail();}}return false;}
  finally{if(t===epoch)s.busy=false;}
 }
 // The existing authorized activity RPC supports an exclusive revision cursor.
 // Start immediately before the selected revision, and never display a neighboring revision.
 function closeDetail(){detailTicket++;Object.assign(s.detail,{event:null,data:null,busy:false,error:''});}
 async function openDetail(event){
  sync();closeDetail();if(!s.profile||!event?.id)return false;
  const n=events().find(x=>x.id===event.id);if(!n)return false;
  if(n.source==='obsada'&&(!eligible()||!cloudId()))return false;
  s.detail.event=n;mark(n.id);
  if(n.source!=='obsada')return true;
  const id=cloudId(),owner=s.profile,revision=n.revision,t=++detailTicket;
  if(!Number.isSafeInteger(revision)||revision<1||revision>=Number.MAX_SAFE_INTEGER){s.detail.error='missing';return false;}
  if(!online()){s.detail.error='offline';return false;}
  s.detail.busy=true;
  const valid=()=>t===detailTicket&&owner===profile()&&owner===s.profile&&id===cloudId()&&eligible();
  try{
   const c=await connect();if(!valid())return false;
   if(c?.id!==id){s.detail.error='denied';return false;}
   const r=await c.client.rpc('mr_obsada_activity',{p_before:revision+1,p_author:null,p_kind:'all',p_since:null});
   if(!valid())return false;
   if(r?.error)throw r.error;
   const exact=(Array.isArray(r?.data?.events)?r.data.events:[]).find(e=>e.revision===revision);
   if(!exact){s.detail.error='missing';return false;}
   const normalize=root.MRObsadaActivity?.normalized||((e)=>e);
   s.detail.data=normalize(exact);return true;
  }catch(e){if(valid()){if(e?.code==='42501'){s.remote=[];closeDetail();s.error='denied';}else s.detail.error='failed';}return false;}
  finally{if(t===detailTicket)s.detail.busy=false;}
 }
 function events(){return [...s.remote,...s.local].filter(e=>!s.dismissed.includes(e.id)&&(e.source==='obsada'||Date.parse(e.date)>=now()-RETENTION)).sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)||Number(b.revision||0)-Number(a.revision||0));}
 return {s,sync,put,notify,remove,dismissRead,filtered,refresh,clearRemote,mark,markAll,isRead,events,openDetail,closeDetail,unread:()=>events().filter(e=>!isRead(e)).length};
}
// Presentation only: coalesce consecutive hourly assignments with identical
// employee, shift date, shift, operation and before/after process.
function groupDetailRows(rows){
 const valid=r=>Number.isInteger(r.slot)&&r.slot>=0&&r.slot<48&&/^(?:[01]\d|2[0-3])-(?:[01]\d|2[0-3])$/.test(r.shift)&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&!!r.login;
 const groups=new Map(),output=[];
 const range=(r,end=r.slot)=>{if(!valid(r))return r.shift||'';const start=Number(r.shift.slice(0,2));const fmt=n=>String((start+n)%24).padStart(2,'0')+':00';return fmt(r.slot)+'–'+fmt(end+1);};
 for(const [index,r] of (rows||[]).entries()){
  if(!valid(r)){output.push({...r,endSlot:r.slot,range:range(r),index});continue;}
  const key=JSON.stringify([r.login,r.day,r.shift,r.type,r.before,r.after]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({r,index});
 }
 for(const items of groups.values()){
  items.sort((a,b)=>a.r.slot-b.r.slot||a.index-b.index);
  let current=null;
  for(const {r,index} of items){
   if(current&&r.slot===current.endSlot+1){current.endSlot=r.slot;current.index=Math.min(current.index,index);current.range=range(current,current.endSlot);}
   else{current={...r,endSlot:r.slot,range:range(r),index};output.push(current);}
  }
 }
 return output.sort((a,b)=>a.index-b.index).map(({index,...r})=>({...r,dayLabel:/^\d{4}-\d{2}-\d{2}$/.test(r.day)?r.day.split('-').reverse().join('.'):r.day}));
}
// Single compact toast, grouped follow-ups, no automatic read marking.
function createPopup({reactive=x=>x,setTimer=setTimeout,clearTimer=clearTimeout,now=()=>Date.now(),duration=6000}={}){
 const s=reactive({event:null,extra:0});
 let timer=null,deadline=0,remaining=duration,paused=false;
 function stop(){if(timer!==null)clearTimer(timer);timer=null;}
 function dismiss(){stop();s.event=null;s.extra=0;paused=false;remaining=duration;}
 function arm(){stop();if(!s.event||paused)return;deadline=now()+remaining;timer=setTimer(dismiss,remaining);}
 function offer(events){
  if(!Array.isArray(events)||!events.length)return;
  const first=events.find(e=>eventSeverity(e)==="error")||events[0];
  if(s.event){
   if(eventSeverity(first)==="error"&&eventSeverity(s.event)!=="error"){s.extra+=events.length;s.event=first;remaining=Math.max(duration,10000);arm();}
   else s.extra+=events.length;return;
  }
  s.event=first;s.extra=Math.max(0,events.length-1);remaining=eventSeverity(first)==="error"?Math.max(duration,10000):duration;arm();
 }
 function pause(){if(!s.event||paused)return;paused=true;remaining=Math.max(0,deadline-now());stop();}
 function resume(){if(!paused)return;paused=false;arm();}
 return {s,offer,dismiss,pause,resume};
}
root.MRNotificationCenter={create,createPopup,groupDetailRows,severity,eventSeverity};if(typeof module==='object'&&module.exports)module.exports=root.MRNotificationCenter;
})(typeof window==='undefined'?globalThis:window);
