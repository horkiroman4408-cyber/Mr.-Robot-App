const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/personal.js'),'utf8');
const delay=()=>new Promise(r=>setTimeout(r,50));
let list=[],failWrites=false,failOpen=false,events=[];
function fixture(snapshot=new Map()){
 const root={dataset:{theme:'light'},classList:{toggle(){}}};const app={inert:false};let lang='pl';
 const database={objectStoreNames:{contains:()=>true},close(){},transaction(){
  const tx={objectStore:()=>({get(){const req={};setTimeout(()=>{req.result=structuredClone(list);req.onsuccess?.()},0);return req},put(v){setTimeout(()=>{if(failWrites){tx.error=Error('fail');tx.onerror?.()}else{list=structuredClone(v);tx.oncomplete?.()}},0)}})};return tx;
 }};
 const doc={documentElement:root,getElementById:id=>id==='app'?app:null,querySelector:()=>null,addEventListener(){}};
 const language={value:lang};const notices=[];
 const sessionStorage={getItem:k=>snapshot.get(k)||null,setItem:(k,v)=>snapshot.set(k,String(v)),removeItem:k=>snapshot.delete(k)};
 const window={confirm:()=>true,sessionStorage,indexedDB:{open(){const req={result:database};setTimeout(()=>failOpen?req.onerror?.():req.onsuccess?.(),0);return req}},MRI18N:{get language(){return lang},set(v){lang=v;language.value=v}},MRTheme:{set(v){root.dataset.theme=v}},crypto:{randomUUID:()=>require('node:crypto').randomUUID()},dispatchEvent:e=>events.push(e.type)};
 const ctx={window,document:doc,console,setTimeout,clearTimeout,Event:class{constructor(type){this.type=type}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const p=window.MRPersonal.create({reactive:x=>x,watch:(get,fn)=>fn(get()),nextTick:async()=>{},language,onNotice:x=>notices.push(x)});
 return {p,window,root,notices,snapshot};
}
(async()=>{
 let f=fixture();await delay();assert.equal(f.p.gate,'welcome');
 assert.equal(f.p.entryLanguage,'pl');
 assert.equal(f.p.options.length,10);assert.ok(f.p.options.every(x=>x.kind==='character'));
 assert.deepEqual(Array.from(f.p.options,x=>x.id),['character-1','character-2','character-5','character-9','character-10','character-3','character-11','character-4','character-7','character-8']);
 for(const id of [...Array.from(f.p.options,x=>x.id),'character-6']) assert.match(f.p.avatarSrc({preset:id}),/^data:image\/webp;base64,/);
 assert.equal(f.window.MRPersonal.normalize({name:'Legacy',preset:'emoji-cool'}).preset,'character-9');
 assert.equal(f.window.MRPersonal.normalize({name:'Legacy',preset:'character-6'}).preset,'character-6');
 assert.equal(new Set(Array.from(f.p.options,x=>f.p.avatarSrc({preset:x.id}))).size,10);
 assert.equal(f.window.MRPersonal.normalize({name:'Legacy',preset:'emoji-smile'}).preset,'character-10');
 assert.equal(f.p.sections.includes('privacy'),false);assert.equal(f.p.sections.includes('data'),true);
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
 // The local editor previews changes immediately, but cancelling restores saved preferences.
 f.p.start(true);assert.equal(f.p.editing,true);f.p.selectPreset('character-5');f.p.selectTheme('titan');f.p.selectLanguage('pl');assert.equal(f.root.dataset.theme,'titan');assert.equal(f.window.MRI18N.language,'pl');assert.equal(f.p.draft.preset,'character-5');f.p.cancel();assert.equal(f.p.gate,'');assert.equal(f.root.dataset.theme,'evergreen');assert.equal(f.window.MRI18N.language,'ru');assert.equal(f.p.active.preset,'character-4');assert.equal(list.find(x=>x.id===first).preset,'character-4');
 f.p.start(true);f.p.draft.name='Roman';await f.p.save();assert.equal(list.length,2);assert.equal(f.window.MRPersonal.activeName(),'Roman');
 const editRefresh=fixture(f.snapshot);await delay();assert.equal(editRefresh.window.MRPersonal.activeName(),'Roman');assert.equal(editRefresh.p.gate,'');
 const stale=fixture(new Map([['mrrobot-personal-entry-v1','profile:missing']]));await delay();assert.equal(stale.p.gate,'choose');assert.equal(stale.snapshot.has('mrrobot-personal-entry-v1'),false);
 const reopened=fixture();await delay();assert.equal(reopened.p.gate,'choose');assert.equal(reopened.p.profiles.length,2);assert.equal(reopened.window.MRPersonal.activeName(),'');reopened.p.enter(first);assert.equal(reopened.window.MRPersonal.activeName(),'Roman');
 const imported={format:'mrrobot-profile-v1',profile:{name:'Test',role:'not-valid',theme:'ivory',lang:'uk',photo:'data:image/svg+xml;base64,YQ==',preset:'character-2',workData:[1]}};
 await reopened.p.importProfile({size:300,text:async()=>JSON.stringify(imported)});assert.equal(list.length,3);assert.equal(reopened.p.active.name,'Test');assert.equal(reopened.p.active.photo,'');assert.equal(reopened.p.active.role,'');assert.equal('workData' in reopened.p.active,false);const importRefresh=fixture(reopened.snapshot);await delay();assert.equal(importRefresh.p.gate,'');assert.equal(importRefresh.window.MRPersonal.activeName(),'Test');
 failWrites=true;reopened.p.start();reopened.p.draft.name='Unsaved';await reopened.p.save();assert.equal(reopened.p.error,'storageError');assert.equal(list.length,3);assert.notEqual(reopened.p.gate,'');failWrites=false;
 failOpen=true;const unavailable=fixture();await delay();assert.equal(unavailable.p.gate,'welcome');assert.equal(unavailable.p.error,'storageError');unavailable.p.guest();assert.equal(unavailable.p.gate,'');assert.equal(unavailable.window.MRPersonal.activeName(),'');
 failOpen=false;const del=fixture();await delay();assert.equal(del.p.profiles.length,3);del.p.enter(first);
 const keep=list.find(x=>x.id!==first).id;
 del.window.confirm=()=>false;await del.p.deleteLocal(first);assert.equal(list.length,3);assert.equal(del.p.activeId,first);
 del.window.confirm=()=>true;failWrites=true;await del.p.deleteLocal(first);assert.equal(list.length,3);assert.equal(del.p.activeId,first);
 failWrites=false;await del.p.deleteLocal(first);assert.equal(list.length,2);assert.equal(del.p.activeId,'');assert.equal(del.p.gate,'choose');assert(list.some(x=>x.id===keep));assert.equal(del.snapshot.has('mrrobot-personal-entry-v1'),false);
 const afterDelete=fixture(del.snapshot);await delay();assert.equal(afterDelete.p.profiles.length,2);assert.equal(afterDelete.p.gate,'choose');
 await afterDelete.p.deleteLocal('cloud:fake');assert.equal(list.length,2);
 const css=fs.readFileSync(path.join(__dirname,'../css/personal.css'),'utf8');
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 assert.match(css,/\.mr-personal-logo \.mr-hub-wordmark-stage\{[^}]*grid-template:minmax\(0,1fr\) \/ minmax\(0,1fr\)/);
 assert.match(css,/\.mr-personal-logo \.mr-hub-wordmark-stage>svg\{[^}]*grid-area:1 \/ 1/);
 assert.match(html,/personal\.gate==='welcome'\|\|personal\.gate==='choose'[\s\S]*?class="mr-personal-entry-language"[^]*?personal\.selectEntryLanguage\(\$event\)/);
 for(const url of ['css/personal.css?v=4.2.0-global-toolbar','js/personal.js?v=4.1.0','js/changelog.js?v=4.2.6','js/app.js?v=4.2.6']){assert.ok(html.includes(url));assert.ok(sw.includes(url))}
 // The editor is a presentation-only redesign; cloud and local save paths are unchanged.
 for(const code of ['ru','pl','en','uk']){f.window.MRI18N.set(code);assert.notEqual(f.p.t('avatarChoose'),'avatarChoose');assert.notEqual(f.p.t('profilePreview'),'profilePreview')}
 const cloudEditor=html.slice(html.indexOf('<template v-else-if="personal.cloud.screen===\'edit\'">'),html.indexOf('<template v-else-if="personal.cloud.screen===\'account\'">'));
 const localEditor=html.slice(html.indexOf('<template v-else-if="personal.gate===\'form\'&&personal.editing">'),html.indexOf('<template v-else-if="personal.gate===\'form\'">'));
 for(const editor of [cloudEditor,localEditor]){assert.ok(editor.includes('mr-profile-editor-grid'));assert.ok(editor.includes('mr-profile-editor-portrait'));assert.ok(editor.includes('personal.options'));assert.ok(editor.includes('mr-profile-editor-footer'));assert.ok(editor.includes('personal.palettes'));assert.ok(editor.includes('personal.languages'))}
 assert.ok(cloudEditor.includes('@submit.prevent="personal.cloud.save()"'));assert.ok(cloudEditor.includes('personal.avatarSrc(personal.cloud.draft)'));assert.ok(cloudEditor.includes('personal.cloud.draft.preset=a.id'));
 assert.ok(localEditor.includes('@submit.prevent="personal.next()"'));assert.ok(localEditor.includes('personal.avatarSrc(personal.draft)'));assert.ok(localEditor.includes('personal.selectPreset(a.id)'));assert.ok(localEditor.includes('personal.upload('));assert.ok(localEditor.includes('personal.selectLanguage($event)'));
 assert.match(css,/grid-template-areas:"gallery preview" "gallery fields"/);
 assert.match(css,/grid-template-areas:"preview" "gallery" "fields"/);
 assert.match(css,/\.mr-personal-settings-layout\{[^}]*align-items:stretch/);
 assert.match(html,/class="theme-toolbar mr-account-area" :class="\{'mr-account-open':personal\.menu\|\|teamMenu\}"/);
 assert.match(html,/class="mr-account-anchor"[\s\S]*?id="mr-account-trigger"[\s\S]*?class="mr-account-menu"/);
 assert.match(css,/#app>\.mr-account-area\.mr-account-open\{z-index:110\}/);
 // The shared toolbar is a direct app child, independent of the current module width.
 assert.match(css,/#app>\.theme-toolbar\.mr-account-area\{[^}]*justify-content:flex-end[^}]*width:100%;max-width:none[^}]*margin:0[^}]*padding:max\(16px,env\(safe-area-inset-top,0px\)\) max\(18px,env\(safe-area-inset-right,0px\)\)/);
 assert.match(html,/<div v-if="view!=='settings'&&!personal.gate" class="theme-toolbar mr-account-area"/);
 assert.equal((html.match(/class="theme-toolbar mr-account-area"/g)||[]).length,1);

 assert.match(css,/\.mr-account-anchor\{position:relative/);
 assert.match(css,/\.mr-account-trigger\.settings-entry\{[^}]*min-height:50px[^}]*font-size:14px/);
 assert.match(css,/\.mr-account-trigger \.mr-personal-avatar\{width:38px;height:38px/);
 assert.match(css,/\.mr-account-menu\{[^}]*width:min\(320px,calc\(100vw - 48px\)\)/);
 assert.match(css,/@media\(max-width:640px\)[^\n]*\.mr-account-trigger\.settings-entry\{min-height:44px/);
 assert.match(css,/\.mr-account-menu\{position:absolute;top:calc\(100% \+ 8px\);right:0/);
 assert.match(css,/\.mr-personal-settings-side\{[^}]*align-self:stretch/);
 assert.match(css,/\.settings-page::before\{[^}]*position:fixed[^}]*z-index:0[^}]*pointer-events:none/);
 assert.match(css,/\.mr-personal-settings-layout\{[^}]*position:relative[^}]*z-index:1/);
 assert.match(css,/html\[data-theme=dark\] #app \.settings-page::before\{background:rgba\(0,0,0,\.22\)\}/);
 assert.match(css,/html\[data-theme=titan\][^\n]*html\[data-theme=evergreen\][^\n]*rgba\(0,0,0,\.28\)/);
 assert.match(html,/v-if="settingsSection==='updates'" class="mr-settings-release-preview"[\s\S]*?goFromSettings\('changelog'\)/);
 assert.match(html,/id="mr-data-center" v-if="settingsSection==='data'" class="mr-data-center mr-data-center-inline"/);
 assert.doesNotMatch(html,/aria-controls="mr-data-center"|class="mr-data-center-head"|obsadaPlan\.state\.dataCenterOpen/);
 assert.match(css,/#mr-data-center\.mr-data-center-inline\{[^}]*padding:0[^}]*border:0[^}]*box-shadow:none/);
 assert.match(html,/k==='data' && dataCenterTab==='backups' && localObsadaPlan\.backupsRefresh\(\)/);
 assert.doesNotMatch(html,/class="settings-section-title"><span class="settings-eyebrow">\{\{ tr\('Narzędzia'\)/);
 assert.match(html,/class="mr-personal-side-content"[\s\S]*?class="mr-personal-nav-icon"[\s\S]*?<svg/);
 assert.match(html,/class="mr-personal-settings-main"[\s\S]*?class="mr-settings-titlebar"/);
 assert.match(html,/class="mr-personal-entry-language"><mr-personal-picker compact/);
 assert.match(source,/mr-entry-globe/);
 assert.match(html,/v-show="settingsSection==='data'" class="mr-data-privacy"/);
 assert.doesNotMatch(html,/class="settings-version" aria-label="Mr\. Robot 3\.33\.1"/);
 assert.match(css,/html\[data-theme=titan\] body::before\{[^}]*position:fixed[^}]*--mr-p-glow/);
 assert.doesNotMatch(css,/background-size:100% 100vh/);
 const changelog=fs.readFileSync(path.join(__dirname,'../js/changelog.js'),'utf8');
 const releases=vm.runInNewContext(changelog+';CHANGELOG_ALL');
 const update=releases.find(r=>r.version==='4.2.5');assert.equal(update.changes.length,4);
 const app=fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
 const start=app.indexOf('function settingsReleaseHighlights(entry){'),end=app.indexOf('\nfunction introChangeLabel',start);
 assert.ok(start>=0&&end>start);
 const highlights=vm.runInNewContext(app.slice(start,end)+';settingsReleaseHighlights');
 assert.deepEqual(Array.from(highlights(releases.find(r=>r.version==='4.2.4')),item=>item.module),['hub','mrbot']);
 assert.equal(highlights(update).length,3);
 assert.equal(highlights(null).length,0);
 assert.equal(highlights({changes:[{module:'ui',type:'upd'}]}).length,1);
 assert.equal(highlights({changes:[{module:'ui',type:'new'},{module:'ui',type:'new'},{module:'ui',type:'new'}]}).length,3);
 assert.match(html,/settingsReleaseHighlights\(latestChangelog\)/);
 assert.match(html,/latestChangelog\.titleI18n\[uiLanguage\]/);
 assert.match(html,/introChangeSummary\(change\)/);
 assert.match(html,/latestChangelog\.changes\.length/);
 for(const entry of update.changes)for(const locale of ['ru','en','uk'])assert.ok(entry.textI18n[locale]);
 console.log('PASS profile creation, startup language (4 locales), F5 profile and guest restoration, fresh window chooser, sign-out restoration, switching, stale identity, individual preferences, editing, import validation and refresh, storage failure, guest fallback, MR.BOT active identity, logo layer CSS, PWA assets and localized changelog');
})().catch(e=>{console.error(e);process.exit(1)});

