(function(){console.log('%cMr. Robot%c — All-in-One','font-size:20px;font-weight:800;background:linear-gradient(135deg,#64748b,#1e293b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;padding:4px 0;','font-size:14px;color:#6e6e73;padding:4px 0;');console.log('%c© 2026 Mr. Robot · Made by Raman Horki · LPP','color:#8e8e93;font-size:11px;');})();

const MODULE_LABELS={"cloud":{"label":"Supabase","color":"#3ECF8E","fg":"#103221","bg":"rgba(62,207,142,.10)"},"obsada":{"label":"Obsada","color":"#B34358","fg":"#FFFFFF","bg":"rgba(179,67,88,.10)"},"kpi":{"label":"KPI Norms","color":"#096BC9","fg":"#FFFFFF","bg":"rgba(9,107,201,.10)"},"tote":{"label":"RS · Tote","color":"#087D55","fg":"#FFFFFF","bg":"rgba(8,125,85,.10)"},"audyt":{"label":"MP · Audyt","color":"#8535C8","fg":"#FFFFFF","bg":"rgba(133,53,200,.10)"},"hub":{"label":"HUB","color":"#4F46C9","fg":"#FFFFFF","bg":"rgba(79,70,201,.10)"},"mrbot":{"label":"MR. BOT","color":"#08758B","fg":"#FFFFFF","bg":"rgba(8,117,139,.10)"},"rs":{"label":"RS","color":"#087D55","fg":"#FFFFFF","bg":"rgba(8,125,85,.10)"},"mp":{"label":"MP","color":"#8535C8","fg":"#FFFFFF","bg":"rgba(133,53,200,.10)"},"inne":{"label":"Inne","color":"#AD590A","fg":"#FFFFFF","bg":"rgba(173,89,10,.10)"},"ui":{"label":"Interfejs","color":"#B2387D","fg":"#FFFFFF","bg":"rgba(178,56,125,.10)"},"system":{"label":"System","color":"#52637D","fg":"#FFFFFF","bg":"rgba(82,99,125,.10)"},"bridge":{"label":"Bridge","color":"#A64914","fg":"#FFFFFF","bg":"rgba(166,73,20,.10)"},"docs":{"label":"Dokumentacja","color":"#425B67","fg":"#FFFFFF","bg":"rgba(66,91,103,.10)"}};

// Release history presentation only: retain original values, normalize legacy types for display.
function clType(type){return type==='new'?'new':type==='fix'?'fix':'upd';}
function clCounts(changes){const counts={new:0,upd:0,fix:0};for(const change of changes)counts[clType(change.type)]++;return counts;}
function clFilterEntries(entries,module,type){
 return entries.map(entry=>({...entry,matched:entry.changes.map((change,index)=>({change,index})).filter(({change})=>(!module||change.module===module)&&(!type||clType(change.type)===type))})).filter(entry=>entry.matched.length);
}
function clModuleKeys(entries){return [...new Set(entries.flatMap(entry=>entry.changes.map(change=>change.module)))];}

function median(arr){if(!arr.length)return 0;const s=[...arr].sort((a,b)=>a-b);const mid=Math.floor(s.length/2);return s.length%2?s[mid]:(s[mid-1]+s[mid])/2;}
function medal(i){return ['🥇','🥈','🥉'][i]||(i+1);}
function isPopTote(shelfType){return String(shelfType||'').toLowerCase().trim().startsWith('pop tote');}
function is2x2(shelfType){return String(shelfType||'').toLowerCase().includes('2 x 2');}
function pickMedianByQty(rows){if(!rows||rows.length===0)return null;const sorted=[...rows].sort((a,b)=>a.qty-b.qty);const mid=Math.floor((sorted.length-1)/2);return sorted[mid];}
function pickToteByStrategy(rows,strategy){if(!rows||rows.length===0)return null;const sorted=[...rows].sort((a,b)=>a.qty-b.qty);if(strategy==='min')return sorted[0];const mid=Math.floor((sorted.length-1)/2);return sorted[mid];}
function hasReservation(r){return r.qtyAvailable!==null||r.qtyReserved!==null;}

// Fixed Polish-style display for Obsada dates, independent of Edge/Windows locale.
// The model always remains ISO YYYY-MM-DD; no change to shift or hour calculations.
function mrObsadaDateFormat(iso){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));
 return m?`${m[3]}.${m[2]}.${m[1]}`:'';
}
function mrObsadaDateParse(value){
 const m=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(value||'').trim());
 if(!m)return null;
 const day=Number(m[1]),month=Number(m[2]),year=Number(m[3]);
 if(year<1000||year>9999)return null;
 const date=new Date(year,month-1,day,12);
 if(date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day)return null;
 return `${m[3]}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
const mrObsadaDateField={
 props:{modelValue:{type:String,default:''},disabled:{type:Boolean,default:false}},
 emits:['update:modelValue'],
 setup(props,{emit}){
  const draft=Vue.ref(mrObsadaDateFormat(props.modelValue));
  const invalid=Vue.ref(false);
  Vue.watch(()=>props.modelValue,v=>{draft.value=mrObsadaDateFormat(v);invalid.value=false;});
  function commit(){
   const parsed=mrObsadaDateParse(draft.value);
   if(parsed){invalid.value=false;draft.value=mrObsadaDateFormat(parsed);if(parsed!==props.modelValue)emit('update:modelValue',parsed);}
   else{invalid.value=true;draft.value=mrObsadaDateFormat(props.modelValue);}
  }
  function fromCalendar(event){
   const value=event.target.value;
   if(/^\d{4}-\d{2}-\d{2}$/.test(value)){invalid.value=false;draft.value=mrObsadaDateFormat(value);emit('update:modelValue',value);}
  }
  return {draft,invalid,commit,fromCalendar};
 },
 template:`<span class="mr-obs-date-field">
  <input class="mr-obs-date-text" type="text" inputmode="numeric" autocomplete="off" placeholder="dd.mm.rrrr" aria-label="dd.mm.yyyy" :aria-invalid="invalid" :disabled="disabled" v-model="draft" @blur="commit" @keydown.enter.prevent="commit" maxlength="10">
  <span class="mr-obs-date-picker"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v5m9-5v5M3.5 10h17"/></svg><input type="date" class="mr-obs-date-native" :value="modelValue" :disabled="disabled" @change="fromCalendar" aria-label="Choose date from calendar" title="Choose date from calendar"></span>
 </span>`
};
const{createApp,ref,reactive,computed,watch,markRaw}=Vue;
createApp({setup(){

const uiLanguage=ref(window.MRI18N.language);
window.MRI18N.subscribe(v=>{uiLanguage.value=v;});
const uiLanguages=[{code:'pl',name:'Polski'},{code:'ru',name:'Русский'},{code:'en',name:'English'},{code:'uk',name:'Українська'}];
const currentTheme=ref(document.documentElement.dataset.theme||'light');
new MutationObserver(()=>{currentTheme.value=document.documentElement.dataset.theme||'light';}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function tr(value){uiLanguage.value;return window.MRI18N.t(value);}
function setLanguage(value){window.MRI18N.set(value);personal.preference('lang',value);}
function setTheme(value){window.MRTheme.set(value);personal.preference('theme',value);}
const settingsSection=ref('profile');
function selectSettingsSection(key){settingsSection.value=key;window.scrollTo(0,0);}
let settingsReturn={view:'hub',scroll:0};
function openSettings(section){if(typeof section!=='string')section=window.MR_MOBILE_LITE&&matchMedia('(max-width:900px)').matches?'menu':'profile';settingsSection.value=section;if(view.value==='settings')return;settingsReturn={view:view.value,scroll:window.scrollY};view.value='settings';window.scrollTo(0,0);}
function closeSettings(){view.value=settingsReturn.view;requestAnimationFrame(()=>window.scrollTo(0,settingsReturn.scroll));}
function openBridgeSettings(){openSettings('bridge');Vue.nextTick(()=>document.getElementById('settings-openreports')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}));}
function goFromSettings(target){view.value=target;window.scrollTo(0,0);}

function openSettingsDataCenter(tab='database'){
 selectDataCenterTab(tab);
 localObsadaPlan.state.dataCenterOpen=true;
 openSettings('data');
 Vue.nextTick(()=>document.getElementById('mr-data-center')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}));
}

async function openSettingsMemory(){
 if(!mrMemoryItems.value.length)return;
 mrRestore.expanded=true;
 view.value='hub';
 await Vue.nextTick();
 const panel=document.getElementById('mr-memory-manager');
 if(panel)panel.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
}



const obsada=reactive(window.createMrObsada({reactive,computed,markRaw}));
const localObsadaPlan=reactive(window.MRObsadaPlanner.create({reactive,computed,roster:()=>employeeRoster.value,source:()=>obsada.state.model,sourceName:()=>obsada.state.fileName,language:()=>uiLanguage.value}));
const sharedObsadaPlan=ref(null);
// Preserve the established component bindings. Only the active planner changes;
// cloud mode has no access to the original local planner's IndexedDB or folder.
const obsadaPlan=new Proxy({},{
 get(_target,key){return (sharedObsadaPlan.value||localObsadaPlan)[key];},
 set(_target,key,value){(sharedObsadaPlan.value||localObsadaPlan)[key]=value;return true;}
});
// Remember the last chosen Obsada (read-only staffing) date, shift and hour.
// Planning uses the same underlying selection controls, but must not replace the
// staffing-view preference when the user works on another date or shift.
const OBSADA_VIEW_PREF_KEY='mrrobot-obsada-view-selection-v1';
function restoreObsadaViewSelection(){
 if(sharedObsadaPlan.value)return;
 let saved;
 try{saved=JSON.parse(window.localStorage.getItem(OBSADA_VIEW_PREF_KEY)||'null');}catch(_){return;}
 if(!saved||typeof saved!=='object')return;
 if(typeof saved.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(saved.day)&&!Number.isNaN(Date.parse(saved.day+'T00:00:00')))obsadaPlan.state.day=saved.day;
 if(typeof saved.shift==='string'&&obsadaPlan.shifts.some(s=>s.value===saved.shift))obsadaPlan.state.shift=saved.shift;
 const length=obsadaPlan.slots.length;
 if(Number.isInteger(saved.from)&&saved.from>=0&&saved.from<length)obsadaPlan.state.from=saved.from;
 else if(obsadaPlan.state.from>=length)obsadaPlan.state.from=0;
 obsadaPlan.state.to=obsadaPlan.state.from+1;
}
if(obsada.state.tab==='today')restoreObsadaViewSelection();
Vue.watch(()=>obsada.state.tab,tab=>{
 if(tab==='today')restoreObsadaViewSelection();
},{flush:'sync'});
Vue.watch(()=>[obsadaPlan.state.day,obsadaPlan.state.shift,obsadaPlan.state.from],([day,shift,from])=>{
 if(sharedObsadaPlan.value||obsada.state.tab!=='today'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!obsadaPlan.shifts.some(s=>s.value===shift)||!Number.isInteger(from)||from<0||from>=obsadaPlan.slots.length)return;
 try{window.localStorage.setItem(OBSADA_VIEW_PREF_KEY,JSON.stringify({day,shift,from}));}catch(_){/* Read-only view still works without persistent storage. */}
},{immediate:true,flush:'post'});

// Warn when local changes are not yet synchronized to the user's Excel file.
window.addEventListener('beforeunload',event=>{if(localObsadaPlan.state.dirty||localObsadaPlan.state.busy||localObsadaPlan.state.status==='BROWSER_SAVE_FAILED'||sharedObsadaPlan.value?.state.dirty||sharedObsadaPlan.value?.state.status==='BROWSER_SAVE_FAILED'){event.preventDefault();event.returnValue='';}});
// Local Obsada history: imported verified monthly hours and unverified planned hours are never merged into a single factual total.
Vue.watch(()=>obsada.state.tab,(tab,previous)=>{if(previous!==tab){if(tab==='history')obsada.state.source='all';else if(tab==='intelligence')obsada.state.source='verified';}});
const obsadaHistoryOptions=reactive({sourceDetail:'all',planStatus:'all',showExcluded:false,selected:[]});
// Navigate from a reconciliation warning to the corresponding rows in the history table.
// Use the combined source so neither the imported month total nor the local plan disappears.
const obsadaHistoryFocus=reactive({date:'',login:''});
async function obsadaHistoryGoToDiscrepancy(row){
 if(!row?.date||!row?.login)return;
 obsadaHistoryFocus.date=row.date;obsadaHistoryFocus.login=row.login;
 obsada.state.source='all';
 obsada.state.month=row.date.slice(0,7);
 obsada.state.employee=row.login;
 obsada.state.process='';
 await Vue.nextTick();
 // The history table has its own scroll container; scroll the matched record, not just the page.
 const matching=[...document.querySelectorAll('.obs-history-row')].find(el=>el.dataset.historyDate===row.date&&el.dataset.historyLogin===row.login);
 if(matching)matching.scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'});
}

function obsadaHistoryRowKey(r){return r.origin==='import'?obsadaPlan.historyExclusionKey(r):r.kind==='status'?JSON.stringify(['local-status',r.date,r.login,r.process]):JSON.stringify(['plan',r.date,r.shift,r.login,r.process]);}
function obsadaHistorySelect(r){const key=obsadaHistoryRowKey(r);const a=obsadaHistoryOptions.selected;obsadaHistoryOptions.selected=a.includes(key)?a.filter(x=>x!==key):[...a,key];}
async function obsadaHistoryManage(rows){const result=await obsadaPlan.manageHistoryRows(rows);if(result)obsadaHistoryOptions.selected=[];return result;}
async function obsadaHistoryManageSelected(){const keys=new Set(obsadaHistoryOptions.selected);return obsadaHistoryManage(obsadaHistoryFiltered.value.filter(r=>keys.has(obsadaHistoryRowKey(r))));}
Vue.watch(()=>[obsada.state.source,obsada.state.month,obsada.state.employee,obsada.state.process],()=>{obsadaHistoryOptions.selected=[];});
// SharePoint is an input to the local Obsada database, not a second set of hours.
// Keep the original monthly entries in XLSX for auditing and exchanging bases;
// effective totals use confirmed local hourly assignments when present.
const obsadaUnified=computed(()=>window.MRObsadaUnifiedHistory.resolve({
 history:obsadaPlan.state.importedHistory,
 statuses:obsadaPlan.state.importedStatuses,
 records:obsadaPlan.state.records,now:obsadaPlan.clockNow,
 isConfirmed:window.MRObsadaPlanner.autoHourConfirmed,
 isExcluded:r=>obsadaPlan.isExcluded(r),makeSlots:window.MRObsadaPlanner.makeSlots
}));
const obsadaHistoryAll=computed(()=>obsadaUnified.value.rows);
const obsadaHistoryReconciliation=computed(()=>obsadaUnified.value.discrepancies);
const obsadaHistoryReconciliationVisible=computed(()=>obsadaHistoryReconciliation.value.filter(r=>(!obsada.state.month||r.date.slice(0,7)===obsada.state.month)&&(!obsada.state.employee||r.login===obsada.state.employee)));
const obsadaHistoryMonths=computed(()=>[...new Set(obsadaHistoryAll.value.map(r=>r.date.slice(0,7)))].sort().reverse());
const obsadaHistoryEmployees=computed(()=>[...new Set(obsadaHistoryAll.value.map(r=>r.login))].sort());
const obsadaHistoryProcesses=computed(()=>[...new Set(obsadaHistoryAll.value.filter(r=>r.kind!=='status').map(r=>r.process))].sort());
const obsadaHistoryFiltered=computed(()=>obsadaHistoryAll.value.filter(r=>{
 const src=obsada.state.source;
 if(src==='verified'&&(r.kind==='plan'||(r.kind==='status'&&r.source!=='Planowanie')||r.superseded||r.excluded))return false;
 if(src==='import'&&r.origin!=='import')return false;
 if(src==='planning'&&r.origin!=='plan')return false;
 if(src==='planning'&&obsadaHistoryOptions.planStatus==='confirmed'&&r.kind!=='confirmed')return false;
 if(src==='planning'&&obsadaHistoryOptions.planStatus==='unconfirmed'&&r.kind!=='plan')return false;
 if(src==='import'&&obsadaHistoryOptions.sourceDetail!=='all'&&r.sourceType!==obsadaHistoryOptions.sourceDetail)return false;
 if(r.excluded&&!(src==='import'&&obsadaHistoryOptions.showExcluded))return false;
 // In the unified view do not show imported rows that the local base replaced.
 // Explicit imported-source view and a focused discrepancy remain auditable.
 if(r.superseded&&src!=='import'&&!(obsadaHistoryFocus.date===r.date&&obsadaHistoryFocus.login===r.login))return false;
 if(obsada.state.month&&r.date.slice(0,7)!==obsada.state.month)return false;
 if(obsada.state.employee&&r.login!==obsada.state.employee)return false;
 if(obsada.state.process&&r.process!==obsada.state.process)return false;
 return true;
}));
const obsadaHistoryReport=computed(()=>{
 const filtered=obsadaHistoryFiltered.value;
 const src=obsada.state.source;
 const counted=filtered.filter(r=>!r.excluded&&!r.superseded&&r.kind!=='status'&&(src==='planning'||r.kind!=='plan'));
 const report=window.ObsadaParser.analyze(counted,{sourceType:''});
 return {...report,statusCount:filtered.filter(r=>r.kind==='status'&&!r.excluded).length,planHours:filtered.filter(r=>r.kind==='plan').reduce((n,r)=>n+r.hours,0),verifiedHours:filtered.filter(r=>r.kind==='work'||r.kind==='confirmed').filter(r=>!r.excluded&&!r.superseded).reduce((n,r)=>n+r.hours,0)};
});
function obsadaHistoryDisplayProcess(r){const raw=String(r.process||'');return raw.startsWith('WCZESNIEJSZE_WYJSCIE@')?eMsg('Wcześniejsze wyjście','Ранний уход','Early departure','Ранній вихід')+' · '+raw.split('@')[1]:raw;}
const obsadaHistoryTable=computed(()=>obsadaHistoryFiltered.value.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.login.localeCompare(b.login)).slice(0,600));
const obsadaHistoryMax=computed(()=>obsadaHistoryReport.value.processes[0]?.[1]||1);
function obsadaHistoryPercent(v){return Math.min(100,Math.max(0,100*Number(v||0)/obsadaHistoryMax.value))+'%';}
const obsadaHistoryImportedProcessHours=computed(()=>window.ObsadaParser.analyze(obsadaHistoryFiltered.value.filter(r=>r.kind==='work'&&r.origin==='import'&&!r.excluded&&!r.superseded),{sourceType:''}).processes);
const obsadaHistoryPlanProcessHours=computed(()=>window.ObsadaParser.analyze(obsadaHistoryFiltered.value.filter(r=>r.kind==='plan'),{sourceType:''}).processes);
const obsadaHistoryVerifiedProcessHours=computed(()=>window.ObsadaParser.analyze(obsadaHistoryFiltered.value.filter(r=>(r.kind==='work'||r.kind==='confirmed')&&!r.excluded&&!r.superseded),{sourceType:''}).processes);


// Team Intelligence is independent of the single-person/month filters used by the existing report.
const obsadaTeamInitialRange=window.MRObsadaTeamIntelligence.calendarRange('week');
const obsadaTeam=reactive({selected:[],selectedTemplates:[],manualSelected:[],excluded:[],search:'',templateChoice:'',from:obsadaTeamInitialRange.from,to:obsadaTeamInitialRange.to,preset:'week',periodOffset:0,chooserOpen:false});
const obsadaTeamPeriodLabel=computed(()=>{
 const culture={pl:'pl-PL',ru:'ru-RU',en:'en-GB',uk:'uk-UA'}[uiLanguage.value]||'pl-PL';
 const parse=iso=>{const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d,12);};
 if(obsadaTeam.preset==='month')return new Intl.DateTimeFormat(culture,{month:'long',year:'numeric'}).format(parse(obsadaTeam.from));
 return new Intl.DateTimeFormat(culture,{day:'numeric',month:'short',year:'numeric'}).format(parse(obsadaTeam.from))+' – '+new Intl.DateTimeFormat(culture,{day:'numeric',month:'short',year:'numeric'}).format(parse(obsadaTeam.to));
});
const obsadaTeamCandidates=computed(()=>{
 const q=obsadaTeam.search.trim().toLocaleLowerCase('pl-PL');
 const list=[...new Set([...obsadaHistoryEmployees.value,...obsadaPlan.team,...obsadaPlan.initialWorkers])].filter(Boolean).sort();
 return q?list.filter(login=>login.toLocaleLowerCase('pl-PL').includes(q)||String(pracownicyKpiLookup(login)?.name||'').toLocaleLowerCase('pl-PL').includes(q)):list;
});
const obsadaTeamSummary=computed(()=>window.MRObsadaTeamIntelligence.summarize(obsadaHistoryAll.value,obsadaTeam.selected,obsadaTeam.from,obsadaTeam.to));
const obsadaTeamReconciliationVisible=computed(()=>obsadaHistoryReconciliation.value.filter(r=>obsadaTeam.selected.includes(r.login)&&r.date>=obsadaTeam.from&&r.date<=obsadaTeam.to));
// A saved team is a selection source, not a shift. Its members can overlap
// with other saved teams. Preserve individual additions and explicit exclusions.
function obsadaTeamSyncSelection(){
 const combined=[...obsadaTeam.manualSelected];
 for(const name of obsadaTeam.selectedTemplates){
  const members=obsadaPlan.state.teamTemplates[name];
  if(Array.isArray(members))combined.push(...members);
 }
 const excluded=new Set(obsadaTeam.excluded);
 obsadaTeam.selected=[...new Set(combined.map(v=>String(v||'').trim()).filter(v=>v&&!excluded.has(v)))];
}
function obsadaTeamToggle(login){
 login=String(login||'').trim();if(!login)return;
 if(obsadaTeam.selected.includes(login)){
  obsadaTeam.manualSelected=obsadaTeam.manualSelected.filter(id=>id!==login);
  if(!obsadaTeam.excluded.includes(login))obsadaTeam.excluded.push(login);
 }else{
  obsadaTeam.excluded=obsadaTeam.excluded.filter(id=>id!==login);
  if(!obsadaTeam.manualSelected.includes(login))obsadaTeam.manualSelected.push(login);
 }
 obsadaTeamSyncSelection();
}
function obsadaTeamRemoveTemplate(name){
 obsadaTeam.selectedTemplates=obsadaTeam.selectedTemplates.filter(n=>n!==name);
 obsadaTeamSyncSelection();
}
function obsadaTeamClear(){
 obsadaTeam.selectedTemplates=[];obsadaTeam.manualSelected=[];obsadaTeam.excluded=[];
 obsadaTeam.selected=[];obsadaTeam.templateChoice='';
}
function obsadaTeamPreset(mode){
 if(mode==='custom'){obsadaTeam.preset='custom';return;}
 if(mode!=='week'&&mode!=='month')return;
 const range=window.MRObsadaTeamIntelligence.calendarRange(mode,0);
 obsadaTeam.preset=mode;obsadaTeam.periodOffset=0;
 obsadaTeam.from=range.from;obsadaTeam.to=range.to;
}
function obsadaTeamMovePeriod(delta){
 if(obsadaTeam.preset==='custom'||!Number.isInteger(delta))return;
 const next=Math.min(0,obsadaTeam.periodOffset+delta);
 const range=window.MRObsadaTeamIntelligence.calendarRange(obsadaTeam.preset,next);
 if(!range)return;
 obsadaTeam.periodOffset=next;obsadaTeam.from=range.from;obsadaTeam.to=range.to;
}
function obsadaTeamSelectTemplate(){
 const name=obsadaTeam.templateChoice;
 const team=obsadaPlan.state.teamTemplates[name];
 // Add to existing selection. Repeated logins count only once.
 if(!Array.isArray(team))return;
 if(!obsadaTeam.selectedTemplates.includes(name))obsadaTeam.selectedTemplates.push(name);
 obsadaTeam.excluded=obsadaTeam.excluded.filter(login=>!team.includes(login));
 obsadaTeamSyncSelection();
 obsadaTeam.templateChoice='';
 obsadaTeam.chooserOpen=false;
}
function obsadaTeamAddShift(){
 obsadaTeamClear();
 obsadaTeam.manualSelected=[...new Set(obsadaPlan.team.map(v=>String(v||'').trim()).filter(Boolean))];
 obsadaTeamSyncSelection();
 obsadaTeam.chooserOpen=false;
}
function obsadaTeamDayStatus(value){
 const key=String(value||'').trim().toUpperCase();
 if(key==='WOLNY')return eMsg('Wolne','Выходной','Day off','Вихідний');
 if(key==='URLOP')return eMsg('Urlop','Отпуск','Leave','Відпустка');
 if(key==='CHOROBOWE'||key==='L4'||key==='ZWOLNIENIE')return eMsg('Zwolnienie lekarskie','Больничный','Sick leave','Лікарняний');
 return key;
}
function obsadaTeamOpenEmployee(login){employeeOpen(login);}

// SharePoint Bridge: only explicit refresh, downloads through Excel Online.
// Browser security requires a one-time folder grant to read the downloaded workbook.
const obsadaBridge=reactive({busy:false,setupBusy:false,error:'',message:'',connected:false,sourceConfigured:false,editing:false,link:'',folderName:'',permissionGranted:false,permissionPending:false});
const spErrorText=code=>{
 const translations={
  BRIDGE_NOT_CONNECTED:['Nie wykryto Bridge 0.3.29. Zaktualizuj rozszerzenie.','Bridge не найден. Обнови расширение.','Bridge not detected. Update the extension.','Bridge не знайдено. Оновіть розширення.'],
  BRIDGE_NOT_RESPONDING:['Bridge nie odpowiada. Przeładuj rozszerzenie i stronę.','Bridge не отвечает. Перезагрузи расширение и страницу.','Bridge is not responding. Reload the extension and page.','Bridge не відповідає. Перезавантажте розширення та сторінку.'],
  SHAREPOINT_LINK_NOT_SAVED_IN_BRIDGE:['Najpierw zapisz link SharePoint.','Сначала сохрани ссылку SharePoint.','Save the SharePoint link first.','Спершу збережіть посилання SharePoint.'],
  INVALID_SHAREPOINT_LINK:['Wklej prawidłowy link https://lppsa-my.sharepoint.com/…','Вставь корректную ссылку https://lppsa-my.sharepoint.com/…','Enter a valid https://lppsa-my.sharepoint.com/… link','Вставте правильне посилання https://lppsa-my.sharepoint.com/…'],
  FOLDER_ACCESS_UNSUPPORTED:['Ta przeglądarka nie obsługuje dostępu do folderu.','Браузер не поддерживает выбор папки.','This browser does not support folder access.','Браузер не підтримує доступ до папки.'],
  WYBIERZ_FOLDER_MRROBOT_SHAREPOINT:['Wybierz folder Downloads/MrRobot/SharePoint.','Выбери папку Downloads/MrRobot/SharePoint.','Select Downloads/MrRobot/SharePoint.','Виберіть папку Downloads/MrRobot/SharePoint.'],
  SHAREPOINT_FOLDER_FILE_NOT_FOUND:['Nie znaleziono nowego XLSX w wybranym folderze. Wybierz Downloads/MrRobot/SharePoint.','Новый XLSX не найден в выбранной папке. Выбери Downloads/MrRobot/SharePoint.','New XLSX not found in the selected folder. Select Downloads/MrRobot/SharePoint.','Новий XLSX не знайдено у вибраній папці. Виберіть Downloads/MrRobot/SharePoint.'],
  FOLDER_PERMISSION_REQUIRED:['Udziel zgody na odczyt folderu.','Разреши чтение папки.','Allow read access to the folder.','Дозвольте читання папки.'],
  BRAK_ZGODY_SHAREPOINT:['Zezwól rozszerzeniu na SharePoint w jego oknie.','Разреши SharePoint в окне Bridge.','Grant SharePoint access in the Bridge popup.','Надайте доступ до SharePoint у Bridge.'],
  ZAPISZ_LINK_SHAREPOINT:['Zapisz link SharePoint.','Сохрани ссылку SharePoint.','Save the SharePoint link.','Збережіть посилання SharePoint.'],
  EXCEL_UI_MANUAL_DOWNLOAD_REQUIRED:['Excel Online nie pozwolił Bridge uruchomić pobierania. Otwórz skoroszyt w Edge, zaczekaj aż się załaduje i ponów próbę.','Bridge не смог запустить скачивание в Excel Online. Открой файл в Edge, дождись загрузки Excel и повтори.','Bridge could not start Excel Online download. Open the workbook in Edge, wait for it to load and retry.','Bridge не зміг запустити завантаження Excel Online. Відкрийте файл в Edge, дочекайтеся завантаження та повторіть.'],
  POBIERANIE_JUZ_TRWA:['Pobieranie jest już uruchomione. Poczekaj na wynik.','Загрузка уже выполняется. Дождись результата.','A download is already running. Wait for the result.','Завантаження вже виконується. Дочекайтеся результату.'],
  DOWNLOAD_TIMEOUT:['Nie udało się pobrać pliku na czas.','Время скачивания истекло.','Download timed out.','Час завантаження вичерпано.'],
  STALE_DOWNLOAD_NOT_REPLACED:['Pobrany plik nie został zastąpiony.','Скачанный файл не обновился.','The downloaded file was not replaced.','Завантажений файл не оновився.']
 };
 const raw=String(code||'');
 const kind=/(SCRIPT_NOT_ALLOWED_OR_EXCEL_LOADING|MAIN_FRAME_SCRIPT_BLOCKED|IFRAME_PERMISSION_OR_LOADING|FILE_MENU_NOT_FOUND|EXCEL_UI_NOT_FOUND)/.test(raw)?'EXCEL_UI_MANUAL_DOWNLOAD_REQUIRED':raw;
 const value=translations[kind];return value?value[["pl","ru","en","uk"].indexOf(uiLanguage.value)]||value[0]:raw.replace(/https?:\/\/\S+/g,'[URL]').slice(0,120);
};
const SP_FOLDER_DB='mrrobot-obsada-sharepoint-folder';
function spFolderDatabase(){return new Promise((resolve,reject)=>{const req=indexedDB.open(SP_FOLDER_DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('handles');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
let spCachedFolder=null;
async function spFolderGet(){const db=await spFolderDatabase();try{return await new Promise((resolve,reject)=>{const req=db.transaction('handles').objectStore('handles').get('downloadFolder');req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});}finally{db.close();}}
async function spFolderPut(handle){spCachedFolder=handle;const db=await spFolderDatabase();try{await new Promise((resolve,reject)=>{const tx=db.transaction('handles','readwrite');tx.objectStore('handles').put(handle,'downloadFolder');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
spFolderGet().then(handle=>{spCachedFolder=handle;obsadaBridge.folderName=handle?.name==='SharePoint'?'':(handle?.name||'');}).catch(()=>{});
function spAskBridge(type,timeout=15000,payload={}){
 const nonce='sp-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 return new Promise((resolve,reject)=>{
  let timer;const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',answer);};
  function answer(ev){if(ev.source!==window||ev.origin!==location.origin||ev.data?.type!==type+'_RESULT'||ev.data.nonce!==nonce)return;cleanup();resolve(ev.data.result);}
  window.addEventListener('message',answer);
  timer=setTimeout(()=>{cleanup();reject(new Error('BRIDGE_NOT_RESPONDING'));},timeout);
  window.postMessage({type,nonce,...payload},location.origin);
 });
}
async function obsadaBridgeCheck(){
 try{const r=await spAskBridge('MR_SP_SOURCE_STATUS');obsadaBridge.connected=!!r?.ok;obsadaBridge.sourceConfigured=!!r?.configured;obsadaBridge.permissionGranted=!!r?.permissionGranted;}
 catch(_){obsadaBridge.connected=false;obsadaBridge.sourceConfigured=false;obsadaBridge.permissionGranted=false;}
}
async function obsadaBridgePermissionOpen(){
 if(obsadaBridge.permissionPending)return;
 obsadaBridge.error='';
 try{
  const response=await spAskBridge('MR_SP_PERMISSION_OPEN');
  if(!response?.ok)throw Error(response?.error||'BRIDGE_NOT_RESPONDING');
  obsadaBridge.permissionPending=true;
  obsadaBridge.message=eMsg('Potwierdź dostęp w małym oknie Edge.','Подтверди доступ в небольшом окне Edge.','Confirm access in the small Edge window.','Підтвердьте доступ у вікні Edge.');
  // Poll only during this explicit setup flow; no background file polling.
  for(let i=0;i<40;i++){
   await new Promise(resolve=>setTimeout(resolve,1250));
   const status=await spAskBridge('MR_SP_SOURCE_STATUS').catch(()=>null);
   if(status?.ok&&status.permissionGranted){
    obsadaBridge.permissionGranted=true;
    obsadaBridge.message=eMsg('Dostęp SharePoint włączony. Możesz odświeżać dane.','Доступ SharePoint разрешён. Теперь можно обновлять данные.','SharePoint access granted. You can refresh data.','Доступ SharePoint надано. Можна оновлювати дані.');
    break;
   }
  }
 }catch(e){obsadaBridge.error=spErrorText(e?.message||e);}
 finally{obsadaBridge.permissionPending=false;}
}
function spValidLink(value){try{const u=new URL(value.trim());return u.protocol==='https:'&&u.hostname==='lppsa-my.sharepoint.com'&&!u.username&&!u.password;}catch{return false;}}
async function obsadaBridgeSaveSource(){
 if(obsadaBridge.setupBusy)return;
 if(!spValidLink(obsadaBridge.link)){obsadaBridge.error=spErrorText('INVALID_SHAREPOINT_LINK');return;}
 obsadaBridge.setupBusy=true;obsadaBridge.error='';obsadaBridge.message='';
 try{const r=await spAskBridge('MR_SP_SOURCE_SAVE',15000,{url:obsadaBridge.link.trim()});if(!r?.ok)throw Error(r?.error||'BRIDGE_NOT_RESPONDING');obsadaBridge.sourceConfigured=true;obsadaBridge.connected=true;obsadaBridge.link='';obsadaBridge.editing=false;obsadaBridge.message=eMsg('Źródło zapisane w Bridge.','Ссылка сохранена в Bridge.','Source saved in Bridge.','Джерело збережено у Bridge.');await obsadaBridgeCheck();if(!obsadaBridge.permissionGranted)obsadaBridgePermissionOpen();}
 catch(e){obsadaBridge.error=spErrorText(e.message);}
 finally{obsadaBridge.setupBusy=false;}
}
async function obsadaBridgeClearSource(){
 if(obsadaBridge.setupBusy||!obsadaBridge.sourceConfigured)return;
 obsadaBridge.setupBusy=true;obsadaBridge.error='';obsadaBridge.message='';
 try{const r=await spAskBridge('MR_SP_SOURCE_CLEAR');if(!r?.ok)throw Error(r?.error||'BRIDGE_NOT_RESPONDING');obsadaBridge.sourceConfigured=false;obsadaBridge.editing=true;obsadaBridge.link='';obsadaBridge.message=eMsg('Link usunięty.','Ссылка удалена.','Link removed.','Посилання видалено.');}
 catch(e){obsadaBridge.error=spErrorText(e.message);}
 finally{obsadaBridge.setupBusy=false;}
}
function documentOpenReportsFolder(){document.dispatchEvent(new CustomEvent('mr-bridge-openreports-folder-pick'));}
async function obsadaBridgeChooseFolder(){
 obsadaBridge.error='';
 try{
  // Keep the folder picker in the original click call stack (transient activation).
  const ready=await obsadaPlan.chooseFolder();
  if(!ready){
   const reason=obsadaPlan.state.error;
   if(reason==='MRROBOT_FOLDER_REQUIRED')throw Error(eMsg('Wybierz folder Pobrane/MrRobot, nie systemowy folder Pobrane ani SharePoint.','Выбери папку «Загрузки/MrRobot», а не системную «Загрузки» или SharePoint.','Choose Downloads/MrRobot, not the system Downloads folder or SharePoint.','Обери Завантаження/MrRobot, а не системну папку Завантаження чи SharePoint.'));
   throw Error(reason||'FOLDER_PERMISSION_REQUIRED');
  }
  const handle=await obsadaPlan.getSharePointFolder();
  if(!handle)throw Error('FOLDER_PERMISSION_REQUIRED');
  await spFolderPut(handle);obsadaBridge.folderName='MrRobot';
  obsadaBridge.message=eMsg('Połączono MrRobot i utworzono brakujące podfoldery.','MrRobot подключён, недостающие подпапки созданы.','MrRobot connected; missing subfolders created.','MrRobot підключено, відсутні підпапки створено.');
 }catch(e){if(e?.name!=='AbortError')obsadaBridge.error=spErrorText(e.message);}
}
async function obsadaBridgeRefresh(){
 if(obsadaBridge.busy||obsada.state.loading)return;
 if(!obsadaPlan.state.stanDate || !obsadaPlan.state.stanShift){obsadaBridge.error=eMsg('Wybierz datę i grafik STAN przed synchronizacją.','Перед синхронизацией выбери дату и график STAN.','Select the STAN date and shift before syncing.','Перед синхронізацією оберіть дату й графік STAN.');return;}
 if(!obsadaBridge.connected){obsadaBridge.error=spErrorText('BRIDGE_NOT_CONNECTED');return;}
 if(!obsadaBridge.sourceConfigured){obsadaBridge.editing=true;obsadaBridge.error=spErrorText('SHAREPOINT_LINK_NOT_SAVED_IN_BRIDGE');return;}
 if(!obsadaBridge.permissionGranted){await obsadaBridgePermissionOpen();return;}
 obsadaBridge.busy=true;obsadaBridge.error='';obsadaBridge.message='';
 try{
  // Request the folder in the click call stack, before awaiting the extension.
  let handle=spCachedFolder || await obsadaPlan.getSharePointFolder();
  if(handle && !spCachedFolder)await spFolderPut(handle);
  if(!handle){
   throw Error(eMsg('Najpierw przygotuj foldery MrRobot przez Folder SharePoint.','Сначала создай папки MrRobot кнопкой «Папка SharePoint».','First set up MrRobot folders with the SharePoint folder button.','Спочатку підготуйте папки MrRobot кнопкою «Папка SharePoint».'));
  }
  if(handle.queryPermission && await handle.queryPermission({mode:'read'})!=='granted'){
   if(!handle.requestPermission||await handle.requestPermission({mode:'read'})!=='granted')throw Error('FOLDER_PERMISSION_REQUIRED');
  }
  const source=await spAskBridge('MR_SP_SOURCE_STATUS');
  obsadaBridge.connected=!!source?.ok;obsadaBridge.sourceConfigured=!!source?.configured;
  if(!source?.ok)throw Error('BRIDGE_NOT_CONNECTED');
  if(!source.configured)throw Error('SHAREPOINT_LINK_NOT_SAVED_IN_BRIDGE');
  const start=await spAskBridge('MR_SP_JOB_START',80000);
  if(!start?.ok)throw Error(start?.error||start?.detail||'DOWNLOAD_NOT_STARTED');
  obsadaBridge.message='Pobieranie XLSX…';
  let done=false;let started=0;
  for(let i=0;i<120;i++){
   await new Promise(r=>setTimeout(r,1000));
   const r=await spAskBridge('MR_SP_JOB_STATUS');
   if(!r?.ok)throw Error(r?.error||'DOWNLOAD_STATUS_FAILED');
   const job=r.job||{};
   if(job.state==='failed'||job.state==='manual_required')throw Error(job.error||'DOWNLOAD_FAILED');
   if(job.state==='complete'){done=true;started=Number(job.started||0);break;}
  }
  if(!done)throw Error('DOWNLOAD_TIMEOUT');
  let fileHandle;
  try{fileHandle=await handle.getFileHandle('Grafik procesowy (godziny).xlsx');}
  catch(e){if(e?.name==='NotFoundError')throw Error('SHAREPOINT_FOLDER_FILE_NOT_FOUND');throw e;}
  const file=await fileHandle.getFile();
  if(started&&file.lastModified<started-2500)throw Error('STALE_DOWNLOAD_NOT_REPLACED');
  if(file.size<4||file.size>80*1024*1024)throw Error('INVALID_FILE_SIZE');
  const bytes=new Uint8Array(await file.slice(0,4).arrayBuffer());
  if(bytes[0]!==80||bytes[1]!==75||bytes[2]!==3||bytes[3]!==4)throw Error('NOT_XLSX');
  const ok=await obsada.loadFile(file,{keepSelection:true});
  if(!ok)throw Error(obsada.state.error||'INVALID_STAN');
  await obsadaPlan.syncFromSharePoint(obsada.state.model,file.name,obsadaPlan.state.stanDate,obsadaPlan.state.stanShift);
  obsadaBridge.message=eMsg('SharePoint pobrany. STAN i historia zapisane w bazie przeglądarki; sprawdź osobno stan Excel.','SharePoint обновлён: STAN и история сохранены в браузере. Отдельно проверь запись Excel.','SharePoint refreshed: STAN and history stored locally. Check Excel sync separately.','SharePoint оновлено: STAN та історію збережено локально. Окремо перевірте Excel.');
 }catch(e){obsadaBridge.error=spErrorText(e?.message||e);}
 finally{obsadaBridge.busy=false;}
}
async function obsadaManualSyncFile(event){
 const file=event?.target?.files?.[0];if(event?.target)event.target.value='';if(!file)return;
 obsadaBridge.error='';obsadaBridge.message='';
 const ok=await obsada.loadFile(file,{keepSelection:true});
 if(!ok){obsadaBridge.error=obsada.state.error||'INVALID_XLSX';return;}
 if(!obsadaPlan.state.stanDate || !obsadaPlan.state.stanShift){obsadaBridge.error=eMsg('Wybierz datę i grafik STAN.','Выбери дату и график STAN.','Select STAN date and shift.','Оберіть дату й графік STAN.');return;}
 try{await obsadaPlan.syncFromSharePoint(obsada.state.model,file.name,obsadaPlan.state.stanDate,obsadaPlan.state.stanShift);obsadaBridge.message=eMsg('Plik ręczny zsynchronizowany z bazą lokalną.','Файл вручную синхронизирован с локальной базой.','Manual file synchronized locally.','Файл синхронізовано з локальною базою.');}
 catch(err){obsadaBridge.error=String(err.message||err);}
}
document.addEventListener('mr-openreports-bridge-ready',()=>obsadaBridgeCheck());
setTimeout(obsadaBridgeCheck,900);

const view=ref('hub');const mobileLite=!!window.MR_MOBILE_LITE;
// Visual-only marker for theme-specific module accents; it does not affect application logic.
watch(view,active=>{const host=document.getElementById('app');if(host)host.dataset.activeModule=active;},{immediate:true});
window.__MRBOT_VIEW__=view;watch(view,()=>window.dispatchEvent(new Event('mrbot-view-change')));
// Startup panel is independent from the unread-changelog indicator.
const startupPanel=ref('');
window.MRStartupModalActive=()=>Boolean(startupPanel.value);
watch(startupPanel,()=>window.dispatchEvent(new Event('mr-startup-modal-change')),{flush:'sync'});
const STARTUP_SEEN_KEY='mrrobot_startup_last_seen_version';
const introWelcomeFeatures=[{key:'reports',icon:'📄'},{key:'analytics',icon:'📊'},{key:'integrations',icon:'🔌'}];
const INTRO_TRANSLATIONS={
 pl:{welcomeEyebrow:'WITAJ W MR. ROBOT',welcomeTitle:'Witaj!',welcomeSubtitle:'Narzędzia do analizy i obsługi raportów magazynowych w jednym miejscu.',reportsTitle:'Przetwarzaj raporty',reportsDesc:'Importuj pliki Excel i przygotowuj wyniki do dalszej pracy.',analyticsTitle:'Analizuj dane',analyticsDesc:'Korzystaj z KPI, audytów i analiz procesów magazynowych.',integrationsTitle:'Łącz narzędzia',integrationsDesc:'OpenReports Bridge pomaga pobierać raporty WMS, gdy go zainstalujesz.',start:'Rozpocznij',welcomeFootnote:'To okno pojawia się tylko przy pierwszym uruchomieniu.',updateEyebrow:'MR. ROBOT · AKTUALIZACJA',updateTitle:'Mr. Robot został zaktualizowany!',updateSubtitle:'Wersja',details:'Zobacz więcej',continue:'Kontynuuj',updateFootnote:'Wiadomość wyświetla się raz po każdej aktualizacji.',close:'Zamknij',new:'Nowość',fix:'Poprawka',improve:'Ulepszenie'},
 ru:{welcomeEyebrow:'ДОБРО ПОЖАЛОВАТЬ В MR. ROBOT',welcomeTitle:'Добро пожаловать!',welcomeSubtitle:'Инструменты для складской аналитики и отчётов в одном приложении.',reportsTitle:'Обрабатывай отчёты',reportsDesc:'Импортируй Excel-файлы и получай готовые результаты.',analyticsTitle:'Анализируй данные',analyticsDesc:'Работай с KPI, аудитами и анализом складских процессов.',integrationsTitle:'Подключай инструменты',integrationsDesc:'OpenReports Bridge помогает получать отчёты WMS после установки.',start:'Начать работу',welcomeFootnote:'Это окно появляется только при первом запуске.',updateEyebrow:'MR. ROBOT · ОБНОВЛЕНИЕ',updateTitle:'Mr. Robot обновлён!',updateSubtitle:'Версия',details:'Подробнее',continue:'Продолжить',updateFootnote:'Показывается один раз после каждого обновления.',close:'Закрыть',new:'Новое',fix:'Исправление',improve:'Улучшение'},
 en:{welcomeEyebrow:'WELCOME TO MR. ROBOT',welcomeTitle:'Welcome!',welcomeSubtitle:'Warehouse analytics and reporting tools in one app.',reportsTitle:'Process reports',reportsDesc:'Import Excel files and prepare results for your workflow.',analyticsTitle:'Analyze data',analyticsDesc:'Explore KPIs, audits and warehouse processes.',integrationsTitle:'Connect tools',integrationsDesc:'OpenReports Bridge can retrieve WMS reports after installation.',start:'Get started',welcomeFootnote:'This screen appears only on your first launch.',updateEyebrow:'MR. ROBOT · UPDATE',updateTitle:'Mr. Robot has been updated!',updateSubtitle:'Version',details:'What’s new',continue:'Continue',updateFootnote:'Shown once after each update.',close:'Close',new:'New',fix:'Fix',improve:'Improvement'},
 uk:{welcomeEyebrow:'ВІТАЄМО В MR. ROBOT',welcomeTitle:'Вітаємо!',welcomeSubtitle:'Інструменти для складської аналітики та звітів в одному застосунку.',reportsTitle:'Обробляй звіти',reportsDesc:'Імпортуй файли Excel та отримуй готові результати.',analyticsTitle:'Аналізуй дані',analyticsDesc:'Працюй з KPI, аудитами та аналізом складських процесів.',integrationsTitle:'Підключай інструменти',integrationsDesc:'OpenReports Bridge допомагає отримувати звіти WMS після встановлення.',start:'Почати роботу',welcomeFootnote:'Це вікно з’являється лише під час першого запуску.',updateEyebrow:'MR. ROBOT · ОНОВЛЕННЯ',updateTitle:'Mr. Robot оновлено!',updateSubtitle:'Версія',details:'Що нового',continue:'Продовжити',updateFootnote:'Показується один раз після кожного оновлення.',close:'Закрити',new:'Нове',fix:'Виправлення',improve:'Покращення'}
};
function introT(key){return (INTRO_TRANSLATIONS[uiLanguage.value]||INTRO_TRANSLATIONS.pl)[key]||key;}

const rsView=ref('cards');const mpView=ref('cards');
const rsBasesOpen=ref(false);
watch([view,rsView],()=>{rsBasesOpen.value=false;});
window.addEventListener('keydown',e=>{if(e.key==='Escape')rsBasesOpen.value=false;});
// All legacy transient messages go to the central, per-profile inbox.
let appNoticeSink=null;
function showToast(msg,level,code,report){return appNoticeSink?.(msg,level,report?.module||view.value,code,report);}

// Silent only for successful automatic startup restores. Manual imports and errors remain visible.
function mrLoadSuccess(event,msg,report){if(!event?.__mrSilentRestore)showToast(msg,'success',report?.operation||'IMPORTED',report);}
watch(view,(v)=>{if(v==='hub'){rsView.value='cards';mpView.value='cards';}});
const changelogAll=CHANGELOG_ALL;const moduleLabels=MODULE_LABELS;
// Release notifications are per browser and per version, not per download/date.
const CHANGELOG_READ_KEY='mrrobot_changelog_lastRead';
const changelogLastRead=ref('');
const changelogReadReady=ref(false);
const newlyViewedChangelog=ref([]);
const clKey=entry=>entry.date+' '+entry.version;
function clVersion(value){
 const match=String(value||'').trim().match(/^(?:\d{4}-\d{2}-\d{2}\s+)?v?(\d+(?:\.\d+){1,5})$/);
 if(!match)return null;
 const parts=match[1].split('.').map(Number);
 while(parts.length>2&&parts[parts.length-1]===0)parts.pop();
 return parts;
}
function clCompare(a,b){
 const aa=clVersion(a),bb=clVersion(b);
 if(!aa||!bb)return aa?1:bb?-1:0;
 for(let i=0;i<Math.max(aa.length,bb.length);i++){
  const diff=(aa[i]||0)-(bb[i]||0);if(diff)return Math.sign(diff);
 }
 return 0;
}
const latestChangelog=changelogAll.reduce((a,b)=>!a||clCompare(b.version,a.version)>0?b:a,null);
const clModule=ref(''),clKind=ref(''),clExpanded=ref({});
const clModuleOptions=clModuleKeys(changelogAll);
const clFiltered=computed(()=>clFilterEntries(changelogAll,clModule.value,clKind.value));
const clTotal=computed(()=>clFiltered.value.reduce((sum,entry)=>sum+entry.matched.length,0));
const clActiveFilter=computed(()=>Boolean(clModule.value||clKind.value));
function clIsOpen(entry){return clExpanded.value[entry.version]??(clActiveFilter.value||entry.version===latestChangelog?.version);}
function clToggle(entry){clExpanded.value={...clExpanded.value,[entry.version]:!clIsOpen(entry)};}
function clReset(){clModule.value='';clKind.value='';clExpanded.value={};}
watch([clModule,clKind],()=>{clExpanded.value={};});
watch(view,()=>clReset());
const clWords={
 allModules:['Wszystkie moduły','Все модули','All modules','Усі модулі'],
 allTypes:['Wszystkie typy','Все типы','All types','Усі типи'],
 module:['Moduł','Модуль','Module','Модуль'],type:['Typ zmiany','Тип изменения','Change type','Тип зміни'],
 reset:['Wyczyść filtry','Сбросить фильтры','Clear filters','Скинути фільтри'],
 results:['Zmiany','Изменения','Changes','Зміни'],versions:['Wersje','Версии','Versions','Версії'],
 empty:['Brak zmian dla wybranych filtrów.','Нет изменений по выбранным фильтрам.','No changes match these filters.','Немає змін за вибраними фільтрами.'],
 latest:['Najnowsza wersja','Последняя версия','Latest version','Остання версія'],
 before:['Przed','До','Before','До'],after:['Po','После','After','Після'],
 illustration:['Schemat zmiany','Схема изменения','Illustrative comparison','Схема зміни'],
 details:['Szczegóły','Подробнее','Details','Докладніше'],
 new:['Nowe','Новое','New','Нове'],upd:['Ulepszenia','Улучшения','Improvements','Покращення'],fix:['Poprawki','Исправления','Fixes','Виправлення'],
 list:['Pełna lista zmian','Сплошной список изменений','Full list of changes','Суцільний список змін'],
 filter:['Filtry i pasujące wpisy','Фильтры и подходящие записи','Filters and matching entries','Фільтри й відповідні записи'],
 system:['System','Система','System','Система'],docs:['Dokumentacja','Документация','Documentation','Документація'],
 ui:['Interfejs','Интерфейс','Interface','Інтерфейс'],inne:['Inne','Другое','Other','Інше']
};
function clWord(key){return clWords[key]?.[Math.max(0,['pl','ru','en','uk'].indexOf(uiLanguage.value))]||key;}
function clLabel(key){return ['ui','inne','system','docs'].includes(key)?clWord(key):(moduleLabels[key]?.label||key);}
function clChip(key){const m=moduleLabels[key]||moduleLabels.ui;return {background:m.color,color:m.fg};}
function clPreview(version,index){return CHANGELOG_PRESENTATION[version+':'+index]||null;}
function clPreviewSide(preview,side){return preview?.[side]?.[uiLanguage.value]||preview?.[side]?.pl||[];}
function clText(change){return (change.textI18n&&change.textI18n[uiLanguage.value])||tr(change.text||'');}
function clPlain(change){return String(clText(change)).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();}
function clHeading(change,version,index){
 const head=change.headingI18n?.[uiLanguage.value]||change.headingI18n?.pl||clPreviewSide(clPreview(version,index),'after')[0];
 if(head)return head;
 const plain=clPlain(change);if(plain.length<=100)return '';
 const lead=plain.match(/^(.{12,95}?)(?:[.!?](?=\s)|[;:](?=\s)| — )/);
 if(lead&&lead[1].length>=18)return lead[1]+'…';
 const clipped=plain.slice(0,98).replace(/\s+\S*$/,'').trim();return (clipped||plain.slice(0,98))+'…';
}


const startupChanges=computed(()=>{const items=latestChangelog?.changes||[];const priority=items.find(c=>c.startupHighlight);return priority?[...items.filter(c=>c!==priority).slice(0,2),priority]:items.slice(0,3);});
// Settings preview: favor feature highlights from different modules plus a fix.
function settingsReleaseHighlights(entry){
 const changes=Array.isArray(entry?.changes)?entry.changes:[];
 const selected=[],modules=new Set();
 const pick=(type,limit)=>{for(const change of changes){
  if(selected.length>=limit)break;
  if(change?.type===type&&!modules.has(change.module)&&!selected.includes(change)){selected.push(change);modules.add(change.module);}
 }};
 pick('new',2);pick('fix',3);pick('upd',3);pick('new',3);
 for(const change of changes){if(selected.length>=3)break;if(change&&!selected.includes(change))selected.push(change);}
 return selected;
}

function introChangeLabel(change){return change.headingI18n?.[uiLanguage.value]||change.headingI18n?.pl||introT(change.type==='new'?'new':change.type==='fix'?'fix':'improve')+' · '+tr((moduleLabels[change.module]||moduleLabels.hub).label);}
function introChangeSummary(change){
 const original=(change.textI18n&&change.textI18n[uiLanguage.value])||tr(change.text||'');
 const plain=String(original).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
 return plain.length>185?plain.slice(0,182).trimEnd()+'…':plain;
}
function startupStorageGet(key){try{return localStorage.getItem(key);}catch(e){return null;}}
function startupStorageSet(key,value){try{localStorage.setItem(key,value);}catch(e){}}
// Keep the existing welcome flag: established users must not see onboarding again.
if(!startupStorageGet('mrrobot_welcomed'))startupPanel.value='welcome';
else if(latestChangelog && startupStorageGet(STARTUP_SEEN_KEY)!==latestChangelog.version)startupPanel.value='update';
function dismissStartup(){
 const type=startupPanel.value;startupPanel.value='';
 if(type==='welcome')startupStorageSet('mrrobot_welcomed','1');
 if(latestChangelog)startupStorageSet(STARTUP_SEEN_KEY,latestChangelog.version);
}
function openStartupChangelog(){dismissStartup();view.value='changelog';window.scrollTo(0,0);}
const personal=window.MRPersonal.create({reactive,watch,nextTick:Vue.nextTick,language:uiLanguage,onEntry:()=>{if(startupPanel.value==='welcome')dismissStartup();},onNotice:showToast});
// Optional team tools. Never share file contents or inspect local work data.
const team=window.MRTeamAdmin?.create({reactive,connect:()=>personal.cloud?.obsadaConnection(),
 identity:()=>personal.cloud?.selected&&!personal.gate?personal.cloud.profile?.id||'':'',
 language:()=>uiLanguage.value,module:()=>view.value,visible:()=>document.visibilityState!=='hidden',
 adminOpen:()=>view.value==='settings'&&settingsSection.value==='admin',confirm:message=>window.confirm(message),notice:(id,message)=>{const key='mr_team_presence_notice_v2:'+id;let seen=false;try{seen=localStorage.getItem(key)==='1';}catch{}if(!seen){if(!showToast(message,'info','INFO'))window.alert(message);try{localStorage.setItem(key,'1');}catch{}}}})||{s:reactive({id:'',owner:false,people:[]}),syncIdentity(){},reset(){},refresh(){return Promise.resolve(false);},t:k=>k};
const teamPeers=computed(()=>team.s.people.filter(p=>p.id!==team.s.id));
const teamOnline=computed(()=>teamPeers.value.filter(p=>p.online));
const teamHere=computed(()=>teamOnline.value.filter(p=>p.module===view.value).slice(0,3));
const teamMenu=ref(false);
const teamSortedPeers=computed(()=>[...teamPeers.value].sort((a,b)=>Number(b.online)-Number(a.online)||(Date.parse(b.seen_at)||0)-(Date.parse(a.seen_at)||0)||team.name(a).localeCompare(team.name(b))));
function toggleTeamMenu(){
 if(!team.s.id)return;
 personal.menu=false;
 teamMenu.value=!teamMenu.value;
 if(teamMenu.value&&!team.s.loading&&!team.s.busy)void (team.refreshIfStale?.()||team.refresh());
}
function closeTeamMenu(focus=false){
 if(!teamMenu.value)return;
 teamMenu.value=false;
 if(focus)Vue.nextTick(()=>document.getElementById('mr-team-trigger')?.focus());
}
document.addEventListener('pointerdown',e=>{if(teamMenu.value&&!e.target.closest?.('#mr-team-trigger,#mr-team-popover'))closeTeamMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&teamMenu.value){e.preventDefault();closeTeamMenu(true);}});
watch(()=>[team.s.id,personal.gate,personal.cloud?.open,view.value],()=>closeTeamMenu(),{flush:'sync'});
watch(()=>personal.menu,open=>{if(open)closeTeamMenu();},{flush:'sync'});

let teamRefreshTimer=null;
function refreshTeamSoon(){clearTimeout(teamRefreshTimer);teamRefreshTimer=setTimeout(()=>void team.refresh(),150);}
watch(()=>[personal.cloud?.selected,personal.activeId,personal.gate],()=>{team.syncIdentity();refreshTeamSoon();},{flush:'sync',immediate:true});
watch([view,()=>view.value==='settings'&&settingsSection.value==='admin'],()=>{team.syncIdentity();refreshTeamSoon();},{flush:'sync'});
setInterval(()=>{if(team.s.id&&document.visibilityState!=='hidden')void team.refresh();},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')refreshTeamSoon();});
window.addEventListener('online',refreshTeamSoon);
window.addEventListener('offline',()=>{team.reset(team.s.id);team.s.error=true;});


let changelogDb=null,changelogDbRead=false,changelogViewed=false,storedChangelogRead='';
function clStored(storage){
 try{const value=storage().getItem(CHANGELOG_READ_KEY);return clVersion(value)?value:'';}catch(e){return '';}
}
for(const storage of [()=>window.localStorage,()=>window.sessionStorage]){
 const value=clStored(storage);
 if(value&&(!storedChangelogRead||clCompare(value,storedChangelogRead)>0))storedChangelogRead=value;
}
function saveChangelogRead(){
 let value=changelogLastRead.value;if(!clVersion(value))return;
 for(const storage of [()=>window.localStorage,()=>window.sessionStorage]){
  const saved=clStored(storage);if(saved&&clCompare(saved,value)>0)value=saved;
 }
 if(clCompare(value,changelogLastRead.value)>0){changelogLastRead.value=value;storedChangelogRead=value;}
 for(const storage of [()=>window.localStorage,()=>window.sessionStorage]){
  try{storage().setItem(CHANGELOG_READ_KEY,value);}catch(e){}
 }
 if(changelogDb&&changelogDbRead){
  try{
   const store=changelogDb.transaction('settings','readwrite').objectStore('settings');
   const read=store.get('changelog-last-read');
   read.onsuccess=()=>{
    const newest=clCompare(read.result,value)>0?read.result:value;
    store.put(newest,'changelog-last-read');
    if(clCompare(newest,changelogLastRead.value)>0){
     changelogLastRead.value=newest;storedChangelogRead=newest;
     for(const storage of [()=>window.localStorage,()=>window.sessionStorage]){
      try{storage().setItem(CHANGELOG_READ_KEY,newest);}catch(e){}
     }
    }
   };
  }catch(e){}
 }
}
function finishChangelogRead(value,persist=true){
 if(clVersion(value)&&(!storedChangelogRead||clCompare(value,storedChangelogRead)>0))storedChangelogRead=value;
 if(!changelogViewed){
  // A genuinely first visit starts quietly; old releases are not notifications.
  changelogLastRead.value=storedChangelogRead||(latestChangelog?clKey(latestChangelog):'');
 }else if(clCompare(storedChangelogRead,changelogLastRead.value)>0)changelogLastRead.value=storedChangelogRead;
 changelogReadReady.value=true;
 if(persist)saveChangelogRead();
}
// Prevent blocked storage from leaving the notification in a loading state.
const changelogLoadTimer=setTimeout(()=>finishChangelogRead('',false),1200);
try{
 const request=indexedDB.open('mrrobot-preferences',1);
 request.onupgradeneeded=()=>{
  if(!request.result.objectStoreNames.contains('settings'))request.result.createObjectStore('settings');
 };
 request.onsuccess=()=>{
  changelogDb=request.result;
  changelogDb.onversionchange=()=>{changelogDb.close();changelogDb=null;};
  try{
   const read=changelogDb.transaction('settings').objectStore('settings').get('changelog-last-read');
   read.onsuccess=()=>{clearTimeout(changelogLoadTimer);changelogDbRead=true;finishChangelogRead(read.result);};
   read.onerror=()=>{clearTimeout(changelogLoadTimer);changelogDbRead=true;finishChangelogRead('');};
  }catch(e){clearTimeout(changelogLoadTimer);finishChangelogRead('');}
 };
 request.onerror=request.onblocked=()=>{clearTimeout(changelogLoadTimer);finishChangelogRead('');};
}catch(e){clearTimeout(changelogLoadTimer);finishChangelogRead('');}
function isUnreadChangelog(entry){
 return changelogReadReady.value&&!!clVersion(changelogLastRead.value)&&clCompare(entry.version,changelogLastRead.value)>0;
}
const unreadChangelogCount=computed(()=>changelogAll.filter(isUnreadChangelog).length);
const hasUnreadChangelog=computed(()=>unreadChangelogCount.value>0);
function isChangelogEntryNew(entry){
 const version=clVersion(entry.version);
 return !!version&&newlyViewedChangelog.value.includes(version.join('.'));
}
function markChangelogRead(){
 newlyViewedChangelog.value=changelogAll.filter(isUnreadChangelog).map(entry=>clVersion(entry.version).join('.'));
 if(!latestChangelog)return;
 changelogViewed=true;
 if(clCompare(latestChangelog.version,changelogLastRead.value)>=0)changelogLastRead.value=clKey(latestChangelog);
 storedChangelogRead=changelogLastRead.value;
 changelogReadReady.value=true;
 saveChangelogRead();
}
watch(view,(value)=>{
 if(value==='changelog')markChangelogRead();
 else newlyViewedChangelog.value=[];
});
window.addEventListener('storage',event=>{
 if(event.key!==CHANGELOG_READ_KEY||!clVersion(event.newValue))return;
 if(clCompare(event.newValue,changelogLastRead.value)>0){
  changelogLastRead.value=event.newValue;storedChangelogRead=event.newValue;changelogReadReady.value=true;
 }
});

const DEFAULT_NORM_AUDYT=360,DEFAULT_NORM_SCALANIE=130,DEFAULT_NORM_ROZK=90,DEFAULT_NORM_NV=600;
const SHIFT_DEFS=[{key:'AB',label:'A/B'},{key:'CD',label:'C/D'}];const allShiftKeys=SHIFT_DEFS.map(s=>s.key);
const GROUP_DEFS=[{key:'mohito',label:'MOHITO',shortLabel:'MOHITO',badgeClass:'mohito'},{key:'sinsay',label:'SINSAY',shortLabel:'SINSAY',badgeClass:'sinsay'},{key:'spm',label:'SPM',shortLabel:'SPM',badgeClass:'spm'},{key:'spd',label:'SPD',shortLabel:'SPD',badgeClass:'spd'},{key:'lpp',label:'LPP',shortLabel:'LPP',badgeClass:'lpp'},{key:'inne',label:'Inne',shortLabel:'INNE',badgeClass:'inne'}];
const allGroupKeys=GROUP_DEFS.map(g=>g.key);
function kpiGroupByKey(k){return GROUP_DEFS.find(g=>g.key===k)||GROUP_DEFS[GROUP_DEFS.length-1];}
const kpiStatusFilters=[{value:'all',label:'Wszyscy'},{value:'above',label:'✓ W normie'},{value:'below',label:'▼ Poniżej'}];
const kpiSortOptions=[{value:'perHour',label:'Szt./h'},{value:'items',label:'Sztuki'},{value:'time',label:'Czas'},{value:'login',label:'Login'}];
const STAGE_LABELS={read:'Czytanie pliku…',excel:'Parsowanie Excel…',parse:'Przetwarzanie wierszy…'};
const KPI_TABS=['audit','scalanie','rozkładanie','nadwe','vas','decoversell','pracownicy','stats'];
const KPI_PROCESSES=KPI_TABS.slice(0,6);
const kpiTab=ref((()=>{try{const v=localStorage.getItem('mrrobot.kpi.tab.v1');return KPI_TABS.includes(v)?v:'audit';}catch(_){return 'audit';}})()),kpiStatsTab=ref('audit'),kpiTopCountNorm=ref(3),kpiTopCountItems=ref(3);
// Presentation date for KPI reports. Does not filter or recalculate any loaded data.
const kpiReportDate=ref((()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})());
function kpiReportDateLabel(){const s=String(kpiReportDate.value||'');const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);if(!m)return '';const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]);const d=new Date(year,month-1,day);if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return '';return `${m[3]}.${m[2]}.${m[1]}`;}

const kpiAudit=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys]});
Object.defineProperty(kpiAudit,'loaded',{get(){return this.records.length>0;}});
const kpiScalanie=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys]});
Object.defineProperty(kpiScalanie,'loaded',{get(){return this.records.length>0;}});
const kpiRozk=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys],selectedRodzaje:['SCAL','RSORT','Zwroty']});
Object.defineProperty(kpiRozk,'loaded',{get(){return this.records.length>0;}});
const kpiNv=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys]});
Object.defineProperty(kpiNv,'loaded',{get(){return this.records.length>0;}});
const kpiDec=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys]});
Object.defineProperty(kpiDec,'loaded',{get(){return !!this.fileName;}});
// Shared report: split exactly once per changed source array (never on every getter access).
const kpiNvPartition=computed(()=>{const NADWE=[],VAS=[];for(const r of kpiNv.records){if(r.rodzaj==='NADWE')NADWE.push(r);else if(r.rodzaj==='VAS')VAS.push(r);}return {NADWE:markRaw(NADWE),VAS:markRaw(VAS)};});
function kpiNvView(kind){return reactive({get records(){return kpiNvPartition.value[kind];},get loaded(){return kpiNv.loaded;},statusFilter:'all',sortBy:'perHour',sortDir:'desc',selectedGroups:[],selectedFirmy:[],selectedProcesy:[],selectedBrands:[],selectedShifts:[...allShiftKeys]});}
const kpiNadwe=kpiNvView('NADWE'),kpiVas=kpiNvView('VAS');
const kpiBasesOpen=ref(false);
watch(kpiTab,(v,prev)=>{kpiBasesOpen.value=false;if(v==='stats'){if(KPI_PROCESSES.includes(prev)&&kpiTabLoaded(prev))kpiStatsTab.value=prev;else if(!kpiTabLoaded(kpiStatsTab.value))kpiStatsTab.value=KPI_PROCESSES.find(kpiTabLoaded)||kpiStatsTab.value;}try{localStorage.setItem('mrrobot.kpi.tab.v1',v);}catch(_){}});
watch(view,()=>{kpiBasesOpen.value=false;});
window.addEventListener('keydown',e=>{if(e.key==='Escape')kpiBasesOpen.value=false;});
function kpiTabLabel(key){return ({audit:tr(38),scalanie:tr(39),'rozkładanie':tr(40),nadwe:'NADWE',vas:'VAS',decoversell:'Dec Oversell',pracownicy:eMsg('Pracownicy','Сотрудники','Employees','Працівники'),stats:tr(115)})[key]||key;}
function kpiTabLoaded(key){return ({audit:kpiAudit,scalanie:kpiScalanie,'rozkładanie':kpiRozk,nadwe:kpiNadwe,vas:kpiVas,decoversell:kpiDec})[key]?.records.length>0;}

// Personal KPI thresholds persist independently of report files and are local to this browser.
const KPI_NORM_PREF_KEY='mrrobot.kpi.norm-thresholds.v1';
function kpiStoredNorms(){
 try{
  const value=JSON.parse(window.localStorage.getItem(KPI_NORM_PREF_KEY)||'null');
  return value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 }catch(_){return {};}
}
const kpiSavedNorms=kpiStoredNorms();
function kpiNormOrDefault(key,fallback){
 const raw=kpiSavedNorms[key];
 if(raw===null||raw===undefined||raw==='')return fallback;
 const n=Number(raw);
 return Number.isFinite(n)&&n>=0&&n<=10000000?n:fallback;
}
const kpiNormThreshold=ref(kpiNormOrDefault('audit',DEFAULT_NORM_AUDYT)),kpiScalanieNormThreshold=ref(kpiNormOrDefault('scalanie',DEFAULT_NORM_SCALANIE)),kpiRozkNormThreshold=ref(kpiNormOrDefault('rozk',DEFAULT_NORM_ROZK)),kpiNvNormThreshold=ref(kpiNormOrDefault('nv',DEFAULT_NORM_NV));
watch([kpiNormThreshold,kpiScalanieNormThreshold,kpiRozkNormThreshold,kpiNvNormThreshold],values=>{
 // Ignore interim/invalid number-input values rather than overwriting saved preferences.
 const normValues=values.map(v=>(v===''||v===null||v===undefined)?NaN:Number(v));
 if(normValues.some(n=>!Number.isFinite(n)||n<0||n>10000000))return;
 try{window.localStorage.setItem(KPI_NORM_PREF_KEY,JSON.stringify({audit:normValues[0],scalanie:normValues[1],rozk:normValues[2],nv:normValues[3]}));}catch(_){/* In private browsing the norms remain usable until reload. */}
});
// New threshold preferences are separate; an existing shared NV threshold initializes both views.
const KPI_EXTRA_NORMS='mrrobot.kpi.extra-norm-thresholds.v1';
let extraNorms={};try{extraNorms=JSON.parse(localStorage.getItem(KPI_EXTRA_NORMS)||'{}')||{};}catch(_){}
const extraNorm=(k,f)=>{const v=extraNorms[k];return v!==undefined&&v!==null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):f;};
const kpiNadweNormThreshold=ref(extraNorm('nadwe',kpiNvNormThreshold.value)),kpiVasNormThreshold=ref(extraNorm('vas',kpiNvNormThreshold.value)),kpiDecNormThreshold=ref(extraNorm('dec',250));
watch([kpiNadweNormThreshold,kpiVasNormThreshold,kpiDecNormThreshold],v=>{if(v.some(x=>x===''||x==null||!Number.isFinite(Number(x))||Number(x)<0||Number(x)>10000000))return;try{localStorage.setItem(KPI_EXTRA_NORMS,JSON.stringify({nadwe:Number(v[0]),vas:Number(v[1]),dec:Number(v[2])}));}catch(_){}});
const kpiHasSelection=computed(()=>true);const kpiAuditFilterActive=computed(()=>kpiAudit.selectedBrands.length>0||kpiAudit.selectedFirmy.length>0||kpiAudit.selectedProcesy.length>0||kpiAudit.selectedShifts.length!==allShiftKeys.length);
const kpiHasScalanieSelection=computed(()=>true);const kpiScalanieFilterActive=computed(()=>kpiScalanie.selectedBrands.length>0||kpiScalanie.selectedFirmy.length>0||kpiScalanie.selectedProcesy.length>0||kpiScalanie.selectedShifts.length!==allShiftKeys.length);
const kpiHasRozkSelection=computed(()=>true);const kpiRozkFilterActive=computed(()=>kpiRozk.selectedBrands.length>0||kpiRozk.selectedFirmy.length>0||kpiRozk.selectedProcesy.length>0||kpiRozk.selectedShifts.length!==allShiftKeys.length||!ROZK_RODZAJE.every(k=>kpiRozk.selectedRodzaje.includes(k)));
const kpiHasNvSelection=computed(()=>true);const kpiNvFilterActive=computed(()=>kpiNv.selectedBrands.length>0||kpiNv.selectedFirmy.length>0||kpiNv.selectedProcesy.length>0||kpiNv.selectedShifts.length!==allShiftKeys.length);
const kpiIsAllGroupsActive=computed(()=>kpiAudit.selectedGroups.length===allGroupKeys.length);
const kpiIsAllScalanieGroupsActive=computed(()=>kpiScalanie.selectedGroups.length===allGroupKeys.length);
const kpiIsAllRozkGroupsActive=computed(()=>kpiRozk.selectedGroups.length===allGroupKeys.length);
const kpiIsAllNvGroupsActive=computed(()=>kpiNv.selectedGroups.length===allGroupKeys.length);
const kpiIsAllShiftsActive=computed(()=>kpiAudit.selectedShifts.length===allShiftKeys.length);
const kpiIsAllScalanieShiftsActive=computed(()=>kpiScalanie.selectedShifts.length===allShiftKeys.length);
const kpiIsAllRozkShiftsActive=computed(()=>kpiRozk.selectedShifts.length===allShiftKeys.length);
const kpiIsAllNvShiftsActive=computed(()=>kpiNv.selectedShifts.length===allShiftKeys.length);
function toggleInArray(arr,key){if(arr.includes(key))return arr.filter(k=>k!==key);return [...arr,key];}
function toggleAllInArray(arr,allKeys){if(arr.length===allKeys.length)return [];return [...allKeys];}
function kpiToggleGroup(k){kpiAudit.selectedGroups=toggleInArray(kpiAudit.selectedGroups,k);}
function kpiSelectAllGroups(){kpiAudit.selectedGroups=toggleAllInArray(kpiAudit.selectedGroups,allGroupKeys);}
function kpiToggleShift(k){kpiAudit.selectedShifts=toggleInArray(kpiAudit.selectedShifts,k);}
function kpiSelectAllShifts(){kpiAudit.selectedShifts=toggleAllInArray(kpiAudit.selectedShifts,allShiftKeys);}
function kpiClearSelection(){kpiAudit.selectedGroups=[];kpiAudit.selectedShifts=[...allShiftKeys];kpiAudit.selectedFirmy=[];kpiAudit.selectedProcesy=[];kpiAudit.selectedBrands=[];}
function kpiToggleScalanieGroup(k){kpiScalanie.selectedGroups=toggleInArray(kpiScalanie.selectedGroups,k);}
function kpiSelectAllScalanieGroups(){kpiScalanie.selectedGroups=toggleAllInArray(kpiScalanie.selectedGroups,allGroupKeys);}
function kpiToggleScalanieShift(k){kpiScalanie.selectedShifts=toggleInArray(kpiScalanie.selectedShifts,k);}
function kpiSelectAllScalanieShifts(){kpiScalanie.selectedShifts=toggleAllInArray(kpiScalanie.selectedShifts,allShiftKeys);}
function kpiClearScalanieSelection(){kpiScalanie.selectedGroups=[];kpiScalanie.selectedShifts=[...allShiftKeys];kpiScalanie.selectedFirmy=[];kpiScalanie.selectedProcesy=[];kpiScalanie.selectedBrands=[];}
function kpiToggleRozkGroup(k){kpiRozk.selectedGroups=toggleInArray(kpiRozk.selectedGroups,k);}
const ROZK_RODZAJE=['SCAL','RSORT','Zwroty'];const kpiRozkRodzajKeys=ROZK_RODZAJE;const rozkKey=r=>r.rodzaj==null?'SCAL':r.rodzaj;function kpiToggleRozkRodzaj(k){const cur=kpiRozk.selectedRodzaje;if(cur.length===ROZK_RODZAJE.length){kpiRozk.selectedRodzaje=[k];return;}let next=cur.includes(k)?cur.filter(x=>x!==k):[...cur,k];if(!next.length)next=[...ROZK_RODZAJE];kpiRozk.selectedRodzaje=ROZK_RODZAJE.filter(x=>next.includes(x));}function kpiSelectAllRozkRodzaje(){kpiRozk.selectedRodzaje=[...ROZK_RODZAJE];}
function kpiSelectAllRozkGroups(){kpiRozk.selectedGroups=toggleAllInArray(kpiRozk.selectedGroups,allGroupKeys);}
function kpiToggleRozkShift(k){kpiRozk.selectedShifts=toggleInArray(kpiRozk.selectedShifts,k);}
function kpiSelectAllRozkShifts(){kpiRozk.selectedShifts=toggleAllInArray(kpiRozk.selectedShifts,allShiftKeys);}
function kpiClearRozkSelection(){kpiRozk.selectedGroups=[];kpiRozk.selectedShifts=[...allShiftKeys];kpiRozk.selectedFirmy=[];kpiRozk.selectedProcesy=[];kpiRozk.selectedBrands=[];kpiRozk.selectedRodzaje=[...ROZK_RODZAJE];}
function kpiToggleNvGroup(k){kpiNv.selectedGroups=toggleInArray(kpiNv.selectedGroups,k);}
function kpiSelectAllNvGroups(){kpiNv.selectedGroups=toggleAllInArray(kpiNv.selectedGroups,allGroupKeys);}
function kpiToggleNvShift(k){kpiNv.selectedShifts=toggleInArray(kpiNv.selectedShifts,k);}
function kpiSelectAllNvShifts(){kpiNv.selectedShifts=toggleAllInArray(kpiNv.selectedShifts,allShiftKeys);}
function kpiClearNvSelection(){kpiNv.selectedGroups=[];kpiNv.selectedShifts=[...allShiftKeys];kpiNv.selectedFirmy=[];kpiNv.selectedProcesy=[];kpiNv.selectedBrands=[];}
function availableGroupsFor(records){const c={};for(const r of records)c[r.group]=(c[r.group]||0)+1;return GROUP_DEFS.filter(g=>(c[g.key]||0)>0).map(g=>({...g,count:c[g.key]||0}));}
function availableShiftsFor(records){const c={};for(const r of records)c[r.shift]=(c[r.shift]||0)+1;return SHIFT_DEFS.filter(s=>(c[s.key]||0)>0).map(s=>({...s,count:c[s.key]||0}));}
const kpiAvailableGroups=computed(()=>availableGroupsFor(kpiAudit.records));
const kpiAvailableScalanieGroups=computed(()=>availableGroupsFor(kpiScalanie.records));
const kpiAvailableRozkGroups=computed(()=>availableGroupsFor(kpiRozk.records));
const kpiAvailableNvGroups=computed(()=>availableGroupsFor(kpiNv.records));
const kpiAvailableShifts=computed(()=>availableShiftsFor(kpiAudit.records));
const kpiAvailableScalanieShifts=computed(()=>availableShiftsFor(kpiScalanie.records));
const kpiAvailableRozkShifts=computed(()=>availableShiftsFor(kpiRozk.records));
const kpiAvailableNvShifts=computed(()=>availableShiftsFor(kpiNv.records));
const ATTR_NONE='__brak__';
function attrOptions(records,field,keep){const c={};for(const r of records){const k=r[field]||ATTR_NONE;c[k]=(c[k]||0)+1;}for(const k of (keep||[]))if(!(k in c))c[k]=0;return Object.keys(c).sort((a,b)=>a===ATTR_NONE?1:b===ATTR_NONE?-1:a.localeCompare(b,'pl')).map(k=>({key:k,label:k===ATTR_NONE?'Brak w grafiku':k,count:c[k]}));}
function filterByAttr(records,firmy,procesy){if(!firmy.length&&!procesy.length)return records;const F=new Set(firmy),P=new Set(procesy);return records.filter(r=>(!F.size||F.has(r.firma||ATTR_NONE))&&(!P.size||P.has(r.proces||ATTR_NONE)));}
function attrLabel(k){return k===ATTR_NONE?'Brak w grafiku':k;}
function attrSummary(mod){let t='';if(mod.selectedFirmy.length)t+=' · Agencja: '+mod.selectedFirmy.map(attrLabel).join(', ');if(mod.selectedProcesy.length)t+=' · Proces: '+mod.selectedProcesy.map(attrLabel).join(', ');return t;}
function kpiToggleAttr(mod,field,k){const p=field==='firma'?'selectedFirmy':'selectedProcesy';mod[p]=toggleInArray(mod[p],k);}
function kpiClearAttr(mod,field){mod[field==='firma'?'selectedFirmy':'selectedProcesy']=[];}
function makeAttrOpts(mod){return {firma:computed(()=>attrOptions(filterByGroup(mod.records,mod.selectedGroups,mod.selectedShifts),'firma',mod.selectedFirmy)),proces:computed(()=>attrOptions(filterByAttr(filterByGroup(mod.records,mod.selectedGroups,mod.selectedShifts),mod.selectedFirmy,[]),'proces',mod.selectedProcesy))};}
const kpiAttrOpts=reactive({audit:makeAttrOpts(kpiAudit),scalanie:makeAttrOpts(kpiScalanie),rozk:makeAttrOpts(kpiRozk),nv:makeAttrOpts(kpiNv),nadwe:makeAttrOpts(kpiNadwe),vas:makeAttrOpts(kpiVas),dec:makeAttrOpts(kpiDec)});
const KPI_SHIFT_AB_SET=new Set(SHIFT_AB),KPI_SHIFT_CD_SET=new Set(SHIFT_CD);
// Employee identity rules for KPI reports. SPD123 maps to PD123 only if the exact SPD record does not exist.
function kpiIdentity(login){
 const id=String(login??'').trim().toUpperCase().replace(/\s+/g,'');
 const canonical=/^SPD\d+$/.test(id)?'PD'+id.slice(3):(/^S36\d+$/.test(id)?id.slice(1):id);
 // 36 is a complete, globally unique employee number, NOT an alias for PM.
 // Its brand comes from whichever roster actually contains that exact number.
 const is36=/^36\d+$/.test(canonical);
 const brand=/^(?:SPM|PM)\d+$/.test(id)||is36&&pracownicyMohito.byLogin.has(canonical)?'MOHITO':'SINSAY';
 return {id,brand,canonical};
}
function kpiRosterPerson(login){return pracownicyKpiLookup(login);}
function kpiFilterBrand(rows,chosen){if(!chosen.length)return rows;const allowed=new Set(chosen);return rows.filter(r=>allowed.has(kpiIdentity(r.login).brand));}
function kpiToggleBrand(mod,brand){mod.selectedBrands=toggleInArray(mod.selectedBrands,brand);}
// Vue tracks the source report and roster dependencies; cache per report, not per render.
const kpiBrandOptionCache=new WeakMap();
function kpiBrandOptions(mod){let cached=kpiBrandOptionCache.get(mod);if(!cached){cached=computed(()=>{const counts={MOHITO:0,SINSAY:0};for(const r of mod.records)counts[kpiIdentity(r.login).brand]++;return [{key:'MOHITO',count:counts.MOHITO},{key:'SINSAY',count:counts.SINSAY}];});kpiBrandOptionCache.set(mod,cached);}return cached.value;}
function kpiEnrichRecords(records){return records.map(r=>{const identity=kpiIdentity(r.login);const p=pracownicyKpiLookup(r.login);const fb=KPI_SHIFT_AB_SET.has(r.login)?'AB':(KPI_SHIFT_CD_SET.has(r.login)?'CD':null);return {...r,brand:identity.brand,firma:(p&&p.firma)||null,proces:(p&&p.proces)||null,shift:(p&&p.shift)||fb};});}
function kpiReapplyPracownicy(){for(const mod of [kpiAudit,kpiScalanie,kpiRozk,kpiNv,kpiDec]){if(!mod.records.length)continue;mod.records=markRaw(kpiEnrichRecords(mod.records));mod.selectedFirmy=[];mod.selectedProcesy=[];}for(const mod of [kpiNadwe,kpiVas]){mod.selectedFirmy=[];mod.selectedProcesy=[];}}
function filterByGroup(records,groups,shifts){if(shifts.length===allShiftKeys.length)return records;const selS=new Set(shifts);return records.filter(r=>r.shift&&selS.has(r.shift));}
const kpiAuditFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiAudit.records,kpiAudit.selectedGroups,kpiAudit.selectedShifts),kpiAudit.selectedFirmy,kpiAudit.selectedProcesy),kpiAudit.selectedBrands));
const kpiScalanieFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiScalanie.records,kpiScalanie.selectedGroups,kpiScalanie.selectedShifts),kpiScalanie.selectedFirmy,kpiScalanie.selectedProcesy),kpiScalanie.selectedBrands));
const kpiRozkBaseFiltered=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiRozk.records,kpiRozk.selectedGroups,kpiRozk.selectedShifts),kpiRozk.selectedFirmy,kpiRozk.selectedProcesy),kpiRozk.selectedBrands));const kpiRozkRodzajCounts=computed(()=>{const c={all:0,SCAL:0,RSORT:0,Zwroty:0};for(const r of kpiRozkBaseFiltered.value){const k=rozkKey(r);if(k in c){c[k]++;c.all++;}}return c;});const kpiIsAllRozkRodzajeActive=computed(()=>ROZK_RODZAJE.every(k=>kpiRozk.selectedRodzaje.includes(k)));const kpiRozkFilteredByGroup=computed(()=>{const base=kpiRozkBaseFiltered.value;if(kpiIsAllRozkRodzajeActive.value)return base;const sel=new Set(kpiRozk.selectedRodzaje);return base.filter(r=>sel.has(rozkKey(r)));});const kpiNvFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiNv.records,kpiNv.selectedGroups,kpiNv.selectedShifts),kpiNv.selectedFirmy,kpiNv.selectedProcesy),kpiNv.selectedBrands));
const kpiAuditActiveGroupSummary=computed(()=>attrSummary(kpiAudit).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiScalanieActiveGroupSummary=computed(()=>attrSummary(kpiScalanie).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiRozkActiveGroupSummary=computed(()=>attrSummary(kpiRozk).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiNvActiveGroupSummary=computed(()=>attrSummary(kpiNv).replace(/^ · /,'')||'wszyscy pracownicy');
function calcStats(records,normThreshold){if(!records.length)return {above:0,below:0,efficiency:0,avg:0,median:0,totalItems:0,totalTime:0};const ph=records.map(r=>r.perHour);const ti=records.reduce((s,r)=>s+r.items,0);const tt=records.reduce((s,r)=>s+r.time,0);const above=records.filter(r=>r.perHour>=normThreshold).length;return {above,below:records.length-above,efficiency:records.length?(above/records.length)*100:0,avg:ph.reduce((a,b)=>a+b,0)/ph.length,median:median(ph),totalItems:ti,totalTime:tt};}
const kpiStatsAudit=computed(()=>calcStats(kpiAuditFilteredByGroup.value,kpiNormThreshold.value));
const kpiStatsScalanie=computed(()=>calcStats(kpiScalanieFilteredByGroup.value,kpiScalanieNormThreshold.value));
const kpiStatsRozk=computed(()=>calcStats(kpiRozkFilteredByGroup.value,kpiRozkNormThreshold.value));
const kpiStatsNv=computed(()=>calcStats(kpiNvFilteredByGroup.value,kpiNvNormThreshold.value));
const kpiNvFilteredNadwe=computed(()=>kpiNvFilteredByGroup.value.filter(r=>r.rodzaj==='NADWE'));
const kpiNvFilteredVas=computed(()=>kpiNvFilteredByGroup.value.filter(r=>r.rodzaj==='VAS'));
const kpiStatsNadwe=computed(()=>calcStats(kpiNadweFilteredByGroup.value,kpiNadweNormThreshold.value));
const kpiStatsVas=computed(()=>calcStats(kpiVasFilteredByGroup.value,kpiVasNormThreshold.value));
function calcTopByNorm(records,count){if(!records.length)return {best:[],worst:[],bestAvg:0,worstAvg:0};const n=Math.min(count,records.length);const sorted=[...records].sort((a,b)=>b.perHour-a.perHour);const best=sorted.slice(0,n);const worst=[...sorted].reverse().slice(0,n);return {best,worst,bestAvg:(best.reduce((s,r)=>s+r.perHour,0)/best.length).toFixed(0),worstAvg:(worst.reduce((s,r)=>s+r.perHour,0)/worst.length).toFixed(0)};}
function calcTopByItems(records,count){if(!records.length)return {best:[],worst:[],bestAvg:0,worstAvg:0};const n=Math.min(count,records.length);const sorted=[...records].sort((a,b)=>b.items-a.items);const best=sorted.slice(0,n);const worst=[...sorted].reverse().slice(0,n);return {best,worst,bestAvg:Math.round(best.reduce((s,r)=>s+r.items,0)/best.length).toLocaleString('pl-PL'),worstAvg:Math.round(worst.reduce((s,r)=>s+r.items,0)/worst.length).toLocaleString('pl-PL')};}
const kpiTopByNorm=computed(()=>calcTopByNorm(kpiAuditFilteredByGroup.value,kpiTopCountNorm.value));
const kpiTopByItems=computed(()=>calcTopByItems(kpiAuditFilteredByGroup.value,kpiTopCountItems.value));
const kpiScalanieTopByNorm=computed(()=>calcTopByNorm(kpiScalanieFilteredByGroup.value,kpiTopCountNorm.value));
const kpiScalanieTopByItems=computed(()=>calcTopByItems(kpiScalanieFilteredByGroup.value,kpiTopCountItems.value));
const kpiRozkTopByNorm=computed(()=>calcTopByNorm(kpiRozkFilteredByGroup.value,kpiTopCountNorm.value));
const kpiRozkTopByItems=computed(()=>calcTopByItems(kpiRozkFilteredByGroup.value,kpiTopCountItems.value));
const kpiNadweTopByNorm=computed(()=>calcTopByNorm(kpiNadweFilteredByGroup.value,kpiTopCountNorm.value));
const kpiNadweTopByItems=computed(()=>calcTopByItems(kpiNadweFilteredByGroup.value,kpiTopCountItems.value));
const kpiVasTopByNorm=computed(()=>calcTopByNorm(kpiVasFilteredByGroup.value,kpiTopCountNorm.value));
const kpiVasTopByItems=computed(()=>calcTopByItems(kpiVasFilteredByGroup.value,kpiTopCountItems.value));
function filterAndSort(records,statusFilter,normThreshold,sortBy,sortDir){let arr=records;if(statusFilter==='above')arr=arr.filter(r=>r.perHour>=normThreshold);else if(statusFilter==='below')arr=arr.filter(r=>r.perHour<normThreshold);const dir=sortDir==='asc'?1:-1;return [...arr].sort((a,b)=>{if(sortBy==='login')return a.login.localeCompare(b.login)*dir;return (a[sortBy]-b[sortBy])*dir;});}
const kpiAuditFiltered=computed(()=>filterAndSort(kpiAuditFilteredByGroup.value,kpiAudit.statusFilter,kpiNormThreshold.value,kpiAudit.sortBy,kpiAudit.sortDir));
const kpiScalanieFiltered=computed(()=>filterAndSort(kpiScalanieFilteredByGroup.value,kpiScalanie.statusFilter,kpiScalanieNormThreshold.value,kpiScalanie.sortBy,kpiScalanie.sortDir));
const kpiRozkFiltered=computed(()=>filterAndSort(kpiRozkFilteredByGroup.value,kpiRozk.statusFilter,kpiRozkNormThreshold.value,kpiRozk.sortBy,kpiRozk.sortDir));
const kpiNvFiltered=computed(()=>filterAndSort(kpiNvFilteredByGroup.value,kpiNv.statusFilter,kpiNvNormThreshold.value,kpiNv.sortBy,kpiNv.sortDir));
const kpiIsBelow=r=>r.perHour<kpiNormThreshold.value;
const kpiIsScalanieBelow=r=>r.perHour<kpiScalanieNormThreshold.value;
const kpiIsRozkBelow=r=>r.perHour<kpiRozkNormThreshold.value;
const kpiIsNvBelow=r=>r.perHour<kpiNvNormThreshold.value;

const kpiHasNadweSelection=computed(()=>true);
const kpiNadweFilterActive=computed(()=>kpiNadwe.selectedBrands.length>0||kpiNadwe.selectedFirmy.length>0||kpiNadwe.selectedProcesy.length>0||kpiNadwe.selectedShifts.length!==allShiftKeys.length);
const kpiIsAllNadweShiftsActive=computed(()=>kpiNadwe.selectedShifts.length===allShiftKeys.length);
const kpiAvailableNadweShifts=computed(()=>availableShiftsFor(kpiNadwe.records));
function kpiClearNadweSelection(){kpiNadwe.selectedGroups=[];kpiNadwe.selectedShifts=[...allShiftKeys];kpiNadwe.selectedFirmy=[];kpiNadwe.selectedProcesy=[];kpiNadwe.selectedBrands=[];}
function kpiToggleNadweShift(k){kpiNadwe.selectedShifts=toggleInArray(kpiNadwe.selectedShifts,k);}
function kpiSelectAllNadweShifts(){kpiNadwe.selectedShifts=toggleAllInArray(kpiNadwe.selectedShifts,allShiftKeys);}
const kpiNadweFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiNadwe.records,kpiNadwe.selectedGroups,kpiNadwe.selectedShifts),kpiNadwe.selectedFirmy,kpiNadwe.selectedProcesy),kpiNadwe.selectedBrands));
const kpiNadweActiveGroupSummary=computed(()=>attrSummary(kpiNadwe).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiNadweFiltered=computed(()=>filterAndSort(kpiNadweFilteredByGroup.value,kpiNadwe.statusFilter,kpiNadweNormThreshold.value,kpiNadwe.sortBy,kpiNadwe.sortDir));
const kpiIsNadweBelow=r=>r.perHour!==null&&r.perHour<kpiNadweNormThreshold.value;

const kpiHasVasSelection=computed(()=>true);
const kpiVasFilterActive=computed(()=>kpiVas.selectedBrands.length>0||kpiVas.selectedFirmy.length>0||kpiVas.selectedProcesy.length>0||kpiVas.selectedShifts.length!==allShiftKeys.length);
const kpiIsAllVasShiftsActive=computed(()=>kpiVas.selectedShifts.length===allShiftKeys.length);
const kpiAvailableVasShifts=computed(()=>availableShiftsFor(kpiVas.records));
function kpiClearVasSelection(){kpiVas.selectedGroups=[];kpiVas.selectedShifts=[...allShiftKeys];kpiVas.selectedFirmy=[];kpiVas.selectedProcesy=[];kpiVas.selectedBrands=[];}
function kpiToggleVasShift(k){kpiVas.selectedShifts=toggleInArray(kpiVas.selectedShifts,k);}
function kpiSelectAllVasShifts(){kpiVas.selectedShifts=toggleAllInArray(kpiVas.selectedShifts,allShiftKeys);}
const kpiVasFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiVas.records,kpiVas.selectedGroups,kpiVas.selectedShifts),kpiVas.selectedFirmy,kpiVas.selectedProcesy),kpiVas.selectedBrands));
const kpiVasActiveGroupSummary=computed(()=>attrSummary(kpiVas).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiVasFiltered=computed(()=>filterAndSort(kpiVasFilteredByGroup.value,kpiVas.statusFilter,kpiVasNormThreshold.value,kpiVas.sortBy,kpiVas.sortDir));
const kpiIsVasBelow=r=>r.perHour!==null&&r.perHour<kpiVasNormThreshold.value;

const kpiHasDecSelection=computed(()=>true);
const kpiDecFilterActive=computed(()=>kpiDec.selectedBrands.length>0||kpiDec.selectedFirmy.length>0||kpiDec.selectedProcesy.length>0||kpiDec.selectedShifts.length!==allShiftKeys.length);
const kpiIsAllDecShiftsActive=computed(()=>kpiDec.selectedShifts.length===allShiftKeys.length);
const kpiAvailableDecShifts=computed(()=>availableShiftsFor(kpiDec.records));
function kpiClearDecSelection(){kpiDec.selectedGroups=[];kpiDec.selectedShifts=[...allShiftKeys];kpiDec.selectedFirmy=[];kpiDec.selectedProcesy=[];kpiDec.selectedBrands=[];}
function kpiToggleDecShift(k){kpiDec.selectedShifts=toggleInArray(kpiDec.selectedShifts,k);}
function kpiSelectAllDecShifts(){kpiDec.selectedShifts=toggleAllInArray(kpiDec.selectedShifts,allShiftKeys);}
const kpiDecFilteredByGroup=computed(()=>kpiFilterBrand(filterByAttr(filterByGroup(kpiDec.records,kpiDec.selectedGroups,kpiDec.selectedShifts),kpiDec.selectedFirmy,kpiDec.selectedProcesy),kpiDec.selectedBrands));
const kpiDecActiveGroupSummary=computed(()=>attrSummary(kpiDec).replace(/^ · /,'')||'wszyscy pracownicy');
const kpiDecFiltered=computed(()=>filterAndSort(kpiDecFilteredByGroup.value,kpiDec.statusFilter,kpiDecNormThreshold.value,kpiDec.sortBy,kpiDec.sortDir).filter(r=>r.perHour!==null||kpiDec.statusFilter==='all'));
const kpiIsDecBelow=r=>r.perHour!==null&&r.perHour<kpiDecNormThreshold.value;

const kpiStatsDec=computed(()=>{const rows=kpiDecFilteredByGroup.value,stats=calcStats(rows.filter(r=>r.perHour!==null),kpiDecNormThreshold.value);return {...stats,totalItems:rows.reduce((s,r)=>s+r.items,0),totalTime:rows.reduce((s,r)=>s+r.time,0)};});
const kpiDecTopByNorm=computed(()=>calcTopByNorm(kpiDecFilteredByGroup.value.filter(r=>r.perHour!==null),kpiTopCountNorm.value));
const kpiDecTopByItems=computed(()=>calcTopByItems(kpiDecFilteredByGroup.value,kpiTopCountItems.value));
const kpiDecPeriod=computed(()=>kpiDec.records[0]?.period||{from:'',to:''});

function kpiResetNvViews(){for(const mod of [kpiNadwe,kpiVas]){mod.statusFilter='all';mod.sortBy='perHour';mod.sortDir='desc';}kpiClearNadweSelection();kpiClearVasSelection();}
function kpiOnDecFile(e){const f=e.target.files[0];if(!f||kpiDec.loading)return;kpiDec.loading=true;kpiProcessFile(f,'DEC_OVERSELL',kpiDec,records=>{kpiDec.records=markRaw(kpiEnrichRecords(records));kpiDec.fileName=f.name;kpiDec.loading=false;kpiDec.statusFilter='all';kpiClearDecSelection();mrLoadSuccess(e,'Dec Oversell: '+records.length,{module:'kpi',target:'kpi-dec',name:'Dec Oversell',file:f.name,metrics:{records:records.length}});});}
function kpiOnDecDrop(e){kpiDec.drag=false;const f=e.dataTransfer.files[0];if(f)kpiOnDecFile({target:{files:[f]}});}
function kpiResetDec(){kpiDec.records=[];kpiDec.fileName='';kpiDec.savedAt='';kpiDec.statusFilter='all';kpiClearDecSelection();}
function kpiExportExtra(kind,rows,norm){
 if(!rows.length)return;
 const data=[['USER LOGIN','GRUPA','ZMIANA','AGENCJA','PROCES','NUMBER OF ITEMS','TOTAL TIME IN PROCESS (H)','NUMBER OF ITEMS PER HOUR','STATUS','NORMA']];
 for(const r of rows)data.push([r.login,kpiGroupByKey(r.group).label,r.shift||'',r.firma||'',r.proces||'',r.items,r.time,r.perHour??'',r.perHour===null?'BRAK CZASU':r.perHour<norm?'PONIŻEJ NORMY':'OK',norm]);
 const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(data);XLSX.utils.book_append_sheet(wb,ws,kind);XLSX.writeFile(wb,'MrRobot_'+kind.replace(/ /g,'_')+'_Norms.xlsx');showToast('Wygenerowano plik','success','EXPORTED');
}
function kpiExportDec(){kpiExportExtra('Dec Oversell',kpiDecFiltered.value,kpiDecNormThreshold.value);}
function kpiExportNadwe(){kpiExportExtra('NADWE',kpiNadweFiltered.value,kpiNadweNormThreshold.value);}
function kpiExportVas(){kpiExportExtra('VAS',kpiVasFiltered.value,kpiVasNormThreshold.value);}
function kpiProcessFile(file,kind,mod,onDone){if(!file)return;const clearFailedDec=()=>{if(kind==='DEC_OVERSELL')delete mrPending.kpiDec;};mod.progress.percent=0;mod.progress.label=STAGE_LABELS.read;const reader=new FileReader();reader.onload=e=>{const buffer=e.target.result;const worker=createKpiWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=60+Math.floor(d.percent*0.35);mod.progress.percent=Math.min(pct,99);mod.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){mod.progress.percent=100;mod.progress.label='Gotowe';setTimeout(()=>{try{onDone(d.records);}catch(error){console.error('Mr. Robot: processing completed workbook failed',kind,error);clearFailedDec();mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd przetwarzania danych: '+(error?.message||'nieznany'),'error','UNKNOWN');}finally{mrRobotDisposeWorker(worker);}},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);clearFailedDec();mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot Worker error',err);mrRobotDisposeWorker(worker);clearFailedDec();mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};const pracownicyMap={};for(const[login,p]of pracownicy.byLogin){pracownicyMap[login]={firma:p.firma,proces:p.proces,shift:p.shift};}for(const [login,person] of pracownicy.byLogin){if(/^PD\d+$/.test(login)&&!pracownicyMap['S'+login])pracownicyMap['S'+login]={firma:person.firma,proces:person.proces,shift:person.shift};}
 // A MOHITO PM/SPM login may appear as PD in its roster. A 36 login
 // is a separate identifier and is mapped ONLY by its full, exact value.
 for(const [login,person] of pracownicyMohito.byLogin){
  const data={firma:person.firma,proces:person.proces,shift:person.shift};
  if(/^36\d+$/.test(login)){if(!pracownicyMap[login])pracownicyMap[login]=data;continue;}
  const number=String(login).match(/^(?:PD|PM|SPM)(\d+)$/)?.[1];
  if(!number)continue;
  for(const key of ['PM'+number,'SPM'+number])if(!pracownicyMap[key])pracownicyMap[key]=data;
 }
 worker.postMessage({buffer,kind,pracownicyMap});};reader.onerror=()=>{if(kind==='DEC_OVERSELL'){clearFailedDec();mod.loading=false;mod.progress.percent=0;mod.progress.label='';}showToast('Błąd czytania pliku','error','FILE_READ');};reader.readAsArrayBuffer(file);}
function kpiOnAuditFile(e){const f=e.target.files[0];if(!f)return;kpiAudit.loading=true;kpiProcessFile(f,'AUDYT',kpiAudit,records=>{kpiAudit.records=markRaw(records);kpiAudit.fileName=f.name;kpiAudit.loading=false;kpiAudit.selectedGroups=[];kpiAudit.selectedShifts=[...allShiftKeys];kpiAudit.selectedFirmy=[];kpiAudit.selectedProcesy=[];kpiAudit.selectedBrands=[];mrLoadSuccess(e,`Audyt: ${records.length} pracowników`,{module:'kpi',target:'kpi-audit',name:'Audyt',file:f.name,metrics:{records:records.length}});});}
function kpiOnAuditDrop(e){kpiAudit.drag=false;const f=e.dataTransfer.files[0];if(f)kpiOnAuditFile({target:{files:[f]}});}
function kpiResetAudit(){kpiAudit.records=[];kpiAudit.fileName='';kpiAudit.savedAt='';kpiAudit.statusFilter='all';kpiAudit.selectedGroups=[];kpiAudit.selectedShifts=[...allShiftKeys];kpiAudit.selectedFirmy=[];kpiAudit.selectedProcesy=[];kpiAudit.selectedBrands=[];}
function kpiOnScalanieFile(e){const f=e.target.files[0];if(!f)return;kpiScalanie.loading=true;kpiProcessFile(f,'SCALANIE',kpiScalanie,records=>{kpiScalanie.records=markRaw(records);kpiScalanie.fileName=f.name;kpiScalanie.loading=false;kpiScalanie.selectedGroups=[];kpiScalanie.selectedShifts=[...allShiftKeys];kpiScalanie.selectedFirmy=[];kpiScalanie.selectedProcesy=[];kpiScalanie.selectedBrands=[];mrLoadSuccess(e,`Scalanie: ${records.length}`,{module:'kpi',target:'kpi-scalanie',name:'Scalanie',file:f.name,metrics:{records:records.length}});});}
function kpiOnScalanieDrop(e){kpiScalanie.drag=false;const f=e.dataTransfer.files[0];if(f)kpiOnScalanieFile({target:{files:[f]}});}
function kpiResetScalanie(){kpiScalanie.records=[];kpiScalanie.fileName='';kpiScalanie.savedAt='';kpiScalanie.statusFilter='all';kpiScalanie.selectedGroups=[];kpiScalanie.selectedShifts=[...allShiftKeys];kpiScalanie.selectedFirmy=[];kpiScalanie.selectedProcesy=[];kpiScalanie.selectedBrands=[];}
function kpiOnRozkFile(e){const f=e.target.files[0];if(!f)return;kpiRozk.loading=true;kpiProcessFile(f,'ROZKŁADANIE',kpiRozk,records=>{kpiRozk.records=markRaw(records);kpiRozk.fileName=f.name;kpiRozk.loading=false;kpiRozk.selectedGroups=[];kpiRozk.selectedShifts=[...allShiftKeys];kpiRozk.selectedFirmy=[];kpiRozk.selectedProcesy=[];kpiRozk.selectedBrands=[];kpiRozk.selectedRodzaje=[...ROZK_RODZAJE];mrLoadSuccess(e,`Rozkładanie: ${records.length}`,{module:'kpi',target:'kpi-rozk',name:'Rozkładanie',file:f.name,metrics:{records:records.length}});});}
function kpiOnRozkDrop(e){kpiRozk.drag=false;const f=e.dataTransfer.files[0];if(f)kpiOnRozkFile({target:{files:[f]}});}
function kpiResetRozk(){kpiRozk.records=[];kpiRozk.fileName='';kpiRozk.savedAt='';kpiRozk.statusFilter='all';kpiRozk.selectedGroups=[];kpiRozk.selectedShifts=[...allShiftKeys];kpiRozk.selectedFirmy=[];kpiRozk.selectedProcesy=[];kpiRozk.selectedBrands=[];kpiRozk.selectedRodzaje=[...ROZK_RODZAJE];}
function kpiOnNvFile(e){const f=e.target.files[0];if(!f)return;kpiNv.loading=true;kpiProcessFile(f,'NADWE_VAS',kpiNv,records=>{kpiNv.records=markRaw(records);kpiResetNvViews();kpiNv.fileName=f.name;kpiNv.loading=false;kpiNv.selectedGroups=[];kpiNv.selectedShifts=[...allShiftKeys];kpiNv.selectedFirmy=[];kpiNv.selectedProcesy=[];kpiNv.selectedBrands=[];mrLoadSuccess(e,`NADWE/VAS: ${records.length}`,{module:'kpi',target:'kpi-nv',name:'NADWE / VAS',file:f.name,metrics:{nadwe:kpiNadwe.records.length,vas:kpiVas.records.length}});});}
function kpiOnNvDrop(e){kpiNv.drag=false;const f=e.dataTransfer.files[0];if(f)kpiOnNvFile({target:{files:[f]}});}
function kpiResetNv(){kpiResetNvViews();kpiNv.records=[];kpiNv.fileName='';kpiNv.savedAt='';kpiNv.statusFilter='all';kpiNv.selectedGroups=[];kpiNv.selectedShifts=[...allShiftKeys];kpiNv.selectedFirmy=[];kpiNv.selectedProcesy=[];kpiNv.selectedBrands=[];}
function kpiExportAudit(){if(!kpiAuditFiltered.value.length)return;const data=[['USER LOGIN','GRUPA','ZMIANA','AGENCJA','PROCES','NUMBER OF ITEMS','TOTAL TIME (H)','NUMBER OF ITEMS PER HOUR','INFO TIME','AUDIT PROCESS TIME','STATUS','NORMA']];for(const r of kpiAuditFiltered.value)data.push([r.login,kpiGroupByKey(r.group).label,r.shift,r.firma||'',r.proces||'',r.items,r.time,r.perHour,r.infoTime,r.auditTime,kpiIsBelow(r)?'PONIŻEJ NORMY':'OK',kpiNormThreshold.value]);const ws=XLSX.utils.aoa_to_sheet(data);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Audit Norms');XLSX.writeFile(wb,'MrRobot_Audit_Norms.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
function kpiExportScalanie(){if(!kpiScalanieFiltered.value.length)return;const data=[['USER LOGIN','GRUPA','ZMIANA','AGENCJA','PROCES','NUMBER OF ITEMS','TOTAL TIME IN PROCESS (H)','NUMBER OF ITEMS PER HOUR','STATUS','NORMA']];for(const r of kpiScalanieFiltered.value)data.push([r.login,kpiGroupByKey(r.group).label,r.shift,r.firma||'',r.proces||'',r.items,r.time,r.perHour,kpiIsScalanieBelow(r)?'PONIŻEJ NORMY':'OK',kpiScalanieNormThreshold.value]);const ws=XLSX.utils.aoa_to_sheet(data);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Scalanie Norms');XLSX.writeFile(wb,'MrRobot_Scalanie_Norms.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
function kpiExportRozk(){if(!kpiRozkFiltered.value.length)return;const data=[['USER LOGIN','GRUPA','ZMIANA','AGENCJA','PROCES','RODZAJ','NUMBER OF ITEMS','TOTAL TIME IN PROCESS (H)','NUMBER OF ITEMS PER HOUR','STATUS','NORMA']];for(const r of kpiRozkFiltered.value)data.push([r.login,kpiGroupByKey(r.group).label,r.shift,r.firma||'',r.proces||'',r.rodzaj||'SCAL',r.items,r.time,r.perHour,kpiIsRozkBelow(r)?'PONIŻEJ NORMY':'OK',kpiRozkNormThreshold.value]);const ws=XLSX.utils.aoa_to_sheet(data);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Rozkładanie Norms');XLSX.writeFile(wb,'MrRobot_Rozkladanie_Norms.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
function kpiNvColorFor(perHour,norm){const v=Number(perHour);const lo=Number(norm)||DEFAULT_NORM_NV,hi=lo+50;if(perHour===''||perHour===null||perHour===undefined)return null;if(isNaN(v)||v===0)return null;if(v>=lo&&v<=hi)return 'C6EFCE';const dist=v<lo?(lo-v):(v-hi);if(dist<=50)return 'D9EAD3';if(dist<=150)return 'FFF2CC';if(dist<=300)return 'FCE4D6';if(dist<=450)return 'F4CCCC';return 'E6B8B7';}
function kpiNvCellStyle(perHour,norm){const colorKey=kpiNvColorFor(perHour,norm);if(!colorKey)return {};const theme=({evergreen:'graphite',titan:'dark',cashmere:'ivory'}[currentTheme.value]||currentTheme.value||'light');const palettes={light:{C6EFCE:{backgroundColor:'#d8f3df',color:'#15603a'},D9EAD3:{backgroundColor:'#e2f2e6',color:'#1f6b44'},FFF2CC:{backgroundColor:'#fff2cf',color:'#8a5a00'},FCE4D6:{backgroundColor:'#fde6dc',color:'#9a4d24'},F4CCCC:{backgroundColor:'#f8d3d3',color:'#a23333'},E6B8B7:{backgroundColor:'#efc5ca',color:'#8f2333'}},ivory:{C6EFCE:{backgroundColor:'#d7eadc',color:'#23573d'},D9EAD3:{backgroundColor:'#dfede1',color:'#2b6346'},FFF2CC:{backgroundColor:'#f7ebc8',color:'#87630b'},FCE4D6:{backgroundColor:'#f5ddd1',color:'#8b5331'},F4CCCC:{backgroundColor:'#f1d1d0',color:'#8f3341'},E6B8B7:{backgroundColor:'#e7c3c7',color:'#7f2f3b'}},dark:{C6EFCE:{backgroundColor:'rgba(35,96,62,.92)',color:'#eafff1'},D9EAD3:{backgroundColor:'rgba(52,110,76,.9)',color:'#f2fff6'},FFF2CC:{backgroundColor:'rgba(113,90,31,.9)',color:'#fff6da'},FCE4D6:{backgroundColor:'rgba(117,73,45,.9)',color:'#fff0e5'},F4CCCC:{backgroundColor:'rgba(123,54,58,.9)',color:'#ffe7e8'},E6B8B7:{backgroundColor:'rgba(106,40,51,.92)',color:'#ffe6eb'}},graphite:{C6EFCE:{backgroundColor:'rgba(36,84,60,.94)',color:'#ecfff3'},D9EAD3:{backgroundColor:'rgba(47,96,70,.92)',color:'#effff4'},FFF2CC:{backgroundColor:'rgba(106,88,38,.92)',color:'#fff7dc'},FCE4D6:{backgroundColor:'rgba(108,71,49,.92)',color:'#fff0e8'},F4CCCC:{backgroundColor:'rgba(116,58,62,.94)',color:'#ffe8ea'},E6B8B7:{backgroundColor:'rgba(102,46,56,.96)',color:'#ffe5e9'}}};const tone=(palettes[theme]||palettes.light)[colorKey]||{};return {...tone,borderColor:'rgba(255,255,255,.08)',boxShadow:'inset 0 1px 0 rgba(255,255,255,.04)',fontWeight:'800'};}
const kpiNvCanExport=computed(()=>{const has=(rows,mod,norm)=>mod.statusFilter==='above'?rows.some(r=>r.perHour>=norm):mod.statusFilter==='below'?rows.some(r=>r.perHour<norm):rows.length>0;return has(kpiNadweFilteredByGroup.value,kpiNadwe,kpiNadweNormThreshold.value)||has(kpiVasFilteredByGroup.value,kpiVas,kpiVasNormThreshold.value);});
const kpiNvReportRows=computed(()=>{const byLogin=new Map();for(const r of [...kpiNadweFiltered.value,...kpiVasFiltered.value]){if(!byLogin.has(r.login))byLogin.set(r.login,{login:r.login,NADWE:null,VAS:null});byLogin.get(r.login)[r.rodzaj]=r;}return Array.from(byLogin.values());});
function kpiExportNv(){const reportRows=kpiNvReportRows.value;const now=new Date();const dd=String(now.getDate()).padStart(2,'0'),mm=String(now.getMonth()+1).padStart(2,'0'),yyyy=now.getFullYear(),hh=String(now.getHours()).padStart(2,'0'),mi=String(now.getMinutes()).padStart(2,'0'),ss=String(now.getSeconds()).padStart(2,'0');const dateStr=`${dd}.${mm}.${yyyy} ${hh}:${mi}:${ss}`;const wsData=[];wsData.push(['NADWE / VAS','','','','','','']);wsData.push(['Report wygenerowano:\n'+dateStr,'NUMBER OF ITEMS','','TOTAL TIME IN THE MASK [H]','','ITEMS PER HOUR','']);wsData.push(['USER LOGIN','NADWE','VAS','NADWE','VAS','NADWE','VAS']);for(const entry of reportRows){const n=entry.NADWE,v=entry.VAS;wsData.push([entry.login,n?n.items:'',v?v.items:'',n?n.time:'',v?v.time:'',n?n.perHour:'',v?v.perHour:'']);}const ws=XLSX.utils.aoa_to_sheet(wsData);ws['!cols']=[{wch:14},{wch:12},{wch:12},{wch:22},{wch:22},{wch:14},{wch:14}];ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:6}},{s:{r:1,c:1},e:{r:1,c:2}},{s:{r:1,c:3},e:{r:1,c:4}},{s:{r:1,c:5},e:{r:1,c:6}}];const nvBorder={style:'thin',color:{rgb:'BFBFBF'}};const nvBorderAll={top:nvBorder,bottom:nvBorder,left:nvBorder,right:nvBorder};for(let r=0;r<=2;r++)for(let c=0;c<=6;c++){const ref=XLSX.utils.encode_cell({r,c});if(!ws[ref])ws[ref]={t:'s',v:''};ws[ref].s={font:{name:'Calibri',sz:r===0?13:11,bold:true},fill:{fgColor:{rgb:'E6E6E6'}},alignment:{horizontal:'center',vertical:'center',wrapText:true},border:nvBorderAll};}for(let r=3;r<wsData.length;r++){for(let c=0;c<=6;c++){const ref=XLSX.utils.encode_cell({r,c});if(!ws[ref])continue;const st={font:{name:'Calibri',sz:11},alignment:{horizontal:c===0?'left':'center',vertical:'center'},border:nvBorderAll};if(c>=5){const col=kpiNvColorFor(ws[ref].v,c===5?kpiNadweNormThreshold.value:kpiVasNormThreshold.value);if(col)st.fill={fgColor:{rgb:col}};}ws[ref].s=st;}}const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'NADWE_VAS');XLSX.writeFile(wb,'NADWE_VAS_ECM_KPI_report.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
// All six KPI reports participate in the common statistics view. The lists are
// classified only by the configured threshold; employees are ordered by login.
const kpiStatsListLimit=ref(10);
const kpiHasAnyReport=computed(()=>kpiAudit.loaded||kpiScalanie.loaded||kpiRozk.loaded||kpiNv.loaded||kpiDec.loaded);
const kpiStatsView=computed(()=>{
 const sources={
  audit:[kpiAudit,kpiAuditFilteredByGroup,kpiNormThreshold,kpiAuditActiveGroupSummary],
  scalanie:[kpiScalanie,kpiScalanieFilteredByGroup,kpiScalanieNormThreshold,kpiScalanieActiveGroupSummary],
  'rozkładanie':[kpiRozk,kpiRozkFilteredByGroup,kpiRozkNormThreshold,kpiRozkActiveGroupSummary],
  nadwe:[kpiNadwe,kpiNadweFilteredByGroup,kpiNadweNormThreshold,kpiNadweActiveGroupSummary],
  vas:[kpiVas,kpiVasFilteredByGroup,kpiVasNormThreshold,kpiVasActiveGroupSummary],
  decoversell:[kpiDec,kpiDecFilteredByGroup,kpiDecNormThreshold,kpiDecActiveGroupSummary]
 };
 const [mod,filtered,threshold,summary]=sources[kpiStatsTab.value]||sources.audit;
 const rows=filtered.value,norm=threshold.value;
 const hasRate=r=>typeof r.perHour==='number'&&Number.isFinite(r.perHour);
 const rated=rows.filter(hasRate),unrated=rows.filter(r=>!hasRate(r));
 const order=rs=>[...rs].sort((a,b)=>String(a.login).localeCompare(String(b.login))||String(a.rodzaj||'').localeCompare(String(b.rodzaj||'')));
 const groups=[
  {key:'above',rows:order(rated.filter(r=>r.perHour>=norm))},
  {key:'below',rows:order(rated.filter(r=>r.perHour<norm))}
 ];
 if(unrated.length)groups.push({key:'unknown',rows:order(unrated)});
 const stats=calcStats(rated,norm);
 return {loaded:mod.loaded,rows,norm,summary:summary.value,groups,stats,rated:rated.length,
  employees:new Set(rows.map(r=>r.login)).size,
  totalItems:rows.reduce((sum,r)=>sum+r.items,0),totalTime:rows.reduce((sum,r)=>sum+r.time,0)};
});
function kpiStatsGroupLabel(key){return key==='above'?eMsg('W normie','В норме','At/above target','У нормі'):key==='below'?eMsg('Poniżej normy','Ниже нормы','Below target','Нижче норми'):eMsg('Brak czasu','Нет расчёта','No rate','Немає розрахунку');}
watch(kpiHasAnyReport,(loaded,previous)=>{if(loaded&&!previous&&kpiTab.value==='stats'&&!kpiTabLoaded(kpiStatsTab.value)){kpiStatsTab.value=KPI_PROCESSES.find(kpiTabLoaded)||(kpiDec.loaded?'decoversell':kpiStatsTab.value);}});
const kpiAnyLoaded=computed(()=>kpiAudit.records.length>0||kpiScalanie.records.length>0||kpiRozk.records.length>0||kpiNv.records.length>0||kpiDec.records.length>0);
const kpiCanGlobalExport=kpiAnyLoaded;
function kpiExportGlobalXlsx(){const sections=[];const add=(title,recs,norm,color)=>{if(recs.length)sections.push({title,records:recs,norm:Number(norm)||0,color});};add('AUDYT',kpiAuditFilteredByGroup.value,kpiNormThreshold.value,'475569');add('SCALANIE',kpiScalanieFilteredByGroup.value,kpiScalanieNormThreshold.value,'475569');for(const [kind,label] of [['SCAL','SCAL'],['RSORT','RSORT'],['Zwroty','ZWROTY']])add('ROZKŁADANIE · '+label,kpiRozkFilteredByGroup.value.filter(r=>rozkKey(r)===kind),kpiRozkNormThreshold.value,'475569');add('NADWE',kpiNadweFilteredByGroup.value,kpiNadweNormThreshold.value,'475569');add('VAS',kpiVasFilteredByGroup.value,kpiVasNormThreshold.value,'475569');add('DEC OVERSELL',kpiDecFilteredByGroup.value,kpiDecNormThreshold.value,'475569');if(!sections.length){showToast('Brak danych','warning','NO_DATA');return;}
const COLS=4;const now=new Date();const p2=n=>String(n).padStart(2,'0');const dateStr=`${p2(now.getDate())}.${p2(now.getMonth()+1)}.${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}`;
const reportDate=kpiReportDateLabel()||dateStr.slice(0,10);
const rows=[],styles=[],merges=[],heights=[];const blank=()=>Array(COLS).fill('');
const thin={style:'thin',color:{rgb:'BFBFBF'}};const borderAll={top:thin,bottom:thin,left:thin,right:thin};const font=(o={})=>({name:'Calibri',sz:11,...o});
const push=(row,rowStyles,h)=>{rows.push(row);styles.push(rowStyles);heights.push(h?{hpt:h}:{});};
push(['MR. ROBOT · KPI NORMS — RAPORT ZBIORCZY','','',''],Array(COLS).fill({font:font({sz:14,bold:true,color:{rgb:'FFFFFF'}}),fill:{fgColor:{rgb:'1E293B'}},alignment:{horizontal:'left',vertical:'center',indent:1}}),28);merges.push({s:{r:0,c:0},e:{r:0,c:COLS-1}});
push([`Data raportu: ${reportDate}   ·   Wygenerowano: ${dateStr}   ·   Sekcje: ${sections.map(s=>s.title).join(', ')}`,'','',''],Array(COLS).fill({font:font({sz:10,italic:true,color:{rgb:'475569'}}),fill:{fgColor:{rgb:'F1F5F9'}},alignment:{horizontal:'left',vertical:'center',indent:1}}),20);merges.push({s:{r:1,c:0},e:{r:1,c:COLS-1}});
for(const sec of sections){push(blank(),Array(COLS).fill({}),10);
const tr=rows.length;const below=sec.records.filter(r=>r.perHour!==null&&r.perHour<sec.norm).length;
push([`${sec.title}`,'',`NORMA: ${sec.norm} szt./h`,`Poniżej normy: ${below} / ${sec.records.length}`],[{font:font({sz:12,bold:true,color:{rgb:'FFFFFF'}}),fill:{fgColor:{rgb:sec.color}},alignment:{horizontal:'left',vertical:'center',indent:1},border:borderAll},{fill:{fgColor:{rgb:sec.color}},border:borderAll},{font:font({bold:true,color:{rgb:'FFFFFF'}}),fill:{fgColor:{rgb:sec.color}},alignment:{horizontal:'center',vertical:'center'},border:borderAll},{font:font({bold:true,color:{rgb:'FFFFFF'}}),fill:{fgColor:{rgb:sec.color}},alignment:{horizontal:'center',vertical:'center'},border:borderAll}],22);merges.push({s:{r:tr,c:0},e:{r:tr,c:1}});
push(['USER LOGIN','NUMBER OF ITEMS','TOTAL TIME IN THE PROCESS (A+I) (H)','NUMBER OF ITEMS PER HOUR'],Array(COLS).fill({font:font({bold:true,color:{rgb:'1E293B'}}),fill:{fgColor:{rgb:'E2E8F0'}},alignment:{horizontal:'center',vertical:'center',wrapText:true},border:borderAll}),30);
const sorted=[...sec.records].sort((a,b)=>b.perHour-a.perHour);
sorted.forEach((r,i)=>{const zebra=i%2?'F8FAFC':'FFFFFF';const isBelow=r.perHour!==null&&r.perHour<sec.norm;const base=(o={})=>({font:font(),fill:{fgColor:{rgb:zebra}},alignment:{horizontal:'center',vertical:'center'},border:borderAll,...o});
push([r.login,r.items,r.time,r.perHour??''],[base({font:font({bold:true}),alignment:{horizontal:'left',vertical:'center',indent:1}}),base({numFmt:'#,##0'}),base({numFmt:'0.00'}),base({numFmt:'0.00',font:font({bold:true,color:{rgb:r.perHour===null?'475569':isBelow?'9C0006':'006100'}}),fill:{fgColor:{rgb:r.perHour===null?'E2E8F0':isBelow?'FFC7CE':'C6EFCE'}}})]);});}
const ws=XLSX.utils.aoa_to_sheet(rows);
for(let r=0;r<rows.length;r++)for(let c=0;c<COLS;c++){const ref=XLSX.utils.encode_cell({r,c});if(!ws[ref])ws[ref]={t:'s',v:''};const st=styles[r][c];if(st&&Object.keys(st).length){const{numFmt,...rest}=st;ws[ref].s=rest;if(numFmt&&ws[ref].t==='n'){ws[ref].z=numFmt;ws[ref].s.numFmt=numFmt;}}}
ws['!cols']=[{wch:18},{wch:18},{wch:34},{wch:28}];ws['!rows']=heights;ws['!merges']=merges;

const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'RAPORT');XLSX.writeFile(wb,'MrRobot_Norms_Wszystko.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}

function kpiPrintGlobalReport(){
 const sections=[];
 const add=(title,records,norm)=>{if(records.length)sections.push({title,records:[...records].sort((a,b)=>b.perHour-a.perHour),norm:Number(norm)||0});};
 add('AUDYT',kpiAuditFilteredByGroup.value,kpiNormThreshold.value);
 add('SCALANIE',kpiScalanieFilteredByGroup.value,kpiScalanieNormThreshold.value);
 for(const [kind,label] of [['SCAL','SCAL'],['RSORT','RSORT'],['Zwroty','ZWROTY']])add('ROZKŁADANIE · '+label,kpiRozkFilteredByGroup.value.filter(r=>rozkKey(r)===kind),kpiRozkNormThreshold.value);
 add('NADWE',kpiNadweFilteredByGroup.value,kpiNadweNormThreshold.value);
 add('VAS',kpiVasFilteredByGroup.value,kpiVasNormThreshold.value);
 add('DEC OVERSELL',kpiDecFilteredByGroup.value,kpiDecNormThreshold.value);
 if(!sections.length){showToast('Brak danych','warning','NO_DATA');return false;}
 const popup=window.open('','_blank');
 if(!popup){showToast(({pl:'Zezwól na wyskakujące okna, aby wydrukować KPI.',ru:'Разреши всплывающие окна для печати KPI.',en:'Allow pop-ups to print KPI.',uk:'Дозвольте спливні вікна для друку KPI.'})[uiLanguage.value||'pl'],'warning','PRINT');return false;}
 const lang=uiLanguage.value||'pl';
 const txt=(pl,ru,en,uk)=>({pl,ru,en,uk}[lang]||pl);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=(x,d=0)=>{const n=Number(x);return Number.isFinite(n)?n.toLocaleString('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';};
 const day=kpiReportDateLabel()||(()=>{const now=new Date();const p2=n=>String(n).padStart(2,'0');return `${p2(now.getDate())}.${p2(now.getMonth()+1)}.${now.getFullYear()}`;})();
 const scoreTone=(value,norm)=>{
  if(value===null)return {bg:'#eef2f6',fg:'#22354a'};
  const v=Number(value), n=Number(norm)||0;
  if(!Number.isFinite(v))return {bg:'#eef2f6',fg:'#22354a'};
  if(n<=0)return {bg:'#dff4e6',fg:'#0f5b2e'};
  const ratio=Math.max(0,v/n);
  // Distinct, readable tones BELOW the threshold. Green is reserved for >= 100% of norm.
  // Interpolate within each below-norm band, without displaying percentages in the report.
  const stops=ratio<1
   ?[[0,[246,153,162]],[0.70,[247,164,170]],[0.80,[249,193,132]],[0.90,[250,224,146]],[0.999,[252,237,174]]]
   :[[1,[204,239,190]],[1.12,[170,228,157]],[1.30,[140,217,146]]];
  let i=0;
  while(i<stops.length-2 && ratio>stops[i+1][0]) i++;
  const [a,ca]=stops[i], [b,cb]=stops[i+1];
  const t=Math.max(0,Math.min(1,(ratio-a)/(b-a)));
  const rgb=ca.map((ch,k)=>Math.round(ch+(cb[k]-ch)*t));
  return {bg:`rgb(${rgb.join(',')})`,fg:'#203047'};
 };
 // Pagination is done before printing, not by shrinking the typography.
 // Each A4 landscape page has a repeated report header and complete table headers.
 // A process may continue on the next page, but rows are never dropped.
 const PAGE_BUDGET=26, HEADER_COST=3;
 const pages=[];
 let current=[],remaining=PAGE_BUDGET;
 const flush=()=>{if(current.length){pages.push(current);current=[];remaining=PAGE_BUDGET;}};
 for(const sec of sections){
  let offset=0;
  while(offset<sec.records.length){
   if(remaining<=HEADER_COST){flush();}
   const take=Math.min(sec.records.length-offset,remaining-HEADER_COST);
   if(take<=0){flush();continue;}
   current.push({sec,records:sec.records.slice(offset,offset+take),continued:offset>0});
   remaining-=take+HEADER_COST;
   offset+=take;
   if(offset<sec.records.length)flush();
  }
 }
 flush();
 const renderProcess=({sec,records,continued})=>{
  const good=sec.records.filter(r=>r.perHour!==null&&Number(r.perHour)>=sec.norm).length;
  const rows=records.map(r=>{
   const tone=scoreTone(r.perHour,sec.norm);
   return `<tr><td class="login">${esc(r.login)}</td><td>${fmt(r.items,0)}</td><td>${fmt(r.time,2)}</td><td class="score" style="background:${tone.bg};color:${tone.fg}">${r.perHour===null?'—':fmt(r.perHour,2)}</td></tr>`;
  }).join('');
  const title=sec.title+(continued?' · '+txt('ciąg dalszy','продолжение','continued','продовження'):'');
  return `<section class="process-card"><div class="process-summary"><div class="process-name">${esc(title)}</div><div class="process-meta"><span class="meta-chip"><span class="meta-icon">◎</span>${esc(txt('Norma','Норма','Target','Норма'))}: ${fmt(sec.norm,0)} szt./h</span><span class="meta-divider" aria-hidden="true"></span><span class="meta-chip"><span class="meta-icon">◌</span>${esc(txt('W normie','В норме','On target','У нормі'))}: ${good} / ${sec.records.length}</span></div></div><table><colgroup><col style="width:25%"><col style="width:18%"><col style="width:27%"><col style="width:30%"></colgroup><thead><tr><th>LOGIN</th><th>${esc(txt('LICZBA SZTUK','КОЛ-ВО ШТУК','NUMBER OF ITEMS','КІЛЬКІСТЬ ШТУК'))}</th><th>${esc(txt('CZAS W PROCESIE (h)','ВРЕМЯ В ПРОЦЕССЕ (ч)','TIME IN PROCESS (h)','ЧАС У ПРОЦЕСІ (г)'))}</th><th>KPI (szt./h)</th></tr></thead><tbody>${rows}</tbody></table></section>`;
 };
 const sectionsMeta=sections.map(s=>s.title).join(', ');
 const contentHtml=pages.map((page,index)=>`<main class="sheet"><header class="topbar"><div class="brandline"><div class="brandicon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1.1" fill="currentColor" stroke="none"/><rect x="10.5" y="7" width="3" height="11" rx="1.1" fill="currentColor" stroke="none"/><rect x="16" y="4" width="3" height="14" rx="1.1" fill="currentColor" stroke="none"/></svg></div><div class="brandtitle"><span class="main">INCYDENTY</span><span class="sep" aria-hidden="true"></span><span class="sub">RAPORT KPI</span></div></div><div class="topside"><div class="datechip">${day}</div><div class="sectionsmeta">${esc(txt('Sekcje','Разделы','Sections','Розділи'))}: ${esc(sectionsMeta)}</div></div></header><div class="sections-grid">${page.map(renderProcess).join('')}</div></main>`).join('');
 const html=`<!doctype html><html lang="${esc(lang)}"><head><meta charset="utf-8"><title>INCYDENTY · RAPORT KPI · ${day}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
 @page{size:A4 landscape;margin:12mm 14mm}
 *,*::before,*::after{box-sizing:border-box}
 html,body{margin:0;padding:0;background:#ffffff;color:#15263b;font-family:Inter,"Segoe UI",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 body{padding:0 14px 20px}
 .actions{max-width:281mm;margin:10px auto 8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font:13px "Segoe UI",Arial,sans-serif}
 .actions button{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1px solid #c4cfdb;padding:9px 16px;border-radius:999px;font:inherit;font-weight:700;cursor:pointer;color:#15263b}
 .warning{display:none;color:#a33238;line-height:1.4;font-size:12px}
 .sheet{position:relative;width:269mm;max-width:100%;height:186mm;margin:0 auto 9mm;overflow:hidden;background:#fff;border-radius:0;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}
 .topbar{display:flex;align-items:center;justify-content:space-between;gap:10mm;margin-bottom:3mm;padding:2.5mm 4mm;border-radius:6mm;background:linear-gradient(135deg,#0e2442 0%,#14355f 55%,#0d2748 100%);color:#fff}
 .brandline{display:flex;align-items:center;gap:4mm;min-width:0}
 .brandicon{width:12.5mm;height:12.5mm;border-radius:4mm;border:1px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);flex:0 0 auto}
 .brandicon svg{width:8.5mm;height:8.5mm}
 .brandtitle{display:flex;align-items:center;gap:4mm;min-width:0;flex-wrap:nowrap}
 .brandtitle .main{font-size:17pt;font-weight:900;letter-spacing:.02em;white-space:nowrap}
 .brandtitle .sep{width:.55mm;height:9.5mm;background:rgba(255,255,255,.72);border-radius:999px;flex:0 0 auto}
 .brandtitle .sub{font-size:14pt;font-weight:850;letter-spacing:.02em;white-space:nowrap}
 .topside{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:1.6mm;min-width:0}
 .datechip{display:inline-flex;align-items:center;gap:2.5mm;font-size:10.5pt;font-weight:850;white-space:nowrap}
 .datechip svg{width:5.2mm;height:5.2mm;flex:0 0 auto}
 .sectionsmeta{font-size:8.7pt;opacity:.96;line-height:1.2;max-width:92mm;overflow-wrap:anywhere}
 .sections-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:3mm;align-items:start}
 .process-column{display:flex;flex-direction:column;gap:3mm;min-width:0}
 .process-card{border:1px solid #c9d3de;border-radius:5mm;overflow:hidden;break-inside:avoid;page-break-inside:avoid;background:#fff}
 .process-summary{display:flex;align-items:center;justify-content:space-between;gap:4mm;padding:1mm 2mm 1mm 1.8mm;background:#f8fafc;border-bottom:1px solid #d9e2eb}
 .process-name{display:flex;align-items:center;min-width:43mm;max-width:54mm;padding:1.5mm 5.4mm;border-radius:3.4mm;background:linear-gradient(135deg,#102741 0%,#17365f 100%);color:#fff;font-size:12.2pt;font-weight:900;letter-spacing:.02em}
 .process-meta{display:flex;align-items:center;justify-content:flex-end;gap:3mm;flex:1;min-width:0;flex-wrap:nowrap}
 .meta-divider{width:.45mm;height:6mm;background:#c4ced8;border-radius:999px;flex:0 0 auto}
 .meta-chip{display:inline-flex;align-items:center;gap:1.4mm;font-size:9.2pt;font-weight:760;color:#14263d;white-space:nowrap}
 .meta-icon{font-size:10pt;line-height:1;opacity:.9}
 table{width:100%;border-collapse:collapse;table-layout:fixed}
 th{background:#f1f5f9;color:#17293e;font-weight:800;font-size:9.2pt;text-align:center;padding:1.3mm 1.2mm;border-bottom:1px solid #d9e2eb}
 td{font-size:10.3pt;line-height:1.2;padding:1.15mm 1.4mm;border-bottom:1px solid #e1e7ee;text-align:center;height:5.4mm;white-space:nowrap}
 tbody tr:nth-child(even){background:#f8fafc}
 tbody tr:last-child td{border-bottom:0}
 td.login{text-align:left;font-weight:850;padding-left:2.5mm;letter-spacing:.01em}
 td.score{font-weight:900}
 @media print{html,body{margin:0!important;padding:0!important;width:auto!important;min-width:0!important;height:auto!important;overflow:visible!important}.actions{display:none!important}.sheet{margin:0!important;padding:0!important;width:100%!important;max-width:100%!important;height:186mm!important;box-shadow:none!important;border:0!important;overflow:hidden!important;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}.sections-grid,.process-column{max-width:100%!important}}
 @media screen{.sheet{box-shadow:0 10px 34px rgba(22,40,63,.12);border:1px solid #e0e5eb}.actions{position:sticky;top:0;background:#fff;z-index:5;padding:5px 0}.page-count{color:#53677b;font-weight:700}}
 </style></head><body><div class="actions"><button id="print" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2v-2"/><path d="M6 14h12v7H6z"/></svg>${esc(txt('Drukuj / PDF','Печать / PDF','Print / PDF','Друк / PDF'))}</button><span class="page-count">${pages.length} × A4</span></div>${contentHtml}<script>document.getElementById('print').addEventListener('click',()=>window.print());</script></body></html>`;
 popup.document.open();popup.document.write(html);popup.document.close();popup.focus();return true;
}

// ==================== PRACOWNICY (Grafik.xlsx) ====================
const BUS_TO_SHIFT = { 'A':'AB', 'B':'AB', 'C':'CD', 'D':'CD', '1':'AB', '2':'CD' };

const pracownicy = reactive({
  records: [],
  resignations: [],
  byLogin: new Map(),
  fileName: '',
  savedAt: '',
  period: new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0'),
  saveFailed: false,
  drag: false,
  loading: false,
  progress: { percent: 0, label: '' },
  stats: {
    total: 0,          // unikalnych loginów
    rows: 0,           // wszystkich wierszy
    byFirma: {},       // { SYNAGO: 200, BISAR: 350, ... }
    byProces: {},      // { PICK: 100, KMW: 50, ... }
    byShift: {},       // { AB: 400, CD: 300 }
    bySheet: {}        // { 'UKR procesy': 430, ... }
  }
});
Object.defineProperty(pracownicy, 'loaded', { get() { return this.records.length > 0; } });
// v3.15.0: independent MOHITO roster, isolated from the SINSAY browser storage.
const pracownicyMohito = reactive({
 records:[], resignations:[], byLogin:new Map(), fileName:'', savedAt:'',saveFailed:false,
 drag:false,loading:false,progress:{percent:0,label:''},
 stats:{total:0,rows:0,byFirma:{},byProces:{},byShift:{},bySheet:{}}
});
Object.defineProperty(pracownicyMohito,'loaded',{get(){return this.records.length>0;}});
const anyPracownicyLoaded=computed(()=>pracownicy.loaded||pracownicyMohito.loaded);
// PM/SPM numbers in KPI are written as PD in MOHITO rosters.
// 36 is a complete independent identifier and must never be converted to PM or PD.
function pracownicyKpiLookup(login){
 const identity=kpiIdentity(login);
 if(/^36\d+$/.test(identity.canonical)){
  return pracownicyMohito.byLogin.get(identity.canonical)||pracownicy.byLogin.get(identity.canonical)||null;
 }
 if(identity.brand==='MOHITO'){
  const number=identity.id.match(/^(?:SPM|PM)(\d+)$/)?.[1];
  if(!number)return pracownicyMohito.byLogin.get(identity.id)||null;
  return pracownicyMohito.byLogin.get('PD'+number)||pracownicyMohito.byLogin.get(identity.id)||null;
 }
 return pracownicy.byLogin.get(identity.id)||(identity.canonical!==identity.id?pracownicy.byLogin.get(identity.canonical):null)||null;
}

function pracownicyRebuild(db=pracownicy) {
  // 1. Indeks: login → pracownik (priorytet wg sourceSheet)
  const SHEET_PRIORITY = {
    'BRYGADZISTA': 1,
    'DODATKOWE': 2,
    'SPM': 3,
    'PL': 4,
    'UKR procesy': 5
  };
  const map = new Map();
  for (const r of db.records) {
    const existing = map.get(r.login);
    if (!existing) {
      map.set(r.login, r);
    } else {
      const a = SHEET_PRIORITY[r.sourceSheet] ?? 99;
      const b = SHEET_PRIORITY[existing.sourceSheet] ?? 99;
      if (a < b) map.set(r.login, r);
    }
  }
  db.byLogin = map;
  
  // 2. Statystyki
  const byFirma = {}, byProces = {}, byShift = {}, bySheet = {};
  for (const r of db.records) {
    if (r.firma)  byFirma[r.firma]   = (byFirma[r.firma]   || 0) + 1;
    if (r.proces) byProces[r.proces] = (byProces[r.proces] || 0) + 1;
    if (r.shift)  byShift[r.shift]   = (byShift[r.shift]   || 0) + 1;
    if (r.sourceSheet) bySheet[r.sourceSheet] = (bySheet[r.sourceSheet] || 0) + 1;
  }
  db.stats = {
    total: map.size,
    rows: db.records.length,
    byFirma, byProces, byShift, bySheet
  };
}

function pracownicyProcessFile(file, brand='SINSAY') {
  const db = brand==='MOHITO'?pracownicyMohito:pracownicy;
  if (!file) return;
  db.loading = true;
  db.progress.percent = 0;
  db.progress.label = 'Czytanie pliku…';
  
  const reader = new FileReader();
  reader.onload = e => {
    const buffer = e.target.result;
    const worker = mrRobotMakeWorker(PRACOWNICY_WORKER_CODE);
    
    worker.onmessage = msg => {
      const d = msg.data;
      if (d.type === 'progress') {
        let pct = d.percent;
        if (d.stage === 'read') pct = 5;
        else if (d.stage === 'excel') pct = d.percent;
        else if (d.stage === 'parse') pct = 50 + Math.floor(d.percent * 0.45);
        db.progress.percent = Math.min(pct, 99);
        db.progress.label = d.stage === 'read' ? 'Czytanie pliku…'
          : d.stage === 'excel' ? 'Parsowanie Excel…'
          : 'Przetwarzanie arkuszy…';
      } else if (d.type === 'done') {
        db.progress.percent = 100;
        db.progress.label = 'Gotowe';
        setTimeout(() => {
         try{
          db.records = markRaw(d.records.map(r=>({...r,brand})));
          db.resignations = markRaw(brand==='SINSAY'?(d.resignations||[]):[]);
          db.fileName = file.name;
          pracownicyRebuild(db);
          kpiReapplyPracownicy();
          (brand==='MOHITO'?pracownicyMohitoSave:pracownicySave)();
          db.loading = false;
          mrRobotDisposeWorker(worker);
          showToast(`${brand}: ${db.stats.total} osób (${d.records.length} wierszy)`,'success','IMPORTED',{module:'kpi',target:'kpi-roster',name:brand,file:file.name,metrics:{employees:db.stats.total,companies:Object.keys(db.stats.byFirma).length,processes:Object.keys(db.stats.byProces).length}});
         }catch(error){console.error('Roster completion error',brand,error);db.loading=false;db.progress.percent=0;db.progress.label='';mrRobotDisposeWorker(worker);showToast('Błąd: '+(error?.message||error),'error','UNKNOWN');}
        }, 200);
      } else if (d.type === 'error') {
        mrRobotDisposeWorker(worker);
        db.loading = false;
        db.progress.percent = 0;
        db.progress.label = '';
        showToast('Błąd: ' + d.message,'error',d.code);
      }
    };
    
    worker.onerror = err => {
      console.error('Mr. Robot Pracownicy Worker error', err);
      mrRobotDisposeWorker(worker);
      db.loading = false;
      db.progress.percent = 0;
      db.progress.label = '';
      showToast('Błąd modułu Excel.','error','WORKER');
    };
    
    worker.postMessage({ buffer, brand });
  };
  
  reader.onerror = () => { db.loading = false; showToast('Błąd czytania pliku','error','FILE_READ'); };
  reader.readAsArrayBuffer(file);
}

function pracownicyOnFile(e) {
  const f = e.target.files[0];
  if (f) pracownicyProcessFile(f);
}

function pracownicyOnDrop(e) {
  pracownicy.drag = false;
  const f = e.dataTransfer.files[0];
  if (f) pracownicyProcessFile(f);
}

function pracownicyReset() {
  pracownicy.records = [];
  pracownicy.resignations = [];
  pracownicy.byLogin = new Map();
  pracownicy.fileName = '';
  pracownicy.period = new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0');
  pracownicy.progress.percent = 0;
  pracownicy.progress.label = '';
  pracownicy.stats = { total: 0, rows: 0, byFirma: {}, byProces: {}, byShift: {}, bySheet: {} };
  pracownicy.savedAt = '';
  pracownicy.saveFailed = false;
  try { localStorage.removeItem(PRACOWNICY_STORE_KEY); } catch (e) {}
  kpiReapplyPracownicy();
}
// 💾 Zapamiętanie grafiku w przeglądarce (localStorage)
const PRACOWNICY_STORE_KEY = 'mrrobot_pracownicy_v1';
const PRACOWNICY_FIELDS = ['login','firma','grupa','bus','shift','proces','sourceSheet','name','sex','country','start','calendar','calendarTotals'];
function pracownicyFmtDate(iso) {
  try { const d = new Date(iso); const p = n => String(n).padStart(2,'0');
    return `${p(d.getDate())}.${p(d.getMonth()+1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; } catch (e) { return ''; }
}
function pracownicySave() {
  const savedAt = new Date().toISOString();
  try {
    const rows = pracownicy.records.map(r => PRACOWNICY_FIELDS.map(f => r[f] ?? null));
    localStorage.setItem(PRACOWNICY_STORE_KEY, JSON.stringify({ v: 1, fileName: pracownicy.fileName, period: pracownicy.period, savedAt, fields: PRACOWNICY_FIELDS, rows, resignations:pracownicy.resignations }));
    pracownicy.savedAt = savedAt;
    pracownicy.saveFailed = false;
  } catch (e) {
    console.warn('Mr. Robot: nie udało się zapisać grafiku', e);
    pracownicy.savedAt = '';
    pracownicy.saveFailed = true;
  }
}
function pracownicyRestore() {
  try {
    const raw = localStorage.getItem(PRACOWNICY_STORE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.rows) || !Array.isArray(data.fields)) return;
    const records = data.rows.map(row => { const o = {}; data.fields.forEach((f, i) => { o[f] = row[i]; }); return o; });
    if (!records.length) return;
    pracownicy.records = markRaw(records.map(r=>({...r,brand:'SINSAY'})));
    pracownicy.resignations = markRaw(data.resignations||[]);
    pracownicy.fileName = data.fileName || 'Grafik.xlsx';
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(data.period||'')) pracownicy.period = data.period;
    pracownicy.savedAt = data.savedAt || '';
    pracownicyRebuild();
  } catch (e) {
    console.warn('Mr. Robot: nie udało się odczytać zapisanego grafiku', e);
  }
}
pracownicyRestore();


const PRACOWNICY_MOHITO_STORE_KEY='mrrobot_pracownicy_mohito_v1';
function pracownicyMohitoSave(){
 const savedAt=new Date().toISOString();
 try{
  const rows=pracownicyMohito.records.map(r=>PRACOWNICY_FIELDS.map(f=>r[f]??null));
  localStorage.setItem(PRACOWNICY_MOHITO_STORE_KEY,JSON.stringify({v:1,fileName:pracownicyMohito.fileName,savedAt,fields:PRACOWNICY_FIELDS,rows}));
  pracownicyMohito.savedAt=savedAt;pracownicyMohito.saveFailed=false;
 }catch(e){console.warn('Mr. Robot: MOHITO roster save failed',e);pracownicyMohito.saveFailed=true;}
}
function pracownicyMohitoRestore(){
 try{
  const data=JSON.parse(localStorage.getItem(PRACOWNICY_MOHITO_STORE_KEY)||'null');
  if(!data||!Array.isArray(data.rows)||!Array.isArray(data.fields))return;
  const rows=data.rows.map(row=>{const r={brand:'MOHITO'};data.fields.forEach((f,i)=>r[f]=row[i]);return r;});
  if(!rows.length)return;
  pracownicyMohito.records=markRaw(rows);pracownicyMohito.fileName=data.fileName||'Grafik MOHITO.xlsx';
  pracownicyMohito.savedAt=data.savedAt||'';pracownicyRebuild(pracownicyMohito);
 }catch(e){console.warn('Mr. Robot: MOHITO roster restore failed',e);}
}
function pracownicyMohitoOnFile(e){const f=e.target.files?.[0];if(f)pracownicyProcessFile(f,'MOHITO');e.target.value='';}
function pracownicyMohitoOnDrop(e){pracownicyMohito.drag=false;const f=e.dataTransfer.files?.[0];if(f)pracownicyProcessFile(f,'MOHITO');}
function pracownicyMohitoReset(){
 pracownicyMohito.records=[];pracownicyMohito.resignations=[];pracownicyMohito.byLogin=new Map();
 pracownicyMohito.fileName='';pracownicyMohito.savedAt='';pracownicyMohito.saveFailed=false;
 pracownicyMohito.loading=false;pracownicyMohito.progress.percent=0;pracownicyMohito.progress.label='';
 pracownicyMohito.stats={total:0,rows:0,byFirma:{},byProces:{},byShift:{},bySheet:{}};
 try{localStorage.removeItem(PRACOWNICY_MOHITO_STORE_KEY);}catch(e){}
 kpiReapplyPracownicy();
}
pracownicyMohitoRestore();

// Baza szkoleń integrated with the existing Grafik loader. All records remain local.
const employeeSearch=ref(''),employeeFilter=ref(''),employeeProfile=ref(''),employeeProfileTab=ref('overview');
const employeeTraining=reactive({rows:[],fileName:'',savedAt:'',fileSize:0,loading:false,error:''});
const eKey=v=>String(v??'').replace(/\s+/g,'').toUpperCase();
const eNorm=v=>String(v??'').trim().toLocaleLowerCase('pl');
const eText=v=>v==null||v===''?'—':String(v);
const eDate=v=>{if(v==null||v==='')return '—';if(typeof v==='number'){const d=new Date(Math.round((v-25569)*86400000));return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('pl-PL',{timeZone:'UTC'}).format(d);}return String(v);};
const eTime=v=>{if(v==null||v==='')return '—';if(typeof v!=='number')return String(v);const m=Math.round(((v%1)+1)%1*1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const eDuration=v=>{if(v==null||v==='')return '—';if(typeof v!=='number')return String(v);const m=Math.round(v*1440);return `${Math.floor(m/60)?Math.floor(m/60)+' godz. ':''}${m%60?m%60+' min':m===0?'0 min':''}`;};
const eMsg=(pl,ru,en,uk)=>({pl,ru,en,uk})[uiLanguage.value]||pl;
// SINSAY workbook contains the shared REZYGNACJE archive for *both* brands.
// Older browser records may not yet have a brand field; recover it from FC in column H.
function employeeArchiveBrand(r){
 const location=String(r?.location??'');
 if(/\bMOHITO\b/i.test(location))return 'MOHITO';
 if(/\bSINSAY\b/i.test(location))return 'SINSAY';
 return r?.brand==='MOHITO'||r?.brand==='SINSAY'?r.brand:null;
}
function employeeArchiveEntries(login,person){
 const id=eKey(login),base=kpiIdentity(id).canonical;
 const moNumber=id.match(/^(?:SPM|PM)(\d+)$/)?.[1];
 const archiveKey=moNumber?'PD'+moNumber:base;
 const hits=employeeResignationsByPd.value.get(archiveKey)||[];
 // For 36 numbers, archive brand follows column H (both brands can contain the prefix).
 // For PM/SPM, the archive PD entry MUST belong to MOHITO.
 const expectedBrand=person?.brand||(moNumber?'MOHITO':null);
 return hits.filter(r=>!expectedBrand||!employeeArchiveBrand(r)||employeeArchiveBrand(r)===expectedBrand);
}
const employeeResignations=computed(()=>pracownicy.resignations||[]);
const employeeCurrent=computed(()=>employeeCurrentRows.value);
// Build the PD index only when the register is loaded, not on every profile click.
const employeeTrainingByPd=computed(()=>{const index=new Map();for(const row of employeeTraining.rows){const id=eKey(row.id);if(!index.has(id))index.set(id,[]);index.get(id).push(row);}return index;});
const employeeResignationsByPd=computed(()=>{const index=new Map();for(const row of employeeResignations.value){const id=eKey(row.id);if(!index.has(id))index.set(id,[]);index.get(id).push(row);}return index;});
const employeeRoster=computed(()=>{
  const people=[...pracownicy.byLogin.values(),...pracownicyMohito.byLogin.values()].map(r=>{
   const login=eKey(r.login);
   const number=r.brand==='MOHITO'?login.match(/^PD(\d+)$/)?.[1]:null;
   const id=number?'PM'+number:login; // 36 retains its own number, never becomes PM.
   return {id,name:r.name||'',brand:r.brand||'SINSAY',source:'grafik',search:eNorm(id+' '+login+' '+(r.name||''))};
  });
  const ids=new Set(people.map(r=>r.id));
  for(const r of employeeResignations.value){
   const brand=employeeArchiveBrand(r);
   const original=eKey(r.id);
   const id=brand==='MOHITO'&&/^PD\d+$/.test(original)?'PM'+original.slice(2):original;
   if(!ids.has(id)){
    ids.add(id);people.push({id,name:r.name||'',brand:brand||'SINSAY',source:'rezygnacje',search:eNorm(id+' '+original+' '+(r.name||''))});
   }
  }
  return people;
});
const employeeMatches=computed(()=>{const q=eNorm(employeeSearch.value);return employeeRoster.value.filter(p=>!q||p.search.includes(q)).slice(0,120);});
const employeeTrainerByPd=computed(()=>{const index=new Map();for(const row of employeeTraining.rows){const id=eKey(row.trainer);if(id&&!index.has(id))index.set(id,row);}return index;});
function employeeTrainerName(row){const id=eKey(row?.trainer);if(!id)return '';const person=pracownicyKpiLookup(id);const archived=employeeResignationsByPd.value.get(id)?.[0];const training=employeeTrainingByPd.value.get(id)?.[0];const found=person?.name||archived?.name||row?.trainerName||training?.name||employeeTrainerByPd.value.get(id)?.trainerName||'';return String(found).trim();}
const employeeSelected=computed(()=>{
  const original=eKey(employeeProfile.value);const id=kpiIdentity(original).canonical;const p=pracownicyKpiLookup(original);
  const resignations=employeeArchiveEntries(original,p);
  const brand=p?.brand||employeeArchiveBrand(resignations[0])||kpiIdentity(original).brand;
  const training=brand==='MOHITO'?[]:(employeeTrainingByPd.value.get(original)||employeeTrainingByPd.value.get(id)||[]);
  const trainer=brand==='MOHITO'?null:(employeeTrainerByPd.value.get(original)||employeeTrainerByPd.value.get(id));
  if(!p&&!resignations.length&&!training.length&&!trainer)return null;
  return {id,p:p||resignations[0]||null,brand,name:p?.name||resignations[0]?.name||training[0]?.name||trainer?.trainerName||id,active:!!p,resignations,training};
});
const employeeFilteredTraining=computed(()=>{const q=eNorm(employeeFilter.value);return (employeeSelected.value?.training||[]).filter(r=>!q||eNorm([r.process,r.trainer,r.trainerName,r.note,r.pke].join(' ')).includes(q));});
const employeeTrainingMinutes=computed(()=>employeeSelected.value?.training.reduce((s,r)=>s+(typeof r.duration==='number'?Math.round(r.duration*1440):0),0)||0);
const employeeProfileFields=computed(()=>{const s=employeeSelected.value;if(!s)return [];const p=s.p||{};return [
[eMsg('Marka','Бренд','Brand','Бренд'),s.brand],[eMsg('Płeć','Пол','Sex','Стать'),p.sex],[eMsg('Kraj','Страна','Country','Країна'),p.country],
[eMsg('Agencja','Агентство','Agency','Агенція'),p.firma],[eMsg('Dział','Отдел','Department','Відділ'),p.proces||p.grupa],
...(s.active?[[eMsg('Zmiana','Смена','Shift','Зміна'),p.shift]]:[]),
[eMsg('Pierwszy dzień','Первый день','First day','Перший день'),eDate(p.start)],
['PD',s.id],[eMsg('Status','Статус','Status','Статус'),s.active?eMsg('W grafiku','В графике','Active roster','У графіку'):eMsg('Poza grafikiem','Не в графике','Not on roster','Поза графіком')]
];});
function employeeOpen(id){employeeProfile.value=eKey(id);employeeProfileTab.value='overview';employeeFilter.value='';employeeProcessBrowseOffset.value=0;if(!employeeSelected.value)showToast(eMsg('Brak danych dla '+id,'Нет данных для '+id,'No data for '+id,'Немає даних для '+id),'warning','NO_DATA');}
// Grafik pracownika: kod źródłowy pozostaje widoczny; 1L4 i L4 są wspólnie liczone.
function pracownicySetPeriod(value){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(value||'')))return;
 if(pracownicy.period===value)return;
 pracownicy.period=value;
 // Keep the original roster records: only calendar alignment changes.
 if(pracownicy.loaded)pracownicySave();
}
const employeeCalendarMonth=computed(()=>{
 const parts=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(pracownicy.period||'');
 const now=new Date(),year=parts?Number(parts[1]):now.getFullYear(),month=parts?Number(parts[2])-1:now.getMonth();
 const d=new Date(year,month,1);
 return {year,month,days:new Date(year,month+1,0).getDate(),label:new Intl.DateTimeFormat(({pl:'pl-PL',ru:'ru-RU',en:'en-GB',uk:'uk-UA'}[uiLanguage.value]||'pl-PL'),{month:'long',year:'numeric'}).format(d)};
});
const employeeSchedule=computed(()=>{
 const p=employeeSelected.value?.active?employeeSelected.value.p:null;
 if(!p||!Array.isArray(p.calendar)||!p.calendar.length)return null;
 const m=employeeCalendarMonth.value;
 const days=Array.from({length:m.days},(_,i)=>{const raw=String(p.calendar[i]??'').trim();const code=raw.toUpperCase().replace(/\s+/g,'');
 const category=code==='W'?'off':code==='U'?'leave':code==='L4'||code==='1L4'?'sick':code==='NN'?'unexcused':code==='NUN'?'excused':!code?'empty':/^(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/.test(code)?'shift':'other';
 return {day:i+1,raw,category};});
 const count={shift:0,off:0,leave:0,sick:0,unexcused:0,excused:0,other:0};for(const day of days)if(Object.prototype.hasOwnProperty.call(count,day.category))count[day.category]++;
 const offset=(new Date(m.year,m.month,1).getDay()+6)%7;
 return {...m,days,count,offset,hasExtraDay:m.days<31&&String(p.calendar[30]??'').trim()!=='',totals:Array.isArray(p.calendarTotals)?p.calendarTotals:[]};
});
const employeeCalendarLegend=computed(()=>[
 {code:'I–XII',label:eMsg('Zmiany robocze','Рабочие смены','Work shifts','Робочі зміни'),kind:'shift'},
 {code:'W',label:eMsg('Wolne','Выходной','Day off','Вихідний'),kind:'off'},
 {code:'U',label:eMsg('Urlop','Отпуск','Leave','Відпустка'),kind:'leave'},
 {code:'L4 / 1L4',label:eMsg('Zwolnienie lekarskie','Больничный','Sick leave','Лікарняний'),kind:'sick'},
 {code:'NUN',label:eMsg('Nieobecność usprawiedliwiona','Подтверждённое отсутствие','Excused absence','Підтверджена відсутність'),kind:'excused'},
 {code:'NN',label:eMsg('Nieobecność nieusprawiedliwiona','Отсутствие без причины','Unexcused absence','Відсутність без причини'),kind:'unexcused'}]);
// Employee Procesy reads only published assignments for the active cloud account.
// Local profiles retain their original local planner source.
const employeeProcessDay=ref(window.MRObsadaPlanner.localDate());
const employeeProcessUsesCloud=computed(()=>!!personal.cloud?.selected);
const employeeProcessIdentity=()=>employeeProcessUsesCloud.value&&!personal.gate&&!personal.cloud?.open?personal.cloud.profile?.id||'':'';
const employeeProcessCloud=window.MREmployeeProcessCloud.create({reactive,identity:employeeProcessIdentity,
 connect:()=>personal.cloud?.obsadaConnection(),validate:bytes=>readObsadaWorkbook(bytes)});
const employeeProcessCloudState=employeeProcessCloud.state;
const employeeProcessRecords=computed(()=>employeeProcessUsesCloud.value?(employeeProcessCloudState.status==='ready'?employeeProcessCloudState.records:[]):localObsadaPlan.state.records);
const employeeProcessIds=computed(()=>window.MREmployeeProcesses.aliases(employeeSelected.value?.id,employeeSelected.value?.brand,employeeSelected.value?.p?.login));
const employeeProcessIntervals=computed(()=>window.MREmployeeProcesses.create(employeeProcessRecords.value,employeeProcessIds.value,window.MRObsadaPlanner.makeSlots,Number(localObsadaPlan.clockNow)||Date.now()));
const employeeProcessCloudMessage=computed(()=>{
 const labels={
  idle:eMsg('Sprawdzanie dostępu do Obsada…','Проверяем доступ к Obsada…','Checking access to Obsada…','Перевіряємо доступ до Obsada…'),
  loading:eMsg('Wczytywanie przydziałów z chmury…','Загружаем назначения из облака…','Loading assignments from the cloud…','Завантажуємо призначення з хмари…'),
  empty:eMsg('Wspólna baza Obsada nie została jeszcze wczytana.','Общая база Obsada ещё не загружена.','The shared Obsada workbook has not been uploaded yet.','Спільну базу Obsada ще не завантажено.'),
  denied:eMsg('Brak dostępu do wspólnej bazy Obsada.','Нет доступа к общей базе Obsada.','No access to the shared Obsada database.','Немає доступу до спільної бази Obsada.'),
  offline:eMsg('Brak połączenia. Nie można sprawdzić aktualnych przydziałów.','Нет подключения. Не удалось проверить актуальные назначения.','Offline. Current assignments cannot be checked.','Немає з’єднання. Не вдалося перевірити актуальні призначення.'),
  error:eMsg('Nie udało się wczytać przydziałów. Spróbuj ponownie.','Не удалось загрузить назначения. Попробуйте ещё раз.','Could not load assignments. Try again.','Не вдалося завантажити призначення. Спробуйте ще раз.')
 };return labels[employeeProcessCloudState.status]||'';
});
function employeeProcessRefresh(){if(employeeProcessIdentity())return employeeProcessCloud.refresh();}
const employeeProcessSelectedDay=computed(()=>window.MREmployeeProcesses.forDate(employeeProcessIntervals.value,employeeProcessDay.value,Number(obsadaPlan.clockNow)||Date.now()));
const employeeProcessNearby=computed(()=>window.MREmployeeProcesses.around(employeeProcessIntervals.value,Number(obsadaPlan.clockNow)||Date.now()));
const employeeProcessCalendarDays=computed(()=>{
 const m=employeeCalendarMonth.value,ids=employeeProcessIntervals.value;
 return new Set(Array.from({length:m.days},(_,i)=>`${m.year}-${String(m.month+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`).filter(day=>ids.some(item=>item.day===day)));
});
// Display-only labels, grouped by the shift start day. Night hours stay on their original shift date.
const employeeProcessCalendarLabels=computed(()=>{
 const labels=new Map();
 const m=employeeCalendarMonth.value,prefix=`${m.year}-${String(m.month+1).padStart(2,'0')}-`;
 for(const item of employeeProcessIntervals.value){
  if(!item.day?.startsWith(prefix))continue;
  const n=Number(item.day.slice(8));if(!Number.isInteger(n)||n<1||n>m.days)continue;
  if(!labels.has(item.day))labels.set(item.day,[]);
  const names=labels.get(item.day);
  if(!names.includes(item.process))names.push(item.process);
 }
 return labels;
});
// Slide across the complete, saved Obsada assignment timeline; never changes planning data.
// Read-only timeline: one card represents one shift, even with multiple processes.
const employeeProcessShiftGroups=computed(()=>{
 const groups=[];const byKey=new Map();
 for(const item of employeeProcessIntervals.value){
  const key=`${item.day}|${item.shift}`;
  let group=byKey.get(key);
  if(!group){group={key,day:item.day,shift:item.shift,start:item.start,end:item.end,processes:[]};byKey.set(key,group);groups.push(group);}
  group.start=Math.min(group.start,item.start);group.end=Math.max(group.end,item.end);
  group.processes.push(item);
 }
 return groups.sort((a,b)=>a.start-b.start||a.shift.localeCompare(b.shift));
});
const employeeProcessBrowseOffset=ref(0);
const employeeProcessBrowseIndex=computed(()=>{
 const items=employeeProcessShiftGroups.value;
 if(!items.length)return -1;
 const now=Number(obsadaPlan.clockNow)||Date.now();
 const active=items.findIndex(item=>item.start<=now&&item.end>now);
 const next=items.findIndex(item=>item.start>now);
 const anchor=active>=0?active:next>=0?next:items.length-1;
 return Math.max(0,Math.min(items.length-1,anchor+employeeProcessBrowseOffset.value));
});
const employeeProcessBrowseItems=computed(()=>{
 const items=employeeProcessShiftGroups.value,focus=employeeProcessBrowseIndex.value;
 if(focus<0)return [];
 const from=Math.min(Math.max(0,focus-2),Math.max(0,items.length-5));
 return items.slice(from,from+5).map((item,index)=>({...item,browseIndex:from+index}));
});
function employeeProcessBrowse(delta){
 const index=employeeProcessBrowseIndex.value+delta;
 if(index>=0&&index<employeeProcessShiftGroups.value.length)employeeProcessBrowseOffset.value+=delta;
}
function employeeProcessFocus(index){
 if(!Number.isInteger(index)||index<0||index>=employeeProcessShiftGroups.value.length)return;
 employeeProcessBrowseOffset.value+=index-employeeProcessBrowseIndex.value;
 employeeProcessGoDay(employeeProcessShiftGroups.value[index].day);
}
function employeeProcessGoDay(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(day||'')))return;
 employeeProcessDay.value=day;employeeProfileTab.value='processes';
}
function employeeProcessToday(){employeeProcessDay.value=window.MRObsadaPlanner.localDate();}
function employeeProcessDayMove(delta){
 const t=window.MREmployeeProcesses.midnight(employeeProcessDay.value);
 if(!Number.isFinite(t))return;
 const d=new Date(t);d.setDate(d.getDate()+delta);employeeProcessDay.value=window.MREmployeeProcesses.dateKey(d);
}
function employeeClose(){employeeProfile.value='';}
function employeeParseTraining(data){
 const wb=XLSX.read(new Uint8Array(data),{type:'array',dense:true,cellFormula:false});const all=[],seen=new Map(),archived=new Set(),current=[];
 const date1904=!!wb.Workbook?.WBProps?.date1904;
 const hn=v=>eNorm(v).replace(/\s+/g,'');
 for(const name of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:''});
 const hi=rows.findIndex(r=>r.some(c=>hn(c)==='pdszkolącego')&&r.some(c=>hn(c)==='proces'));if(hi<0)continue;
 const headers=rows[hi].map(hn);const col=(...names)=>{for(const n of names){const j=headers.indexOf(hn(n));if(j>=0)return j;}return -1;};
 const get=(r,...names)=>{const j=col(...names);return j>=0?r[j]:'';};const isCurrent=hn(name)==='arkusz1';
 for(const row of rows.slice(hi+1)){
 const id=eKey(get(row,'PD szkolącego')),process=get(row,'Proces');if(!/^(PD\d+|\d+)$/.test(id)||!eNorm(process))continue;
 const r={id,name:get(row,'Imię Nazwisko'),agency:get(row,'Agencja'),date:(v=>typeof v==='number'&&date1904?v+1462:v)(get(row,'Data szkolenia','DATA')),process,trainer:get(row,'PD trenera'),trainerName:get(row,'Imię Nazwisko trenera'),from:get(row,'OD'),to:get(row,'DO'),duration:get(row,'Czas szkolenia'),note:get(row,'Uwagi'),pke:get(row,headers.find(h=>h.startsWith('pkecom'))||'Pkecom'),current:isCurrent,source:name};
 const sig=JSON.stringify([id,eDate(r.date),hn(process),eKey(r.trainer),eTime(r.from),eTime(r.to),hn(r.pke)]);
 if(isCurrent)current.push({...r,signature:sig});else archived.add(sig);
 const previous=seen.get(sig);if(previous){if(previous.current&&!isCurrent)Object.assign(previous,r);else if(!previous.note)previous.note=r.note;continue;}
 all.push(r);seen.set(sig,r);
 }
 }
 if(!all.length)throw Error('Nie znaleziono szkoleń. Wymagane kolumny: PD szkolącego, Proces.');
 return {rows:all,current:current.map(r=>({...r,inHistory:archived.has(r.signature)}))};
}
const EMPLOYEE_DB='mrrobot-training-files';
function employeeDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open(EMPLOYEE_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function employeeStorage(action,value){const db=await employeeDb();return new Promise((resolve,reject)=>{const tx=db.transaction('files',action==='get'?'readonly':'readwrite');const st=tx.objectStore('files');const r=action==='get'?st.get('training'):action==='set'?st.put(value,'training'):st.delete('training');tx.oncomplete=()=>{db.close();resolve(r.result);};tx.onerror=()=>{db.close();reject(tx.error);};});}
const employeeCurrentRows=ref([]);
async function employeeLoadTraining(file,restored=null){if(!file&&!restored)return;employeeTraining.loading=true;employeeTraining.error='';try{
 const bytes=restored?restored.bytes:await file.arrayBuffer();const parsed=employeeParseTraining(bytes);
 employeeTraining.rows=markRaw(parsed.rows);employeeCurrentRows.value=markRaw(parsed.current);
 employeeTraining.fileName=restored?restored.name:file.name;employeeTraining.savedAt=restored?restored.savedAt:new Date().toISOString();employeeTraining.fileSize=restored?restored.bytes?.byteLength||0:file.size;
 if(!restored){try{await employeeStorage('set',{bytes,name:file.name,savedAt:employeeTraining.savedAt});}catch(e){employeeTraining.error=eMsg('Nie można zapisać pliku lokalnie','Файл не удалось сохранить','Could not save locally','Не вдалося зберегти локально');}}
 }catch(e){employeeTraining.error=e.message||String(e);showToast(employeeTraining.error,'error','UNKNOWN');}finally{employeeTraining.loading=false;}}
async function employeeOnTrainingFile(e){const f=e.target.files?.[0];if(f)await employeeLoadTraining(f);e.target.value='';}
async function employeeClearTraining(){employeeTraining.rows=[];employeeCurrentRows.value=[];employeeTraining.fileName='';employeeTraining.savedAt='';employeeTraining.fileSize=0;employeeTraining.error='';try{await employeeStorage('delete');}catch(e){console.warn(e);}}
(async()=>{try{const saved=await employeeStorage('get');if(saved)await employeeLoadTraining(null,saved);}catch(e){console.warn('Training restore unavailable',e);}})();

// ==================== RS (Tote + Manual) ====================
const toteMp=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:''});
const toteRs=reactive({records:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:''});
const toteStatsOpen=ref(false);
const toteOptions=reactive({locationType:[],abc:[],lockDesc:[]});
const toteFilters=reactive({qtyFrom:0,qtyTo:999999,locationType:[],abc:[],lockDesc:[],multiTote:'all',toteType:'all'});
const toteResults=ref([]);
const toteStats=reactive({mpUnique:0,found:0,missing:0,rejected:0,foundPlain:0,foundX2x2:0,foundMulti:0});
const toteSearched=ref(false);
const toteStatsMp=ref({rows:0,uniqueEan:0,singleBinEan:0,reservedEan:0,totalQty:0,locationTypeBreakdown:[],abcBreakdown:[]});
const toteStatsRs=ref({rows:0,uniqueEan:0,plainToteRows:0,x2x2ToteRows:0,plainToteBins:0,x2x2ToteBins:0,multiToteEan:0,multiToteBins:0,totalQty:0});
const toteMpLoaded=computed(()=>toteMp.records.length>0);

// Mobile-only EAN lookup in the already parsed MP workbook. It does not change MP filters or exports.
const mpScannerInput=ref('');
const mpScannerLookup=ref('');
const mpScannerCameraOpen=ref(false);
const mpScannerCameraBusy=ref(false);
const mpScannerError=ref('');
let mpScannerInstance=null;
let mpScannerRequest=0;
let mpScannerLibraryPromise=null;
function mpScannerCopy(text){
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(String(text)).catch(()=>{});
}
function mpScannerSearch(value){
 const code=String(value==null?mpScannerInput.value:value).trim().replace(/\s+/g,'');
 mpScannerInput.value=code;
 mpScannerLookup.value=code;
}
const mpScannerResult=computed(()=>{
 const ean=mpScannerLookup.value;
 if(!ean||!toteMp.records.length)return null;
 const places=new Map(),descriptions=new Set();let total=0,rows=0;
 for(const r of toteMp.records){
  if(String(r.ean||'').trim()!==ean)continue;
  rows++;
  const qty=Number(r.qty);
  const pieces=Number.isFinite(qty)?qty:0;
  total+=pieces;
  const loc=String(r.location||'').trim()||'—';
  places.set(loc,(places.get(loc)||0)+pieces);
  const desc=String(r.technicalDescription||'').trim();if(desc)descriptions.add(desc);
 }
 if(!rows)return {ean,found:false,descriptions:[],locations:[],total:0,rows:0};
 const locations=[...places].map(([location,qty])=>({location,qty})).sort((a,b)=>b.qty-a.qty||a.location.localeCompare(b.location));
 return {ean,found:true,descriptions:[...descriptions],locations,total,rows};
});
function mpScannerLoadScript(url){return new Promise((resolve,reject)=>{
 const tag=document.createElement('script');tag.src=url;tag.async=true;
 tag.onload=()=>window.Html5Qrcode?resolve():reject(new Error('Scanner library unavailable'));
 tag.onerror=()=>{tag.remove();reject(new Error('Scanner library network error'));};
 document.head.appendChild(tag);
});}
async function mpScannerLibrary(){
 if(window.Html5Qrcode)return;
 if(!mpScannerLibraryPromise){
  mpScannerLibraryPromise=mpScannerLoadScript('https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js')
   .catch(()=>mpScannerLoadScript('https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js'))
   .catch(error=>{mpScannerLibraryPromise=null;throw error;});
 }
 await mpScannerLibraryPromise;
}
async function mpScannerStop(){
 ++mpScannerRequest;
 mpScannerCameraOpen.value=false;
 const scanner=mpScannerInstance;mpScannerInstance=null;
 if(scanner){try{await scanner.stop();}catch(error){console.warn('MP Scanner stop',error);}
  try{scanner.clear();}catch(_e){}
 }
 mpScannerCameraBusy.value=false;
}
async function mpScannerStart(){
 if(!mobileLite||mpScannerCameraBusy.value||mpScannerCameraOpen.value)return;
 mpScannerError.value='';
 const request=++mpScannerRequest;
 mpScannerCameraBusy.value=true;
 try{
  if(!window.isSecureContext)throw new Error('HTTPS_REQUIRED');
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('CAMERA_UNSUPPORTED');
  await mpScannerLibrary();
  if(request!==mpScannerRequest||view.value!=='mp'||mpView.value!=='scanner')return;
  mpScannerCameraOpen.value=true;
  await Vue.nextTick();
  if(request!==mpScannerRequest)return;
  const formats=window.Html5QrcodeSupportedFormats;
  const scanner=new window.Html5Qrcode('mp-scanner-viewport',{formatsToSupport:formats?[formats.EAN_13,formats.EAN_8,formats.CODE_128,formats.UPC_A]:undefined,verbose:false});
  mpScannerInstance=scanner;
  let read=false;
  await scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:240,height:125}},text=>{
   if(read||request!==mpScannerRequest)return;
   const value=String(text||'').trim().replace(/\s+/g,'');
   if(!value)return;
   read=true;mpScannerSearch(value);void mpScannerStop();
  },()=>{});
  if(request!==mpScannerRequest){try{await scanner.stop();}catch(_e){}try{scanner.clear();}catch(_e){}}
 }catch(error){
  if(request===mpScannerRequest){
   const key=String(error?.message||error||'');
   mpScannerError.value=key==='HTTPS_REQUIRED'?'https':key==='CAMERA_UNSUPPORTED'?'unsupported':/NotAllowed|Permission|denied/i.test(key)?'permission':'unavailable';
   await mpScannerStop();
  }
 }finally{if(request===mpScannerRequest)mpScannerCameraBusy.value=false;}
}
watch([view,mpView],([current,tab])=>{if(current!=='mp'||tab!=='scanner'){if(mpScannerCameraOpen.value||mpScannerInstance||mpScannerCameraBusy.value)void mpScannerStop();}});

const toteRsLoaded=computed(()=>toteRs.records.length>0);
const toteRsPopToteByEan=computed(()=>{const map=new Map();for(const r of toteRs.records){if(!isPopTote(r.shelfType))continue;if(!r.shelfBin)continue;if(!map.has(r.ean))map.set(r.ean,[]);map.get(r.ean).push(r);}return map;});
const toteRsMultiToteShelfBins=computed(()=>{const toteToEans=new Map();for(const r of toteRs.records){if(!isPopTote(r.shelfType))continue;if(!r.shelfBin)continue;if(!toteToEans.has(r.shelfBin))toteToEans.set(r.shelfBin,new Set());toteToEans.get(r.shelfBin).add(r.ean);}const set=new Set();for(const[bin,eans]of toteToEans)if(eans.size>1)set.add(bin);return set;});
const toteRsMultiToteEanSet=computed(()=>{const set=new Set();const multiBins=toteRsMultiToteShelfBins.value;for(const r of toteRs.records){if(!isPopTote(r.shelfType))continue;if(!r.shelfBin)continue;if(multiBins.has(r.shelfBin))set.add(r.ean);}return set;});
const toteCanSearch=computed(()=>toteMp.records.length>0&&toteRs.records.length>0&&!toteMp.loading&&!toteRs.loading);
const toteManualText=ref(''),toteManualResults=ref([]),toteManualMissing=ref([]),toteManualFiltered=ref([]),toteManualSearched=ref(false);
const totePickStrategy=ref('median');
const toteManualToteType=ref('all');
const toteManualMultiTote=ref('all');
const toteManualStats=reactive({input:0,found:0,missing:0,filtered:0});
function parseEanList(text){if(!text)return [];return text.split(/[\s,;]+/).map(s=>s.trim()).filter(s=>s.length>0);}
const toteManualEanCount=computed(()=>parseEanList(toteManualText.value).length);
const toteCanManualSearch=computed(()=>toteRs.records.length>0&&toteManualEanCount.value>0);
function toteBuildOptions(){const uniq=arr=>[...new Set(arr)].sort();toteOptions.locationType=uniq(toteMp.records.map(r=>r.locationType).filter(Boolean));toteOptions.abc=uniq(toteMp.records.map(r=>r.abc).filter(Boolean));toteOptions.lockDesc=uniq(toteMp.records.map(r=>r.lockDesc));toteFilters.locationType=[...toteOptions.locationType];toteFilters.abc=[...toteOptions.abc];toteFilters.lockDesc=[...toteOptions.lockDesc];}
function toteToggleAll(key){if(toteAllChecked(key))toteFilters[key]=[];else toteFilters[key]=[...toteOptions[key]];}
function toteAllChecked(key){return toteOptions[key].length>0&&toteFilters[key].length===toteOptions[key].length;}
function toteProcessFile(file,kind,mod,onDone){if(!file)return;mod.progress.percent=0;mod.progress.label=STAGE_LABELS.read;const reader=new FileReader();reader.onload=e=>{const buffer=e.target.result;const worker=createToteWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=60+Math.floor(d.percent*0.35);mod.progress.percent=Math.min(pct,99);mod.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){mod.progress.percent=100;mod.progress.label='Gotowe';setTimeout(()=>{try{onDone(d.records);}catch(error){console.error('Mr. Robot: processing completed workbook failed',kind,error);mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd przetwarzania danych: '+(error?.message||'nieznany'),'error','UNKNOWN');}finally{mrRobotDisposeWorker(worker);}},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd: '+(d.code==='RS_SHEET_NOT_FOUND'?eMsg('Nie znaleziono arkusza RS z kolumnami SKU code, Shelf type, Shelf bin i Inventory qty. Sprawdź plik lub wybierz właściwy raport.','В Excel не найден лист RS с колонками SKU code, Shelf type, Shelf bin и Inventory qty. Проверь файл или выбери правильный отчёт.','No RS worksheet with the required SKU code, Shelf type, Shelf bin and Inventory qty columns was found. Check the workbook or select the correct report.','У Excel не знайдено аркуша RS з колонками SKU code, Shelf type, Shelf bin і Inventory qty. Перевір файл або вибери правильний звіт.'):d.message),'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot Worker error',err);mrRobotDisposeWorker(worker);mod.loading=false;mod.progress.percent=0;mod.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};worker.postMessage({buffer,kind});};reader.onerror=()=>showToast('Błąd czytania pliku','error','FILE_READ');reader.readAsArrayBuffer(file);}
function toteComputeStatsMp(records){if(!records.length)return {rows:0,uniqueEan:0,singleBinEan:0,reservedEan:0,totalQty:0,locationTypeBreakdown:[],abcBreakdown:[]};const eanMap=new Map();const reservedEanSet=new Set();let totalQty=0;const ltCount={},abcCount={};for(const r of records){if(!eanMap.has(r.ean))eanMap.set(r.ean,0);eanMap.set(r.ean,eanMap.get(r.ean)+1);totalQty+=r.qty||0;if(r.locationType)ltCount[r.locationType]=(ltCount[r.locationType]||0)+1;if(r.abc)abcCount[r.abc]=(abcCount[r.abc]||0)+1;if(hasReservation(r))reservedEanSet.add(r.ean);}let singleBinEan=0;for(const[,count]of eanMap)if(count===1)singleBinEan++;const locationTypeBreakdown=Object.entries(ltCount).sort((a,b)=>b[1]-a[1]).map(([name,count])=>({name,count:count.toLocaleString('pl-PL')}));const abcBreakdown=Object.entries(abcCount).sort((a,b)=>a[0].localeCompare(b[0])).map(([name,count])=>({name,count:count.toLocaleString('pl-PL')}));return {rows:records.length,uniqueEan:eanMap.size,singleBinEan,reservedEan:reservedEanSet.size,totalQty,locationTypeBreakdown,abcBreakdown};}
function toteComputeStatsRs(records,multiToteEanSet,multiToteShelfBins){if(!records.length)return {rows:0,uniqueEan:0,plainToteRows:0,x2x2ToteRows:0,plainToteBins:0,x2x2ToteBins:0,multiToteEan:0,multiToteBins:0,totalQty:0};const eanSet=new Set();const plainBins=new Set();const x2x2Bins=new Set();let plainRows=0,x2x2Rows=0,totalQty=0;for(const r of records){eanSet.add(r.ean);totalQty+=r.qty||0;if(isPopTote(r.shelfType)&&r.shelfBin){if(is2x2(r.shelfType)){x2x2Rows++;x2x2Bins.add(r.shelfBin);}else{plainRows++;plainBins.add(r.shelfBin);}}}return {rows:records.length,uniqueEan:eanSet.size,plainToteRows:plainRows,x2x2ToteRows:x2x2Rows,plainToteBins:plainBins.size,x2x2ToteBins:x2x2Bins.size,multiToteEan:multiToteEanSet.size,multiToteBins:multiToteShelfBins.size,totalQty};}
function toteOnMpFile(e){const f=e.target.files[0];if(!f)return;toteMp.loading=true;toteProcessFile(f,'MP',toteMp,records=>{toteMp.records=markRaw(records);toteMp.fileName=f.name;toteBuildOptions();toteStatsMp.value=toteComputeStatsMp(records);toteSearched.value=false;toteResults.value=[];scalanieDescriptionClear();scalaniePreClear();scalanieState.candidatePool=[];scalanieState.results=[];scalanieState.selectedLocations={};scalanieState.result=null;scalanieState.searched=false;konsolidacjaInvalidate(true);toteMp.loading=false;mrLoadSuccess(e,`MP załadowane: ${records.length} wierszy`,{module:'rs',target:'rs-tote',name:'MP',file:f.name,metrics:{rows:records.length}});});}
function toteOnRsFile(e){const f=e.target.files[0];if(!f)return;toteRs.loading=true;toteProcessFile(f,'RS',toteRs,records=>{toteRs.records=markRaw(records);toteRs.fileName=f.name;setTimeout(()=>{toteStatsRs.value=toteComputeStatsRs(records,toteRsMultiToteEanSet.value,toteRsMultiToteShelfBins.value);},0);toteSearched.value=false;toteResults.value=[];toteRs.loading=false;mrLoadSuccess(e,`RS załadowane: ${records.length} wierszy`,{module:'rs',target:'rs-tote',name:'RS',file:f.name,metrics:{rows:records.length}});});}
function toteOnMpDrop(e){toteMp.drag=false;const f=e.dataTransfer.files[0];if(f)toteOnMpFile({target:{files:[f]}});}
function toteOnRsDrop(e){toteRs.drag=false;const f=e.dataTransfer.files[0];if(f)toteOnRsFile({target:{files:[f]}});}
function toteResetMp(){toteMp.records=[];toteMp.fileName='';toteMp.drag=false;toteMp.loading=false;toteMp.progress.percent=0;toteMp.progress.label='';toteMp.savedAt='';toteSearched.value=false;toteResults.value=[];scalanieDescriptionClear();scalaniePreClear();scalanieState.candidatePool=[];scalanieState.results=[];scalanieState.selectedLocations={};scalanieState.result=null;scalanieState.searched=false;konsolidacjaInvalidate(true);Object.assign(toteStats,{mpUnique:0,found:0,missing:0,rejected:0,foundPlain:0,foundX2x2:0,foundMulti:0});toteStatsMp.value=toteComputeStatsMp([]);toteBuildOptions();}
function toteResetRs(){toteRs.records=[];toteRs.fileName='';toteRs.drag=false;toteRs.loading=false;toteRs.progress.percent=0;toteRs.progress.label='';toteRs.savedAt='';toteSearched.value=false;toteResults.value=[];Object.assign(toteStats,{mpUnique:0,found:0,missing:0,rejected:0,foundPlain:0,foundX2x2:0,foundMulti:0});toteStatsRs.value=toteComputeStatsRs([],new Set(),new Set());toteManualResults.value=[];toteManualMissing.value=[];toteManualFiltered.value=[];toteManualSearched.value=false;Object.assign(toteManualStats,{input:0,found:0,missing:0,filtered:0});}
function toteRunSearch(){if(!toteCanSearch.value)return;const mpByEan=new Map();for(const r of toteMp.records){if(!mpByEan.has(r.ean))mpByEan.set(r.ean,[]);mpByEan.get(r.ean).push(r);}const eligible=[];let rejected=0;for(const[ean,rows]of mpByEan){if(rows.length!==1)continue;const r=rows[0];if(hasReservation(r)){rejected++;continue;}if(r.qty<toteFilters.qtyFrom||r.qty>toteFilters.qtyTo)continue;if(toteFilters.locationType.length&&!toteFilters.locationType.includes(r.locationType))continue;if(toteFilters.abc.length&&!toteFilters.abc.includes(r.abc))continue;if(toteFilters.lockDesc.length&&!toteFilters.lockDesc.includes(r.lockDesc))continue;eligible.push(r);}const out=[];let found=0,missing=0,foundPlain=0,foundX2x2=0,foundMulti=0;const multiBins=toteRsMultiToteShelfBins.value;for(const mp of eligible){let rsRows=toteRsPopToteByEan.value.get(mp.ean);if(!rsRows||rsRows.length===0){missing++;continue;}if(toteFilters.toteType==='plain')rsRows=rsRows.filter(r=>!is2x2(r.shelfType));else if(toteFilters.toteType==='2x2')rsRows=rsRows.filter(r=>is2x2(r.shelfType));if(toteFilters.multiTote==='yes')rsRows=rsRows.filter(r=>multiBins.has(r.shelfBin));else if(toteFilters.multiTote==='no')rsRows=rsRows.filter(r=>!multiBins.has(r.shelfBin));if(!rsRows.length){missing++;continue;}const best=pickMedianByQty(rsRows);if(!best){missing++;continue;}out.push({ean:mp.ean,mpLocation:mp.location,mpQty:mp.qty,tote:best.shelfBin,rsQty:best.qty});found++;if(is2x2(best.shelfType))foundX2x2++;else foundPlain++;if(multiBins.has(best.shelfBin))foundMulti++;}toteResults.value=out;toteStats.mpUnique=eligible.length;toteStats.found=found;toteStats.missing=missing;toteStats.rejected=rejected;toteStats.foundPlain=foundPlain;toteStats.foundX2x2=foundX2x2;toteStats.foundMulti=foundMulti;toteSearched.value=true;showToast(`Znaleziono ${found} / ${eligible.length}`,'success','ANALYZED');}function toteExportExcel(){if(!toteResults.value.length)return;const wb=XLSX.utils.book_new();const data=[['EAN (SKU)','Polka (MP)','Qty (MP)','TOTE (RS)','Inventory Qty (RS)']];for(const r of toteResults.value)data.push([r.ean,r.mpLocation,r.mpQty,r.tote+',',r.rsQty]);const ws=XLSX.utils.aoa_to_sheet(data);ws['!cols']=[{wch:18},{wch:18},{wch:12},{wch:20},{wch:20}];XLSX.utils.book_append_sheet(wb,ws,'Wyniki');XLSX.writeFile(wb,'MP_RS_Tote_Result.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
function toteRunManualSearch(){if(!toteCanManualSearch.value)return;const eans=parseEanList(toteManualText.value);const uniqueEans=[...new Set(eans)];const found=[],missing=[],filtered=[];const multiBins=toteRsMultiToteShelfBins.value;for(const ean of uniqueEans){let rsRows=toteRsPopToteByEan.value.get(ean);if(!rsRows||rsRows.length===0){missing.push(ean);continue;}if(toteManualToteType.value==='plain')rsRows=rsRows.filter(r=>!is2x2(r.shelfType));else if(toteManualToteType.value==='2x2')rsRows=rsRows.filter(r=>is2x2(r.shelfType));if(toteManualMultiTote.value==='yes')rsRows=rsRows.filter(r=>multiBins.has(r.shelfBin));else if(toteManualMultiTote.value==='no')rsRows=rsRows.filter(r=>!multiBins.has(r.shelfBin));if(!rsRows.length){filtered.push(ean);continue;}const best=pickToteByStrategy(rsRows,totePickStrategy.value);if(!best){missing.push(ean);continue;}found.push({ean,tote:best.shelfBin,rsQty:best.qty});}toteManualResults.value=found;toteManualMissing.value=missing;toteManualFiltered.value=filtered;toteManualStats.input=uniqueEans.length;toteManualStats.found=found.length;toteManualStats.missing=missing.length;toteManualStats.filtered=filtered.length;toteManualSearched.value=true;showToast(`Znaleziono ${found.length} / ${uniqueEans.length}`,'success','ANALYZED');}function toteExportManualExcel(){if(!toteManualResults.value.length)return;const wb=XLSX.utils.book_new();const data=[['EAN (SKU)','TOTE (RS)','Inventory Qty (RS)']];for(const r of toteManualResults.value)data.push([r.ean,r.tote+',',r.rsQty]);const ws=XLSX.utils.aoa_to_sheet(data);XLSX.utils.book_append_sheet(wb,ws,'Wyniki');XLSX.writeFile(wb,'Manual_SKU_Tote_Result.xlsx');showToast('Wygenerowano plik','success','EXPORTED');}
async function toteCopyManualToClipboard(){if(!toteManualResults.value.length)return;const lines=['EAN (SKU)\tTOTE (RS)\tInventory Qty (RS)'];for(const r of toteManualResults.value){const toteWithComma=r.tote?r.tote+',':'';lines.push([r.ean,toteWithComma,r.rsQty].join('\t'));}const text=lines.join('\n');try{await navigator.clipboard.writeText(text);showToast('Skopiowano do schowka','success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast('Skopiowano','success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}}

// ==================== RS → Scalanie Geek (VBA SCALANIE_GEEK) ====================
// Uses the existing RS inventory records; no extra Excel upload or duplicate database.
const rsScalGeek=reactive({smallQty:3,minimumMax:10,filterMax:true,query:'',ran:false,selected:[]});
const rsScalGeekSource=ref([]);
const rsScalGeekSort=ref('smallSum');
const rsScalGeekSortDirection=ref('desc');
function rsScalGeekSetSort(key){
 if(rsScalGeekSort.value===key){rsScalGeekSortDirection.value=rsScalGeekSortDirection.value==='desc'?'asc':'desc';}
 else{rsScalGeekSort.value=key;rsScalGeekSortDirection.value='desc';}
 rsScalGeekPage.value=1;
}
const rsScalGeekPage=ref(1);
const rsScalGeekPageSize=100;
const rsScalGeekHeaders=['SKU Code','Liczba tote','Laczna ilosc sztuk w totach','Maksymalna ilosc w tote','Liczba tote z iloscia <= 3','Ilosc sztuk w tote <= 3'];
function rsScalGeekRun(){
 if(!toteRsLoaded.value||toteRs.loading){showToast(eMsg('Najpierw wczytaj bazę RS','Сначала загрузите базу RS','Load the RS database first','Спочатку завантажте базу RS'),'warning','SELECT');return;}
 const grouped=new Map();
 for(const row of toteRs.records){
  const sku=String(row.ean??'').trim();
  // Source RS worker already discards blank SKU; use the same parsed RS database as the other RS tools.
  let item=grouped.get(sku);
  if(!item){item={sku,qtys:[],total:0,max:-Infinity,count:0};grouped.set(sku,item);}
  const qty=Number.isFinite(Number(row.qty))?Number(row.qty):0;
  item.qtys.push(qty);item.total+=qty;item.max=Math.max(item.max,qty);item.count++;
 }
 rsScalGeekSource.value=markRaw([...grouped.values()]);rsScalGeek.selected=[];rsScalGeek.ran=true;rsScalGeekPage.value=1;
 showToast(eMsg('Przeanalizowano SKU: ','Проанализировано SKU: ','Analyzed SKUs: ','Проаналізовано SKU: ')+grouped.size,'success','ANALYZED');
}
const rsScalGeekThreshold=computed(()=>{const n=Number(rsScalGeek.smallQty);return Number.isFinite(n)?Math.max(0,n):3;});
const rsScalGeekMaxFilter=computed(()=>{const n=Number(rsScalGeek.minimumMax);return Number.isFinite(n)?Math.max(0,n):10;});
const rsScalGeekRows=computed(()=>{
 if(!rsScalGeek.ran)return [];
 const low=rsScalGeekThreshold.value,minMax=rsScalGeekMaxFilter.value;
 const query=String(rsScalGeek.query||'').trim().toLowerCase();
 const list=[];
 for(const base of rsScalGeekSource.value){
  if(rsScalGeek.filterMax&&base.max<minMax)continue;
  if(query&&!base.sku.toLowerCase().includes(query))continue;
  let smallCount=0,smallSum=0;
  for(const qty of base.qtys)if(qty<=low){smallCount++;smallSum+=qty;}
  list.push({sku:base.sku,count:base.count,total:base.total,max:base.max,smallCount,smallSum});
 }
 const key=rsScalGeekSort.value;
 const direction=rsScalGeekSortDirection.value==='desc'?-1:1;
 list.sort((a,b)=>{
  const difference=key==='sku' ? a.sku.localeCompare(b.sku,undefined,{numeric:true,sensitivity:'base'}) : (a[key]-b[key]);
  return direction*difference || a.sku.localeCompare(b.sku,undefined,{numeric:true,sensitivity:'base'});
 });
 return list;
});
const rsScalGeekStats=computed(()=>({all:rsScalGeekSource.value.length,visible:rsScalGeekRows.value.length,removed:rsScalGeekSource.value.length-rsScalGeekRows.value.length,smallTotes:rsScalGeekRows.value.reduce((sum,r)=>sum+r.smallCount,0),smallPieces:rsScalGeekRows.value.reduce((sum,r)=>sum+r.smallSum,0)}));
const rsScalGeekPaged=computed(()=>rsScalGeekRows.value.slice((rsScalGeekPage.value-1)*rsScalGeekPageSize,rsScalGeekPage.value*rsScalGeekPageSize));
const rsScalGeekPages=computed(()=>Math.max(1,Math.ceil(rsScalGeekRows.value.length/rsScalGeekPageSize)));
watch(()=>[rsScalGeek.smallQty,rsScalGeek.minimumMax,rsScalGeek.filterMax,rsScalGeek.query,rsScalGeekSort.value,rsScalGeekSortDirection.value],()=>{rsScalGeekPage.value=1;});
watch(()=>toteRs.records,()=>{rsScalGeek.ran=false;rsScalGeekSource.value=[];rsScalGeek.selected=[];rsScalGeekPage.value=1;});
function rsScalGeekToggle(sku){const index=rsScalGeek.selected.indexOf(sku);if(index<0)rsScalGeek.selected.push(sku);else rsScalGeek.selected.splice(index,1);}
function rsScalGeekSelectVisible(){const current=new Set(rsScalGeek.selected);const visible=rsScalGeekRows.value.map(r=>r.sku);const all=visible.every(x=>current.has(x));for(const sku of visible){if(all)current.delete(sku);else current.add(sku);}rsScalGeek.selected=[...current];}
function rsScalGeekExport(){
 if(!rsScalGeekRows.value.length)return;
 const active=new Set(rsScalGeek.selected);
 const out=active.size?rsScalGeekRows.value.filter(r=>active.has(r.sku)):rsScalGeekRows.value;
 const low=rsScalGeekThreshold.value;
 const data=[['SKU Code','Liczba tote','Laczna ilosc sztuk w totach','Maksymalna ilosc w tote',`Liczba tote z iloscia <= ${low}`,`Ilosc sztuk w tote <= ${low}`]];
 for(const r of out)data.push([String(r.sku),r.count,r.total,r.max,r.smallCount,r.smallSum]);
 const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(data);
 ws['!cols']=[{wch:22},{wch:17},{wch:30},{wch:27},{wch:29},{wch:27}];
 for(let i=2;i<=out.length+1;i++){const cell=ws['A'+i];if(cell){cell.t='s';cell.v=String(cell.v);cell.z='@';}}
 XLSX.utils.book_append_sheet(wb,ws,'SKU_Analysis');
 XLSX.writeFile(wb,'Scalanie_Geek_SKU_Analysis.xlsx');
}
async function rsScalGeekCopy(){
 const active=new Set(rsScalGeek.selected);
 const rows=active.size?rsScalGeekRows.value.filter(r=>active.has(r.sku)):rsScalGeekRows.value;
 if(!rows.length)return;
 const low=rsScalGeekThreshold.value;
 const header=['SKU Code','Liczba tote','Laczna ilosc sztuk w totach','Maksymalna ilosc w tote',`Liczba tote z iloscia <= ${low}`,`Ilosc sztuk w tote <= ${low}`].join('\t');
 const content=[header,...rows.map(r=>[r.sku,r.count,r.total,r.max,r.smallCount,r.smallSum].join('\t'))].join('\n');
 try{await navigator.clipboard.writeText(content);showToast(eMsg('Skopiowano','Скопировано','Copied','Скопійовано'),'success','COPIED');}catch(e){showToast(eMsg('Nie można skopiować','Не удалось скопировать','Copy failed','Не вдалося скопіювати'),'error','COPY');}
}

// ==================== MP (Audyt) ====================
// ==================== MP Scalanie ====================
// Shared location-prefix filter for Scalanie and Konsolidacja.
// Default includes all types and preserves the original unfiltered behavior.
const mpLocationPrefixes=ref(['MP1','MP2','MP3']);
const MP_LOCATION_PREFIXES=['MP1','MP2','MP3'];
function mpLocationAllowed(location){
 const selected=mpLocationPrefixes.value;
 if(selected.length===MP_LOCATION_PREFIXES.length)return true;
 const loc=String(location??'').trim().toUpperCase();
 return selected.some(prefix=>loc.startsWith(prefix));
}
function mpToggleLocationPrefix(prefix){
 if(!MP_LOCATION_PREFIXES.includes(prefix))return;
 const current=mpLocationPrefixes.value;
 if(current.includes(prefix)){
  if(current.length===1)return; // Keep one selected type at minimum.
  mpLocationPrefixes.value=current.filter(x=>x!==prefix);
 }else mpLocationPrefixes.value=MP_LOCATION_PREFIXES.filter(x=>current.includes(x)||x===prefix);
 scalanieDescriptionClear();scalaniePreClear();scalanieState.candidatePool=[];scalanieState.results=[];scalanieState.selectedLocations={};scalanieState.result=null;scalanieState.searched=false;
 konsolidacjaInvalidate();
}
const scalanieState=reactive({shelfChoice:'',eanChoice:'',abcChoice:'',skuMin:1,skuMax:3,exportQty:300,results:[],selectedLocations:{},result:null,searched:false,descriptionQuery:'',descriptionSelected:[],descriptionHistory:[],preQuery:'',preSelected:[],preExcluded:[],candidatePool:[],manualExcludedLocations:[],manualIncludedLocations:[]});
const SCALANIE_SHELF_OPTIONS=[
  {key:'1',label:'SHELF_S',desc:'Standardowe lokalizacje S',file:'SINSAY.csv'},
  {key:'2',label:'SHELF_L',desc:'Tylko SHELF_L',file:'SIAcc.csv'},
  {key:'3',label:'SHELF_L_PLUS',desc:'Tylko SHELF_L_PLUS',file:'SIAcc.csv'},
  {key:'4',label:'SHELF_L + SHELF_L_PLUS',desc:'Wszystkie lokalizacje L',file:'SIAcc.csv'},
  {key:'5',label:'SHELF_2L',desc:'Tylko SHELF_2L',file:'SILad.csv'},
  {key:'6',label:'SHELF_XXL',desc:'Tylko SHELF_XXL',file:'SILad.csv'},
  {key:'7',label:'SHELF_2L + SHELF_XXL',desc:'Wszystkie lokalizacje duzego gabarytu',file:'SILad.csv'}
];
const SCALANIE_ABC_OPTIONS=[{key:'1',label:'A'},{key:'2',label:'B'},{key:'3',label:'C'},{key:'4',label:'D'},{key:'5',label:'A + B'},{key:'6',label:'C + D'},{key:'7',label:'A + B + C + D'}];
const SCALANIE_NEED_EAN=['1','5','6','7'];
const scalanieNeedEan=computed(()=>SCALANIE_NEED_EAN.includes(scalanieState.shelfChoice));
const scalanieCanRun=computed(()=>toteMp.records.length>0&&scalanieState.shelfChoice!==''&&scalanieState.abcChoice!=='');
function scalanieMatchShelf(locType,mode){if(mode==='')return false;switch(mode){case '1':return locType==='SHELF_S';case '2':return locType==='SHELF_L';case '3':return locType==='SHELF_L_PLUS';case '4':return locType==='SHELF_L'||locType==='SHELF_L_PLUS';case '5':return locType==='SHELF_2L';case '6':return locType==='SHELF_XXL';case '7':return locType==='SHELF_2L'||locType==='SHELF_XXL';default:return false;}}
function scalanieMatchABC(abc,mode){const v=String(abc).trim().toUpperCase();switch(mode){case '1':return v==='A';case '2':return v==='B';case '3':return v==='C';case '4':return v==='D';case '5':return v==='A'||v==='B';case '6':return v==='C'||v==='D';case '7':return v==='A'||v==='B'||v==='C'||v==='D';default:return false;}}
function scalanieMatchEAN(count,mode){if(mode==='1')return count===1;return count>1;}
function scalanieBlank(v){if(v===undefined||v===null)return true;return String(v).trim()==='';}
// v3.13.0: progressive TECHNICAL DESCRIPTION exclusions, scoped to current Wyniki.
function scalanieDescriptionNormalize(value){return String(value??'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Ł/g,'L').replace(/_/g,' ').replace(/\s+/g,' ').trim();}
// Keep all Wyniki rows visible; description exclusions operate on the existing checkboxes.
const scalanieVisibleResults=computed(()=>scalanieState.results);
const scalanieDescriptionActiveCount=computed(()=>scalanieState.result?.exported ?? 0);
const scalanieDescriptionVariants=computed(()=>{const q=scalanieDescriptionNormalize(scalanieState.descriptionQuery);if(!q)return [];const active=new Set(scalanieState.results.filter(r=>scalanieState.selectedLocations[r.location]===true).map(r=>r.location));const names=new Map();for(const r of scalanieState.candidatePool){if(!active.has(r.location))continue;const d=String(r.technicalDescription||'').trim();if(d&&scalanieDescriptionNormalize(d).includes(q)){const key=scalanieDescriptionNormalize(d);if(!names.has(key))names.set(key,d);}}return [...names.values()].sort((a,b)=>a.localeCompare(b,'pl'));});
// Pre-analysis description exclusions are applied to whole locations, not isolated item rows.
const scalaniePreVariants=computed(()=>{const q=scalanieDescriptionNormalize(scalanieState.preQuery);if(!q)return [];const names=new Map();for(const r of toteMp.records){if(!mpLocationAllowed(r.location))continue;const d=String(r.technicalDescription||'').trim();if(d&&scalanieDescriptionNormalize(d).includes(q)){const k=scalanieDescriptionNormalize(d);if(!names.has(k))names.set(k,d);}}return [...names.values()].sort((a,b)=>a.localeCompare(b,'pl'));});
function scalaniePreSelectAll(){const set=new Set(scalanieState.preSelected);for(const d of scalaniePreVariants.value)set.add(d);scalanieState.preSelected=[...set];}
function scalaniePreToggle(name){const i=scalanieState.preSelected.indexOf(name);if(i===-1)scalanieState.preSelected.push(name);else scalanieState.preSelected.splice(i,1);}
function scalaniePreExclude(){const previous=new Set(scalanieState.preExcluded.map(scalanieDescriptionNormalize));for(const d of scalanieState.preSelected){if(!previous.has(scalanieDescriptionNormalize(d))){scalanieState.preExcluded.push(d);previous.add(scalanieDescriptionNormalize(d));}}scalanieState.preSelected=[];scalanieState.preQuery='';}
function scalaniePreRemove(name){scalanieState.preExcluded=scalanieState.preExcluded.filter(v=>v!==name);}
function scalaniePreClear(){scalanieState.preExcluded=[];scalanieState.preSelected=[];scalanieState.preQuery='';}
// v3.13.0: fixed Wyniki set. No refill or slider. All exclusions only uncheck existing locations.
// Index descriptions across all eligible rows, so a mixed location is excluded as a whole.
function scalanieDescriptionLocations(variants, onlyChecked=false){
  const names=new Set(variants.map(scalanieDescriptionNormalize));
  const inResults=new Set(scalanieState.results.map(r=>r.location));
  const matched=new Set();
  for(const row of scalanieState.candidatePool){
    if(!inResults.has(row.location))continue;
    if(onlyChecked && scalanieState.selectedLocations[row.location]!==true)continue;
    if(names.has(scalanieDescriptionNormalize(row.technicalDescription)))matched.add(row.location);
  }
  return [...matched];
}
function scalanieUpdateSelectedCount(){
  if(!scalanieState.result)return;
  scalanieState.result.exported=scalanieState.results.reduce((n,r)=>n+(scalanieState.selectedLocations[r.location]===true?1:0),0);
}
function scalanieDescriptionExclude(){
  if(!scalanieState.descriptionSelected.length)return;
  const locations=scalanieDescriptionLocations(scalanieState.descriptionSelected,true);
  if(!locations.length)return;
  scalanieState.descriptionHistory.push({label:scalanieState.descriptionQuery.trim()||'TECHNICAL DESCRIPTION',variants:[...scalanieState.descriptionSelected],locations});
  for(const location of locations)scalanieState.selectedLocations[location]=false;
  scalanieState.descriptionQuery='';
  scalanieState.descriptionSelected=[];
  scalanieUpdateSelectedCount();
  showToast(tr('Odznaczono lokalizacje')+': '+locations.length,'info','INFO');
}
function scalanieDescriptionUndo(index){
  const [step]=scalanieState.descriptionHistory.splice(index,1);
  if(!step)return;
  const stillExcluded=new Set(scalanieState.descriptionHistory.flatMap(s=>s.locations));
  const manuallyUnchecked=new Set(scalanieState.manualExcludedLocations);
  for(const location of step.locations){
    if(!stillExcluded.has(location)&&!manuallyUnchecked.has(location))scalanieState.selectedLocations[location]=true;
  }
  scalanieState.descriptionSelected=[];
  scalanieUpdateSelectedCount();
}
function scalanieDescriptionClear(){
  const history=scalanieState.descriptionHistory;
  if(history.length){
    const manuallyUnchecked=new Set(scalanieState.manualExcludedLocations);
    for(const location of new Set(history.flatMap(s=>s.locations))){
      if(!manuallyUnchecked.has(location))scalanieState.selectedLocations[location]=true;
    }
  }
  scalanieState.descriptionHistory=[];
  scalanieState.descriptionSelected=[];
  scalanieState.descriptionQuery='';
  scalanieUpdateSelectedCount();
}
function scalanieManualToggle(location,checked){
  scalanieState.selectedLocations[location]=checked;
  const manual=new Set(scalanieState.manualExcludedLocations);
  if(checked)manual.delete(location);else manual.add(location);
  scalanieState.manualExcludedLocations=[...manual];
  scalanieUpdateSelectedCount();
}
function scalanieManualToggleAll(checked){
  for(const row of scalanieState.results)scalanieState.selectedLocations[row.location]=checked;
  scalanieState.manualExcludedLocations=checked?[]:scalanieState.results.map(r=>r.location);
  scalanieUpdateSelectedCount();
}
function scalanieDescriptionSelectAll(){const choices=new Set(scalanieState.descriptionSelected);for(const name of scalanieDescriptionVariants.value)choices.add(name);scalanieState.descriptionSelected=[...choices];}
function scalanieDescriptionToggle(name){const i=scalanieState.descriptionSelected.indexOf(name);if(i<0)scalanieState.descriptionSelected.push(name);else scalanieState.descriptionSelected.splice(i,1);}
function scalanieRun(){
  if(!scalanieCanRun.value)return;
  const recs=toteMp.records.filter(r=>mpLocationAllowed(r.location));
  const dict=new Map();
  for(const r of recs){if(r.ean)dict.set(r.ean,(dict.get(r.ean)||0)+1);}
  const min=scalanieState.skuMin,max=scalanieState.skuMax;
  const exportQty=Math.max(1,Math.floor(Number(scalanieState.exportQty)||1));
  const shelfMode=scalanieState.shelfChoice;
  const eanMode=scalanieNeedEan.value?scalanieState.eanChoice||'2':'2';
  const abcMode=scalanieState.abcChoice;
  const blockedDescriptions=new Set(scalanieState.preExcluded.map(scalanieDescriptionNormalize));
  const blockedLocations=new Set();
  if(blockedDescriptions.size){
    for(const r of recs)if(blockedDescriptions.has(scalanieDescriptionNormalize(r.technicalDescription)))blockedLocations.add(r.location);
  }
  const out=[];
  for(const r of recs){
    const eanCount=dict.get(r.ean)||0;
    if(!blockedLocations.has(r.location)&&scalanieMatchShelf(r.locationType,shelfMode)&&scalanieMatchABC(r.abc,abcMode)&&r.qty>=min&&r.qty<=max&&scalanieBlank(r.raw4)&&scalanieBlank(r.raw5)&&scalanieBlank(r.raw15)&&scalanieBlank(r.raw16)&&scalanieMatchEAN(eanCount,eanMode))out.push(r);
  }
  const sorted=[...out].sort((a,b)=>a.location.localeCompare(b.location));
  const seen=new Set(),selected=[];
  for(const r of sorted){
    if(seen.has(r.location))continue;
    seen.add(r.location);
    selected.push(r);
    if(selected.length>=exportQty)break;
  }
  scalanieState.descriptionHistory=[];
  scalanieState.descriptionSelected=[];
  scalanieState.descriptionQuery='';
  scalanieState.manualExcludedLocations=[];
  scalanieState.manualIncludedLocations=[];
  // Keep all qualifying rows to detect descriptions of mixed locations in Wyniki.
  scalanieState.candidatePool=markRaw(sorted);
  scalanieState.results=selected;
  scalanieState.selectedLocations=Object.fromEntries(selected.map(r=>[r.location,true]));
  scalanieState.result={totalFound:out.length,exported:selected.length,shelfMode,eanMode,abcMode,eanCount:dict.size};
  scalanieState.searched=true;
  showToast(`Scalanie: ${out.length} rekordow, wyeksportowano ${selected.length}`,'success','ANALYZED');
}
function scalanieExportCSV(){if(!scalanieState.results.length)return;const shelfOpt=SCALANIE_SHELF_OPTIONS.find(o=>o.key===scalanieState.shelfChoice);const fileName=shelfOpt?shelfOpt.file:'Scalanie.csv';const lines=scalanieVisibleResults.value.filter(r=>scalanieState.selectedLocations[r.location]===true).map(r=>r.location);if(!lines.length){showToast(tr('Nie zaznaczono żadnych lokalizacji'),'warning','SELECT');return;}const csv=lines.join('\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=fileName;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);showToast(`Wyeksportowano: ${fileName}`,'success','EXPORTED');}
async function scalanieCopyClipboard(){if(!scalanieState.results.length)return;const selected=scalanieVisibleResults.value.filter(r=>scalanieState.selectedLocations[r.location]===true);if(!selected.length){showToast(tr('Nie zaznaczono żadnych lokalizacji'),'warning','SELECT');return;}const text=selected.map(r=>r.location).join('\n');try{await navigator.clipboard.writeText(text);showToast(tr('Skopiowano {count} lokalizacji').replace('{count}',selected.length),'success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast(tr('Skopiowano {count} lokalizacji').replace('{count}',selected.length),'success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}}
function scalanieReset(){
  scalanieDescriptionClear();
  scalanieState.shelfChoice='';scalanieState.eanChoice='';scalanieState.abcChoice='';
  scalanieState.skuMin=1;scalanieState.skuMax=3;scalanieState.exportQty=300;
  scalanieState.manualExcludedLocations=[];scalanieState.manualIncludedLocations=[];
  scalaniePreClear();scalanieState.candidatePool=[];
  scalanieState.results=[];scalanieState.selectedLocations={};
  scalanieState.result=null;scalanieState.searched=false;
}

const scalanieTab=ref('scalanie');
const konsolidacja=reactive({percent:20,minLocations:5,result:null,top:[],report:[],open:{},sel:{},started:{}});
// Session-only flag for the exact report location set, independent of filters or copying.
// Sorting makes the marker stable even if the same rows are returned in a different order.
function konsolidacjaWorkKey(e){
 return JSON.stringify([e.ean,e.mainLoc,e.mainType,e.maxItems,e.small.map(r=>JSON.stringify([r.loc,r.type,r.qty])).sort()]);
}
function konsolidacjaIsStarted(e){return konsolidacja.started[e.workKey]===true;}
function konsolidacjaSetStarted(e,checked){
 if(checked)konsolidacja.started[e.workKey]=true;
 else delete konsolidacja.started[e.workKey];
}
function konsolidacjaRoundHalfEven(v){const n=Number(v)||0;const f=Math.floor(n),d=n-f;if(d<0.5)return f;if(d>0.5)return f+1;return f%2===0?f:f+1;}
function konsolidacjaInvalidate(newBase=false){konsolidacja.result=null;konsolidacja.top=[];konsolidacja.report=[];konsolidacja.open={};konsolidacja.sel={};if(newBase)konsolidacja.started={};}
function konsolidacjaClearResult(){konsolidacjaInvalidate();}
function konsolidacjaReset(){konsolidacja.percent=20;konsolidacja.minLocations=5;konsolidacjaInvalidate();}
function konsolidacjaRun(){
if(!toteMpLoaded.value||toteMp.loading)return;
const pct=Number(konsolidacja.percent);
if(!isFinite(pct)||pct<1||pct>50){showToast('Próg analizy: podaj wartość od 1 do 50%','warning','INPUT');return;}
const minLoc=Number(konsolidacja.minLocations);
if(!Number.isInteger(minLoc)||minLoc<1){showToast('Minimalna liczba lokalizacji: podaj liczbę całkowitą co najmniej 1','warning','INPUT');return;}
const dict=new Map();
for(const r of toteMp.records){
if(!mpLocationAllowed(r.location))continue;
const ean=String(r.ean||'').trim();if(!ean)continue;
const loc=String(r.location||'').trim();
const qty=Number(r.qty)||0;
let d=dict.get(ean);
if(!d){d={mainLoc:loc,mainType:String(r.locationType||'').trim(),maxItems:qty,rows:[],descriptions:new Set()};dict.set(ean,d);}
else if(qty>d.maxItems){d.mainLoc=loc;d.mainType=String(r.locationType||'').trim();d.maxItems=qty;}
const description=String(r.technicalDescription||'').trim();
if(description)d.descriptions.add(description);
d.rows.push({loc,qty,type:String(r.locationType||'').trim()});
}
const arr=[];
for(const [ean,d] of dict){
const smallLimit=d.maxItems*(pct/100);
let smallCount=0;const small=[];
for(const e of d.rows){
if(e.loc!==d.mainLoc&&e.qty>0&&e.qty<=smallLimit){smallCount++;small.push(e);}
}
arr.push({ean,descriptions:[...d.descriptions],mainLoc:d.mainLoc,mainType:d.mainType,maxItems:d.maxItems,allCount:d.rows.length,smallLimit,smallCount,small});
}
// Same descending smallCount ranking criterion in O(n log n); ties retain source order rather than the former arbitrary swap order.
arr.sort((a,b)=>b.smallCount-a.smallCount);
konsolidacja.top=arr.slice(0,10);
konsolidacja.report=arr.filter(e=>e.smallCount>0&&e.smallCount>=minLoc).map(e=>({...e,limitRounded:konsolidacjaRoundHalfEven(e.smallLimit),workKey:konsolidacjaWorkKey(e)}));
konsolidacja.open={};konsolidacja.sel={};
for(const e of konsolidacja.report){konsolidacja.open[e.ean]=false;konsolidacja.sel[e.ean]=e.small.map(()=>true);}
const totalSmall=konsolidacja.report.reduce((s,e)=>s+e.smallCount,0);
const totalSmallQty=konsolidacja.report.reduce((s,e)=>s+e.small.reduce((x,y)=>x+y.qty,0),0);
konsolidacja.result={percent:pct,minLocations:minLoc,liczbaEAN:konsolidacja.report.length,totalEAN:arr.length,totalSmall,totalSmallQty};
showToast(`Analiza konsolidacji zakończona — EAN w raporcie: ${konsolidacja.report.length}`,'success','ANALYZED');
}
async function konsolidacjaCopyText(text,okMsg){try{await navigator.clipboard.writeText(text);showToast(okMsg,'success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy');}catch(e2){ok=false;}document.body.removeChild(ta);showToast(ok?okMsg:'Nie udało się skopiować',ok?'success':'error',ok?'COPIED':'COPY');}}
async function konsolidacjaCopyEan(){if(!konsolidacja.report.length)return;const text=konsolidacja.report.map(e=>e.ean).join('\n');await konsolidacjaCopyText(text,`Skopiowano ${konsolidacja.report.length} EAN`);}
function konsolidacjaToggle(ean){konsolidacja.open[ean]=!konsolidacja.open[ean];}
function konsolidacjaSelCount(e){const arr=konsolidacja.sel[e.ean];if(!arr)return 0;return arr.filter(Boolean).length;}
function konsolidacjaIsAllSel(e){const arr=konsolidacja.sel[e.ean];if(!arr||!e.small.length)return false;return arr.every(Boolean);}
function konsolidacjaSelAll(e){const arr=konsolidacja.sel[e.ean];if(!arr)return;const all=konsolidacjaIsAllSel(e);for(let i=0;i<arr.length;i++)arr[i]=!all;}
async function konsolidacjaCopyCard(e){const arr=konsolidacja.sel[e.ean];if(!arr)return;const lines=[];for(let i=0;i<e.small.length;i++){if(arr[i])lines.push(e.small[i].loc);}if(!lines.length){showToast('Zaznacz przynajmniej jedną lokalizację','warning','SELECT');return;}await konsolidacjaCopyText(lines.join('\n'),`Skopiowano ${lines.length} lokalizacji (${e.ean})`);}

const mpAuditBrand=ref('sinsay');
// MOHITO: select which non-MP2 location families are included.
const mpAuditMohitoTypes=ref(['MP1','MP3']);
function mpAuditToggleMohitoType(type){
 const current=mpAuditMohitoTypes.value;
 if(current.includes(type)){if(current.length===1)return;mpAuditMohitoTypes.value=current.filter(v=>v!==type);}
 else mpAuditMohitoTypes.value=[...current,type];
}
// Only location-prefix filtering changes with the brand. All other rules remain intact.
function mpAuditLocationAllowed(value){
 const location=String(value??'').trim().toUpperCase();
 return mpAuditBrand.value==='mohito'
  ? (mpAuditMohitoTypes.value.some(prefix=>location.startsWith(prefix)) || (!location.startsWith('MP1')&&!location.startsWith('MP2')&&!location.startsWith('MP3')))
  : !location.startsWith('MP1')&&!location.startsWith('MP3');
}
function mpAuditClearResults(){audyt.result=null;formatka59.result=null;mdt.result=null;mdt.etap2=null;mdt.selectedLoc=new Set();stock.result=null;stock.selectedPeriods=new Set();stock.selectedLoc=new Set();}
watch(mpAuditBrand,mpAuditClearResults);
watch(mpAuditMohitoTypes,mpAuditClearResults);
const audytTab=ref('al_audyt');
// Remember the MP sub-tab when opening Kreseczki from its shortcut.
const kreseczkiReturnTab=ref('');
function openKreseczkiFromMp(){kreseczkiReturnTab.value=audytTab.value;view.value='kreseczki';}
function closeKreseczki(){if(kreseczkiReturnTab.value){audytTab.value=kreseczkiReturnTab.value;mpView.value='audyt';view.value='mp';kreseczkiReturnTab.value='';}else{view.value=mobileLite?'hub':'inne';}}

const audyt=reactive({rows:[],formatkaRows:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',result:null});
const formatka59=reactive({result:null});
Object.defineProperty(audyt,'loaded',{get(){return this.rows.length>0;}});
function audytOnFile(e){const f=e.target.files[0];if(!f)return;audyt.loading=true;audyt.progress.percent=0;audyt.progress.label=STAGE_LABELS.read;audyt.result=null;formatka59.result=null;const reader=new FileReader();reader.onload=ev=>{const buffer=ev.target.result;const worker=createAudytWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=60+Math.floor(d.percent*0.35);audyt.progress.percent=Math.min(pct,99);audyt.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){audyt.progress.percent=100;audyt.progress.label='Gotowe';setTimeout(()=>{audyt.rows=markRaw(d.records);if(d.formatkaRecords)audyt.formatkaRows=markRaw(d.formatkaRecords);audyt.fileName=f.name;audyt.loading=false;mrRobotDisposeWorker(worker);mrLoadSuccess(e,`Audyt: ${d.records.length} wierszy (arkusz: ${d.sheetName})`,{module:'mp',target:'mp-audit',name:'AL_AUDYT',file:f.name,metrics:{rows:d.records.length}});},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);audyt.loading=false;audyt.progress.percent=0;audyt.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot Audit Worker error',err);mrRobotDisposeWorker(worker);audyt.loading=false;audyt.progress.percent=0;audyt.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};worker.postMessage({buffer,kind:'AUDYT'});};reader.onerror=()=>{audyt.loading=false;showToast('Błąd czytania pliku','error','FILE_READ');};reader.readAsArrayBuffer(f);}
function audytOnDrop(e){audyt.drag=false;const f=e.dataTransfer.files[0];if(f)audytOnFile({target:{files:[f]}});}
function audytReset(){audyt.rows=[];audyt.formatkaRows=[];audyt.fileName='';audyt.savedAt='';audyt.result=null;formatka59.result=null;audyt.progress.percent=0;audyt.progress.label='';}
function audytRunAnalysis(){
if(!audyt.rows.length){showToast('Brak danych','warning','NO_DATA');return;}
let correctLoc=0,shortage=0,surplus=0;
const dict=new Map();
for(const r of audyt.rows){
if(!mpAuditLocationAllowed(r.location))continue;
const inc=String(r.incident||'').toLowerCase().trim();
if(inc==='-'||inc===''){correctLoc++;}
else if(inc.indexOf('shortage')>=0){shortage++;}
else if(inc.indexOf('surplus')>=0){surplus++;}
const info=String(r.info||'').trim();
if(info!==''&&info!=='INFO'){
if(!dict.has(info))dict.set(info,[0,0,0]);
const arr=dict.get(info);
if(inc.indexOf('shortage')>=0){arr[0]=arr[0]+1;}
else if(inc.indexOf('surplus')>=0){arr[1]=arr[1]+1;}
arr[2]=arr[2]+1;
dict.set(info,arr);
}
}
const totalLoc=correctLoc+shortage+surplus;
const errorLoc=shortage+surplus;
const odsetek=totalLoc>0?errorLoc/totalLoc:0;
const infoRows=[];
let totalShort=0,totalSurp=0,totalAll=0;
for(const [name,arr] of dict.entries()){
const sh=arr[0],su=arr[1],tt=arr[2];
const od=tt>0?(sh+su)/tt:0;
infoRows.push({name,shortage:sh,surplus:su,total:tt,odsetek:od});
totalShort+=sh;totalSurp+=su;totalAll+=tt;
}
audyt.result={correctLoc,shortage,surplus,totalLoc,errorLoc,odsetek,infoRows,totalShort,totalSurp,totalAll};
showToast(`Gotowe! Poprawne: ${correctLoc}, Braki: ${shortage}, Nadwyżki: ${surplus}`,'success','ANALYZED');
}
function audytExportExcel(){
if(!audyt.result)return;
const wb=XLSX.utils.book_new();
const wsData=[];
wsData.push([]);wsData.push([]);wsData.push([]);wsData.push([]);wsData.push([]);
wsData.push(['','','','','Lokacje poprawne:',audyt.result.correctLoc]);
wsData.push(['','','','','Lokacje z brakami:',audyt.result.shortage]);
wsData.push(['','','','','Lokacje z nadwyzkami:',audyt.result.surplus]);
wsData.push(['','','','','Total lokacje:',audyt.result.totalLoc]);
wsData.push(['','','','','Bledne:',audyt.result.errorLoc]);
wsData.push(['','','','','odsetek:',audyt.result.odsetek]);
wsData.push([]);
wsData.push(['','','','','','','','','','INFO','Shortage','Surplus','Total','odsetek']);
for(const r of audyt.result.infoRows){
wsData.push(['','','','','','','','','',r.name,r.shortage,r.surplus,r.total,r.odsetek]);
}
const totalOd=audyt.result.totalAll>0?(audyt.result.totalShort+audyt.result.totalSurp)/audyt.result.totalAll:0;
wsData.push(['','','','','','','','','','TOTAL',audyt.result.totalShort,audyt.result.totalSurp,audyt.result.totalAll,totalOd]);
const ws=XLSX.utils.aoa_to_sheet(wsData);
ws['!cols']=[{wch:10},{wch:10},{wch:10},{wch:10},{wch:22},{wch:12},{wch:10},{wch:10},{wch:3},{wch:28},{wch:12},{wch:12},{wch:12},{wch:12}];
const thinBorder={style:'thin',color:{rgb:'BFBFBF'}};
const borderAll={top:thinBorder,bottom:thinBorder,left:thinBorder,right:thinBorder};
for(let r=5;r<=10;r++){
for(let c=4;c<=5;c++){
const ref=XLSX.utils.encode_cell({r,c});
if(!ws[ref])ws[ref]={t:'s',v:''};
ws[ref].s={font:{name:'Calibri',sz:11,bold:c===4,color:{rgb:'000000'}},fill:{fgColor:{rgb:'F5F5F5'}},alignment:{horizontal:c===5?'right':'left',vertical:'center'},border:borderAll};
}
}
const f11=XLSX.utils.encode_cell({r:10,c:5});
if(ws[f11]){ws[f11].z='0.0%';}
for(let c=9;c<=13;c++){
const ref=XLSX.utils.encode_cell({r:12,c});
if(!ws[ref])ws[ref]={t:'s',v:''};
ws[ref].s={font:{name:'Calibri',sz:11,bold:true,color:{rgb:'000000'}},fill:{fgColor:{rgb:'E6E6E6'}},alignment:{horizontal:c===9?'left':'center',vertical:'center'},border:borderAll};
}
const totalRowIdx=13+audyt.result.infoRows.length;
for(let c=9;c<=13;c++){
const ref=XLSX.utils.encode_cell({r:totalRowIdx,c});
if(!ws[ref])ws[ref]={t:'s',v:''};
ws[ref].s={font:{name:'Calibri',sz:11,bold:true,color:{rgb:'000000'}},fill:{fgColor:{rgb:'E6E6E6'}},alignment:{horizontal:c===9?'left':'center',vertical:'center'},border:borderAll};
}
const odsetekCol=13;
for(let i=0;i<audyt.result.infoRows.length;i++){
const rowIdx=13+i;
const r=audyt.result.infoRows[i];
const ref=XLSX.utils.encode_cell({r:rowIdx,c:odsetekCol});
if(ws[ref]){
ws[ref].z='0.0%';
let fillColor='C8F0C8';
if(r.odsetek>0.1)fillColor='FFC8C8';
else if(r.odsetek>=0.05)fillColor='FFEBB4';
ws[ref].s={font:{name:'Calibri',sz:11,color:{rgb:'000000'}},fill:{fgColor:{rgb:fillColor}},alignment:{horizontal:'center',vertical:'center'},border:borderAll};
}
for(let c=9;c<=12;c++){
const rr=XLSX.utils.encode_cell({r:rowIdx,c});
if(ws[rr]){ws[rr].s={font:{name:'Calibri',sz:11,color:{rgb:'000000'}},alignment:{horizontal:c===9?'left':'center',vertical:'center'},border:borderAll};}
}
}
const totalOdRef=XLSX.utils.encode_cell({r:totalRowIdx,c:odsetekCol});
if(ws[totalOdRef]){
ws[totalOdRef].z='0.0%';
let fillColor='C8F0C8';
if(totalOd>0.1)fillColor='FFC8C8';
else if(totalOd>=0.05)fillColor='FFEBB4';
ws[totalOdRef].s={font:{name:'Calibri',sz:11,bold:true,color:{rgb:'000000'}},fill:{fgColor:{rgb:fillColor}},alignment:{horizontal:'center',vertical:'center'},border:borderAll};
}
XLSX.utils.book_append_sheet(wb,ws,'RAPORT');
XLSX.writeFile(wb,'AL_AUDYT_Report.xlsx');
showToast('Wygenerowano AL_AUDYT_Report.xlsx','success','EXPORTED');
}
async function audytCopyKpiValues(){
if(!audyt.result)return;
const vals=[
audyt.result.correctLoc,
audyt.result.shortage,
audyt.result.surplus,
audyt.result.totalLoc,
audyt.result.errorLoc,
(audyt.result.odsetek*100).toFixed(1).replace('.',',')+'%'
];
const text=vals.join('\n');
await konsolidacjaCopyText(text,'Skopiowano 6 wartości KPI (kolumna)');
}
async function audytCopyToClipboard(){
if(!audyt.result)return;
const lines=['INFO\tShortage\tSurplus\tTotal\tOdsetek'];
for(const r of audyt.result.infoRows){
lines.push([r.name,r.shortage,r.surplus,r.total,(r.odsetek*100).toFixed(1).replace('.',',')+'%'].join('\t'));
}
const totalOd=audyt.result.totalAll>0?(audyt.result.totalShort+audyt.result.totalSurp)/audyt.result.totalAll:0;
lines.push(['TOTAL',audyt.result.totalShort,audyt.result.totalSurp,audyt.result.totalAll,(totalOd*100).toFixed(1).replace('.',',')+'%'].join('\t'));
const text=lines.join('\n');
try{await navigator.clipboard.writeText(text);showToast('Skopiowano do schowka','success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast('Skopiowano','success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}
}

// ==================== AUDYT GEEK (RS) — Stocktake order ====================
const GEEK_REASON_MAP=[
['Shortage',['shortage','brak','нестач']],
['surplus',['surplus','nadwy','надлиш']],
['Extra sku',['extra sku','dodatkowe sku','зайвий sku']],
['Major damage',['major damage','powazne uszkodzenie','poważne uszkodzenie','значні']]
];
const GEEK_CATS=[
{key:'Shortage',label:'Shortage',cls:'red',ico:'🔻'},
{key:'surplus',label:'Surplus',cls:'orange',ico:'🔺'},
{key:'Extra sku',label:'Extra sku',cls:'purple',ico:'📦'},
{key:'Major damage',label:'Major damage',cls:'gray',ico:'🛠️'}
];
const geek=reactive({drag:false,loading:false,progress:{percent:0,label:''},fileName:'',sheetName:'',result:null,filter:'',sel:{},opSel:{},savedAt:''});
function geekKeyOf(rec){return rec.key2;}
const geekListOptions=computed(()=>{if(!geek.result||!geek.result.recs)return[];const m=new Map();for(const r of geek.result.recs){const k=geekKeyOf(r);m.set(k,(m.get(k)||0)+1);}return [...m.entries()].map(([key,count])=>({key,count,label:key===''?'(bez nazwy)':key})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));});
const geekOpLabel=v=>v===''?'(brak operatora)':v;
const geekOpOptions=computed(()=>{if(!geek.result||!geek.result.recs||!geek.result.hasOp)return[];const all=new Map(),inSel=new Map();for(const r of geek.result.recs){all.set(r.op,(all.get(r.op)||0)+1);if(geek.sel[r.key2])inSel.set(r.op,(inSel.get(r.op)||0)+1);}return [...all.keys()].map(key=>({key,count:inSel.get(key)||0,label:geekOpLabel(key)})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));});
const geekOpSelCount=computed(()=>geekOpOptions.value.filter(o=>geek.opSel[o.key]).length);
const geekSelCount=computed(()=>geekListOptions.value.filter(o=>geek.sel[o.key]).length);
const GEEK_RET_KEY='AUDYT RET';
const geekRetMode=computed(()=>{const keys=geekListOptions.value.filter(o=>geek.sel[o.key]).map(o=>o.key);return keys.length>0&&keys.every(k=>String(k).toUpperCase()===GEEK_RET_KEY);});
const geekT1=computed(()=>{if(!geek.result||!geek.result.recs||geek.result.missing1.length)return null;
if(geekRetMode.value){const toty=new Set(),przeg=new Set(),totyBad=new Set(),przegBad=new Set();let sztuk=0,rows=0;
for(const r of geek.result.recs){if(!geek.sel[r.key2])continue;if(geek.result.hasOp&&!geek.opSel[r.op])continue;rows++;sztuk+=r.qty;const pref=r.shelf.length>=10?r.shelf.slice(0,10):r.shelf;toty.add(pref);przeg.add(r.shelf);if(r.exc==='YES'){totyBad.add(pref);przegBad.add(r.shelf);}}
return {ret:true,przeliczone:rows,totPrzel:toty.size,przegPrzel:przeg.size,sztuk,totPopr:toty.size-totyBad.size,przegBad:przegBad.size,sumaBad:totyBad.size};}
let poprawne=0,braki=0,nadwyzki=0,przepelnione=0,wada=0,przeliczone=0,bledne=0,sztuk=0;for(const r of geek.result.recs){if(!geek.sel[geekKeyOf(r)])continue;if(geek.result.hasOp&&!geek.opSel[r.op])continue;przeliczone++;sztuk+=r.qty;if(r.exc==='YES')bledne++;if(r.exc==='NO')poprawne++;if(r.cat==='Shortage')braki++;else if(r.cat==='surplus')nadwyzki++;else if(r.cat==='Extra sku')przepelnione++;else if(r.cat==='Major damage')wada++;}return {poprawne,braki,nadwyzki,przepelnione,wada,przeliczone,bledne,odsetek:przeliczone>0?bledne/przeliczone:0,sztuk};});
function geekSelectAll(v){const o={};for(const x of geekListOptions.value)o[x.key]=!!v;geek.sel=o;}
function geekOpSelectAll(v){const o={};for(const x of geekOpOptions.value)o[x.key]=!!v;geek.opSel=o;}
function geekResetFilters(){geekSelectAll(true);geekOpSelectAll(true);}

function geekRetCalc(list){const toty=new Set(),przeg=new Set(),totyBad=new Set(),przegBad=new Set();let sztuk=0;for(const r of list){sztuk+=r.qty;const pref=r.shelf.length>=10?r.shelf.slice(0,10):r.shelf;toty.add(pref);przeg.add(r.shelf);if(r.exc==='YES'){totyBad.add(pref);przegBad.add(r.shelf);}}return {totPrzel:toty.size,przegPrzel:przeg.size,sztuk,totPopr:toty.size-totyBad.size,przegBad:przegBad.size,sumaBad:totyBad.size};}
// AUDYT RET: grupowanie kategorii bledow po lokalizacji; liczba sztuk mieszanych jest sumowana osobno z Stocktake qty.
// Lokalizacje powtarzające się należą tylko do kategorii pomieszanych artykułów.
function geekRetDetails(list){
 // AUDYT RET: licz tylko wiersze z uzupelnionym Exception reason (AG).
 const errorRows=list.filter(r=>String(r.reason||'').trim()!=='');
 const mixedPieces=errorRows.reduce((sum,r)=>sum+(r.qty>0?r.qty:0),0);
 // Shelf bin wskazuje przegrodke (np. ...F1A, ...F2A).
 // Dla pomieszanych artykulow porownujemy wspolna lokalizacje
 // bez dwoch koncowych znakow (numer przegrodki + jej oznaczenie).
 const byLocation=new Map();
 for(const r of errorRows){
  const shelf=String(r.shelf||'').trim();
  if(!shelf)continue;
  const location=shelf.length>2?shelf.slice(0,-2):shelf;
  if(!byLocation.has(location))byLocation.set(location,[]);
  byLocation.get(location).push(r);
 }
 const out={mixedTots:0,mixedPieces:0,nadwyTots:0,nadwyPieces:0,brakTots:0,brakPieces:0,extraTots:0,extraPieces:0,damageTots:0,damagePieces:0,unlabelledTots:0,unlabelledPieces:0};
 for(const locationRows of byLocation.values()){
  if(locationRows.length>=2){
   out.mixedTots++;
   // POMIESZANYCH SZT. is summed once across all errorRows below.
   continue; // wszystkie wiersze tej lokalizacji wykluczone z innych bledow
  }
  const r=locationRows[0];
  const n=Math.max(0,r.n||0);
  if(r.cat==='surplus'){out.nadwyTots++;out.nadwyPieces+=n;}
  else if(r.cat==='Shortage'){out.brakTots++;out.brakPieces+=n;}
  else if(r.cat==='Extra sku'){out.extraTots++;out.extraPieces+=n;}
  else if(r.cat==='Major damage'){out.damageTots++;out.damagePieces+=n;}
 }
 out.mixedPieces=mixedPieces;
 return out;
}

const geekGroups=computed(()=>{if(!geek.result||!geek.result.recs||geek.result.missing2.length)return null;
const map=new Map();const retRecs=[];
for(const r of geek.result.recs){if(!r.key2)continue;if(!geek.sel[r.key2])continue;if(geek.result.hasOp&&!geek.opSel[r.op])continue;
if(r.key2.toUpperCase()===GEEK_RET_KEY){retRecs.push(r);continue;}
if(!map.has(r.key2)){const cats={};for(const c of GEEK_CATS)cats[c.key]={count:0,szt:0,skus:[]};map.set(r.key2,{name:r.key2,total:0,bledne:0,c:cats});}
const g=map.get(r.key2);g.total++;
if(r.exc==='YES'){g.bledne++;if(r.cat){const o=g.c[r.cat];o.count++;o.szt+=r.n;if(r.sku)o.skus.push(r.sku);}}}
const groups=[];
for(const g of map.values()){const cats=[];for(const c of GEEK_CATS){const o=g.c[c.key];if(o.count>0)cats.push({key:c.key,label:c.label,cls:c.cls,ico:c.ico,count:o.count,szt:o.szt,skus:o.skus,skuText:o.skus.join(', ')});}
const out={name:g.name,total:g.total,bledne:g.bledne,odsetek:g.total>0?g.bledne/g.total:0,cats};out.text=geekGroupText(out);groups.push(out);}
if(retRecs.length){const t=geekRetCalc(retRecs);const lines=[['TOTY PRZELICZONE',t.totPrzel,'blue'],['PRZEGRÓDKI PRZELICZONE',t.przegPrzel,'purple'],['SZTUKI PRZELICZONE',t.sztuk.toLocaleString('pl-PL'),'blue'],['TOTY POPRAWNE',t.totPopr,'green'],['PRZEGRÓDKI NIE POPRAWNE',t.przegBad,'red'],['SUMA NIEPOPRAWNYCH TOTÓW',t.sumaBad,'red']];
const d=geekRetDetails(retRecs);
lines.push(['ODSETEK BŁĘDÓW',geekPct(t.totPrzel?t.sumaBad/t.totPrzel:0,2),'red'],
 ['TOTY Z POMESZANYMI ART. W PRZEGRÓDKACH',d.mixedTots,'orange'],
 ['POMIESZANYCH SZT.',d.mixedPieces,'orange'],
 ['TOTY Z NADWE',d.nadwyTots,'orange'],['NADWE SZT.',d.nadwyPieces,'orange'],
 ['TOTY Z BRAKIEM',d.brakTots,'red'],['BRAK SZT.',d.brakPieces,'red'],
 ['TOTY PRZEPEŁNIONE',d.extraTots,'purple'],['PRZEPEŁNIONE SZT.',d.extraPieces,'purple'],
 ['TOTY Z WADĄ',d.damageTots,'red'],['WADA SZT.',d.damagePieces,'red'],
 ['TOTY Z ART. BEZ METKI',0,'gray'],['BRAK METKI SZT.',0,'gray']);
groups.push({name:'AUDYT RET',ret:true,lines,text:['AUDYT RET'].concat(lines.map(l=>'     '+l[0]+': '+l[1])).join('\n')});}
return groups;});
const geekFilterNote=computed(()=>{if(!geek.result||!geek.result.recs)return '';const parts=[];if(geekSelCount.value<geekListOptions.value.length)parts.push('grupy '+geekSelCount.value+'/'+geekListOptions.value.length);if(geek.result.hasOp&&geekOpSelCount.value<geekOpOptions.value.length)parts.push('operatorzy '+geekOpSelCount.value+'/'+geekOpOptions.value.length);return parts.join(' · ');});
const geekGroupsFiltered=computed(()=>{const gr=geekGroups.value;if(!gr)return[];const q=String(geek.filter||'').trim().toLowerCase();if(!q)return gr;return gr.filter(g=>g.name.toLowerCase().indexOf(q)>=0);});
function geekPct(x,d){return ((Number(x)||0)*100).toFixed(d).replace('.',',')+'%';}
function geekStr(v){return v==null?'':String(v).trim();}
function geekNum(v){if(typeof v==='number')return isFinite(v)?v:0;const s=geekStr(v).replace(',','.');const m=s.match(/^[-+]?\d*\.?\d+/);return m?parseFloat(m[0]):0;}
function geekCategory(reason){const r=geekStr(reason).replace(/\u00a0/g,' ').trim().toLowerCase();for(const [k,list] of GEEK_REASON_MAP){for(const p of list){if(r.startsWith(p))return k;}}return '';}
function geekReasonQty(reason){const s=geekStr(reason);const d=s.lastIndexOf('-');if(d<0)return 0;const part=s.slice(d+1).trim();if(/^[-+]?\d+([.,]\d+)?$/.test(part))return Math.round(parseFloat(part.replace(',','.')));return 0;}
function geekPrefix(name){const s=geekStr(name).replace(/\u00a0/g,' ').replace(/ +/g,' ').trim();if(!s)return '';const p=s.split(' ');return p.length>1?(p[0]+' '+p[1]).trim():p[0];}
function geekGroupText(g){const L=[g.name,'     Total przeliczone: '+g.total,'     Total błędne: '+g.bledne];for(const c of g.cats){L.push('     '+c.label+': '+c.count+' totów ( '+c.szt+' szt.)');if(c.skus.length)L.push('       EAN: '+c.skuText);}return L.join('\n');}
function geekCompute(rows){
const hdr=(rows[0]||[]).map(c=>geekStr(c));
const col=n=>hdr.indexOf(n);
const cOp=(()=>{const i=hdr.findIndex(h=>h.toLowerCase()==='operator');return i>=0?i:(hdr.length>15?15:-1);})();
const cShelf=col('Shelf bin'),cQty=col('Stocktake qty'),cExc=col('Exception'),cReason=col('Exception reason'),cName=col('Stocktake name'),cSku=col('SKU code');
let lastIdx=0;for(let i=rows.length-1;i>=1;i--){const a=rows[i]&&rows[i][0];if(geekStr(a)!==''){lastIdx=i;break;}}
const miss=(pairs)=>pairs.filter(p=>p[1]<0).map(p=>p[0]);
const missing1=miss([['Shelf bin',cShelf],['Stocktake qty',cQty],['Exception',cExc],['Exception reason',cReason]]);
const missing2=miss([['Shelf bin',cShelf],['Exception',cExc],['Exception reason',cReason],['Stocktake name',cName],['SKU code',cSku]]);
let recs=null;
if(cShelf>=0&&cExc>=0&&cReason>=0){recs=[];
for(let i=1;i<=lastIdx;i++){const r=rows[i]||[];if(geekStr(r[cShelf])==='')continue;
const nm=cName>=0?geekStr(r[cName]).replace(/\u00a0/g,' ').replace(/ +/g,' ').trim():'';
recs.push({excelRow:i+1,shelf:geekStr(r[cShelf]),op:cOp>=0?geekStr(r[cOp]):'',key1:nm?nm.split(' ')[0]:'',key2:nm?geekPrefix(nm):'',qty:cQty>=0?geekNum(r[cQty]):0,exc:geekStr(r[cExc]).toUpperCase(),reason:geekStr(r[cReason]),cat:geekCategory(r[cReason]),n:geekReasonQty(r[cReason]),sku:cSku>=0?geekStr(r[cSku]):''});}}
let rowCount=0;for(let i=1;i<=lastIdx;i++){const r=rows[i]||[];if(geekStr(r[cShelf])!=='')rowCount++;}
return {hasOp:cOp>=0,recs,missing1,missing2,rowCount};
}
function geekT1Rows(){const t=geekT1.value;if(!t)return[];if(t.ret)return [['TOTY PRZELICZONE',t.totPrzel],['PRZEGRÓDKI PRZELICZONE',t.przegPrzel],['SZTUKI PRZELICZONE',t.sztuk.toLocaleString('pl-PL')],['TOTY POPRAWNE',t.totPopr],['PRZEGRÓDKI NIE POPRAWNE',t.przegBad],['SUMA NIEPOPRAWNYCH TOTÓW',t.sumaBad]];return [['Toty poprawne',t.poprawne],['Toty z brakami',t.braki],['Toty z nadwyżkami',t.nadwyzki],['Toty przepełnione',t.przepelnione],['Toty z wadą',t.wada],['Total toty przeliczone',t.przeliczone],['Total toty błędne',t.bledne],['Odsetek błędnych',geekPct(t.odsetek,2)],['Sztuk przeliczone',t.sztuk]];}
async function geekCopy(text,okMsg){try{await navigator.clipboard.writeText(text);showToast(okMsg,'success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast(okMsg,'success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}}
function geekCopyT1(){const rows=geekT1Rows();if(!rows.length)return;geekCopy(['Metryka\tWartość'].concat(rows.map(r=>r[0]+'\t'+r[1])).join('\n'),'Skopiowano Tabelę 1');}
function geekCopyT1Values(){const rows=geekT1Rows();if(!rows.length)return;const ret=!!(geekT1.value&&geekT1.value.ret);geekCopy(rows.map(r=>String(r[1])).join(ret?'\t':'\n'),ret?'Skopiowano wartości Tabeli 1 (wiersz)':'Skopiowano wartości Tabeli 1 (kolumna)');}
function geekCopyT2(){const gr=geekGroups.value;if(!gr||!gr.length)return;geekCopy(gr.map(g=>g.text).join('\n\n'),'Skopiowano Tabelę 2 ('+gr.length+' grup)');}
function geekCopyGroup(g){geekCopy(g.ret&&geekRetMode.value?g.lines.map(l=>String(l[1])).join('\t'):g.text,'Skopiowano grupę '+g.name);}
function geekCopyList(g,c){geekCopy(c.skus.join('\n'),'Skopiowano EAN-y: '+c.label+' ('+c.skus.length+')');}
function geekReset(){geek.result=null;geek.sel={};geek.opSel={};geek.fileName='';geek.sheetName='';geek.filter='';geek.progress.percent=0;geek.progress.label='';geek.loading=false;}
function geekOnFile(e){const f=e.target.files&&e.target.files[0];try{e.target.value='';}catch(x){}if(!f)return;
if(!/\.(xlsx|xls|xlsm)$/i.test(f.name)){showToast('Wybierz plik Excel (.xlsx / .xls)','warning','FILE_FORMAT');return;}
geek.loading=true;geek.progress.percent=0;geek.progress.label=STAGE_LABELS.read;
const reader=new FileReader();
reader.onload=ev=>{const buffer=ev.target.result;const worker=mrRobotMakeWorker(GEEK_WORKER_CODE);
worker.onmessage=msg=>{const d=msg.data;
if(d.type==='progress'){geek.progress.percent=Math.min(d.stage==='read'?5:d.percent,99);geek.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}
else if(d.type==='done'){geek.progress.percent=100;geek.progress.label='Gotowe';
setTimeout(()=>{try{const res=geekCompute(d.rows);geek.result=markRaw(res);geek.fileName=f.name;geek.sheetName=d.sheetName;geek.filter='';geekResetFilters();geek.loading=false;
const t1=geekT1.value;if(t1&&t1.ret)mrLoadSuccess(e,'AUDYT RET: toty '+t1.totPrzel+', przegródki '+t1.przegPrzel+', niepoprawne toty: '+t1.sumaBad,{module:'rs',target:'rs-geek',name:'AUDYT RET',file:f.name,operation:'ANALYZED',metrics:{totes:t1.totPrzel,incorrect:t1.sumaBad}});else if(t1)mrLoadSuccess(e,'AUDYT GEEK: '+t1.przeliczone+' totów, błędne: '+t1.bledne+' ('+geekPct(t1.odsetek,2)+')',{module:'rs',target:'rs-geek',name:'AUDYT GEEK',file:f.name,operation:'ANALYZED',metrics:{totes:t1.przeliczone,incorrect:t1.bledne,discrepancyRate:t1.odsetek*100}});else showToast('AUDYT GEEK: brak wymaganych kolumn','error','COLUMNS');}catch(err){geek.loading=false;console.error(err);showToast('Błąd analizy: '+err.message,'error','UNKNOWN');}mrRobotDisposeWorker(worker);},200);}
else if(d.type==='error'){mrRobotDisposeWorker(worker);geek.loading=false;geek.progress.percent=0;geek.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};
worker.onerror=err=>{console.error('Mr. Robot Geek Worker error',err);mrRobotDisposeWorker(worker);geek.loading=false;geek.progress.percent=0;geek.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};
worker.postMessage({buffer,kind:'GEEK'});};
reader.onerror=()=>{geek.loading=false;showToast('Błąd czytania pliku','error','FILE_READ');};
reader.readAsArrayBuffer(f);}
function geekOnDrop(e){geek.drag=false;const f=e.dataTransfer.files[0];if(f)geekOnFile({target:{files:[f]}});}

// ==================== FORMATKA_59 ====================
function formatka59RunAnalysis(){
if(!audyt.formatkaRows||!audyt.formatkaRows.length){showToast('Najpierw wczytaj plik ECM_AI_Audit.xlsx w zakładce AL_AUDYT','warning','SELECT');return;}
const allRows=audyt.formatkaRows;
const rows=allRows.filter(r=>String(r.location||'').trim().substring(0,3)==='MP2');
if(!rows.length){showToast('Brak wierszy MP2 w pliku','warning','NO_DATA');return;}
const uniqueLocations=new Set();
let sumaZliczonychSztuk=0,sztukiBezPowtorzen=0;
let qtyMinus=0,qtyIncident=0,qtyShortage=0,qtySurplus=0;
let locShortage=0,locSurplus=0;
for(const r of rows){
const loc=String(r.location||'').trim();if(loc)uniqueLocations.add(loc);
const inc=String(r.incident||'').trim();
const uq=r.uniqueQty||0;const cq=r.countedQty||0;const dq=r.diffQty||0;
sumaZliczonychSztuk+=cq;
sztukiBezPowtorzen+=uq;
if(inc==='-')qtyMinus+=uq;
else if(inc==='Incident')qtyIncident+=uq;
else if(inc==='Shortage'){qtyShortage+=dq;locShortage++;}
else if(inc==='Surplus'){qtySurplus+=dq;locSurplus++;}
}
const zliczoneLokalizacje=rows.length;
const lokalizacjeUnikatowe=uniqueLocations.size;
const brak=Math.abs(qtyShortage);
const razem=brak+qtySurplus;
formatka59.result={
sumaZliczonychSztuk,sztukiBezPowtorzen,qtyMinus,qtyIncident,brak,nadwyzka:qtySurplus,
zliczoneLokalizacje,lokalizacjeUnikatowe,locShortage,locSurplus,
niezgodnosc:locShortage+locSurplus,razem
};
showToast(`FORMATKA_59: ${lokalizacjeUnikatowe} pulki, ${locShortage+locSurplus} niezgodności`,'success','ANALYZED');
}
async function formatka59CopyToClipboard(){
if(!formatka59.result)return;
const r=formatka59.result;
const text=[r.lokalizacjeUnikatowe,r.niezgodnosc,r.sztukiBezPowtorzen,r.brak,r.nadwyzka,r.razem].join('\t');
try{await navigator.clipboard.writeText(text);showToast('Skopiowano formatkę do schowka','success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast('Skopiowano formatkę','success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}
}

// ==================== GODZINY_MDT ====================
const mdt=reactive({rows:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',result:null,etap2:null,copyQty:10,randomMode:false,selectedLoc:new Set(),locSearch:'',showPolki11:false});
Object.defineProperty(mdt,'loaded',{get(){return this.rows.length>0;}});
function mdtOnFile(e){const f=e.target.files[0];if(!f)return;mdt.loading=true;mdt.progress.percent=0;mdt.progress.label=STAGE_LABELS.read;mdt.result=null;mdt.etap2=null;mdt.selectedLoc=new Set();mdt.locSearch='';const reader=new FileReader();reader.onload=ev=>{const buffer=ev.target.result;const worker=createMdtWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=95;mdt.progress.percent=Math.min(pct,99);mdt.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){mdt.progress.percent=100;mdt.progress.label='Gotowe';setTimeout(()=>{mdt.rows=markRaw(d.records);mdt.fileName=f.name;mdt.loading=false;mrRobotDisposeWorker(worker);mrLoadSuccess(e,`MDT: ${d.records.length} wierszy (arkusz: ${d.sheetName})`,{module:'mp',target:'mp-mdt',name:'Godziny MDT',file:f.name,metrics:{rows:d.records.length}});},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);mdt.loading=false;mdt.progress.percent=0;mdt.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot MDT Worker error',err);mrRobotDisposeWorker(worker);mdt.loading=false;mdt.progress.percent=0;mdt.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};worker.postMessage({buffer});};reader.onerror=()=>{mdt.loading=false;showToast('Błąd czytania pliku','error','FILE_READ');};reader.readAsArrayBuffer(f);}
function mdtOnDrop(e){mdt.drag=false;const f=e.dataTransfer.files[0];if(f)mdtOnFile({target:{files:[f]}});}
function mdtReset(){mdt.rows=[];mdt.fileName='';mdt.savedAt='';mdt.result=null;mdt.etap2=null;mdt.progress.percent=0;mdt.progress.label='';mdt.selectedLoc=new Set();mdt.locSearch='';mdt.showPolki11=false;}
function mdtNum(v){const n=parseFloat(String(v).replace(',','.'));return isNaN(n)?0:n;}
function mdtRunAnalysis(){
if(!mdt.rows.length){showToast('Brak danych','warning','NO_DATA');return;}
const rows=mdt.rows;
// ETAP 1: filter rows (skip header row at index 0 and 1)
// VBA: rows 3+ = index 2+; row 1 = headers, row 2 = header row
// Actually VBA uses row 2 as header, data starts at row 3 (index 2)
// Columns (0-based): A=0, B=1, D=3, E=4, K=10
const filtered=[];let sumaMDT=0;
for(let i=2;i<rows.length;i++){const r=rows[i];if(!r||r.every(c=>c===''||c===null))continue;const bVal=String(r[1]||'').trim();const dVal=String(r[3]||'').trim();if(!mpAuditLocationAllowed(bVal)||dVal.substring(0,1)==='1'){continue;}const eVal=mdtNum(r[4]);sumaMDT+=eVal;filtered.push(r);}
// Remove duplicates by column B (index 1)
const seen=new Set();const deduped=[];for(const r of filtered){const bVal=String(r[1]||'').trim();if(!seen.has(bVal)){seen.add(bVal);deduped.push(r);}}
const sumaPolek=deduped.length;
let sumaStock=0;for(const r of deduped){sumaStock+=mdtNum(r[10]);}
// Filter 1/1: keep only rows where E == K (col 4 == col 10)
const oneToOne=[];for(const r of deduped){const eVal=mdtNum(r[4]);const kVal=mdtNum(r[10]);if(eVal===kVal){oneToOne.push(r);}}
const polki11=oneToOne.length;let szt11=0;for(const r of oneToOne){szt11+=mdtNum(r[4]);}
mdt.result={sumaPolek,sumaMDT,sumaStock,polki11,szt11,dedupedRows:deduped,oneToOneRows:oneToOne};
// ETAP 2 (VBA parity): only E=K rows survive ETAP 1. Then remove SPD/PKecom and sort by K.
// Keep the 1/1 KPI above unchanged: its count is measured BEFORE these removals.
const etap2Rows=oneToOne.filter(r=>{const aVal=String(r[0]||'').trim();return aVal.substring(0,3)!=='SPD'&&aVal.substring(0,6)!=='PKecom';});
const sorted=[...etap2Rows].sort((a,b)=>mdtNum(b[10])-mdtNum(a[10]));
const polki11Rows=sorted;
mdt.etap2={rows:sorted,totalLocations:sorted.length,polki11Rows,totalPolki11:polki11Rows.length};
showToast(`MDT: Półki: ${sumaPolek}, MDT: ${sumaMDT}, 1/1: ${polki11}`,'success','ANALYZED');
}
function mdtExportCSV(){
if(!mdt.etap2)return;
const pool=mdt.etap2.polki11Rows;
if(!pool||!pool.length)return;
const qty=Math.min(mdt.copyQty||1,pool.length);
let selected;
if(mdt.randomMode){const shuffled=[...pool];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}selected=shuffled.slice(0,qty);}else{selected=pool.slice(0,qty);}
// Column B (index 1) values, sorted ascending
const locations=selected.map(r=>String(r[1]||'').trim()).sort();
const csv=locations.join('\n');
// WMS location IDs are ASCII: do not prepend UTF-8 BOM (it can corrupt the first location).
const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='SPR MDT.csv';document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);showToast(`Wyeksportowano SPR MDT.csv (${locations.length})`,'success','EXPORTED');
}
const mdtFilteredPolki11=computed(()=>{
if(!mdt.etap2||!mdt.etap2.polki11Rows)return[];
const q=mdt.locSearch.trim().toLowerCase();if(!q)return mdt.etap2.polki11Rows;
return mdt.etap2.polki11Rows.filter(r=>String(r[1]||'').toLowerCase().includes(q));
});
const mdtFilteredAllSelected=computed(()=>mdtFilteredPolki11.value.length>0&&mdtFilteredPolki11.value.every(r=>mdt.selectedLoc.has(String(r[1]||'').trim())));
function mdtToggleLoc(loc){if(mdt.selectedLoc.has(loc)){mdt.selectedLoc=new Set([...mdt.selectedLoc].filter(x=>x!==loc));}else{mdt.selectedLoc=new Set([...mdt.selectedLoc,loc]);}}
function mdtSelectAll11(){const rows=mdtFilteredPolki11.value;const allSel=rows.length>0&&rows.every(r=>mdt.selectedLoc.has(String(r[1]||'').trim()));if(allSel){const s=new Set(mdt.selectedLoc);for(const r of rows)s.delete(String(r[1]||'').trim());mdt.selectedLoc=s;}else{const s=new Set(mdt.selectedLoc);for(const r of rows)s.add(String(r[1]||'').trim());mdt.selectedLoc=s;}}
function mdtClearSelected11(){mdt.selectedLoc=new Set();}
async function mdtCopyKpiValues(){
if(!mdt.result)return;
const vals=[mdt.result.sumaPolek,mdt.result.sumaMDT,mdt.result.sumaStock,mdt.result.polki11,mdt.result.szt11];
const text=vals.join('\t');
await konsolidacjaCopyText(text,'Skopiowano 5 wartości KPI (rząd)');
}
async function mdtCopySelectedLoc(){if(mdt.selectedLoc.size===0){showToast('Brak wybranych lokalizacji','warning','SELECT');return;}const text=[...mdt.selectedLoc].sort().join('\n');try{await navigator.clipboard.writeText(text);showToast(`Skopiowano ${mdt.selectedLoc.size} lokalizacji`,'success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast(`Skopiowano ${mdt.selectedLoc.size} lokalizacji`,'success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}}

// ==================== STOCK ====================
const stock=reactive({rows:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',result:null,selectedPeriods:new Set(),selectedLoc:new Set(),locSearch:''});
Object.defineProperty(stock,'loaded',{get(){return this.rows.length>0;}});
function stockOnFile(e){const f=e.target.files[0];if(!f)return;stock.loading=true;stock.progress.percent=0;stock.progress.label=STAGE_LABELS.read;stock.result=null;stock.selectedPeriods=new Set();stock.selectedLoc=new Set();const reader=new FileReader();reader.onload=ev=>{const buffer=ev.target.result;const worker=createStockWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=60+Math.floor(d.percent*0.35);stock.progress.percent=Math.min(pct,99);stock.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){stock.progress.percent=100;stock.progress.label='Gotowe';setTimeout(()=>{stock.rows=markRaw(d.records);stock.fileName=f.name;stock.loading=false;mrRobotDisposeWorker(worker);mrLoadSuccess(e,`STOCK: ${d.records.length} wierszy (arkusz: ${d.sheetName})`,{module:'mp',target:'mp-stock',name:'STOCK Control',file:f.name,metrics:{rows:d.records.length}});},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);stock.loading=false;stock.progress.percent=0;stock.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot STOCK Worker error',err);mrRobotDisposeWorker(worker);stock.loading=false;stock.progress.percent=0;stock.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};worker.postMessage({buffer});};reader.onerror=()=>{stock.loading=false;showToast('Błąd czytania pliku','error','FILE_READ');};reader.readAsArrayBuffer(f);}
function stockOnDrop(e){stock.drag=false;const f=e.dataTransfer.files[0];if(f)stockOnFile({target:{files:[f]}});}
function stockReset(){stock.rows=[];stock.fileName='';stock.savedAt='';stock.result=null;stock.selectedPeriods=new Set();stock.selectedLoc=new Set();stock.locSearch='';stock.progress.percent=0;stock.progress.label='';}
const stockFilteredRows=computed(()=>{return stock.rows.filter(r=>{const a=String(r.loc||'').trim().toUpperCase();const f=String(r.who||'').trim().toUpperCase();if(!mpAuditLocationAllowed(a))return false;if(f.substring(0,6)==='PKECOM')return false;if(f.substring(0,1)==='S')return false;return true;});});
const stockStats=computed(()=>({total:stock.rows.length,filtered:stockFilteredRows.value.length}));
const stockPeriods=computed(()=>{const list=[];const seen=new Set();for(const r of stockFilteredRows.value){if(!r.date||!r.hour)continue;const key=r.date+' '+r.hour;if(!seen.has(key)){seen.add(key);list.push({key,date:r.date,hour:r.hour});}}return list;});
const stockPeriodsGrouped=computed(()=>{const groups=[];const gmap=new Map();for(const p of stockPeriods.value){if(!gmap.has(p.date)){const g={date:p.date,periods:[]};gmap.set(p.date,g);groups.push(g);}gmap.get(p.date).periods.push(p);}return groups;});
function stockTogglePeriod(key){const s=new Set(stock.selectedPeriods);if(s.has(key))s.delete(key);else s.add(key);stock.selectedPeriods=s;}
function stockClearPeriods(){stock.selectedPeriods=new Set();}
function stockGenerate(){if(stock.selectedPeriods.size===0){showToast('Wybierz najpierw okres (godziny)','warning','SELECT');return;}const rows=stockFilteredRows.value.filter(r=>stock.selectedPeriods.has(r.date+' '+r.hour));if(!rows.length){showToast('Nie znaleziono lokalizacji dla wybranych okresów','warning','NO_DATA');return;}const sorted=[...rows].sort((x,y)=>x.loc<y.loc?-1:x.loc>y.loc?1:0);const uniqueLoc=new Set(sorted.map(r=>r.loc)).size;const keys=[...stock.selectedPeriods].sort();stock.result={rows:sorted,totalRows:sorted.length,uniqueLoc,from:keys[0],to:keys[keys.length-1]};stock.selectedLoc=new Set();stock.locSearch='';showToast(`STOCK: ${sorted.length} wierszy (${uniqueLoc} lokalizacji)`,'success','ANALYZED');}
const stockFilteredLoc=computed(()=>{if(!stock.result)return[];const q=stock.locSearch.trim().toLowerCase();if(!q)return stock.result.rows;return stock.result.rows.filter(r=>r.loc.toLowerCase().includes(q));});
const stockAllLocSelected=computed(()=>{const rows=stockFilteredLoc.value;if(!rows.length)return false;const uniq=new Set(rows.map(r=>r.loc));for(const l of uniq){if(!stock.selectedLoc.has(l))return false;}return true;});
function stockToggleLoc(loc){const s=new Set(stock.selectedLoc);if(s.has(loc))s.delete(loc);else s.add(loc);stock.selectedLoc=s;}
function stockSelectAllLoc(){const rows=stockFilteredLoc.value;const uniq=new Set(rows.map(r=>r.loc));const allSel=uniq.size>0&&[...uniq].every(l=>stock.selectedLoc.has(l));const s=new Set(stock.selectedLoc);if(allSel){for(const l of uniq)s.delete(l);}else{for(const l of uniq)s.add(l);}stock.selectedLoc=s;}
async function stockCopySelectedLoc(){if(stock.selectedLoc.size===0){showToast('Brak wybranych lokalizacji','warning','SELECT');return;}const text=[...stock.selectedLoc].sort().join('\n');try{await navigator.clipboard.writeText(text);showToast(`Skopiowano ${stock.selectedLoc.size} lokalizacji`,'success','COPIED');}catch(err){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{if(!document.execCommand('copy'))throw new Error('COPY_FAILED');showToast(`Skopiowano ${stock.selectedLoc.size} lokalizacji`,'success','COPIED');}catch(e){showToast('Nie udało się skopiować','error','COPY');}document.body.removeChild(ta);}}

// ==================== PRZESTOJE (Analiza_Przestojów) ====================
function mrPad2(n){return n<10?'0'+n:''+n;}
function fmtPrzestoj(min){const h=Math.floor(min/60);const m=Math.round(min%60);return h+'h '+mrPad2(m)+'m';}
function fmtDateTime(ts){const d=new Date(ts);return d.getFullYear()+'-'+mrPad2(d.getMonth()+1)+'-'+mrPad2(d.getDate())+' '+mrPad2(d.getHours())+':'+mrPad2(d.getMinutes())+':'+mrPad2(d.getSeconds());}
function przestojColor(min){if(min>=30)return{background:'#ff0000',color:'#fff'};if(min>=20)return{background:'#ff6666',color:'#fff'};if(min>=10)return{background:'#ffa500',color:'#1e293b'};if(min>=8)return{background:'#ffff00',color:'#1e293b'};return{};}
const przestoje=reactive({rows:[],fileName:'',drag:false,loading:false,progress:{percent:0,label:''},savedAt:'',minMin:8});

const ARTLTT_LOCATION_TYPES=['KONT_AMR','SHELF_2L','SHELF_L','SHELF_L_PLUS','SHELF_M','SHELF_S','SHELF_XL','SHELF_XS','SHELF_XXL','SHELF_XXL_PLUS'];
const ARTLTT_VALUE_KEYS={KONT_AMR:'vA',SHELF_2L:'v2L',SHELF_L:'vL',SHELF_L_PLUS:'vLP',SHELF_S:'vS',SHELF_XXL:'vXXL'};
const ARTLTT_PER_FILE=1000;

// Inne / Kreseczki: local Code 128 barcode generation.
const kreseczki=reactive({input:'',value:'',svg:'',width:0,height:0,error:''});
function kreseczkiGenerate(){
 kreseczki.error='';
 try{const v=String(kreseczki.input);const result=window.MRCode128.render(v);
  kreseczki.value=v;kreseczki.svg=result.svg;kreseczki.width=result.width;kreseczki.height=result.height;
 }catch(e){kreseczki.svg='';kreseczki.value='';kreseczki.error=e.message==='ascii'?'Dozwolone są tylko znaki ASCII (bez polskich liter).':'Wprowadź od 1 do 180 znaków.';}
}
function kreseczkiClear(){kreseczki.input='';kreseczki.value='';kreseczki.svg='';kreseczki.error='';}
function kreseczkiDownload(blob,extension){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Code128_'+Date.now()+'.'+extension;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function kreseczkiSaveSvg(){if(kreseczki.svg)kreseczkiDownload(new Blob([kreseczki.svg],{type:'image/svg+xml;charset=utf-8'}),'svg');}
function kreseczkiSavePng(){if(!kreseczki.svg)return;const img=new Image();const source=URL.createObjectURL(new Blob([kreseczki.svg],{type:'image/svg+xml;charset=utf-8'}));
 img.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=kreseczki.width*2;canvas.height=kreseczki.height*2;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(blob)kreseczkiDownload(blob,'png');else showToast(tr('Nie udało się zapisać PNG.'),'error','PNG');},'image/png');}catch(e){showToast(tr('Nie udało się zapisać PNG.'),'error','PNG');}finally{URL.revokeObjectURL(source);}};
 img.onerror=()=>{URL.revokeObjectURL(source);showToast(tr('Nie udało się zapisać PNG.'),'error','PNG');};img.src=source;
}
function kreseczkiPrint(){if(!kreseczki.svg)return;const w=window.open('','_blank','width=800,height=600');if(!w){showToast(tr('Zezwól na wyskakujące okna, aby drukować.'),'warning','PRINT');return;}
 w.document.open();w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Code 128</title><style>body{margin:30px;text-align:center;font-family:Arial,sans-serif}svg{max-width:100%;height:auto}@page{margin:14mm}</style></head><body>'+kreseczki.svg+'</body></html>');w.document.close();w.focus();w.addEventListener('load',()=>w.print(),{once:true});}

const artltt=reactive({text:'',vA:0,v2L:0,vL:0,vLP:0,vS:0,vXXL:0,sep:';',result:null});
const artlttPreview=computed(()=>{if(!artltt.result||!artltt.result.rows.length)return[];return artltt.result.rows.slice(0,20).map(r=>[r[0],r[1],r[2],r[3],String(r[4])]);});
function artlttCsvField(v){const s=String(v==null?'':v);return /[";,\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function artlttClear(){artltt.result=null;}
function artlttRun(){
const seen=new Set();const models=[];const lines=String(artltt.text||'').split('\n');let nonEmpty=0;
for(const line of lines){const full=line.trim();if(!full)continue;nonEmpty++;const model=(full.indexOf('-')>=0?full.split('-')[0]:full);if(!seen.has(model)){seen.add(model);models.push(model);}}
if(!models.length){showToast('Wklej przynajmniej jedną nazwę produktu','warning','SELECT');return;}
const values={};for(const t of ARTLTT_LOCATION_TYPES){const k=ARTLTT_VALUE_KEYS[t];values[t]=k?(Number(artltt[k])||0):0;}
const rows=[];for(const name of models){for(const t of ARTLTT_LOCATION_TYPES){rows.push([name,'*','*',t,values[t]]);}}
const files=[];for(let s=0;s<rows.length;s+=ARTLTT_PER_FILE){const chunk=rows.slice(s,s+ARTLTT_PER_FILE);const fileNr=files.length+1;const csvName='LTT_'+String(fileNr).padStart(3,'0')+'.csv';const csv=[['ArtModel','ArtFarb','ArtGrs','LttNam','ArtLttMgMax'].map(c=>artlttCsvField(c)).join(artltt.sep)];for(const r of chunk){csv.push(r.map(c=>artlttCsvField(c)).join(artltt.sep));}const csvText=csv.join('\r\n');files.push({name:csvName,text:csvText,articles:chunk.length/10,rows:chunk.length});}
const types=ARTLTT_LOCATION_TYPES.map(t=>({name:t,value:values[t]}));
artltt.result={uniqueCount:models.length,dupCount:nonEmpty-models.length,rowCount:rows.length,files,rows,types};
showToast(`ARTLTT: ${models.length} nazw → ${files.length} plik(ów) CSV`,'success','EXPORTED');
}
function artlttDownloadFile(f){const blob=new Blob([f.text],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=f.name;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);}
function artlttDownload(name){if(!artltt.result)return;const f=artltt.result.files.find(x=>x.name===name);if(f)artlttDownloadFile(f);}
function artlttDownloadAll(){if(!artltt.result||!artltt.result.files.length)return;const header=[['ArtModel','ArtFarb','ArtGrs','LttNam','ArtLttMgMax'].map(c=>artlttCsvField(c)).join(artltt.sep)];const lines=artltt.result.rows.map(r=>r.map(c=>artlttCsvField(c)).join(artltt.sep));const csvText=header.concat(lines).join('\r\n');const f={name:'LTT_ALL.csv',text:csvText};artlttDownloadFile(f);showToast(`Pobrano LTT_ALL.csv (${lines.length} wierszy)`,'success','EXPORTED');}
Object.defineProperty(przestoje,'loaded',{get(){return this.rows.length>0;}});
function przestojeOnFile(e){const f=e.target.files[0];if(!f)return;przestoje.loading=true;przestoje.progress.percent=0;przestoje.progress.label=STAGE_LABELS.read;const reader=new FileReader();reader.onload=ev=>{const buffer=ev.target.result;const worker=createPrzestojeWorker();worker.onmessage=msg=>{const d=msg.data;if(d.type==='progress'){let pct=d.percent;if(d.stage==='read')pct=5;else if(d.stage==='excel')pct=d.percent;else if(d.stage==='parse')pct=60+Math.floor(d.percent*0.35);przestoje.progress.percent=Math.min(pct,99);przestoje.progress.label=STAGE_LABELS[d.stage]||'Przetwarzanie…';}else if(d.type==='done'){przestoje.progress.percent=100;przestoje.progress.label='Gotowe';setTimeout(()=>{przestoje.rows=markRaw(d.records);przestoje.fileName=f.name;przestoje.loading=false;mrRobotDisposeWorker(worker);mrLoadSuccess(e,`Analiza_Przestojów: ${d.records.length} wierszy (arkusz: ${d.sheetName})`,{module:'przestoje',target:'przestoje',name:'Analiza przestojów',file:f.name,metrics:{rows:d.records.length}});},200);}else if(d.type==='error'){mrRobotDisposeWorker(worker);przestoje.loading=false;przestoje.progress.percent=0;przestoje.progress.label='';showToast('Błąd: '+d.message,'error',d.code);}};worker.onerror=err=>{console.error('Mr. Robot PRZESTOJE Worker error',err);mrRobotDisposeWorker(worker);przestoje.loading=false;przestoje.progress.percent=0;przestoje.progress.label='';showToast('Błąd modułu Excel. Spróbuj ponownie.','error','WORKER');};worker.postMessage({buffer});};reader.onerror=()=>{przestoje.loading=false;showToast('Błąd czytania pliku','error','FILE_READ');};reader.readAsArrayBuffer(f);}
function przestojeOnDrop(e){przestoje.drag=false;const f=e.dataTransfer.files[0];if(f)przestojeOnFile({target:{files:[f]}});}
function przestojeReset(){przestoje.rows=[];przestoje.fileName='';przestoje.savedAt='';przestoje.progress.percent=0;przestoje.progress.label='';}
const przestojeReport=computed(()=>{if(!przestoje.rows.length)return null;const rows=przestoje.rows;const minMin=przestoje.minMin||8;const pairs=[];for(let i=2;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];if(a.userId&&a.userId===b.userId&&a.ts!=null&&b.ts!=null){const diffMin=(a.ts-b.ts)/60000;if(diffMin>0)pairs.push({userId:b.userId,od:b.ts,do:a.ts,diffMin,process:b.process});}}const incidents=pairs.filter(p=>p.diffMin>=minMin&&p.diffMin<=300);const groups=[];const gmap=new Map();for(const p of incidents){const d=new Date(p.od);const key=d.getFullYear()+'-'+mrPad2(d.getMonth()+1)+'-'+mrPad2(d.getDate());if(!gmap.has(key)){const g={date:key,items:[],total:0};gmap.set(key,g);groups.push(g);}const g=gmap.get(key);g.items.push(p);g.total+=p.diffMin;}const totalMin=incidents.reduce((s,p)=>s+p.diffMin,0);const maxMin=incidents.length?Math.max(...incidents.map(p=>p.diffMin)):0;const avg=incidents.length?totalMin/incidents.length:0;return{pairs,incidents,groups,totalRows:rows.length,pairsCount:pairs.length,totalMin,maxMin,avg};});

// ==================== 💾 PAMIĘĆ PLIKÓW (IndexedDB) ====================
const MR_FILES_DB='mrrobot_files',MR_FILES_STORE='files',MR_META_STORE='fileMeta';
const MR_SLOT_LABELS={kpiAudit:'KPI · Audyt',kpiScalanie:'KPI · Scalanie',kpiRozk:'KPI · Rozkładanie',kpiNv:'KPI · NADWE/VAS',kpiDec:'KPI · Dec Oversell',audyt:'MP · Audyt',mdt:'MP · GODZINY_MDT',stock:'MP · STOCK',przestoje:'Inne · Analiza_Przestojów',toteMp:'RS · Baza MP',toteRs:'RS · Baza RS',geek:'Audyt Geek · Stocktake order',obsada:'Obsada · STAN'};
const MR_SLOT_STATE={kpiAudit,kpiScalanie,kpiRozk,kpiNv,kpiDec,audyt,mdt,stock,przestoje,toteMp,toteRs,geek,obsada:obsada.state};
const mrSaved=reactive({});
const mrPending={};
// Small, reactive status of the startup restore queue. Only file keys are read
// up front; the actual XLSX Blob is fetched when its turn comes.
const mrRestore=reactive({phase:'checking',expanded:false,items:[],runId:0});
const MR_RESTORE_TEXT={
 pl:{manager:'Menedżer zapisanych plików',added:'Dodano',unknown:'Data niedostępna',size:'Rozmiar',remove:'Usuń',removing:'Usuwanie…',confirmRemove:'Usunąć zapisany plik oraz jego wczytane dane?',cannotRemove:'Nie można usunąć pliku w trakcie przetwarzania.',deleteFailed:'Nie udało się usunąć pliku.',removed:'Plik usunięty',totalSize:'Łączny rozmiar',unknownSize:'Nieznany',note:'Pliki są przechowywane tylko w tej przeglądarce. Usunięcie powoduje też wyczyszczenie danych danego modułu.',total:'Zapisane',ready:'Gotowe',waiting:'W kolejce',active:'Wczytywanie',failed:'Błąd',skipped:'Zapisany · do wczytania',paused:'Wstrzymane',details:'Szczegóły',hide:'Ukryj',reading:'Sprawdzanie zapisanych plików…',allDone:'Wszystkie obsłużone',notFound:'Brak pliku',progress:'Postęp przywracania'},
 ru:{manager:'Менеджер сохранённых файлов',added:'Добавлен',unknown:'Дата неизвестна',size:'Размер',remove:'Удалить',removing:'Удаление…',confirmRemove:'Удалить сохранённый файл и загруженные из него данные?',cannotRemove:'Нельзя удалить файл во время обработки.',deleteFailed:'Не удалось удалить файл.',removed:'Файл удалён',totalSize:'Общий размер',unknownSize:'Неизвестно',note:'Файлы хранятся только в этом браузере. Удаление также очищает данные соответствующего модуля.',total:'Сохранено',ready:'Готово',waiting:'В очереди',active:'Загрузка',failed:'Ошибка',skipped:'Сохранён · ждёт загрузки',paused:'Остановлено',details:'Подробнее',hide:'Скрыть',reading:'Проверяем сохранённые файлы…',allDone:'Обработка завершена',notFound:'Файл отсутствует',progress:'Восстановление файлов'},
 en:{manager:'Saved files manager',added:'Added',unknown:'Date unavailable',size:'Size',remove:'Remove',removing:'Removing…',confirmRemove:'Delete the saved file and its currently loaded data?',cannotRemove:'Cannot remove a file while processing.',deleteFailed:'Could not delete the file.',removed:'File removed',totalSize:'Total size',unknownSize:'Unknown',note:'Files are stored only in this browser. Removing a file also clears its module data.',total:'Saved',ready:'Ready',waiting:'Queued',active:'Loading',failed:'Error',skipped:'Saved · not loaded',paused:'Paused',details:'Details',hide:'Hide',reading:'Checking saved files…',allDone:'All processed',notFound:'File unavailable',progress:'File restore progress'},
 uk:{manager:'Керування збереженими файлами',added:'Додано',unknown:'Дата невідома',size:'Розмір',remove:'Видалити',removing:'Видалення…',confirmRemove:'Видалити збережений файл і завантажені з нього дані?',cannotRemove:'Не можна видалити файл під час обробки.',deleteFailed:'Не вдалося видалити файл.',removed:'Файл видалено',totalSize:'Загальний розмір',unknownSize:'Невідомо',note:'Файли зберігаються тільки в цьому браузері. Видалення також очищає дані відповідного модуля.',total:'Збережено',ready:'Готово',waiting:'У черзі',active:'Завантаження',failed:'Помилка',skipped:'Збережено · очікує',paused:'Зупинено',details:'Докладніше',hide:'Сховати',reading:'Перевіряємо збережені файли…',allDone:'Обробку завершено',notFound:'Файл відсутній',progress:'Відновлення файлів'}
};
const MR_MOBILE_MANUAL_TEXT={
 pl:{restore:'Przywróć',restoring:'Przywracanie…',missing:'Brak zapisanego pliku',failed:'Nie udało się przywrócić pliku',busy:'Poczekaj na zakończenie wczytywania',ready:'Plik przywrócony'},
 ru:{restore:'Восстановить',restoring:'Восстановление…',missing:'Сохранённый файл не найден',failed:'Не удалось восстановить файл',busy:'Дождись окончания загрузки',ready:'Файл восстановлен'},
 en:{restore:'Restore',restoring:'Restoring…',missing:'Saved file not found',failed:'Could not restore file',busy:'Wait until loading completes',ready:'File restored'},
 uk:{restore:'Відновити',restoring:'Відновлення…',missing:'Збережений файл не знайдено',failed:'Не вдалося відновити файл',busy:'Дочекайтеся завершення завантаження',ready:'Файл відновлено'}
};
function mrMobileText(key){return (MR_MOBILE_MANUAL_TEXT[uiLanguage.value]||MR_MOBILE_MANUAL_TEXT.pl)[key]||key;}
function mrRestoreText(key){return (MR_RESTORE_TEXT[uiLanguage.value]||MR_RESTORE_TEXT.pl)[key]||key;}
const mrRestoreStats=computed(()=>{
 const items=mrRestore.items.filter(x=>x.status!=='removed');
 const ready=items.filter(x=>x.status==='done').length;
 const waiting=items.filter(x=>x.status==='queued').length;
 const active=items.filter(x=>x.status==='loading').length;
 const failed=items.filter(x=>x.status==='error'||x.status==='missing'||x.status==='paused').length;
 const skipped=items.filter(x=>x.status==='skipped').length;
 const applicable=items.length-skipped;
 return {total:items.length,ready,waiting,active,failed,skipped,applicable,percent:applicable?Math.round(100*(ready+failed)/applicable):100};
});
const mrMemoryItems=computed(()=>{
 const rows=mrRestore.items.filter(item=>item.status!=='removed');
 if(pracownicyMohito.savedAt)rows.unshift({slot:'pracownicyMohito',label:'Grafik MOHITO',name:pracownicyMohito.fileName,savedAt:pracownicyMohito.savedAt,size:null,status:'done',local:true});
 if(pracownicy.savedAt)rows.unshift({slot:'pracownicy',label:'Grafik SINSAY',name:pracownicy.fileName,savedAt:pracownicy.savedAt,size:null,status:'done',local:true});
 if(employeeTraining.savedAt)rows.push({slot:'employeeTraining',label:eMsg('Rejestr szkoleń','Реестр обучения','Training register','Реєстр навчання'),name:employeeTraining.fileName,savedAt:employeeTraining.savedAt,size:employeeTraining.fileSize||null,status:'done',local:true});
 return rows;
});
const mrMemoryBytes=computed(()=>mrMemoryItems.value.reduce((total,item)=>total+(Number(item.size)>0?Number(item.size):0),0));
function mrMemorySize(size){if(size==null||!Number.isFinite(Number(size)))return mrRestoreText('unknownSize');const n=Number(size);if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1).replace('.',',')+' KB';return (n/1048576).toFixed(1).replace('.',',')+' MB';}
function mrMemoryDate(iso){if(!iso)return mrRestoreText('unknown');const d=new Date(iso);return Number.isNaN(d.getTime())?mrRestoreText('unknown'):pracownicyFmtDate(iso);}
const mrRestoreActive=computed(()=>mrRestore.items.find(x=>x.status==='loading')||null);
function mrRestoreStatus(item){return mrRestoreText({queued:'waiting',loading:'active',done:'ready',error:'failed',missing:'notFound',paused:'paused',skipped:'skipped',removing:'removing'}[item.status]||'waiting');}
function mrRestorePercent(slot){const n=Number(MR_SLOT_STATE[slot]?.progress?.percent)||0;return Math.max(0,Math.min(100,Math.round(n)));}

function mrHasIndexedDB(){try{return typeof indexedDB!=='undefined';}catch(e){return false;}}
let mrDbPromise=null;
function mrDb(){if(mrDbPromise)return mrDbPromise;mrDbPromise=new Promise((res,rej)=>{try{const rq=indexedDB.open(MR_FILES_DB,2);rq.onupgradeneeded=()=>{if(!rq.result.objectStoreNames.contains(MR_FILES_STORE))rq.result.createObjectStore(MR_FILES_STORE);if(!rq.result.objectStoreNames.contains(MR_META_STORE))rq.result.createObjectStore(MR_META_STORE);};rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error);}catch(e){rej(e);}});return mrDbPromise;}
function mrTx(mode,fn){return mrDb().then(db=>new Promise((res,rej)=>{const tx=db.transaction(MR_FILES_STORE,mode);const holder=fn(tx.objectStore(MR_FILES_STORE));tx.oncomplete=()=>res(holder&&holder.value);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);}));}
function mrMetaTx(mode,fn){return mrDb().then(db=>new Promise((res,rej)=>{const tx=db.transaction(MR_META_STORE,mode);const holder=fn(tx.objectStore(MR_META_STORE));tx.oncomplete=()=>res(holder&&holder.value);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);}));}
function mrStoredMeta(){return mrMetaTx('readonly',st=>{const holder={value:[]};const q=st.getAll();q.onsuccess=()=>{holder.value=q.result||[];};return holder;});}
function mrMetaFromRecord(slot,v){return {slot,name:String(v.name||''),savedAt:v.savedAt||'',size:v.blob&&typeof v.blob.size==='number'?v.blob.size:null};}
function mrMetaSave(meta){return mrMetaTx('readwrite',st=>{st.put(meta,meta.slot);});}
function mrMemoryUpdate(slot,metadata,status){let item=mrRestore.items.find(x=>x.slot===slot);if(!item){item={slot,label:MR_SLOT_LABELS[slot]||slot,name:'',savedAt:'',size:null,status:'queued'};mrRestore.items.push(item);}
 item.name=metadata.name||item.name;item.savedAt=metadata.savedAt||item.savedAt;item.size=metadata.size==null?item.size:metadata.size;if(status)item.status=status;
}
function mrFilePut(slot,file){
 const savedAt=new Date().toISOString();
 if(!mrHasIndexedDB())return Promise.resolve();
 const meta={slot,name:file.name,savedAt,size:file.size};
 return mrDb().then(db=>new Promise((res,rej)=>{
  const tx=db.transaction([MR_FILES_STORE,MR_META_STORE],'readwrite');
  tx.objectStore(MR_FILES_STORE).put({name:file.name,type:file.type||'',lastModified:file.lastModified||Date.now(),savedAt,blob:file},slot);
  tx.objectStore(MR_META_STORE).put(meta,slot);
  tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);
 })).then(()=>{const ms=MR_SLOT_STATE[slot];if(ms)ms.savedAt=savedAt;mrSaved[slot]={name:file.name,savedAt};mrMemoryUpdate(slot,meta,'done');})
 .catch(e=>{console.warn('Mr. Robot: nie udało się zapamiętać pliku',slot,e);});
}
const mrSkipNextFileDelete=new Set();
obsada.setPersist(file=>mrFilePut('obsada',file));
function mrFileDel(slot){
 if(mrSkipNextFileDelete.delete(slot)){delete mrSaved[slot];const st=MR_SLOT_STATE[slot];if(st)st.savedAt='';return Promise.resolve();}
 delete mrSaved[slot];const ms=MR_SLOT_STATE[slot];if(ms)ms.savedAt='';
 return mrDb().then(db=>new Promise((res,rej)=>{
  const tx=db.transaction([MR_FILES_STORE,MR_META_STORE],'readwrite');
  tx.objectStore(MR_FILES_STORE).delete(slot);tx.objectStore(MR_META_STORE).delete(slot);
  tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);
 })).catch(e=>{console.warn('Mr. Robot: nie udało się usunąć pliku',slot,e);});
}
function mrFileGetAll(){return mrTx('readonly',st=>{const holder={value:{}};const c=st.openCursor();c.onsuccess=()=>{const cur=c.result;if(cur){holder.value[cur.key]=cur.value;cur.continue();}};return holder;});}
function mrWrapLoad(slot,fn){return function(e){const f=e&&e.target&&e.target.files&&e.target.files[0];if(f&&!e.__mrRestore)mrPending[slot]=f;return fn(e);};}
function mrWrapReset(slot,fn){return function(...a){delete mrPending[slot];mrFileDel(slot);return fn.apply(this,a);};}
for(const slot of Object.keys(MR_SLOT_STATE)){const st=MR_SLOT_STATE[slot];watch(()=>[st.fileName,st.records,st.rows],()=>{const f=mrPending[slot];if(f&&st.fileName===f.name&&(slot!=='geek'||st.result)){delete mrPending[slot];mrFilePut(slot,f);}});}
kpiOnAuditFile=mrWrapLoad('kpiAudit',kpiOnAuditFile);
kpiOnScalanieFile=mrWrapLoad('kpiScalanie',kpiOnScalanieFile);
kpiOnRozkFile=mrWrapLoad('kpiRozk',kpiOnRozkFile);
kpiOnNvFile=mrWrapLoad('kpiNv',kpiOnNvFile);
kpiOnDecFile=mrWrapLoad('kpiDec',kpiOnDecFile);
audytOnFile=mrWrapLoad('audyt',audytOnFile);
mdtOnFile=mrWrapLoad('mdt',mdtOnFile);
stockOnFile=mrWrapLoad('stock',stockOnFile);
przestojeOnFile=mrWrapLoad('przestoje',przestojeOnFile);
toteOnMpFile=mrWrapLoad('toteMp',toteOnMpFile);
toteOnRsFile=mrWrapLoad('toteRs',toteOnRsFile);
geekOnFile=mrWrapLoad('geek',geekOnFile);
kpiResetAudit=mrWrapReset('kpiAudit',kpiResetAudit);
kpiResetScalanie=mrWrapReset('kpiScalanie',kpiResetScalanie);
kpiResetRozk=mrWrapReset('kpiRozk',kpiResetRozk);
kpiResetNv=mrWrapReset('kpiNv',kpiResetNv);
kpiResetDec=mrWrapReset('kpiDec',kpiResetDec);
audytReset=mrWrapReset('audyt',audytReset);
mdtReset=mrWrapReset('mdt',mdtReset);
stockReset=mrWrapReset('stock',stockReset);
przestojeReset=mrWrapReset('przestoje',przestojeReset);
toteResetMp=mrWrapReset('toteMp',toteResetMp);
toteResetRs=mrWrapReset('toteRs',toteResetRs);
geekReset=mrWrapReset('geek',geekReset);
const mrSavedList=computed(()=>{const out=[];if(employeeTraining.savedAt)out.push({slot:'employeeTraining',label:eMsg('Rejestr szkoleń','Реестр обучения','Training register','Реєстр навчання'),name:employeeTraining.fileName,savedAt:employeeTraining.savedAt});if(pracownicyMohito.savedAt)out.push({slot:'pracownicyMohito',label:'Grafik MOHITO',name:pracownicyMohito.fileName,savedAt:pracownicyMohito.savedAt});if(pracownicy.savedAt)out.push({slot:'pracownicy',label:'Grafik SINSAY',name:pracownicy.fileName,savedAt:pracownicy.savedAt});for(const slot of Object.keys(MR_SLOT_LABELS)){const st=MR_SLOT_STATE[slot];if(st&&st.savedAt)out.push({slot,label:MR_SLOT_LABELS[slot],name:st.fileName,savedAt:st.savedAt});}return out;});
function mrSavedTitle(slot){const v=mrSaved[slot];return v?`Zapamiętany w przeglądarce · ${pracownicyFmtDate(v.savedAt)}`:'';}
function mrClearAllSaved(){if(!window.confirm(uiLanguage.value==='ru'?'Удалить все сохранённые файлы из браузера?\nЗагруженные данные будут очищены.':uiLanguage.value==='en'?'Delete all saved files from this browser?\nCurrently loaded data will be cleared.':uiLanguage.value==='uk'?'Видалити всі збережені файли з браузера?\nЗавантажені дані буде очищено.':'Usunąć wszystkie zapamiętane pliki z przeglądarki?\nAktualnie wczytane dane zostaną wyczyszczone.'))return;mrRestore.runId++;mrRestore.items=[];mrRestore.phase='complete';for(const slot of Object.keys(MR_SLOT_LABELS))delete mrPending[slot];mrDb().then(db=>new Promise((res,rej)=>{const tx=db.transaction([MR_FILES_STORE,MR_META_STORE],'readwrite');tx.objectStore(MR_FILES_STORE).clear();tx.objectStore(MR_META_STORE).clear();tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);})).catch(e=>console.warn('Mr. Robot: czyszczenie pamięci nieudane',e));for(const k of Object.keys(mrSaved))delete mrSaved[k];kpiResetAudit();kpiResetScalanie();kpiResetRozk();kpiResetNv();kpiResetDec();audytReset();mdtReset();stockReset();przestojeReset();toteResetMp();toteResetRs();geekReset();obsada.reset();if(pracownicy.loaded||pracownicy.savedAt)pracownicyReset();if(pracownicyMohito.loaded||pracownicyMohito.savedAt)pracownicyMohitoReset();employeeClearTraining();showToast('Pamięć przeglądarki wyczyszczona','success','REMOVED');}
// Remove one saved file, not the entire browser memory. Never interrupt a running worker.
const MR_MEMORY_RESET={kpiAudit:()=>kpiResetAudit(),kpiScalanie:()=>kpiResetScalanie(),kpiRozk:()=>kpiResetRozk(),kpiNv:()=>kpiResetNv(),kpiDec:()=>kpiResetDec(),audyt:()=>audytReset(),mdt:()=>mdtReset(),stock:()=>stockReset(),przestoje:()=>przestojeReset(),toteMp:()=>toteResetMp(),toteRs:()=>toteResetRs(),geek:()=>geekReset(),obsada:()=>obsada.reset()};
async function mrMemoryRemove(slot){
 const item=mrRestore.items.find(x=>x.slot===slot);
 if(item?.status==='loading'||item?.status==='removing'||MR_SLOT_STATE[slot]?.loading||(slot==='pracownicy'&&pracownicy.loading||slot==='pracownicyMohito'&&pracownicyMohito.loading)){showToast(mrRestoreText('cannotRemove'),'warning','SELECT');return;}
 const label=slot==='pracownicyMohito'?'Grafik MOHITO':slot==='pracownicy'?'Grafik SINSAY':slot==='employeeTraining'?'Rejestr szkoleń':MR_SLOT_LABELS[slot]||slot;
 if(!window.confirm(mrRestoreText('confirmRemove')+'\n'+label+' — '+(item?.name||(slot==='employeeTraining'?employeeTraining.fileName:pracownicy.fileName)||'')))return;
 if(slot==='pracownicyMohito'){pracownicyMohitoReset();showToast(mrRestoreText('removed'),'success','REMOVED');return;}
 if(slot==='pracownicy'){pracownicyReset();showToast(mrRestoreText('removed'),'success','REMOVED');return;}
 if(slot==='employeeTraining'){await employeeClearTraining();showToast(mrRestoreText('removed'),'success','REMOVED');return;}
 if(!item)return;
 const previous=item.status;item.status='removing';
 try{
  await mrDb().then(db=>new Promise((res,rej)=>{
   const tx=db.transaction([MR_FILES_STORE,MR_META_STORE],'readwrite');
   tx.objectStore(MR_FILES_STORE).delete(slot);tx.objectStore(MR_META_STORE).delete(slot);
   tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);
  }));
  item.status='removed';delete mrPending[slot];delete mrSaved[slot];
  // Wrapped reset also clears all results and dependent data (and does an idempotent delete).
  mrSkipNextFileDelete.add(slot);MR_MEMORY_RESET[slot]?.();
  if(mrRestore.phase!=='running')mrRestore.items=mrRestore.items.filter(x=>x.status!=='removed');
  showToast(mrRestoreText('removed'),'success','REMOVED');
 }catch(e){item.status=previous;console.warn('Mr. Robot: nie udało się usunąć zapisanego pliku',slot,e);showToast(mrRestoreText('deleteFailed'),'error','deleteFailed');}
}
// Restore only one saved workbook at a time. Avoid cloning every stored Blob and
// starting several XLSX workers simultaneously during application startup.
function mrStoredKeys(){return mrTx('readonly',st=>{const h={value:[]};const q=st.getAllKeys();q.onsuccess=()=>{h.value=q.result||[];};return h;});}
function mrStoredOne(slot){return mrTx('readonly',st=>{const h={value:null};const q=st.get(slot);q.onsuccess=()=>{h.value=q.result||null;};return h;});}
function mrRestoreWait(st,limitMs=180000){return new Promise(resolve=>{
 const started=Date.now();
 function check(){if(!st.loading){resolve(true);return;}if(Date.now()-started>limitMs){resolve(false);return;}setTimeout(check,120);}
 setTimeout(check,120);
});}
// Mobile-only: restore one selected workbook using the same existing loader.
// No automatic processing on mobile startup; desktop queue is unchanged.
const mrManualRestore=reactive({active:''});
const MR_MANUAL_HANDLERS={
 kpiAudit:()=>kpiOnAuditFile,kpiScalanie:()=>kpiOnScalanieFile,kpiRozk:()=>kpiOnRozkFile,
 kpiNv:()=>kpiOnNvFile,kpiDec:()=>kpiOnDecFile,audyt:()=>audytOnFile,mdt:()=>mdtOnFile,
 stock:()=>stockOnFile,przestoje:()=>przestojeOnFile,toteMp:()=>toteOnMpFile,
 toteRs:()=>toteOnRsFile,geek:()=>geekOnFile,
 obsada:()=>e=>obsada.loadFile(e.target.files[0],{restore:true,savedAt:mrSaved.obsada?.savedAt})
};
function mrMobileCanRestore(slot){
 if(!mobileLite||!MR_MANUAL_HANDLERS[slot])return false;
 const item=mrRestore.items.find(x=>x.slot===slot),state=MR_SLOT_STATE[slot];
 return !!item&&item.status!=='removed'&&item.status!=='done'&&item.status!=='loading'
   &&item.status!=='removing'&&!mrManualRestore.active&&!state?.loading;
}
async function mrRestoreOneMobile(slot){
 if(!mrMobileCanRestore(slot))return;
 const item=mrRestore.items.find(x=>x.slot===slot),state=MR_SLOT_STATE[slot];
 const handler=MR_MANUAL_HANDLERS[slot]?.();
 if(!item||!state||!handler)return;
 const runId=mrRestore.runId;
 mrManualRestore.active=slot;item.status='loading';
 try{
  const record=await mrStoredOne(slot);
  if(runId!==mrRestore.runId||item.status==='removed')return;
  if(!record||!record.blob){item.status='missing';showToast(mrMobileText('missing'),'warning','NO_DATA');return;}
  const info=mrMetaFromRecord(slot,record);
  item.name=info.name;item.savedAt=info.savedAt;item.size=info.size;
  const file=new File([record.blob],record.name,{type:record.type||'',lastModified:record.lastModified||Date.now()});
  // Keep the original upload path; do not resave the same file in IndexedDB.
  mrSaved[slot]={name:record.name,savedAt:record.savedAt};
  state.savedAt=record.savedAt||'';
  handler({target:{files:[file]},__mrRestore:true});
  const completed=await mrRestoreWait(state);
  if(runId!==mrRestore.runId||item.status==='removed')return;
  if(completed&&state.fileName===file.name&&
    (Array.isArray(state.records)?(slot==='kpiDec'?state.progress.percent===100:state.records.length>0):Array.isArray(state.rows)?state.rows.length>0:(slot==='obsada'?!!state.model:!!state.result))){
    item.status='done';showToast(mrMobileText('ready'),'success','EXPORTED');
  }else{item.status=completed?'error':'paused';showToast(mrMobileText('failed'),'error','UNKNOWN');}
 }catch(err){if(runId===mrRestore.runId&&item.status!=='removed')item.status='error';console.warn('Mr. Robot: mobile manual restore failed',slot,err);showToast(mrMobileText('failed'),'error','UNKNOWN');}
 finally{if(mrManualRestore.active===slot)mrManualRestore.active='';}
}
async function mrRestoreFiles(){
 if(!mrHasIndexedDB()){mrRestore.phase='unavailable';return;}
 const runId=++mrRestore.runId;
 const handlers={kpiAudit:kpiOnAuditFile,kpiScalanie:kpiOnScalanieFile,kpiRozk:kpiOnRozkFile,kpiNv:kpiOnNvFile,kpiDec:kpiOnDecFile,audyt:audytOnFile,mdt:mdtOnFile,stock:stockOnFile,przestoje:przestojeOnFile,toteMp:toteOnMpFile,toteRs:toteOnRsFile,geek:geekOnFile,obsada:e=>obsada.loadFile(e.target.files[0],{restore:true,savedAt:mrSaved.obsada?.savedAt})};
 try{
  const [keys,metadata]=await Promise.all([mrStoredKeys(),mrStoredMeta()]);
  if(runId!==mrRestore.runId)return;
  const metadataMap=new Map(metadata.map(m=>[m.slot,m]));
  mrRestore.items=keys.filter(slot=>handlers[slot]&&MR_SLOT_STATE[slot]).map(slot=>({
   slot,label:MR_SLOT_LABELS[slot],name:metadataMap.get(slot)?.name||'',
   savedAt:metadataMap.get(slot)?.savedAt||'',size:metadataMap.get(slot)?.size??null,
   status:mobileLite?'skipped':'queued'
  }));
  mrRestore.phase='running';
  for(const item of mrRestore.items){
   if(runId!==mrRestore.runId)return;
   if(item.status!=='queued')continue;
   const slot=item.slot,h=handlers[slot],ms=MR_SLOT_STATE[slot];
   item.status='loading';
   let v;
   try{v=await mrStoredOne(slot);}catch(e){item.status='error';console.warn('Mr. Robot: plik niedostępny',slot,e);continue;}
   if(runId!==mrRestore.runId)return;
   if(!v||!v.blob){item.status='missing';continue;}
   const info=mrMetaFromRecord(slot,v);
   item.name=info.name;item.savedAt=info.savedAt;item.size=info.size;
   if(!item.metadataWritten){item.metadataWritten=true;try{await mrMetaSave(info);}catch(e){console.warn('Mr. Robot: metadata',e);}}
   try{
    const file=new File([v.blob],v.name,{type:v.type||'',lastModified:v.lastModified||Date.now()});
    mrSaved[slot]={name:v.name,savedAt:v.savedAt};ms.savedAt=v.savedAt||'';
    h({target:{files:[file]},__mrRestore:true,__mrSilentRestore:true});
    const completed=await mrRestoreWait(ms);
    if(runId!==mrRestore.runId)return;
    if(!completed){
     item.status='paused';
     for(const pending of mrRestore.items)if(pending.status==='queued')pending.status='paused';
     console.warn('Mr. Robot: przywracanie trwa zbyt długo, przerwano kolejkę',slot);
     break;
    }
    // Do not claim success merely because the worker stopped; verify the
    // existing module has accepted the workbook under its original filename.
    if(ms.fileName===file.name && (Array.isArray(ms.records)?(slot==='kpiDec'?ms.progress.percent===100:ms.records.length>0):Array.isArray(ms.rows)?ms.rows.length>0:(slot==='obsada'?!!ms.model:!!ms.result))){item.status='done';}
    else item.status='error';
    await new Promise(resolve=>setTimeout(resolve,80));
   }catch(e){item.status='error';console.warn('Mr. Robot: nie udało się przywrócić',slot,e);}
  }
  if(runId!==mrRestore.runId)return;
  mrRestore.phase='complete';
  mrRestore.items=mrRestore.items.filter(x=>x.status!=='removed');

 }catch(e){if(runId!==mrRestore.runId)return;mrRestore.phase='error';console.warn('Mr. Robot: pamięć plików niedostępna',e);}
}

// Konsolidacja Intelligence reads the loaded MP data without changing warehouse results.
// The scenarios and opportunities below are separate, advisory calculations.
const intelConsTab=ref('discoveries');
const intelConsScenario=ref(20);
const intelConsMin=ref(5);
const intelConsData=ref([]);
const intelConsLoading=ref(false);
let intelConsRunId=0;
const intelConsExpanded=ref('');
const intelConsText={
 discoveries:['Odkrycia','Находки','Discoveries','Знахідки'],
 simulations:['Symulacje','Сценарии','Scenarios','Сценарії'],
 opportunities:['Możliwości','Возможности','Opportunities','Можливості'],
 almost:['Blisko minimalnej liczby lokalizacji','Почти прошли минимум локаций','Near the minimum-location threshold','Майже пройшли мінімум локацій'],
 nearPct:['Niewiele ponad progiem procentowym','Немного выше процентного порога','Just above the percentage threshold','Трохи вище відсоткового порогу'],
 fragmented:['Rozproszone bez dominującej lokalizacji','Распределены без доминирующей локации','Fragmented without a dominant location','Розподілені без домінантної локації'],
 equal:['Równomiernie rozłożone stany','Равномерно распределённые остатки','Evenly spread balances','Рівномірно розподілені залишки'],
 explanation:['Kandydaci spoza obecnego raportu, bez automatycznej zmiany filtrów.','Кандидаты вне текущего отчёта. Фильтры автоматически не меняются.','Candidates outside the current report. No automatic filter changes.','Кандидати поза поточним звітом. Фільтри не змінюються.'],
 percent:['Próg procentowy','Процентный порог','Percentage threshold','Відсотковий поріг'],
 minimum:['Minimum małych lokalizacji','Минимум малых локаций','Minimum small locations','Мінімум малих локацій'],
 scenarioHint:['Porównanie z aktualnym raportem. Symulacja nie zmienia wyników ani zaznaczeń.','Сравнение с текущим отчётом. Сценарий не изменяет результаты и выбор локаций.','Compared with the current report. This simulation changes neither results nor selections.','Порівняння з поточним звітом. Сценарій не змінює результатів і вибору.'],
 suggested:['Szybkie warianty','Быстрые варианты','Quick scenarios','Швидкі варіанти'],
 added:['Nowe EAN','Новые EAN','New EANs','Нові EAN'],
 removed:['EAN poza scenariuszem','EAN исключены сценарием','EANs excluded by scenario','EAN поза сценарієм'],
 current:['EAN w obecnym raporcie','EAN в текущем отчёте','EANs in current report','EAN в поточному звіті'],
 scenarioTotal:['EAN w scenariuszu','EAN в сценарии','EANs in scenario','EAN у сценарії'],
 noCandidates:['Brak kandydatów dla tych kryteriów.','Кандидатов по этим условиям нет.','No candidates for these conditions.','Немає кандидатів за цими умовами.'],
 showMore:['Szczegóły','Подробнее','Details','Деталі'],
 low:['Małe lokalizacje','Малые локации','Small locations','Малі локації'],
 threshold:['Wymagany próg dla tego EAN','Необходимый процент для этого EAN','Percentage needed for this EAN','Необхідний відсоток для цього EAN'],
 missing:['Brakuje','Не хватает','Missing','Бракує'],
 rows:['Lokalizacje z dodatnim stanem','Локации с положительным остатком','Locations with positive stock','Локації з додатним залишком'],
 share:['Udział największego stanu','Доля крупнейшего остатка','Largest stock share','Частка найбільшого залишку'],
 balanced:['Brak wyraźnie dominującego stanu; sprawdź ręcznie możliwość połączenia.','Нет явно доминирующего остатка. Проверь возможность объединения вручную.','No clearly dominant balance. Check consolidation feasibility manually.','Немає явно найбільшого залишку. Перевірте можливість об’єднання вручну.'],
 multi:['Grupy małych stanów do sprawdzenia','Группы небольших остатков для проверки','Small-stock groups to inspect','Групи малих залишків для перевірки'],
 multiHint:['Kilka dodatnich stanów może tworzyć grupę do ręcznej weryfikacji. Brak danych o pojemności, więc nie jest to gotowy plan przeniesienia.','Несколько небольших остатков можно рассмотреть вместе. Без вместимости локаций это не готовый план перемещений.','Several small balances could be reviewed together. Without bin capacity data, this is not a move plan.','Кілька малих залишків можна перевірити разом. Без даних про місткість це не план переміщень.'],
 alternative:['Alternatywne miejsca docelowe','Альтернативные места назначения','Alternative destination locations','Альтернативні місця призначення'],
 alternativeHint:['Pokazano lokalizacje z największymi dodatnimi stanami. Ich pojemność nie jest znana.','Показаны локации с наибольшими положительными остатками. Свободная вместимость неизвестна.','Locations with the highest positive balances are shown. Free capacity is unknown.','Показано локації з найбільшими додатними залишками. Вільна місткість невідома.'],
 concentration:['Koncentracja możliwości','Концентрация возможностей','Opportunity concentration','Концентрація можливостей'],
 concentrationHint:['Udział małych lokalizacji obecnego raportu przypadający na 5 EAN o największej liczbie takich lokalizacji. To nie są gwarantowane zwolnione miejsca.','Доля малых локаций текущего отчёта у пяти EAN с наибольшим числом таких локаций. Это не гарантированно освобождаемые места.','Share of current-report small locations belonging to the five EANs with the most small locations. Not guaranteed freed bins.','Частка малих локацій поточного звіту серед п’яти EAN з найбільшою кількістю таких локацій. Це не гарантовано звільнені місця.'],
 checks:['Uwaga: niespójności w danych','Внимание: проблемы в данных','Attention: data issues','Увага: проблеми в даних'],
 duplicates:['EAN z powtórzonym adresem','EAN с повторным адресом','EANs with duplicate locations','EAN з повторною адресою'],
 invalid:['Wiersze bez EAN lub z nieprawidłową ilością','Строки без EAN или с неправильным количеством','Rows missing EAN or with invalid quantity','Рядки без EAN або з невірною кількістю'],
 none:['Nie znaleziono dodatkowych przypadków.','Дополнительных случаев не найдено.','No additional cases found.','Додаткових випадків не знайдено.'],
 source:['Dane z obecnie wczytanego arkusza MP','Данные из текущего файла MP','Using the currently loaded MP workbook','Дані з поточного файлу MP'],
 safety:['Wskazówki wymagają sprawdzenia fizycznej pojemności i ograniczeń magazynowych. Główna Konsolidacja pozostaje bez zmian.','Рекомендации требуют проверки реальной вместимости и складских ограничений. Основная Konsolidacja не изменяется.','Verify actual bin capacity and warehouse restrictions. Main Konsolidacja is unchanged.','Потрібно перевірити місткість і складські обмеження. Основна Konsolidacja незмінна.'],
 places:['lok.','лок.','bins','лок.'],
 pieces:['szt.','шт.','units','шт.'],
 sample:['Przykładowe EAN','Примеры EAN','Example EANs','Приклади EAN'],
 loading:['Trwa analiza…','Выполняется анализ…','Analyzing…','Триває аналіз…']
};
function intelConsT(key){uiLanguage.value;const ix={pl:0,ru:1,en:2,uk:3}[uiLanguage.value]??0;return intelConsText[key]?.[ix]||key;}
function intelConsMeasure(g,pct){const limit=g.maxItems*(pct/100);let count=0;
 for(const r of g.rows){if(r.loc!==g.mainLoc&&r.qty>0&&r.qty<=limit)count++;}
 return count;}
// Build on demand in chunks, so the modal can paint during large data sets.
async function intelConsOpen(){
 if(!konsolidacja.result||intelConsLoading.value)return;
 intelConsLoading.value=true;
 const result=konsolidacja.result,records=toteMp.records;
 const runId=++intelConsRunId;
 const details={type:'consolidation',module:'mp',title:'Konsolidacja',fileName:toteMp.fileName,invalid:0,duplicateEan:0,loading:true};
 intelPanel.value=details;intelConsTab.value='discoveries';intelConsExpanded.value='';
 intelConsScenario.value=result.percent;intelConsMin.value=result.minLocations;
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  const groups=new Map();let invalid=0;
  for(let i=0;i<records.length;i++){
   if(runId!==intelConsRunId||intelPanel.value?.type!=='consolidation'||konsolidacja.result!==result)return;
   const r=records[i];
   if(mpLocationAllowed(r.location)){
    const ean=String(r.ean||'').trim(),loc=String(r.location||'').trim(),qty=Number(r.qty);
    if(!ean||!Number.isFinite(qty)){invalid++;}
    else{
     let g=groups.get(ean);
     if(!g){g={ean,rows:[],descriptions:new Set(),mainLoc:loc,maxItems:qty,addresses:new Set(),duplicates:0};groups.set(ean,g);}
     else if(qty>g.maxItems){g.maxItems=qty;g.mainLoc=loc;}
     if(g.addresses.has(loc))g.duplicates++;
     g.addresses.add(loc);
     const desc=String(r.technicalDescription||'').trim();if(desc)g.descriptions.add(desc);
     g.rows.push({loc,qty});
    }
   }
   if(i>0&&i%8000===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  const data=[];let dup=0;
  for(const g of groups.values()){
   if(g.duplicates)dup++;
   const positive=g.rows.filter(r=>r.qty>0);
   const totalQty=positive.reduce((s,r)=>s+r.qty,0);
   const smallCount=intelConsMeasure(g,result.percent);
   const possible=positive.filter(r=>r.loc!==g.mainLoc);
   const sorted=possible.map(r=>({loc:r.loc,qty:r.qty,ratio:g.maxItems>0?r.qty/g.maxItems*100:Infinity})).sort((a,b)=>a.ratio-b.ratio);
   data.push({ean:g.ean,rows:g.rows,descriptions:[...g.descriptions],mainLoc:g.mainLoc,maxItems:g.maxItems,
    totalQty,positiveCount:positive.length,share:totalQty>0?g.maxItems/totalQty*100:0,smallCount,
    duplicates:g.duplicates,sorted,alt:positive.slice().sort((a,b)=>b.qty-a.qty).slice(0,3)});
   if(data.length%2500===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  if(runId!==intelConsRunId||intelPanel.value?.type!=='consolidation'||konsolidacja.result!==result)return;
  intelConsData.value=markRaw(data);
  intelPanel.value.invalid=invalid;intelPanel.value.duplicateEan=dup;intelPanel.value.loading=false;
 }catch(err){console.warn('Intelligence Konsolidacja',err);if(runId===intelConsRunId&&intelPanel.value?.type==='consolidation')intelClose();}
 finally{intelConsLoading.value=false;}
}
const intelConsExcluded=computed(()=>{
 const found=new Set(konsolidacja.report.map(e=>e.ean));
 return intelConsData.value.filter(e=>!found.has(e.ean));
});
const intelConsNear=computed(()=>{
 const min=konsolidacja.result?.minLocations||1;
 return intelConsExcluded.value.filter(e=>e.smallCount>0&&e.smallCount<min&&e.smallCount>=Math.max(1,min-2))
 .sort((a,b)=>b.smallCount-a.smallCount||a.ean.localeCompare(b.ean)).slice(0,8);
});
const intelConsNearPercent=computed(()=>{
 const min=konsolidacja.result?.minLocations||1,pct=konsolidacja.result?.percent||20;
 return intelConsExcluded.value.filter(e=>{
  if(e.smallCount>=min||e.maxItems<=0)return false;
  const needed=e.sorted[min-1]?.ratio;
  return Number.isFinite(needed)&&needed>pct&&needed<=pct+5;
 }).map(e=>({...e,needed:e.sorted[min-1].ratio})).sort((a,b)=>a.needed-b.needed).slice(0,8);
});
const intelConsFragmented=computed(()=>intelConsExcluded.value.filter(e=>e.positiveCount>=4&&e.totalQty>0&&e.share<=35)
 .sort((a,b)=>a.share-b.share||b.positiveCount-a.positiveCount).slice(0,6));
const intelConsBalanced=computed(()=>intelConsExcluded.value.filter(e=>e.positiveCount>=3&&e.totalQty>0&&e.share<=45)
 .sort((a,b)=>b.positiveCount-a.positiveCount||a.share-b.share).slice(0,6));
const intelConsClusters=computed(()=>intelConsExcluded.value.filter(e=>e.sorted.length>=2&&e.maxItems>0&&e.sorted[0].loc!==e.sorted[1].loc)
 .map(e=>{
  const pair=e.sorted.slice(0,2);return {...e,pair,ratio:(pair[0].qty+pair[1].qty)/e.maxItems*100};
 }).filter(e=>e.ratio<=100).sort((a,b)=>a.ratio-b.ratio||b.positiveCount-a.positiveCount).slice(0,8));
const intelConsAlternative=computed(()=>intelConsExcluded.value.filter(e=>e.alt.length>=2&&e.positiveCount>=3)
 .sort((a,b)=>b.positiveCount-a.positiveCount).slice(0,6));
const intelConsConcentration=computed(()=>{
 const r=konsolidacja.report;
 const ordered=r.map(e=>e.smallCount).sort((a,b)=>b-a);
 const top=ordered.slice(0,5).reduce((s,n)=>s+n,0);
 return {top,total:konsolidacja.result?.totalSmall||0,share:konsolidacja.result?.totalSmall?Math.round(1000*top/konsolidacja.result.totalSmall)/10:0};
});
const intelConsSimulation=computed(()=>{
 const pct=Math.min(50,Math.max(1,Number(intelConsScenario.value)||1));
 const min=Math.max(1,Math.floor(Number(intelConsMin.value)||1));
 const before=new Set(konsolidacja.report.map(e=>e.ean));
 let count=0,addedCount=0,removedCount=0;const added=[],removed=[];
 for(const g of intelConsData.value){
  const scenarioCount=intelConsMeasure(g,pct);
  const ok=scenarioCount>=min;
  const had=before.has(g.ean);
  if(ok)count++;
  if(ok&&!had){addedCount++;if(added.length<8)added.push({...g,scenarioCount});}
  if(!ok&&had){removedCount++;if(removed.length<8)removed.push({...g,scenarioCount});}
 }
 return {count,addedCount,removedCount,added,removed};
});
const intelPanel=ref(null);
const intelRowsMode=ref('all');
const intelPage=ref(0);
const intelPageSize=24;
function intelT(key){uiLanguage.value;return window.MRIntelligence.t(uiLanguage.value,key);}
function intelClose(){intelPanel.value=null;document.body.classList.remove('mr-intel-active');intelRowsMode.value='all';intelPage.value=0;}
function intelOpenRet(metric){
 const report=geekGroups.value?.find(g=>g.ret);
 if(!report||!geek.result?.recs)return;
 const title=metric==='bins'?'PRZEGRÓDKI PRZELICZONE':metric==='mixed'?'POMIESZANYCH SZT.':metric;
 const line=report.lines.find(l=>l[0]===title);
 if(!line)return;
 intelShowGeek(title,line[1],'ret');
}
function intelShowGeek(title,expected,scope){
 if(!geek.result?.recs)return;
 const details=window.MRIntelligence.buildGeek(geek.result.recs,geek.sel,geek.opSel,geek.result.hasOp,title,expected,scope);
 details.fileName=geek.fileName;details.sheetName=geek.sheetName;
 details.operatorFilter=geek.result.hasOp?geekOpOptions.value.filter(x=>geek.opSel[x.key]).map(x=>x.label).join(', '):'';
 details.groupFilter=scope==='ret'?'AUDYT RET':geekListOptions.value.filter(x=>geek.sel[x.key]).map(x=>x.label).join(', ');
 intelPanel.value=details;intelRowsMode.value='all';intelPage.value=0;
 Vue.nextTick(()=>document.querySelector('.mr-intel-dialog .mr-intel-close')?.focus());
}
function intelOpenGeekT1(metric){const t=geekT1.value;if(!t||t.ret)return;const row=geekT1Rows().find(x=>x[0]===metric);if(row)intelShowGeek(metric,row[1],'all');}
function intelOpenNv(record){
 if(!record||!kpiNv.loaded)return;
 const details=window.MRIntelligence.buildNv(record,kpiNvNormThreshold.value);
 details.fileName=kpiNv.fileName;
 details.statusFilter=kpiNv.statusFilter;
 details.shiftFilter=kpiNv.selectedShifts.length===allShiftKeys.length?'':kpiNv.selectedShifts.join(', ');
 details.firmaFilter=kpiNv.selectedFirmy.map(attrLabel).join(', ');
 details.procesFilter=kpiNv.selectedProcesy.map(attrLabel).join(', ');
 intelPanel.value=details;document.body.classList.add('mr-intel-active');intelPage.value=0;intelRowsMode.value='all';
 Vue.nextTick(()=>document.querySelector('.mr-intel-dialog .mr-intel-close')?.focus());
}
watch(intelPanel,panel=>document.body.classList.toggle('mr-intel-active',!!panel),{flush:'sync'});
// Additional Intelligence views read already-calculated state. They do not write to any module.
function intelPresent(details){
 if(!details)return;
 intelPanel.value=details;intelPage.value=0;intelRowsMode.value='all';
 Vue.nextTick(()=>document.querySelector('.mr-intel-dialog .mr-intel-close')?.focus());
}
function intelOpenKpi(kind,record){
 if(kind==='decoversell'&&record?.perHour===null)return;
 const options={decoversell:[kpiDec,kpiDecNormThreshold.value,'Dec Oversell'],nadwe:[kpiNadwe,kpiNadweNormThreshold.value,'NADWE'],vas:[kpiVas,kpiVasNormThreshold.value,'VAS'],audit:[kpiAudit,kpiNormThreshold.value,'AUDYT'],scalanie:[kpiScalanie,kpiScalanieNormThreshold.value,'SCALANIE'],rozk:[kpiRozk,kpiRozkNormThreshold.value,'ROZKŁADANIE']};
 const item=options[kind];if(!item||!record||!item[0].records?.length)return;
 const [mod,norm,process]=item;
 const details=window.MRIntelligence.buildKpi(record,norm,record.rodzaj||process);
 details.fileName=kind==='nadwe'||kind==='vas'?kpiNv.fileName:mod.fileName;details.statusFilter=mod.statusFilter;
 if(kind==='decoversell'){details.ruleKey='decOversellRule';details.sourceRows=record.sourceRows;details.period=record.period;}
 details.shiftFilter=mod.selectedShifts?.length===allShiftKeys.length?'':(mod.selectedShifts||[]).join(', ');
 details.firmaFilter=(mod.selectedFirmy||[]).map(attrLabel).join(', ');
 details.procesFilter=(mod.selectedProcesy||[]).map(attrLabel).join(', ');
 intelPresent(details);
}

// FORMATKA_59 Intelligence: read-only explanation of the existing calculation.
// It intentionally reproduces the exact source-row rules without modifying FORMATKA_59.
const intelFmtMetric=ref('lokalizacjeUnikatowe');
const INTEL_FMT_TEXT={
 pl:{title:'Skąd pochodzą liczby?',intro:'Śledzenie obliczeń FORMATKA_59 na podstawie wierszy MP2 z ECM_AI_Audit.',selection:'Który wynik wyjaśnić?',rule:'Zasada obliczania',formula:'Obliczenie',included:'Wiersze uwzględnione',rows:'Wiersze źródłowe',location:'Lokalizacja',incident:'Incident (L)',input:'Wartość źródłowa',contribution:'Wkład do wyniku',empty:'Brak pasujących wierszy',limit:'Pokazano pierwsze 60 pasujących wierszy. Suma obejmuje wszystkie.',match:'Wynik zgodny z bieżącym raportem',mismatch:'Uwaga: wynik nie zgadza się z raportem',noExcelRows:'Parser nie przechowuje numerów wierszy Excela: lokalizacja identyfikuje wpis.',source:'Źródło: ECM_AI_Audit · tylko MP2',all:'Wszystkie wiersze MP2',counted:'Suma kolumny J (Counted Qty) dla wszystkich MP2.',unique:'Suma kolumny I (Unique Qty) dla wszystkich MP2. Nazwa nie oznacza liczby różnych SKU.',correct:'Suma kolumny I tylko dla wierszy, gdzie Incident = "-".',incidentQty:'Suma kolumny I tylko dla wierszy, gdzie Incident = "Incident".',shortage:'Wartość bezwzględna sumy kolumny K (Diff Qty) dla wierszy z Incident = "Shortage". Najpierw sumowane są wartości ze znakami.',surplus:'Suma kolumny K (Diff Qty) dla wierszy z Incident = "Surplus" (bez wartości bezwzględnej).',checked:'Liczba wierszy MP2, nie liczba unikalnych lokalizacji.',locations:'Liczba różnych niepustych nazw lokalizacji w wierszach MP2.',errors:'Liczba wierszy oznaczonych "Shortage" lub "Surplus". To nie musi być liczba różnych lokalizacji.',locShort:'Liczba wierszy z Incident = "Shortage".',locSurp:'Liczba wierszy z Incident = "Surplus".',total:'Niedobór (wartość bezwzględna sumy K dla Shortage) + nadwyżka (suma K dla Surplus).',warning:'Wyniki liczone są dokładnie według warunków modułu. Różnica ilości sztuk i liczby wierszy jest zamierzona.'},
 ru:{title:'Откуда берутся цифры?',intro:'Разбор расчётов FORMATKA_59 по строкам MP2 из ECM_AI_Audit.',selection:'Какой показатель объяснить?',rule:'Правило расчёта',formula:'Расчёт',included:'Учтено строк',rows:'Исходные строки',location:'Локация',incident:'Incident (L)',input:'Значение источника',contribution:'Вклад в результат',empty:'Нет подходящих строк',limit:'Показаны первые 60 подходящих строк. Итог учитывает все строки.',match:'Совпадает с текущим отчётом',mismatch:'Внимание: не совпадает с отчётом',noExcelRows:'Парсер не сохраняет номера строк Excel: запись определяется локацией.',source:'Источник: ECM_AI_Audit · только MP2',all:'Все строки MP2',counted:'Сумма колонки J (Counted Qty) по всем строкам MP2.',unique:'Сумма колонки I (Unique Qty) по всем строкам MP2. Это не число уникальных SKU.',correct:'Сумма колонки I только для строк с Incident = "-".',incidentQty:'Сумма колонки I только для строк с Incident = "Incident".',shortage:'Модуль складывает значения колонки K (Diff Qty) по строкам Incident = "Shortage", затем берёт модуль общей суммы. Не сумма модулей по строкам.',surplus:'Сумма колонки K (Diff Qty) для строк Incident = "Surplus" без модуля.',checked:'Количество строк MP2, а не уникальных локаций.',locations:'Количество разных непустых названий локаций в строках MP2.',errors:'Количество строк с Incident = "Shortage" или "Surplus". Это не обязательно количество уникальных локаций.',locShort:'Количество строк с Incident = "Shortage".',locSurp:'Количество строк с Incident = "Surplus".',total:'Недостача (модуль суммы K для Shortage) + излишки (сумма K для Surplus).',warning:'Это точные правила модуля. Количество штук и количество строк означают разные вещи.'},
 en:{title:'Where do the numbers come from?',intro:'FORMATKA_59 calculations traced to MP2 source records in ECM_AI_Audit.',selection:'Which result should be explained?',rule:'Calculation rule',formula:'Calculation',included:'Rows included',rows:'Source records',location:'Location',incident:'Incident (L)',input:'Source value',contribution:'Contribution',empty:'No matching rows',limit:'First 60 matching records shown. Totals use every record.',match:'Matches the current report',mismatch:'Warning: does not match the report',noExcelRows:'The parser does not retain Excel row numbers: locations identify records.',source:'Source: ECM_AI_Audit · MP2 only',all:'All MP2 records',counted:'Sum of column J (Counted Qty) across all MP2 records.',unique:'Sum of column I (Unique Qty) across all MP2 records. This is not a distinct-SKU count.',correct:'Sum of column I where Incident = "-" only.',incidentQty:'Sum of column I where Incident = "Incident" only.',shortage:'Absolute value of the signed sum of column K (Diff Qty) for Incident = "Shortage". Absolute value is applied after summing.',surplus:'Signed sum of column K (Diff Qty) for Incident = "Surplus".',checked:'Count of MP2 records, not unique locations.',locations:'Count of distinct non-empty location identifiers across MP2 records.',errors:'Count of rows where Incident = "Shortage" or "Surplus", not necessarily unique locations.',locShort:'Count of records with Incident = "Shortage".',locSurp:'Count of records with Incident = "Surplus".',total:'Shortage (absolute signed K sum) plus surplus (signed K sum).',warning:'These are the module’s exact rules. Piece quantities and record counts are different measures.'},
 uk:{title:'Звідки беруться цифри?',intro:'Пояснення розрахунків FORMATKA_59 за рядками MP2 з ECM_AI_Audit.',selection:'Який показник пояснити?',rule:'Правило розрахунку',formula:'Розрахунок',included:'Враховано рядків',rows:'Вихідні рядки',location:'Локація',incident:'Incident (L)',input:'Вихідне значення',contribution:'Внесок у результат',empty:'Немає відповідних рядків',limit:'Показано перші 60 рядків. Підсумок враховує всі.',match:'Збігається з поточним звітом',mismatch:'Увага: не збігається зі звітом',noExcelRows:'Парсер не зберігає номери рядків Excel: записи ідентифікуються локаціями.',source:'Джерело: ECM_AI_Audit · лише MP2',all:'Усі рядки MP2',counted:'Сума колонки J (Counted Qty) для всіх MP2.',unique:'Сума колонки I (Unique Qty) для всіх MP2. Це не число унікальних SKU.',correct:'Сума колонки I лише для рядків Incident = "-".',incidentQty:'Сума колонки I лише для рядків Incident = "Incident".',shortage:'Модуль підсумовує значення колонки K (Diff Qty) для Incident = "Shortage" та бере модуль загальної суми.',surplus:'Сума колонки K (Diff Qty) для Incident = "Surplus" без модуля.',checked:'Кількість рядків MP2, а не унікальних локацій.',locations:'Кількість різних непорожніх назв локацій у MP2.',errors:'Кількість рядків із Incident = "Shortage" або "Surplus", не обов’язково унікальних локацій.',locShort:'Кількість рядків із Incident = "Shortage".',locSurp:'Кількість рядків із Incident = "Surplus".',total:'Нестача (модуль суми K для Shortage) + надлишки (сума K для Surplus).',warning:'Це точні правила модуля. Кількість штук і кількість рядків — різні величини.'}
};
function intelFmtT(key){uiLanguage.value;return (INTEL_FMT_TEXT[uiLanguage.value]||INTEL_FMT_TEXT.pl)[key]||key;}
const INTEL_FMT_METRICS=[
 {key:'sumaZliczonychSztuk',label:['Suma zliczonych sztuk','Всего пересчитано штук','Total counted pieces','Усього перераховано штук'],rule:'counted',field:'countedQty',mode:'sum'},
 {key:'sztukiBezPowtorzen',label:['Unikalne sztuki','Уникальные штуки','Unique pieces','Унікальні штуки'],rule:'unique',field:'uniqueQty',mode:'sum'},
 {key:'qtyMinus',label:['Poprawne (−)','Корректные (−)','Correct (−)','Коректні (−)'],rule:'correct',field:'uniqueQty',incident:'-',mode:'sum'},
 {key:'qtyIncident',label:['Incident','Инцидент','Incident','Інцидент'],rule:'incidentQty',field:'uniqueQty',incident:'Incident',mode:'sum'},
 {key:'brak',label:['Niedobór','Недостача','Shortage','Нестача'],rule:'shortage',field:'diffQty',incident:'Shortage',mode:'absSum'},
 {key:'nadwyzka',label:['Nadwyżka','Излишки','Surplus','Надлишки'],rule:'surplus',field:'diffQty',incident:'Surplus',mode:'sum'},
 {key:'zliczoneLokalizacje',label:['Zliczone lokalizacje','Пересчитанные локации','Counted locations','Перераховані локації'],rule:'checked',mode:'count'},
 {key:'lokalizacjeUnikatowe',label:['Unikatowe lokalizacje','Уникальные локации','Unique locations','Унікальні локації'],rule:'locations',mode:'unique'},
 {key:'locShortage',label:['Lokalizacje z brakami','Локации с недостачами','Shortage locations','Локації з нестачею'],rule:'locShort',incident:'Shortage',mode:'count'},
 {key:'locSurplus',label:['Lokalizacje z nadwyżkami','Локации с излишками','Surplus locations','Локації з надлишком'],rule:'locSurp',incident:'Surplus',mode:'count'},
 {key:'niezgodnosc',label:['Niezgodności','Расхождения','Discrepancies','Розбіжності'],rule:'errors',incidents:['Shortage','Surplus'],mode:'count'},
 {key:'razem',label:['Razem','Итого','Total','Разом'],rule:'total',incidents:['Shortage','Surplus'],mode:'combined'}
];
function intelFmtLabel(x){uiLanguage.value;return x.label[({pl:0,ru:1,en:2,uk:3})[uiLanguage.value]??0];}
function intelFmtOpen(){
 if(!formatka59.result||!audyt.formatkaRows?.length)return;
 const rows=audyt.formatkaRows.filter(r=>String(r.location||'').trim().substring(0,3)==='MP2');
 // Keep a view of the actual parser records, not a second invocation of analysis.
 intelFmtMetric.value='lokalizacjeUnikatowe';
 intelPresent({type:'formatkaTrace',module:'mp',title:'FORMATKA_59',fileName:audyt.fileName,rows,expected:{...formatka59.result},value:formatka59.result.lokalizacjeUnikatowe});
}
const intelFmtDetails=computed(()=>{
 if(intelPanel.value?.type!=='formatkaTrace')return null;
 const metric=INTEL_FMT_METRICS.find(x=>x.key===intelFmtMetric.value)||INTEL_FMT_METRICS[0];
 const all=intelPanel.value.rows;
 const selected=metric.incident?all.filter(r=>String(r.incident||'').trim()===metric.incident):metric.incidents?all.filter(r=>metric.incidents.includes(String(r.incident||'').trim())):all;
 let result=0,parts=[],calculation='';
 if(metric.mode==='unique'){
  const seen=new Set();
  for(const row of selected){const loc=String(row.location||'').trim();if(!loc||seen.has(loc))continue;seen.add(loc);parts.push({row,value:1,source:loc});}
  result=seen.size;calculation=String(result);
 }else if(metric.mode==='combined'){
  let shortage=0,surplus=0;
  for(const row of selected){const inc=String(row.incident||'').trim(),v=Number(row.diffQty)||0;if(inc==='Shortage')shortage+=v;else if(inc==='Surplus')surplus+=v;parts.push({row,value:v,source:'K'});}
  result=Math.abs(shortage)+surplus;calculation='|'+shortage+'| + '+surplus+' = '+result;
 }else{
  parts=selected.map(row=>({row,value:metric.field?(Number(row[metric.field])||0):1,source:metric.field==='uniqueQty'?'I':metric.field==='countedQty'?'J':metric.field==='diffQty'?'K':'—'}));
  result=parts.reduce((total,x)=>total+x.value,0);
  if(metric.mode==='absSum'){calculation='|'+result+'| = '+Math.abs(result);result=Math.abs(result);}
 }
 const current=intelPanel.value.expected[metric.key];
 return {metric,result,current,matching:Math.abs(result-current)<0.00001,count:selected.length,calculation,parts:parts.slice(0,60)};
});


// AL_AUDYT Intelligence: trace the existing calculation without changing source or report.
// The two row populations are deliberately distinct: headline totals and the INFO table.
const intelAuditMetric=ref('totalLoc');
const intelAuditInfo=ref('');
const intelAuditView=ref('included');
const intelAuditScope=ref('main');
const INTEL_AUDIT_TEXT={
 pl:{total:'Total = poprawne + shortage + surplus. Inne wartości Incident są pomijane.',error:'Błędne = shortage + surplus; wiersze poprawne i inne statusy są pomijane.',heading:'Jak powstał wynik?',summaryTab:'Podsumowanie',infoTab:'Tabela INFO',groupHint:'Wybierz grupę INFO, aby zobaczyć jej wiersze i sposób obliczenia.',overall:'Wszystkie grupy',groupClick:'Analizuj grupę',desc:'Śledzenie zasad i wierszy źródłowych AL_AUDYT.',choose:'Wybierz wskaźnik',source:'Plik źródłowy',rule:'Zasada wyliczenia',included:'Uwzględnione',excluded:'Pominięte',all:'Wszystkie',rows:'Wiersze źródłowe',loc:'Lokalizacja',incident:'Incident',info:'INFO',reason:'Powód',result:'Obliczono',report:'W raporcie',same:'Wynik zgodny z raportem',different:'Wynik niezgodny z raportem',limit:'Lista ograniczona do 60 wierszy; suma obejmuje wszystkie.',none:'Brak wierszy w tym widoku.',noExcel:'Numery wierszy Excela nie są zachowywane przez parser; podano lokalizację.',group:'Grupa INFO',groupAll:'Wszystkie grupy',numerator:'Błędy',denominator:'Mianownik',invalid:'Status nieuwzględniony w podsumowaniu',other:'Inna kategoria',correct:'Wiersz poprawny (Incident pusty lub „-”).',short:'Wiersz zawierający „shortage”.',surp:'Wiersz zawierający „surplus” (bez shortage).',both:'Wiersz zawierający shortage; ten status ma pierwszeństwo.',notCorrect:'Status nie jest pusty ani „-”.',notShort:'Status bez „shortage”.',notSurp:'Status bez „surplus” lub ma pierwszeństwo shortage.',notTotal:'Status nie kwalifikuje się do żadnej z trzech kategorii.',notErr:'Wiersz poprawny albo pomijany.',infoInclude:'Niepuste INFO inne niż dokładnie „INFO”.',infoExclude:'INFO puste lub dokładnie „INFO”.',groupExclude:'Inna grupa INFO.',infoShort:'INFO wypełnione i status shortage.',infoSurp:'INFO wypełnione i status surplus (bez shortage).',infoTotal:'Każdy wiersz z kwalifikującym się INFO, niezależnie od Incident.',pct:'Odsetek = (Shortage + Surplus) / Total; Total nie obejmuje pozostałych statusów.',infoPct:'Odsetek INFO = (Shortage + Surplus) / wiersze w danej grupie INFO.',warning:'Wskaźniki główne i tabela INFO mają różne zasady kwalifikacji. Wiersz pominięty w Total może wystąpić w INFO.',filter:'Aktualny filtr lokalizacji / marki jest używany bez zmian.'},
 ru:{total:'Total = корректные + shortage + surplus. Другие значения Incident не учитываются.',error:'Ошибки = shortage + surplus. Корректные и прочие статусы исключаются.',heading:'Откуда взялся результат?',summaryTab:'Общая сводка',infoTab:'Таблица INFO',groupHint:'Выбери группу INFO, чтобы увидеть её исходные строки и расчёт.',overall:'Все группы',groupClick:'Разобрать группу',desc:'Подробный разбор расчётов и исходных строк AL_AUDYT.',choose:'Выбери показатель',source:'Исходный файл',rule:'Правило расчёта',included:'Учтены',excluded:'Исключены',all:'Все',rows:'Исходные строки',loc:'Локация',incident:'Incident',info:'INFO',reason:'Причина',result:'Пересчитано',report:'В отчёте',same:'Совпадает с отчётом',different:'Расхождение с отчётом',limit:'Показаны первые 60 строк; итог учитывает все.',none:'Нет строк в этой категории.',noExcel:'Парсер не сохраняет номера строк Excel; для ориентира указана локация.',group:'Группа INFO',groupAll:'Все группы',numerator:'Ошибки',denominator:'Знаменатель',invalid:'Статус не входит в итог',other:'Другая категория',correct:'Строка корректна: Incident пустой или «-».',short:'Статус содержит shortage.',surp:'Статус содержит surplus и не содержит shortage.',both:'Статус содержит shortage: у него приоритет.',notCorrect:'Incident не пустой и не «-».',notShort:'В статусе нет shortage.',notSurp:'В статусе нет surplus либо сработал shortage.',notTotal:'Incident не подходит ни под один из трёх статусов.',notErr:'Корректная или исключённая строка.',infoInclude:'Непустой INFO, который не равен точно «INFO».',infoExclude:'INFO пустой или точно «INFO».',groupExclude:'Другая группа INFO.',infoShort:'INFO заполнен, статус shortage.',infoSurp:'INFO заполнен, статус surplus (без shortage).',infoTotal:'Любая строка с подходящим INFO, независимо от Incident.',pct:'Процент ошибок = (Shortage + Surplus) / Total; другие статусы не входят в Total.',infoPct:'Процент в INFO = (Shortage + Surplus) / количество строк данной группы INFO.',warning:'Общие итоги и таблица INFO учитывают строки по разным правилам. Исключённая из Total строка может попасть в INFO.',filter:'Существующий фильтр локаций и бренда применяется без изменений.'},
 en:{total:'Total = correct + shortage + surplus; other Incident statuses are excluded.',error:'Errors = shortage + surplus; correct and other statuses are excluded.',heading:'How was this calculated?',summaryTab:'Summary',infoTab:'INFO table',groupHint:'Select an INFO group to trace its source rows and calculation.',overall:'All groups',groupClick:'Inspect group',desc:'Trace AL_AUDYT metrics back to their source rows and rules.',choose:'Choose a metric',source:'Source workbook',rule:'Calculation rule',included:'Included',excluded:'Excluded',all:'All',rows:'Source rows',loc:'Location',incident:'Incident',info:'INFO',reason:'Reason',result:'Recalculated',report:'In report',same:'Matches current report',different:'Does not match report',limit:'First 60 records shown; totals include all rows.',none:'No records in this view.',noExcel:'Excel row numbers are not retained by the parser; locations identify entries.',group:'INFO group',groupAll:'All groups',numerator:'Errors',denominator:'Denominator',invalid:'Unrecognized status excluded from totals',other:'Other category',correct:'Correct: Incident is blank or a dash.',short:'Incident contains shortage.',surp:'Incident contains surplus, without shortage.',both:'Shortage takes precedence in status classification.',notCorrect:'Incident is neither blank nor a dash.',notShort:'Incident does not contain shortage.',notSurp:'Incident has no surplus, or shortage took precedence.',notTotal:'Incident does not match any of the three counted categories.',notErr:'Correct or excluded record.',infoInclude:'Nonblank INFO other than the literal INFO.',infoExclude:'INFO is blank or exactly INFO.',groupExclude:'Another INFO group.',infoShort:'Eligible INFO with shortage status.',infoSurp:'Eligible INFO with surplus status (without shortage).',infoTotal:'Every row with eligible INFO, regardless of incident.',pct:'Error rate = (Shortage + Surplus) / Total; other statuses are excluded from Total.',infoPct:'INFO error rate = (Shortage + Surplus) / source rows for this INFO group.',warning:'Headline totals and the INFO table use different inclusion rules. A row excluded from Total may still appear under INFO.',filter:'The existing location and brand filter is applied unchanged.'},
 uk:{total:'Total = правильні + shortage + surplus; інші статуси Incident не враховуються.',error:'Помилки = shortage + surplus; правильні та інші статуси виключаються.',heading:'Звідки взявся результат?',summaryTab:'Загальний підсумок',infoTab:'Таблиця INFO',groupHint:'Оберіть групу INFO, щоб переглянути вихідні рядки та розрахунок.',overall:'Усі групи',groupClick:'Розібрати групу',desc:'Пояснення показників AL_AUDYT за вихідними рядками та правилами.',choose:'Оберіть показник',source:'Вихідний файл',rule:'Правило розрахунку',included:'Враховано',excluded:'Виключено',all:'Усі',rows:'Вихідні рядки',loc:'Локація',incident:'Incident',info:'INFO',reason:'Причина',result:'Перераховано',report:'У звіті',same:'Збігається зі звітом',different:'Не збігається зі звітом',limit:'Перші 60 рядків; сума враховує всі.',none:'Немає рядків у цій категорії.',noExcel:'Парсер не зберігає номери рядків Excel; записи визначаються локаціями.',group:'Група INFO',groupAll:'Усі групи',numerator:'Помилки',denominator:'Знаменник',invalid:'Статус не враховано в підсумку',other:'Інша категорія',correct:'Правильно: Incident порожній або «-».',short:'Incident містить shortage.',surp:'Incident містить surplus без shortage.',both:'Shortage має пріоритет у класифікації.',notCorrect:'Incident не порожній та не «-».',notShort:'Incident не містить shortage.',notSurp:'Incident без surplus або спрацював shortage.',notTotal:'Incident не належить до трьох категорій.',notErr:'Правильний або виключений рядок.',infoInclude:'Непорожнє INFO, не рівне точно «INFO».',infoExclude:'INFO порожнє або точно «INFO».',groupExclude:'Інша група INFO.',infoShort:'INFO заповнене та статус shortage.',infoSurp:'INFO заповнене та статус surplus без shortage.',infoTotal:'Кожний рядок з відповідним INFO незалежно від Incident.',pct:'Частка помилок = (Shortage + Surplus) / Total; інші статуси виключені.',infoPct:'Частка INFO = (Shortage + Surplus) / кількість рядків відповідної групи.',warning:'Загальні результати та INFO мають різні правила включення. Виключений з Total рядок може бути в INFO.',filter:'Фільтр локацій та бренду залишається без змін.'}
};
function intelAuditT(key){uiLanguage.value;return (INTEL_AUDIT_TEXT[uiLanguage.value]||INTEL_AUDIT_TEXT.pl)[key]||key;}
const INTEL_AUDIT_METRICS=[
 {key:'totalLoc',label:['Total lokacje','Всего локаций','Total locations','Усього локацій'],rule:'total'},
 {key:'correctLoc',label:['Poprawne','Корректные','Correct','Коректні'],rule:'correct'},
 {key:'shortage',label:['Braki','Недостачи','Shortage','Нестачі'],rule:'short'},
 {key:'surplus',label:['Nadwyżki','Излишки','Surplus','Надлишки'],rule:'surp'},
 {key:'errorLoc',label:['Błędne','Ошибки','Errors','Помилки'],rule:'error'},
 {key:'odsetek',label:['Odsetek błędnych','Процент ошибок','Error rate','Частка помилок'],rule:'pct'},
 {key:'infoTotal',label:['INFO · Total','INFO · Всего','INFO · Total','INFO · Усього'],rule:'infoTotal'},
 {key:'infoShortage',label:['INFO · Shortage','INFO · Недостача','INFO · Shortage','INFO · Нестача'],rule:'infoShort'},
 {key:'infoSurplus',label:['INFO · Surplus','INFO · Излишки','INFO · Surplus','INFO · Надлишки'],rule:'infoSurp'},
 {key:'infoPercent',label:['INFO · Odsetek','INFO · Процент','INFO · Percentage','INFO · Частка'],rule:'infoPct'}
];
function intelAuditLabel(item){uiLanguage.value;return item.label[({pl:0,ru:1,en:2,uk:3})[uiLanguage.value]??0];}
const intelAuditVisibleMetrics=computed(()=>INTEL_AUDIT_METRICS.filter(m=>intelAuditScope.value==='info'?m.key.startsWith('info'):!m.key.startsWith('info')));
function intelAuditSetScope(scope){
 intelAuditScope.value=scope;
 intelAuditMetric.value=scope==='info'?'infoPercent':'totalLoc';
 intelAuditInfo.value='';intelAuditView.value='included';
}
function intelAuditChooseGroup(name){
 intelAuditScope.value='info';intelAuditInfo.value=name;intelAuditMetric.value='infoPercent';intelAuditView.value='included';
}
function intelAuditMetricValue(metric){
 const result=intelPanel.value?.type==='auditTrace'?intelPanel.value.expected:null;
 if(!result)return '—';
 const group=intelAuditInfo.value?(result.infoRows||[]).find(x=>x.name===intelAuditInfo.value):null;
 const values={totalLoc:result.totalLoc,correctLoc:result.correctLoc,shortage:result.shortage,surplus:result.surplus,errorLoc:result.errorLoc,odsetek:result.odsetek,
 infoTotal:group?.total??result.totalAll,infoShortage:group?.shortage??result.totalShort,infoSurplus:group?.surplus??result.totalSurp,
 infoPercent:group?.odsetek??(result.totalAll?(result.totalShort+result.totalSurp)/result.totalAll:0)};
 const n=Number(values[metric.key]??0);
 return (metric.key==='odsetek'||metric.key==='infoPercent')?(n*100).toFixed(1)+'%':n.toLocaleString('pl-PL');
}

function intelAuditOpen(){
 if(!audyt.result||!audyt.rows.length)return;
 const rows=audyt.rows.filter(r=>mpAuditLocationAllowed(r.location));
 intelAuditMetric.value='totalLoc';intelAuditView.value='included';intelAuditInfo.value='';intelAuditScope.value='main';
 intelAuditSetTab('calculations');
 intelPresent({type:'auditTrace',module:'mp',title:'AL_AUDYT',fileName:audyt.fileName,rows,expected:{...audyt.result},value:audyt.result.totalLoc});
}
// AL_AUDYT Intelligence extensions are read-only. They never modify audyt.rows/result.
const intelAuditTab=ref('calculations');
const intelAuditAnalysisMode=ref('class');
const intelAuditGroup=ref('');
const intelAuditSearch=ref('');
const intelAuditRecountMode=ref('all');
const intelAuditProduct=ref(null);
const intelAuditPage=ref(0);
const intelAuditT2Data={
 tabCalc:['Obliczenia','Расчёты','Calculations','Розрахунки'],tabAnal:['Analityka','Аналитика','Analytics','Аналітика'],tabRecount:['Przeliczenia','Пересчёты','Recounts','Перерахунки'],
 analDesc:['Znajdź kategorie, strefy i konta z odchyleniami.','Ищи закономерности по категориям, зонам и User ID.','Explore patterns across categories, zones and user IDs.','Шукай закономірності за категоріями, зонами та User ID.'],
 modeClass:['Kategorie','Категории','Categories','Категорії'],modeZone:['Strefy','Зоны','Zones','Зони'],modeUser:['User ID','User ID','User ID','User ID'],
 tested:['Wiersze','Строки','Rows','Рядки'],errors:['Odchylenia','Расхождения','Discrepancies','Розбіжності'],rate:['Odsetek','Доля','Rate','Частка'],
 things:['Towary z odchyleniami','Товары с расхождениями','Items with discrepancies','Товари з розбіжностями'],
 search:['Szukaj EAN, nazwy lub lokalizacji','Поиск EAN, названия или локации','Search EAN, product or location','Пошук EAN, назви чи локації'],
 noRecords:['Brak pozycji dla bieżącego wyboru.','Нет товаров по выбранным условиям.','No items for this selection.','Немає товарів за вибраними умовами.'],
 noColumns:['Brak dodatkowych kolumn w zapisanych danych. Wczytaj ponownie aktualny plik Excel.','В сохранённых данных нет дополнительных колонок. Загрузи Excel заново.','Saved records lack extra columns. Reload the Excel workbook.','У збережених даних немає додаткових колонок. Завантаж Excel повторно.'],
 unknown:['Brak danych','Нет данных','Not available','Немає даних'],
 detail:['Karta towaru','Карточка товара','Item details','Картка товару'],back:['Wróć','Назад','Back','Назад'],
 history:['Historia przeliczeń','История пересчётов','Count history','Історія перерахунків'],
 stock:['Stan magazynowy','Складской остаток','Stock quantity','Складський залишок'],counted:['Ilość policzona','Учтённое количество','Counted quantity','Порахована кількість'],
 discrep:['Różnica','Расхождение','Discrepancy','Розбіжність'],
 changed:['Zmienne wyniki','Результат менялся','Count values changed','Значення змінювалися'],
 stable:['Wyniki zgodne','Пересчёты совпали','Counts consistent','Результати збігаються'],
 noRepeat:['Brak powtórnego liczenia','Повторного пересчёта нет','No repeat count','Немає повторного перерахунку'],
 missing:['Nie podano','Не указано','Missing','Не вказано'],
 confirmed:['Powtórnie potwierdzone odchylenie','Повторно подтверждённое расхождение','Repeated discrepancy confirmed','Повторно підтверджена розбіжність'],
 settled:['Wynik wrócił do stanu','Последний подсчёт совпал с остатком','Final count matches stock','Останній підрахунок збігається із залишком'],
 divergent:['Kolejne wyniki się różnią; sprawdź przyczynę.','Значения пересчётов отличаются. Проверь причину.','Counts differ; investigate the cause.','Перерахунки різняться; перевір причину.'],
 repeatSame:['Powtórne liczenia są takie same.','Повторные подсчёты совпадают.','Repeated counts agree.','Повторні підрахунки збігаються.'],
 unavailable:['Brak historii przeliczeń dla tej pozycji.','История пересчётов отсутствует.','No count history is available.','Історія перерахунків відсутня.'],
 all:['Wszystkie','Все','All','Усі'],changedOnly:['Zmienne','Менялись','Changed','Змінювалися'],confirmOnly:['Potwierdzone','Подтверждены','Confirmed','Підтверджені'],
 row:['Wiersz Excel','Строка Excel','Excel row','Рядок Excel'],location:['Lokalizacja','Локация','Location','Локація'],
 info:['Grupa INFO','Группа INFO','INFO group','Група INFO'],date:['Data inwentaryzacji','Дата инвентаризации','Inventory date','Дата інвентаризації'],
 dept:['Dział','Отдел','Department','Відділ'],klass:['Klasa','Класс','Class','Клас'],brand:['Marka','Бренд','Brand','Бренд'],
 selected:['Wybierz grupę, aby zobaczyć tylko wpisy z odchyleniami; wszyscy audytorzy pozostają widoczni.','Выбери группу, чтобы увидеть только расхождения; все аудиторы остаются в таблице.','Select a group to inspect discrepancy records; every auditor stays visible.','Обери групу, щоб переглянути лише розбіжності; усі аудитори залишаються у таблиці.'],
 rowCount:['Liczba wpisów','Количество записей','Record count','Кількість записів'],
 caution:['To obserwacje statystyczne, nie ocena pracownika ani potwierdzenie przyczyny błędu.','Это статистические наблюдения, а не оценка сотрудника или доказательство причины ошибки.','These are statistical patterns, not staff performance judgments or proof of cause.','Це статистичні закономірності, а не оцінка працівника чи доказ причини помилки.'],
 kept:['Algorytm AL_AUDYT i eksport pozostają bez zmian.','Алгоритм AL_AUDYT и экспорт не изменены.','AL_AUDYT calculations and export are unchanged.','Розрахунки AL_AUDYT та експорт не змінено.'],
 showing:['Pokazano do 50 pozycji na stronę','До 50 записей на страницу','Up to 50 items per page','До 50 записів на сторінку'],
 noRisk:['Nie można ustalić fizycznej przyczyny odchylenia na podstawie samego raportu.','Физическую причину расхождения по одному отчёту установить нельзя.','This report alone cannot establish the physical cause of a discrepancy.','Фізичну причину розбіжності за одним звітом визначити неможливо.'],
 noComparison:['Bez odpowiednich danych brak podstaw do porównania.','Недостаточно данных для сравнения.','Insufficient data for comparison.','Недостатньо даних для порівняння.'],
 prev:['Poprzednia','Назад','Previous','Назад'],next:['Następna','Далее','Next','Далі'],
};
function intelAuditT2(key){uiLanguage.value;return (intelAuditT2Data[key]||[key,key,key,key])[({pl:0,ru:1,en:2,uk:3})[uiLanguage.value]??0];}
const intelAuditRichRows=computed(()=>intelPanel.value?.type==='auditTrace'?intelPanel.value.rows:[]);
const intelAuditHasRich=computed(()=>intelAuditRichRows.value.some(r=>r.ean||r.description||r.counts?.some(x=>x!==null)));
function intelAuditIncidentKind(row){const i=String(row.incident||'').toLowerCase().trim();return i==='-'||i===''?'correct':i.includes('shortage')?'shortage':i.includes('surplus')?'surplus':'other';}
function intelAuditCountArray(row){return Array.isArray(row.counts)?row.counts.filter(x=>x!==null&&Number.isFinite(x)):[];}
const intelAuditGroupStats=computed(()=>{
 const groups=new Map(), mode=intelAuditAnalysisMode.value;
 for(const r of intelAuditRichRows.value){
  const key=String(mode==='class'?(r.klass||r.dept):mode==='zone'?String(r.location||'').trim().slice(0,3):r.user||'').trim()||intelAuditT2('unknown');
  let d=groups.get(key);if(!d){d={name:key,total:0,errors:0};groups.set(key,d);}
  d.total++;if(['shortage','surplus'].includes(intelAuditIncidentKind(r)))d.errors++;
 }
 return Array.from(groups.values()).filter(d=>mode==='user'||d.errors>0).map(d=>({...d,rate:d.total?d.errors/d.total:0})).sort((a,b)=>mode==='user'?(b.total-a.total||b.errors-a.errors||a.name.localeCompare(b.name)):(b.errors-a.errors||b.rate-a.rate||a.name.localeCompare(b.name)));
});
const intelAuditRecountRows=computed(()=>{
 return intelAuditRichRows.value.filter(r=>{
  const c=intelAuditCountArray(r);if(c.length<2)return false;
  const changed=new Set(c).size>1;
  if(intelAuditRecountMode.value==='changed')return changed;
  if(intelAuditRecountMode.value==='confirmed')return !changed && r.stock!==null && c[0]!==r.stock;
  return true;
 });
});
const intelAuditSelectedRows=computed(()=>{
 if(intelAuditTab.value==='recounts')return intelAuditRecountRows.value;
 const key=intelAuditGroup.value;
 return intelAuditRichRows.value.filter(r=>{
  if(!['shortage','surplus'].includes(intelAuditIncidentKind(r)))return false;
  if(!key)return true;
  const value=intelAuditAnalysisMode.value==='class'?(r.klass||r.dept):intelAuditAnalysisMode.value==='zone'?String(r.location||'').trim().slice(0,3):r.user;
  return (String(value||'').trim()||intelAuditT2('unknown'))===key;
 });
});
const intelAuditFilteredProducts=computed(()=>{
 const q=intelAuditSearch.value.toLocaleLowerCase().trim();
 return intelAuditSelectedRows.value.filter(r=>!q||[r.ean,r.description,r.location,r.itemCode].some(v=>String(v||'').toLocaleLowerCase().includes(q)));
});
const intelAuditTotalPages=computed(()=>Math.max(1,Math.ceil(intelAuditFilteredProducts.value.length/50)));
const intelAuditVisibleProducts=computed(()=>intelAuditFilteredProducts.value.slice(intelAuditPage.value*50,(intelAuditPage.value+1)*50));
const intelAuditChosenProduct=computed(()=>intelAuditProduct.value);
const intelAuditProductRelated=computed(()=>intelAuditProduct.value?.ean?intelAuditRichRows.value.filter(r=>r.ean===intelAuditProduct.value.ean):[]);
function intelAuditSetTab(tab){intelAuditTab.value=tab;intelAuditProduct.value=null;intelAuditGroup.value='';intelAuditSearch.value='';intelAuditPage.value=0;}
function intelAuditSetAnalysis(mode){intelAuditAnalysisMode.value=mode;intelAuditGroup.value='';intelAuditPage.value=0;}
function intelAuditChooseAnalysisGroup(name){intelAuditGroup.value=name;intelAuditPage.value=0;intelAuditSearch.value='';}
function intelAuditSelectProduct(row){intelAuditProduct.value=row;}
function intelAuditProductNarrative(row){
 const counts=intelAuditCountArray(row);if(!counts.length)return intelAuditT2('unavailable');
 if(counts.length===1)return intelAuditT2('noRepeat');
 if(new Set(counts).size>1){if(row.stock!==null&&counts[counts.length-1]===row.stock)return intelAuditT2('settled');return intelAuditT2('divergent');}
 if(row.stock!==null&&counts[0]!==row.stock)return intelAuditT2('confirmed');
 return intelAuditT2('repeatSame');
}
const intelAuditGroups=computed(()=>intelPanel.value?.type==='auditTrace'?(intelPanel.value.expected.infoRows||[]):[]);
const intelAuditDetail=computed(()=>{
 if(intelPanel.value?.type!=='auditTrace')return null;
 const metric=intelAuditMetric.value;
 const infoMode=metric.startsWith('info');
 const group=intelAuditInfo.value;
 const rows=intelPanel.value.rows;
 let included=0,excluded=0, numerator=0,denominator=0,selectedCount=0;
 const preview=[];let shownIn=0,shownOut=0;
 // Preserve AL_AUDYT status order exactly: correct, shortage, surplus, then unrecognized.
 for(const row of rows){
  const inc=String(row.incident||'').toLowerCase().trim();
  const info=String(row.info||'').trim();
  const category=(inc==='-'||inc==='')?'correct':inc.includes('shortage')?'shortage':inc.includes('surplus')?'surplus':'other';
  const infoEligible=info!==''&&info!=='INFO';
  const inGroup=infoEligible&&(!group||info===group);
  let ok=false,reason='notTotal';
  if(infoMode){
   const categoryOK=metric==='infoTotal'||metric==='infoPercent'||(metric==='infoShortage'&&category==='shortage')||(metric==='infoSurplus'&&category==='surplus');
   ok=inGroup&&categoryOK;
   reason=!infoEligible?'infoExclude':!inGroup?'groupExclude':ok?(metric==='infoTotal'||metric==='infoPercent'?'infoTotal':category==='shortage'?'infoShort':'infoSurp'):'other';
   // The denominator includes every eligible row from the chosen INFO scope.
   if(inGroup){denominator++;if(category==='shortage'||category==='surplus')numerator++;}
  }else{
   ok=metric==='totalLoc'?category!=='other':metric==='correctLoc'?category==='correct':metric==='shortage'?category==='shortage':metric==='surplus'?category==='surplus':metric==='errorLoc'||metric==='odsetek'?(category==='shortage'||category==='surplus'):false;
   reason=ok?category==='correct'?'correct':category==='shortage'?'short':'surp':category==='other'?'notTotal':metric==='correctLoc'?'notCorrect':metric==='shortage'?'notShort':metric==='surplus'?'notSurp':'notErr';
   if(category!=='other')denominator++;
   if(category==='shortage'||category==='surplus')numerator++;
  }
  if(ok)included++;else excluded++;
  if(ok?shownIn<60:shownOut<60){preview.push({loc:row.location||'—',incident:row.incident||'—',info:row.info||'—',ok,reason});if(ok)shownIn++;else shownOut++;}
 }
 const e=intelPanel.value.expected;
 const infoRow=group?(e.infoRows||[]).find(x=>x.name===group):null;
 let computed=included,expected=0;
 if(metric==='odsetek'){computed=denominator?numerator/denominator:0;expected=e.odsetek;}
 else if(metric==='infoPercent'){computed=denominator?numerator/denominator:0;expected=infoRow?.odsetek??(e.totalAll?(e.totalShort+e.totalSurp)/e.totalAll:0);}
 else if(metric==='infoTotal')expected=infoRow?.total??e.totalAll;
 else if(metric==='infoShortage')expected=infoRow?.shortage??e.totalShort;
 else if(metric==='infoSurplus')expected=infoRow?.surplus??e.totalSurp;
 else expected=e[metric]??0;
 return {computed,expected,matched:Math.abs(computed-expected)<1e-9,included,excluded,numerator,denominator,preview,percent:metric==='odsetek'||metric==='infoPercent',infoMode,rule:INTEL_AUDIT_METRICS.find(x=>x.key===metric)?.rule||'total'};
});
const intelAuditRows=computed(()=>{
 const d=intelAuditDetail.value;if(!d)return [];
 const mode=intelAuditView.value;
 return d.preview.filter(x=>mode==='all'||x.ok===(mode==='included')).slice(0,60);
});

// GODZINY MDT Intelligence: read-only interpretation of source placements.
// The existing GODZINY MDT calculation, filtering, ordering and CSV remain untouched.
const INTEL_MDT_TEXT={
 pl:{operators:'Operatorzy',locations:'Lokalizacje',plan:'Plan kontroli',overview:'Przegląd',placements:'Rozłożenia',insights:'Obserwacje',operator:'Operator',operatorList:'Operatorzy w raporcie',details:'Profil rozłożeń',employee:'Karta pracownika KPI',noEmployee:'Wczytaj grafik pracowników KPI, aby zobaczyć kartę osoby.',records:'Wpisy rozłożenia',unique:'Różne lokalizacje',pieces:'Rozłożone sztuki',candidates:'Kandydaci 1/1',qualified:'Zgodne z algorytmem 1/1',available:'Dostępne po etapie 2',all:'Wszystkie',one:'1/1',other:'Pozostałe',ambiguous:'Więcej operatorów',stock:'Aktualny STOCK',placed:'Rozłożone',source:'Wiersze Excela',product:'Towar',reason:'Wyjaśnienie',return:'Wróć do operatorów',search:'Szukaj operatora / lokalizacji / towaru',sort:'Sortuj',qtySort:'Według liczby sztuk',locSort:'Według lokalizacji',countSort:'Według liczby lokalizacji 1/1',allRows:'Wszystkie wpisy operatora',onlyOne:'Jeden operator w raporcie',multi:'Różni operatorzy',matched:'Ilości pierwszego zachowanego wpisu są równe (E = K).',notMatched:'Ilości pierwszego zachowanego wpisu różnią się (E ≠ K).',multiple:'W lokalizacji występują wpisy różnych operatorów. Wynik algorytmu 1/1 nie potwierdza sam w sobie jednego operatora.',single:'W dostępnych wpisach lokalizacji występuje jeden operator.',excluded:'Lokalizacja spełnia E = K, ale nie przeszła drugiego etapu (SPD / PKecom).',repeats:'Powtórzone wpisy tej lokalizacji',first:'Pierwszy zachowany wpis',filtered:'Nie wszystkie wpisy przechodzą filtr TSU / lokalizacji.',noLocations:'Brak pasujących lokalizacji.',noOperators:'Nie znaleziono operatorów.',select:'Wybierz operatora, aby zobaczyć profil.',proposal:'Proponowana lista do kontroli',balanced:'Różni operatorzy',largest:'Największe ilości',ambiguousPlan:'Wiele wpisów',sample:'Liczba lokalizacji',preview:'To propozycja do analizy. Nie zmienia wybranych lokalizacji ani eksportu CSV.',planHint:'Wyłącznie lokalizacje dostępne w etapie 2; przydział do operatora nie dowodzi, że nikt inny nie dotykał towaru.',allCand:'Kandydaci algorytmu',confirmed:'Z jednym operatorem',caution:'Wnioski dotyczą wyłącznie wpisów w załadowanym raporcie, nie oceny jakości pracy osoby.',sumNote:'Suma MDT liczona jest przed usuwaniem powtórzeń; STOCK po ich usunięciu.',total:'Lokalizacje',close:'Zamknij profil',open:'Zobacz profil rozłożeń',noKpi:'Brak karty w załadowanej bazie pracowników.'},
 ru:{operators:'Операторы',locations:'Локации',plan:'План проверки',overview:'Обзор',placements:'Размещения',insights:'Наблюдения',operator:'Оператор',operatorList:'Операторы в отчёте',details:'Профиль размещений',employee:'Карточка сотрудника KPI',noEmployee:'Загрузи график сотрудников KPI, чтобы открыть карточку человека.',records:'Записей размещения',unique:'Уникальных локаций',pieces:'Размещено штук',candidates:'Кандидатов 1/1',qualified:'По алгоритму 1/1',available:'Доступно после этапа 2',all:'Все',one:'1/1',other:'Остальные',ambiguous:'Несколько операторов',stock:'Актуальный STOCK',placed:'Размещено',source:'Строки Excel',product:'Товар',reason:'Объяснение',return:'К операторам',search:'Поиск оператора / локации / товара',sort:'Сортировка',qtySort:'По количеству штук',locSort:'По локации',countSort:'По числу локаций 1/1',allRows:'Все записи оператора',onlyOne:'Один оператор в отчёте',multi:'Разные операторы',matched:'У первой сохранённой записи количества совпадают (E = K).',notMatched:'У первой сохранённой записи количества различаются (E ≠ K).',multiple:'В этой локации есть записи разных операторов. Сам по себе результат алгоритма 1/1 не подтверждает единственного оператора.',single:'В доступных записях этой локации фигурирует один оператор.',excluded:'Условие E = K выполнено, но второй этап исключил локацию (SPD / PKecom).',repeats:'Повторные записи локации',first:'Первая сохранённая запись',filtered:'Не все записи прошли фильтр TSU / локации.',noLocations:'Нет подходящих локаций.',noOperators:'Операторы не найдены.',select:'Нажми на оператора, чтобы открыть его профиль.',proposal:'Предложение для физической проверки',balanced:'Разные операторы',largest:'Больше товара',ambiguousPlan:'Повторные записи',sample:'Число локаций',preview:'Это аналитическое предложение. Оно не меняет выбор локаций и экспорт CSV.',planHint:'Только локации второго этапа. Оператор по отчёту не означает, что никто другой никогда не работал с локацией.',allCand:'Кандидаты алгоритма',confirmed:'С одним оператором',caution:'Выводы ограничены данными загруженного отчёта и не являются оценкой качества работы сотрудника.',sumNote:'Сумма MDT считается до удаления повторов, а STOCK после него.',total:'Локаций',close:'Закрыть профиль',open:'Открыть профиль размещений',noKpi:'Карточка не найдена в загруженной базе KPI.'},
 en:{operators:'Operators',locations:'Locations',plan:'Check plan',overview:'Overview',placements:'Placements',insights:'Insights',operator:'Operator',operatorList:'Operators in report',details:'Placement profile',employee:'KPI employee card',noEmployee:'Load the KPI employee roster to open a person’s card.',records:'Placement records',unique:'Distinct locations',pieces:'Pieces placed',candidates:'1/1 candidates',qualified:'Algorithm 1/1',available:'Available after stage 2',all:'All',one:'1/1',other:'Other',ambiguous:'Multiple operators',stock:'Current STOCK',placed:'Placed',source:'Excel rows',product:'Product',reason:'Explanation',return:'Back to operators',search:'Search operator / location / item',sort:'Sort',qtySort:'By pieces',locSort:'By location',countSort:'By 1/1 locations',allRows:'All operator records',onlyOne:'One operator in report',multi:'Different operators',matched:'The first retained record has equal quantities (E = K).',notMatched:'The first retained record has different quantities (E ≠ K).',multiple:'Multiple operators have entries for this location. Algorithmic 1/1 alone does not prove one operator.',single:'Only one operator appears in the available location entries.',excluded:'E = K matches but stage 2 excluded the location (SPD / PKecom).',repeats:'Repeated location entries',first:'First retained entry',filtered:'Some entries did not pass the TSU / location filter.',noLocations:'No matching locations.',noOperators:'No operators found.',select:'Select an operator to open their profile.',proposal:'Suggested physical check list',balanced:'Different operators',largest:'More pieces',ambiguousPlan:'Repeated entries',sample:'Number of locations',preview:'Analytical suggestion only. It does not change selection or CSV export.',planHint:'Only locations available after stage 2. An operator in this report does not mean nobody else has ever handled the location.',allCand:'Algorithm candidates',confirmed:'With one operator',caution:'Findings reflect only the uploaded report; they are not a staff performance score.',sumNote:'MDT total is calculated before deduplication; STOCK after.',total:'Locations',close:'Close profile',open:'Open placement profile',noKpi:'No employee card in the loaded KPI roster.'},
 uk:{operators:'Оператори',locations:'Локації',plan:'План перевірки',overview:'Огляд',placements:'Розміщення',insights:'Спостереження',operator:'Оператор',operatorList:'Оператори у звіті',details:'Профіль розміщень',employee:'Картка працівника KPI',noEmployee:'Завантаж графік працівників KPI для відкриття картки.',records:'Записів розміщення',unique:'Унікальних локацій',pieces:'Розміщено штук',candidates:'Кандидатів 1/1',qualified:'За алгоритмом 1/1',available:'Доступно після етапу 2',all:'Усі',one:'1/1',other:'Інші',ambiguous:'Кілька операторів',stock:'Актуальний STOCK',placed:'Розміщено',source:'Рядки Excel',product:'Товар',reason:'Пояснення',return:'До операторів',search:'Пошук оператора / локації / товару',sort:'Сортування',qtySort:'За кількістю штук',locSort:'За локацією',countSort:'За кількістю локацій 1/1',allRows:'Усі записи оператора',onlyOne:'Один оператор у звіті',multi:'Різні оператори',matched:'У першому збереженому записі кількості збігаються (E = K).',notMatched:'У першому збереженому записі кількості різні (E ≠ K).',multiple:'Для цієї локації є записи різних операторів. Сам алгоритм 1/1 не підтверджує одного оператора.',single:'У доступних записах локації є лише один оператор.',excluded:'E = K, але другий етап виключив локацію (SPD / PKecom).',repeats:'Повторні записи локації',first:'Перший збережений запис',filtered:'Не всі записи пройшли фільтр TSU / локації.',noLocations:'Немає відповідних локацій.',noOperators:'Операторів не знайдено.',select:'Натисни на оператора, щоб переглянути профіль.',proposal:'Пропозиція для фізичної перевірки',balanced:'Різні оператори',largest:'Більше товару',ambiguousPlan:'Повторні записи',sample:'Кількість локацій',preview:'Лише аналітична пропозиція. Не змінює вибір і експорт CSV.',planHint:'Лише локації другого етапу. Оператор у звіті не означає, що ніхто інший ніколи не працював із локацією.',allCand:'Кандидати алгоритму',confirmed:'З одним оператором',caution:'Висновки стосуються лише завантаженого звіту і не є оцінкою якості роботи.',sumNote:'MDT підсумовується до видалення повторів, STOCK після.',total:'Локації',close:'Закрити профіль',open:'Відкрити профіль розміщень',noKpi:'Картку не знайдено в завантаженій базі KPI.'}
};
function intelMdtT(key){uiLanguage.value;return (INTEL_MDT_TEXT[uiLanguage.value]||INTEL_MDT_TEXT.pl)[key]||key;}
const intelMdtTab=ref('operators'),intelMdtProfileTab=ref('overview'),intelMdtOperator=ref(''),intelMdtLocation=ref(''),intelMdtFilter=ref('all'),intelMdtQuery=ref(''),intelMdtSort=ref('loc');
const intelMdtData=ref(null);
function intelMdtBuild(){
 const grouped=new Map();let ignored=0,kept=0;
 for(let i=2;i<mdt.rows.length;i++){
  const r=mdt.rows[i];if(!r||r.every(c=>c===''||c===null||c===undefined))continue;
  const loc=String(r[1]||'').trim(),tsu=String(r[3]||'').trim();
  if(!mpAuditLocationAllowed(loc)||tsu.startsWith('1')){ignored++;continue;}
  kept++;
  if(!grouped.has(loc))grouped.set(loc,{id:loc,entries:[]});
  grouped.get(loc).entries.push({login:String(r[0]||'').trim(),qty:mdtNum(r[4]),stock:mdtNum(r[10]),ean:String(r[5]||'').trim(),description:String(r[7]||'').trim(),tsu,excelRow:i+1});
 }
 const allowed=new Set((mdt.etap2?.rows||[]).map(r=>String(r[1]||'').trim()));
 const all=[],ops=new Map();
 for(const entry of grouped.values()){
  const first=entry.entries[0],operators=[...new Set(entry.entries.map(r=>r.login).filter(Boolean))];
  entry.first=first;entry.operators=operators;entry.one=first.qty===first.stock;
  entry.available=entry.one&&allowed.has(entry.id);entry.single=operators.length===1;
  entry.totalQty=entry.entries.reduce((sum,r)=>sum+r.qty,0);
  entry.hasMixedQuantities=entry.entries.some(r=>r.qty!==first.qty||r.stock!==first.stock);
  all.push(entry);
  for(const login of operators){
   if(!ops.has(login))ops.set(login,{id:login,records:0,units:0,locations:[],one:0,available:0,single:0});
   const o=ops.get(login);const own=entry.entries.filter(r=>r.login===login);
   o.records+=own.length;o.units+=own.reduce((sum,r)=>sum+r.qty,0);o.locations.push(entry);
   if(entry.one)o.one++;if(entry.available)o.available++;if(entry.one&&entry.single)o.single++;
  }
 }
 return {locations:all,operators:[...ops.values()],sourceRows:mdt.rows.length-2,kept,ignored};
}
function intelMdtOpen(){if(!mdt.result||!mdt.etap2)return;intelMdtData.value=intelMdtBuild();intelMdtTab.value='operators';intelMdtOperator.value='';intelMdtLocation.value='';intelMdtFilter.value='all';intelMdtQuery.value='';intelMdtSort.value='loc';intelPanel.value={type:'mdtExplore',module:'mp',title:'GODZINY MDT',fileName:mdt.fileName};intelPage.value=0;}
function intelMdtShowOperator(id){intelMdtOperator.value=id;intelMdtProfileTab.value='overview';intelMdtFilter.value='all';intelMdtLocation.value='';intelMdtQuery.value='';}
function intelMdtBack(){intelMdtOperator.value='';intelMdtQuery.value='';intelMdtLocation.value='';}
const intelMdtCurrentOperator=computed(()=>intelMdtData.value?.operators.find(x=>x.id===intelMdtOperator.value)||null);
const intelMdtOperators=computed(()=>{const q=intelMdtQuery.value.trim().toLowerCase();return [...(intelMdtData.value?.operators||[])].filter(x=>!q||x.id.toLowerCase().includes(q)).sort((a,b)=>b.one-a.one||b.records-a.records||a.id.localeCompare(b.id));});
const intelMdtLocations=computed(()=>{
 const data=intelMdtData.value; if(!data)return[];
 const origin=intelMdtOperator.value?(intelMdtCurrentOperator.value?.locations||[]):data.locations;
 const q=intelMdtQuery.value.trim().toLowerCase();
 return origin.filter(x=>(intelMdtFilter.value==='all'||(intelMdtFilter.value==='one'&&x.one)||(intelMdtFilter.value==='other'&&!x.one)||(intelMdtFilter.value==='ambiguous'&&!x.single))&&(!q||[x.id,...x.entries.flatMap(e=>[e.ean,e.description,e.login])].join(' ').toLowerCase().includes(q))).sort((a,b)=>intelMdtSort.value==='qty'?b.totalQty-a.totalQty:a.id.localeCompare(b.id));
});
const intelMdtSelectedLocation=computed(()=>intelMdtData.value?.locations.find(x=>x.id===intelMdtLocation.value)||null);
function intelMdtChooseLocation(loc){intelMdtLocation.value=intelMdtLocation.value===loc?'':loc;}
// Keep the MDT Intelligence panel mounted while its shared KPI employee card is open.
// Closing the card simply reveals the original panel, including its scroll and expanded location.
function intelMdtShowEmployee(id){
 const person=pracownicyKpiLookup(id);
 if(!person&&!employeeArchiveEntries(id).length&&!employeeTrainingByPd.value.has(eKey(id))){showToast(intelMdtT('noKpi'),'warning','NO_DATA');return;}
 employeeOpen(id);
}
// STOCK Intelligence v3.23: independent, read-only view of the loaded closure events.
// Only STOCK Intelligence preferences are persisted; selected hours belong to the current workbook.
const MR_STOCK_INTEL_PREFS_KEY='mr.stock.intelligence.preferences.v1';
function stockIntelStoredPreferences(){
 try{
  const raw=localStorage.getItem(MR_STOCK_INTEL_PREFS_KEY);
  const x=raw?JSON.parse(raw):null;
  if(!x||typeof x!=='object')return {};
  return {
   tab:['summary','repeats'].includes(x.tab)?x.tab:'summary',
   scope:['selected','all'].includes(x.scope)?x.scope:'selected',
   mp:['ALL','MP1','MP2','MP3','OTHER'].includes(x.mp)?x.mp:'ALL',
   excludeP:typeof x.excludeP==='boolean'?x.excludeP:true,
   excludeS:typeof x.excludeS==='boolean'?x.excludeS:true
  };
 }catch(_e){return {};}
}
const stockIntelPrefs=stockIntelStoredPreferences();
const stockIntelTab=ref(stockIntelPrefs.tab||'summary');
const stockIntelScope=ref(stockIntelPrefs.scope||'selected');
const stockIntelMp=ref(stockIntelPrefs.mp||'ALL');
const stockIntelExcludeP=ref(stockIntelPrefs.excludeP??true);
const stockIntelExcludeS=ref(stockIntelPrefs.excludeS??true);
watch([stockIntelTab,stockIntelScope,stockIntelMp,stockIntelExcludeP,stockIntelExcludeS],()=>{
 try{localStorage.setItem(MR_STOCK_INTEL_PREFS_KEY,JSON.stringify({
  tab:stockIntelTab.value,scope:stockIntelScope.value,mp:stockIntelMp.value,
  excludeP:stockIntelExcludeP.value,excludeS:stockIntelExcludeS.value
 }));}catch(_e){/* Storage can be unavailable in private mode. */}
});
function stockIntelResetPreferences(){
 stockIntelTab.value='summary';stockIntelScope.value='selected';stockIntelMp.value='ALL';
 stockIntelExcludeP.value=true;stockIntelExcludeS.value=true;
 stockIntelSearch.value='';stockIntelExpanded.value='';
 try{localStorage.removeItem(MR_STOCK_INTEL_PREFS_KEY);}catch(_e){}
}
const stockIntelSearch=ref('');
const stockIntelExpanded=ref('');
const stockIntelT=key=>window.MRStockIntelligence.t(uiLanguage.value,key);
const stockIntelData=computed(()=>window.MRStockIntelligence.analyze(stock.rows,{
 scope:stockIntelScope.value,periods:stock.selectedPeriods,mp:stockIntelMp.value,
 excludeP:stockIntelExcludeP.value,excludeS:stockIntelExcludeS.value
}));
const stockIntelVisibleRepeats=computed(()=>{
 const q=stockIntelSearch.value.trim().toUpperCase();
 const entries=stockIntelData.value.repeats;
 return (q?entries.filter(e=>e.loc.includes(q)||e.events.some(r=>r.ean.includes(q))):entries).slice(0,150);
});
function stockIntelOpen(){
 if(!stock.rows.length)return;
 stockIntelSearch.value='';stockIntelExpanded.value='';
 intelPresent({type:'stockExplore',module:'mp',title:'STOCK',fileName:stock.fileName});
}
function intelOpenOverview(kind){
 const viewBuilder=window.MRIntelligence.buildOverview;
 const item=(label,value)=>({label:window.MRIntelligence.t(uiLanguage.value,label),value});
 let details=null;
 if(kind==='mdt'&&mdt.result){intelMdtOpen();return;}
 if(kind==='stock'&&stock.rows.length){stockIntelOpen();return;
 }else if(kind==='przestoje'&&przestojeReport.value){const r=przestojeReport.value;
   details=viewBuilder('ui','Analiza Przestojów',r.incidents.length,przestoje.fileName,'downtimeSummaryRule',[
     item('Wykryte przerwy',r.incidents.length),item('Wszystkie pary',r.pairsCount),item('Suma [min]',Number(r.totalMin.toFixed(2))),
     item('Maksimum [min]',Number(r.maxMin.toFixed(2))),item('Średnia [min]',Number(r.avg.toFixed(2)))],
     [item('Próg [min]',przestoje.minMin),item('Maksimum [min]',300)]);
 }else if(kind==='konsolidacja'&&konsolidacja.result){
   intelConsOpen();return;
 }else if(kind==='audyt'&&audyt.result){intelAuditOpen();return;
 }else if(kind==='formatka'&&formatka59.result){intelFmtOpen();return;
 }
 intelPresent(details);
}
const intelFilteredRows=computed(()=>{
 if(!intelPanel.value||intelPanel.value.type!=='ret')return [];
 const rows=intelPanel.value.rows;
 if(intelRowsMode.value==='included')return rows.filter(r=>r.ok);
 if(intelRowsMode.value==='excluded')return rows.filter(r=>!r.ok);
 return rows;
});
const intelPageCount=computed(()=>Math.max(1,Math.ceil(intelFilteredRows.value.length/intelPageSize)));
const intelVisibleRows=computed(()=>intelFilteredRows.value.slice(intelPage.value*intelPageSize,(intelPage.value+1)*intelPageSize));
function intelSelectRows(filter){intelRowsMode.value=filter;intelPage.value=0;}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&intelPanel.value){if(intelPanel.value.type==='mdtExplore'&&employeeProfile.value){employeeClose();return;}intelClose();}});
watch([()=>geek.result,()=>kpiNv.records,()=>kpiDec.records,()=>kpiAudit.records,()=>kpiScalanie.records,()=>kpiRozk.records,()=>mdt.result,()=>stock.rows,()=>audyt.result,()=>formatka59.result,()=>konsolidacja.result,()=>przestoje.rows],()=>intelClose());

// MR. BOT visual bridge: reads existing state; never writes report data.
const mrBotEmit=(type,detail)=>{try{window.dispatchEvent(new CustomEvent(type,{detail}));}catch(e){/* visual diagnostics must not interrupt work */}};
// Read-only context for MR. BOT Smart Context; never writes to any module.
const mrBotHelpState=()=>{
 const viewName=view.value;
 let module='hub',source=null,hasResult=false;
 if(viewName==='kpi'){
  module='kpi-'+kpiTab.value;
  const byTab={audit:kpiAudit,scalanie:kpiScalanie,rozkładanie:kpiRozk,nadwevas:kpiNv,nadwe:kpiNv,vas:kpiNv,decoversell:kpiDec,roz:kpiRozk,nv:kpiNv,pracownicy:pracownicy};
  source=byTab[kpiTab.value]||null;
  hasResult=false; // KPI statistics are computed from loaded records; no separate run is required.
  if(kpiTab.value==='stats')module='kpi-stats-'+kpiStatsTab.value;
 }else if(viewName==='mp'&&mpView.value==='audyt'){
  module=audytTab.value;
  const byTab={al_audyt:audyt,formatka_59:audyt,godziny_mdt:mdt,stock:stock};
  source=byTab[audytTab.value]||null;
  hasResult=audytTab.value==='al_audyt'?!!audyt.result:audytTab.value==='formatka_59'?!!formatka59.result:audytTab.value==='godziny_mdt'?!!mdt.result:audytTab.value==='stock'?!!stock.result:false;
 }else if(viewName==='mp'){
  module=mpView.value==='scalanie'?(scalanieTab.value==='konsolidacja'?'konsolidacja':'scalanie'):'mp';
  source=toteMp;
  hasResult=module==='konsolidacja'?!!konsolidacja.result:false;
 }else if(viewName==='rs'){
  module=rsView.value==='geek'?'audyt-geek':rsView.value==='scalanieGeek'?'scalanie-geek':rsView.value==='manual'?'rs-manual':rsView.value==='tote'?'rs-tote':'rs';
  source=module==='audyt-geek'?geek:module==='scalanie-geek'?null:toteRs;
  hasResult=module==='audyt-geek'?!!geek.result:false;
 }else if(viewName==='obsada'){
  module='obsada-'+obsada.state.tab;
 }else if(viewName==='przestoje'){
  module='przestoje';source=przestoje;
 }else if(viewName==='artltt'||viewName==='kreseczki')module=viewName;
 const loading=!!source?.loading;
 const loaded=!!(source?.records?.length||source?.rows?.length||(module==='formatka_59'&&audyt.formatkaRows.length));
 return {view:viewName,module,stage:source?(loading?'loading':hasResult?'analyzed':loaded?'loaded':'empty'):null,fileName:source?.fileName||''};
};
window.__MRBOT_HELP_STATE__=mrBotHelpState;
const mrBotContext=()=>({view:view.value,rsView:rsView.value,mpView:mpView.value,kpiTab:kpiTab.value,kpiStatsTab:kpiStatsTab.value,audytTab:audytTab.value,scalanieTab:scalanieTab.value,obsadaTab:obsada.state.tab});
watch([view,rsView,mpView,kpiTab,kpiStatsTab,audytTab,scalanieTab,()=>obsada.state.tab],()=>{window.__MRBOT_CONTEXT__=mrBotContext();mrBotEmit('mrbot:context',window.__MRBOT_CONTEXT__);});
window.__MRBOT_CONTEXT__=mrBotContext();
// Keep the helper's loading/loaded/analyzed hint current without touching data.
watch(()=>{const info=mrBotHelpState();return info.module+'|'+(info.stage||'');},()=>mrBotEmit('mrbot:context',mrBotContext()));
window.__MRBOT_TASKS__={};
for(const [name,st] of Object.entries({kpiAudit,kpiScalanie,kpiRozk,kpiNv,kpiDec,pracownicy,toteMp,toteRs,audyt,geek,mdt,stock,przestoje})){
 let id=null,seq=0,peak=0,priorData=null;
 const send=(phase)=>{const detail={taskId:id,module:name,phase,percent:Number(st.progress?.percent)||0};window.__MRBOT_TASKS__[name]=detail;mrBotEmit('mrbot:task',detail);};
 watch(()=>!!st.loading,(loading,was)=>{
  if(loading){id=name+':'+(++seq);peak=0;priorData=st.records||st.rows||st.result;send('start');}
  else if(was&&id){
   const rows=st.records||st.rows||st.result?.recs;
   // Completion is recognised only from the existing 100% progress marker.
   const changed=(st.records||st.rows||st.result)!==priorData;
   const phase=changed&&Math.max(peak,Number(st.progress?.percent)||0)>=100?(Array.isArray(rows)&&!rows.length?'empty':'done'):'error';
   send(phase);id=null;
  }
 },{flush:'sync'});
 watch(()=>Number(st.progress?.percent)||0,percent=>{peak=Math.max(peak,percent);if(id&&st.loading)send('progress');},{flush:'sync'});
}
// These cues describe a user's operation, not a claim that a download was saved.
const mrBotCue=state=>{try{window.MRBotVisual?.play(state,1800);}catch(e){}};
for(const [getter,setter,state] of [
 [()=>scalanieRun,v=>scalanieRun=v,'work'],[()=>mdtRunAnalysis,v=>mdtRunAnalysis=v,'work'],
 [()=>stockGenerate,v=>stockGenerate=v,'filter'],[()=>toteRunSearch,v=>toteRunSearch=v,'scan'],
 [()=>toteRunManualSearch,v=>toteRunManualSearch=v,'scan'],
 [()=>scalanieExportCSV,v=>scalanieExportCSV=v,'download'],[()=>mdtExportCSV,v=>mdtExportCSV=v,'download'],
 [()=>audytExportExcel,v=>audytExportExcel=v,'download'],
 [()=>kpiExportAudit,v=>kpiExportAudit=v,'download'],[()=>kpiExportScalanie,v=>kpiExportScalanie=v,'download'],
 [()=>kpiExportRozk,v=>kpiExportRozk=v,'download'],[()=>kpiExportDec,v=>kpiExportDec=v,'download'],[()=>kpiExportNadwe,v=>kpiExportNadwe=v,'download'],[()=>kpiExportVas,v=>kpiExportVas=v,'download'],[()=>kpiExportNv,v=>kpiExportNv=v,'download'],
 [()=>scalanieCopyClipboard,v=>scalanieCopyClipboard=v,'copy'],[()=>stockCopySelectedLoc,v=>stockCopySelectedLoc=v,'copy']
]){const original=getter();setter(function(...args){const value=original.apply(this,args);mrBotCue(state);return value;});}

// Shared, authorized Obsada workspace. The base is the same XLSX workbook,
// never a second reconstruction from user preferences.
const validateObsadaWorkbook=bytes=>window.MRObsadaPlanner.readDatabase(window.XLSX,window.XLSX.read(bytes,{type:'array',cellDates:false}));
const readObsadaWorkbook=window.MRObsadaShared.workbookReader({validate:validateObsadaWorkbook});
// Check the authorized immutable revision only while the profile needs assignments.
// On account changes invalidate synchronously, including any in-flight download.
const employeeProcessProfileVisible=()=>!!employeeProfile.value&&!!employeeSelected.value&&['schedule','processes'].includes(employeeProfileTab.value);
watch(employeeProcessIdentity,()=>employeeProcessCloud.reset(),{flush:'sync'});
watch(()=>[employeeProcessIdentity(),employeeProfile.value,employeeProfileTab.value],()=>{
 if(employeeProcessIdentity()&&employeeProcessProfileVisible())void employeeProcessRefresh();
},{flush:'post'});
window.addEventListener('online',()=>{if(employeeProcessIdentity()&&employeeProcessProfileVisible())void employeeProcessRefresh();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden'&&employeeProcessIdentity()&&employeeProcessProfileVisible())void employeeProcessRefresh();});

const obsadaCloudController=window.MRObsadaShared.create({
 reactive,connect:()=>personal.cloud?.obsadaConnection(),
 validate:validateObsadaWorkbook,validateAsync:readObsadaWorkbook,
 summarize:(before,after)=>window.MRObsadaActivity.summarize(before,after,window.MRObsadaVersionHistory.compare),
 adopt(model){
  const previous=sharedObsadaPlan.value;
  const previousDay=previous?.state.day,previousPrintDay=previous?.state.printDay,previousShift=previous?.state.shift,previousReadonlyHour=previous?.readonlySelectedHour?.start;
  previous?.disposeShared();
  const next=reactive(window.MRObsadaPlanner.create({reactive,computed,roster:()=>employeeRoster.value,source:()=>null,sourceName:()=>'',language:()=>uiLanguage.value,
   shared:{save:bytes=>obsadaCloudController.save(bytes,{generated:true}),flush:()=>obsadaCloudController.flush()}}));
  next.adoptSharedDatabase(model);
  if(previousDay)next.state.day=previousDay;if(previousPrintDay)next.state.printDay=previousPrintDay;if(previousShift)next.state.shift=previousShift;
  sharedObsadaPlan.value=next;
  // Discard stale UI dialogs/selections, not any saved workbook data.
  obsadaHistoryOptions.selected=[];obsadaHistoryFocus.date='';obsadaHistoryFocus.login='';
  obsadaTeam.chooserOpen=false;obsadaTeam.selected=[];obsadaTeam.manualSelected=[];obsadaTeam.selectedTemplates=[];
  if(obsada.state.tab==='planning'||obsada.state.tab==='today')next.enterPlanning();
  if(previousReadonlyHour&&obsada.state.tab==='today')next.chooseReadonlyHour(previousReadonlyHour);
 },
 markSaved:()=>sharedObsadaPlan.value?.markSharedSaved(),
 closeView(){sharedObsadaPlan.value?.disposeShared();sharedObsadaPlan.value=null;},
 confirmDiscard:()=>window.confirm(eMsg('Niewysłane zmiany zostaną odłączone. Najpierw pobierz kopię XLSX. Przyjąć aktualną bazę wspólną?','Неотправленные изменения будут отброшены. Сначала скачай копию XLSX. Принять актуальную общую базу?','Unpublished changes will be discarded. Download your XLSX copy first. Use the current shared database?','Ненадіслані зміни буде відкинуто. Спочатку завантаж копію XLSX. Прийняти актуальну спільну базу?'))
});
const obsadaCloud=obsadaCloudController.state;
const obsadaVersions=window.MRObsadaVersionHistory.create({
 reactive,connect:()=>personal.cloud?.obsadaConnection(),
 identity:()=>personal.cloud?.selected&&!personal.gate?personal.cloud.profile?.id:'',
 validate:bytes=>window.MRObsadaPlanner.readDatabase(window.XLSX,window.XLSX.read(bytes,{type:'array',cellDates:false})),
 cache:window.MRObsadaShared.createCache(),
 download(bytes,name){const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);},
 confirmRestore:(source,current)=>window.confirm(eMsg('Przywrócić wersję '+source+' jako nową rewizję? Obecna wersja '+current+' pozostanie w historii.','Восстановить версию '+source+' как новую ревизию? Текущая версия '+current+' останется в истории.','Restore version '+source+' as a new revision? Current version '+current+' will remain in history.','Відновити версію '+source+' як нову ревізію? Поточна версія '+current+' залишиться в історії.'))
});
const dataCenterTab=ref('files');
function selectDataCenterTab(tab){dataCenterTab.value=tab;localObsadaPlan.state.dataCenterTab=tab;if(tab==='backups')localObsadaPlan.backupsRefresh();if(tab==='history'&&view.value==='settings'&&settingsSection.value==='data'&&obsadaVersions.s.status==='idle')obsadaVersions.refresh();}
function openObsadaVersionHistory(){if(obsadaCloud.dirty){if(obsadaCloud.cacheError)return;if(!window.confirm(eMsg('Masz niewysłany szkic. Otworzyć historię bez jego publikowania?','Есть неотправленный черновик. Открыть историю без его публикации?','You have an unpublished draft. Open history without publishing it?','Є ненадіслана чернетка. Відкрити історію без її публікації?')))return;}openSettingsDataCenter('history');}
async function showObsadaVersionPreview(row,mode){if(await obsadaVersions.preview(row,mode)){await Vue.nextTick();document.getElementById('mr-obsada-version-preview')?.scrollIntoView({block:'nearest',behavior:'auto'});}}
const obsadaVersionDate=v=>v?new Date(v).toLocaleString(uiLanguage.value,{dateStyle:'short',timeStyle:'short'}):'—';
function obsadaVersionError(){return ({denied:eMsg('Brak dostępu do wspólnej bazy.','Нет доступа к общей базе.','No access to the shared database.','Немає доступу до спільної бази.'),unavailable:eMsg('Wersja lub usługa niedostępna.','Версия или сервис недоступны.','Version or service unavailable.','Версія або сервіс недоступні.'),conflict:eMsg('Baza zmieniła się. Odśwież i porównaj ponownie.','База изменилась. Обновите и сравните заново.','Database changed. Refresh and compare again.','База змінилася. Оновіть та порівняйте знову.'),draft:eMsg('Najpierw rozwiąż niewysłany szkic Obsada na tym urządzeniu.','Сначала разберитесь с неотправленным черновиком Obsada на этом устройстве.','Resolve the unpublished Obsada draft on this device first.','Спочатку опрацюйте ненадіслану чернетку Obsada на цьому пристрої.'),failed:eMsg('Nie udało się wykonać operacji. Odśwież historię przed ponowieniem.','Операция не выполнена. Обновите историю перед повтором.','Operation failed. Refresh history before retrying.','Операцію не виконано. Оновіть історію перед повтором.')})[obsadaVersions.s.error]||'';}
function obsadaVersionGroup(key){const labels={history:['Historia importowana','Импортированная история','Imported history','Імпортована історія'],statuses:['Statusy','Статусы','Statuses','Статуси'],shiftTeams:['Zmiany','Смены','Shifts','Зміни'],teamGroups:['Zespoły','Команды','Teams','Команди'],teamTemplates:['Szablony','Шаблоны','Templates','Шаблони'],stan:['STAN','STAN','STAN','STAN'],hiddenProcesses:['Ukryte procesy','Скрытые процессы','Hidden processes','Приховані процеси'],confirmations:['Potwierdzenia','Подтверждения','Confirmations','Підтвердження'],excludedHistory:['Wykluczenia','Исключения','Exclusions','Винятки'],tombstones:['Usunięcia synchronizacji','Удаления синхронизации','Sync deletions','Видалення синхронізації'],competencies:['Umiejętności','Навыки','Skills','Навички']};return labels[key]?.[({pl:0,ru:1,en:2,uk:3})[uiLanguage.value]??0]||key;}
watch(()=>[view.value==='settings'&&settingsSection.value==='data',personal.activeId,personal.gate],([active])=>{obsadaVersions.reset();if(active&&personal.cloud?.selected&&!personal.gate)void obsadaVersions.refresh();},{flush:'sync'});


const obsadaActivity=window.MRObsadaActivity.create({reactive,connect:()=>personal.cloud?.obsadaConnection(),identity:()=>personal.cloud?.selected&&!personal.gate?personal.cloud.profile?.id:''});
const obsadaActivityModal=ref(false);
const obsadaActivityOpen=()=>view.value==='obsada'&&obsadaActivityModal.value&&!!personal.cloud?.selected&&!personal.gate;
function openObsadaActivity(){
 if(view.value!=='obsada'||!personal.cloud?.selected||personal.gate||obsadaActivityModal.value)return;
 closeNotifications();dismissNotificationPopup();
 obsadaActivityModal.value=true;
 Vue.nextTick(()=>document.getElementById('mr-activity-close')?.focus());
}
function closeObsadaActivity(restoreFocus=true){
 if(!obsadaActivityModal.value)return;
 obsadaActivityModal.value=false;
 if(restoreFocus)Vue.nextTick(()=>document.getElementById('mr-activity-trigger')?.focus());
}
function obsadaActivityKeydown(e){
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeObsadaActivity();return;}
 if(e.key!=='Tab')return;
 const items=[...e.currentTarget.querySelectorAll('button:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
 if(!items.length){e.preventDefault();return;}
 const first=items[0],last=items[items.length-1],active=document.activeElement;
 if(e.shiftKey&&(active===first||!items.includes(active))){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&(active===last||!items.includes(active))){e.preventDefault();first.focus();}
}
watch(obsadaActivityModal,active=>{document.documentElement.classList.toggle('mr-activity-modal-open',active);obsadaActivity.reset();if(active)void obsadaActivity.refresh();},{flush:'sync'});
watch(()=>[view.value,personal.activeId,personal.gate,!!personal.cloud?.selected,personal.cloud?.profile?.id],([v,id,gate,selected,cloudId],old)=>{if(v!=='obsada'||id!==old[1]||gate||!selected||cloudId!==old[4])closeObsadaActivity(false);},{flush:'sync'});
watch(()=>obsadaCloud.revision,(rev,old)=>{if(rev!==old&&rev&&obsadaActivityOpen())void obsadaActivity.refresh();});
function obsadaActivityDay(date){const d=new Date(date);if(!Number.isFinite(d.getTime()))return '—';const today=new Date(),yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);const fmt=d.toLocaleDateString(uiLanguage.value,{day:'numeric',month:'long',year:'numeric'});if(d.toDateString()===today.toDateString())return eMsg('Dzisiaj','Сегодня','Today','Сьогодні')+' · '+fmt;if(d.toDateString()===yesterday.toDateString())return eMsg('Wczoraj','Вчера','Yesterday','Вчора')+' · '+fmt;return fmt;}
function obsadaActivityKind(e){
 if(e.restored_from)return 'restore';
 const c=e.summary?.counts,other=e.summary?.other||[];
 if(c&&c.added+c.changed+c.removed)return c.added+c.changed+c.removed===1?'assignment':'planning';
 if(other.some(k=>['shiftTeams','teamGroups','teamTemplates'].includes(k)))return 'team';
 return 'database';
}
function obsadaActivityTitle(e){
 const kind=obsadaActivityKind(e),c=e.summary?.counts;
 if(kind==='restore')return eMsg('Przywrócono wersję','Восстановлена версия','Restored version','Відновлено версію')+' #'+e.restored_from;
 if(!c)return eMsg('Opublikowano bazę XLSX','Опубликована база XLSX','Published XLSX database','Опубліковано базу XLSX');
 if(kind==='assignment')return eMsg('Zaktualizowano przydział pracownika','Изменено назначение сотрудника','Updated employee assignment','Змінено призначення працівника');
 if(kind==='planning')return eMsg('Zaktualizowano przydziały','Обновлены назначения','Updated assignments','Оновлено призначення');
 if(kind==='team')return eMsg('Zaktualizowano skład zespołu','Обновлён состав команды','Updated team composition','Оновлено склад команди');
 if(e.summary.other.length)return eMsg('Zaktualizowano dane Obsada','Обновлены данные Obsada','Updated Obsada data','Оновлено дані Obsada');
 return eMsg('Zapisano bazę','Сохранена база','Saved database','Збережено базу');
}
function obsadaActivityHour(r){const start=/^(\d{2})-\d{2}$/.exec(r.shift);if(!start||r.slot===null)return r.shift;const h=(Number(start[1])+r.slot)%24;return String(h).padStart(2,'0')+':00–'+String((h+1)%24).padStart(2,'0')+':00';}
function obsadaActivityAvatar(e){return Number.isInteger(e.avatar)&&e.avatar>=0&&e.avatar<=10?personal.avatarSrc({preset:'character-'+(e.avatar+1)}):'';}
// Global notification center: lightweight recent activity, no workbook reads or new backend.
const notificationsOpen=ref(false);
const notificationProfile=()=>personal.gate?'':(personal.cloud?.selected&&personal.cloud.profile?.id?'cloud:'+personal.cloud.profile.id:'local:'+(personal.activeId||'guest'));
const notificationCloudId=()=>personal.cloud?.selected&&!personal.gate?personal.cloud.profile?.id||'':'';
const notificationCloudEligible=computed(()=>!!notificationCloudId()&&team.s.id===notificationCloudId()&&team.s.ready&&(team.s.member||team.s.owner));
const notificationPopup=window.MRNotificationCenter.createPopup({reactive});
let notificationPopupHover=false,notificationPopupFocus=false;
function dismissNotificationPopup(){notificationPopupHover=false;notificationPopupFocus=false;notificationPopup.dismiss();}
function notificationPopupHold(kind,active){if(kind==='hover')notificationPopupHover=active;else notificationPopupFocus=active;if(notificationPopupHover||notificationPopupFocus)notificationPopup.pause();else notificationPopup.resume();}
function offerNotificationPopup(events){
 events=events.filter(e=>e.source!=='release'); // Release entry remains in the inbox; startup summary is the sole announcement.
 if(!events.length)return;
 if(!notificationsOpen.value&&!personal.gate&&document.visibilityState!=='hidden'&&(events.some(e=>e.source==='app')||(!personal.cloud?.open&&!obsadaActivityOpen()&&view.value!=='settings')))notificationPopup.offer(events);
}
const notifications=window.MRNotificationCenter.create({reactive,onNew:offerNotificationPopup,profile:notificationProfile,cloudId:notificationCloudId,eligible:()=>notificationCloudEligible.value,connect:()=>personal.cloud?.obsadaConnection(),visible:()=>document.visibilityState!=='hidden',online:()=>navigator.onLine!==false,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}});
appNoticeSink=(message,level,module,code,report)=>{const original=String(message??'');return notifications.notify(tr(original),{module,level,code,report});};
const notificationSeverity=window.MRNotificationCenter.eventSeverity;
function notificationModule(n){const name={hub:'Mr. Robot',settings:noticeText('settings'),obsada:'Obsada',kpi:'KPI Norms',rs:'RS',mp:'MP',tote:'RS · Tote',audyt:'MP · Audyt',mdt:'Godziny MDT',stock:'STOCK Control',inne:tr('Inne'),kreseczki:'Kreseczki',artltt:'ARTLTT',przestoje:'Przestoje',changelog:'Mr. Robot',employees:noticeText('employees'),profile:noticeText('profile'),bridge:'Mr. Robot Bridge'};return name[n.module]||tr(moduleLabels[n.module]?.label||n.module||'Mr. Robot');}
const noticeLabels={
 category:["Typ", "Тип", "Type", "Тип"],
 search:["Szukaj powiadomień", "Поиск уведомлений", "Search notifications", "Пошук сповіщень"],
 team:["Aktywność zespołu", "Активность коллег", "Team activity", "Активність колег"],
 system:["System", "Система", "System", "Система"],
 clearRead:["Usuń przeczytane", "Очистить прочитанные", "Clear read", "Очистити прочитані"],
 noMatches:["Brak pasujących powiadomień", "Нет подходящих уведомлений", "No matching notifications", "Немає відповідних сповіщень"],
 cause:["Przyczyna", "Причина", "Reason", "Причина"],
 action:["Co zrobić", "Что делать", "What to do", "Що робити"],
 technical:["Szczegóły techniczne", "Технические детали", "Technical details", "Технічні деталі"],
 original:["Oryginalny komunikat", "Исходное сообщение", "Original message", "Вихідне повідомлення"],
 copyDetails:["Kopiuj szczegóły", "Копировать детали", "Copy details", "Копіювати деталі"],
 copied:["Skopiowano", "Скопировано", "Copied", "Скопійовано"],
 copyFailed:["Nie udało się skopiować", "Не удалось скопировать", "Copy failed", "Не вдалося скопіювати"],
 retained:["Zachowano typ zdarzenia; pełny komunikat był dostępny w poprzedniej sesji.", "Тип события сохранён; полный текст был доступен в предыдущем сеансе.", "Event type retained; the full message was available in the previous session.", "Тип події збережено; повний текст був доступний у попередньому сеансі."],
 repeat:["Powtórzenia", "Повторения", "Occurrences", "Повторення"],
 historyPrivacy:["Historia lokalna · 7 dni", "Локальная история · 7 дней", "Local history · 7 days", "Локальна історія · 7 днів"],
 error:['Błąd','Ошибка','Error','Помилка'],warning:['Ostrzeżenie','Предупреждение','Warning','Попередження'],success:['Gotowe','Успешно','Success','Успішно'],info:['Informacja','Информация','Information','Інформація'],
 settings:['Ustawienia','Настройки','Settings','Налаштування'],employees:['Pracownicy','Сотрудники','Employees','Працівники'],profile:['Profil','Профиль','Profile','Профіль'],
 title:['Powiadomienia','Уведомления','Notifications','Сповіщення'],
 subtitle:['Aktywność Mr. Robot','Активность Mr. Robot','Mr. Robot activity','Активність Mr. Robot'],
 all:['Wszystkie','Все','All','Усі'],unread:['Nieprzeczytane','Непрочитанные','Unread','Непрочитані'],
 readAll:['Oznacz wszystkie jako przeczytane','Отметить все прочитанными','Mark all as read','Позначити всі прочитаними'],
 markRead:['Oznacz jako przeczytane','Отметить прочитанным','Mark as read','Позначити прочитаним'],
 close:['Zamknij','Закрыть','Close','Закрити'],loading:['Ładowanie…','Загрузка…','Loading…','Завантаження…'],
 offline:['Nie udało się odświeżyć aktywności.','Не удалось обновить активность.','Could not refresh activity.','Не вдалося оновити активність.'],
 caughtUp:['Wszystko przeczytane','Все прочитано','All caught up','Усе прочитано'],
 empty:['Brak powiadomień','Нет уведомлений','No notifications','Немає сповіщень'],
 history:['Historia zmian Obsada','История изменений Obsada','Obsada activity history','Історія змін Obsada'],
 unknown:['Nieznany autor','Автор неизвестен','Unknown author','Автор невідомий'],
 conflict:['Konflikt synchronizacji','Конфликт синхронизации','Sync conflict','Конфлікт синхронізації'],
 syncError:['Nie udało się zsynchronizować bazy','Не удалось синхронизировать базу','Database sync failed','Не вдалося синхронізувати базу'],
 syncReady:['Wspólna baza zsynchronizowana','Общая база синхронизирована','Shared database synchronized','Спільну базу синхронізовано'],
 bridgeUpdate:['Dostępna aktualizacja Bridge','Доступно обновление Bridge','Bridge update available','Доступне оновлення Bridge'],
 bridgeDisconnected:['Utracono połączenie z Bridge','Потеряно подключение к Bridge','Bridge disconnected','Втрачено з’єднання з Bridge'],
 release:['Nowa wersja Mr. Robot','Новая версия Mr. Robot','New Mr. Robot version','Нова версія Mr. Robot'],
 detailTitle:['Szczegóły powiadomienia','Детали уведомления','Notification details','Деталі сповіщення'],
 back:['Wróć','Назад','Back','Назад'],
 viewChange:['Zobacz zmiany','Посмотреть изменения','View changes','Переглянути зміни'],
 viewNotice:['Zobacz szczegóły','Посмотреть детали','View details','Переглянути деталі'],
 moreNotice:['Więcej powiadomień','Других уведомлений','More notifications','Інших сповіщень'],
 missing:['Nie znaleziono tej rewizji.','Эта версия больше не доступна.','This revision is no longer available.','Ця версія більше не доступна.'],
 detailOffline:['Połącz się z internetem, aby zobaczyć szczegóły.','Для просмотра деталей подключись к интернету.','Connect to the internet to view details.','Підключіться до інтернету, щоб переглянути деталі.'],
 denied:['Brak dostępu do wspólnej bazy.','Нет доступа к общей базе.','No access to the shared database.','Немає доступу до спільної бази.'],
 detailFailed:['Nie udało się pobrać szczegółów.','Не удалось загрузить детали.','Could not load details.','Не вдалося завантажити деталі.'],
 noDetails:['Szczegóły tej publikacji są niedostępne.','Детали этой публикации недоступны.','Details of this publication are unavailable.','Деталі цієї публікації недоступні.'],
 limited:['Pokazano do 50 zmian. Liczniki obejmują wszystkie.','Показано до 50 изменений. Счётчики учитывают все.','Showing up to 50 changes. Counts include all.','Показано до 50 змін. Лічильники враховують усі.'],
 other:['Inne zmiany','Другие изменения','Other changes','Інші зміни'],
 retry:['Ponów','Повторить','Retry','Повторити'],
 openModule:['Otwórz moduł','Открыть модуль','Open module','Відкрити модуль'],
 version:['Wersja bazy','Версия базы','Database revision','Версія бази'],
 added:['Dodano','Добавлено','Added','Додано'],changed:['Zmieniono','Изменено','Changed','Змінено'],removed:['Usunięto','Удалено','Removed','Видалено']
};
function noticeText(k){return eMsg(...(noticeLabels[k]||[k,k,k,k]));}
const notificationUnread=computed(()=>notifications.unread());
const notificationDetailRows=computed(()=>window.MRNotificationCenter.groupDetailRows(notifications.s.detail.data?.summary?.rows||[]));
const visibleNotifications=computed(()=>notifications.filtered(n=>[notificationAuthor(n),notificationTitle(n),notificationExplanation(n).cause,n.message,n.diagnostic?.technical].filter(Boolean).join(' ')));
function notificationExplanation(n){return window.MRNotificationCatalog.describe(n,uiLanguage.value);}
function notificationHasExplanation(n){return n.source!=='obsada'&&['error','warning'].includes(notificationSeverity(n));}
function notificationAuthor(n){return n.source==='app'?notificationModule(n):n.source==='obsada'?(n.author||noticeText('unknown')):n.source==='sync'?'Supabase · Obsada':n.source==='bridge'?'Mr. Robot Bridge':'Mr. Robot';}
function notificationTitle(n){return n.source==='app'?(n.report?notificationExplanation(n).title+' · '+n.report.name:((['success','info'].includes(notificationSeverity(n)))&&n.message?n.message:notificationExplanation(n).title)):n.source==='obsada'?obsadaActivityTitle(n):noticeText(n.kind);}
function notificationSummary(n){if(!n.report)return notificationDetail(n);
 const keys=n.report.metrics.totes!==undefined?['totes','incorrect']:n.report.metrics.employees!==undefined?['employees']:n.report.metrics.nadwe!==undefined?['nadwe','vas']:['rows','records'];
 return notificationReportMetrics(n).filter(m=>keys.includes(m.key)).map(m=>m.label+': '+m.value).join(' · ');
}
function notificationDetail(n){
 if(n.source==='app')return noticeText(notificationSeverity(n));
 if(n.source==='obsada'){const c=n.summary?.counts;const labels=c?['added','changed','removed'].filter(k=>c[k]>0).map(k=>noticeText(k)+' '+c[k]):[];return 'Obsada · #'+n.revision+(labels.length?' · '+labels.join(' · '):'');}
 if(n.source==='bridge')return n.version?'OpenReports · v'+n.version:'OpenReports';
 if(n.source==='sync')return 'Obsada'+(n.revision?' · #'+n.revision:'');
 return n.version?'v'+n.version:'';
}
const reportMetricLabels={"records":["Rekordy","Записи","Records","Записи"],"rows":["Wiersze","Строки","Rows","Рядки"],"employees":["Pracownicy","Сотрудники","Employees","Працівники"],"companies":["Firmy","Компании","Companies","Компанії"],"processes":["Procesy","Процессы","Processes","Процеси"],"shiftAB":["Zmiana A/B","Смена A/B","Shift A/B","Зміна A/B"],"shiftCD":["Zmiana C/D","Смена C/D","Shift C/D","Зміна C/D"],"nadwe":["NADWE","NADWE","NADWE","NADWE"],"vas":["VAS","VAS","VAS","VAS"],"totes":["Toty przeliczone","Проверено тотов","Totes counted","Перевірено тотів"],"correct":["Poprawne","Корректные","Correct","Коректні"],"incorrect":["Z niezgodnościami","С расхождениями","With discrepancies","З розбіжностями"],"shortage":["Braki","Недостачи","Shortages","Нестачі"],"surplus":["Nadwyżki","Излишки","Surpluses","Надлишки"],"overflow":["Przepełnione","Переполненные","Overfilled","Переповнені"],"damage":["Uszkodzone","Повреждённые","Damaged","Пошкоджені"],"discrepancyRate":["Odsetek niezgodności","Доля расхождений","Discrepancy rate","Частка розбіжностей"],"compartments":["Przegródki","Отсеки","Compartments","Відділення"]};
function notificationReportMetrics(n){return Object.entries(n.report?.metrics||{}).filter(([k,v])=>k!=='discrepancyRate'&&reportMetricLabels[k]&&(!['overflow','damage'].includes(k)||v>0)&&!(k==='rows'&&n.report.metrics.employees===v)).map(([k,v])=>({key:k,label:eMsg(...reportMetricLabels[k]),value:new Intl.NumberFormat(uiLanguage.value,{maximumFractionDigits:k==='discrepancyRate'?2:0}).format(v)+(k==='incorrect'&&Number.isFinite(n.report.metrics.discrepancyRate)?' ('+new Intl.NumberFormat(uiLanguage.value,{maximumFractionDigits:2}).format(n.report.metrics.discrepancyRate)+'%)':'')}));}
function notificationTime(date){const d=new Date(date);return Number.isFinite(d.getTime())?d.toLocaleTimeString(uiLanguage.value,{hour:'2-digit',minute:'2-digit'}):'';}
const notificationCopyState=ref('');
let notificationCopyTimer;
async function copyNotificationDetails(n){
 const d=notificationExplanation(n);const text=[notificationTitle(n),notificationAuthor(n),n.date,d.cause,d.action,d.technical,n.message].filter(Boolean).join('\n');
 try{await navigator.clipboard.writeText(text);notificationCopyState.value='copied';}catch(_){notificationCopyState.value='copyFailed';}
 clearTimeout(notificationCopyTimer);notificationCopyTimer=setTimeout(()=>notificationCopyState.value='',2500);
}
function clearReadNotifications(){dismissNotificationPopup();notifications.dismissRead();}
function closeNotifications(focus=false){if(!notificationsOpen.value)return;notificationsOpen.value=false;notifications.closeDetail();if(focus)Vue.nextTick(()=>(document.getElementById('mr-notification-trigger')||document.getElementById('mr-notification-settings-trigger'))?.focus());}
function toggleNotifications(){
 if(notificationsOpen.value){closeNotifications(true);return;}
 closeTeamMenu();personal.menu=false;dismissNotificationPopup();notifications.sync();notifications.closeDetail();notificationsOpen.value=true;
 void notifications.refresh(true);
 Vue.nextTick(()=>document.getElementById('mr-notification-close')?.focus());
}
function markAllNotifications(){notifications.markAll();}
function openNotification(n){
 if(!n||personal.gate)return;notificationCopyState.value='';
 closeTeamMenu();personal.menu=false;dismissNotificationPopup();notifications.sync();
 notificationsOpen.value=true;void notifications.openDetail(n);
 Vue.nextTick(()=>document.getElementById('mr-notification-back')?.focus());
}
function backToNotifications(){
 const id=notifications.s.detail.event?.id;notifications.closeDetail();
 Vue.nextTick(()=>{const items=document.querySelectorAll('#mr-notification-panel [data-notice-id]');const item=[...items].find(x=>x.dataset.noticeId===id);(item||document.getElementById('mr-notification-close'))?.focus();});
}
function retryNotificationDetail(){if(notifications.s.detail.event)void notifications.openDetail(notifications.s.detail.event);}
function notificationCanOpen(n){return n.source!=='app'||['hub','settings','obsada','kpi','rs','mp','inne','kreseczki','artltt','przestoje','changelog','profile','bridge'].includes(n.module);}
function openNotificationTarget(n){
 if(!n)return;closeNotifications();
 if(n.source==='app'){const target=n.report?.target||n.target;
  const kpiTargets={'kpi-dec':'decoversell','kpi-audit':'audit','kpi-scalanie':'scalanie','kpi-rozk':'rozkładanie','kpi-nv':'nadwe'};
  if(kpiTargets[target]){view.value='kpi';kpiTab.value=kpiTargets[target];window.scrollTo(0,0);return;}
  if(target==='kpi-roster'){view.value='kpi';Vue.nextTick(()=>{kpiBasesOpen.value=true;});return;}
  if(target==='rs-geek'||target==='rs-tote'){view.value='rs';rsView.value=target==='rs-geek'?'geek':'tote';window.scrollTo(0,0);return;}
  const mpTargets={'mp-audit':'al_audyt','mp-mdt':'godziny_mdt','mp-stock':'stock'};
  if(mpTargets[target]){view.value='mp';mpView.value='audyt';audytTab.value=mpTargets[target];window.scrollTo(0,0);return;}
  if(n.diagnostic?.key==='RESTORE'){openSettingsDataCenter('files');return;}if(n.module==='bridge'){openBridgeSettings();return;}if(n.module==='profile'){openSettings('profile');return;}if(n.module==='settings'){openSettings();return;}if(notificationCanOpen(n)){view.value=n.module;window.scrollTo(0,0);}return;}
 if(n.source==='obsada'||n.source==='sync'){if(view.value!=='obsada'){view.value='obsada';obsada.state.tab='planning';}return;}
 if(n.source==='bridge'){openBridgeSettings();return;}
 if(n.source==='release'){view.value='changelog';window.scrollTo(0,0);}
}
let notificationTimer=null;
function scheduleNotificationCheck(force=false,delay=1600){
 clearTimeout(notificationTimer);
 if(!notificationCloudEligible.value||document.visibilityState==='hidden')return;
 notificationTimer=setTimeout(()=>{if(!obsadaActivityOpen())void notifications.refresh(force);},delay);
}
let lastBridgeNotice=null;
function syncBridgeNotice(){
 if(!lastBridgeNotice)return;
 const d=lastBridgeNotice;
 if(d.status==='update'&&d.latest)notifications.put({id:'bridge:update:'+d.latest,source:'bridge',kind:'bridgeUpdate',version:d.latest});
}
function syncReleaseNotice(){
 if(latestChangelog&&hasUnreadChangelog.value)notifications.put({id:'release:'+latestChangelog.version,source:'release',kind:'release',version:latestChangelog.version});
}
watch(notificationProfile,()=>{dismissNotificationPopup();notifications.sync();closeNotifications();syncReleaseNotice();syncBridgeNotice();scheduleNotificationCheck();},{immediate:true,flush:'sync'});
watch(notificationCloudEligible,(eligible)=>{if(!eligible){notifications.clearRemote();if(notificationPopup.s.event?.source==='obsada')dismissNotificationPopup();clearTimeout(notificationTimer);}else scheduleNotificationCheck();},{immediate:true,flush:'sync'});
watch(()=>notifications.s.error,error=>{if(error==='denied'&&notificationPopup.s.event?.source==='obsada')dismissNotificationPopup();},{flush:'sync'});
watch(hasUnreadChangelog,unread=>{if(unread)syncReleaseNotice();else if(latestChangelog&&notifications.s.local.some(e=>e.id==='release:'+latestChangelog.version))notifications.mark('release:'+latestChangelog.version);});
watch(()=>[personal.menu,teamMenu.value,personal.cloud?.open,view.value],([menu,peers,cloud,v])=>{if(menu||peers||cloud||v==='settings'){closeNotifications();dismissNotificationPopup();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&notificationsOpen.value){e.preventDefault();if(notifications.s.detail.event)backToNotifications();else closeNotifications(true);}});
window.addEventListener('online',()=>scheduleNotificationCheck());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')scheduleNotificationCheck();else dismissNotificationPopup();});
setInterval(()=>{if(!obsadaActivityOpen())void notifications.refresh();},60000);
watch(()=>obsadaCloud.revision,(rev,old)=>{if(rev&&rev!==old)scheduleNotificationCheck(true,2000);});
let lastSyncStatus='',syncNoticeSequence=0;
watch(()=>[obsadaCloud.active,obsadaCloud.status,obsadaCloud.revision],([active,status,rev])=>{
 if(!active&&status!=='denied'&&status!=='error'){lastSyncStatus='';return;}
 if(status===lastSyncStatus)return;
 const prior=lastSyncStatus;lastSyncStatus=status;
 if(status==='conflict'||status==='error'||status==='offline'||status==='denied'){
  notifications.put({id:'sync:'+status+':'+rev+':'+Date.now()+':'+(++syncNoticeSequence),source:'sync',kind:status==='conflict'?'conflict':'syncError',revision:rev,diagnostic:window.MRNotificationCatalog.diagnose('',status==='conflict'?'warning':'error',status==='conflict'?'OBSADA_REVISION_CONFLICT':status==='denied'?'OBSADA_ACCESS_DENIED':status==='offline'?'offline':'OBSADA_DISCONNECTED')});
 }else if(status==='ready'&&['offline','conflict','error'].includes(prior)){
  notifications.put({id:'sync:ready:'+rev,source:'sync',kind:'syncReady',revision:rev});
 }
});
document.addEventListener('mr-bridge-notification-status',e=>{
 const d=e.detail||{};if(!['connected','unverified','update','disconnected'].includes(d.status))return;
 const prev=lastBridgeNotice;lastBridgeNotice={status:d.status,latest:/^\d+\.\d+\.\d+$/.test(d.latest||'')?d.latest:''};
 syncBridgeNotice();
 if(prev&&prev.status!=='disconnected'&&d.status==='disconnected')notifications.put({id:'bridge:disconnect:'+Math.floor(Date.now()/600000),source:'bridge',kind:'bridgeDisconnected'});
});

// Contextual form errors stay visible where they can be corrected; the inbox
// also receives the operational feedback, without logging background exceptions.
function watchAppFeedback(get,map,module,level,codeOf){watch(()=>[notificationProfile(),get()],([profile,value],[previous,old])=>{if(profile&&profile===previous&&value&&value!==old){const code=codeOf?.(value);appNoticeSink(map(value),typeof level==='function'?level(code):level,module,code);}});}
watchAppFeedback(()=>obsadaBridge.error,v=>v,'bridge','error',v=>String(v).split(/[: ]/)[0]);
watchAppFeedback(()=>obsadaBridge.message,v=>v,'bridge','success');
watchAppFeedback(()=>kreseczki.error,v=>v,'kreseczki','error');
watchAppFeedback(()=>obsadaVersions.s.error,()=>obsadaVersionError(),'obsada','error',v=>({denied:'ACCESS_DENIED',unavailable:'VERSION_UNAVAILABLE',conflict:'OBSADA_REVISION_CONFLICT',draft:'DRAFT_PENDING'})[v]);
watchAppFeedback(()=>obsadaVersions.s.notice,v=>v==='restored'?eMsg('Przywrócono jako nową rewizję.','Восстановлено как новая ревизия.','Restored as a new revision.','Відновлено як нову ревізію.'):v,'obsada','success');
watchAppFeedback(()=>obsadaPlan.state.error,v=>v,'obsada',code=>window.MRNotificationCatalog.codeLevel(code)||'error',v=>String(v).split(/[: ]/)[0]);
watchAppFeedback(()=>obsadaPlan.state.backupsError,v=>v,'obsada','error',v=>String(v).split(/[: ]/)[0]);
watchAppFeedback(()=>personal.cloud?.error,v=>personal.cloud.t(v),'profile','error',v=>v);
watchAppFeedback(()=>team.s.error&&teamMenu.value,v=>team.t('error'),'cloud','error');
watchAppFeedback(()=>obsadaActivity.s.error,v=>obsadaActivity.s.error==='denied'?noticeText('denied'):noticeText('offline'),'obsada','error',v=>v==='denied'?'ACCESS_DENIED':undefined);
watchAppFeedback(()=>personal.cloud?.notice,v=>personal.cloud.t(v),'profile','success');
// Automatic startup successes remain quiet; one grouped warning/error reports failed restorations.
let restoreNoticeRun='';
watch(()=>[notificationProfile(),mrRestore.phase,mrRestore.runId],([profile,phase,run])=>{
 if(!profile||!['complete','error','unavailable'].includes(phase))return;
 const key=profile+':'+run;if(restoreNoticeRun===key)return;restoreNoticeRun=key;
 const failed=mrRestore.items.filter(x=>['error','missing','paused'].includes(x.status));
 if(failed.length||phase==='error'||phase==='unavailable'){
  const message=eMsg('Nie przywrócono zapisanych plików','Не удалось восстановить сохранённые файлы','Saved files could not be restored','Не вдалося відновити збережені файли')+(failed.length?' · '+failed.map(x=>x.label).join(', '):'');
  appNoticeSink(message,'error','settings','RESTORE');
 }
});
const obsadaCloudPrefKey=()=>personal.activeId?'mrrobot.obsada.shared-mode:'+personal.activeId:'';
function obsadaCloudPreference(){try{return localStorage.getItem(obsadaCloudPrefKey())==='1';}catch(_){return false;}}
function obsadaCloudSetPreference(value){try{if(obsadaCloudPrefKey())localStorage.setItem(obsadaCloudPrefKey(),value?'1':'0');}catch(_){}}
let obsadaCloudJoining=false;
let obsadaCloudEntryId='';
async function openObsadaCloud(){
 if(obsadaCloudJoining||!personal.cloud?.selected||personal.gate||view.value!=='obsada')return;
 obsadaCloudJoining=true;obsadaCloudEntryId=personal.activeId;
 try{const joined=await obsadaCloudController.join();if(joined&&view.value==='obsada'&&personal.activeId===obsadaCloudEntryId&&!personal.gate){obsadaCloudSetPreference(true);if(!obsadaCloud.hasWorkbook)obsada.state.tab='today';}else if(joined)obsadaCloudController.disconnect();}
 finally{obsadaCloudJoining=false;}
}
function closeObsadaCloud(){
 if(obsadaCloud.dirty&&!window.confirm(eMsg('Zmiany nie są jeszcze w chmurze. Pozostaną jako szkic na tym urządzeniu, jeśli zapis lokalny się udał. Wrócić do bazy lokalnej?','Изменения ещё не в облаке. Они останутся черновиком на этом устройстве, если локальное сохранение удалось. Вернуться к локальной базе?','Changes are not in the cloud yet. They remain a draft on this device if local saving succeeded. Return to the local database?','Зміни ще не у хмарі. Вони залишаться чернеткою на цьому пристрої, якщо локальне збереження вдалося. Повернутися до локальної бази?')))return;
 if(obsadaCloud.dirty&&obsadaCloud.cacheError)return;
 obsadaCloudSetPreference(false);obsadaCloudController.disconnect();obsada.state.tab='planning';
}
async function obsadaCloudSeed(event){
 const file=event.target.files?.[0];event.target.value='';
 if(!file||!obsadaCloud.active||obsadaCloud.hasWorkbook||obsadaCloud.busy)return;
 if(file.name!=='MrRobot_Obsada_Baza.xlsx'||file.size>window.MRObsadaShared.MAX){obsadaCloud.error='OBSADA_FILE_SIZE_OR_NAME';return;}
 if(!window.confirm(eMsg('Udostępnić ten plik wszystkim dopuszczonym użytkownikom Obsada? Lokalny plik pozostanie bez zmian.','Сделать этот файл доступным всем допущенным пользователям Obsada? Локальный файл не изменится.','Share this file with all approved Obsada users? The local file stays unchanged.','Надати цей файл усім допущеним користувачам Obsada? Локальний файл не зміниться.')))return;
 const id=personal.activeId;const bytes=await file.arrayBuffer();if(id!==personal.activeId||personal.gate||view.value!=='obsada'||!obsadaCloud.active)return;
 await obsadaCloudController.initialize(bytes);if(obsadaCloud.hasWorkbook)obsada.state.tab='today';
}
async function obsadaCloudDownloadBackup(){
 try{const bytes=await obsadaCloudController.readBackup();if(!bytes)return;
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=document.createElement('a');link.href=url;link.download='MrRobot_Obsada_Baza_conflict_backup.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch(_){obsadaCloud.error='OBSADA_BACKUP_FAILED';}
}
function obsadaCloudStatus(){
 const labels={
  local:eMsg('Baza lokalna','Локальная база','Local database','Локальна база'),
  connecting:eMsg('Łączenie…','Подключение…','Connecting…','Підключення…'),
  empty:eMsg('Brak wspólnej bazy','Общая база ещё не создана','Shared database not created','Спільну базу ще не створено'),
  ready:eMsg('Zsynchronizowana','Синхронизировано','Synced','Синхронізовано'),
  pending:eMsg('Zmiany oczekują','Ожидает отправки','Pending changes','Очікує надсилання'),
  saving:eMsg('Zapisywanie…','Отправка…','Uploading…','Надсилання…'),
  offline:eMsg('Brak połączenia / ponów','Нет связи / повторить','Connection lost / retry','Немає зв’язку / повторити'),
  conflict:eMsg('Nowsza wersja w chmurze','В облаке новая версия','Newer cloud version','У хмарі новіша версія'),
  denied:eMsg('Brak dostępu do wspólnej bazy','Нет доступа к общей базе','No access to shared database','Немає доступу до спільної бази'),
  error:eMsg('Nie udało się otworzyć bazy','Не удалось открыть базу','Could not open database','Не вдалося відкрити базу')
 };return labels[obsadaCloud.status]||labels.error;
}
watch(()=>[view.value,personal.activeId,personal.gate],([v,id,gate])=>{
 if(v!=='obsada'&&id===obsadaCloudEntryId&&!gate&&obsadaCloud.dirty&&obsadaCloud.cacheError){view.value='obsada';return;}
 if(v!=='obsada'||gate||!personal.cloud?.selected||((obsadaCloud.active||obsadaCloudJoining)&&id!==obsadaCloudEntryId)){
  obsadaCloudController.disconnect();if(v==='obsada'&&(gate||id!==obsadaCloudEntryId))obsada.state.tab='planning';return;
 }
 if(obsadaCloudPreference()&&!obsadaCloud.active&&!obsadaCloudJoining)void openObsadaCloud();
},{flush:'sync'});
window.addEventListener('online',()=>obsadaCloudController.resume());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')obsadaCloudController.resume();});
window.addEventListener('beforeunload',event=>{if(obsadaCloud.dirty||obsadaCloud.busy){event.preventDefault();event.returnValue='';}});
// Give the application a chance to paint before restoring large saved workbooks.
// Staggered restoration (above) keeps XLSX parsing off the critical startup path.
requestAnimationFrame(()=>requestAnimationFrame(()=>{void mrRestoreFiles();}));

return{personal,notifications,notificationSummary,notificationReportMetrics,notificationCanOpen,notificationExplanation,notificationHasExplanation,notificationCopyState,copyNotificationDetails,clearReadNotifications,notificationSeverity,notificationDetailRows,notificationPopup,notificationPopupHold,dismissNotificationPopup,backToNotifications,retryNotificationDetail,openNotificationTarget,notificationsOpen,notificationUnread,visibleNotifications,noticeText,notificationAuthor,notificationTitle,notificationDetail,notificationTime,notificationCloudEligible,toggleNotifications,closeNotifications,markAllNotifications,openNotification,obsadaActivity,obsadaActivityModal,openObsadaActivity,closeObsadaActivity,obsadaActivityKeydown,obsadaActivityKind,obsadaActivityDay,obsadaActivityTitle,obsadaActivityHour,obsadaActivityAvatar,obsadaVersions,showObsadaVersionPreview,dataCenterTab,selectDataCenterTab,openObsadaVersionHistory,obsadaVersionDate,obsadaVersionError,obsadaVersionGroup,localObsadaPlan,team,teamPeers,teamOnline,teamHere,teamMenu,teamSortedPeers,toggleTeamMenu,obsadaCloud,obsadaCloudController,openObsadaCloud,closeObsadaCloud,obsadaCloudSeed,obsadaCloudStatus,obsadaCloudDownloadBackup,settingsSection,selectSettingsSection,stockIntelResetPreferences,stockIntelTab,stockIntelScope,stockIntelMp,stockIntelExcludeP,stockIntelExcludeS,stockIntelSearch,stockIntelExpanded,stockIntelT,stockIntelData,stockIntelVisibleRepeats,intelMdtTab,intelMdtProfileTab,intelMdtOperator,intelMdtLocation,intelMdtFilter,intelMdtQuery,intelMdtSort,intelMdtData,intelMdtT,intelMdtOpen,intelMdtShowOperator,intelMdtBack,intelMdtCurrentOperator,intelMdtOperators,intelMdtLocations,intelMdtSelectedLocation,intelMdtChooseLocation,intelMdtShowEmployee,intelAuditTab,intelAuditAnalysisMode,intelAuditGroup,intelAuditSearch,intelAuditRecountMode,intelAuditProduct,intelAuditPage,intelAuditT2,intelAuditHasRich,intelAuditGroupStats,intelAuditRecountRows,intelAuditFilteredProducts,intelAuditTotalPages,intelAuditVisibleProducts,intelAuditChosenProduct,intelAuditProductRelated,intelAuditCountArray,intelAuditProductNarrative,intelAuditSetTab,intelAuditSetAnalysis,intelAuditChooseAnalysisGroup,intelAuditSelectProduct,intelConsLoading,intelConsTab,intelConsScenario,intelConsMin,intelConsExpanded,intelConsNear,intelConsNearPercent,intelConsFragmented,intelConsBalanced,intelConsClusters,intelConsAlternative,intelConsConcentration,intelConsSimulation,intelConsT,INTEL_FMT_METRICS,intelFmtMetric,intelFmtT,intelFmtLabel,intelFmtDetails,intelAuditMetric,intelAuditInfo,intelAuditView,intelAuditScope,intelAuditVisibleMetrics,INTEL_AUDIT_METRICS,intelAuditLabel,intelAuditMetricValue,intelAuditSetScope,intelAuditChooseGroup,intelAuditT,intelAuditGroups,intelAuditDetail,intelAuditRows,intelPanel,intelT,intelClose,intelOpenKpi,intelOpenOverview,intelOpenRet,intelOpenGeekT1,intelOpenNv,intelRowsMode,intelPage,intelPageCount,intelVisibleRows,intelSelectRows,intelPageSize,mrIntel:window.MRIntelligence,mobileLite,uiLanguage,uiLanguages,currentTheme,tr,setLanguage,setTheme,openSettings,openBridgeSettings,closeSettings,goFromSettings,openSettingsMemory,openSettingsDataCenter,view,showToast,startupPanel,introT,introWelcomeFeatures,startupChanges,settingsReleaseHighlights,introChangeLabel,introChangeSummary,dismissStartup,openStartupChangelog,latestChangelog,kpiMedal:medal,changelogAll,moduleLabels,clModule,clKind,clModuleOptions,clFiltered,clTotal,clActiveFilter,clIsOpen,clToggle,clReset,clWord,clLabel,clChip,clPreview,clPreviewSide,clText,clHeading,clType,clCounts,isChangelogEntryNew,hasUnreadChangelog,unreadChangelogCount,
rsView,rsBasesOpen,mpView,mpLocationPrefixes,MP_LOCATION_PREFIXES,mpToggleLocationPrefix,scalanieState,SCALANIE_SHELF_OPTIONS,SCALANIE_ABC_OPTIONS,scalanieNeedEan,scalanieCanRun,scalanieRun,scalanieVisibleResults,scalanieDescriptionActiveCount,scalanieDescriptionVariants,scalanieDescriptionSelectAll,scalanieDescriptionToggle,scalaniePreVariants,scalaniePreSelectAll,scalaniePreToggle,scalaniePreExclude,scalaniePreRemove,scalaniePreClear,scalanieManualToggle,scalanieManualToggleAll,scalanieDescriptionExclude,scalanieDescriptionUndo,scalanieDescriptionClear,scalanieExportCSV,scalanieCopyClipboard,scalanieReset,
scalanieTab,konsolidacja,konsolidacjaRun,konsolidacjaReset,konsolidacjaClearResult,konsolidacjaCopyEan,konsolidacjaToggle,konsolidacjaSelCount,konsolidacjaIsAllSel,konsolidacjaSelAll,konsolidacjaCopyCard,konsolidacjaIsStarted,konsolidacjaSetStarted,
kpiTab,kpiStatsTab,kpiTopCountNorm,kpiTopCountItems,KPI_PROCESSES,kpiStatsView,kpiHasAnyReport,kpiStatsListLimit,kpiStatsGroupLabel,kpiAudit,kpiScalanie,kpiRozk,kpiNv,KPI_TABS,kpiTabLabel,kpiTabLoaded,kpiBasesOpen,kpiDec,kpiNadwe,kpiVas,kpiDecNormThreshold,kpiNadweNormThreshold,kpiVasNormThreshold,kpiOnDecFile,kpiOnDecDrop,kpiResetDec,kpiStatsDec,kpiDecTopByNorm,kpiDecTopByItems,kpiDecPeriod,kpiHasNadweSelection,kpiNadweFilterActive,kpiIsAllNadweShiftsActive,kpiAvailableNadweShifts,kpiClearNadweSelection,kpiToggleNadweShift,kpiSelectAllNadweShifts,kpiNadweFilteredByGroup,kpiNadweActiveGroupSummary,kpiNadweFiltered,kpiIsNadweBelow,kpiExportNadwe,kpiHasVasSelection,kpiVasFilterActive,kpiIsAllVasShiftsActive,kpiAvailableVasShifts,kpiClearVasSelection,kpiToggleVasShift,kpiSelectAllVasShifts,kpiVasFilteredByGroup,kpiVasActiveGroupSummary,kpiVasFiltered,kpiIsVasBelow,kpiExportVas,kpiHasDecSelection,kpiDecFilterActive,kpiIsAllDecShiftsActive,kpiAvailableDecShifts,kpiClearDecSelection,kpiToggleDecShift,kpiSelectAllDecShifts,kpiDecFilteredByGroup,kpiDecActiveGroupSummary,kpiDecFiltered,kpiIsDecBelow,kpiExportDec,
kpiNormThreshold,kpiScalanieNormThreshold,kpiRozkNormThreshold,kpiNvNormThreshold,
kpiHasSelection,kpiHasScalanieSelection,kpiHasRozkSelection,kpiHasNvSelection,
kpiIsAllGroupsActive,kpiIsAllScalanieGroupsActive,kpiIsAllRozkGroupsActive,kpiIsAllNvGroupsActive,
kpiIsAllShiftsActive,kpiIsAllScalanieShiftsActive,kpiIsAllRozkShiftsActive,kpiIsAllNvShiftsActive,
kpiAvailableGroups,kpiAvailableScalanieGroups,kpiAvailableRozkGroups,kpiAvailableNvGroups,
kpiAvailableShifts,kpiAvailableScalanieShifts,kpiAvailableRozkShifts,kpiAvailableNvShifts,
kpiAuditFilteredByGroup,kpiScalanieFilteredByGroup,kpiRozkFilteredByGroup,kpiNvFilteredByGroup,
kpiAuditActiveGroupSummary,kpiScalanieActiveGroupSummary,kpiRozkActiveGroupSummary,kpiNvActiveGroupSummary,
kpiStatsAudit,kpiStatsScalanie,kpiStatsRozk,kpiStatsNv,kpiStatsNadwe,kpiStatsVas,
kpiTopByNorm,kpiTopByItems,kpiScalanieTopByNorm,kpiScalanieTopByItems,kpiRozkTopByNorm,kpiRozkTopByItems,
kpiNadweTopByNorm,kpiNadweTopByItems,kpiVasTopByNorm,kpiVasTopByItems,
kpiAuditFiltered,kpiScalanieFiltered,kpiRozkFiltered,kpiNvFiltered,kpiNvReportRows,kpiNvCanExport,
kpiIsBelow,kpiIsScalanieBelow,kpiIsRozkBelow,kpiIsNvBelow,
kpiGroupByKey,kpiStatusFilters,kpiSortOptions,
kpiToggleGroup,kpiSelectAllGroups,kpiToggleShift,kpiSelectAllShifts,kpiClearSelection,
kpiToggleScalanieGroup,kpiSelectAllScalanieGroups,kpiToggleScalanieShift,kpiSelectAllScalanieShifts,kpiClearScalanieSelection,
kpiToggleRozkGroup,kpiToggleRozkRodzaj,kpiSelectAllRozkRodzaje,kpiIsAllRozkRodzajeActive,kpiRozkRodzajCounts,kpiRozkRodzajKeys,kpiSelectAllRozkGroups,kpiToggleRozkShift,kpiSelectAllRozkShifts,kpiClearRozkSelection,
kpiToggleNvGroup,kpiSelectAllNvGroups,kpiToggleNvShift,kpiSelectAllNvShifts,kpiClearNvSelection,
kpiOnAuditFile,kpiOnAuditDrop,kpiResetAudit,kpiExportAudit,
kpiOnScalanieFile,kpiOnScalanieDrop,kpiResetScalanie,kpiExportScalanie,
kpiOnRozkFile,kpiOnRozkDrop,kpiResetRozk,kpiExportRozk,
kpiOnNvFile,kpiOnNvDrop,kpiResetNv,kpiExportNv,kpiNvColorFor,kpiNvCellStyle,
kpiAnyLoaded,kpiCanGlobalExport,kpiReportDate,kpiExportGlobalXlsx,kpiPrintGlobalReport,
mpScannerInput,mpScannerLookup,mpScannerResult,mpScannerCameraOpen,mpScannerCameraBusy,mpScannerError,mpScannerSearch,mpScannerCopy,mpScannerStart,mpScannerStop,
toteStatsOpen,toteMp,toteRs,toteOptions,toteFilters,toteResults,toteStats,toteSearched,toteCanSearch,
toteStatsMp,toteStatsRs,toteMpLoaded,toteRsLoaded,
toteOnMpFile,toteOnRsFile,toteOnMpDrop,toteOnRsDrop,toteResetMp,toteResetRs,
toteRunSearch,toteExportExcel,toteToggleAll,toteAllChecked,
toteManualText,toteManualResults,toteManualMissing,toteManualFiltered,toteManualSearched,toteManualStats,totePickStrategy,toteManualToteType,toteManualMultiTote,
toteManualEanCount,toteCanManualSearch,toteRunManualSearch,toteExportManualExcel,toteCopyManualToClipboard,
rsScalGeek,rsScalGeekSort,rsScalGeekSortDirection,rsScalGeekSetSort,rsScalGeekRun,rsScalGeekRows,rsScalGeekStats,rsScalGeekPaged,rsScalGeekPages,rsScalGeekPage,rsScalGeekThreshold,rsScalGeekMaxFilter,rsScalGeekToggle,rsScalGeekSelectVisible,rsScalGeekExport,rsScalGeekCopy,
audytTab,mpAuditBrand,mpAuditMohitoTypes,mpAuditToggleMohitoType,kreseczkiReturnTab,openKreseczkiFromMp,closeKreseczki,audyt,audytOnFile,audytOnDrop,audytReset,audytRunAnalysis,audytExportExcel,audytCopyToClipboard,audytCopyKpiValues,
formatka59,formatka59RunAnalysis,formatka59CopyToClipboard,
mdt,mdtOnFile,mdtOnDrop,mdtReset,mdtRunAnalysis,mdtExportCSV,
mdtFilteredPolki11,mdtFilteredAllSelected,mdtToggleLoc,mdtSelectAll11,mdtClearSelected11,mdtCopySelectedLoc,mdtCopyKpiValues,mdtNum,
stock,stockOnFile,stockOnDrop,stockReset,stockStats,stockPeriodsGrouped,stockTogglePeriod,stockClearPeriods,stockGenerate,stockFilteredLoc,stockAllLocSelected,stockToggleLoc,stockSelectAllLoc,stockCopySelectedLoc,
przestoje,przestojeOnFile,przestojeOnDrop,przestojeReset,przestojeReport,fmtPrzestoj,fmtDateTime,przestojColor,
kreseczki,kreseczkiGenerate,kreseczkiClear,kreseczkiSaveSvg,kreseczkiSavePng,kreseczkiPrint,artltt,artlttPreview,artlttRun,artlttClear,artlttDownload,artlttDownloadAll,geek,geekRetMode,geekListOptions,geekSelCount,geekT1,geekSelectAll,geekGroups,geekFilterNote,geekOpSelectAll,geekOpOptions,geekOpSelCount,geekGroupsFiltered,geekPct,geekOnFile,geekOnDrop,geekReset,geekCopyT1,geekCopyT1Values,geekCopyT2,geekCopyGroup,geekCopyList,
kpiAuditFilterActive,kpiScalanieFilterActive,kpiRozkFilterActive,kpiNvFilterActive,mrSaved,mrSavedList,mrSavedTitle,mrClearAllSaved,mrRestore,mrRestoreStats,mrRestoreActive,mrRestoreText,mrRestoreStatus,mrRestorePercent,mrMobileText,mrMobileCanRestore,mrRestoreOneMobile,mrManualRestore,mrMemoryItems,mrMemoryBytes,mrMemorySize,mrMemoryDate,mrMemoryRemove,pracownicyFmtDate,pracownicy,pracownicyMohito,anyPracownicyLoaded,pracownicyMohitoOnFile,pracownicyMohitoOnDrop,pracownicyMohitoReset,pracownicySetPeriod,pracownicyOnFile,pracownicyOnDrop,pracownicyReset,employeeSearch,employeeMatches,employeeRoster,employeeTraining,employeeCurrentRows,employeeCurrent,employeeSelected,employeeProfile,employeeProfileTab,employeeProfileFields,employeeFilter,employeeFilteredTraining,employeeTrainingMinutes,employeeResignations,employeeTrainerName,employeeCalendarMonth,employeeSchedule,employeeCalendarLegend,employeeProcessUsesCloud,employeeProcessCloudState,employeeProcessCloudMessage,employeeProcessRefresh,employeeProcessDay,employeeProcessIntervals,employeeProcessSelectedDay,employeeProcessNearby,employeeProcessCalendarDays,employeeProcessCalendarLabels,employeeProcessShiftGroups,employeeProcessBrowseIndex,employeeProcessBrowseItems,employeeProcessBrowse,employeeProcessFocus,employeeProcessGoDay,employeeProcessToday,employeeProcessDayMove,employeeOpen,employeeClose,employeeOnTrainingFile,employeeClearTraining,eDate,eTime,eDuration,eText,eMsg,obsada,obsadaPlan,obsadaHistoryAll,obsadaHistoryReconciliationVisible,obsadaHistoryFocus,obsadaHistoryGoToDiscrepancy,obsadaHistoryMonths,obsadaHistoryEmployees,obsadaHistoryProcesses,obsadaHistoryReport,obsadaHistoryTable,obsadaHistoryDisplayProcess,obsadaHistoryImportedProcessHours,obsadaHistoryPlanProcessHours,obsadaHistoryVerifiedProcessHours,obsadaHistoryPercent,obsadaTeam,obsadaTeamCandidates,obsadaTeamSummary,obsadaTeamReconciliationVisible,obsadaTeamSelectTemplate,obsadaTeamRemoveTemplate,obsadaTeamClear,obsadaTeamDayStatus,obsadaTeamToggle,obsadaTeamPreset,obsadaTeamMovePeriod,obsadaTeamPeriodLabel,obsadaTeamAddShift,obsadaTeamOpenEmployee,obsadaHistoryOptions,obsadaHistoryRowKey,obsadaHistorySelect,obsadaHistoryManage,obsadaHistoryManageSelected,obsadaBridge,obsadaBridgeRefresh,obsadaManualSyncFile,obsadaBridgeCheck,obsadaBridgeSaveSource,obsadaBridgeClearSource,obsadaBridgeChooseFolder,documentOpenReportsFolder,obsadaBridgePermissionOpen,kpiAttrOpts,kpiToggleAttr,kpiClearAttr,kpiToggleBrand,kpiBrandOptions,kpiIdentity,pracownicyKpiLookup};
}}).component('mr-obsada-date',window.MRObsadaControls.date).component('mr-obsada-select',window.MRObsadaControls.select).component('mr-personal-picker',window.MRPersonal.picker).component('mr-hub-signature',window.MRHubSignature?.component||{template:'<h1 id="wordmark-stage" aria-label="Mr. Robot">Mr. Robot</h1>'}).mount('#app');

