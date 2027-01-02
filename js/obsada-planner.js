/* Mr. Robot · Obsada local planning, isolated from source STAN and WMS reports. */
(function(root){
'use strict';
const STORAGE='mrrobot-obsada-plan-v1', FILE='MrRobot_Obsada_Baza.xlsx';
const HIST_HEADERS=['DATA','LOGIN_TH','PROCES','GODZINY','ARKUSZ','TYP','SUROWE'];
const STATUS_HEADERS=['DATA','LOGIN_TH','STATUS','ARKUSZ'];
const TEAM_HEADERS=['DATA_ZMIANY','GRAFIK','LOGIN_TH'];
const TEAM_INSTANCE_HEADERS=['ID_ZESPOLU','DATA_ZMIANY','GRAFIK','NAZWA_ZESPOLU','LOGIN_TH'];
const TEMPLATE_HEADERS=['NAZWA_ZESPOLU','LOGIN_TH'];
const CONFIRM_HEADERS=['DATA_ZMIANY','GRAFIK','POTWIERDZONO'];
const HIDDEN_PROCESS_HEADERS=['PROCES'];
const EXCLUDED_HEADERS=['KLUCZ'];
const TOMBSTONE_HEADERS=['KLUCZ','USUNIETO'];
const COMPETENCE_HEADERS=['LOGIN_TH','PROCES','POZIOM','ZMIENIONO'];
const COMPETENCE_LEVELS=['unknown','untrained','training','independent','advanced'];
const competenceLogin=x=>norm(x).toUpperCase();
const competenceKey=(login,process)=>JSON.stringify([competenceLogin(login),processKey(process)]);
function isCompetenceProcess(value){
 const k=processKey(value).replace(/[Łł]/g,'L').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 return !!k&&!/^(N\s*\/\s*N|NN|NUN|NIEOBECN[YAOSC]*|WOLN[YE]|WOLNE I URLOPY|URLOP(?: .*)?|L4|CHOROBOWE|ZWOLNIENIE|W DOMU|INNE DZIALY|PRZERWA(?: .*)?|SPOZNIENIE(?: .*)?|WCZESNIEJSZE WYJSCIE(?: .*)?|BRAK|BRAK PRZYDZIALU|BEZ PRZYDZIALU|SZKOLENIE|PLAN|POTWIERDZONE(?:_AUTO)?|STATUS|NADGODZINY)(?:$|@)/.test(k);
}
function normalizeCompetencies(rows,strict=false){
 const result=new Map();
 for(const r of Array.isArray(rows)?rows:[]){
  const login=competenceLogin(r?.login),process=norm(r?.process).replace(/\s+/g,' '),level=norm(r?.level),updated=norm(r?.updated);
  if(!login||!isCompetenceProcess(process)||!COMPETENCE_LEVELS.includes(level)||!Number.isFinite(Date.parse(updated))){
   if(strict)throw Error('INVALID_COMPETENCE_RECORD');continue;
  }
  const key=competenceKey(login,process);
  if(strict&&result.has(key))throw Error('DUPLICATE_COMPETENCE_RECORD');
  if(!result.has(key)||Date.parse(updated)>=Date.parse(result.get(key).updated))result.set(key,{login,process,level,updated});
 }
 return [...result.values()].sort((a,b)=>competenceKey(a.login,a.process).localeCompare(competenceKey(b.login,b.process)));
}
function historyExclusionKey(r){return JSON.stringify([r.kind==='status'?'status':'work',norm(r.source),norm(r.date),norm(r.login),norm(r.kind==='status'?r.status:r.process),r.kind==='status'?'':Number(r.hours),norm(r.raw)]);}
const STAN_HEADERS=['PRZEDZIAL','LOGIN_TH','PROCES','DATA_POBRANIA'];
const STAN_DATE_COLUMNS=['DATA_ZMIANY','GRAFIK'];
const SHIFT_OPTIONS=[['06-18','06:00','18:00'],['18-06','18:00','06:00'],['06-16','06:00','16:00'],['16-02','16:00','02:00'],['06-14','06:00','14:00'],['14-22','14:00','22:00']];
const norm=x=>String(x||'').trim();
// Reuse process names consistently across STAN, historical records and local plans.
const processKey=x=>norm(x).normalize('NFKC').replace(/\s+/g,' ').toLocaleUpperCase('pl-PL');
const findProcessMatch=(names,query)=>names.find(name=>processKey(name)===processKey(query))||'';

// Display-only categorization for the read-only roster. This never edits
// PRZYDZIALY, exported hours, reconciled history, or any source data.
const OTHER_DEPARTMENT_DEFAULT=['PACK','PICK','ZWROTY','WYSYŁKA'];
const OTHER_DEPARTMENT_STORAGE='mrrobot-obsada-other-department-v1';
const FUNCTIONAL_PROCESS_STORAGE='mrrobot-obsada-functional-processes-v1';
function readFunctionalProcessSelection(){
 try{
  const parsed=JSON.parse(localStorage.getItem(FUNCTIONAL_PROCESS_STORAGE)||'[]');
  return Array.isArray(parsed)?[...new Set(parsed.map(processKey).filter(Boolean))]:[];
 }catch(_){return [];}
}
function readOtherDepartmentSelection(){
 try{
  const raw=typeof localStorage!=='undefined'?localStorage.getItem(OTHER_DEPARTMENT_STORAGE):null;
  const parsed=raw===null?null:JSON.parse(raw);
  return Array.isArray(parsed)?[...new Set(parsed.map(processKey).filter(Boolean))]:OTHER_DEPARTMENT_DEFAULT.map(processKey);
 }catch(_){return OTHER_DEPARTMENT_DEFAULT.map(processKey);}
}
function splitRosterDepartments(roster,otherSelected,functionalSelected=[]){
 const functional=new Set((functionalSelected||[]).map(processKey));
 const outside=new Set((otherSelected||[]).map(processKey).filter(key=>!functional.has(key)));
 const groups=roster?.groups||[];
 const result={local:[],functional:[],other:[]};
 for(const group of groups){
  const key=processKey(group.name);
  result[functional.has(key)?'functional':outside.has(key)?'other':'local'].push(group);
 }
 const count=arr=>new Set(arr.flatMap(g=>g.people||[]).map(p=>p.login).filter(Boolean)).size;
 return Object.fromEntries(Object.entries(result).map(([kind,items])=>[kind,{groups:items,count:count(items),processCount:items.length}]));
}

function pad(x){return String(x).padStart(2,'0');}
function localDate(date=new Date()){return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;}
function nextDate(){const d=new Date();d.setDate(d.getDate()+1);return localDate(d);}
function minutes(hhmm){const a=/^(\d{2}):(\d{2})$/.exec(hhmm||'');return a?Number(a[1])*60+Number(a[2]):NaN;}
function shiftKey(day,code){return `${day}|${code}`;}
function dropAssignments(records,{day,shift,login,from,to}){return records.filter(r=>!(r.day===day&&r.shift===shift&&r.login===login&&r.slot>=from&&r.slot<to));}
const MAX_EXTENSION=4;
const EXT_SOURCE="Nadgodziny:";
function makeSlots(day,code,extraHours=0){
 const shift=SHIFT_OPTIONS.find(x=>x[0]===code);if(!shift||!/^\d{4}-\d{2}-\d{2}$/.test(day))return [];
 const start=minutes(shift[1]),end=minutes(shift[2]);const duration=(end-start+1440)%1440;
 const startDate=new Date(day+'T00:00:00');if(!Number.isFinite(startDate.getTime())||!duration)return [];
 const base=startDate.getTime()+start*60000;return Array.from({length:duration/60+Math.max(0,Math.min(MAX_EXTENSION,Math.floor(Number(extraHours)||0)))},(_,i)=>{
  const from=new Date(base+i*3600000),to=new Date(base+(i+1)*3600000);
  const fmt=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return {index:i,start:from.getTime(),end:to.getTime(),from:fmt(from),to:fmt(to),label:fmt(from)+'–'+fmt(to)};
 });
}
// Assignment slots do not depend on assignments or rosters. Reuse the identical
// timestamp calculation per day/shift instead of allocating 14+ dates per row.
const recordSlotsCache=new Map();
function recordSlot(r){
 const key=shiftKey(r.day,r.shift);
 let slots=recordSlotsCache.get(key);
 if(!slots){
  slots=makeSlots(r.day,r.shift,MAX_EXTENSION).map(Object.freeze);
  if(recordSlotsCache.size>=4096)recordSlotsCache.delete(recordSlotsCache.keys().next().value);
  recordSlotsCache.set(key,slots);
 }
 return slots[Number(r.slot)];
}
function extensionHours(statuses,records,day,shift,login){
 const base=makeSlots(day,shift).length;if(!base)return 0;
 let n=0;
 for(const r of statuses||[])if(r.date===day&&r.source===EXT_SOURCE+shift&&(!login||r.login===login))n=Math.max(n,Number(r.status)||0);
 for(const r of records||[])if(r.day===day&&r.shift===shift&&(!login||r.login===login))n=Math.max(n,Number(r.slot)+1-base);
 return Math.max(0,Math.min(MAX_EXTENSION,Math.floor(n)));
}
// Prepare a schedule change without editing the database. Slots are mapped by
// absolute time rather than their index: 06–07 remains 06–07 in either schedule.
function scheduleChangePlan(day,oldCode,newCode,records,now=Date.now()){
 const oldSlots=makeSlots(day,oldCode),newSlots=makeSlots(day,newCode);
 if(!oldSlots.length||!newSlots.length)return {error:'TEAM_SCHEDULE_INVALID'};
 const byTime=new Map(newSlots.map(s=>[s.start,s.index]));
 const changed=records.filter(r=>r.day===day&&r.shift===oldCode);
 const retained=[],removed=[],protectedHours=[];
 for(const r of changed){
  const slot=oldSlots[r.slot];if(!slot)return {error:'TEAM_SCHEDULE_INVALID'};
  const target=byTime.get(slot.start);
  if(target!==undefined){retained.push({...r,shift:newCode,slot:target});continue;}
  // Current and completed hours are historical evidence, not disposable plans.
  if(slot.start<now){protectedHours.push({...r,from:slot.from,to:slot.to});continue;}
  removed.push({...r,from:slot.from,to:slot.to});
 }
 return {retained,removed,protectedHours,sourceCount:changed.length,
  keptCount:retained.length,removedCount:removed.length,
  removedPeople:new Set(removed.map(r=>r.login)).size,
  removedTimes:[...new Set(removed.map(r=>r.from+'–'+r.to))],
  preservedTimes:[...new Set(retained.map(r=>newSlots[r.slot].from+'–'+newSlots[r.slot].to))]};
}
function db(){return new Promise((res,rej)=>{const r=indexedDB.open(STORAGE,1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function get(key){const d=await db();try{return await new Promise((res,rej)=>{const t=d.transaction('data','readonly');const r=t.objectStore('data').get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}finally{d.close();}}
async function put(key,value){const d=await db();try{await new Promise((res,rej)=>{const t=d.transaction('data','readwrite');t.objectStore('data').put(value,key);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});}finally{d.close();}}
function validRecord(r){return r&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&SHIFT_OPTIONS.some(s=>s[0]===r.shift)&&/^\d+$/.test(String(r.slot))&&!!recordSlot(r)&&!!norm(r.login)&&!!norm(r.process);}
function applyAssignment(records,{day,shift,from,to,login,process,extraHours=0}){
 const length=makeSlots(day,shift,extraHours).length;
 if(!norm(login)||!norm(process)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<=from||to>length)throw Error('INVALID_ASSIGNMENT');
 const matches=records.filter(r=>r.day===day&&r.shift===shift&&r.login===login&&r.slot>=from&&r.slot<to);
 const bySlot=new Map(matches.map(r=>[r.slot,r]));
 if(matches.length===to-from&&bySlot.size===to-from&&matches.every(r=>r.process===process))return records;
 const keep=records.filter(r=>!(r.day===day&&r.shift===shift&&r.login===login&&r.slot>=from&&r.slot<to));
 const updated=new Date().toISOString();for(let slot=from;slot<to;slot++){const old=bySlot.get(slot);keep.push(old?.process===process?old:{day,shift,slot,login,process,updated});}
 return keep;
}
function assignFromHour(records,{day,shift,from,login,process}){return applyAssignment(records,{day,shift,from,to:makeSlots(day,shift).length,login,process});}
// Local absence events are kept in the existing STATUSY workbook sheet.
const ABSENCE_SOURCE='Planowanie';
const ABSENCE_TYPES=new Set(['WOLNY','URLOP']);
const EARLY_EXIT_PREFIX='WCZESNIEJSZE_WYJSCIE@';
const LATE_ARRIVAL_PREFIX='SPOZNIENIE@';
// Historical records use @HH:mm; resumed departures use @HH:mm~HH:mm.
// Both stay in the existing STATUSY sheet and preserve the elapsed absence.
function departureBounds(status,day,shift){
 if(!String(status||'').startsWith(EARLY_EXIT_PREFIX))return null;
 const [start,end]=String(status).slice(EARLY_EXIT_PREFIX.length).split('~');
 const slots=makeSlots(day,shift,MAX_EXTENSION);
 const first=slots.find(x=>x.from===start);
 const last=end?slots.find(x=>x.from===end):null;
 return first?{from:first.start,to:last?last.start:Infinity,label:start}:null;
}
function statusAtHour(status,day,shift,timestamp){
 // Accept separate same-day events so late arrival and early departure coexist.
 const events=Array.isArray(status)?status:[status];
 if(events.some(value=>ABSENCE_TYPES.has(value)))return events.find(value=>ABSENCE_TYPES.has(value));
 const slots=makeSlots(day,shift,MAX_EXTENSION);
 for(const value of events){
  if(String(value||'').startsWith(LATE_ARRIVAL_PREFIX)){
   const detail=String(value).slice(LATE_ARRIVAL_PREFIX.length);
   const sep=detail.indexOf('|');
   if(sep>=0&&detail.slice(0,sep)!==shift)continue;
   const arrival=slots.find(x=>x.from===(sep>=0?detail.slice(sep+1):detail));
   if(arrival&&timestamp>=slots[0].start&&timestamp<arrival.start)return 'late';
  }
  const bounds=departureBounds(value,day,shift);
  if(bounds&&timestamp>=bounds.from&&timestamp<bounds.to)return 'early';
 }
 return '';
}
// Unlike a whole-day status, interval events never replace one another.
function updateIntervalStatus(statuses,login,date,prefix,value){
 return [...statuses.filter(r=>!(r.source===ABSENCE_SOURCE&&r.login===login&&r.date===date&&String(r.status||'').startsWith(prefix))),...(value?[{date,login,status:value,source:ABSENCE_SOURCE}]:[])];
}
function updateShiftLateStatus(statuses,login,date,shift,hour){
 const keep=statuses.filter(r=>{
  if(r.source!==ABSENCE_SOURCE||r.login!==login||r.date!==date||!String(r.status||'').startsWith(LATE_ARRIVAL_PREFIX))return true;
  const detail=String(r.status).slice(LATE_ARRIVAL_PREFIX.length);
  return detail.includes('|')&&detail.split('|')[0]!==shift;
 });
 return hour?[...keep,{date,login,source:ABSENCE_SOURCE,status:LATE_ARRIVAL_PREFIX+shift+'|'+hour}]:keep;
}

function absenceDates(start,end){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||start>end)throw Error('INVALID_ABSENCE_RANGE');
 const a=new Date(start+'T12:00:00'),b=new Date(end+'T12:00:00');
 if(!Number.isFinite(a.getTime())||!Number.isFinite(b.getTime())||localDate(a)!==start||localDate(b)!==end)throw Error('INVALID_ABSENCE_RANGE');
 const out=[];
 while(a<=b){if(out.length>=366)throw Error('ABSENCE_RANGE_TOO_LONG');out.push(localDate(a));a.setDate(a.getDate()+1);}
 return out;
}
function updateLocalAbsences(statuses,logins,dates,status){
 const keys=new Set(logins.flatMap(login=>dates.map(date=>date+'|'+login)));
 const existing=statuses.filter(r=>!(r.source===ABSENCE_SOURCE&&keys.has(r.date+'|'+r.login)));
 return status?[...existing,...logins.flatMap(login=>dates.map(date=>({date,login,status,source:ABSENCE_SOURCE})))]:existing;
}
function cutAfterHour(records,{day,shift,login,from}){
 const len=makeSlots(day,shift,MAX_EXTENSION).length;
 if(!Number.isInteger(from)||from<0||from>=len)throw Error('INVALID_DEPARTURE_HOUR');
 return records.filter(r=>!(r.day===day&&r.shift===shift&&r.login===login&&r.slot>=from));
}
// Resolve different shift codes to the same real clock hour. Midnight rollover
// is handled by makeSlots; a login is counted once even across two rosters.
function simultaneousAssignments(records,day,shift,slotIndex){
 const selected=makeSlots(day,shift,MAX_EXTENSION)[slotIndex];if(!selected)return {people:[],conflicts:[]};
 const byLogin=new Map(),conflicts=[];
 for(const r of records){
  const hour=recordSlot(r);
  if(!hour||hour.start!==selected.start)continue;
  const prev=byLogin.get(r.login);
  if(!prev){byLogin.set(r.login,r);continue;}
  if(prev.day!==r.day||prev.shift!==r.shift||processKey(prev.process)!==processKey(r.process))conflicts.push({login:r.login,first:prev,second:r});
  // Prefer the currently edited schedule in ambiguous imported local data.
  if(r.day===day&&r.shift===shift)byLogin.set(r.login,r);
 }
 return {people:[...byLogin.values()],conflicts};
}
// One display-only timeline for all rosters on the selected planning date.
// Assignment records keep their original day/shift/slot keys unchanged.
function combinedTimeline(day,shift,teams={},records=[],statuses=[]){
 const candidates=new Set([shift]);
 for(const key of Object.keys(teams||{})){
  const [d,code]=key.split('|');if(d===day&&SHIFT_OPTIONS.some(s=>s[0]===code))candidates.add(code);
 }
 for(const r of records||[])if(r.day===day&&SHIFT_OPTIONS.some(s=>s[0]===r.shift))candidates.add(r.shift);
 const byTime=new Map();
 for(const code of candidates){const baseLength=makeSlots(day,code).length;for(const slot of makeSlots(day,code,extensionHours(statuses,records,day,code))){
  if(!byTime.has(slot.start))byTime.set(slot.start,{start:slot.start,end:slot.end,from:slot.from,to:slot.to,shifts:[]});
  byTime.get(slot.start).shifts.push(code);
  if(slot.index>=baseLength)byTime.get(slot.start).overtime=true;
 }}
 return [...byTime.values()].sort((a,b)=>a.start-b.start);
}
// A read-only view across simultaneous rosters. Do not add, remove, or
// aggregate assignment hours here: each login appears once at this instant.
function rosterAtTimestamp(records,timestamp,preferredDay='',preferredShift=''){
 const byLogin=new Map(),conflicts=[];
 for(const r of records||[]){
  const slot=recordSlot(r);
  if(!slot||slot.start!==timestamp||!norm(r.login)||!norm(r.process))continue;
  const old=byLogin.get(r.login);
  if(old){
   if(old.day!==r.day||old.shift!==r.shift||processKey(old.process)!==processKey(r.process))conflicts.push({login:r.login,first:old,second:r});
   if(r.day===preferredDay&&r.shift===preferredShift)byLogin.set(r.login,r);
  }else byLogin.set(r.login,r);
 }
 const groups=new Map();
 for(const r of byLogin.values()){
  const process=norm(r.process),key=processKey(process);
  if(!groups.has(key))groups.set(key,{name:process,people:[]});
  groups.get(key).people.push({login:r.login,shift:r.shift,day:r.day});
 }
 return {origin:byLogin.size?'plan':'empty',groups:[...groups.values()].map(g=>({...g,count:g.people.length})),count:byLogin.size,conflicts};
}
function shiftHourForTimestamp(day,shift,timestamp){return makeSlots(day,shift).findIndex(slot=>slot.start===timestamp);}
function autoHourConfirmed(r,now=Date.now()){const slot=recordSlot(r);return Boolean(slot&&slot.end<=now);}
function finishedHourCount(records,now=Date.now()){return records.reduce((n,r)=>n+(autoHourConfirmed(r,now)?1:0),0);}
function sheetRows(records,confirmations={}){const shifts=new Map();for(const r of records){const key=shiftKey(r.day,r.shift);if(!shifts.has(key))shifts.set(key,{day:r.day,shift:r.shift});}return {shifts:[['DATA_ZMIANY','GRAFIK'],...[...shifts.values()].sort((a,b)=>a.day.localeCompare(b.day)).map(x=>[x.day,x.shift])],assignments:[['DATA_ZMIANY','GRAFIK','GODZINA_OD','GODZINA_DO','LOGIN_TH','PROCES','STATUS','ZMIENIONO'],...records.slice().sort((a,b)=>a.day.localeCompare(b.day)||a.shift.localeCompare(b.shift)||a.slot-b.slot||a.login.localeCompare(b.login)).map(r=>{const slot=recordSlot(r);const format=stamp=>{const d=new Date(stamp);return localDate(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes());};return [r.day,r.shift,format(slot.start),format(slot.end),r.login,r.process,autoHourConfirmed(r)?'POTWIERDZONE_AUTO':'PLAN',r.updated||''];})]};}
function buildWorkbook(XLSX,records,history=[],statuses=[],teams={},stan=null,hiddenProcesses=[],confirmations={},excludedHistory=[],teamTemplates={},tombstones=[],teamGroups=[],competencies=[]){const wb=XLSX.utils.book_new();const rows=sheetRows(records,confirmations);const hist=[HIST_HEADERS,...history.map(r=>[r.date,r.login,r.process,r.hours,r.source,r.sourceType,r.raw||''])];const days=[STATUS_HEADERS,...statuses.map(r=>[r.date,r.login,r.status,r.source])];const teamRows=[TEAM_HEADERS,...Object.entries(teams).flatMap(([key,people])=>{const [day,shift]=key.split('|');return (Array.isArray(people)?people:[]).map(login=>[day,shift,login]);})];const groupRows=[TEAM_INSTANCE_HEADERS,...teamGroups.flatMap(g=>(g.members?.length?g.members:['']).map(login=>[g.id,g.day,g.shift,g.name||'',login]))];const stanRows=[[...STAN_HEADERS,...STAN_DATE_COLUMNS],...(stan?.intervals||[]).flatMap(iv=>(iv.people||[]).map(p=>[iv.label,p.login,p.process,stan.updatedAt||'',stan.day||'',stan.shift||'']))];for(const [sheet,data] of [['PRZYDZIALY',rows.assignments],['ZMIANY',rows.shifts],['HISTORIA_IMPORTOWANA',hist],['STATUSY',days],['ZESPOLY',teamRows],['ZESPOLY_ID',groupRows],['STAN_SNAPSHOT',stanRows],['PROCESY_UKRYTE',[HIDDEN_PROCESS_HEADERS,...hiddenProcesses.map(name=>[name])]],['POTWIERDZENIA',[CONFIRM_HEADERS,...Object.entries(confirmations).sort().map(([key,at])=>[...key.split('|'),at])]],['WYKLUCZENIA',[EXCLUDED_HEADERS,...excludedHistory.map(key=>[key])]],['SZABLONY_ZESPOLOW',[TEMPLATE_HEADERS,...Object.entries(teamTemplates).flatMap(([name,people])=>(Array.isArray(people)?people:[]).map(login=>[name,login]))]],['SYNC_USUNIECIA',[TOMBSTONE_HEADERS,...tombstones.map(t=>[t.key,t.at])]],['KOMPETENCJE',[COMPETENCE_HEADERS,...normalizeCompetencies(competencies,true).map(r=>[r.login,r.process,r.level,r.updated])]],['INFO',[['MR_ROBOT_OBSADA_BAZA','2'],['FORMAT','Imported history and planned hours are distinct. Do not sum as verified work.'],['GENERATED',new Date().toISOString()]]]]){const ws=XLSX.utils.aoa_to_sheet(data);ws['!cols']=data[0].map((_,i)=>({wch:i===5?28:20}));XLSX.utils.book_append_sheet(wb,ws,sheet);}return wb;}
function readWorkbook(XLSX,wb){if(!wb.Sheets.PRZYDZIALY)throw Error('NO_LOCAL_ASSIGNMENTS_SHEET');const rows=XLSX.utils.sheet_to_json(wb.Sheets.PRZYDZIALY,{header:1,raw:false,defval:''});if(rows[0]?.slice(0,6).join('|')!==['DATA_ZMIANY','GRAFIK','GODZINA_OD','GODZINA_DO','LOGIN_TH','PROCES'].join('|'))throw Error('INVALID_LOCAL_DATABASE');const records=[],slotIndex=new Map();for(const row of rows.slice(1)){if(!norm(row[0]))continue;const day=norm(row[0]),shift=norm(row[1]),from=norm(row[2]),login=norm(row[4]),process=norm(row[5]);const key=shiftKey(day,shift);let slots=slotIndex.get(key);if(!slots){slots=new Map();for(const s of makeSlots(day,shift,MAX_EXTENSION)){const label=`${localDate(new Date(s.start))} ${s.from}`;if(!slots.has(label))slots.set(label,s.index);}slotIndex.set(key,slots);}const record={day,shift,slot:slots.get(from),login,process,updated:norm(row[7])};if(!validRecord(record))throw Error('INVALID_LOCAL_RECORD');records.push(record);}const keys=new Set();for(const r of records){const key=[r.day,r.shift,r.slot,r.login].join('|');if(keys.has(key))throw Error('DUPLICATE_LOCAL_RECORD');keys.add(key);}return records;}
function readDatabase(XLSX,wb){
 const records=readWorkbook(XLSX,wb);
 function lines(sheet,expected){if(!wb.Sheets[sheet])return [];const rows=XLSX.utils.sheet_to_json(wb.Sheets[sheet],{header:1,raw:false,defval:''});if(rows[0]?.slice(0,expected.length).join('|')!==expected.join('|'))throw Error('INVALID_'+sheet+'_HEADERS');return rows.slice(1).filter(r=>norm(r[0]));}
 const history=lines('HISTORIA_IMPORTOWANA',HIST_HEADERS).map(r=>({date:norm(r[0]),login:norm(r[1]),process:norm(r[2]),hours:Number(String(r[3]).replace(',','.')),source:norm(r[4]),sourceType:norm(r[5])||'main',raw:norm(r[6])}));
 const statuses=lines('STATUSY',STATUS_HEADERS).map(r=>({date:norm(r[0]),login:norm(r[1]),status:norm(r[2]),source:norm(r[3])}));
 const shiftTeams={};for(const r of lines('ZESPOLY',TEAM_HEADERS)){const day=norm(r[0]),shift=norm(r[1]),login=norm(r[2]);if(!/^\d{4}-\d\d-\d\d$/.test(day)||!SHIFT_OPTIONS.some(x=>x[0]===shift)||!login)throw Error('INVALID_SHIFT_TEAM');const k=shiftKey(day,shift);if(!shiftTeams[k])shiftTeams[k]=[];if(!shiftTeams[k].includes(login))shiftTeams[k].push(login);}
 const teamGroups=[];
 const byId=new Map();
 for(const row of lines('ZESPOLY_ID',TEAM_INSTANCE_HEADERS)){
  const [id,day,shift,name,login]=row.map(norm);
  if(!id||!/^\d{4}-\d\d-\d\d$/.test(day)||!SHIFT_OPTIONS.some(x=>x[0]===shift)||name.length>80)throw Error('INVALID_TEAM_INSTANCE');
  let group=byId.get(id);
  if(!group){group={id,day,shift,name,members:[]};byId.set(id,group);teamGroups.push(group);}
  else if(group.day!==day||group.shift!==shift||group.name!==name)throw Error('INVALID_TEAM_INSTANCE_ID');
  if(login&&!group.members.includes(login))group.members.push(login);
 }
 const owner=new Set();for(const group of teamGroups)for(const login of group.members){const key=shiftKey(group.day,group.shift)+'|'+login;if(owner.has(key))throw Error('DUPLICATE_TEAM_MEMBER');owner.add(key);}
 const stanRows=lines('STAN_SNAPSHOT',STAN_HEADERS);const stanIntervals=new Map();for(const r of stanRows){const label=norm(r[0]),login=norm(r[1]),process=norm(r[2]);if(!label||!login||!process)throw Error('INVALID_STAN_SNAPSHOT');if(!stanIntervals.has(label))stanIntervals.set(label,{label,people:[]});stanIntervals.get(label).people.push({login,process});}
 const hiddenProcesses=[...new Set(lines('PROCESY_UKRYTE',HIDDEN_PROCESS_HEADERS).map(r=>processKey(r[0])).filter(Boolean))];
 const confirmations={};for(const r of lines('POTWIERDZENIA',CONFIRM_HEADERS)){const [day,shift,at]=r.map(norm);if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!SHIFT_OPTIONS.some(x=>x[0]===shift)||!at||Number.isNaN(Date.parse(at)))throw Error('INVALID_SHIFT_CONFIRMATION');confirmations[shiftKey(day,shift)]=at;}
 const excludedHistory=[...new Set(lines('WYKLUCZENIA',EXCLUDED_HEADERS).map(r=>norm(r[0])).filter(Boolean))];
 const teamTemplates={};for(const row of lines('SZABLONY_ZESPOLOW',TEMPLATE_HEADERS)){const name=norm(row[0]),login=norm(row[1]);if(!name||!login||name.length>80)throw Error('INVALID_TEAM_TEMPLATE');if(!teamTemplates[name])teamTemplates[name]=[];if(!teamTemplates[name].includes(login))teamTemplates[name].push(login);}
 const tombstones=lines('SYNC_USUNIECIA',TOMBSTONE_HEADERS).map(r=>({key:norm(r[0]),at:norm(r[1])}));
 if(tombstones.some(t=>!t.key||!Number.isFinite(Date.parse(t.at))))throw Error('INVALID_SYNC_TOMBSTONE');
 const stan=stanRows.length?{updatedAt:norm(stanRows[0][3]),day:norm(stanRows[0][4]),shift:norm(stanRows[0][5]),intervals:[...stanIntervals.values()]}:null;
 if(history.some(r=>!/^\d{4}-\d\d-\d\d$/.test(r.date)||!r.login||!r.process||!(r.hours>0&&r.hours<=24)))throw Error('INVALID_HISTORICAL_RECORD');
 if(statuses.some(r=>!/^\d{4}-\d\d-\d\d$/.test(r.date)||!r.login||!r.status||(r.source.startsWith(EXT_SOURCE)&&(!SHIFT_OPTIONS.some(x=>x[0]===r.source.slice(EXT_SOURCE.length))||!/^\d+$/.test(r.status)||Number(r.status)<1||Number(r.status)>MAX_EXTENSION))))throw Error('INVALID_STATUS_RECORD');
 const competencies=normalizeCompetencies(lines('KOMPETENCJE',COMPETENCE_HEADERS).map(r=>({login:r[0],process:r[1],level:r[2],updated:r[3]})),true);
 return {records,history,statuses,shiftTeams,teamGroups,stan,hiddenProcesses,confirmations,excludedHistory,teamTemplates,tombstones,competencies};
}
function replaceImported(existing, incoming, sourceNames, keyFn){
 // Only replace employee/day cells actually present in the new workbook.
 // This preserves previous years when a monthly worksheet is reused for a new year,
 // and preserves duplicate processes in one source cell.
 const affected=new Set(incoming.map(r=>[r.source,r.date,r.login].join('|')));
 return [...existing.filter(r=>!affected.has([r.source,r.date,r.login].join('|'))),...incoming];
}
// Conservative, deterministic planner. A proposal changes only a worker's
// uniform, available future assignment window. Rotations conserve staffing
// at every hour; balance never takes a donor below its configured minimum.
function buildSmartPlan({workers,counts,targets,goal='smart',threshold=2,three=true}){
 const key=processKey, base=new Map(counts), at=(p,h)=>JSON.stringify([key(p),h]);
 const min=p=>Object.hasOwn(targets,key(p))?targets[key(p)]:1;
 const count=(p,h)=>base.get(at(p,h))||0;
 const used=new Set(),groups=[], list=workers.filter(w=>w.hours.length&&!w.locked);
 const can=(w,p)=>p&&key(w.from)!==key(p)&&w.skills.some(s=>key(s)===key(p));
 const same=(a,b)=>a.hours.join(',')===b.hours.join(',');
 const proposal=(kind,items,gain=0)=>({kind,gain,moves:items.map(([w,to])=>({...w,to})),id:JSON.stringify(items.map(([w,to])=>[w.login,w.day||'',w.shift||'',key(w.from),key(to),w.hours]))});
 const add=g=>{groups.push(g);for(const w of g.moves){used.add(w.login);for(const h of w.hours){if(w.from)base.set(at(w.from,h),count(w.from,h)-1);base.set(at(w.to,h),count(w.to,h)+1);}}};
 // Only the initiator must reach the rotation threshold. A qualified exchange
 // partner may have any streak (including zero). Prefer partners that also need rotation.
 const partners=list.filter(w=>w.from).sort((a,b)=>b.streak-a.streak||a.login.localeCompare(b.login));
 const candidates=partners.filter(w=>w.streak>=threshold);
 if(goal!=='balance'){
  // The greedy search is intentionally bounded; a feasible plan is not a global optimum.
  for(const a of candidates){
   if(used.has(a.login))continue;
   const pool=partners.filter(b=>b.login!==a.login&&!used.has(b.login)&&same(a,b)&&key(a.from)!==key(b.from)&&can(a,b.from));
   const b=pool.find(b=>can(b,a.from));
   if(b){add(proposal('rotation',[[a,b.from],[b,a.from]]));continue;}
   if(three){
    let found=false;
    for(const b of pool.slice(0,80)){const c=partners.find(c=>c.login!==a.login&&c.login!==b.login&&!used.has(c.login)&&same(a,c)&&key(c.from)!==key(a.from)&&key(c.from)!==key(b.from)&&can(b,c.from)&&can(c,a.from));if(c){add(proposal('rotation',[[a,b.from],[b,c.from],[c,a.from]]));found=true;break;}}
    if(found)continue;
   }
  }
 }
 if(goal!=='rotation'){
  const dests=Object.keys(targets).filter(p=>targets[p]>0).sort();
  for(let n=0;n<list.length;n++){
   let best=null;
   for(const w of list){if(used.has(w.login))continue;
    for(const to of dests){if(!can(w,to))continue;
     if(w.from&&w.hours.some(h=>count(w.from,h)-1<min(w.from)))continue;
     const gain=w.hours.filter(h=>count(to,h)<targets[to]).length;
     if(!gain)continue;
     const g=proposal('balance',[[w,w.skills.find(s=>key(s)===to)||to]],gain);
     const score=gain*100+(w.from?0:10)+Math.min(w.streak,9);
     if(!best||score>best.score)best={score,g};
    }
   }
   if(!best)break;add(best.g);
  }
 }
 // If an exchange is impossible, offer a standalone rotation to a staffed
 // process (or an explicit target), without reducing a donor below its minimum.
 if(goal!=='balance'){
  for(const w of candidates){
   if(used.has(w.login)||w.hours.some(h=>count(w.from,h)-1<min(w.from)))continue;
   const dest=w.skills.filter(to=>can(w,to)&&w.hours.every(h=>count(to,h)>0||targets[key(to)]>0)&&w.hours.every(h=>count(to,h)<count(w.from,h))&&(!targets[key(to)]||w.hours.some(h=>count(to,h)<targets[key(to)]))).sort((a,b)=>w.hours.reduce((n,h)=>n+count(a,h)-count(b,h),0)||a.localeCompare(b))[0];
   if(dest)add(proposal('single',[[w,dest]]));
  }
 }
 return groups;
}
function smartDiagnosis(input){
 const partners=input.workers.filter(w=>w.from&&w.hours.length&&!w.locked);
 const candidates=partners.filter(w=>w.streak>=input.threshold);
 const key=processKey, same=(a,b)=>a.hours.join(',')===b.hours.join(',');
 const pool=a=>partners.filter(b=>b.login!==a.login&&key(a.from)!==key(b.from)&&same(a,b));
 const knows=(w,p)=>w.skills.some(s=>key(s)===key(p));
 return {candidates:candidates.length,partners:partners.length,windows:candidates.filter(a=>pool(a).length).length,forward:candidates.filter(a=>pool(a).some(b=>knows(a,b.from))).length,targets:Object.values(input.targets).filter(n=>n>0).length};
}
function smartImpact(input,groups){
 const after=new Map(input.counts),i=(p,h)=>JSON.stringify([processKey(p),h]);
 for(const g of groups)for(const m of g.moves)for(const h of m.hours){if(m.from){const k=i(m.from,h);after.set(k,(after.get(k)||0)-1);}const k=i(m.to,h);after.set(k,(after.get(k)||0)+1);}
 const shortage=counts=>Object.entries(input.targets).reduce((sum,[p,min])=>sum+input.hours.reduce((s,h)=>s+Math.max(0,min-(counts.get(i(p,h))||0)),0),0);
 const stuck=input.workers.filter(w=>!w.locked&&w.from&&w.streak>=input.threshold).length;
 const moved=groups.flatMap(g=>g.moves);
 return {before:shortage(input.counts),after:shortage(after),stuck,remaining:stuck-moved.filter(w=>w.from&&w.streak>=input.threshold).length,people:moved.length,available:input.workers.filter(w=>!w.locked&&w.hours.length).length,staffingPreserved:[...new Set([...input.counts.keys(),...after.keys()])].every(k=>(input.counts.get(k)||0)===(after.get(k)||0))};
}

function create({reactive,computed,roster,source,sourceName,language,shared=null}){
 // Display preferences are local UI settings, not part of the shared planning database.
 const TOMORROW_DISPLAY_KEY='mr_obsada_tomorrow_display_v1';
 const tomorrowDisplayDefaults={printShowShiftTime:true,printShowTeamCount:true,printShowTeamName:true};
 function readTomorrowDisplayPrefs(){
  try{
   const saved=JSON.parse(root.localStorage?.getItem(TOMORROW_DISPLAY_KEY)||'{}');
   return Object.fromEntries(Object.entries(tomorrowDisplayDefaults).map(([key,value])=>[key,typeof saved?.[key]==='boolean'?saved[key]:value]));
  }catch(_){return {...tomorrowDisplayDefaults};}
 }
 const tomorrowDisplay=readTomorrowDisplayPrefs();
 function saveTomorrowDisplayPrefs(){
  try{root.localStorage?.setItem(TOMORROW_DISPLAY_KEY,JSON.stringify(Object.fromEntries(Object.keys(tomorrowDisplayDefaults).map(key=>[key,!!state[key]]))));}catch(_){/* Private mode or storage disabled: toggles still work for this session. */}
 }
 const state=reactive({day:localDate(),printDay:nextDate(),printShift:'all',printShowAbsent:false,...tomorrowDisplay,shift:'06-18',mode:false,records:[],competencies:[],competenceSearch:'',competenceScope:'all',competenceSelectedProcesses:[],competenceProcessSearch:'',competencePickerOpen:true,competencePage:1,competenceSaving:false,selectedLogin:'',search:'',newProcess:'',from:0,to:1,folderName:'',busy:false,dirty:false,status:'',error:'',active:false,additionalProcesses:[],hiddenProcesses:[],historyWindow:'week',importedHistory:[],importedStatuses:[],importedSource:'',importedAt:'',unrecognized:0,stanSnapshot:null,stanDate:'',stanShift:'',showDatabase:false,staffFilter:'all',processFilter:'',processDropdownOpen:false,showAllProcesses:false,visibleWorkers:45,removingLogin:'',shiftTeams:{},teamGroups:[],activeTeamId:'',teamTemplates:{},templateName:'',selectedTemplate:'',confirmations:{},excludedHistory:[],teamSearch:'',teamPicker:false,undoAvailable:false,undoLabel:'',lastExcelSync:'',lastBrowserSave:'',syncError:'',pendingChanges:0,tombstones:[],mergePreview:null,mergeChoices:{},mergeFileName:'',mergeBusy:false,mergeMessage:'',mergeFolderAccess:'unknown',dataCenterOpen:false,dataCenterTab:'files',backups:[],backupsBusy:false,backupsError:'',backupsAccess:'unknown',backupPreview:null,stanChanges:[],stanReviewDay:'',stanReviewShift:'',stanNotice:'',actionLogin:'',actionPanel:'menu',processHighlight:'',actionSelected:[],actionType:'WOLNY',actionFrom:localDate(),actionTo:localDate(),actionHour:0,readonlyHourStamp:null,combinedView:true,extraTemplate:'',extraShift:'14-22',teamConflictPreview:null,teamConflictChoices:{},teamSetupOpen:false,teamSetupMode:'saved',teamSetupTemplate:'',teamSetupShift:'14-22',teamSetupName:'',teamRosterOpen:false,dayTeamMenu:'',processMenuLogin:'',dayTeamScheduleOpen:false,dayTeamTargetShift:'',dayTeamTargetId:'',dayTeamTargetDay:'',dayTeamNewShift:'',dayTeamDropConfirm:false,dayTeamPastDropConfirm:false,templateManagerOpen:false,templateDraftName:'',templateDraftMembers:[],templateDraftSearch:'',templateDraftError:'',otherDepartmentProcesses:readOtherDepartmentSelection(),functionalProcesses:readFunctionalProcessSelection(),otherDepartmentSettingsOpen:false,departmentDragProcess:"",departmentDragOver:""});

 // Team instance identity is independent from working hours. Legacy ZESPOLY remains
 // the union of memberships per day/schedule for backwards-compatible assignments.
 const recordsByDay=computed(()=>{const map=new Map();for(const r of state.records){if(!map.has(r.day))map.set(r.day,[]);map.get(r.day).push(r);}return map;});
 const recordsOnDay=day=>recordsByDay.value.get(day)||[];
 function buildGroupsForDay(day){
  const groups=state.teamGroups.filter(g=>g.day===day).map(g=>({...g,members:[...(g.members||[])]}));
  for(const [key,roster] of Object.entries(state.shiftTeams)){
   const sep=key.lastIndexOf('|');if(sep<0||key.slice(0,sep)!==day)continue;
   const shift=key.slice(sep+1),covered=new Set(groups.filter(g=>g.shift===shift).flatMap(g=>g.members));
   const unclaimed=(roster||[]).filter(login=>!covered.has(login));
   if(unclaimed.length)groups.push({id:'legacy:'+key,day,shift,name:'',members:unclaimed});
  }
  for(const r of recordsOnDay(day)){
   if(!groups.some(g=>g.shift===r.shift&&g.members.includes(r.login))){
    const id='legacy:'+shiftKey(day,r.shift);
    let g=groups.find(g=>g.id===id);
    if(!g){g={id,day,shift:r.shift,name:'',members:[]};groups.push(g);}
    if(!g.members.includes(r.login))g.members.push(r.login);
   }
  }
  for(const g of groups){
   if(g.name||!g.id.startsWith('legacy:'))continue;
   const templ=Object.entries(state.teamTemplates).find(([name,people])=>
    Array.isArray(people)&&people.length===g.members.length&&people.every(login=>g.members.includes(login)));
   if(templ)g.name=templ[0];
  }
  return groups;
 }
 const activeDayGroups=computed(()=>buildGroupsForDay(state.day));
 function groupsForDay(day){return day===state.day?activeDayGroups.value:buildGroupsForDay(day);}
 function materializeGroups(day){
  const known=new Set(state.teamGroups.map(g=>g.id));
  for(const group of groupsForDay(day))if(!known.has(group.id)){
   state.teamGroups.push({...group,members:[...group.members]});known.add(group.id);
  }
 }
 function getActiveGroup(){return groupsForDay(state.day).find(g=>g.id===state.activeTeamId&&g.shift===state.shift)||groupsForDay(state.day).find(g=>g.shift===state.shift)||null;}
 function selectGroup(id){const g=groupsForDay(state.day).find(t=>t.id===id);if(!g)return false;state.activeTeamId=g.id;state.shift=g.shift;return true;}
 function updateGroupMembers(id,members){
  materializeGroups(state.day);
  const normalized=[...new Set(members.map(norm).filter(Boolean))];
  state.teamGroups=state.teamGroups.map(g=>g.id===id?{...g,members:normalized}:g);
  const group=state.teamGroups.find(g=>g.id===id);if(!group)return;
  const key=shiftKey(group.day,group.shift);
  state.shiftTeams={...state.shiftTeams,[key]:[...new Set(state.teamGroups.filter(g=>g.day===group.day&&g.shift===group.shift).flatMap(g=>g.members))]};
 }
 function newGroupId(){return 'team-'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12));}
 function makeGroup(day,shift,name,members){
  materializeGroups(day);
  const group={id:newGroupId(),day,shift,name:norm(name).slice(0,80),members:[...new Set(members.map(norm).filter(Boolean))]};
  state.teamGroups=[...state.teamGroups,group];
  const key=shiftKey(day,shift);
  state.shiftTeams={...state.shiftTeams,[key]:[...new Set([...(state.shiftTeams[key]||[]),...group.members])]};
  state.activeTeamId=group.id;
  return group;
 }
 let folderHandle=null,writing=false,queued=false,lastExportHash=null,undoSnapshot=null,revision=0,exportRevision=0,lastSavedRecords=[];
 const fingerprint=(records,history=[],statuses=[],teams={},stan=null,hiddenProcesses=[],confirmations={},excludedHistory=[],teamTemplates={},tombstones=[],teamGroups=[],competencies=[])=>JSON.stringify({...(competencies.length?{competencies:normalizeCompetencies(competencies,true).map(r=>[r.login,processKey(r.process),r.level,r.updated])}:{}),tombstones:tombstones.map(t=>[t.key,t.at]).sort((a,b)=>a[0].localeCompare(b[0])),excludedHistory:[...excludedHistory].sort(),...(Object.keys(confirmations).length?{confirmations:Object.entries(confirmations).sort((a,b)=>a[0].localeCompare(b[0]))}:{}),stan:stan?{updatedAt:stan.updatedAt,...(stan.day?{day:stan.day,shift:stan.shift}:{}),intervals:stan.intervals.map(iv=>[iv.label,(iv.people||[]).map(p=>[p.login,p.process])])}:null,teams:Object.entries(teams).map(([k,v])=>[k,[...v].sort()]).sort((a,b)=>a[0].localeCompare(b[0])),records:records.map(r=>[r.day,r.shift,r.slot,r.login,r.process]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),history:history.map(r=>[r.date,r.login,r.process,r.hours,r.source,r.sourceType]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),statuses:statuses.map(r=>[r.date,r.login,r.status,r.source]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),...(hiddenProcesses.length?{hiddenProcesses:[...hiddenProcesses].sort()}: {}),...(Object.keys(teamTemplates).length?{teamTemplates:Object.entries(teamTemplates).map(([k,v])=>[k,[...v].sort()]).sort((a,b)=>a[0].localeCompare(b[0]))}: {}),...(teamGroups.length?{teamGroups:teamGroups.map(g=>[g.id,g.day,g.shift,g.name,[...g.members].sort()]).sort((a,b)=>a[0].localeCompare(b[0]))}: {})});
 // One canonical fingerprint for disk files, write snapshots and repair backups.
 const databaseFingerprint=model=>fingerprint(model.records,model.history,model.statuses,model.shiftTeams,model.stan,model.hiddenProcesses,model.confirmations,model.excludedHistory,model.teamTemplates,model.tombstones,model.teamGroups,model.competencies);
 // Compare what actually survives XLSX serialization, not the live STAN model.
 // STAN_SNAPSHOT stores rows only for intervals with people, so empty hourly
 // intervals cannot be expected to reappear after reading the workbook.
 const persistedFingerprint=(XLSX,records,history=[],statuses=[],teams={},stan=null,hiddenProcesses=[],confirmations={},excludedHistory=[],teamTemplates={},tombstones=[],teamGroups=[],competencies=[])=>{
  const model=readDatabase(XLSX,buildWorkbook(XLSX,records,history,statuses,teams,stan,hiddenProcesses,confirmations,excludedHistory,teamTemplates,tombstones,teamGroups,competencies));
  return databaseFingerprint(model);
 };
 const legacyFingerprint=records=>JSON.stringify(records.map(r=>[r.day,r.shift,r.slot,r.login,r.process]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
 const shifts=SHIFT_OPTIONS.map(([value,start,end])=>({value,label:start+'–'+end}));
 // Cache the extension index: a large historical database must not be rescanned for every visible worker.
 const extensionIndex=computed(()=>{
  const map=new Map(),lengths=new Map();
  const note=(day,shift,login,n)=>{
   if(!Number.isFinite(n)||n<=0)return;
   for(const key of [shiftKey(day,shift),shiftKey(day,shift)+'|'+login])map.set(key,Math.max(map.get(key)||0,Math.min(MAX_EXTENSION,Math.floor(n))));
  };
  for(const r of state.importedStatuses)if(String(r.source).startsWith(EXT_SOURCE))note(r.date,r.source.slice(EXT_SOURCE.length),r.login,Number(r.status));
  for(const r of state.records){if(!lengths.has(r.shift))lengths.set(r.shift,makeSlots(r.day,r.shift).length);note(r.day,r.shift,r.login,Number(r.slot)+1-lengths.get(r.shift));}
  return map;
 });
 const workerExt=(login,day=state.day,shift=state.shift)=>extensionIndex.value.get(shiftKey(day,shift)+(login?'|'+login:''))||0;
 const workerSlots=(login,day=state.day,shift=state.shift)=>makeSlots(day,shift,workerExt(login,day,shift));
 const effectiveSlots=(day,shift)=>makeSlots(day,shift,workerExt('',day,shift));
 const slots=computed(()=>effectiveSlots(state.day,state.shift));
 const actionSlots=computed(()=>workerSlots(state.actionLogin));
 const extensionEnd=(login,day=state.day,shift=state.shift)=>workerExt(login,day,shift)?workerSlots(login,day,shift).at(-1)?.to:'';
 const extensionOptions=computed(()=>Array.from({length:MAX_EXTENSION+1},(_,n)=>({value:n,end:makeSlots(state.day,state.shift,n).at(-1)?.to})));
 const extensionProcess=computed(()=>{const base=makeSlots(state.day,state.shift).length;const ext=workerExt(state.actionLogin);return state.records.find(r=>r.day===state.day&&r.shift===state.shift&&r.login===state.actionLogin&&r.slot===base+ext-1)?.process||'';});
 const extensionMessage=(pl,ru,en,uk)=>({pl,ru,en,uk}[language?.()]||pl);
 const extensionNote=end=>extensionMessage('Do '+end,'До '+end,'Until '+end,'До '+end);
 const extensionGuard=()=>{state.error=extensionMessage('Najpierw zmień lub usuń indywidualne nadgodziny.','Сначала измени или отмени индивидуальное продление смены.','Adjust or remove individual overtime first.','Спершу змініть або скасуйте індивідуальне продовження.');return false;};
 function openExtension(){
  state.actionType='extension';state.actionPanel='form';state.extensionAmount=workerExt(state.actionLogin)||1;state.extensionMode='continue';state.error='';
  if(!extensionProcess.value)state.extensionMode='manual';
 }
 async function applyExtension(){
  const login=state.actionLogin,day=state.day,shift=state.shift,n=Number(state.extensionAmount),old=workerExt(login),base=makeSlots(day,shift).length;
  if(!team.value.includes(login)||!base||!Number.isInteger(n)||n<0||n>MAX_EXTENSION)return false;
  const fail=(pl,ru,en,uk)=>{state.error=extensionMessage(pl,ru,en,uk);return false;};
  if(n===old){closeWorkerActions();return true;}
  const extra=makeSlots(day,shift,n).slice(base);
  if(n>old){
   const added=extra.slice(old);
   if(added.some(h=>isWorkerAbsentAt(login,day,shift,h.start)))return fail('Najpierw usuń nieobecność w tych godzinach.','Сначала убери отсутствие в эти часы.','Clear absence during those hours first.','Спершу приберіть відсутність у ці години.');
   const times=new Set(added.map(h=>h.start));
   const clash=Object.entries(state.shiftTeams).some(([key,people])=>{const [d,c]=key.split('|');return key!==shiftKey(day,shift)&&people.includes(login)&&workerSlots(login,d,c).some(h=>times.has(h.start));})||state.teamGroups.some(g=>(g.day!==day||g.shift!==shift)&&g.members.includes(login)&&workerSlots(login,g.day,g.shift).some(h=>times.has(h.start)))||state.records.some(r=>r.login===login&&(r.day!==day||r.shift!==shift)&&times.has(recordSlot(r)?.start));
   if(clash)return fail('Pracownik ma inną zmianę w tych godzinach.','У сотрудника другая смена в эти часы.','The worker has another shift during these hours.','Працівник має іншу зміну в ці години.');
  }else{
   const removed=state.records.filter(r=>r.day===day&&r.shift===shift&&r.login===login&&r.slot>=base+n);
   if(removed.some(r=>recordSlot(r)?.start<=clock.now))return fail('Nie można usunąć rozpoczętych godzin nadliczbowych.','Нельзя удалить уже начавшиеся дополнительные часы.','Started overtime hours cannot be removed.','Не можна видалити вже розпочаті додаткові години.');
   if(removed.length&&root.confirm&&!root.confirm(extensionMessage('Usunąć przyszłe przydziały poza nowym końcem zmiany?','Удалить будущие назначения за новым концом смены?','Remove future assignments beyond the new shift end?','Видалити майбутні призначення за новим кінцем зміни?')))return false;
  }
  const continuation=extensionProcess.value;
  snapshot('extension');
  state.importedStatuses=state.importedStatuses.filter(r=>!(r.source===EXT_SOURCE+shift&&r.date===day&&r.login===login));
  if(n)state.importedStatuses.push({date:day,login,status:String(n),source:EXT_SOURCE+shift});
  if(n<old)state.records=state.records.filter(r=>!(r.day===day&&r.shift===shift&&r.login===login&&r.slot>=base+n));
  else if(state.extensionMode==='continue'&&continuation){
   const process=continuation;
   state.records=applyAssignment(state.records,{day,shift,login,process,from:base+old,to:base+n,extraHours:n});
  }
  state.from=Math.min(state.from,Math.max(0,slots.value.length-1));state.to=state.from+1;
  state.error='';await save();if(state.status==='BROWSER_SAVE_FAILED')return false;closeWorkerActions();return true;
 }
 const sharedTimeline=computed(()=>{
  const groups=groupsForDay(state.day),codes=[...new Set(groups.map(g=>g.shift))];
  if(!codes.length)return [];
  const teams=Object.fromEntries(groups.map(g=>[shiftKey(state.day,g.shift),g.members]));
  return combinedTimeline(state.day,codes[0],teams,recordsOnDay(state.day),state.importedStatuses);
 });
 const activeTeamShifts=computed(()=>{
  const codes=new Set([state.shift]);
  for(const key of Object.keys(state.shiftTeams)){
   const sep=key.lastIndexOf('|');if(sep>=0&&key.slice(0,sep)===state.day)codes.add(key.slice(sep+1));
  }
  for(const r of state.records)if(r.day===state.day)codes.add(r.shift);
  return shifts.filter(s=>codes.has(s.value)).map(s=>({...s,count:new Set([...(state.shiftTeams[shiftKey(state.day,s.value)]||[]),...state.records.filter(r=>r.day===state.day&&r.shift===s.value).map(r=>r.login)]).size}));
 });
 // Report-only guard for legacy/imported status values stored as assignments.
 // Match whole status names (and @time payloads), not substrings of actual processes.
 function isTomorrowProcess(value){
  const key=processKey(value).replace(/[Łł]/g,'L').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/_/g,' ').replace(/\s+/g,' ').trim();
  return !!key&&!/^(?:N\s*\/\s*N|NN|NUN|NIEOBECN[YAOSC]*|WOLN[YE]|WOLNE I URLOPY|URLOP(?: .*)?|L4|CHOROBOWE|ZWOLNIENIE|W DOMU|PRZERWA(?: .*)?|SPOZNIENIE(?: .*)?|WCZESNIEJSZE WYJSCIE(?: .*)?|LATE|LATE ARRIVAL|EARLY|EARLY EXIT|EARLY DEPARTURE|ABSENT|ABSENCE|DAY OFF|LEAVE|SICK LEAVE|BREAK|BRAK|BRAK PRZYDZIALU|BEZ PRZYDZIALU|UNASSIGNED|NO ASSIGNMENT|NOT ASSIGNED|PLAN|POTWIERDZONE(?: AUTO)?|CONFIRMED(?: AUTO)?|AUTO CONFIRMED|STATUS|NADGODZINY)(?:$|@)/.test(key);
 }
 // A read-only, on-demand printable plan. It never changes local records or imported history.
 const tomorrowPlan=computed(()=>{
  const day=state.printDay;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return {day,teams:[],absentPeople:[],total:0,assigned:0,missing:0};
  const selected=state.printShift;
  const teams=[];
  for(const group of groupsForDay(day)){
   if(selected!=='all'&&selected!==group.shift)continue;
   const shift=group.shift,sh=shifts.find(x=>x.value===shift);
   if(!sh)continue;
   const members=[...group.members].sort((a,b)=>a.localeCompare(b));
   if(!members.length)continue;
   const people=[];
   for(const login of members){
    const slots=workerSlots(login,day,shift);
    const statuses=state.importedStatuses.filter(r=>r.source===ABSENCE_SOURCE&&r.date===day&&r.login===login).map(r=>r.status);
    const status=statuses.find(v=>ABSENCE_TYPES.has(v))||'';
    const bySlot=new Map(state.records.filter(r=>r.day===day&&r.shift===shift&&r.login===login).map(r=>[Number(r.slot),norm(r.process)]));
    const segments=[];
    for(const slot of slots){
     const absent=statusAtHour(statuses,day,shift,slot.start);
     const assignment=bySlot.get(slot.index)||'';
     const process=!absent&&isTomorrowProcess(assignment)?assignment:'';
     const label=absent?(absent==='early'?'EARLY_EXIT':absent==='late'?'LATE_ARRIVAL':absent):process;
     if(!label)continue;
     const last=segments[segments.length-1];
     if(last&&last.key===label&&last.end===slot.start){last.end=slot.end;last.to=slot.to;}
     else segments.push({key:label,process:!absent,label,from:slot.from,to:slot.to,start:slot.start,end:slot.end,absent:!!absent});
    }
    const work=segments.filter(x=>x.process);
    const absent=segments.filter(x=>x.absent);
    const row={login,extensionEnd:extensionEnd(login,day,shift),parts:work,absences:absent,unassigned:work.length===0&&absent.length===0};
    // Full-day leave is displayed in a separate block, never as a working shift.
    if(!ABSENCE_TYPES.has(status))people.push(row);
   }
   teams.push({id:group.id,shift,label:sh.label,name:group.name||sh.label,people,total:members.length,assigned:people.filter(p=>p.parts.length).length});
  }
  const known=new Set(teams.flatMap(t=>t.people.map(p=>p.login)));
  const absentMap=new Map();
  if(state.printShowAbsent){
   for(const row of state.importedStatuses){
    if(row.date!==day||!ABSENCE_TYPES.has(row.status)||!row.login)continue;
    if(row.source!==ABSENCE_SOURCE)continue;
    // A saved day-off or leave remains visible even when no shift assignment exists.
    if(!known.has(row.login))absentMap.set(row.login,{login:row.login,status:row.status});
   }
  }
  const absentPeople=[...absentMap.values()].sort((a,b)=>a.status.localeCompare(b.status)||a.login.localeCompare(b.login));
  return {day,teams,absentPeople,total:teams.reduce((n,t)=>n+t.people.length,0),assigned:teams.reduce((n,t)=>n+t.assigned,0),missing:teams.reduce((n,t)=>n+t.people.filter(p=>p.unassigned).length,0)};
 });
 // Export-only selection. Does not modify planned hours, database records or PDF.
 const PRINT_PREF_KEY='mr_obsada_print_selection_v1';
 function readPrintPrefs(){
  try{const raw=JSON.parse(root.localStorage?.getItem(PRINT_PREF_KEY)||'{}');return {excludedWorkers:raw.excludedWorkers&&typeof raw.excludedWorkers==='object'?raw.excludedWorkers:{},excludedProcesses:raw.excludedProcesses&&typeof raw.excludedProcesses==='object'?raw.excludedProcesses:{}};}
  catch(_){return {excludedWorkers:{},excludedProcesses:{}};}
 }
 const printPrefs=readPrintPrefs();
 state.exportMode='excel';
 state.printExcludedWorkers=printPrefs.excludedWorkers;
 state.printExcludedProcesses=printPrefs.excludedProcesses;
 state.exportOpen=false;
 state.exportSearch='';
 state.exportTeam='all';
 // Excel selection belongs to one export dialog, never a previous day or session.
 state.exportExcludedWorkers={};
 state.exportExcludedProcesses={};
 function rememberPrintPrefs(){
  try{root.localStorage?.setItem(PRINT_PREF_KEY,JSON.stringify({excludedWorkers:state.printExcludedWorkers,excludedProcesses:state.printExcludedProcesses}));}catch(_){/* private browsing or storage disabled */}
 }
 const selectionWorkers=()=>state.exportMode==='print'?state.printExcludedWorkers:state.exportExcludedWorkers;
 const selectionProcesses=()=>state.exportMode==='print'?state.printExcludedProcesses:state.exportExcludedProcesses;
 const rememberSelection=()=>{if(state.exportMode==='print')rememberPrintPrefs();};
 const exportCandidates=computed(()=>{
  const report=tomorrowPlan.value, people=new Map();
  for(const team of report.teams)for(const person of team.people){
   let worker=people.get(person.login);
   if(!worker){worker={login:person.login,teams:[],processes:[],absent:false,status:''};people.set(person.login,worker);}
   if(!worker.teams.some(x=>x.id===team.id))worker.teams.push({id:team.id,shift:team.shift,label:team.name});
   for(const p of person.parts){const name=p.key;if(name&&!worker.processes.includes(name))worker.processes.push(name);}
  }
  const workers=[...people.values()].sort((a,b)=>a.login.localeCompare(b.login,undefined,{numeric:true}));
  const absent=state.printShowAbsent?report.absentPeople.map(p=>({login:p.login,teams:[],processes:[],absent:true,status:p.status})):[];
  return {workers,absent,total:workers.length+absent.length};
 });
 const exportVisiblePeople=computed(()=>{
  const q=state.exportSearch.trim().toLocaleLowerCase(),team=state.exportTeam;
  return exportCandidates.value.workers.filter(p=>(team==='all'||p.teams.some(t=>t.id===team))&&(!q||p.login.toLocaleLowerCase().includes(q)||p.processes.some(x=>x.toLocaleLowerCase().includes(q))||p.teams.some(t=>t.label.toLocaleLowerCase().includes(q))));
 });
 const exportVisibleAbsent=computed(()=>{
  const q=state.exportSearch.trim().toLocaleLowerCase();
  return state.exportTeam==='all'?exportCandidates.value.absent.filter(p=>!q||p.login.toLocaleLowerCase().includes(q)||p.status.toLocaleLowerCase().includes(q)):[];
 });
 function exportWorkerKey(p){return (p.absent?'absent:':'worker:')+p.login;}
 function exportPartKey(login,process){return JSON.stringify([login,process]);}
 function exportWorkerChecked(p){
  if(selectionWorkers()[exportWorkerKey(p)]===true)return false;
  // The worker checkbox must agree with the effective process selection.
  return p.absent||!p.processes?.length||p.processes.some(name=>exportPartChecked(p,name));
 }
 function printPartChecked(p,process){
  // A single-process worker has no separate process checkbox. A remembered
  // exclusion from a previous multi-process day must not hide that worker.
  return (p?.processes?.length===1&&p.processes[0]===process)||state.printExcludedProcesses[exportPartKey(p?.login,process)]!==true;
 }
 function exportPartChecked(p,process){return state.exportMode==='print'?printPartChecked(p,process):state.exportExcludedProcesses[exportPartKey(p.login,process)]!==true;}
 function setExportWorker(p,checked){
  const map=selectionWorkers(),key=exportWorkerKey(p);
  if(checked){
   delete map[key];
   // Re-select restores all Excel processes. For print retain deliberate
   // partial choices, but restore processes if all were excluded.
   const names=p.processes||[];
   if(state.exportMode==='excel'||names.length===1||(names.length&&!names.some(name=>exportPartChecked(p,name)))){
    const parts=selectionProcesses();
    for(const name of names)delete parts[exportPartKey(p.login,name)];
   }
  }else map[key]=true;
  rememberSelection();
 }
 function setExportPart(p,process,checked){const map=selectionProcesses(),key=exportPartKey(p.login,process);if(checked)delete map[key];else map[key]=true;rememberSelection();}
 function toggleVisibleExport(checked){for(const p of [...exportVisiblePeople.value,...exportVisibleAbsent.value])setExportWorker(p,checked);}
 function openTomorrowExport(){
  if(!tomorrowPlan.value.teams.length)return false;
  state.exportMode='excel';state.exportExcludedWorkers={};state.exportExcludedProcesses={};state.exportSearch='';state.exportTeam='all';state.exportOpen=true;return true;
 }
 function openTomorrowPrint(){
  if(!tomorrowPlan.value.teams.length)return false;
  state.exportMode='print';state.exportSearch='';state.exportTeam='all';state.exportOpen=true;return true;
 }
 function closeTomorrowExport(){state.exportOpen=false;}
 const exportSelectedCount=computed(()=>[...exportCandidates.value.workers,...exportCandidates.value.absent].filter(exportWorkerChecked).length);
 function confirmTomorrowExport(){
  const ok=state.exportMode==='print'?printTomorrowPlan(true):exportTomorrowExcel();
  if(ok)state.exportOpen=false;return ok;
 }
 const tomorrowPlanAvailableShifts=computed(()=>{
  const codes=new Set();
  for(const key of Object.keys(state.shiftTeams)){const sep=key.lastIndexOf('|');if(sep>0&&key.slice(0,sep)===state.printDay)codes.add(key.slice(sep+1));}
  for(const r of state.records)if(r.day===state.printDay)codes.add(r.shift);
  return [...codes];
 });
 function printTomorrowPlan(selectedOnly=false){
  const original=tomorrowPlan.value;
  const keep=(p)=>state.printExcludedWorkers[exportWorkerKey(p)]!==true;
  const workerByLogin=selectedOnly?new Map(exportCandidates.value.workers.map(p=>[p.login,p])):null;
  const keepProcess=(login,key)=>printPartChecked(workerByLogin.get(login),key);
  const workersWithProcesses=new Set(original.teams.flatMap(t=>t.people.filter(p=>p.parts.length).map(p=>p.login)));
  const report=selectedOnly?{
   ...original,
   teams:original.teams.map(team=>({...team,people:team.people.filter(person=>keep({login:person.login,absent:false})).map(person=>({
    ...person,
    parts:person.parts.filter(part=>keepProcess(person.login,part.key))
   })).filter(person=>person.parts.length||!workersWithProcesses.has(person.login))})).filter(team=>team.people.length),
   absentPeople:original.absentPeople.filter(person=>keep({login:person.login,absent:true}))
  }:original;
  if(!report.teams.length&&!report.absentPeople.length)return false;
  const lang=language?.()||'pl';
  const translate=(pl,ru,en,uk)=>({pl,ru,en,uk}[lang]||pl);
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=segment=>esc(segment.key);
  const noProcess=translate('Bez przydziału','Без назначения','Unassigned','Без призначення');
  const displayDay=report.day.split('-').reverse().join('.');
  const html=`<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><title>INCYDENTY · STAN · ${esc(displayDay)}</title><style>
  @page{size:A4 portrait;margin:8mm}
  *{box-sizing:border-box}
  html,body{width:100%;margin:0;padding:0}
  body{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#19283c;font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .document-header{text-align:center;padding:7px 0 15px;margin-bottom:13px}
  .document-header h1{font-size:27px;line-height:1.06;letter-spacing:.025em;font-weight:800;margin:0;color:#17283f}
  .document-header .subhead{font-size:21px;line-height:1.2;letter-spacing:.015em;font-weight:750;margin-top:5px;color:#233a56}
  .document-header:after{content:"";display:block;width:46px;height:3px;border-radius:5px;background:#9cacbe;margin:13px auto 0}
  .grid{display:grid;grid-template-columns:${report.absentPeople.length&&report.teams.length?'minmax(0,1fr) minmax(0,1fr) minmax(0,.74fr)' : report.absentPeople.length?'minmax(0,1fr)':`repeat(${Math.max(1,Math.min(report.teams.length,2))},minmax(0,1fr))`};gap:8px;align-items:start}
  .team{min-width:0;border:1px solid #d9e1ea;border-radius:12px;overflow:hidden;break-inside:auto;background:#fff}
  .team h2{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:14px;line-height:1.2;font-weight:750;background:#eaf0f6;padding:11px 10px;margin:0;color:#1c3049;break-after:avoid}
  .team h2 span{min-width:0;overflow-wrap:anywhere}
  .team.absent h2{background:#eef0f3}
  .team.absent td:first-child{width:70px}
  .team h2 small{font-size:10px;color:#53677e;font-weight:600;white-space:nowrap}
  .team h2 .team-count{margin-left:auto}
  table{width:100%;border-collapse:collapse;table-layout:fixed}
  tr{break-inside:avoid;page-break-inside:avoid}
  td{padding:9px 7px;border-bottom:1px solid #e0e6ef;vertical-align:top;line-height:1.36}
  tr:last-child td{border-bottom:0}
  td:first-child{width:83px;font-weight:800;font-size:11.5px;white-space:nowrap;color:#1e324c;letter-spacing:-.015em;border-right:1px solid #e0e6ef}
  td:nth-child(2){padding:9px 7px;text-align:center;vertical-align:middle}
  tr:nth-child(even){background:#f5f7fa}
  .entry{display:block;line-height:1.42;margin:0 0 4px;overflow-wrap:anywhere;font-weight:650;font-size:11px}
  .entry:last-child{margin-bottom:0}
  .entry small{display:inline;font-size:9.6px;font-weight:500;color:#62758a;white-space:normal;margin-left:2px}
  .muted{color:#7e8da0;font-weight:450}
  button{font:inherit;padding:8px 14px;border:1px solid #8897aa;border-radius:6px;background:white;cursor:pointer}
  @media print{.actions{display:none!important}html,body{width:auto}.grid{gap:8px}.team{box-shadow:none}}
  @media screen{body{max-width:810px;margin:20px auto;padding:0 12px}.actions{position:sticky;top:0;background:white;padding:8px 0 12px;z-index:5}}
  @media screen and (max-width:550px){.grid{grid-template-columns:1fr}}
  </style></head><body><div class="actions"><button onclick="window.print()">${esc(translate('Drukuj','Печать','Print','Друк'))}</button></div><header class="document-header"><h1>INCYDENTY</h1><div class="subhead">STAN - ${esc(displayDay)}</div></header><main class="grid">${report.teams.map(team=>`<section class="team">${(state.printShowTeamName&&team.name!==team.label)||state.printShowShiftTime||state.printShowTeamCount?`<h2>${state.printShowTeamName&&team.name!==team.label?`<span>${esc(team.name)}</span>`:''}${state.printShowShiftTime?`<small>${esc(team.label)}</small>`:''}${state.printShowTeamCount?`<small class="team-count">${team.people.length} ${esc(translate('osób','чел.','people','осіб'))}</small>`:''}</h2>`:''}<table><tbody>${team.people.map(person=>`<tr><td>${esc(person.login)}</td><td>${person.parts.length?person.parts.map(part=>`<span class="entry">${fmt(part)}</span>`).join(''):'<span class="muted">'+esc(noProcess)+'</span>'}${person.extensionEnd?'<span class="entry muted">'+esc(extensionNote(person.extensionEnd))+'</span>':''}</td></tr>`).join('')}</tbody></table></section>`).join('')}${report.absentPeople.length?`<section class="team absent"><h2><span>${esc(translate('Nieobecni','Отсутствуют','Absent','Відсутні'))}</span></h2><table><tbody>${report.absentPeople.map(p=>`<tr><td>${esc(p.login)}</td><td>${esc(p.status)}</td></tr>`).join('')}</tbody></table></section>`:''}</main></body></html>`;
  const win=root.open('','_blank');if(!win){state.error='PRINT_POPUP_BLOCKED';return false;}
  win.document.open();win.document.write(html);win.document.close();win.focus();return true;
 }
 // Separate human-readable export, never the local Obsada database workbook.
 // Preserve every distinct planned process when time ranges are hidden.
 function exportTomorrowExcel(){
  const report=tomorrowPlan.value;
  if(!report.teams.length||!root.XLSX?.utils)return false;
  const xlsx=root.XLSX;
  const date=report.day.split('-').reverse().join('.');
  const noProcess=({pl:'Bez przydziału',ru:'Без назначения',en:'Unassigned',uk:'Без призначення'})[language?.()||'pl']||'Bez przydziału';
  const workerByLogin=new Map(exportCandidates.value.workers.map(p=>[p.login,p]));
  const sortLogin=(a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true});
  // Keep each selected shift/team as its own block, exactly as in Plan na jutro.
  // Only the Excel layout changes; the selection flags, database and roster do not.
  const blocks=[];
  for(const team of report.teams){
   const people=[];
   for(const person of team.people){
    const worker=workerByLogin.get(person.login);
    if(!worker||state.exportExcludedWorkers[exportWorkerKey(worker)]===true||
       (worker.processes.length&&!worker.processes.some(name=>state.exportExcludedProcesses[exportPartKey(worker.login,name)]!==true)))continue;
    const teamProcesses=new Set(person.parts.map(p=>p.key));
    const parts=worker.processes.filter(name=>teamProcesses.has(name)&&state.exportExcludedProcesses[exportPartKey(worker.login,name)]!==true);
    if(teamProcesses.size&&!parts.length)continue;
    people.push([person.login,[parts.join('\n')||noProcess,person.extensionEnd?extensionNote(person.extensionEnd):''].filter(Boolean).join('\n')]);
   }
   people.sort(sortLogin);
   if(people.length)blocks.push({label:team.name||team.label||team.shift||'PRACOWNICY',people});
  }
  const absent=exportCandidates.value.absent.filter(p=>state.exportExcludedWorkers[exportWorkerKey(p)]!==true).map(p=>[p.login,p.status]);
  if(absent.length)blocks.push({label:'WOLNE I URLOPY',people:absent,absent:true});
  if(!blocks.length)return false;
  // Two data columns per block, separated by one narrow gutter: A:B / D:E / G:H.
  const ncols=blocks.length*3-1;
  const maxRows=Math.max(...blocks.map(b=>b.people.length));
  const rows=Array.from({length:maxRows+4},()=>Array(ncols).fill(''));
  rows[0][0]='INCYDENTY · STAN OSOBOWY';
  rows[1][0]=`DATA ${date}   ·   ZMIANA A/B`;
  for(let i=0;i<blocks.length;i++){
   const c=i*3,block=blocks[i];
   rows[3][c]=block.label;
   for(let r=0;r<block.people.length;r++){
    rows[r+4][c]=block.people[r][0];
    rows[r+4][c+1]=block.people[r][1];
   }
  }
  const ws=xlsx.utils.aoa_to_sheet(rows);
  ws['!merges']=[
   {s:{r:0,c:0},e:{r:0,c:ncols-1}},
   {s:{r:1,c:0},e:{r:1,c:ncols-1}},
   ...blocks.map((block,i)=>({s:{r:3,c:i*3},e:{r:3,c:i*3+1}}))
  ];
  ws['!cols']=blocks.flatMap((block,i)=>[
   {wch:16}, {wch:block.absent?17:30}, ...(i===blocks.length-1?[]:[{wch:3}])
  ]);
  ws['!rows']=rows.map((row,i)=>({hpt:i===0?37:i===1?28:i===2?13:i===3?28:
   Math.max(23,14*Math.max(1,...blocks.map((block,j)=>String(row[j*3+1]||'').split('\n').length)))}));
  const style=(fill,fontColor,bold,size,align)=>({
   font:{name:'Aptos',sz:size,bold,color:{rgb:fontColor}},
   fill:{patternType:'solid',fgColor:{rgb:fill}},
   alignment:{vertical:'center',horizontal:align,wrapText:true}
  });
  const apply=(r,c,s)=>{
   const address=xlsx.utils.encode_cell({r,c});
   if(!ws[address])ws[address]={t:'s',v:''};
   ws[address].s=s;
  };
  for(let c=0;c<ncols;c++){
   apply(0,c,style('DCEAF5','253C52',true,15,'center'));
   apply(1,c,style('EFF5FA','526B82',true,10,'center'));
  }
  for(let i=0;i<blocks.length;i++){
   const c=i*3,block=blocks[i];
   for(const col of [c,c+1])apply(3,col,style(block.absent?'E8EDF3':'D8E5F0',block.absent?'52677C':'304E67',true,10,'center'));
   for(let r=0;r<block.people.length;r++){
    const fill=r%2===0?'FFFFFF':'F4F8FC';
    apply(r+4,c,style(fill,'28618F',true,10,'left'));
    apply(r+4,c+1,style(fill,'263345',false,10,'center'));
   }
  }
  const lastColumn=xlsx.utils.encode_col(ncols-1);
  ws['!printArea']=`A1:${lastColumn}${rows.length}`;
  ws['!pageSetup']={orientation:'portrait',paperSize:9,fitToWidth:1,fitToHeight:1,
   margins:{left:0.25,right:0.25,top:0.35,bottom:0.35,header:0.1,footer:0.1}};
  ws['!margins']={left:0.25,right:0.25,top:0.35,bottom:0.35,header:0.1,footer:0.1};
  const book=xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book,ws,'STAN');
  book.Workbook=book.Workbook||{};
  book.Workbook.Names=[...(book.Workbook.Names||[]),{Name:'_xlnm.Print_Area',Sheet:0,Ref:`STAN!$A$1:$${lastColumn}$${rows.length}`}];
  xlsx.writeFile(book,`Stan Osobowy Incydenty ${date}.xlsx`,{bookType:'xlsx',cellStyles:true});
  return true;
 }

 const dayTeams=computed(()=>groupsForDay(state.day).map(group=>{
  const shift=shifts.find(s=>s.value===group.shift);
  return {...shift,...group,value:group.shift,count:group.members.length,label:shift?.label||group.shift};
 }).sort((a,b)=>shifts.findIndex(s=>s.value===a.shift)-shifts.findIndex(s=>s.value===b.shift)||a.name.localeCompare(b.name)));
 function chooseTemplateForManagement(){
  const name=state.selectedTemplate;
  state.templateDraftName=name||'';
  state.templateDraftMembers=name&&Array.isArray(state.teamTemplates[name])?[...state.teamTemplates[name]]:[];
  state.templateDraftSearch='';state.templateDraftError='';
 }
 function newTeamTemplate(){state.selectedTemplate='';chooseTemplateForManagement();}
 const templateDraftCandidates=computed(()=>{
  const q=norm(state.templateDraftSearch).toLocaleLowerCase();
  if(!q)return [];
  const members=new Set(state.templateDraftMembers);
  return initialWorkers.value.filter(login=>!members.has(login)&&(login.toLocaleLowerCase().includes(q)||(workerNames.value.get(login)||'').includes(q))).slice(0,20);
 });
 function addTemplateDraftMember(login){login=norm(login);if(!initialWorkers.value.includes(login)||state.templateDraftMembers.includes(login))return false;
  state.templateDraftMembers=[...state.templateDraftMembers,login];state.templateDraftSearch='';state.templateDraftError='';return true;
 }
 function removeTemplateDraftMember(login){state.templateDraftMembers=state.templateDraftMembers.filter(x=>x!==login);state.templateDraftError='';}
 async function saveTemplateDraft(){
  const old=state.selectedTemplate;
  const name=norm(state.templateDraftName).replace(/\s+/g,' ');
  const members=[...new Set(state.templateDraftMembers.map(norm).filter(Boolean))];
  state.templateDraftError='';
  if(!name||name.length>80){state.templateDraftError='NAME_REQUIRED';return false;}
  if(!members.length){state.templateDraftError='MEMBERS_REQUIRED';return false;}
  if(old&&!Object.prototype.hasOwnProperty.call(state.teamTemplates,old)){state.templateDraftError='TEMPLATE_MISSING';return false;}
  if(Object.keys(state.teamTemplates).some(key=>key!==old&&key.toLocaleLowerCase('pl-PL')===name.toLocaleLowerCase('pl-PL'))){state.templateDraftError='DUPLICATE_NAME';return false;}
  snapshot('save-template-draft');
  const next={...state.teamTemplates};
  if(old&&old!==name)delete next[old];
  next[name]=members;
  state.teamTemplates=next;
  state.selectedTemplate=name;
  await save();return state.status!=='BROWSER_SAVE_FAILED';
 }

 function selectDayShift(code,groupId=null){
  if(!SHIFT_OPTIONS.some(s=>s[0]===code))return false;
  state.activeTeamId=groupId||groupsForDay(state.day).find(g=>g.shift===code)?.id||'';
  state.shift=code;state.from=0;state.to=1;state.selectedLogin='';state.staffFilter='all';state.visibleWorkers=45;
  return true;
 }
 function openDayTeamRoster(id){
  const group=dayTeams.value.find(item=>item.id===id);if(!group)return false;
  selectDayShift(group.shift,group.id);state.dayTeamMenu='';state.dayTeamScheduleOpen=false;state.teamRosterOpen=true;state.teamPicker=false;state.teamSearch='';state.error='';return true;
 }
 function openDayTeamSchedule(id){
  const group=dayTeams.value.find(item=>item.id===id);if(!group)return false;
  selectDayShift(group.shift,group.id);const code=group.shift;
  state.dayTeamTargetId=id;state.dayTeamTargetDay=state.day;state.dayTeamTargetShift=code;state.dayTeamNewShift=code;state.dayTeamDropConfirm=false;state.dayTeamPastDropConfirm=false;state.dayTeamMenu='';state.teamRosterOpen=false;state.dayTeamScheduleOpen=true;state.error='';return true;
 }
 function closeDayTeamEditor(){state.teamRosterOpen=false;state.dayTeamScheduleOpen=false;state.dayTeamDropConfirm=false;state.dayTeamPastDropConfirm=false;state.teamPicker=false;state.teamSearch='';state.error='';}
 function planTeamMove(now){
  const day=state.day,old=state.dayTeamTargetShift,next=state.dayTeamNewShift;
  const groups=groupsForDay(day),matches=groups.filter(g=>g.id===state.dayTeamTargetId);
  if(day!==state.dayTeamTargetDay||matches.length!==1||matches[0].shift!==old||
     ![old,next].every(code=>SHIFT_OPTIONS.some(s=>s[0]===code)))return {error:'TEAM_SCHEDULE_INVALID'};
  const group=matches[0],members=new Set(group.members);
  const belongs=r=>r.day===day&&r.shift===old&&members.has(r.login);
  if([...members].some(login=>workerExt(login,day,old)))return {error:"TEAM_EXTENSION"};
  const plan=scheduleChangePlan(day,old,next,state.records.filter(belongs),now);
  if(plan.error)return plan;
  const starts=new Set(makeSlots(day,next).map(s=>s.start));
  const overlaps=(d,code)=>effectiveSlots(d,code).some(s=>starts.has(s.start));
  // Assignments have no group ID. Never move an ambiguous roster entry.
  const conflict=[...groups,...state.teamGroups.filter(g=>g.day!==day)].some(g=>
   g!==group&&g.members?.some(login=>members.has(login))&&
   ((g.day===day&&g.shift===old)||overlaps(g.day,g.shift)))||
   Object.entries(state.shiftTeams).some(([key,people])=>{
    const i=key.lastIndexOf('|');
    return i>0&&key!==shiftKey(day,old)&&Array.isArray(people)&&people.some(login=>members.has(login))&&overlaps(key.slice(0,i),key.slice(i+1));
   })||state.records.some(r=>!belongs(r)&&members.has(r.login)&&starts.has(recordSlot(r)?.start));
  return {...plan,group,members,belongs,error:conflict?'TEAM_ROSTER_CONFLICT':'',
   outsideCount:plan.removedCount+plan.protectedHours.length,
   protectedTimes:[...new Set(plan.protectedHours.map(r=>r.from+'–'+r.to))]};
 }
 const dayTeamSchedulePreview=computed(()=>state.dayTeamTargetShift===state.dayTeamNewShift?null:planTeamMove(clock.now));
 async function changeDayTeamSchedule(){
  const old=state.dayTeamTargetShift,next=state.dayTeamNewShift;
  if(!state.dayTeamScheduleOpen)return false;
  if(old===next){closeDayTeamEditor();return true;}
  const source=shiftKey(state.day,old),destination=shiftKey(state.day,next);
  clock.now=Date.now();
  const preview=planTeamMove(clock.now);
  const {group,members,belongs}=preview;
  if(preview.error){state.error=preview.error;return false;}
  if(preview.protectedHours.length&&!state.dayTeamPastDropConfirm){state.error='TEAM_SCHEDULE_COMPLETED_OUTSIDE';return false;}
  if(preview.removed.length&&!state.dayTeamDropConfirm){state.error='TEAM_SCHEDULE_CONFIRM_DROP';return false;}
  // A local late-arrival marker contains its shift code. Retarget it only when
  // the recorded arrival hour exists in the new schedule.
  const nextSlotStarts=new Set(makeSlots(state.day,next).map(s=>s.from));
  const changedStatus=[];
  for(const status of state.importedStatuses){
   if(status.date!==state.day||status.source!==ABSENCE_SOURCE||!members.has(status.login)||!String(status.status||'').startsWith(LATE_ARRIVAL_PREFIX+old+'|'))continue;
   const hour=status.status.slice((LATE_ARRIVAL_PREFIX+old+'|').length);
   if(!nextSlotStarts.has(hour)){state.error='TEAM_SCHEDULE_STATUS_CONFLICT';return false;}
   changedStatus.push(status);
  }
  snapshot('change-day-team-schedule');materializeGroups(state.day);
  state.teamGroups=state.teamGroups.map(g=>g.day===state.day&&g.id===group.id?{...g,shift:next}:g);
  const updated={...state.shiftTeams};
  for(const code of [old,next]){
   const remaining=state.teamGroups.filter(g=>g.day===state.day&&g.shift===code);
   const key=shiftKey(state.day,code);
   if(remaining.length)updated[key]=[...new Set(remaining.flatMap(g=>g.members))];
   else delete updated[key];
  }
  state.shiftTeams=updated;
  const stamp=new Date().toISOString();
  state.records=[...state.records.filter(r=>!belongs(r)),...preview.retained.map(r=>({...r,updated:stamp}))];
  if(changedStatus.length){
   const match=new Set(changedStatus);
   state.importedStatuses=state.importedStatuses.map(s=>match.has(s)?{...s,status:s.status.replace(LATE_ARRIVAL_PREFIX+old+'|',LATE_ARRIVAL_PREFIX+next+'|')}:s);
  }
  if(!updated[source]&&Object.prototype.hasOwnProperty.call(state.confirmations,source)){
   const confirmations={...state.confirmations};
   if(!confirmations[destination]&&!state.teamGroups.some(g=>g.day===state.day&&g.shift===next&&g.id!==group.id))
    confirmations[destination]=confirmations[source];
   delete confirmations[source];state.confirmations=confirmations;
  }
  selectDayShift(next,group.id);
  closeDayTeamEditor();await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 // This selection is local to the planning view. The read-only staffing view
 // may restore a different shift/hour, so validate again when planning opens.
 let planningEntryPending=false;
 function enterPlanning(now=Date.now()){
  if(!state.active){planningEntryPending=true;return false;}
  planningEntryPending=false;
  const hours=sharedTimeline.value;
  if(!hours.length){state.activeTeamId='';state.from=0;state.to=1;state.selectedLogin='';syncSmartContext();return false;}
  const current=hours.find(h=>h.start<=now&&now<h.end);
  const today=localDate(new Date(now))===state.day;
  const hour=current||(today?(hours.find(h=>h.start>now)||hours[hours.length-1]):hours[0]);
  return chooseSharedHour(hour.start);
 }
 function leavePlanning(){planningEntryPending=false;}
 function selectPlanningTeam(code,id){
  const previous=selectedSlot.value?.start;
  if(!selectDayShift(code,id))return false;
  const time=Date.now(),items=slots.value;
  const idx=items.findIndex(h=>h.start===previous);
  const current=items.findIndex(h=>h.start<=time&&time<h.end);
  state.from=idx>=0?idx:current>=0?current:0;state.to=state.from+1;syncSmartContext();
  return true;
 }
 function chooseSharedHour(timestamp){
  if(!Number.isFinite(Number(timestamp)))return false;
  const stamp=Number(timestamp);
  const hour=sharedTimeline.value.find(h=>h.start===stamp);if(!hour)return false;
  // Follow the most recently started active shift when moving along the shared
  // timeline. Keeping the old shift throughout overlaps made the UI appear
  // stuck on the previous team when the next shift began.
  const active=hour.shifts.map(code=>({code,index:effectiveSlots(state.day,code).findIndex(h=>h.start===stamp),start:makeSlots(state.day,code)[0]?.start})).filter(x=>x.index>=0);
  if(!active.length)return false;
  active.sort((a,b)=>b.start-a.start || (a.code===state.shift?-1:b.code===state.shift?1:0));
  const {code,index}=active[0];
  const groups=groupsForDay(state.day).filter(g=>g.shift===code);
  const id=groups.find(g=>g.id===state.activeTeamId)?.id||groups[0]?.id||'';
  if(code!==state.shift||id!==state.activeTeamId){state.shift=code;state.activeTeamId=id;state.selectedLogin='';state.staffFilter='all';state.visibleWorkers=45;}
  state.from=index;state.to=index+1;syncSmartContext();return true;
 }
 const selectedSlot=computed(()=>slots.value[state.from]||slots.value[0]||null);
 const current=computed(()=>{
  const groups=groupsForDay(state.day).filter(g=>g.shift===state.shift);
  const members=groups.length>1?new Set((groups.find(g=>g.id===state.activeTeamId)||groups[0]).members):null;
  return recordsOnDay(state.day).filter(r=>r.shift===state.shift&&r.slot===state.from&&(!members||members.has(r.login)));
 });
 const teamKey=computed(()=>shiftKey(state.day,state.shift));
 const combinedAtHour=computed(()=>{
  const raw=simultaneousAssignments(state.records,state.day,state.shift,state.from);
  const stamp=selectedSlot.value?.start;
  return {...raw,people:raw.people.filter(r=>!isWorkerAbsentAt(r.login,r.day,r.shift,stamp))};
 });
 // The process board is shared by all teams working at the selected real hour.
 // Only the staff sidebar is filtered to the selected same-schedule team.
 const displayedAssignments=computed(()=>state.combinedView?combinedAtHour.value.people:current.value);
 const sameScheduleGroups=computed(()=>groupsForDay(state.day).filter(g=>g.shift===state.shift));
 function assignmentContext(person){
  if(person.day!==state.day||person.shift!==state.shift)return person.shift;
  if(sameScheduleGroups.value.length<2)return '';
  const group=sameScheduleGroups.value.find(g=>g.members.includes(person.login));
  return group&&group.id!==getActiveGroup()?.id?group.name||group.shift:'';
 }
 const combinedConflicts=computed(()=>state.combinedView?combinedAtHour.value.conflicts:[]);
 const foreignCount=computed(()=>displayedAssignments.value.filter(r=>r.day!==state.day||r.shift!==state.shift).length);
 const combinedScheduled=computed(()=>{
  const time=selectedSlot.value?.start;if(time===undefined)return [];
  const members=new Map();
  for(const [key,logins] of Object.entries(state.shiftTeams)){
   const separator=key.lastIndexOf('|');if(separator<0)continue;
   const day=key.slice(0,separator),shift=key.slice(separator+1);
   if(!effectiveSlots(day,shift).some(h=>h.start===time))continue;
   for(const login of logins){
    if(!workerSlots(login,day,shift).some(h=>h.start===time))continue;
    // Keep absent workers in the team for return-to-work actions. They are
    // displayed but never included in process assignments or working counts.
    if(!members.has(login))members.set(login,{login,day,shift});
   }
  }
  for(const r of displayedAssignments.value)if(!members.has(r.login))members.set(r.login,{login:r.login,day:r.day,shift:r.shift});
  // On overlaps, prefer the edited shift for a person present in two rosters.
  for(const login of state.shiftTeams[teamKey.value]||[]){
   if(members.has(login)&&workerSlots(login).some(h=>h.start===time))
    members.set(login,{login,day:state.day,shift:state.shift});
  }
  return [...members.values()].sort((a,b)=>a.login.localeCompare(b.login));
 });

 function openProcessMenu(person){if(!focusAssignment(person))return false;state.processMenuLogin=state.processMenuLogin===person.login?'':person.login;return true;}
 function openProcessActions(person,type){if(!focusAssignment(person))return false;state.processMenuLogin='';openWorkerActions(person.login);state.actionType=type||'early';if(type==='late'){const saved=lateArrival(person.login,person.day,person.shift);const idx=actionSlots.value.findIndex(slot=>slot.from===saved);state.actionHour=idx>0?idx:Math.min(Math.max(1,state.from+1),actionSlots.value.length-1);}state.actionPanel='form';return true;}
 function removeProcessPerson(person){if(!focusAssignment(person))return false;state.processMenuLogin='';return chooseRemoval(person.login);}
 function focusAssignment(person){
  if(person.day!==state.day||person.shift!==state.shift){
   const timestamp=selectedSlot.value?.start;
   const index=workerSlots(person.login,person.day,person.shift).findIndex(h=>h.start===timestamp);
   if(index<0)return false;
   state.day=person.day;state.shift=person.shift;state.from=index;state.to=index+1;
  }
  const groups=groupsForDay(state.day).filter(g=>g.shift===state.shift);
  const group=groups.find(g=>g.id===state.activeTeamId&&g.members.includes(person.login))||groups.find(g=>g.members.includes(person.login))||groups[0];
  state.activeTeamId=group?.id||'';
  state.selectedLogin=person.login;syncSmartContext();return true;
 }

 const clock=reactive({now:Date.now()});
 let lastFinishedTick=finishedHourCount(state.records,clock.now);
 const clockTimer=typeof root.setInterval==='function'?root.setInterval(()=>{clock.now=Date.now();if(!shared&&state.active&&folderHandle){const count=finishedHourCount(state.records,clock.now);if(count!==lastFinishedTick){lastFinishedTick=count;syncIfAllowed(true);}}},60000):null;
 const isConfirmed=computed(()=>state.records.some(r=>r.day===state.day&&r.shift===state.shift&&autoHourConfirmed(r,clock.now)));
 const finishedHours=computed(()=>state.records.filter(r=>r.day===state.day&&r.shift===state.shift&&autoHourConfirmed(r,clock.now)).length);
 const futureHours=computed(()=>state.records.filter(r=>r.day===state.day&&r.shift===state.shift&&!autoHourConfirmed(r,clock.now)).length);
 const shiftHasEnded=computed(()=>{const items=slots.value;return items.length>0&&clock.now>=items[items.length-1].end;});
 const shiftStatus=computed(()=>futureHours.value===0&&finishedHours.value>0?'confirmed':finishedHours.value>0?'partial':'planned');
 // Automatic time-based classification is descriptive, not evidence of actual work.
 // A past assignment stays editable; changes are immediately reflected in the totals.
 function canEditShift(){return !shared||state.active;}
 const team=computed(()=>{const group=getActiveGroup();return group?[...group.members].sort((a,b)=>a.localeCompare(b)):[];});
 const localAbsence=(login,day=state.day)=>state.importedStatuses.find(r=>r.source===ABSENCE_SOURCE&&r.date===day&&r.login===login&&ABSENCE_TYPES.has(r.status))?.status||'';
 const earlyExit=(login,day=state.day)=>state.importedStatuses.find(r=>r.source===ABSENCE_SOURCE&&r.date===day&&r.login===login&&r.status.startsWith(EARLY_EXIT_PREFIX))?.status.slice(EARLY_EXIT_PREFIX.length).split('~')[0]||'';
 const lateArrival=(login,day=state.day,shift=state.shift)=>{
  const row=state.importedStatuses.find(r=>r.source===ABSENCE_SOURCE&&r.date===day&&r.login===login&&String(r.status||'').startsWith(LATE_ARRIVAL_PREFIX)&&(!String(r.status).slice(LATE_ARRIVAL_PREFIX.length).includes('|')||String(r.status).slice(LATE_ARRIVAL_PREFIX.length).split('|')[0]===shift));
  return row?String(row.status).slice(LATE_ARRIVAL_PREFIX.length).split('|').pop():'';
 };
 const absenceIndex=computed(()=>{const map=new Map();for(const r of state.importedStatuses){if(r.source!==ABSENCE_SOURCE)continue;const key=JSON.stringify([r.date,r.login]);if(!map.has(key))map.set(key,[]);map.get(key).push(r.status);}return map;});
 function isWorkerAbsentAt(login,day,shift,timestamp){
  return statusAtHour(absenceIndex.value.get(JSON.stringify([day,login]))||[],day,shift,timestamp);
 }
 function staffStatus(person){return isWorkerAbsentAt(person.login,person.day,person.shift,selectedSlot.value?.start);}
 function canAssignPerson(person){return !staffStatus(person);}
 function staffWorkingCount(){return staffEntries.value.filter(p=>!staffStatus(p)).length;}
 const teamAssigned=computed(()=>new Set(current.value.map(r=>r.login)));
 const teamFree=computed(()=>team.value.filter(login=>!teamAssigned.value.has(login)&&!localAbsence(login)));
 const teamCandidates=computed(()=>{const q=state.teamSearch.toLowerCase().trim();const names=workerNames.value;return !q?[]:initialWorkers.value.filter(login=>!team.value.includes(login)&&(login.toLowerCase().includes(q)||(names.get(login)||'').includes(q))).slice(0,30);});
 const initialWorkers=computed(()=>{
  const people=new Set([...(source()?.employees||[]),...(source()?.intervals||[]).flatMap(s=>s.people.map(p=>p.login)),...state.records.map(r=>r.login),...state.importedHistory.map(r=>r.login),...state.importedStatuses.map(r=>r.login)]);
  for(const r of roster()||[])if(r.source!=='rezygnacje')people.add(r.id);
  return [...people].filter(Boolean).sort();
 });
 const workerNames=computed(()=>new Map((roster()||[]).map(p=>[p.id,String(p.name||'').toLowerCase()])));
 // The sidebar follows the real shared hour, not only the selected schedule.
 // Each person retains their own day/shift so edits never land on another team's hours.
 const staffEntries=computed(()=>{
  if(!state.combinedView)return team.value.filter(login=>workerSlots(login).some(h=>h.start===selectedSlot.value?.start)).map(login=>({login,day:state.day,shift:state.shift}));
  if(groupsForDay(state.day).filter(g=>g.shift===state.shift).length<2)return combinedScheduled.value;
  const included=new Set(team.value);
  return combinedScheduled.value.filter(p=>p.day!==state.day||p.shift!==state.shift||included.has(p.login));
 });
 const staffAssigned=computed(()=>{
  const sidebarLogins=new Set(staffEntries.value.map(p=>p.login));
  return new Set(displayedAssignments.value.filter(r=>sidebarLogins.has(r.login)).map(r=>r.login));
 });
 const listedStaffEntries=computed(()=>{
  const query=state.search.toLowerCase().trim(),assigned=state.combinedView?staffAssigned.value:teamAssigned.value;
  return staffEntries.value.filter(person=>(!query||person.login.toLowerCase().includes(query)||(workerNames.value.get(person.login)||'').includes(query))&&
   (state.staffFilter==='all'||(state.staffFilter==='absent'?!!staffStatus(person):state.staffFilter==='assigned'?assigned.has(person.login)&&!staffStatus(person):!assigned.has(person.login)&&!staffStatus(person))));
 });
 const listedWorkers=computed(()=>listedStaffEntries.value.map(person=>person.login));
 const visibleStaffEntries=computed(()=>listedStaffEntries.value.slice(0,state.visibleWorkers));
 const visibleWorkerList=computed(()=>visibleStaffEntries.value.map(person=>person.login));
 const staffTotal=computed(()=>staffEntries.value.length);
 const staffAssignedCount=computed(()=>state.combinedView?staffAssigned.value.size:teamAssigned.value.size);
 const staffFreeCount=computed(()=>staffEntries.value.filter(p=>!(state.combinedView?staffAssigned.value:teamAssigned.value).has(p.login)&&!staffStatus(p)).length);
 function focusStaffEntry(person){
  if(!person||!person.login)return false;
  const time=selectedSlot.value?.start;
  const index=workerSlots(person.login,person.day,person.shift).findIndex(h=>h.start===time);
  if(index<0)return false;
  if(person.day!==state.day||person.shift!==state.shift){
   state.day=person.day;state.shift=person.shift;state.from=index;state.to=index+1;
  }
  const groups=groupsForDay(state.day).filter(g=>g.shift===state.shift);
  const group=groups.find(g=>g.id===state.activeTeamId&&g.members.includes(person.login))||groups.find(g=>g.members.includes(person.login))||groups[0];
  state.activeTeamId=group?.id||'';
  state.selectedLogin=person.login;syncSmartContext();return true;
 }
 function dragStaffEntry(event,person){if(!canAssignPerson(person)||!focusStaffEntry(person)){event?.preventDefault?.();return false;}startDrag(event,person.login);return true;}
 function staffProcess(person){return displayedAssignments.value.find(r=>r.login===person.login)?.process||'';}
 function openStaffActions(person){if(!focusStaffEntry(person))return false;return openWorkerActions(person.login);}
 function removeStaffMember(person){if(!focusStaffEntry(person))return false;return removeTeamMember(person.login);}
 // Existing sources are suggestions; historic-only processes do not flood the visible cards.
 const processCatalog=computed(()=>{
  const names=[...state.records.map(r=>r.process),...state.importedHistory.map(r=>r.process),...state.additionalProcesses];
  const distinct=new Map();for(const name of names){const label=norm(name).replace(/\s+/g,' '),key=processKey(label);if(key&&!distinct.has(key))distinct.set(key,label);}
  return [...distinct.values()].sort((a,b)=>a.localeCompare(b,'pl'));
 });
 const competenceProcesses=computed(()=>{
  const names=[...processCatalog.value,...(source()?.history||[]).map(r=>r.process),...(source()?.intervals||[]).flatMap(iv=>(iv.people||[]).map(r=>r.process)),...state.competencies.map(r=>r.process)];
  const distinct=new Map();
  for(const name of names)if(isCompetenceProcess(name)&&!distinct.has(processKey(name)))distinct.set(processKey(name),norm(name));
  return [...distinct.values()].sort((a,b)=>a.localeCompare(b,'pl'));
 });
 // The persisted five legacy values remain readable; the UI and new writes use
 // only independent/untrained. Unknown and training defer to historical work.
 const competenceIndex=computed(()=>new Map(state.competencies.map(r=>[competenceKey(r.login,r.process),r])));
 const competenceHistory=computed(()=>{
  const keys=new Map(),confirmedDays=new Set(),excluded=new Set(state.excludedHistory);
  const dayKey=(day,login)=>JSON.stringify([day,competenceLogin(login)]);
  const absent=new Set(state.importedStatuses.filter(r=>r.source==='Planowanie'&&['WOLNY','URLOP'].includes(r.status)).map(r=>dayKey(r.date,r.login)));
  const add=(login,process,date)=>{if(competenceLogin(login)&&isCompetenceProcess(process)){const key=competenceKey(login,process);if(!keys.has(key)||date>keys.get(key))keys.set(key,date);}};
  for(const r of state.records)if(autoHourConfirmed(r,clock.now)){
   confirmedDays.add(dayKey(r.day,r.login));if(!absent.has(dayKey(r.day,r.login)))add(r.login,r.process,r.day);
  }
  const today=localDate(new Date(clock.now));
  // The same corrections as Historia: excluded entries, future assignments,
  // and imported days superseded by completed local hours do not prove work.
  const history=state.importedHistory.length?state.importedHistory:(source()?.history||[]);
  for(const r of history){
   const key=dayKey(r.date,r.login);
   if(Number(r.hours)>0&&r.date<=today&&!excluded.has(historyExclusionKey(r))&&!confirmedDays.has(key)&&!absent.has(key))add(r.login,r.process,r.date);
  }
  return keys;
 });
 const competenceManual=(login,process)=>{
  const raw=competenceIndex.value.get(competenceKey(login,process))?.level;
  return raw==='independent'||raw==='advanced'?'independent':raw==='untrained'?'untrained':'';
 };
 const competenceLevel=(login,process)=>competenceManual(login,process)||(competenceHistory.value.has(competenceKey(login,process))?'independent':'untrained');
 const competenceOrigin=(login,process)=>competenceManual(login,process)?'manual':competenceHistory.value.has(competenceKey(login,process))?'history':'none';
 // Employee-first suggestions: continuity, then recent real work, then any
 // manually known process. Never treat a future planned hour as competence.
 const competenceRecommendations=computed(()=>{
  const login=state.selectedLogin;if(!login)return [];
  const selected=staffEntries.value.find(p=>p.login===login&&p.day===state.day&&p.shift===state.shift);
  if(!selected||staffStatus(selected))return [];
  const previous=state.records.filter(r=>r.login===login&&r.day===state.day&&r.shift===state.shift&&Number(r.slot)<state.from).sort((a,b)=>Number(b.slot)-Number(a.slot))[0];
  const assigned=state.records.find(r=>r.login===login&&r.day===state.day&&r.shift===state.shift&&Number(r.slot)===state.from);
  return competenceProcesses.value.filter(process=>competenceLevel(login,process)==='independent'&&(!assigned||processKey(assigned.process)!==processKey(process))).map(process=>{
   const lastDate=competenceHistory.value.get(competenceKey(login,process))||'';
   const previousMatch=previous&&processKey(previous.process)===processKey(process);
   return {process,lastDate,reason:previousMatch?'previous':lastDate?'history':'known',previousSlot:previousMatch?Number(previous.slot):null};
  }).sort((a,b)=>Number(b.reason==='previous')-Number(a.reason==='previous')||b.lastDate.localeCompare(a.lastDate)||a.process.localeCompare(b.process,'pl'));
 });
 async function assignCompetenceRecommendation(process){
  const login=state.selectedLogin;
  if(!login||!competenceRecommendations.value.some(p=>processKey(p.process)===processKey(process)))return false;
  return assign(login,process);
 }
 // The "My teams" scope is the actual roster for the current calendar day,
 // not all saved templates or the date currently being edited in Planning.
 const competenceToday=computed(()=>localDate(new Date(clock.now)));
 const competenceTodayTeams=computed(()=>{
  const groups=groupsForDay(competenceToday.value);
  const names=new Map();
  for(const g of groups){const key=norm(g.name).toLocaleLowerCase('pl');if(key)names.set(key,(names.get(key)||0)+1);}
  return groups.map(g=>{
   const name=norm(g.name);
   const shift=SHIFT_OPTIONS.find(x=>x[0]===g.shift);
   const time=shift?shift[1]+'–'+shift[2]:g.shift;
   return {id:'today:'+g.id,name:name?(names.get(name.toLocaleLowerCase('pl'))>1?name+' · '+time:name):time,rawName:name,time,kind:'today',members:[...new Set((g.members||[]).map(competenceLogin).filter(Boolean))]};
  }).filter(g=>g.members.length).sort((a,b)=>a.time.localeCompare(b.time)||a.name.localeCompare(b.name,'pl'));
 });
 const competenceTeams=computed(()=>{
  // Keep the option to inspect saved templates outside today's staffing,
  // but prefer real group membership for names which are active right now.
  const activeNames=new Set(competenceTodayTeams.value.map(g=>g.rawName.toLocaleLowerCase('pl')).filter(Boolean));
  const saved=Object.entries(state.teamTemplates).filter(([name])=>!activeNames.has(norm(name).toLocaleLowerCase('pl'))).sort(([a],[b])=>a.localeCompare(b,'pl')).map(([name,members])=>({id:'saved:'+name,name,kind:'saved',members:[...new Set((members||[]).map(competenceLogin).filter(Boolean))]}));
  return [...competenceTodayTeams.value,...saved];
 });
 const competenceTeamTotal=computed(()=>new Set(competenceTodayTeams.value.flatMap(g=>g.members)).size);
 const competenceScope=computed(()=>state.competenceScope==='all'||state.competenceScope==='mine'||competenceTeams.value.some(g=>g.id===state.competenceScope)?state.competenceScope:'all');
 function selectCompetenceTeam(scope){state.competenceScope=scope;state.competencePage=1;}
 const competenceRoster=computed(()=>{
  const labels=new Map();
  for(const p of (roster()||[]).filter(p=>p.source!=='rezygnacje')){
   const id=competenceLogin(p.id),name=norm(p.name),brand=norm(p.brand);
   if(!id)continue;
   if(!labels.has(id))labels.set(id,{name,brand});else if(labels.get(id).name!==name||labels.get(id).brand!==brand)labels.set(id,{name:'',brand:''});
  }
  return labels;
 });
 const competenceRosterTotal=computed(()=>competenceRoster.value.size);
 const competenceScopePeople=computed(()=>{
  const labels=competenceRoster.value;
  const groups=competenceScope.value==='mine'?competenceTodayTeams.value:competenceTeams.value.filter(g=>g.id===competenceScope.value);
  const ids=competenceScope.value==='all'?new Set(labels.keys()):new Set(groups.flatMap(g=>g.members));
  const query=state.competenceSearch.trim().toLocaleLowerCase('pl');
  return [...ids].map(login=>({login,...(labels.get(login)||{name:'',brand:''})}))
   .filter(p=>!query||[p.login,p.name,p.brand].some(x=>x.toLocaleLowerCase('pl').includes(query))).sort((a,b)=>a.login.localeCompare(b.login,'pl'));
 });
 const competenceVisibleProcesses=computed(()=>{
  const available=new Map(competenceProcesses.value.map(p=>[processKey(p),p]));
  return [...new Set(state.competenceSelectedProcesses)].map(k=>available.get(k)).filter(Boolean);
 });
 const competenceProcessChoices=computed(()=>competenceProcesses.value.filter(p=>processKey(p).includes(processKey(state.competenceProcessSearch))));
 const isCompetenceProcessSelected=process=>state.competenceSelectedProcesses.includes(processKey(process));
 function toggleCompetenceProcess(process){
  const key=processKey(process);
  if(!competenceProcesses.value.some(p=>processKey(p)===key))return;
  state.competenceSelectedProcesses=isCompetenceProcessSelected(process)?state.competenceSelectedProcesses.filter(k=>k!==key):[...state.competenceSelectedProcesses,key];
  state.competencePage=1;
 }
 function selectAllCompetenceProcesses(){
  state.competenceSelectedProcesses=[...new Set([...state.competenceSelectedProcesses,...competenceProcessChoices.value.map(processKey)])];state.competencePage=1;
 }
 function clearCompetenceProcesses(){state.competenceSelectedProcesses=[];state.competencePickerOpen=true;state.competencePage=1;}
 function removeCompetenceProcess(process){state.competenceSelectedProcesses=state.competenceSelectedProcesses.filter(k=>k!==processKey(process));state.competencePage=1;if(!competenceVisibleProcesses.value.length)state.competencePickerOpen=true;}
 const competencePeople=computed(()=>competenceVisibleProcesses.value.length?competenceScopePeople.value:[]);
 const competencePages=computed(()=>Math.max(1,Math.ceil(competencePeople.value.length/25)));
 const competencePage=computed(()=>Math.min(Math.max(1,state.competencePage),competencePages.value));
 const competencePagePeople=computed(()=>competencePeople.value.slice((competencePage.value-1)*25,competencePage.value*25));
 const competenceCoverage=computed(()=>competenceVisibleProcesses.value.map(process=>{
  let qualified=0;
  for(const p of competenceScopePeople.value)if(competenceLevel(p.login,process)==='independent')qualified++;
  return {process,qualified,total:competenceScopePeople.value.length};
 }));
 async function setCompetence(login,process,level){
  if(!state.active||state.competenceSaving||state.mergeBusy||state.backupsBusy||state.mergePreview||!['independent','untrained','unknown'].includes(level))return false;
  const id=competenceLogin(login),label=competenceProcesses.value.find(p=>processKey(p)===processKey(process));
  if(!id||!label||!competenceScopePeople.value.some(p=>p.login===id))return false;
  if(level==='unknown'?!competenceManual(id,label):competenceManual(id,label)===level)return true;
  state.competenceSaving=true;
  const previous=state.competencies;
  try{
   state.competencies=normalizeCompetencies([...previous.filter(r=>competenceKey(r.login,r.process)!==competenceKey(id,label)),{login:id,process:label,level,updated:new Date().toISOString()}],true);
   await save();
   if(state.status==='BROWSER_SAVE_FAILED'){state.competencies=previous;return false;}
   return true;
  }finally{state.competenceSaving=false;}
 }
 async function toggleCompetence(login,process){
  return setCompetence(login,process,competenceLevel(login,process)==='independent'?'untrained':'independent');
 }
 function mergeCompetenceLevel(conflict,side){
  try{
   const level=JSON.parse(conflict[side]).level;
   const labels={pl:['Zna','Nie zna','Z historii'],ru:['Знает','Не знает','По истории'],en:['Knows','Does not know','From history'],uk:['Знає','Не знає','За історією']};
   return (labels[language?.()]||labels.pl)[level==='independent'||level==='advanced'?0:level==='untrained'?1:2];
  }catch(_){return '';}
 }
 function exportCompetences(){
  if(!root.XLSX||!competenceVisibleProcesses.value.length||!competencePeople.value.length)return false;
  const translations={pl:['Nie zna','Zna'],ru:['Не знает','Знает'],en:['Does not know','Knows'],uk:['Не знає','Знає']};
  const labels=translations[language?.()]||translations.pl,cols=competenceVisibleProcesses.value;
  const rows=[['LOGIN_TH','IMIĘ I NAZWISKO','MARKA',...cols],...competencePeople.value.map(p=>[p.login,p.name,p.brand,...cols.map(c=>labels[competenceLevel(p.login,c)==='independent'?1:0])])];
  const wb=root.XLSX.utils.book_new(),ws=root.XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((x,i)=>({wch:i===1?30:Math.max(16,Math.min(30,String(x).length+4))}));root.XLSX.utils.book_append_sheet(wb,ws,'Matryca');root.XLSX.writeFile(wb,'Matryca_kompetencji_'+localDate()+'.xlsx');return true;
 }
 const processes=computed(()=>{
  const names=[...state.records.map(r=>r.process),...state.additionalProcesses];
  const distinct=new Map();for(const name of names){const key=processKey(name);if(key&&!distinct.has(key))distinct.set(key,findProcessMatch(processCatalog.value,name)||norm(name));}
  return [...distinct.values()].sort((a,b)=>a.localeCompare(b,'pl'));
 });
 const existingProcess=computed(()=>findProcessMatch(processCatalog.value,state.newProcess));
 const processFilterExisting=computed(()=>findProcessMatch(processCatalog.value,state.processFilter));
 const processSuggestions=computed(()=>processCatalog.value.filter(name=>!state.processFilter.trim()||name.toLocaleLowerCase('pl-PL').includes(state.processFilter.trim().toLocaleLowerCase('pl-PL'))).slice(0,9));
 function selectProcessSuggestion(name){state.processDropdownOpen=false;return addProcess(name);}
 const allProcessCards=computed(()=>processes.value.map(name=>({name,people:displayedAssignments.value.filter(r=>processKey(r.process)===processKey(name))})));
 // A hidden process is a display preference, not a deletion of assignments.
 // On any day with real work on that process, restore its card automatically.
 // Keeping the hidden list unchanged also preserves the user's preference on empty days.
 const dayOccupiedProcesses=computed(()=>new Set(state.records.filter(r=>r.day===state.day).map(r=>processKey(r.process))));
 const processCards=computed(()=>allProcessCards.value
  .filter(p=>!state.hiddenProcesses.includes(processKey(p.name))||dayOccupiedProcesses.value.has(processKey(p.name))||p.people.length>0)
  .filter(p=>!state.processFilter||p.name.toLowerCase().includes(state.processFilter.toLowerCase()))
  .filter(p=>state.showAllProcesses||p.people.length>0||dayOccupiedProcesses.value.has(processKey(p.name))||state.additionalProcesses.includes(p.name)||state.processFilter.trim()||!displayedAssignments.value.length)
  .slice(0,state.showAllProcesses?999:(!displayedAssignments.value.length?12:999)));
 const currentPeopleCount=computed(()=>teamAssigned.value.size);
 const readonlyTimeline=computed(()=>{
  const codes=new Set();
  for(const key of Object.keys(state.shiftTeams)){
   const separator=key.lastIndexOf('|');
   if(separator>=0&&key.slice(0,separator)===state.day)codes.add(key.slice(separator+1));
  }
  for(const r of state.records)if(r.day===state.day)codes.add(r.shift);
  // Empty local days still have the current reference shift as a fallback.
  const first=[...codes].find(code=>SHIFT_OPTIONS.some(s=>s[0]===code))||state.shift;
  return combinedTimeline(state.day,first,state.shiftTeams,state.records,state.importedStatuses);
 });
 const readonlyDisplayShifts=computed(()=>{
  const codes=new Set(readonlyTimeline.value.flatMap(h=>h.shifts));
  return shifts.filter(s=>codes.has(s.value)).map(s=>({
   ...s,count:new Set([...(state.shiftTeams[shiftKey(state.day,s.value)]||[]),
    ...state.records.filter(r=>r.day===state.day&&r.shift===s.value).map(r=>r.login)]).size
  }));
 });
 const readonlySelectedHour=computed(()=>{
  const wanted=Number(state.readonlyHourStamp);
  // Keep the read-only hour independent of the planning editor. A new date
  // invalidates its old timestamp and falls back to the active shift hour.
  return readonlyTimeline.value.find(h=>h.start===wanted)||
   readonlyTimeline.value.find(h=>h.start===selectedSlot.value?.start)||readonlyTimeline.value[0]||null;
 });
 function chooseReadonlyHour(timestamp){
  const hour=readonlyTimeline.value.find(h=>h.start===Number(timestamp));
  if(!hour)return false;
  state.readonlyHourStamp=hour.start;return true;
 }
 const readonlyActiveShifts=computed(()=>{
  const selected=readonlySelectedHour.value;
  if(!selected)return [];
  return activeTeamShifts.value.filter(s=>selected.shifts.includes(s.value));
 });
 const readonlyRoster=computed(()=>{
  const hour=readonlySelectedHour.value;
  if(!hour)return {origin:'empty',groups:[],count:0,conflicts:[]};
  const planned=rosterAtTimestamp(state.records.filter(r=>!isWorkerAbsentAt(r.login,r.day,r.shift,hour.start)),hour.start,state.day,state.shift);
  if(planned.count)return planned;
  // Obsada uses only the local planning database. Legacy STAN snapshot records
  // remain readable in old backups but can never back-fill today's roster.
  return planned;
 });
 const readonlyDepartments=computed(()=>splitRosterDepartments(readonlyRoster.value,state.otherDepartmentProcesses,state.functionalProcesses));
 const readonlyProcessChoices=computed(()=>{
  const names=[...processCatalog.value,...readonlyRoster.value.groups.map(g=>g.name),...OTHER_DEPARTMENT_DEFAULT];
  const distinct=new Map();
  for(const name of names){const key=processKey(name);if(key&&!distinct.has(key))distinct.set(key,norm(name));}
  return [...distinct.values()].sort((a,b)=>a.localeCompare(b,'pl'));
 });
 function isOtherDepartmentProcess(name){return state.otherDepartmentProcesses.includes(processKey(name));}
 function isFunctionalProcess(name){return state.functionalProcesses.includes(processKey(name));}
 function setProcessDisplayGroup(name,group){
  const key=processKey(name);
  if(!key||!['local','functional','other'].includes(group))return false;
  const other=new Set(state.otherDepartmentProcesses);
  const functional=new Set(state.functionalProcesses);
  other.delete(key);functional.delete(key);
  if(group==='other')other.add(key);
  if(group==='functional')functional.add(key);
  state.otherDepartmentProcesses=[...other];
  state.functionalProcesses=[...functional];
  try{
   localStorage.setItem(OTHER_DEPARTMENT_STORAGE,JSON.stringify(state.otherDepartmentProcesses));
   localStorage.setItem(FUNCTIONAL_PROCESS_STORAGE,JSON.stringify(state.functionalProcesses));
  }catch(_){}
  return true;
 }
 // Keep legacy API available for existing controls.
 function setOtherDepartmentProcess(name,checked){return setProcessDisplayGroup(name,checked?'other':'local');}
 function startDepartmentDrag(event,name){
  const key=processKey(name);if(!key)return;
  state.departmentDragProcess=key;state.departmentDragOver='';
  if(event?.dataTransfer){event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',key);}
 }
 function endDepartmentDrag(){state.departmentDragProcess='';state.departmentDragOver='';}
 function leaveDepartmentDrop(event,section){
  const next=event?.relatedTarget;
  if(next&&event?.currentTarget?.contains(next))return;
  if(state.departmentDragOver===section)state.departmentDragOver='';
 }
 function dropDepartmentCard(event,section){
  const key=state.departmentDragProcess||event?.dataTransfer?.getData('text/plain');
  // Only accept a drag initiated by one of our own process cards.
  if(key&&state.departmentDragProcess===key)setProcessDisplayGroup(key,section);
  endDepartmentDrag();
 }
 function restoreOtherDepartmentDefaults(){
  state.otherDepartmentProcesses=OTHER_DEPARTMENT_DEFAULT.map(processKey);
  state.functionalProcesses=[];
  try{
   localStorage.setItem(OTHER_DEPARTMENT_STORAGE,JSON.stringify(state.otherDepartmentProcesses));
   localStorage.setItem(FUNCTIONAL_PROCESS_STORAGE,JSON.stringify(state.functionalProcesses));
  }catch(_){}
 }
 const syncKind=computed(()=>{if(!state.active)return 'loading';if(state.busy)return 'saving';if(state.status==='EXTERNAL_CHANGES_DETECTED'||state.status==='XLSX_FAILED'||state.status==='FOLDER_PERMISSION_REQUIRED'||state.status==='BROWSER_SAVE_FAILED')return 'error';if(!state.folderName)return 'no-folder';return state.dirty?'pending':'synced';});
 const canClose=computed(()=>!state.busy&&!state.dirty);
 const syncTimeText=computed(()=>state.lastExcelSync?new Date(state.lastExcelSync).toLocaleString(({pl:'pl-PL',ru:'ru-RU',en:'en-GB',uk:'uk-UA'}[language?.()]||'pl-PL'),{dateStyle:'short',timeStyle:'short'}):'');
 const unassigned=computed(()=>listedWorkers.value.filter(login=>!current.value.some(r=>r.login===login)));
 const days=computed(()=>[...new Set(state.records.map(r=>r.day))].sort().reverse());
 const historyRows=computed(()=>{const days=state.historyWindow==='week'?7:state.historyWindow==='month'?31:366;const limit=Date.parse(state.day+'T00:00:00')-(days-1)*86400000;const rows=state.records.filter(r=>new Date(r.day+'T00:00:00').getTime()>=limit);const groups=new Map();for(const r of rows){const key=[r.day,r.login,r.process].join('|');if(!groups.has(key))groups.set(key,{day:r.day,login:r.login,process:r.process,hours:0});groups.get(key).hours++;}return [...groups.values()].sort((a,b)=>b.day.localeCompare(a.day)||a.login.localeCompare(b.login));});
 function selectLogin(login){state.selectedLogin=norm(login);}
 function snapshot(label){undoSnapshot={selectedTemplate:state.selectedTemplate,templateName:state.templateName,teamTemplates:JSON.parse(JSON.stringify(state.teamTemplates)),teamGroups:JSON.parse(JSON.stringify(state.teamGroups)),activeTeamId:state.activeTeamId,records:JSON.parse(JSON.stringify(state.records)),shiftTeams:JSON.parse(JSON.stringify(state.shiftTeams)),additionalProcesses:[...state.additionalProcesses],hiddenProcesses:[...state.hiddenProcesses],importedStatuses:JSON.parse(JSON.stringify(state.importedStatuses)),confirmations:JSON.parse(JSON.stringify(state.confirmations))};state.undoAvailable=true;state.undoLabel=label;}
 function restoreUndo(){if(!canEditShift()||!undoSnapshot)return false;const prior=undoSnapshot;undoSnapshot=null;state.undoAvailable=false;state.records=prior.records;state.teamTemplates=prior.teamTemplates;state.selectedTemplate=prior.selectedTemplate;state.templateName=prior.templateName;state.shiftTeams=prior.shiftTeams;state.teamGroups=prior.teamGroups||[];state.activeTeamId=prior.activeTeamId||'';state.additionalProcesses=prior.additionalProcesses;state.hiddenProcesses=prior.hiddenProcesses;state.importedStatuses=prior.importedStatuses;state.confirmations=prior.confirmations;save();return true;}
 async function save(){
  if(shared&&!state.active)return false;
  const before=new Map(lastSavedRecords.map(r=>[[r.day,r.shift,r.slot,r.login].join('|'),r]));
  const after=new Map(state.records.map(r=>[[r.day,r.shift,r.slot,r.login].join('|'),r]));
  const removed=new Map(state.tombstones.map(t=>[t.key,t]));
  const now=new Date().toISOString();
  for(const k of before.keys())if(!after.has(k))removed.set(k,{key:k,at:now});
  for(const [k,r] of after)if(removed.has(k)&&Date.parse(r.updated||0)>=Date.parse(removed.get(k).at))removed.delete(k);
  state.tombstones=[...removed.values()];
  revision++;state.dirty=true;state.pendingChanges++;state.status='LOCAL_SAVING';
  if(shared){
   try{const bytes=sharedWorkbookBytes();lastSavedRecords=JSON.parse(JSON.stringify(state.records));
    const accepted=await shared.save(bytes);state.lastBrowserSave=new Date().toISOString();
    if(!accepted&&state.dirty)state.status='BROWSER_SAVE_FAILED';else if(state.dirty)state.status='LOCAL_SAVED_NOT_EXPORTED';
    return accepted;
   }catch(err){state.error=err.message||String(err);state.status='BROWSER_SAVE_FAILED';return false;}
  }
  try{await put('records',JSON.parse(JSON.stringify({records:state.records,additionalProcesses:state.additionalProcesses,hiddenProcesses:state.hiddenProcesses,confirmations:state.confirmations,excludedHistory:state.excludedHistory,importedHistory:state.importedHistory,importedStatuses:state.importedStatuses,importedSource:state.importedSource,importedAt:state.importedAt,unrecognized:state.unrecognized,shiftTeams:state.shiftTeams,teamGroups:state.teamGroups,teamTemplates:state.teamTemplates,tombstones:state.tombstones,competencies:state.competencies,stanSnapshot:state.stanSnapshot})));state.lastBrowserSave=new Date().toISOString();await put('lastBrowserSave',state.lastBrowserSave);lastSavedRecords=JSON.parse(JSON.stringify(state.records));state.status='LOCAL_SAVED_NOT_EXPORTED';await syncIfAllowed();}catch(err){state.error=err.message||String(err);state.status='BROWSER_SAVE_FAILED';}}
 const templateNames=computed(()=>Object.keys(state.teamTemplates).sort((a,b)=>a.localeCompare(b,'pl')));
 function selectedWorkerProcess(login){return current.value.find(r=>r.login===login)?.process||'';}
 async function saveTeamTemplate(){const name=norm(state.templateName).replace(/\s+/g,' ');if(!name||name.length>80||!team.value.length)return false;
  const existing=Object.keys(state.teamTemplates).find(k=>k.toLocaleLowerCase('pl-PL')===name.toLocaleLowerCase('pl-PL'));
  if(existing&&typeof root.confirm==='function'&&!root.confirm(({pl:'Zastąpić zapisany zespół?',ru:'Заменить сохранённую команду?',en:'Replace the saved team?',uk:'Замінити збережену команду?'}[language?.()]||'Zastąpić zapisany zespół?')))return false;
  snapshot('save-template');const key=existing||name;state.teamTemplates={...state.teamTemplates,[key]:[...team.value]};state.selectedTemplate=key;state.templateName=key;await save();return true;
 }
 async function loadTeamTemplate(){
  // Selecting a different template replaces the shift roster, it does not append.
  // Assignments for workers outside that roster are never silently discarded.
  const members=state.teamTemplates[state.selectedTemplate];
  if(!Array.isArray(members)||!members.length)return false;
  const next=[...new Set(members.map(norm).filter(Boolean))];
  const keep=new Set(next);
  if(!canEditShift())return false;
  const group=getActiveGroup();
  if(!group)return false;
  const oldRoster=new Set(group.members);if([...oldRoster].some(login=>!keep.has(login)&&workerExt(login)))return extensionGuard();
  // Capture real parallel memberships before editing the roster. After the
  // edit, buildGroupsForDay would otherwise invent a legacy group for the
  // very assignments we are about to delete.
  const otherMembers=new Set(groupsForDay(group.day).filter(g=>g.id!==group.id&&g.shift===group.shift).flatMap(g=>g.members));
  const removedLogins=new Set([...oldRoster].filter(login=>!keep.has(login)&&!otherMembers.has(login)));
  const shouldRemove=r=>r.day===group.day&&r.shift===group.shift&&removedLogins.has(r.login);
  const removed=state.records.filter(shouldRemove);
  if(removed.length&&typeof root.confirm==='function'&&!root.confirm({pl:'Zmiana zespołu usunie przydziały pracowników, których nie ma w nowym szablonie, tylko dla tej zmiany. Kontynuować?',ru:'Смена команды удалит назначения сотрудников, которых нет в новом шаблоне, только для этой смены. Продолжить?',en:'Switching teams will remove this shift’s assignments for workers missing from the new template. Continue?',uk:'Зміна команди видалить призначення працівників поза новим шаблоном лише для цієї зміни. Продовжити?'}[language?.()]||'Replace shift team?')){
   state.selectedTemplate='';state.templateName='';return false;
  }
  snapshot('switch-template');
  updateGroupMembers(group.id,next);
  if(removed.length)state.records=state.records.filter(r=>!shouldRemove(r));
  if(state.selectedLogin&&!keep.has(state.selectedLogin))state.selectedLogin='';
  state.templateName=state.selectedTemplate;state.staffFilter='all';state.visibleWorkers=45;
  await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 // Detect conflicts across midnight, including hours that already have assignments.
 // A move is allowed only before the previous shift starts and only if no
 // source assignments exist. This keeps all completed and planned hours intact.
 function inspectParallelTeam(template,day,shift){
  const members=state.teamTemplates[template];
  if(!Array.isArray(members)||!members.length||!SHIFT_OPTIONS.some(x=>x[0]===shift))return null;
  const targetKey=shiftKey(day,shift),slots=makeSlots(day,shift);
  const times=new Set(slots.map(slot=>slot.start));
  const names=[...new Set(members.map(norm).filter(Boolean))];
  const now=Date.now(),issues=new Map(),overlapShifts=new Map();
  const noteOverlap=(sourceDay,sourceShift)=>{
   const shared=makeSlots(sourceDay,sourceShift).filter(slot=>times.has(slot.start));
   if(!shared.length)return false;
   overlapShifts.set(shiftKey(sourceDay,sourceShift),{day:sourceDay,shift:sourceShift,period:shared[0].from+'–'+shared[shared.length-1].to});
   return true;
  };
  const add=(login,sourceDay,sourceShift,kind)=>{
   const sourceSlots=workerSlots(login,sourceDay,sourceShift);
   const shared=sourceSlots.filter(slot=>times.has(slot.start));
   if(!shared.length)return;
   if(sourceDay!==day||sourceShift!==shift)noteOverlap(sourceDay,sourceShift);
   const hasAssignments=state.records.some(r=>r.day===sourceDay&&r.shift===sourceShift&&r.login===login);
   const canMove=kind==='roster'&&sourceSlots[0]?.start>now&&!hasAssignments&&!workerExt(login,sourceDay,sourceShift);
   const date=shared[0].from+(sourceDay!==day?' · '+sourceDay:'');
   const period=date+'–'+shared[shared.length-1].to;
   if(!issues.has(login))issues.set(login,[]);
   if(!issues.get(login).some(x=>x.day===sourceDay&&x.shift===sourceShift))issues.get(login).push({day:sourceDay,shift:sourceShift,period,kind,canMove,why:hasAssignments?'assigned':sourceSlots[0]?.start<=now?'started':kind==='record'?'assigned':''});
  };
  for(const [key,people] of Object.entries(state.shiftTeams)){
   if(!Array.isArray(people))continue;
   const i=key.lastIndexOf('|');if(i<0)continue;
   const oldDay=key.slice(0,i),oldShift=key.slice(i+1);
   // A schedule overlap needs review even when stored team memberships
   // currently contain no matching logins. Never add the second team silently.
   if(!people.length||!effectiveSlots(oldDay,oldShift).some(slot=>times.has(slot.start)))continue;
   if(key!==targetKey)noteOverlap(oldDay,oldShift);
   const existing=new Set(people.map(norm));
   for(const login of names)if(existing.has(login))add(login,oldDay,oldShift,'roster');
  }
  for(const record of state.records){
   if(record.day===day&&record.shift===shift)continue;
   const matchingHour=recordSlot(record);
   if(matchingHour&&times.has(matchingHour.start)){
    noteOverlap(record.day,record.shift);
    if(names.includes(norm(record.login)))add(norm(record.login),record.day,record.shift,'record');
   }
  }
  return {day,shift,template,overlapShifts:[...overlapShifts.values()],all:names,clear:names.filter(login=>!issues.has(login)),conflicts:names.filter(login=>issues.has(login)).map(login=>({login,sources:issues.get(login),canMove:issues.get(login).every(x=>x.canMove)}))};
 }
 function cancelTeamConflicts(){state.teamConflictPreview=null;state.teamConflictChoices={};state.error='';}
 async function commitParallelTeam(preview,choices){
  const key=shiftKey(preview.day,preview.shift),members=[...preview.clear],updated={...state.shiftTeams};
  for(const conflict of preview.conflicts){
   if(choices[conflict.login]!=='move'||!conflict.canMove)continue;
   members.push(conflict.login);
   for(const source of conflict.sources){
    const oldKey=shiftKey(source.day,source.shift);
    updated[oldKey]=(updated[oldKey]||[]).filter(login=>norm(login)!==conflict.login);
    if(!updated[oldKey].length)delete updated[oldKey];
   }
  }
  if(!members.length){cancelTeamConflicts();state.error='TEAM_CONFLICT_NO_MEMBERS';return false;}
  materializeGroups(preview.day);snapshot('parallel-team');
  for(const conflict of preview.conflicts){
   if(choices[conflict.login]!=='move'||!conflict.canMove)continue;
   for(const source of conflict.sources)state.teamGroups=state.teamGroups.map(g=>
    g.day===source.day&&g.shift===source.shift?{...g,members:g.members.filter(x=>x!==conflict.login)}:g);
  }
  state.shiftTeams=updated;
  const group=makeGroup(preview.day,preview.shift,preview.template,members);
  state.activeTeamId=group.id;
  state.error='';state.combinedView=true;cancelTeamConflicts();await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 // If a team has conflicting members, let the user decide per person before editing anything.
 async function addParallelTeam(){
  const preview=inspectParallelTeam(state.extraTemplate,state.day,state.extraShift);
  if(!preview)return false;
   if(preview.conflicts.length||preview.overlapShifts.length){
    state.teamConflictPreview=preview;
   state.teamConflictChoices=Object.fromEntries(preview.conflicts.map(x=>[x.login,'keep']));
   state.error='';return false;
  }
  return commitParallelTeam(preview,{});
 }
 async function confirmParallelTeamConflicts(){
  const prev=state.teamConflictPreview;if(!prev)return false;
  if(state.day!==prev.day||state.teamSetupTemplate!==prev.template||state.teamSetupShift!==prev.shift){cancelTeamConflicts();state.error='TEAM_CONFLICT_CHANGED';return false;}
  const latest=inspectParallelTeam(prev.template,prev.day,prev.shift);
  const sourceSignature=p=>JSON.stringify({overlaps:p.overlapShifts.map(x=>[x.day,x.shift,x.period]),conflicts:p.conflicts.map(c=>[c.login,c.canMove,c.sources.map(x=>[x.day,x.shift,x.canMove,x.kind])])});
  if(!latest||latest.all.join('|')!==prev.all.join('|')||sourceSignature(latest)!==sourceSignature(prev)){
   cancelTeamConflicts();state.error='TEAM_CONFLICT_CHANGED';return false;
  }
  const result=await commitParallelTeam(latest,state.teamConflictChoices);
  if(result){selectDayShift(latest.shift,state.activeTeamId);state.teamSetupOpen=false;}
  return result;
 }
 async function removeDayTeam(id){
  const group=groupsForDay(state.day).find(g=>g.id===id);if(!group)return false;
  const otherPeople=new Set(groupsForDay(state.day).filter(g=>g.id!==id&&g.shift===group.shift).flatMap(g=>g.members));
  const uniquePeople=group.members.filter(login=>!otherPeople.has(login));
  if(uniquePeople.some(login=>workerExt(login,state.day,group.shift)))return extensionGuard();
  const affected=state.records.filter(r=>r.day===state.day&&r.shift===group.shift&&uniquePeople.includes(r.login));
  if(affected.some(r=>recordSlot(r)?.start<=Date.now())){state.error='TEAM_HAS_COMPLETED_HOURS';return false;}
  const msg={pl:'Usunąć ten zespół i jego przyszłe przydziały? Inne zespoły z tym samym grafikiem pozostaną.',ru:'Удалить эту команду и её будущие назначения? Другие команды с тем же графиком останутся.',en:'Remove this team and its future assignments? Other teams on the same schedule will stay.',uk:'Видалити цю команду й майбутні призначення? Інші команди з цим графіком залишаться.'};
  if(typeof root.confirm==='function'&&!root.confirm(msg[language?.()]||msg.pl))return false;
  materializeGroups(state.day);snapshot('remove-day-team');
  state.teamGroups=state.teamGroups.filter(g=>g.id!==id);
  state.records=state.records.filter(r=>!affected.includes(r));
  const key=shiftKey(state.day,group.shift);
  const remaining=state.teamGroups.filter(g=>g.day===state.day&&g.shift===group.shift).flatMap(g=>g.members);
  state.shiftTeams={...state.shiftTeams,[key]:[...new Set(remaining)]};
  if(!remaining.length)delete state.shiftTeams[key];
  if(state.activeTeamId===id){const fallback=groupsForDay(state.day)[0];selectDayShift(fallback?.shift||'06-18',fallback?.id||'');}
  state.error='';await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 async function setupDayTeam(){
  const code=state.teamSetupShift;
  if(!SHIFT_OPTIONS.some(s=>s[0]===code))return false;
  if(state.teamSetupMode==='saved'){
   if(!state.teamTemplates[state.teamSetupTemplate]?.length)return false;
   state.extraTemplate=state.teamSetupTemplate;state.extraShift=code;
   const ok=await addParallelTeam();if(ok){selectDayShift(code,state.activeTeamId);state.teamSetupOpen=false;}return ok;
  }
  // Start an independent, initially empty team and fill it in the roster editor.
  materializeGroups(state.day);snapshot('new-day-team');
  const name=norm(state.teamSetupName).slice(0,80)||'Zespół '+(groupsForDay(state.day).filter(g=>g.shift===code).length+1);
  const group=makeGroup(state.day,code,name,[]);
  selectDayShift(code,group.id);state.templateName=name;
  state.selectedTemplate='';state.teamPicker=true;state.teamRosterOpen=true;state.teamSetupOpen=false;state.error='';
  await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 async function deleteTeamTemplate(){const name=state.selectedTemplate;if(!state.teamTemplates[name])return false;
  if(typeof root.confirm==='function'&&!root.confirm(({pl:'Usunąć zapisany zespół? Przydziały zmian pozostaną.',ru:'Удалить сохранённую команду? Назначения смен останутся.',en:'Delete this saved team? Shift assignments will remain.',uk:'Видалити збережену команду? Призначення змін залишаться.'}[language?.()]||'Usunąć zapisany zespół?')))return false;
  snapshot('delete-template');const next={...state.teamTemplates};delete next[name];state.teamTemplates=next;state.selectedTemplate='';state.templateName='';chooseTemplateForManagement();await save();return true;
 }
 async function renameTeamTemplate(){const old=state.selectedTemplate,name=norm(state.templateName).replace(/\s+/g,' ');if(!old||!state.teamTemplates[old]||!name||name.length>80)return false;if(old===name)return true;
  if(Object.keys(state.teamTemplates).some(k=>k!==old&&k.toLocaleLowerCase('pl-PL')===name.toLocaleLowerCase('pl-PL')))return false;
  snapshot('rename-template');const updated={...state.teamTemplates,[name]:state.teamTemplates[old]};delete updated[old];state.teamTemplates=updated;state.selectedTemplate=name;await save();return true;
 }
 async function addTeamMember(login){
  if(!canEditShift())return false;login=norm(login);
  if(!login||!initialWorkers.value.includes(login))return false;
  const group=getActiveGroup();if(!group)return false;
  if(group.members.includes(login))return true;
  const requested=new Set(makeSlots(state.day,state.shift).map(slot=>slot.start));
  const rosterConflict=[...state.teamGroups,...groupsForDay(state.day)].some(g=>g.id!==group.id&&g.members?.includes(login)&&workerSlots(login,g.day,g.shift).some(slot=>requested.has(slot.start)));
  const recordConflict=state.records.some(r=>r.login===login&&(r.day!==state.day||r.shift!==state.shift)&&requested.has(recordSlot(r)?.start));
  if(rosterConflict||recordConflict){state.error='TEAM_ROSTER_CONFLICT';return false;}
  snapshot('add');updateGroupMembers(group.id,[...group.members,login]);
  state.teamSearch='';state.teamPicker=false;state.error='';await save();return true;
 }
 async function removeTeamMember(login){if(!canEditShift())return false;login=norm(login);if(!team.value.includes(login))return false;if(workerExt(login))return extensionGuard();const existing=state.records.filter(r=>r.day===state.day&&r.shift===state.shift&&r.login===login);state.error='';if(existing.length&&typeof root.confirm==='function'&&!root.confirm(({ru:'Удалить сотрудника из смены и все его назначения на эту смену?',en:'Remove the worker from this shift and all assignments on this shift?',uk:'Прибрати працівника зі зміни та всі його призначення?',pl:'Usunąć pracownika ze zmiany i wszystkie jego przydziały?'}[language?.()]||'Usunąć pracownika ze zmiany i wszystkie jego przydziały?')))return false;snapshot('remove-team');const group=getActiveGroup();
 const inOther=groupsForDay(state.day).some(g=>g.id!==group?.id&&g.shift===state.shift&&g.members.includes(login));
 if(group)updateGroupMembers(group.id,group.members.filter(x=>x!==login));
 if(!inOther)state.records=state.records.filter(r=>!(r.day===state.day&&r.shift===state.shift&&r.login===login));state.selectedLogin=state.selectedLogin===login?'':state.selectedLogin;await save();return true;}
 async function assign(login,process){if(!canEditShift())return false;login=norm(login);process=norm(process);if(!login||!process||state.from<0||state.from>=slots.value.length)return false;
  if(groupsForDay(state.day).filter(g=>g.shift===state.shift).length>1&&!team.value.includes(login)){state.error='TEAM_ROSTER_CONFLICT';return false;}
  const allSlots=workerSlots(login);
  if(!allSlots[state.from])return false;
  if(isWorkerAbsentAt(login,state.day,state.shift,allSlots[state.from].start)){state.error='ABSENCE_CLEAR_FIRST';return false;}
  // An assignment must stop before an upcoming departure (or other absence).
  const stop=allSlots.findIndex((slot,i)=>i>=state.from&&isWorkerAbsentAt(login,state.day,state.shift,slot.start));
  const end=stop<0?allSlots.length:stop;
  const proposed=allSlots.slice(state.from,end);
  const occupied=new Set(proposed.map(x=>x.start));
  const collision=state.records.find(r=>r.login===login&&(r.day!==state.day||r.shift!==state.shift)&&occupied.has(recordSlot(r)?.start));
  const baseLength=makeSlots(state.day,state.shift).length;
  const extensionTimes=new Set(proposed.filter(h=>h.index>=baseLength).map(h=>h.start));
  const rosterCollision=extensionTimes.size&&Object.entries(state.shiftTeams).some(([key,people])=>{const [d,c]=key.split('|');return key!==teamKey.value&&people.includes(login)&&workerSlots(login,d,c).some(h=>extensionTimes.has(h.start));});
  if(collision||rosterCollision){state.error='TEAM_HOUR_CONFLICT';return false;}
  state.error='';const next=applyAssignment(state.records,{day:state.day,shift:state.shift,from:state.from,to:end,login,process,extraHours:workerExt(login)});if(next===state.records&&state.shiftTeams[teamKey.value]?.includes(login)){state.selectedLogin='';return true;}snapshot('assign');state.records=next;if(!state.shiftTeams[teamKey.value]?.includes(login))state.shiftTeams={...state.shiftTeams,[teamKey.value]:[...(state.shiftTeams[teamKey.value]||[]),login]};state.selectedLogin='';await save();return true;}
 async function removeRange(login,scope='hour'){if(!canEditShift())return false;login=norm(login);const from=scope==='shift'?0:state.from,to=scope==='shift'||scope==='remaining'?workerSlots(login).length:scope==='range'?state.to:state.from+1;const next=dropAssignments(state.records,{day:state.day,shift:state.shift,login,from,to});if(next.length===state.records.length)return false;snapshot('remove');state.records=next;await save();return true;}
 async function remove(login){return removeRange(login,'hour');}
 function chooseRemoval(login){state.removingLogin=norm(login);return !!state.removingLogin;}
 async function confirmRemoval(scope){if(!state.removingLogin)return false;const login=state.removingLogin;state.removingLogin='';return removeRange(login,scope);}
 function openWorkerActions(login){
  const member=norm(login);if(!member)return false;
  state.actionLogin=member;state.actionPanel='menu';state.actionSelected=[member];state.actionType='WOLNY';
  state.actionFrom=state.day;state.actionTo=state.day;state.actionHour=state.from;
  state.error='';return true;
 }
 function toggleActionWorker(login){
  const set=new Set(state.actionSelected);
  if(set.has(login))set.delete(login);else set.add(login);
  state.actionSelected=[...set];
 }
 function closeWorkerActions(){state.actionLogin='';state.actionPanel='menu';state.actionSelected=[];}
 async function applyDayStatus(){
  if(!canEditShift())return false;
  const logins=[...new Set(state.actionSelected.map(norm).filter(Boolean))],type=state.actionType;
  if(!logins.length||!ABSENCE_TYPES.has(type))return false;
  try{
   const dates=absenceDates(state.actionFrom,state.actionTo);
   // Elapsed local assignments can be corrected. Imported SharePoint history stays
   // untouched; the existing conflict confirmation asks before local hours are removed.
   const localConflicts=state.records.filter(r=>logins.includes(r.login)&&dates.includes(r.day));
   const importedConflicts=state.importedHistory.filter(r=>logins.includes(r.login)&&dates.includes(r.date)&&Number(r.hours)>0);
   if((localConflicts.length||importedConflicts.length)&&typeof root.confirm==='function'){
    const msg={ru:'За выбранные даты есть рабочие записи. Локальные назначения, включая прошедшие часы, будут сняты. Импортированную историю нужно сверить отдельно. Продолжить?',pl:'W wybranych dniach istnieją wpisy pracy. Lokalne przydziały (także zakończone) zostaną usunięte, historia importowana pozostanie do weryfikacji. Kontynuować?',en:'These dates contain work records. Local assignments, including elapsed hours, will be removed; imported history remains for separate review. Continue?',uk:'За вибрані дати є записи роботи. Локальні призначення, включно із завершеними годинами, буде знято, імпортовану історію потрібно перевірити окремо. Продовжити?'}[language?.()]||'Confirm absence?';
    if(!root.confirm(msg))return false;
   }
   snapshot('absence');
   state.records=state.records.filter(r=>!(logins.includes(r.login)&&dates.includes(r.day)));
   state.importedStatuses=updateLocalAbsences(state.importedStatuses.filter(r=>!(r.source.startsWith(EXT_SOURCE)&&logins.includes(r.login)&&dates.includes(r.date))),logins,dates,type);
   closeWorkerActions();await save();return state.status!=='BROWSER_SAVE_FAILED';
  }catch(err){state.error=err.message||String(err);return false;}
 }
 async function markEarlyExit(){
  const login=norm(state.actionLogin),current=Number(state.actionHour);
  const allSlots=actionSlots.value,from=current+1,slot=allSlots[from];
  // The selected hour is worked. Absence begins at the next interval.
  if(!login||!Number.isInteger(current)||!slot){state.error='EARLY_EXIT_LAST_HOUR';return false;}
  const previous=earlyExit(login);
  if(previous===slot.from){state.error='';closeWorkerActions();return true;}
  const retrospective=slot.start<clock.now;
  const importedConflict=state.importedHistory.some(r=>r.date===state.day&&r.login===login&&Number(r.hours)>0);
  if(typeof root.confirm==='function'&&!root.confirm(({
   ru:(retrospective?'Корректировка прошедших часов. ':'')+'С '+slot.from+' оформить ранний уход? Назначения после этого времени будут сняты. Ранее удалённые назначения автоматически не восстанавливаются.',
   pl:(retrospective?'Korekta zakończonych godzin. ':'')+'Oznaczyć wcześniejsze wyjście od '+slot.from+'? Późniejsze przydziały zostaną usunięte; wcześniej usunięte nie wrócą automatycznie.',
   en:(retrospective?'Correcting elapsed hours. ':'')+'Mark departure from '+slot.from+'? Later assignments are removed; previously removed entries will not be restored automatically.',
   uk:(retrospective?'Виправлення минулих годин. ':'')+'Позначити ранній вихід від '+slot.from+'? Пізніші призначення буде знято; попередньо видалені не відновляться автоматично.'
  }[language?.()]||'Confirm early departure?')+(importedConflict?({pl:' Historia SharePoint nie zostanie zmieniona: sprawdź różnice w Historii.',ru:' История SharePoint не изменится: проверь расхождения в Истории.',en:' SharePoint history stays unchanged: review differences in History.',uk:' Історія SharePoint не зміниться: перевірте розбіжності в Історії.'}[language?.()]||''):'')))return false;
  snapshot('early-exit');
  state.records=cutAfterHour(state.records,{day:state.day,shift:state.shift,login,from});
  state.importedStatuses=updateIntervalStatus(state.importedStatuses,login,state.day,EARLY_EXIT_PREFIX,EARLY_EXIT_PREFIX+slot.from);
  state.error='';closeWorkerActions();await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 async function markLateArrival(){
  const login=norm(state.actionLogin),index=Number(state.actionHour),allSlots=actionSlots.value;
  const slot=allSlots[index];
  if(!login||!Number.isInteger(index)||index<=0||!slot){state.error='LATE_ARRIVAL_INVALID_HOUR';return false;}
  if(localAbsence(login)){state.error='LATE_ARRIVAL_DAY_OFF';return false;}
  const old=lateArrival(login);
  if(old===slot.from){state.error='';closeWorkerActions();return true;}
  const removed=state.records.filter(r=>r.day===state.day&&r.shift===state.shift&&r.login===login&&r.slot<index);
  if(typeof root.confirm==='function'){
   const msg={pl:`Zapisac spóźnienie od ${slot.from}? ${removed.length} wcześniejszych przydziałów zostanie usuniętych. Późniejsze zostaną zachowane.`,ru:`Установить опоздание до ${slot.from}? Предыдущие назначения (${removed.length}) будут сняты, более поздние сохранятся.`,en:`Mark late arrival at ${slot.from}? ${removed.length} earlier assignments will be removed. Later ones stay.`,uk:`Позначити запізнення до ${slot.from}? Попередні призначення (${removed.length}) буде знято, пізніші збережено.`}[language?.()]||'Confirm late arrival?';
   if(!root.confirm(msg))return false;
  }
  snapshot('late-arrival');
  state.records=state.records.filter(r=>!(r.day===state.day&&r.shift===state.shift&&r.login===login&&r.slot<index));
  state.importedStatuses=updateShiftLateStatus(state.importedStatuses,login,state.day,state.shift,slot.from);
  state.error='';closeWorkerActions();await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 async function clearLateArrival(){
  const login=norm(state.actionLogin);if(!login||!lateArrival(login))return false;
  snapshot('clear-late-arrival');
  state.importedStatuses=updateShiftLateStatus(state.importedStatuses,login,state.day,state.shift,'');
  state.error='';closeWorkerActions();await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 async function clearWorkerStatus(){
  const login=norm(state.actionLogin);if(!login)return false;
  const before=state.importedStatuses.length;
  const filtered=state.importedStatuses.filter(r=>!(r.source===ABSENCE_SOURCE&&r.login===login&&r.date===state.day));
  if(before===filtered.length){closeWorkerActions();return false;}
  snapshot('clear-status');state.importedStatuses=filtered;state.selectedLogin=login;closeWorkerActions();await save();return true;
 }
 async function resumeWorker(){
  const login=norm(state.actionLogin);if(!login)return false;
  const selected=actionSlots.value[state.actionHour];if(!selected)return false;
  const date=state.day;
  const status=state.importedStatuses.find(r=>r.source===ABSENCE_SOURCE&&r.login===login&&r.date===date&&(ABSENCE_TYPES.has(r.status)||String(r.status||'').startsWith(EARLY_EXIT_PREFIX)));
  if(!status)return false;
  if(status.status.startsWith(EARLY_EXIT_PREFIX)){
   const bounds=departureBounds(status.status,date,state.shift);
   if(!bounds||selected.start<bounds.from){state.error='RESUME_BEFORE_DEPARTURE';return false;}
   if(selected.start<clock.now&&typeof root.confirm==='function'){
    const msg={pl:'Korekta historii: wznowić pracę od '+selected.from+'? Wcześniej usuniętych przydziałów nie przywrócimy automatycznie.',ru:'Коррекция истории: вернуть к работе с '+selected.from+'? Ранее удалённые назначения автоматически не восстановятся.',en:'History correction: resume from '+selected.from+'? Previously deleted assignments are not restored automatically.',uk:'Виправлення історії: повернути до роботи з '+selected.from+'? Раніше видалені призначення не відновляться автоматично.'};
    if(!root.confirm(msg[language?.()]||msg.pl))return false;
   }
   if(selected.start>=bounds.to){state.error='ALREADY_WORKING';return false;}
   snapshot('resume-worker');
   // Keep the elapsed absence interval for History / Intelligence.
   const updated=selected.start===bounds.from?'':EARLY_EXIT_PREFIX+earlyExit(login,date)+'~'+selected.from;
   state.importedStatuses=updateIntervalStatus(state.importedStatuses,login,date,EARLY_EXIT_PREFIX,updated);
  }else{
   snapshot('resume-worker');
   state.importedStatuses=state.importedStatuses.filter(r=>!(r.source===ABSENCE_SOURCE&&r.login===login&&r.date===date));
  }
  state.error='';state.selectedLogin=login;closeWorkerActions();await save();return true;
 }
 async function removeFromSelectedHour(){
  const login=norm(state.actionLogin),slot=actionSlots.value[state.actionHour];if(!login||!slot)return false;
  const next=cutAfterHour(state.records,{day:state.day,shift:state.shift,login,from:Number(state.actionHour)});
  if(next.length===state.records.length)return false;
  snapshot('remove-from-hour');state.records=next;closeWorkerActions();await save();return true;
 }
 function startDrag(event,login){event.dataTransfer.setData('text/plain',login);event.dataTransfer.effectAllowed='move';state.selectedLogin=login;}
 async function drop(event,process){event.preventDefault();const login=event.dataTransfer.getData('text/plain')||state.selectedLogin;await assign(login,process);}
 async function addProcess(name){
  const typed=norm(name).replace(/\s+/g,' ');if(!typed||typed.length>90)return false;
  const match=findProcessMatch(processCatalog.value,typed);
  if(!match&&!canEditShift())return false;
  const label=match||processKey(typed);
  if(!findProcessMatch(processes.value,label)){
   snapshot('process');state.additionalProcesses.push(label);await save();
  }
  if(state.hiddenProcesses.includes(processKey(label))){snapshot('show-process');state.hiddenProcesses=state.hiddenProcesses.filter(x=>x!==processKey(label));await save();}
  state.newProcess='';state.processFilter='';state.processDropdownOpen=false;state.showAllProcesses=true;
  state.processHighlight=processKey(label);
  if(typeof window!=='undefined'&&typeof document!=='undefined'){
   window.requestAnimationFrame(()=>{
    const grid=document.querySelector('.obs-plan-processgrid');
    const card=grid&&[...grid.querySelectorAll('[data-obs-process]')].find(el=>el.getAttribute('data-obs-process')===processKey(label));
    card?.scrollIntoView({behavior:'smooth',block:'nearest'});
   });
   window.setTimeout(()=>{if(state.processHighlight===processKey(label))state.processHighlight='';},1800);
  }
  return true;
 }
 async function hideProcess(name){if(!canEditShift())return false;
  const key=processKey(name);
  if(!key||state.hiddenProcesses.includes(key))return false;
  // Never hide a card used by anyone on the selected day, including other
  // simultaneous shifts. Hiding must never conceal existing planned work.
  if(state.records.some(r=>r.day===state.day&&processKey(r.process)===key)){
   state.error=({ru:'Сначала убери назначения сотрудников с этого процесса на выбранной смене.',pl:'Najpierw usuń przydziały z tego procesu w bieżącej zmianie.',en:'Remove assignments for this process from the shift first.',uk:'Спершу приберіть призначення з цього процесу на зміні.'}[language?.()]||'Najpierw usuń przydziały z tego procesu w bieżącej zmianie.');
   return false;
  }
  snapshot('hide-process');
  state.additionalProcesses=state.additionalProcesses.filter(p=>processKey(p)!==key);
  state.hiddenProcesses=[...state.hiddenProcesses,key];
  state.error='';state.processFilter='';
  await save();return true;
 }
 async function seedFromSource(){if(shared)return false;if(!canEditShift())return false;const slot=slots.value[state.from];const matched=(source()?.intervals||[]).find(s=>s.start===minutes(slot?.from));if(!matched)return false;const people=matched.people||[];if(!people.length)return false;let overwrite=state.records.some(r=>r.day===state.day&&r.shift===state.shift&&r.slot===state.from);if(overwrite&&!root.confirm('Existing local assignments for this hour will be replaced. Continue?'))return false;snapshot('seed');state.records=state.records.filter(r=>!(r.day===state.day&&r.shift===state.shift&&r.slot===state.from));for(const p of people)state.records.push({day:state.day,shift:state.shift,slot:state.from,login:p.login,process:p.process,updated:new Date().toISOString()});await save();return true;}
 const importPreview=computed(()=>({entries:source()?.history?.length||0,statuses:source()?.statuses?.length||0,unexpected:source()?.unexpected?.length||0,sheets:(source()?.sheetNames||[]).filter(n=>/^(Styczeń|Luty|Marzec|Kwiecień|Maj|Czerwiec|Lipiec|Sierpień|Wrzesień|Październik|Listopad|Grudzień|Inne\s+\d{2})$/i.test(n))}));
 async function importFromModel(model,fileName,{silent=false}={}){
  const sheets=(model?.sheetNames||[]).filter(n=>/^(Styczeń|Luty|Marzec|Kwiecień|Maj|Czerwiec|Lipiec|Sierpień|Wrzesień|Październik|Listopad|Grudzień|Inne\s+\d{2})$/i.test(n));
  if(!sheets.length){state.error='BRAK_ARKUSZY_HISTORII';return false;}
  const history=(model.history||[]).map(r=>({date:r.date,login:String(r.login),process:r.process,hours:Number(r.hours),source:r.source,sourceType:r.sourceType||'main',raw:r.raw||''}));
  const statuses=(model.statuses||[]).map(r=>({date:r.date,login:String(r.login),status:r.status,source:r.source}));
  const count=history.length+statuses.length;const unknown=(model.unexpected||[]).length;
  if(!count){state.error='BRAK_DANYCH_HISTORYCZNYCH';return false;}
  const loc=language?.()||'pl';const summary={
   pl:`Importować historię z ${fileName||'XLSX'}?\n${history.length} wpisów pracy, ${statuses.length} statusów, ${unknown} nierozpoznanych.\nIstniejące wpisy z tych samych dni będą zaktualizowane. Puste komórki nie usuwają wcześniejszej historii. Lokalne plany pozostaną bez zmian.`,
   ru:`Импортировать историю из ${fileName||'XLSX'}?\n${history.length} записей работы, ${statuses.length} статусов, ${unknown} нераспознанных.\nЗаписи тех же сотрудников за те же даты будут обновлены. Пустые ячейки не удаляют старую историю. Локальные планы останутся без изменений.`,
   en:`Import history from ${fileName||'XLSX'}?\n${history.length} work entries, ${statuses.length} day statuses, ${unknown} unrecognized.\nEntries for the same employee/date will be updated. Blank cells do not delete old history. Local plans stay intact.`,
   uk:`Імпортувати історію з ${fileName||'XLSX'}?\n${history.length} записів роботи, ${statuses.length} статусів, ${unknown} нерозпізнаних.\nЗаписи за ті самі дні буде оновлено. Порожні клітинки не видаляють стару історію. Локальні плани не зміняться.`};
  const message=summary[loc]||summary.pl;
  if(!silent&&typeof root.confirm==='function'&&!root.confirm(message))return false;
  state.importedHistory=replaceImported(state.importedHistory,history,sheets,r=>[r.source,r.date,r.login,r.process,r.hours,r.raw].join('|'));
  state.importedStatuses=replaceImported(state.importedStatuses,statuses,sheets,r=>[r.source,r.date,r.login,r.status].join('|'));
  state.importedSource=fileName||'';state.importedAt=new Date().toISOString();state.unrecognized=unknown;
  state.error=unknown?`${unknown} wpisów nierozpoznanych w źródle; nie przeniesiono ich automatycznie.`:'';
  await save();return state.status!=='BROWSER_SAVE_FAILED';
 }
 // STAN contains hourly snapshots, not a historical clock-in record.
 // On an untouched shift, make the latest populated STAN interval continue until
 // the next populated interval or shift end. Re-sync must not overwrite manual plans.
 function planFromStanIntervals(model,day,shift){
  const slots=makeSlots(day,shift),bySlot=new Map();
  const timeRx=/^(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})$/;
  for(const iv of model?.intervals||[]){
   const m=timeRx.exec(norm(iv.label));if(!m||Number(m[1])>23||Number(m[2])>59)continue;
   const at=`${pad(m[1])}:${pad(m[2])}`;
   const index=slots.findIndex(slot=>slot.from===at);
   if(index<0)continue;
   const people=(iv.people||[]).filter(p=>norm(p.login)&&norm(p.process));
   if(!people.length)continue; // Blank future columns mean unknown, not an empty shift.
   bySlot.set(index,people);
  }
  if(!bySlot.size)return {records:[],team:[]};
  const first=Math.min(...bySlot.keys());
  const team=new Set(),records=[];let current=[];
  const updated=new Date().toISOString();
  for(let slot=first;slot<slots.length;slot++){
   if(bySlot.has(slot))current=bySlot.get(slot);
   const seen=new Set();
   for(const person of current){const login=norm(person.login),process=norm(person.process);
    if(seen.has(login))continue;seen.add(login);team.add(login);
    records.push({day,shift,slot,login,process,updated});
   }
  }
  return {records,team:[...team]};
 }

 // Compare each hour covered by a populated STAN snapshot, including workers
 // absent from the refreshed snapshot. A blank STAN interval is unknown: it
 // must not be interpreted as an empty workforce or delete assignments.
 function compareStanPlan(model,day,shift,records,now=Date.now()){
  const incoming=planFromStanIntervals(model,day,shift).records;
  const hours=makeSlots(day,shift);
  if(!incoming.length)return [];
  const incomingMap=new Map(incoming.map(r=>[[r.slot,r.login].join('|'),r]));
  const local=new Map(records.filter(r=>r.day===day&&r.shift===shift&&r.slot<hours.length).map(r=>[[r.slot,r.login].join('|'),r]));
  // planFromStanIntervals starts at the earliest populated snapshot and
  // carries the last known distribution through later blank intervals.
  const first=Math.min(...incoming.map(r=>r.slot));
  const keys=new Set([...incomingMap.keys(),...local.keys()].filter(key=>Number(key.split('|')[0])>=first));
  const differences=[];
  for(const key of keys){
   const fresh=incomingMap.get(key),old=local.get(key);
   if(!old&&!fresh)continue;
   if(old&&fresh&&processKey(old.process)===processKey(fresh.process))continue;
   const slot=(fresh||old).slot,login=(fresh||old).login;
   differences.push({day,shift,slot,login,local:old?.process||'',incoming:fresh?.process||'',
    past:hours[slot]?.end<=now,removal:!!old&&!fresh});
  }
  differences.sort((a,b)=>a.login.localeCompare(b.login)||a.slot-b.slot);
  const grouped=[];
  for(const r of differences){
   const prev=grouped[grouped.length-1];
   if(prev&&prev.login===r.login&&prev.endSlot===r.slot&&prev.local===r.local&&prev.incoming===r.incoming&&prev.past===r.past){
    prev.endSlot++;prev.label=(hours[prev.slot]?.from||'')+'–'+(hours[prev.endSlot-1]?.to||'');
   }else grouped.push({...r,id:[day,shift,r.slot,r.login].join('|'),endSlot:r.slot+1,
    label:hours[r.slot]?.label||'',choice:r.past?'mine':'stan'});
  }
  return grouped;
 }
 const stanSelectedCount=computed(()=>state.stanChanges.filter(c=>c.choice==='stan').length);
 function selectStanReview(which){if(which!=='future'&&which!=='none')return;for(const c of state.stanChanges)c.choice=which==='future'&&!c.past?'stan':'mine';}
 async function applyStanReview(){
  try{
  const changes=state.stanChanges;
  if(!changes.length)return false;
  if(changes.some(c=>c.day!==state.stanReviewDay||c.shift!==state.stanReviewShift))return false;
  const selected=changes.filter(c=>c.choice==='stan');
  if(!selected.length){state.stanChanges=[];state.stanNotice='STAN_NO_CHANGES_SELECTED';return false;}
  // The plan may have been edited after the preview. Do not overwrite such edits.
  for(const c of selected)for(let slot=c.slot;slot<c.endSlot;slot++){
   const current=state.records.find(r=>r.day===c.day&&r.shift===c.shift&&r.slot===slot&&r.login===c.login);
   if((current?.process||'')!==c.local){state.error='STAN_PREVIEW_OUTDATED';return false;}
  }
  // If an XLSX folder is connected, retain the complete pre-change workbook.
  if(folderHandle){
   const storage=await get('storageRoot')||folderHandle;
   if(await storage.queryPermission({mode:'readwrite'})==='granted'){
    const backupDir=await storage.getDirectoryHandle('Backup',{create:true});
    const name='Obsada_before_STAN_'+new Date().toISOString().replace(/[-:.]/g,'')+'_'+Math.random().toString(36).slice(2,7)+'.xlsx';
    const workbook=buildWorkbook(root.XLSX,state.records,state.importedHistory,state.importedStatuses,state.shiftTeams,state.stanSnapshot,state.hiddenProcesses,state.confirmations,state.excludedHistory,state.teamTemplates,state.tombstones,state.teamGroups,state.competencies);
    const content=root.XLSX.write(workbook,{type:'array',bookType:'xlsx'});
    const file=await backupDir.getFileHandle(name,{create:true});
    const writer=await file.createWritable();try{await writer.write(content);await writer.close();}catch(err){await writer.abort().catch(()=>{});throw err;}
   }else {state.error='FOLDER_PERMISSION_REQUIRED';return false;}
  }
  snapshot('stan-review');
  const keys=new Set(selected.flatMap(c=>Array.from({length:c.endSlot-c.slot},(_,n)=>[c.day,c.shift,c.slot+n,c.login].join('|'))));
  state.records=state.records.filter(r=>!keys.has([r.day,r.shift,r.slot,r.login].join('|')));
  const updated=new Date().toISOString();
  state.records.push(...selected.filter(c=>c.incoming).flatMap(c=>Array.from({length:c.endSlot-c.slot},(_,n)=>({day:c.day,shift:c.shift,slot:c.slot+n,login:c.login,process:c.incoming,updated}))));
  const key=shiftKey(state.stanReviewDay,state.stanReviewShift);
  state.shiftTeams={...state.shiftTeams,[key]:[...new Set([...(state.shiftTeams[key]||[]),...selected.map(c=>c.login)])]};
  await save();
  if(state.status==='BROWSER_SAVE_FAILED')return false;
  state.stanNotice='STAN_APPLIED_'+selected.length;
  state.stanChanges=[];
  return true;
  }catch(err){state.error=err.message||String(err);return false;}
 }
 function dismissStanReview(){state.stanChanges=[];state.stanNotice='STAN_REVIEW_DISMISSED';}
 async function syncFromSharePoint(model,fileName,day,shift){if(shared)return false;
  if(!model?.intervals||!Array.isArray(model.intervals))throw Error('INVALID_STAN');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!SHIFT_OPTIONS.some(s=>s[0]===shift))throw Error('STAN_DATE_SHIFT_REQUIRED');
  const stanData={updatedAt:new Date().toISOString(),day,shift,intervals:model.intervals.map(iv=>({label:norm(iv.label),people:(iv.people||[]).map(p=>({login:norm(p.login),process:norm(p.process)})).filter(p=>p.login&&p.process)}))};
  const previous={stan:state.stanSnapshot,records:state.records,teams:state.shiftTeams};
  // An untouched shift is seeded. Otherwise prepare an explicit, hourly
  // review instead of ignoring the refreshed STAN or overwriting local edits.
  const populated=state.records.some(r=>r.day===day&&r.shift===shift)||workerExt('',day,shift)>0;
  const seed=populated?{records:[],team:[]}:planFromStanIntervals(model,day,shift);
  const changes=populated?compareStanPlan(model,day,shift,state.records):[];
  state.stanChanges=changes;
  state.stanReviewDay=day;state.stanReviewShift=shift;
  state.stanNotice=changes.length?'STAN_REVIEW_REQUIRED':seed.records.length?'STAN_INITIAL_PLAN':'STAN_NO_DIFFERENCES';
  state.stanSnapshot=stanData;
  if(seed.records.length){
   snapshot('stan-initial-plan');
   state.records=[...state.records,...seed.records];
   state.shiftTeams={...state.shiftTeams,[shiftKey(day,shift)]:seed.team};
  }
  try{
   const imported=await importFromModel(model,fileName,{silent:true});
   if(!imported){state.error='';await save();}
   if(state.status==='BROWSER_SAVE_FAILED')throw Error('BROWSER_SAVE_FAILED');
   // Show the shift that was actually imported, not a previously selected shift.
   if(seed.records.length){state.day=day;state.shift=shift;state.from=0;state.staffFilter='all';}
   return true;
  }catch(err){state.stanSnapshot=previous.stan;state.records=previous.records;state.shiftTeams=previous.teams;throw err;}
 }
 async function importFromCurrent(){if(shared)return false;try{return await importFromModel(source(),sourceName?.()||'SharePoint / STAN');}catch(err){state.error=err.message||String(err);return false;}}
 async function importHistoryFile(event){const file=event.target?.files?.[0];if(event.target)event.target.value='';if(!file)return false;try{if(!/\.xlsx?$/i.test(file.name))throw Error('EXPECTED_XLSX');const wb=root.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});const model=root.ObsadaParser.extract(wb,root.XLSX);return await importFromModel(model,file.name);}catch(err){state.error=err.message||String(err);return false;}}
 // Historia editor: imported rows stay in the source workbook and are excluded locally.
 // Plans are removed from the corresponding shift and immediately cease counting.
 function isExcluded(row){return state.excludedHistory.includes(historyExclusionKey(row));}
 async function toggleHistoryExclusion(row,exclude=true){
  if(!row||row.origin!=='import')return false;
  const key=historyExclusionKey(row);
  const keys=new Set(state.excludedHistory);
  if(exclude)keys.add(key);else keys.delete(key);
  const before=state.excludedHistory;
  state.excludedHistory=[...keys];await save();
  if(state.status==='BROWSER_SAVE_FAILED'){state.excludedHistory=before;return false;}
  return true;
 }
 async function removeHistoryPlan(row){
  if(!row||row.origin!=='plan'||!row.shift)return false;
  const shift=shiftKey(row.date,row.shift);
  const before=state.records;
  const next=before.filter(r=>!(r.day===row.date&&r.shift===row.shift&&r.login===row.login&&processKey(r.process)===processKey(row.process)));
  if(next.length===before.length)return false;
  const warning={pl:'Usunąć przypisania tego pracownika na tym procesie w wybranej zmianie?',ru:'Удалить все часы этого сотрудника на этом процессе за выбранную смену?',en:'Delete this employee’s hours on this process for this shift?',uk:'Видалити всі години цього працівника на процесі за вибрану зміну?'};
  if(root.confirm&&!root.confirm(warning[language?.()]||warning.pl))return false;
  state.records=next;await save();
  if(state.status==='BROWSER_SAVE_FAILED'){state.records=before;return false;}
  return true;
 }
 async function manageHistoryRows(rows){
  const entries=Array.isArray(rows)?rows.filter(Boolean):[];
  if(!entries.length)return false;
  const plan=entries.filter(r=>r.origin==='plan'&&r.shift);
  const imported=entries.filter(r=>r.origin==='import');
  const localStatus=entries.filter(r=>r.kind==='status'&&r.source===ABSENCE_SOURCE);
  if(!plan.length&&!imported.length&&!localStatus.length)return false;
  const message={pl:'Zastosować zmiany do wybranych wpisów historii? Przydziały zostaną usunięte z planu, a dane SharePoint tylko wykluczone lokalnie.',ru:'Применить изменения к выбранным записям? Назначения будут удалены из плана, а записи SharePoint только исключены локально.',en:'Apply changes? Planned assignments will be deleted, SharePoint history only excluded locally.',uk:'Застосувати зміни? Призначення буде видалено, історію SharePoint лише виключено локально.'};
  if(typeof root.confirm==='function'&&!root.confirm(message[language?.()]||message.pl))return false;
  const remove=new Set(plan.map(r=>[r.date,r.shift,r.login,processKey(r.process)].join('|')));
  const records=state.records.filter(r=>!remove.has([r.day,r.shift,r.login,processKey(r.process)].join('|')));
  const excluded=new Set(state.excludedHistory);
  for(const r of imported){const key=historyExclusionKey(r);if(r.excluded)excluded.delete(key);else excluded.add(key);}
  const statusKeys=new Set(localStatus.map(r=>[r.date,r.login,r.status].join('|')));
  const newStatuses=state.importedStatuses.filter(r=>r.source!==ABSENCE_SOURCE||!statusKeys.has([r.date,r.login,r.status].join('|')));
  if(records.length===state.records.length&&[...excluded].sort().join('|')===[...state.excludedHistory].sort().join('|')&&newStatuses.length===state.importedStatuses.length)return false;
  const beforeRecords=state.records,beforeExcluded=state.excludedHistory,beforeStatuses=state.importedStatuses;
  snapshot('history-edit');state.records=records;state.excludedHistory=[...excluded];state.importedStatuses=newStatuses;await save();
  if(state.status==='BROWSER_SAVE_FAILED'){state.records=beforeRecords;state.excludedHistory=beforeExcluded;state.importedStatuses=beforeStatuses;return false;}
  return true;
 }
 async function ensureFolders(rootHandle){for(const name of ['OpenReports','SharePoint','Obsada','Import','Backup'])await rootHandle.getDirectoryHandle(name,{create:true});}
 async function getSharePointFolder(){if(shared)return false;const saved=await get('storageRoot');if(!saved)return null;if(await saved.queryPermission({mode:'read'})!=='granted')return null;return saved.getDirectoryHandle('SharePoint');}
 async function chooseFolder(){if(shared)return false;
  if(writing||state.busy)return false;
  if(typeof root.showDirectoryPicker!=='function'){state.error='FOLDER_ACCESS_UNSUPPORTED';return false;}
  try{
   const selected=await root.showDirectoryPicker({id:'mrrobot-storage-root',mode:'readwrite'});
   if(await selected.requestPermission({mode:'readwrite'})!=='granted')throw Error('FOLDER_PERMISSION_REQUIRED');
   // Edge does not grant website access to the system Downloads folder.
   // The user creates Downloads/MrRobot once, then selects that subfolder.
   // Never require, or create directories under, the protected Downloads root.
   const name=selected.name.trim().toLocaleLowerCase();
   if(name!=='mrrobot')throw Error('MRROBOT_FOLDER_REQUIRED');
   const storageRoot=selected;
   await ensureFolders(storageRoot);
   // An existing base in the chosen folder is never silently moved.
   let active=storageRoot;
   try{await storageRoot.getFileHandle(FILE);}catch(e){if(e.name!=='NotFoundError')throw e;active=await storageRoot.getDirectoryHandle('Obsada',{create:true});}
   if(writing||state.busy)return false;
   folderHandle=active;state.folderName=storageRoot.name+(active===storageRoot?'':'/Obsada');
   await put('folder',active);await put('storageRoot',storageRoot);
   await syncIfAllowed(true);
   if(state.status==='FOLDER_PERMISSION_REQUIRED'||state.status==='XLSX_FAILED')throw Error(state.status);
   state.error='';
   return true;
  }catch(err){if(err?.name!=='AbortError')state.error=err.message||String(err);return false;}
 }
 async function syncIfAllowed(force=false){
  if(shared)return shared.flush?.();
  if(writing){queued=true;return;}
  if(!folderHandle){state.status='LOCAL_SAVED_NOT_EXPORTED';return;}
  // Take the lock before the first await: two permission checks must never
  // start two competing writes to the same workbook.
  writing=true;state.busy=true;
  const targetFolder=folderHandle;
  try{
   let permission;
   try{permission=await targetFolder.queryPermission({mode:'readwrite'});}
   catch(err){state.error=String(err);state.status='FOLDER_PERMISSION_REQUIRED';return;}
   if(permission!=='granted'){state.status='FOLDER_PERMISSION_REQUIRED';return;}
   if(folderHandle!==targetFolder){queued=true;return;}
   const startedRevision=revision;
   const workbook=buildWorkbook(root.XLSX,state.records,state.importedHistory,state.importedStatuses,state.shiftTeams,state.stanSnapshot,state.hiddenProcesses,state.confirmations,state.excludedHistory,state.teamTemplates,state.tombstones,state.teamGroups,state.competencies);
   const buffer=root.XLSX.write(workbook,{type:'array',bookType:'xlsx'});
   // The hash describes exactly these bytes. Never recompute it from mutable
   // Vue state after an asynchronous disk write (edits may have occurred).
   const localHash=databaseFingerprint(readDatabase(root.XLSX,root.XLSX.read(buffer,{type:'array',cellDates:false})));
   let existing=null;
   try{existing=await targetFolder.getFileHandle(FILE);}catch(e){if(e.name!=='NotFoundError')throw e;}
   if(folderHandle!==targetFolder){queued=true;return;}
   if(existing){
    const file=await existing.getFile();
    const disk=readDatabase(root.XLSX,root.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false}));
    if(folderHandle!==targetFolder){queued=true;return;}
    const currentRecords=disk.records;
    const diskHash=databaseFingerprint(disk);
    const diskLegacyHash=legacyFingerprint(disk.records);
    // Compare the actual on-disk workbook with the captured local snapshot.
    // Equal data can safely update the fingerprint without rewriting the file.
    if(diskHash===localHash){
     lastExportHash=diskHash;await put('lastExportHash',diskHash);
     state.lastExcelSync=new Date().toISOString();await put('lastExcelSync',state.lastExcelSync);
     state.dirty=revision!==startedRevision;
     state.pendingChanges=state.dirty?Math.max(1,revision-startedRevision):0;
     state.status=state.dirty?'LOCAL_SAVED_NOT_EXPORTED':'XLSX_SYNCED';state.error='';
     return;
    }
  if(revision===startedRevision && lastExportHash===null && (currentRecords.length||disk.history.length||disk.statuses.length||disk.competencies.length) && !state.records.length && !state.importedHistory.length && !state.importedStatuses.length && !state.competencies.length && !Object.keys(state.shiftTeams).length){state.records=currentRecords;state.importedHistory=disk.history;state.importedStatuses=disk.statuses;state.shiftTeams=disk.shiftTeams;state.teamGroups=disk.teamGroups||[];state.stanSnapshot=disk.stan;state.hiddenProcesses=disk.hiddenProcesses;state.confirmations=disk.confirmations;state.excludedHistory=disk.excludedHistory;state.teamTemplates=disk.teamTemplates;state.tombstones=disk.tombstones;state.competencies=disk.competencies;await put('records',{records:JSON.parse(JSON.stringify(state.records)),additionalProcesses:[...state.additionalProcesses],importedHistory:disk.history,importedStatuses:disk.statuses,shiftTeams:disk.shiftTeams,teamGroups:disk.teamGroups||[],stanSnapshot:disk.stan,hiddenProcesses:disk.hiddenProcesses,confirmations:disk.confirmations,excludedHistory:disk.excludedHistory,teamTemplates:disk.teamTemplates,tombstones:disk.tombstones,competencies:disk.competencies});lastExportHash=diskHash;await put('lastExportHash',diskHash);state.dirty=false;state.status='XLSX_IMPORTED_FROM_FOLDER';return;}
    // Never ignore a real or ambiguous change made outside this browser.
    if(diskHash!==lastExportHash && (diskLegacyHash!==lastExportHash||disk.competencies.length)){state.status='EXTERNAL_CHANGES_DETECTED';state.error='';return;}
   }
   if(folderHandle!==targetFolder){queued=true;return;}
   const fileHandle=existing||await targetFolder.getFileHandle(FILE,{create:true});
   const writable=await fileHandle.createWritable();
   try{
    if(folderHandle!==targetFolder){await writable.abort();queued=true;return;}
    await writable.write(buffer);await writable.close();
   }catch(e){await writable.abort().catch(()=>{});throw e;}
   // Commit the fingerprint of the successful write, even if a newer edit is
   // already waiting. The queued sync can now recognize our own prior write.
   lastExportHash=localHash;await put('lastExportHash',localHash);
   state.lastExcelSync=new Date().toISOString();await put('lastExcelSync',state.lastExcelSync);
   state.dirty=revision!==startedRevision;
   state.pendingChanges=state.dirty?Math.max(1,revision-startedRevision):0;
   state.status=state.dirty?'LOCAL_SAVED_NOT_EXPORTED':'XLSX_SYNCED';state.error='';
  }catch(err){state.status='XLSX_FAILED';state.error=err.message||String(err);}
  finally{writing=false;state.busy=false;if(queued){queued=false;syncIfAllowed();}}
 }
 async function resolveConflictWithBackup(){if(shared)return false;
  if(state.status!=='EXTERNAL_CHANGES_DETECTED'||!folderHandle||state.busy||writing)return false;
  const locale=language?.()||'pl';
  const warning={
   pl:'Plik Excel na dysku jest inny niż dane w Robocie. Przed zastąpieniem Robot utworzy kopię starego pliku w tym samym folderze. Zachowasz obie wersje. Kontynuować?',
   ru:'Excel на диске отличается от данных в Роботе. Перед заменой Робот сохранит резервную копию старого файла в той же папке. Обе версии останутся доступны. Продолжить?',
   en:'The disk Excel differs from the Robot data. Before replacing it, Robot will back up the previous Excel in the same folder. Both versions will remain available. Continue?',
   uk:'Excel на диску відрізняється від даних Робота. Перед заміною Робот збереже резервну копію старого файлу в тій самій папці. Обидві версії залишаться. Продовжити?'
  };
  if(!root.confirm?.(warning[locale]||warning.pl))return false;
  state.busy=true;writing=true;
  const targetFolder=folderHandle;
  try{
   if(await targetFolder.queryPermission({mode:'readwrite'})!=='granted')throw Error('FOLDER_PERMISSION_REQUIRED');
   const original=await targetFolder.getFileHandle(FILE);
   const file=await original.getFile();
   const raw=await file.arrayBuffer();
   const parsed=readDatabase(root.XLSX,root.XLSX.read(raw,{type:'array',cellDates:false}));
   const timestamp=new Date().toISOString().replace(/[-:]/g,'').replace('T','_').slice(0,15);
   const backupRoot=await get('storageRoot')||targetFolder;
   const backupDirectory=await backupRoot.getDirectoryHandle('Backup',{create:true});
   let backup;
   for(let i=0;i<20;i++){
    const name='MrRobot_Obsada_Baza_backup_'+timestamp+(i?'_'+i:'')+'.xlsx';
    try{await backupDirectory.getFileHandle(name);continue;}catch(err){if(err.name!=='NotFoundError')throw err;}
    backup=await backupDirectory.getFileHandle(name,{create:true});break;
   }
   if(!backup)throw Error('BACKUP_FILENAME_UNAVAILABLE');
   const writable=await backup.createWritable();
   try{await writable.write(raw);await writable.close();}catch(err){await writable.abort().catch(()=>{});throw err;}
   // Accept exactly the backed-up disk version as the last known version.
   // The normal save path still re-reads the original and refuses unexpected changes.
   if(folderHandle!==targetFolder)throw Error('FOLDER_CHANGED_DURING_REPAIR');
   lastExportHash=databaseFingerprint(parsed);
   state.status='LOCAL_SAVED_NOT_EXPORTED';
   state.error='';
  }catch(err){state.status='XLSX_FAILED';state.error=err.message||String(err);return false;}
  finally{writing=false;state.busy=false;queued=false;}
  await syncIfAllowed(true);
  return state.status==='XLSX_SYNCED';
 }
 function sharedWorkbookBytes(){
  const local=currentDatabase();
  return root.XLSX.write(buildWorkbook(root.XLSX,local.records,local.history,local.statuses,local.shiftTeams,local.stan,local.hiddenProcesses,local.confirmations,local.excludedHistory,local.teamTemplates,local.tombstones,local.teamGroups,local.competencies),{type:'array',bookType:'xlsx'});
 }
 function adoptSharedDatabase(model){
  if(!shared)throw Error('NOT_SHARED_PLANNER');
  // The parsed/validated workbook is already complete. Never merge against
  // stale browser data or write it to the original local database.
  const clone=JSON.parse(JSON.stringify(model));
  state.records=clone.records;state.importedHistory=clone.history;state.importedStatuses=clone.statuses;
  state.shiftTeams=clone.shiftTeams;state.teamGroups=clone.teamGroups||[];state.teamTemplates=clone.teamTemplates;
  state.stanSnapshot=clone.stan;state.hiddenProcesses=clone.hiddenProcesses;state.confirmations=clone.confirmations;
  state.excludedHistory=clone.excludedHistory;state.tombstones=clone.tombstones;state.competencies=clone.competencies;
  state.additionalProcesses=[];state.selectedLogin='';state.actionLogin='';state.actionSelected=[];state.activeTeamId='';
  undoSnapshot=null;state.undoAvailable=false;state.undoLabel='';state.smartReview='';state.smartPinned=[];state.smartProtected=[];
  state.dirty=false;state.pendingChanges=0;state.error='';state.status='CLOUD_SYNCED';state.active=true;
  lastSavedRecords=JSON.parse(JSON.stringify(clone.records));
 }
 function markSharedSaved(){if(shared){state.dirty=false;state.pendingChanges=0;state.status='CLOUD_SYNCED';state.error='';}}
 function disposeShared(){if(shared&&clockTimer!==null&&typeof root.clearInterval==='function')root.clearInterval(clockTimer);if(shared)state.active=false;}
 function download(){const workbook=buildWorkbook(root.XLSX,state.records,state.importedHistory,state.importedStatuses,state.shiftTeams,state.stanSnapshot,state.hiddenProcesses,state.confirmations,state.excludedHistory,state.teamTemplates,state.tombstones,state.teamGroups,state.competencies);root.XLSX.writeFile(workbook,FILE);}
 function mergeKindLabel(kind){
  const labels={assignment:['Przydział','Назначение','Assignment','Призначення'],history:['Historia','История','History','Історія'],statuses:['Status','Статус','Status','Статус'],shiftTeams:['Zmiana','Смена','Shift','Зміна'],teamTemplates:['Zespół','Команда','Team','Команда'],teamGroups:['Skład zespołu','Состав команды','Team roster','Склад команди'],teamMembership:['Pracownik w dwóch zespołach','Сотрудник в двух командах','Employee in two teams','Працівник у двох командах'],stan:['STAN','STAN','STAN','STAN'],competencies:['Kompetencja','Компетенция','Competency','Компетенція']};
  const index=({pl:0,ru:1,en:2,uk:3})[language?.()]??0;
  return (labels[kind]||[kind])[index]||kind;
 }
 function currentDatabase(){return {records:state.records,history:state.importedHistory,statuses:state.importedStatuses,shiftTeams:state.shiftTeams,teamGroups:state.teamGroups,teamTemplates:state.teamTemplates,stan:state.stanSnapshot,hiddenProcesses:state.hiddenProcesses,confirmations:state.confirmations,excludedHistory:state.excludedHistory,tombstones:state.tombstones,competencies:state.competencies};}
 let receivedFile=null;
 async function checkMergeFolderAccess(){
  if(!folderHandle){state.mergeFolderAccess='missing';return false;}
  try{
   const access=await folderHandle.queryPermission({mode:'readwrite'});
   state.mergeFolderAccess=access==='granted'?'granted':'permission';
   return access==='granted';
  }catch(err){state.mergeFolderAccess='permission';return false;}
 }
 async function reconnectMergeFolder(){
  state.error='';
  try{
   if(!folderHandle){
    const ok=await chooseFolder();
    if(!ok){await checkMergeFolderAccess();return false;}
   }else if(await folderHandle.requestPermission({mode:'readwrite'})!=='granted'){
    state.mergeFolderAccess='permission';state.error='FOLDER_PERMISSION_REQUIRED';return false;
   }
   await checkMergeFolderAccess();
   // A reconnect may load a newer base; never silently apply a stale preview.
   if(receivedFile&&receivedFile.baseline!==JSON.stringify(currentDatabase())){
    state.error='LOCAL_CHANGED_REPREVIEW_FILE';return false;
   }
   return state.mergeFolderAccess==='granted';
  }catch(err){state.error=err.message||String(err);await checkMergeFolderAccess();return false;}
 }
 async function previewColleagueFile(event){if(shared)return false;
  const file=event?.target?.files?.[0];if(event?.target)event.target.value='';if(!file)return;
  state.mergeMessage='';state.error='';state.mergePreview=null;receivedFile=null;state.mergeFolderAccess='unknown';
  try{
   if(!/\.xlsx$/i.test(file.name)||file.size>30*1024*1024)throw Error('EXPECTED_OBSADA_XLSX_UNDER_30MB');
   const bytes=await file.arrayBuffer();const workbook=root.XLSX.read(bytes,{type:'array',cellDates:false});
   const remote=readDatabase(root.XLSX,workbook);
   const preview=root.MRObsadaMerge.plan(currentDatabase(),remote);
   state.mergePreview={conflicts:preview.conflicts,counts:preview.counts};
   state.mergeChoices=Object.fromEntries(preview.conflicts.map(c=>[c.id,'mine']));
   state.mergeFileName=file.name;receivedFile={file,bytes,preview,baseline:JSON.stringify(currentDatabase())};
   await checkMergeFolderAccess();
  }catch(err){state.error=err.message||String(err);}
 }
 function cancelColleagueMerge(){receivedFile=null;state.mergePreview=null;state.mergeChoices={};state.mergeFileName='';}
 async function writeSafely(handle,bytes){const w=await handle.createWritable();try{await w.write(bytes);await w.close();}catch(e){await w.abort().catch(()=>{});throw e;}}
 async function applyColleagueMerge(){if(shared)return false;
  if(!receivedFile||state.mergeBusy)return false;
  if(!await checkMergeFolderAccess()){state.error=folderHandle?'FOLDER_PERMISSION_REQUIRED':'FOLDER_NOT_CONNECTED';return false;}
  state.mergeBusy=true;state.error='';
  try{
   if(receivedFile.baseline!==JSON.stringify(currentDatabase()))throw Error('LOCAL_CHANGED_REPREVIEW_FILE');
   if(await folderHandle.requestPermission({mode:'readwrite'})!=='granted')throw Error('FOLDER_PERMISSION_REQUIRED');
   // Backup contains the complete current browser state, including pending unsynced edits.
   const local=currentDatabase();
   const result=receivedFile.preview.apply({...state.mergeChoices});
   const backup=root.XLSX.write(buildWorkbook(root.XLSX,local.records,local.history,local.statuses,local.shiftTeams,local.stan,local.hiddenProcesses,local.confirmations,local.excludedHistory,local.teamTemplates,local.tombstones,local.teamGroups,local.competencies),{type:'array',bookType:'xlsx'});
   const baseRoot=await get('storageRoot')||folderHandle;
   if(await baseRoot.queryPermission({mode:'readwrite'})!=='granted')throw Error('STORAGE_PERMISSION_REQUIRED');
   const backupDir=await baseRoot.getDirectoryHandle('Backup',{create:true});
   const importDir=await baseRoot.getDirectoryHandle('Import',{create:true});
   const stamp=new Date().toISOString().replace(/[-:.]/g,'').slice(0,15);
   const safeName=state.mergeFileName.replace(/[^a-z0-9_.-]/gi,'_').slice(0,70);
   const id=stamp+'_'+Math.random().toString(36).slice(2,7);
   await writeSafely(await backupDir.getFileHandle('Obsada_before_merge_'+id+'.xlsx',{create:true}),backup);
   await writeSafely(await importDir.getFileHandle('received_'+id+'_'+safeName,{create:true}),receivedFile.bytes);
   state.records=result.records;state.importedHistory=result.history;state.importedStatuses=result.statuses;
   state.shiftTeams=result.shiftTeams;state.teamGroups=result.teamGroups||[];state.teamTemplates=result.teamTemplates;state.stanSnapshot=result.stan;
   state.hiddenProcesses=result.hiddenProcesses;state.confirmations=result.confirmations;state.excludedHistory=result.excludedHistory;state.tombstones=result.tombstones;state.competencies=result.competencies||[];
   await save();
   if(state.status==='BROWSER_SAVE_FAILED'||state.status==='XLSX_FAILED'||state.status==='EXTERNAL_CHANGES_DETECTED')throw Error(state.status);
   state.mergeMessage=({pl:'Bazy połączone. Kopia w Backup, plik kolegi w Import.',ru:'Базы объединены. Копия в Backup, файл коллеги в Import.',en:'Databases merged. Backup and received file preserved.',uk:'Бази об’єднано. Резервну копію та файл колеги збережено.'}[language?.()]||'Databases merged.');
   cancelColleagueMerge();return true;
  }catch(err){state.error=err.message||String(err);await checkMergeFolderAccess();return false;}
  finally{state.mergeBusy=false;}
 }

 // The Data Center reads Backup/ directly from the user-granted MrRobot folder.
 // Backups are never stored in the separate IndexedDB file manager.
 let previewBackupToken=null;
 const backupReason=name=>name.startsWith('Obsada_before_merge_')?'merge':
  name.startsWith('MrRobot_Obsada_Baza_backup_')?'conflict':
  name.startsWith('Obsada_before_restore_')?'restore':
  name.startsWith('Obsada_before_STAN_')?'stan':'other';
 async function backupsRoot(mode='read'){
  if(shared)throw Error('CLOUD_LOCAL_FOLDER_DISABLED');
  const dir=await get('storageRoot')||folderHandle;
  if(!dir){state.backupsAccess='missing';throw Error('BACKUP_FOLDER_NOT_CONNECTED');}
  if(typeof dir.queryPermission!=='function'){state.backupsAccess='unsupported';throw Error('BACKUP_FOLDER_UNSUPPORTED');}
  let permission=await dir.queryPermission({mode});
  if(permission!=='granted'&&typeof dir.requestPermission==='function')permission=await dir.requestPermission({mode});
  if(permission!=='granted'){state.backupsAccess='permission';throw Error('BACKUP_FOLDER_PERMISSION');}
  state.backupsAccess='granted';
  return dir;
 }
 async function backupsRefresh(){
  if(state.backupsBusy)return false;
  state.backupsBusy=true;state.backupsError='';
  try{
   const parent=await backupsRoot('read');const directory=await parent.getDirectoryHandle('Backup',{create:false});
   const rows=[];
   for await (const [name,handle] of directory.entries()){
    if(handle.kind!=='file'||!/^[-\w.() ]+\.xlsx$/i.test(name))continue;
    try{const file=await handle.getFile();rows.push({name,size:file.size,modified:file.lastModified,reason:backupReason(name)});}catch(_){/* A file may disappear during refresh. */}
   }
   state.backups=rows.sort((a,b)=>b.modified-a.modified||a.name.localeCompare(b.name));
   return true;
  }catch(err){
   if(err.name==='NotFoundError'){state.backups=[];return true;}
   state.backupsError=err.message||String(err);return false;
  }finally{state.backupsBusy=false;}
 }
 async function backupsFile(name,mode='read'){
  if(!state.backups.some(row=>row.name===name))throw Error('BACKUP_NOT_LISTED');
  const parent=await backupsRoot(mode);
  const dir=await parent.getDirectoryHandle('Backup',{create:false});
  return {dir,handle:await dir.getFileHandle(name,{create:false})};
 }
 async function backupsPreview(name){
  state.backupsError='';state.backupPreview=null;previewBackupToken=null;
  try{
   const {handle}=await backupsFile(name);const file=await handle.getFile();
   if(file.size>35*1024*1024)throw Error('BACKUP_TOO_LARGE');
   const workbook=root.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
   const data=readDatabase(root.XLSX,workbook);
   const people=records=>new Set(records.map(r=>r.login));
   const next={name,size:file.size,modified:file.lastModified,records:data.records.length,people:people(data.records).size,teams:(data.teamGroups||[]).length,history:(data.history||[]).length,competencies:data.competencies.filter(r=>r.level!=='unknown').length,
    currentRecords:state.records.length,currentPeople:people(state.records).size,currentTeams:state.teamGroups.length,currentHistory:state.importedHistory.length,currentCompetencies:state.competencies.filter(r=>r.level!=='unknown').length};
   state.backupPreview=next;previewBackupToken={name,size:file.size,modified:file.lastModified};
   return true;
  }catch(err){state.backupsError=err.message||String(err);return false;}
 }
 async function backupsDownload(name){
  state.backupsError='';
  try{
   const {handle}=await backupsFile(name);const file=await handle.getFile();
   const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
   return true;
  }catch(err){state.backupsError=err.message||String(err);return false;}
 }
 async function backupsRemove(name){
  state.backupsError='';
  const title={pl:'Usunąć wybraną kopię zapasową? Tej czynności nie można cofnąć.',ru:'Удалить выбранную резервную копию? Это действие нельзя отменить.',en:'Delete this backup? This cannot be undone.',uk:'Видалити цю резервну копію? Дію неможливо скасувати.'};
  if(!root.confirm?.(title[language?.()]||title.pl))return false;
  try{
   const {dir}=await backupsFile(name,'readwrite');await dir.removeEntry(name);
   if(state.backupPreview?.name===name){state.backupPreview=null;previewBackupToken=null;}
   await backupsRefresh();return true;
  }catch(err){state.backupsError=err.message||String(err);return false;}
 }
 async function backupsRestore(){if(shared)return false;
  const token=previewBackupToken;
  if(!token||!state.backupPreview||state.backupPreview.name!==token.name||state.backupsBusy)return false;
  state.backupsError='';
  const warning={
   pl:'Przywrócić tę kopię bazy Obsada? Obecna baza zostanie wcześniej zapisana w folderze Backup. Wszystkie bieżące przydziały, zespoły i kompetencje zostaną zastąpione.',
   ru:'Восстановить эту копию Obsada? Сначала текущая база будет сохранена в Backup. Все текущие назначения, команды и компетенции будут заменены.',
   en:'Restore this Obsada backup? The current database will first be saved to Backup. All current assignments, teams and competencies will be replaced.',
   uk:'Відновити цю копію Obsada? Поточну базу спочатку буде збережено в Backup. Усі поточні призначення, команди й компетенції будуть замінені.'};
  if(!root.confirm?.(warning[language?.()]||warning.pl))return false;
  state.backupsBusy=true;
  try{
   if(state.busy||state.dirty||state.status==='EXTERNAL_CHANGES_DETECTED'||state.status==='XLSX_FAILED'||state.status==='BROWSER_SAVE_FAILED')throw Error('BACKUP_UNSYNCED_CHANGES');
   const {handle}=await backupsFile(token.name,'readwrite');const file=await handle.getFile();
   if(file.size!==token.size||file.lastModified!==token.modified)throw Error('BACKUP_CHANGED_REPREVIEW');
   const parsed=readDatabase(root.XLSX,root.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false}));
   const mainFolder=folderHandle;
   if(!mainFolder||await mainFolder.queryPermission({mode:'readwrite'})!=='granted')throw Error('BACKUP_FOLDER_PERMISSION');
   const mainHandle=await mainFolder.getFileHandle(FILE,{create:false});
   const disk=await mainHandle.getFile();const diskRaw=await disk.arrayBuffer();
   const diskData=readDatabase(root.XLSX,root.XLSX.read(diskRaw,{type:'array',cellDates:false}));
   const currentHash=persistedFingerprint(root.XLSX,state.records,state.importedHistory,state.importedStatuses,state.shiftTeams,state.stanSnapshot,state.hiddenProcesses,state.confirmations,state.excludedHistory,state.teamTemplates,state.tombstones,state.teamGroups,state.competencies);
   const diskHash=databaseFingerprint(diskData);
   if(diskHash!==currentHash)throw Error('BACKUP_DISK_CONFLICT');
   const parent=await backupsRoot('readwrite');const dir=await parent.getDirectoryHandle('Backup',{create:true});
   const stamp=new Date().toISOString().replace(/[-:.]/g,'').slice(0,15);
   const protectName='Obsada_before_restore_'+stamp+'_'+Math.random().toString(36).slice(2,7)+'.xlsx';
   await writeSafely(await dir.getFileHandle(protectName,{create:true}),diskRaw);
   // Write an already validated workbook, then persist its matching browser state.
   const backupWorkbook=buildWorkbook(root.XLSX,parsed.records,parsed.history,parsed.statuses,parsed.shiftTeams,parsed.stan,parsed.hiddenProcesses,parsed.confirmations,parsed.excludedHistory,parsed.teamTemplates,parsed.tombstones,parsed.teamGroups,parsed.competencies);
   const restoredRaw=root.XLSX.write(backupWorkbook,{type:'array',bookType:'xlsx'});
   const restoredHash=persistedFingerprint(root.XLSX,parsed.records,parsed.history,parsed.statuses,parsed.shiftTeams,parsed.stan,parsed.hiddenProcesses,parsed.confirmations,parsed.excludedHistory,parsed.teamTemplates,parsed.tombstones,parsed.teamGroups,parsed.competencies);
   const saved={records:parsed.records,additionalProcesses:state.additionalProcesses,hiddenProcesses:parsed.hiddenProcesses,confirmations:parsed.confirmations,excludedHistory:parsed.excludedHistory,importedHistory:parsed.history,importedStatuses:parsed.statuses,importedSource:state.importedSource,importedAt:state.importedAt,unrecognized:state.unrecognized,shiftTeams:parsed.shiftTeams,teamGroups:parsed.teamGroups,teamTemplates:parsed.teamTemplates,tombstones:parsed.tombstones,competencies:parsed.competencies,stanSnapshot:parsed.stan};
   const currentSaved=await get('records');const previousHash=await get('lastExportHash');
   const previousExcelTime=await get('lastExcelSync'),previousBrowserTime=await get('lastBrowserSave');
   try{
    await writeSafely(mainHandle,restoredRaw);
    await put('records',JSON.parse(JSON.stringify(saved)));
    await put('lastExportHash',restoredHash);
    const time=new Date().toISOString();await put('lastExcelSync',time);await put('lastBrowserSave',time);
   }catch(err){
    // Roll back both copies if persistence failed. The protection backup remains.
    try{await writeSafely(mainHandle,diskRaw);}catch(_){}
    try{await put('records',currentSaved);await put('lastExportHash',previousHash);await put('lastExcelSync',previousExcelTime);await put('lastBrowserSave',previousBrowserTime);}catch(_){}
    throw err;
   }
   state.records=parsed.records;state.importedHistory=parsed.history;state.importedStatuses=parsed.statuses;state.shiftTeams=parsed.shiftTeams;state.teamGroups=parsed.teamGroups;
   state.teamTemplates=parsed.teamTemplates;state.stanSnapshot=parsed.stan;state.hiddenProcesses=parsed.hiddenProcesses;state.confirmations=parsed.confirmations;
   state.excludedHistory=parsed.excludedHistory;state.tombstones=parsed.tombstones;state.competencies=parsed.competencies;
   state.lastExcelSync=new Date().toISOString();state.lastBrowserSave=state.lastExcelSync;
   state.dirty=false;state.pendingChanges=0;state.status='XLSX_SYNCED';state.error='';lastExportHash=restoredHash;
   lastSavedRecords=JSON.parse(JSON.stringify(state.records));revision++;
   state.backupPreview=null;previewBackupToken=null;
   state.backupsBusy=false;await backupsRefresh();return true;
  }catch(err){state.backupsError=err.message||String(err);return false;}
  finally{state.backupsBusy=false;}
 }
 async function importFile(event){if(shared)return false;const file=event.target.files?.[0];if(event.target)event.target.value='';if(!file)return;try{const wb=root.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});const imported=readDatabase(root.XLSX,wb);const next=imported.records;if((state.records.length||state.importedHistory.length||state.importedStatuses.length||Object.keys(state.teamTemplates).length||state.competencies.length)&&!root.confirm(({pl:'Zastąpić bieżącą bazę plikiem Excel? Lokalne plany, historia, zespoły i kompetencje zostaną zastąpione.',ru:'Заменить текущую базу этим Excel? Локальные назначения, история, команды и компетенции будут заменены.',en:'Replace the current database with this Excel? Local plans, history, teams and competencies will be replaced.',uk:'Замінити поточну базу цим Excel? Локальні призначення, історію, команди та компетенції буде замінено.'}[language?.()]||'Replace the current database?')))return;state.records=next;state.importedHistory=imported.history;state.importedStatuses=imported.statuses;state.shiftTeams=imported.shiftTeams;state.teamGroups=imported.teamGroups||[];state.stanSnapshot=imported.stan;state.hiddenProcesses=imported.hiddenProcesses;state.confirmations=imported.confirmations;state.excludedHistory=imported.excludedHistory;state.teamTemplates=imported.teamTemplates;state.tombstones=imported.tombstones;state.competencies=imported.competencies;lastExportHash=fingerprint(next,imported.history,imported.statuses,imported.shiftTeams,imported.stan,imported.hiddenProcesses,imported.confirmations,imported.excludedHistory,imported.teamTemplates,imported.tombstones,imported.teamGroups,imported.competencies);await put('lastExportHash',lastExportHash);await save();state.status='LOCAL_IMPORTED';state.error='';}catch(err){state.error=err.message||String(err);}}
 async function init(){if(shared)return;try{const saved=await get('records');if(saved){state.records=Array.isArray(saved.records)?saved.records.filter(validRecord):[];state.additionalProcesses=Array.isArray(saved.additionalProcesses)?saved.additionalProcesses:[];state.hiddenProcesses=Array.isArray(saved.hiddenProcesses)?saved.hiddenProcesses.map(processKey):[];state.confirmations=(saved.confirmations&&typeof saved.confirmations==='object')?saved.confirmations:{};state.excludedHistory=Array.isArray(saved.excludedHistory)?saved.excludedHistory.filter(x=>typeof x==='string'):[];state.teamTemplates=(saved.teamTemplates&&typeof saved.teamTemplates==='object'&&!Array.isArray(saved.teamTemplates))?saved.teamTemplates:{};state.tombstones=Array.isArray(saved.tombstones)?saved.tombstones:[];state.competencies=normalizeCompetencies(saved.competencies);state.importedHistory=Array.isArray(saved.importedHistory)?saved.importedHistory:[];state.importedStatuses=Array.isArray(saved.importedStatuses)?saved.importedStatuses:[];state.shiftTeams=(saved.shiftTeams&&typeof saved.shiftTeams==='object')?saved.shiftTeams:{};state.teamGroups=Array.isArray(saved.teamGroups)?saved.teamGroups:[];state.stanSnapshot=saved.stanSnapshot||null;state.importedSource=saved.importedSource||'';state.importedAt=saved.importedAt||'';state.unrecognized=Number(saved.unrecognized)||0;}lastExportHash=await get('lastExportHash')||null;state.lastExcelSync=await get('lastExcelSync')||'';state.lastBrowserSave=await get('lastBrowserSave')||'';folderHandle=await get('folder')||null;state.folderName=folderHandle?.name||'';state.dirty=state.lastBrowserSave&&(!state.lastExcelSync||state.lastBrowserSave>state.lastExcelSync);state.status='LOCAL_SAVED_NOT_EXPORTED';state.active=true;lastSavedRecords=JSON.parse(JSON.stringify(state.records));lastFinishedTick=finishedHourCount(state.records,Date.now());
   // Recheck the actual file before claiming a synchronized Excel after startup.
   if(folderHandle && typeof folderHandle.queryPermission==='function'){try{if(await folderHandle.queryPermission({mode:'readwrite'})==='granted')await syncIfAllowed(true);}catch(err){state.status='FOLDER_PERMISSION_REQUIRED';}}}catch(err){state.error=err.message||String(err);state.active=true;}}
 // Intelligence is a preview only; it uses the active team, not the combined
 // roster, and never modifies a started or elapsed hour.
 Object.assign(state,{smartOpen:false,smartGoal:'smart',smartThreshold:2,smartThree:true,smartMins:{},smartProtected:[],smartPinned:[],smartExcluded:[],smartReview:'',smartContext:'',smartNotice:'',smartApplying:false});
 const smartKey=()=>JSON.stringify([state.day,selectedSlot.value?.start||0]);
 const smartProcessOptions=computed(()=>competenceProcesses.value.filter(p=>!isFunctionalProcess(p)&&!isOtherDepartmentProcess(p)&&!state.hiddenProcesses.includes(processKey(p))&&!['ADMIN','ASYSTENT','BRYGADZISTA'].includes(processKey(p))));
 const smartTeamCount=computed(()=>groupsForDay(state.day).filter(g=>g.members.length).length);
 const smartMembers=computed(()=>[...new Set(groupsForDay(state.day).flatMap(g=>g.members))].sort((a,b)=>a.localeCompare(b)));
 function smartMin(p){return Number(state.smartMins[processKey(p)]||0);}
 function setSmartMin(p,value){const next={...state.smartMins},n=Math.max(0,Math.min(999,Math.floor(Number(value)||0)));if(n)next[processKey(p)]=n;else delete next[processKey(p)];state.smartMins=next;state.smartExcluded=[];state.smartReview='';}
 function smartToggle(field,value){const set=new Set(state[field]);if(set.has(value))set.delete(value);else set.add(value);state[field]=[...set];if(field!=='smartExcluded')state.smartExcluded=[];state.smartReview='';}
 function resetSmartPreview(){state.smartExcluded=[];state.smartReview='';state.smartNotice='';}
 const smartDaySettings=new Map();
 function smartSettingsKey(context){try{return JSON.parse(context)[0];}catch(_){return '';}}
 function syncSmartContext(){
  if(!state.smartOpen)return;
  const next=smartKey(),previous=state.smartContext;if(previous===next)return;
  const oldDay=smartSettingsKey(previous),newDay=smartSettingsKey(next);
  if(oldDay&&oldDay!==newDay){
   smartDaySettings.set(oldDay,{mins:{...state.smartMins},pinned:[...state.smartPinned],protected:[...state.smartProtected]});
   const saved=smartDaySettings.get(newDay);state.smartMins={...(saved?.mins||{})};state.smartPinned=[...(saved?.pinned||[])];state.smartProtected=[...(saved?.protected||[])];
  }
  state.smartContext=next;resetSmartPreview();
 }
 function toggleSmart(){if(state.smartOpen&&state.smartContext===smartKey()){state.smartOpen=false;return;}state.smartOpen=true;syncSmartContext();resetSmartPreview();}
 const smartActive=computed(()=>state.smartOpen&&state.smartContext===smartKey());
 // A day with more than one process does not count as a consecutive shift on
 // a single process. Imported work superseded by completed local work is ignored.
 const smartHistory=computed(()=>{
  const by=new Map(),local=new Set(),today=localDate(new Date(clock.now)),excluded=new Set(state.excludedHistory),members=new Set(smartMembers.value),absence=new Map();
  const dayKey=(login,day)=>JSON.stringify([login,day]);
  for(const row of state.importedStatuses)if(row.source===ABSENCE_SOURCE&&members.has(row.login)){const key=dayKey(row.login,row.date),values=absence.get(key)||[];values.push(row.status);absence.set(key,values);}
  function add(login,day,p){if(!isCompetenceProcess(p)||day>=state.day)return;const b=by.get(login)||new Map(),s=b.get(day)||new Set();s.add(processKey(p));b.set(day,s);by.set(login,b);}
  for(const r of state.records){if(!members.has(r.login)||r.day>=state.day||!autoHourConfirmed(r,clock.now))continue;const key=dayKey(r.login,r.day);local.add(key);const slot=recordSlot(r);if(slot&&!statusAtHour(absence.get(key)||[],r.day,r.shift,slot.start))add(r.login,r.day,r.process);}
  for(const r of (state.importedHistory.length?state.importedHistory:(source()?.history||[]))){if(!members.has(r.login)||r.date>=state.day||r.date>=today||!(Number(r.hours)>0)||excluded.has(historyExclusionKey(r))||local.has(dayKey(r.login,r.date))||(absence.get(dayKey(r.login,r.date))||[]).some(v=>ABSENCE_TYPES.has(v)))continue;add(r.login,r.date,r.process);}
  return by;
 });
 const smartInput=computed(()=>{
  const now=Math.max(clock.now,Date.now()),day=state.day,start=Math.max(now,selectedSlot.value?.start||0),dayGroups=groupsForDay(day);
  const memberSet=new Set(smartMembers.value),records=new Map(),assignmentsByTime=new Map(),counts=new Map(),workers=[],hoursSet=new Set(),groupsByLogin=new Map();
  const protectedKeys=new Set([...state.smartProtected,...state.functionalProcesses,...state.otherDepartmentProcesses,...state.hiddenProcesses,...['ADMIN','ASYSTENT','BRYGADZISTA'].map(processKey)]);
  const activeOptions=smartProcessOptions.value.filter(p=>!protectedKeys.has(processKey(p)));
  const targets=Object.fromEntries(activeOptions.filter(p=>smartMin(p)>0).map(p=>[processKey(p),smartMin(p)]));
  const names=new Map((roster()||[]).map(r=>[r.id,r.name||'']));const idx=(p,h)=>JSON.stringify([processKey(p),h]);
  const assignmentKey=(d,shift,login,slot)=>JSON.stringify([d,shift,login,Number(slot)]);
  for(const g of dayGroups)for(const login of g.members){const list=groupsByLogin.get(login)||[];list.push(g);groupsByLogin.set(login,list);for(const h of workerSlots(login,day,g.shift))if(h.start>=start)hoursSet.add(h.start);}
  const hours=[...hoursSet].sort((a,b)=>a-b);
  for(const r of state.records){if(!memberSet.has(r.login))continue;
   const slot=recordSlot(r);if(!slot||!hoursSet.has(slot.start))continue;
   const k=assignmentKey(r.day,r.shift,r.login,r.slot),list=records.get(k)||[];list.push(r);records.set(k,list);
   const t=JSON.stringify([r.login,slot.start]),rows=assignmentsByTime.get(t)||[];rows.push(r);assignmentsByTime.set(t,rows);
  }
  // Aggregate each real person/hour once across scheduled teams. Conflicting
  // assignments do not contribute a potentially unsafe donor count.
  const counted=new Set();
  for(const g of dayGroups)for(const login of g.members)for(const h of workerSlots(login,day,g.shift)){
   if(!hoursSet.has(h.start)||isWorkerAbsentAt(login,day,g.shift,h.start))continue;
   const timeKey=JSON.stringify([login,h.start]),rows=assignmentsByTime.get(timeKey)||[];
   if(counted.has(timeKey)||rows.length!==1||rows[0].day!==day||rows[0].shift!==g.shift)continue;
   counted.add(timeKey);const k=idx(rows[0].process,h.start);counts.set(k,(counts.get(k)||0)+1);
  }
  for(const [login,groups] of groupsByLogin){
   // Ambiguous multi-team memberships are counted once, but not reassigned.
   if(groups.length!==1)continue;
   const group=groups[0],shift=group.shift;
   const available=workerSlots(login,day,shift).filter(h=>hoursSet.has(h.start)&&!isWorkerAbsentAt(login,day,shift,h.start));
   if(!available.length)continue;
   const occupied=new Set(available.map(h=>h.start));
   if(available.some(h=>(assignmentsByTime.get(JSON.stringify([login,h.start]))||[]).some(r=>r.day!==day||r.shift!==shift)))continue;
   if(Object.entries(state.shiftTeams).some(([k,people])=>{if(k===shiftKey(day,shift)||!people.includes(login))return false;const [d,c]=k.split('|');return workerSlots(login,d,c).some(h=>occupied.has(h.start));}))continue;
   const filled=available.map(h=>records.get(assignmentKey(day,shift,login,h.index))||[]);
   const from=filled[0]?.[0]?.process||'';
   // Mixed or intermittent assignments are never overwritten by the assistant.
   if(filled.some(rows=>rows.length>1||processKey(rows[0]?.process||'')!==processKey(from)))continue;
   if(from&&(!isCompetenceProcess(from)||protectedKeys.has(processKey(from))))continue;
   if(available.some((h,i)=>i>0&&h.index!==available[i-1].index+1))continue;
   const hist=[...(smartHistory.value.get(login)||new Map())].sort((a,b)=>b[0].localeCompare(a[0]));
   let streak=0;for(const [,p] of hist){if(p.size!==1||!p.has(processKey(from)))break;streak++;}
   const knownSkills=competenceProcesses.value.filter(p=>competenceLevel(login,p)==='independent');const keys=new Set(knownSkills.map(processKey));const skills=activeOptions.filter(p=>keys.has(processKey(p)));
   const skillDates=Object.fromEntries(knownSkills.map(p=>[p,hist.find(([,keys])=>keys.has(processKey(p)))?.[0]||'']));
   workers.push({login,day,shift,teamName:group.name||shift,skillDates,name:names.get(login)||'',from,skills,knownSkills,streak,latest:hist[0]?.[0]||'',lastProcesses:hist[0]?[...hist[0][1]]:[],hours:available.map(h=>h.start),time:available[0].from+'–'+available[available.length-1].to,locked:state.smartPinned.includes(login)});
  }
  return {workers,counts,targets,hours,goal:state.smartGoal,threshold:Math.max(1,Number(state.smartThreshold)||2),three:state.smartThree};
 });
 const smartStaffingRows=computed(()=>{
  const {counts,hours}=smartInput.value;
  return smartProcessOptions.value.map(p=>{const values=hours.map(h=>counts.get(JSON.stringify([processKey(p),h]))||0);const low=values.length?Math.min(...values):0,high=values.length?Math.max(...values):0;return {p,key:processKey(p),low,high,current:!values.length?'—':low===high?String(low):low+'–'+high,protected:state.smartProtected.includes(processKey(p))};}).sort((a,b)=>Number(!!b.high)-Number(!!a.high)||a.p.localeCompare(b.p,'pl'));
 });
 const smartGroups=computed(()=>smartActive.value?buildSmartPlan(smartInput.value):[]);
 const smartChosen=computed(()=>smartGroups.value.filter(g=>!state.smartExcluded.includes(g.id)));
 const smartSummary=computed(()=>smartImpact(smartInput.value,smartChosen.value));
 const smartDiagnostics=computed(()=>smartDiagnosis(smartInput.value));
 const smartRange=computed(()=>{const hrs=smartInput.value.hours;const fmt=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes());};return hrs.length?fmt(hrs[0])+'–'+fmt(hrs.at(-1)+3600000):'';});
 function smartReviewTab(event){const nodes=[...(event.currentTarget?.querySelectorAll('button:not(:disabled),input:not(:disabled),select,[tabindex="0"]')||[])];if(!nodes.length)return;const first=nodes[0],last=nodes[nodes.length-1],active=root.document?.activeElement;if(event.shiftKey&&active===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&active===last){event.preventDefault();first.focus();}}
 function smartReviewMove(login){const group=smartChosen.value.find(g=>g.moves.some(m=>m.login===login));if(group)state.smartReview=login;}
 const smartReviewGroup=computed(()=>smartChosen.value.find(g=>g.moves.some(m=>m.login===state.smartReview))||null);
 const smartReviewPerson=computed(()=>smartReviewGroup.value?.moves.find(m=>m.login===state.smartReview)||null);
 function smartMark(person){return smartActive.value?smartChosen.value.flatMap(g=>g.moves).find(m=>m.login===person.login&&m.day===person.day&&m.shift===person.shift&&processKey(m.from)===processKey(person.process)&&m.hours.includes(selectedSlot.value?.start)):null;}
 function smartIncoming(process){return smartActive.value?smartChosen.value.flatMap(g=>g.moves).filter(m=>processKey(m.to)===processKey(process)):[];}
 function smartOutgoing(process){return smartActive.value?smartChosen.value.flatMap(g=>g.moves).filter(m=>m.from&&processKey(m.from)===processKey(process)&&(!m.hours.includes(selectedSlot.value?.start)||!displayedAssignments.value.some(r=>r.login===m.login&&r.day===m.day&&r.shift===m.shift&&processKey(r.process)===processKey(m.from)))):[];}
 const smartCards=computed(()=>{
  const visible=processCards.value;if(!smartActive.value)return visible;
  const names=new Set(visible.map(x=>processKey(x.name))),extra=[];
  for(const g of smartChosen.value)for(const m of g.moves)for(const p of [m.from,m.to])if(p&&!names.has(processKey(p))){names.add(processKey(p));extra.push({name:p,people:[]});}
  return [...visible,...extra];
 });
 // Revalidate against live data and check selected subsets: a balance move may
 // depend on a preceding move replenishing the donor. Reject unsafe subsets.
 function smartSubsetSafe(input,groups){
  const counts=new Map(input.counts),i=(p,h)=>JSON.stringify([processKey(p),h]),read=(p,h)=>counts.get(i(p,h))||0;
  for(const g of groups){
   if(g.kind==='balance'||g.kind==='single'){const m=g.moves[0],min=Object.hasOwn(input.targets,processKey(m.from))?input.targets[processKey(m.from)]:1;if(m.from&&m.hours.some(h=>read(m.from,h)-1<min))return false;if(g.kind==='balance'&&!m.hours.some(h=>read(m.to,h)<(input.targets[processKey(m.to)]||0)))return false;}
   for(const m of g.moves)for(const h of m.hours){if(m.from)counts.set(i(m.from,h),read(m.from,h)-1);counts.set(i(m.to,h),read(m.to,h)+1);}
  }return true;
 }
 const smartSelectionSafe=computed(()=>smartSubsetSafe(smartInput.value,smartChosen.value));
 const smartReviewSafe=computed(()=>!!smartReviewGroup.value&&smartSubsetSafe(smartInput.value,[smartReviewGroup.value]));
 const smartReviewSingleSafe=computed(()=>!!smartReviewPerson.value&&smartSubsetSafe(smartInput.value,[{kind:'single',moves:[smartReviewPerson.value]}]));
 async function applySmart(ids,login=''){
  if(!smartActive.value||state.smartApplying||state.busy||state.mergeBusy||state.status==='LOCAL_SAVING')return false;
  const input=smartInput.value,latest=buildSmartPlan(input);let selected=latest.filter(g=>ids.includes(g.id));
  if(login){const m=selected.length===1&&ids.length===1?selected[0].moves.find(m=>m.login===login):null;if(!m){state.smartNotice='changed';return false;}selected=[{kind:'single',moves:[m]}];}
  if(!selected.length||selected.length!==ids.length||!smartSubsetSafe(input,selected)){state.smartNotice='changed';return false;}
  const now=Date.now(),changes=new Map(),existing=new Map(),recordKey=r=>JSON.stringify([r.day,r.shift,r.login,Number(r.slot)]);
  for(const r of state.records){const k=recordKey(r),rows=existing.get(k)||[];rows.push(r);existing.set(k,rows);}
  for(const g of selected)for(const m of g.moves)for(const h of m.hours){
   const {day,shift,login}=m,slot=workerSlots(login,day,shift).find(s=>s.start===h);
   if(!slot||slot.start<now||isWorkerAbsentAt(login,day,shift,slot.start)||state.smartPinned.includes(login)){state.smartNotice='changed';return false;}
   const row={day,shift,slot:slot.index,login,process:m.to,updated:new Date().toISOString()},k=recordKey(row),rows=existing.get(k)||[];
   if(rows.length>1||processKey(rows[0]?.process||'')!==processKey(m.from)||changes.has(k)||competenceLevel(login,m.to)!=='independent'){state.smartNotice='changed';return false;}
   changes.set(k,row);
  }
  state.smartApplying=true;state.error='';snapshot('smart-plan');
  try{state.records=[...state.records.filter(r=>!changes.has(recordKey(r))),...changes.values()];await save();state.smartNotice=state.status==='BROWSER_SAVE_FAILED'?'save':'applied';state.smartReview='';state.smartExcluded=[];return state.status!=='BROWSER_SAVE_FAILED';}
  finally{state.smartApplying=false;}
 }
 function undoSmart(){if(state.undoLabel!=='smart-plan'||state.smartApplying)return false;const ok=restoreUndo();if(ok){resetSmartPreview();state.smartNotice='undo';}return ok;}

 init().then(()=>{if(planningEntryPending)enterPlanning();});
 return {workerExt,sharedWorkbookBytes,adoptSharedDatabase,markSharedSaved,disposeShared,smartKey,smartProcessOptions,smartStaffingRows,smartTeamCount,smartMembers,smartMin,setSmartMin,smartToggle,resetSmartPreview,toggleSmart,smartActive,smartGroups,smartChosen,smartSummary,smartDiagnostics,smartRange,smartReviewTab,smartReviewMove,smartReviewGroup,smartReviewPerson,smartMark,smartIncoming,smartOutgoing,smartCards,smartSelectionSafe,smartReviewSafe,smartReviewSingleSafe,applySmart,undoSmart,competenceProcesses,competencePeople,competenceScopePeople,competenceRosterTotal,competenceProcessChoices,isCompetenceProcessSelected,toggleCompetenceProcess,selectAllCompetenceProcesses,clearCompetenceProcesses,removeCompetenceProcess,competenceVisibleProcesses,competencePages,competencePage,competencePagePeople,competenceCoverage,competenceLevel,competenceOrigin,isCompetenceProcess,competenceRecommendations,assignCompetenceRecommendation,competenceToday,competenceTodayTeams,competenceTeams,competenceTeamTotal,competenceScope,selectCompetenceTeam,setCompetence,toggleCompetence,mergeCompetenceLevel,exportCompetences,extensionEnd,extensionOptions,extensionProcess,actionSlots,openExtension,applyExtension,tomorrowPlan,tomorrowPlanAvailableShifts,saveTomorrowDisplayPrefs,printTomorrowPlan,openTomorrowPrint,exportTomorrowExcel,exportCandidates,exportVisiblePeople,exportVisibleAbsent,exportSelectedCount,exportWorkerChecked,exportPartChecked,setExportWorker,setExportPart,toggleVisibleExport,openTomorrowExport,closeTomorrowExport,confirmTomorrowExport,openProcessMenu,openProcessActions,removeProcessPerson,staffStatus,staffWorkingCount,isWorkerAbsentAt,canAssignPerson,state,templateNames,templateDraftCandidates,newTeamTemplate,addTemplateDraftMember,removeTemplateDraftMember,saveTemplateDraft,sharedTimeline,activeTeamShifts,dayTeams,chooseTemplateForManagement,selectDayShift,enterPlanning,leavePlanning,selectPlanningTeam,openDayTeamRoster,openDayTeamSchedule,closeDayTeamEditor,dayTeamSchedulePreview,changeDayTeamSchedule,setupDayTeam,removeDayTeam,chooseSharedHour,combinedAtHour,displayedAssignments,combinedScheduled,staffEntries,listedStaffEntries,visibleStaffEntries,staffTotal,staffAssignedCount,staffFreeCount,focusStaffEntry,dragStaffEntry,staffProcess,openStaffActions,removeStaffMember,combinedConflicts,foreignCount,assignmentContext,focusAssignment,addParallelTeam,confirmParallelTeamConflicts,cancelTeamConflicts,selectedWorkerProcess,saveTeamTemplate,loadTeamTemplate,deleteTeamTemplate,renameTeamTemplate,historyExclusionKey,isExcluded,toggleHistoryExclusion,removeHistoryPlan,manageHistoryRows,shifts,slots,teamKey,isConfirmed,finishedHours,futureHours,clockNow:computed(()=>clock.now),shiftHasEnded,shiftStatus,selectedSlot,current,readonlyRoster,readonlyDepartments,readonlyProcessChoices,isOtherDepartmentProcess,isFunctionalProcess,setOtherDepartmentProcess,setProcessDisplayGroup,restoreOtherDepartmentDefaults,startDepartmentDrag,endDepartmentDrag,leaveDepartmentDrop,dropDepartmentCard,readonlyTimeline,readonlyDisplayShifts,readonlySelectedHour,readonlyActiveShifts,chooseReadonlyHour,syncFromSharePoint,team,teamFree,teamCandidates,initialWorkers,listedWorkers,visibleWorkerList,unassigned,processes,processCatalog,existingProcess,processFilterExisting,processSuggestions,selectProcessSuggestion,processCards,currentPeopleCount,days,historyRows,importPreview,importFromCurrent,importHistoryFile,selectLogin,assign,remove,removeRange,chooseRemoval,confirmRemoval,openWorkerActions,toggleActionWorker,closeWorkerActions,applyDayStatus,markEarlyExit,markLateArrival,clearLateArrival,lateArrival,clearWorkerStatus,resumeWorker,removeFromSelectedHour,localAbsence,earlyExit,addTeamMember,removeTeamMember,restoreUndo,syncKind,canClose,syncTimeText,startDrag,drop,addProcess,hideProcess,seedFromSource,compareStanPlan,stanSelectedCount,selectStanReview,applyStanReview,dismissStanReview,chooseFolder,syncIfAllowed,resolveConflictWithBackup,download,importFile,getSharePointFolder,mergeKindLabel,previewColleagueFile,checkMergeFolderAccess,reconnectMergeFolder,applyColleagueMerge,cancelColleagueMerge,backupsRefresh,backupsPreview,backupsDownload,backupsRemove,backupsRestore};
}
root.MRObsadaPlanner={create,buildSmartPlan,smartImpact,smartDiagnosis,isCompetenceProcess,normalizeCompetencies,competenceKey,scheduleChangePlan,assignFromHour,autoHourConfirmed,finishedHourCount,historyExclusionKey,processKey,findProcessMatch,makeSlots,recordSlot,extensionHours,sheetRows,readWorkbook,readDatabase,buildWorkbook,validRecord,applyAssignment,dropAssignments,localDate,replaceImported,absenceDates,updateLocalAbsences,cutAfterHour,simultaneousAssignments,shiftHourForTimestamp,combinedTimeline,rosterAtTimestamp,splitRosterDepartments};
if(typeof module==='object'&&module.exports)module.exports=root.MRObsadaPlanner;
})(typeof window!=='undefined'?window:globalThis);
