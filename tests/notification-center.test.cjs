const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../js/obsada-activity.js');
const {create,createPopup,groupDetailRows}=require('../js/notification-center.js');
function fixture(){let t=Date.parse('2026-12-29T20:00:00Z'),id='a',allowed=true,shown=true,calls=0,rows=[],err=null;const mem=new Map(),newEvents=[];
 const client={rpc:async()=>{calls++;return {data:{events:rows},error:err}}};
 const box=create({onNew:events=>newEvents.push(events),profile:()=>id?'cloud:'+id:'',cloudId:()=>id,eligible:()=>allowed,visible:()=>shown,now:()=>t,storage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},connect:async()=>({client,id})});
 return {box,client,mem,newEvents,rows:v=>rows=v,tick:(ms=120001)=>t+=ms,id:v=>id=v,allowed:v=>allowed=v,shown:v=>shown=v,err:v=>err=v,calls:()=>calls};
}
const row=(revision,actor_id='b')=>({revision,actor_id,author:'Colleague',published_at:'2026-12-29T19:00:00Z',summary:{v:1,counts:{changed:1,added:0,removed:0},rows:[{login:'PRIVATE',type:'changed'}],other:[]}});
test('recent activity starts quietly, new colleague activity unread, no own activity or private row payload',async()=>{
 const f=fixture();f.rows([row(4),row(3,'a')]);await f.box.refresh();assert.equal(f.box.unread(),0);assert.equal(f.box.events().length,1);assert.equal(f.box.events()[0].summary.rows,undefined);
 f.rows([row(6),row(5,'a'),row(4)]);f.tick();await f.box.refresh();assert.equal(f.box.unread(),1);assert.equal(f.box.events().length,2);
 f.box.mark('obsada:6');assert.equal(f.box.unread(),0);assert.ok([...f.mem.values()].every(s=>!s.includes('Colleague')&&!s.includes('PRIVATE')));
 f.id('b');f.box.sync();assert.equal(f.box.events().length,0);assert.equal(f.box.s.read.length,0);
});
test('throttled, visible, authorized only, denies cached activity and rejects late responses',async()=>{
 const f=fixture();f.rows([row(2)]);await f.box.refresh();await f.box.refresh(true);assert.equal(f.calls(),1);
 f.tick();f.shown(false);await f.box.refresh();assert.equal(f.calls(),1);f.shown(true);f.allowed(false);await f.box.refresh();assert.equal(f.calls(),1);
 f.allowed(true);let resolve;f.client.rpc=()=>new Promise(r=>resolve=r);const old=f.box.refresh();await Promise.resolve();f.id('other');f.box.sync();resolve({data:{events:[row(10)]}});await old;assert.equal(f.box.events().length,0);
});
test('local notifications deduplicate, mark all read, profile read markers persist independently',()=>{
 const f=fixture();f.box.put({id:'bridge:update:1',source:'bridge'});f.box.put({id:'bridge:update:1',source:'bridge'});assert.equal(f.box.unread(),1);f.box.markAll();assert.equal(f.box.unread(),0);f.id('b');f.box.sync();f.box.put({id:'bridge:update:1',source:'bridge'});assert.equal(f.box.unread(),1);f.id('a');f.box.sync();f.box.put({id:'bridge:update:1',source:'bridge'});assert.equal(f.box.unread(),0);
});
test('global panel compiles, analysis subnavigation preserves history and full journal stays in database actions',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
 const panel=html.slice(html.indexOf('<!-- MR-NOTIFICATION-CENTER -->'),html.indexOf('<!-- /MR-NOTIFICATION-CENTER -->'));
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../js/vue.global.js'),'utf8'),ctx);assert.equal(typeof ctx.Vue.compile(panel),'function');
 const nav=html.slice(html.indexOf('<nav v-if="obsadaCloud.status'),html.indexOf('</nav>',html.indexOf('<nav v-if="obsadaCloud.status')));
 assert.ok(!nav.includes("obsada.state.tab='history'"));assert.ok(!nav.includes('openObsadaActivity()'));assert.ok(nav.includes("['intelligence','history']"));
 assert.ok(html.includes('mr-obs-analysis-nav'));assert.ok(html.includes('@click="obsada.state.tab=\'history\'"'));assert.ok(html.includes('mr-obs-db-actions">\n    <button v-if="personal.cloud?.selected" id="mr-activity-trigger"'));
 for(const url of ['js/notification-center.js?v=4.2.1-notification-typed','css/notification-center.css?v=4.2.1-notification-typed','js/bridge-setup.js?v=4.2.0-inbox1']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
});
test('denied RPC clears remote feed and local system notifications stay independent',async()=>{
 const f=fixture();f.rows([row(1)]);await f.box.refresh();assert.equal(f.box.events().length,1);f.box.put({id:'local:1',source:'release'});
 f.tick();f.err({code:'42501'});await f.box.refresh();assert.equal(f.box.s.error,'denied');assert.equal(f.box.s.remote.length,0);assert.equal(f.box.events().length,1);
});

test('notification cards retain intrinsic height; only the list scrolls in the constrained panel',()=>{
 const css=fs.readFileSync(require.resolve('../css/notification-center.css'),'utf8');
 for(const cls of ['head','tabs','day','item','footer'])assert.match(css,new RegExp('\\.mr-notification-'+cls+'\\{[^}]*flex:0 0 auto'));
 assert.match(css,/\.mr-notification-scroll\{[^}]*flex:1 1 auto;overflow-y:auto;overflow-x:hidden;min-height:0/);
 assert.match(css,/\.mr-notification-event\{[^}]*height:auto;min-width:0;min-height:0;[^}]*white-space:normal/);
});
test('popups only for newer colleague events, not first refresh, own writes or repeat refresh',async()=>{
 const f=fixture();f.rows([row(4),row(3,'a')]);await f.box.refresh();assert.equal(f.newEvents.length,0);
 f.rows([row(8),row(7),row(6,'a'),row(4)]);f.tick();await f.box.refresh();assert.equal(f.newEvents.length,1);assert.deepEqual(f.newEvents[0].map(x=>x.revision),[8,7]);
 f.tick();await f.box.refresh();assert.equal(f.newEvents.length,1);
});
test('selected event is fetched lazily by revision, no adjacent event fallback, cancellation on identity change',async()=>{
 const f=fixture();f.rows([row(8),row(7)]);await f.box.refresh();
 assert.equal(f.box.s.detail.data,null);assert.equal(f.box.s.remote[1].summary.rows,undefined);
 let args;f.client.rpc=async(name,q)=>{args=q;return {data:{events:[row(7),row(6)]}}};
 const selected=f.box.s.remote[1];assert.equal(await f.box.openDetail(selected),true);
 assert.equal(args.p_before,8);assert.equal(args.p_since,null);assert.equal(f.box.s.detail.data.revision,7);assert.equal(f.box.s.detail.data.summary.rows[0].login,'PRIVATE');assert.ok(f.box.isRead(selected));
 f.box.closeDetail();assert.equal(f.box.s.detail.data,null);
 f.client.rpc=async()=>({data:{events:[row(6)]}});assert.equal(await f.box.openDetail(selected),false);assert.equal(f.box.s.detail.error,'missing');assert.equal(f.box.s.detail.data,null);
 let resolve;f.client.rpc=()=>new Promise(r=>resolve=r);const old=f.box.openDetail(selected);await Promise.resolve();f.id('other');f.box.sync();resolve({data:{events:[row(7)]}});await old;assert.equal(f.box.s.detail.data,null);assert.equal(f.box.s.detail.event,null);
});
test('popup groups bursts, pauses timeout, resumes remaining duration, dismiss never marks read',()=>{
 let time=0,timer=null,delay=0;const popup=createPopup({now:()=>time,setTimer:(fn,ms)=>{timer=fn;delay=ms;return 1},clearTimer:()=>{timer=null}});
 popup.offer([{id:'a'},{id:'b'}]);assert.equal(popup.s.event.id,'a');assert.equal(popup.s.extra,1);assert.equal(delay,6000);
 time=2000;popup.pause();assert.equal(timer,null);popup.offer([{id:'c'}]);assert.equal(popup.s.extra,2);assert.equal(popup.s.event.id,'a');
 time=8000;popup.resume();assert.equal(delay,4000);timer();assert.equal(popup.s.event,null);assert.equal(popup.s.extra,0);
});
test('clicking inbox item or popup opens detail, never navigates the working module',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),app=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
 const block=app.slice(app.indexOf('function openNotification(n){'),app.indexOf('function backToNotifications()'));
 assert.ok(block.includes('notifications.openDetail(n)'));assert.ok(!block.includes('view.value='));assert.ok(!block.includes('openNotificationHistory()'));
 assert.ok(html.includes('@click="openNotification(notificationPopup.s.event)"'));assert.ok(html.includes('@click="openNotification(n)"'));assert.ok(html.includes('notifications.s.detail.data.summary.rows'));assert.ok(html.includes('@click="openNotificationTarget(notifications.s.detail.event)"'));
});
test('compact details merge only contiguous matching assignments, preserve date/employee/process/type and overnight ranges',()=>{
 const base={login:'PD',day:'2026-12-30',shift:'14-22',type:'changed',before:'VAS',after:'METKI'};
 const eight=Array.from({length:8},(_,slot)=>({...base,slot}));const compact=groupDetailRows(eight);
 assert.equal(compact.length,1);assert.equal(compact[0].range,'14:00–22:00');assert.equal(compact[0].dayLabel,'30.12.2026');assert.equal(compact[0].endSlot,7);
 const rows=[{...base,slot:2},{...base,slot:0},{...base,slot:1,after:'OTHER'},{...base,slot:3},{...base,slot:4,login:'OTHER'},{...base,slot:4,day:'2026-12-31'},{...base,slot:4,type:'added'},{...base,slot:4,shift:'16-02'}];
 const split=groupDetailRows(rows);assert.deepEqual(split.map(r=>r.range),['16:00–18:00','14:00–15:00','15:00–16:00','18:00–19:00','18:00–19:00','18:00–19:00','20:00–21:00']);
 assert.equal(groupDetailRows([{...base,shift:'22-06',slot:1},{...base,shift:'22-06',slot:2}])[0].range,'23:00–01:00');
 assert.equal(groupDetailRows([{...base,slot:null},{...base,slot:null}]).length,2);
 assert.equal(rows.length,8);
});
test('application feedback routes to the inbox, is private, deduplicated briefly and opens directly',async()=>{
 const f=fixture();
 const success=f.box.notify('Skopiowano do schowka',{module:'kpi',level:'success',code:'COPIED'});
 assert.equal(success.severity,'success');assert.equal(success.module,'kpi');
 const error=f.box.notify('Не удалось загрузить файл',{module:'obsada',level:'error',code:'FILE_READ'});
 assert.equal(error.severity,'error');assert.equal(f.box.unread(),2);
 assert.equal(f.box.notify('Не удалось загрузить файл',{module:'obsada',level:'error',code:'FILE_READ'}).id,error.id);
 assert.equal(f.box.unread(),2);assert.equal(f.newEvents.length,2);
 assert.equal(await f.box.openDetail(error),true);assert.equal(f.box.s.detail.event.message,'Не удалось загрузить файл');assert.equal(f.calls(),0);
 assert.equal(f.box.unread(),1);assert.ok([...f.mem.values()].every(s=>!s.includes('загрузить')&&!s.includes('schowka')));
 f.tick(6000);assert.notEqual(f.box.notify('Не удалось загрузить файл',{module:'obsada',level:'error',code:'FILE_READ'}).id,error.id);
 f.id('new');f.box.sync();assert.equal(f.box.events().length,0);assert.equal(f.box.s.detail.event,null);
 f.id('');f.box.sync();assert.equal(f.box.notify('No active profile'),null);
});
test('multilingual classification, explicit overrides and error popup priority',()=>{
 const {severity}=require('../js/notification-center.js');
 for(const text of ['Błąd czytania pliku','Ошибка загрузки','Failed to import','Не вдалося зберегти'])assert.equal(severity(text),'info');assert.equal(severity('any','error'),'error');
 for(const text of ['Wybierz okres','Выбери файл','Choose a file','Оберіть файл'])assert.equal(severity(text),'info');assert.equal(severity('any','warning'),'warning');
 for(const text of ['Skopiowano','Сохранено','Downloaded','Збережено'])assert.equal(severity(text),'info');assert.equal(severity('any','success'),'success');
 assert.equal(severity('Progress'),'info');assert.equal(severity('Saved','error'),'error');
 let duration;const pop=createPopup({setTimer:(fn,ms)=>{duration=ms;return 1},clearTimer:()=>{}});
 pop.offer([{id:'ok',severity:'success'}]);
 pop.offer([{id:'error',severity:'error'}]);assert.equal(pop.s.event.id,'error');assert.equal(pop.s.extra,1);assert.equal(duration,10000);
 pop.offer([{id:'info',severity:'info'}]);assert.equal(pop.s.event.id,'error');assert.equal(pop.s.extra,2);
});
test('global legacy feedback uses center, old bottom toast removed, contextual validation preserved',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),app=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
 assert.doesNotMatch(html,/v-if="toast"|class="mr-app-toast/);
 assert.match(app,/function showToast\(msg,level,code,report\)\{return appNoticeSink/);
 assert.match(app,/notifications\.notify\(tr\(original\)/);
 assert.match(html,/personal\.cloud\.error/);assert.match(html,/obsadaPlan\.state\.error/);
 assert.match(html,/mr-notification-app-body/);assert.match(html,/notificationSeverity\(n\)/);
 assert.match(app,/watchAppFeedback\(\(\)=>obsadaBridge\.error/);
});
test('catalog explains real Obsada, Bridge, Excel and account errors in four languages; unknown stays unknown',()=>{
 const c=require('../js/notification-catalog.js');
 for(const code of ['TEAM_ROSTER_CONFLICT','LOCAL_CHANGED_REPREVIEW_FILE','INVALID_LOCAL_RECORD','OBSADA_ACCESS_DENIED','PRINT_POPUP_BLOCKED','BRIDGE_NOT_RESPONDING','RS_SHEET_NOT_FOUND','badCode','invalid','rate','offline','BACKUP_UNSYNCED_CHANGES']){
  const diagnostic=c.diagnose(code,'error',code);
  assert.notEqual(diagnostic.key,'UNKNOWN');assert.equal(diagnostic.technical,code);
  for(const lang of ['pl','ru','en','uk']){const d=c.describe({diagnostic},lang);assert.ok(d.title.length>2&&d.cause.length>10&&d.action.length>10);}
 }
 assert.equal(c.diagnose('Błąd czytania pliku','error','FILE_READ').key,'FILE_READ');
 assert.equal(c.diagnose('AUDYT GEEK: brak wymaganych kolumn','error','COLUMNS').key,'COLUMNS');
 assert.equal(c.diagnose('WEIRD_PRIVATE_CODE','error','WEIRD_PRIVATE_CODE').key,'UNKNOWN');
 assert.equal(c.diagnose('WEIRD_PRIVATE_CODE','error','WEIRD_PRIVATE_CODE').technical,'');
});
test('local history survives reload for 7 days, never persists raw message or unknown code, no cross-profile leakage',()=>{
 const f=fixture();const privateMessage='Błąd czytania pliku employee PRIVATE_PERSON';
 const e=f.box.notify(privateMessage,{module:'kpi',level:'error',code:'FILE_READ'});assert.equal(e.severity,'error');
 f.box.notify(privateMessage,{module:'kpi',level:'error',code:'FILE_READ'});assert.equal(f.box.events()[0].repeat,2);
 f.box.mark(e.id);
 assert.ok([...f.mem.values()].every(s=>!s.includes('PRIVATE_PERSON')&&!s.includes('PRIVATE_TOKEN')&&!s.includes('Błąd czytania')));
 f.id('b');f.box.sync();assert.equal(f.box.events().length,0);
 f.id('a');f.box.sync();const restored=f.box.events()[0];assert.equal(restored.id,e.id);assert.equal(restored.message,undefined);assert.equal(restored.diagnostic.key,'FILE_READ');assert.equal(restored.restored,true);assert.ok(f.box.isRead(restored));
 f.tick(8*86400000);assert.equal(f.box.events().length,0);
});
test('search, category and clear read operate locally and do not remove unread activity or contact the server',async()=>{
 const f=fixture();f.rows([row(4)]);await f.box.refresh();f.rows([row(5),row(4)]);f.tick();await f.box.refresh();
 const error=f.box.notify('Błąd czytania pliku',{module:'kpi',level:'error',code:'FILE_READ'});const success=f.box.notify('Skopiowano',{module:'rs',level:'success',code:'COPIED'});
 f.box.s.category='error';assert.deepEqual(f.box.filtered().map(e=>e.id),[error.id]);
 f.box.s.category='team';assert.equal(f.box.filtered().length,2);
 f.box.s.category='all';f.box.s.query='kpi';assert.deepEqual(f.box.filtered(e=>e.module).map(e=>e.id),[error.id]);
 f.box.s.query='';f.box.mark(success.id);const before=f.calls();assert.equal(f.box.dismissRead(),2);assert.equal(f.calls(),before);
 assert.deepEqual(f.box.events().map(e=>e.id).sort(),[error.id,'obsada:5'].sort());
 f.id('other');f.box.sync();f.id('a');f.box.sync();assert.equal(f.box.events().length,1);assert.equal(f.box.events()[0].id,error.id);
});
test('system history retains safe revision and release metadata without raw payload and does not replay banners',()=>{
 const f=fixture();f.box.put({id:'sync:error:41',source:'sync',kind:'syncError',revision:41,message:'PRIVATE_TOKEN'});f.box.put({id:'release:4.2.1',source:'release',kind:'release',version:'4.2.1'});
 assert.ok([...f.mem.values()].every(s=>!s.includes('PRIVATE_TOKEN')));
 const offered=f.newEvents.length;f.id('b');f.box.sync();assert.equal(f.box.events().length,0);f.id('a');f.box.sync();
 assert.ok(f.box.events().some(e=>e.source==='sync'&&e.revision===41));assert.ok(f.box.events().some(e=>e.version==='4.2.1'));
 assert.equal(f.newEvents.length,offered);
});
test('notification center has no duplicate full Obsada journal entry; full journal stays in Obsada, individual events still open without navigation',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),app=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
 const center=html.slice(html.indexOf('<!-- MR-NOTIFICATION-CENTER -->'),html.indexOf('<!-- /MR-NOTIFICATION-CENTER -->'));
 assert.doesNotMatch(center,/openNotificationHistory/);assert.doesNotMatch(app,/function openNotificationHistory/);
 assert.equal(html.split('@click="openObsadaActivity()"').length-1,1);
 assert.ok(center.includes('@click="openNotification(n)"'));
});

test('audit discrepancies never become application errors; report details are compact and session-only',()=>{
 const f=fixture(),c=require('../js/notification-catalog.js');
 const metrics={totes:178,incorrect:5,discrepancyRate:5/178*100};
 for(const text of ['AUDYT GEEK: тотов 178, ошибочных 5 (2.81%)','AUDYT GEEK: 178 totów, błędne: 5','AUDYT GEEK: 178 totes, 5 errors','AUDYT GEEK: тотів 178, помилок 5']){
  const e=f.box.notify(text,{module:'rs',level:'success',code:'ANALYZED',report:{target:'rs-geek',name:'AUDYT GEEK',file:'PRIVATE.xlsx',metrics}});
  assert.equal(e.severity,'success');assert.equal(e.diagnostic.key,'ANALYZED');assert.deepEqual(e.report.metrics,metrics);
  assert.equal(c.diagnose(text,'info').key,'INFO');
 }
 const err=f.box.notify('AUDYT GEEK: brak wymaganych kolumn',{module:'rs',level:'error',code:'COLUMNS'});assert.equal(err.severity,'error');assert.equal(err.diagnostic.key,'COLUMNS');
 assert.ok([...f.mem.values()].every(s=>!s.includes('PRIVATE.xlsx')&&!s.includes('incorrect')&&!s.includes('178')));
 f.id('b');f.box.sync();f.id('a');f.box.sync();const restored=f.box.events().find(e=>e.diagnostic?.key==='ANALYZED');assert.equal(restored.target,'rs-geek');assert.equal(restored.report,undefined);
});
test('report success helper passes explicit type, and success details never show technical copy section',()=>{
 const app=fs.readFileSync(require.resolve('../js/app.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.match(app,/showToast\(msg,'success',report\?\.operation\|\|'IMPORTED',report\)/);
 assert.match(app,/operation:'ANALYZED',metrics:\{totes:t1\.przeliczone,incorrect:t1\.bledne,discrepancyRate:t1\.odsetek/);
 assert.match(app,/function notificationHasExplanation\(n\)\{return n.source!=='obsada'&&\['error','warning'\]/);
 assert.match(html,/notificationReportMetrics\(notifications.s.detail.event\)/);
});
