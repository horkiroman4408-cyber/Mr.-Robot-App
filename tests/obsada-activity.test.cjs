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
test('activity dialog compiles and static PWA assets are wired',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
 for(const url of ['js/obsada-activity.js?v=4.2.0-activity1','css/obsada-activity.css?v=4.2.0-activity-avatars','js/obsada-shared-cloud.js?v=4.2.0-activity1']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../js/vue.global.js'),'utf8'),ctx);
 const panel=html.slice(html.indexOf('<!-- MR-OBSADA-ACTIVITY-MODAL -->'),html.indexOf('<!-- /MR-OBSADA-ACTIVITY-MODAL -->'));
 assert.ok(panel.includes('role="dialog" aria-modal="true"'));assert.ok(panel.includes('@click.self="closeObsadaActivity()"'));assert.ok(panel.includes('obsadaActivityKeydown($event)'));
 assert.ok(panel.includes('obsadaActivity.s.events'));assert.ok(panel.includes('obsadaActivityAvatar(event)'));assert.ok(panel.includes('mr-activity-avatar-initial'));assert.ok(panel.includes('mr-activity-icon'));assert.equal(typeof ctx.Vue.compile(panel),'function');
});

test('activity has one navigation entry, process history stays separate',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.equal(html.split('@click="openObsadaActivity()"').length-1,1);
 assert.ok(!html.includes("obsada.state.tab='activity'"));
 assert.ok(html.includes("@click=\"obsada.state.tab='history'\""));
});

test('dialog opening and closing never change working tab; closing resets activity feed',()=>{
 const source=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
 const block=source.slice(source.indexOf('const obsadaActivityModal='),source.indexOf('watch(()=>obsadaCloud.revision',source.indexOf('const obsadaActivityModal=')));
 let resets=0,refreshes=0,focused='',locked=false;const watches=[];
 const ref=v=>({value:v}),view=ref('obsada'),personal={activeId:'a',gate:false,cloud:{selected:true,profile:{id:'a'}}};
 const ctx={ref,view,personal,closeNotifications(){},dismissNotificationPopup(){},obsada:{state:{tab:'planning'}},obsadaActivity:{reset:()=>resets++,refresh:()=>refreshes++},watch:(source,fn)=>watches.push({source,fn}),Vue:{nextTick:fn=>fn()},document:{getElementById:id=>({focus:()=>focused=id}),documentElement:{classList:{toggle:(name,active)=>locked=active}}}};
 vm.createContext(ctx);vm.runInContext(block,ctx);vm.runInContext('openObsadaActivity()',ctx);
 assert.equal(vm.runInContext('obsadaActivityOpen()',ctx),true);assert.equal(ctx.obsada.state.tab,'planning');assert.equal(focused,'mr-activity-close');
 watches[0].fn(true);assert.ok(locked);assert.equal(refreshes,1);
 vm.runInContext('closeObsadaActivity()',ctx);watches[0].fn(false);
 assert.equal(focused,'mr-activity-trigger');assert.equal(ctx.obsada.state.tab,'planning');assert.equal(locked,false);assert.equal(resets,2);
 vm.runInContext('openObsadaActivity()',ctx);personal.activeId='b';watches[1].fn(['obsada','b',false,true,'a'],['obsada','a',false,true,'a']);
 assert.equal(vm.runInContext('obsadaActivityOpen()',ctx),false);
});
