/* Cloud revision history. Independent of local planner storage. */
(function(root){
'use strict';
const BUCKET='mr-obsada-shared',FILE='MrRobot_Obsada_Baza.xlsx',MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',MAX=30*1024*1024;
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
const key=r=>JSON.stringify([r.day,r.shift,r.slot,r.login]);
const groups=['history','statuses','shiftTeams','teamGroups','teamTemplates','stan','hiddenProcesses','confirmations','excludedHistory','tombstones','competencies'];
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
function compare(before,after,limit=100){
 const a=new Map((before.records||[]).map(r=>[key(r),r])),b=new Map((after.records||[]).map(r=>[key(r),r]));
 const counts={added:0,removed:0,changed:0},rows=[];
 for(const k of new Set([...a.keys(),...b.keys()])){
  const x=a.get(k),y=b.get(k),type=!x?'added':!y?'removed':x.process!==y.process?'changed':null;
  if(!type)continue;counts[type]++;if(rows.length<limit){const r=y||x;rows.push({key:k,day:r.day,shift:r.shift,slot:r.slot,login:r.login,before:x?.process||'',after:y?.process||'',type});}
 }
 return {counts,rows,other:groups.filter(k=>JSON.stringify(canonical(before[k]))!==JSON.stringify(canonical(after[k]))),beforeCount:a.size,afterCount:b.size};
}
function create({reactive=x=>x,connect,identity,validate,cache,download,confirmRestore=()=>false,uuid=()=>root.crypto.randomUUID()}){
 const s=reactive({status:'idle',busy:false,current:0,updatedAt:'',owner:false,versions:[],hasMore:false,preview:null,error:'',notice:''});
 let epoch=0,selected=null;
 const valid=(t,id)=>epoch===t&&id&&identity()===id;
 function reset(){epoch++;selected=null;Object.assign(s,{status:'idle',busy:false,current:0,updatedAt:'',owner:false,versions:[],hasMore:false,preview:null,error:'',notice:''});}
 function error(e){const code=e?.code;return code==='42501'?'denied':code==='PGRST202'?'unavailable':code==='40001'?'conflict':e?.message==='DRAFT_PENDING'?'draft':e?.message==='VERSION_UNAVAILABLE'?'unavailable':'failed';}
 async function session(t,id){const c=await connect();if(!valid(t,id)||c?.id!==id)throw Error('SESSION_CHANGED');return c.client;}
 async function fetchPage(c,before=null){return ok(await c.rpc('mr_obsada_history',{p_before:before}));}
 function applyPage(result,append){s.current=Number(result.current)||0;s.updatedAt=result.updated_at||'';s.owner=result.can_restore===true;const rows=Array.isArray(result.versions)?result.versions:[];s.versions=append?[...s.versions,...rows.filter(r=>!s.versions.some(x=>x.revision===r.revision))]:rows;s.hasMore=rows.length===50;s.status='ready';}
 async function refresh(more=false){
  if(s.busy||!identity())return false;
  const t=epoch,id=identity();s.busy=true;s.error='';s.preview=null;selected=null;
  try{const c=await session(t,id);const result=await fetchPage(c,more?s.versions.at(-1)?.revision:null);if(!valid(t,id))return false;applyPage(result,more);return true;}
  catch(e){if(valid(t,id)){s.error=error(e);s.status=s.error==='denied'?'denied':'error';s.versions=[];s.current=0;s.owner=false;}return false;}
  finally{if(valid(t,id))s.busy=false;}
 }
 async function read(c,row){if(!row?.available||!row.path)throw Error('VERSION_UNAVAILABLE');const blob=ok(await c.storage.from(BUCKET).download(row.path));if(!blob||blob.size>MAX)throw Error('VERSION_UNAVAILABLE');const bytes=await blob.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>MAX)throw Error('VERSION_UNAVAILABLE');return {bytes,model:validate(bytes)};}
 async function preview(row,mode='previous'){
  if(s.busy||!row?.available||!identity())return false;
  const t=epoch,id=identity();s.busy=true;s.error='';s.preview=null;selected=null;
  try{
   const c=await session(t,id),page=await fetchPage(c);
   if(!valid(t,id))return false;
   // Refresh the current pointer at comparison time; a stale preview can never restore.
   const expected=Number(page.current),origin=s.versions.find(x=>x.revision===row.revision);
   if(!origin?.available)throw Error('VERSION_UNAVAILABLE');
   let other=mode==='current'?page.versions.find(x=>x.revision===expected):s.versions.find(x=>Number(x.revision)===Number(row.revision)-1);
   if(!other&&mode==='previous'&&Number(row.revision)>1){const earlier=await fetchPage(c,row.revision);other=earlier.versions.find(x=>Number(x.revision)===Number(row.revision)-1);}
   const data=await read(c,origin);if(!valid(t,id))return false;
   const comparison=other?.available&&other.revision!==origin.revision?await read(c,other):null;
   if(!valid(t,id))return false;
   const diff=comparison?compare(comparison.model,data.model):null;
   s.current=expected;s.updatedAt=page.updated_at;s.owner=page.can_restore===true;
   selected={row:origin,bytes:data.bytes,expected,mode};
   s.preview={revision:origin.revision,other:comparison?other.revision:null,mode,diff,records:data.model.records.length,canRestore:mode==='current'&&!!diff&&s.owner&&Number(origin.revision)<expected};
   return true;
  }catch(e){if(valid(t,id))s.error=error(e);return false;}
  finally{if(valid(t,id))s.busy=false;}
 }
 async function downloadVersion(row){
  if(s.busy||!row?.available||!identity())return false;
  const t=epoch,id=identity();s.busy=true;s.error='';
  try{const c=await session(t,id);const data=await read(c,row);if(!valid(t,id))return false;download(data.bytes,'MrRobot_Obsada_revision-'+row.revision+'.xlsx');return true;}
  catch(e){if(valid(t,id))s.error=error(e);return false;}
  finally{if(valid(t,id))s.busy=false;}
 }
 async function restore(){
  if(s.busy||!s.preview?.canRestore||!selected||!s.owner||!identity())return false;
  const data=selected,t=epoch,id=identity();if(!confirmRestore(data.row.revision,data.expected))return false;
  s.busy=true;s.error='';s.notice='';
  try{
   const c=await session(t,id);
   // Do not bypass an unpublished local cloud draft, including a conflict.
   if(await cache.read(id))throw Error('DRAFT_PENDING');
   const page=await fetchPage(c);
   if(Number(page.current)!==data.expected)throw {code:'40001'};
   if(page.can_restore!==true)throw {code:'42501'};
   if(!valid(t,id))return false;
   const path='main/'+id+'/'+uuid()+'/'+FILE;
   ok(await c.storage.from(BUCKET).upload(path,new Blob([data.bytes],{type:MIME}),{contentType:MIME,upsert:false}));
   // Re-check identity and the draft after network IO. Server checks owner and CAS.
   if(!valid(t,id))return false;
   if(await cache.read(id))throw Error('DRAFT_PENDING');
   if(!valid(t,id))return false;
   const revision=ok(await c.rpc('mr_obsada_restore_version',{p_expected:data.expected,p_source:data.row.revision,p_path:path}));
   if(!valid(t,id))return false;
   selected=null;s.preview=null;s.current=Number(revision);s.notice='restored';
   try{const next=await fetchPage(c);if(valid(t,id))applyPage(next,false);}catch(_){if(valid(t,id)){s.versions=[];s.status='error';s.error='failed';}}
   return true;
  }catch(e){if(valid(t,id)){s.error=error(e);s.preview=null;selected=null;}return false;}
  finally{if(valid(t,id))s.busy=false;}
 }
 function cancel(){selected=null;s.preview=null;}
 return {s,reset,refresh,preview,downloadVersion,restore,cancel};
}
root.MRObsadaVersionHistory={create,compare};if(typeof module==='object'&&module.exports)module.exports=root.MRObsadaVersionHistory;
})(typeof window==='undefined'?globalThis:window);
