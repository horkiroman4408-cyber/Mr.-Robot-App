'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),app=read('js/app.js'),ui=read('js/obsada-controls.js'),css=read('css/obsada-module.css'),sw=read('sw.js');
test('dropdowns inside Obsada use a single custom select with native model preserved',()=>{
 const start=html.indexOf('<template v-else-if="view === \'obsada\'">');
 const section=html.slice(start,html.indexOf('<template v-else-if="view === \'kpi\'">',start));
 assert.ok(start>0&&section.length>0);
 // Known native exceptions in 4.2.1: activity-modal filters, smart
 // threshold and tomorrow-export team filter. New native selects fail here.
 const native=[...section.matchAll(/<select\s[^>]*v-model(?:\.number)?="([^"]+)"/g)].map(m=>m[1]).sort();
 assert.deepEqual(native,['obsadaActivity.s.author','obsadaActivity.s.kind','obsadaActivity.s.period','obsadaPlan.state.exportTeam','obsadaPlan.state.smartThreshold']);
 assert.equal((section.match(/<mr-obsada-select\s/g)||[]).length,18);
 assert.equal((section.match(/<\/mr-obsada-select>/g)||[]).length,18);
 assert.match(ui,/emits:\['update:modelValue','change'\]/);
 assert.match(ui,/modelModifiers/);
 assert.match(app,/\.component\('mr-obsada-select',window\.MRObsadaControls\.select\)/);
});
test('calendar, language and theme styling remain scoped to Obsada',()=>{
 assert.match(app,/\.component\('mr-obsada-date',window\.MRObsadaControls\.date\)/);
 assert.ok((html.match(/<mr-obsada-date :lang="uiLanguage"/g)||[]).length>=4);
 for(const name of ['pl','ru','en','uk'])assert.match(ui,new RegExp(name+':'));
 for(const name of ['dark','light'])assert.match(css,new RegExp('data-theme="'+name+'"'));
 assert.match(css,/prefers-reduced-motion/);
 assert.match(ui,/Escape/);
 assert.match(ui,/role="listbox"/);
});
test('all new files are in the PWA shell',()=>{
 for(const asset of ['js/obsada-controls.js','css/obsada-module.css']){
  const url=html.match(new RegExp(asset.replace(/[/.]/g,'\\$&')+'\\?v=[^" ]+'))?.[0];
  assert.ok(url,asset+' referenced with a version in index.html');
  assert.ok(sw.includes(url),url+' in sw.js');
 }
});
test('date parsing validates days and keeps ISO values',()=>{
 const sandbox={window:{MRI18N:{language:'pl'}}};vm.runInNewContext(ui,sandbox);
 const {parseISO,iso}=sandbox.window.MRObsadaControls;
 assert.equal(parseISO('2026-02-30'),null);
 assert.equal(parseISO('2026-02-28').getDate(),28);
 assert.equal(iso(new Date(2026,10,16,12)),'2026-11-16');
});
