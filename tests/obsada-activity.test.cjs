const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {create,summarize}=require('../js/obsada-activity.js'),{compare}=require('../js/obsada-version-history.js');
test('activity tracks all counts, with bounded row details and no timestamp-only edit',()=>{
 const records=Array.from({length:60},(_,i)=>({day:'2026-12-29',shift:'06-16',slot:0,login:'P'+i,process:'AUDIT'}));
 const s=summarize({records},{records:records.map(r=>({...r,process:'PACK'}))},compare);
 assert.equal(s.counts.changed,60);assert.equal(s.rows.length,50);assert.equal(s.rows[0].before,'AUDIT');assert.equal(s.rows[0].after,'PACK');
 assert.equal(summarize({records},{records:records.map(r=>({...r,updated:'today'}))},compare).counts.changed,0);
});
test('feed filters server-side, normalizes historic entries and clears when switching identity',async()=>{
 let id='x',args,resolve;const client={rpc:async(_,q)=>{args=q;return {data:{events:[{revision:2,summary:null}],authors:[]}}}};
 const feed=create({identity:()=>id,connect:async()=>({client,id}),now:()=>new Date('2026-12-29T12:00:00')});
 await feed.refresh();assert.equal(feed.s.events[0].summary,null);feed.s.author='x';feed.s.kind='assignments';feed.s.period='week';await feed.filter();assert.equal(args.p_author,'x');assert.equal(args.p_kind,'assignments');assert.ok(args.p_since);
 client.rpc=()=>new Promise(r=>resolve=r);const old=feed.refresh();await Promise.resolve();id='y';feed.reset();resolve({data:{events:[{revision:1}],authors:[]}});await old;assert.equal(feed.s.events.length,0);
});
test('activity tab compiles and static PWA assets are wired',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
 for(const url of ['js/obsada-activity.js?v=4.2.0-activity1','css/obsada-activity.css?v=4.2.0-activity1','js/obsada-shared-cloud.js?v=4.2.0-activity1']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../js/vue.global.js'),'utf8'),ctx);
 const panel=html.slice(html.indexOf('<section v-else-if="obsada.state.tab===\'activity\'"'),html.indexOf('<section v-else class="obs-surface">',html.indexOf('<section v-else-if="obsada.state.tab===\'activity\'"'))).replace('v-else-if="obsada.state.tab===\'activity\'"','v-if="true"');
 assert.ok(panel.includes('obsadaActivity.s.events'));assert.equal(typeof ctx.Vue.compile(panel),'function');
});

test('activity has one navigation entry, process history stays separate',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.equal(html.split("@click=\"obsada.state.tab='activity'\"").length-1,1);
 assert.ok(html.includes("@click=\"obsada.state.tab='history'\""));
});
