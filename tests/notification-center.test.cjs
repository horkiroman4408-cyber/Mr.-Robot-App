const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../js/obsada-activity.js');
const {create}=require('../js/notification-center.js');
function fixture(){let t=Date.parse('2026-12-29T20:00:00Z'),id='a',allowed=true,shown=true,calls=0,rows=[],err=null;const mem=new Map();
 const client={rpc:async()=>{calls++;return {data:{events:rows},error:err}}};
 const box=create({profile:()=>id?'cloud:'+id:'',cloudId:()=>id,eligible:()=>allowed,visible:()=>shown,now:()=>t,storage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},connect:async()=>({client,id})});
 return {box,client,mem,rows:v=>rows=v,tick:(ms=120001)=>t+=ms,id:v=>id=v,allowed:v=>allowed=v,shown:v=>shown=v,err:v=>err=v,calls:()=>calls};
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
 for(const url of ['js/notification-center.js?v=4.2.0-inbox1','css/notification-center.css?v=4.2.0-inbox-cardfix','js/bridge-setup.js?v=4.2.0-inbox1']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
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
