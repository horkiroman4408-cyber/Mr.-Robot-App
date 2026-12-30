const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('HUB shows six localized Obsada features and no obsolete local data card; settings still manage files and backups',()=>{
 const html=read('index.html');
 const start=html.indexOf('data-app="obsada"'),end=html.indexOf('data-app="inne"',start);
 const fragment=html.slice(start,end);
 assert.equal((fragment.match(/<details class="obsada-wide-feature/g)||[]).length,6);
 assert.equal((fragment.match(/class="obsada-wide-feature-popover"/g)||[]).length,6);
 assert.equal((fragment.match(/<li>/g)||[]).length,18);
 for(const label of ['Współpraca','Совместная работа','Collaboration','Спільна робота','История процессов и источники данных'])assert.ok(fragment.includes(label));
 assert.ok(!fragment.includes('Данные только из локального плана'));
 assert.ok(fragment.includes("obsada.state.tab='competencies';view='obsada'"));
 assert.ok(!html.includes('id="mr-local-data-summary"'));
 assert.ok(html.includes('id="mr-data-center"'));
 assert.ok(html.includes('mrClearAllSaved()'));
 assert.ok(html.includes('mr-obs-cloud-card'));
 const ctx={window:{}};vm.createContext(ctx);vm.runInContext(read('js/mrbot-knowledge.js'),ctx);
 const bot=ctx.window.MRBOT_DOCS.find(x=>x.id==='system');
 assert.match(bot.topics.find(x=>x.id==='saved-files').basic.ru,/Настройки → Данные и резервные копии → Файлы Excel/);
});
test('seasonal layer fix is scoped to the HUB and supplied through the offline cache',()=>{
 const html=read('index.html'),sw=read('sw.js'),css=read('css/hub-polish.css');
 assert.ok(html.includes('css/hub-polish.css?v=4.2.1-hub-polish'));
 assert.ok(sw.includes('css/hub-polish.css?v=4.2.1-hub-polish'));
 assert.match(css,/\.app-card\[data-app\]:has\(\.obsada-wide-feature\[open\]\)[\s\S]*?z-index: 30/);
 assert.match(css,/:is\(\.obsada-wide-features,\.mr-hub-tile-features\):has\(\.obsada-wide-feature\[open\]\)[\s\S]*?z-index: 4/);
 assert.match(css,/\.mr-winter-cap\s*\{\s*z-index: 1;\s*pointer-events: none;/);
 assert.ok(!css.includes('display: none'));
});

test('updated HUB compiles with the shipped Vue compiler',()=>{
 const html=read('index.html');
 const start=html.indexOf('<main class="flex-1 px-6 pb-10 max-w-6xl w-full mx-auto mr-hub-main">');
 const end=html.indexOf('</main>',start)+7;
 assert.ok(start>=0&&end>start);
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(read('js/vue.global.js'),ctx);
 assert.equal(typeof ctx.Vue.compile(html.slice(start,end)),'function');
});
