const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/personal.js'),'utf8');
const delay=()=>new Promise(r=>setTimeout(r,10));
let list=[],failWrites=false,failOpen=false,events=[];
function fixture(snapshot=new Map()){
 const root={dataset:{theme:'light'},classList:{toggle(){}}};const app={inert:false};let lang='pl';
 const database={objectStoreNames:{contains:()=>true},close(){},transaction(){
  const tx={objectStore:()=>({get(){const req={};setTimeout(()=>{req.result=structuredClone(list);req.onsuccess?.()},0);return req},put(v){setTimeout(()=>{if(failWrites){tx.error=Error('fail');tx.onerror?.()}else{list=structuredClone(v);tx.oncomplete?.()}},0)}})};return tx;
 }};
 const doc={documentElement:root,getElementById:id=>id==='app'?app:null,querySelector:()=>null,addEventListener(){}};
 const language={value:lang};const notices=[];
 const sessionStorage={getItem:k=>snapshot.get(k)||null,setItem:(k,v)=>snapshot.set(k,String(v)),removeItem:k=>snapshot.delete(k)};
 const window={sessionStorage,indexedDB:{open(){const req={result:database};setTimeout(()=>failOpen?req.onerror?.():req.onsuccess?.(),0);return req}},MRI18N:{get language(){return lang},set(v){lang=v;language.value=v}},MRTheme:{set(v){root.dataset.theme=v}},crypto:{randomUUID:()=>require('node:crypto').randomUUID()},dispatchEvent:e=>events.push(e.type)};
 const ctx={window,document:doc,console,setTimeout,clearTimeout,Event:class{constructor(type){this.type=type}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const p=window.MRPersonal.create({reactive:x=>x,watch:(get,fn)=>fn(get()),nextTick:async()=>{},language,onNotice:x=>notices.push(x)});
 return {p,window,root,notices,snapshot};
}
(async()=>{
 let f=fixture();await delay();assert.equal(f.p.gate,'welcome');
 assert.equal(f.p.entryLanguage,'pl');
 for(const code of ['ru','uk','en','pl']){f.p.selectEntryLanguage(code);assert.equal(f.p.entryLanguage,code);assert.equal(f.window.MRI18N.language,code)}
 f.p.selectEntryLanguage('invalid');assert.equal(f.p.entryLanguage,'pl');
 f.p.selectEntryLanguage('en');f.p.start();assert.equal(f.p.draft.lang,'en');f.p.cancel();assert.equal(f.p.entryLanguage,'en');
 f.p.selectEntryLanguage('uk');f.p.guest();assert.equal(f.window.MRI18N.language,'uk');assert.equal(list.length,0);
 const guestRefresh=fixture(f.snapshot);await delay();assert.equal(guestRefresh.p.gate,'');assert.equal(guestRefresh.window.MRPersonal.activeName(),'');
 const freshGuest=fixture();await delay();assert.equal(freshGuest.p.gate,'welcome');
 f.p.choose();f.p.selectEntryLanguage('pl');
 f.p.start();f.p.draft.name='Raman';f.p.draft.surname='Horki';f.p.draft.role='senior';f.p.selectPreset('character-4');f.p.next();assert.equal(f.p.gate,'appearance');f.p.selectTheme('dark');f.p.selectLanguage('ru');await f.p.save();assert.equal(f.p.gate,'');assert.equal(f.window.MRPersonal.activeName(),'Raman');assert.equal(list.length,1);assert.equal(list[0].theme,'dark');
 f.p.preference('theme','evergreen');await delay();assert.equal(list[0].theme,'evergreen');
 const first=list[0].id;
 const firstRefresh=fixture(f.snapshot);await delay();assert.equal(firstRefresh.p.gate,'');assert.equal(firstRefresh.window.MRPersonal.activeName(),'Raman');assert.equal(firstRefresh.root.dataset.theme,'evergreen');assert.equal(firstRefresh.window.MRI18N.language,'ru');
 f.p.choose();f.p.start();f.p.draft.name='Anna';f.p.selectTheme('cashmere');f.p.selectLanguage('en');f.p.next();await f.p.save();assert.equal(list.length,2);assert.equal(f.window.MRPersonal.activeName(),'Anna');
 const secondRefresh=fixture(f.snapshot);await delay();assert.equal(secondRefresh.p.gate,'');assert.equal(secondRefresh.window.MRPersonal.activeName(),'Anna');
 f.p.signOut();assert.equal(f.p.gate,'choose');assert.equal(f.window.MRPersonal.activeName(),'');const signedOutRefresh=fixture(f.snapshot);await delay();assert.equal(signedOutRefresh.p.gate,'choose');assert.equal(signedOutRefresh.window.MRPersonal.activeName(),'');f.p.selectEntryLanguage('uk');assert.equal(f.p.entryLanguage,'uk');assert.equal(list.find(x=>x.id===first).lang,'ru');f.p.guest();assert.equal(f.window.MRI18N.language,'uk');f.p.choose();f.p.enter(first);assert.equal(f.root.dataset.theme,'evergreen');assert.equal(f.window.MRI18N.language,'ru');
 f.p.start(true);f.p.draft.name='Roman';await f.p.save();assert.equal(list.length,2);assert.equal(f.window.MRPersonal.activeName(),'Roman');
 const editRefresh=fixture(f.snapshot);await delay();assert.equal(editRefresh.window.MRPersonal.activeName(),'Roman');assert.equal(editRefresh.p.gate,'');
 const stale=fixture(new Map([['mrrobot-personal-entry-v1','profile:missing']]));await delay();assert.equal(stale.p.gate,'choose');assert.equal(stale.snapshot.has('mrrobot-personal-entry-v1'),false);
 const reopened=fixture();await delay();assert.equal(reopened.p.gate,'choose');assert.equal(reopened.p.profiles.length,2);assert.equal(reopened.window.MRPersonal.activeName(),'');reopened.p.enter(first);assert.equal(reopened.window.MRPersonal.activeName(),'Roman');
 const imported={format:'mrrobot-profile-v1',profile:{name:'Test',role:'not-valid',theme:'ivory',lang:'uk',photo:'data:image/svg+xml;base64,YQ==',preset:'character-2',workData:[1]}};
 await reopened.p.importProfile({size:300,text:async()=>JSON.stringify(imported)});assert.equal(list.length,3);assert.equal(reopened.p.active.name,'Test');assert.equal(reopened.p.active.photo,'');assert.equal(reopened.p.active.role,'');assert.equal('workData' in reopened.p.active,false);const importRefresh=fixture(reopened.snapshot);await delay();assert.equal(importRefresh.p.gate,'');assert.equal(importRefresh.window.MRPersonal.activeName(),'Test');
 failWrites=true;reopened.p.start();reopened.p.draft.name='Unsaved';await reopened.p.save();assert.equal(reopened.p.error,'storageError');assert.equal(list.length,3);assert.notEqual(reopened.p.gate,'');failWrites=false;
 failOpen=true;const unavailable=fixture();await delay();assert.equal(unavailable.p.gate,'welcome');assert.equal(unavailable.p.error,'storageError');unavailable.p.guest();assert.equal(unavailable.p.gate,'');assert.equal(unavailable.window.MRPersonal.activeName(),'');
 const css=fs.readFileSync(path.join(__dirname,'../css/personal.css'),'utf8');
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 assert.match(css,/\.mr-personal-logo \.mr-hub-wordmark-stage\{[^}]*grid-template:minmax\(0,1fr\) \/ minmax\(0,1fr\)/);
 assert.match(css,/\.mr-personal-logo \.mr-hub-wordmark-stage>svg\{[^}]*grid-area:1 \/ 1/);
 assert.match(html,/personal\.gate==='welcome'\|\|personal\.gate==='choose'[\s\S]*?class="mr-personal-entry-language"[^]*?personal\.selectEntryLanguage\(\$event\)/);
 for(const url of ['css/personal.css?v=3.33.1-personal-ui-fix3','js/personal.js?v=3.33.1-personal-fix2','js/changelog.js?v=3.33.1-personal-ui-fix3']){assert.ok(html.includes(url));assert.ok(sw.includes(url))}
 assert.match(css,/\.mr-personal-settings-layout\{[^}]*align-items:stretch/);
 assert.match(css,/\.mr-personal-settings-side\{[^}]*align-self:stretch/);
 assert.match(css,/\.settings-page::before\{[^}]*position:fixed[^}]*pointer-events:none/);
 assert.match(html,/class="mr-personal-side-content"[\s\S]*?class="mr-personal-nav-icon"[\s\S]*?<svg/);
 assert.match(html,/class="mr-personal-settings-main"[\s\S]*?class="mr-settings-titlebar"/);
 const changelog=fs.readFileSync(path.join(__dirname,'../js/changelog.js'),'utf8');
 const releases=vm.runInNewContext(changelog+';CHANGELOG_ALL');
 assert.equal(releases[0].version,'3.33.1');assert.equal(releases[0].changes.length,13);
 for(const entry of releases[0].changes)for(const locale of ['ru','en','uk'])assert.ok(entry.textI18n[locale]);
 console.log('PASS profile creation, startup language (4 locales), F5 profile and guest restoration, fresh window chooser, sign-out restoration, switching, stale identity, individual preferences, editing, import validation and refresh, storage failure, guest fallback, MR.BOT active identity, logo layer CSS, PWA assets and localized changelog');
})().catch(e=>{console.error(e);process.exit(1)});
