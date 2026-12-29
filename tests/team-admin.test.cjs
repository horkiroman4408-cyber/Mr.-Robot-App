const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {create}=require('../js/team-admin.js');
function fixture(){
 let id='owner',section=true,visible=true,share=false,lang='en',member=true,wait=null;
 const calls=[],users=[{id:'owner',owner:true,confirmed:true,member:true},{id:'member',owner:false,confirmed:true,member:true}];
 const client={async rpc(fn,args){
  calls.push([id,fn,args]);
  if(wait&&fn==='mr_team_state')await wait;
  if(fn==='mr_team_state')return {data:{owner:id==='owner',member,sharing:share,people:[]}};
  if(fn==='mr_team_admin_state')return id==='owner'?{data:{people:structuredClone(users),audit:[],last_update:{revision:1}}}:{error:{code:'42501'}};
  if(fn==='mr_team_visibility'){share=args.p_enabled;return {data:share};}
  if(fn==='mr_team_set_access'){if(id!=='owner')return {error:{code:'42501'}};users.find(x=>x.id===args.p_target).member=args.p_grant;return {data:args.p_grant};}
 }};
 const c=create({identity:()=>id,connect:async()=>({id,client}),language:()=>lang,visible:()=>visible,module:()=> 'obsada',adminOpen:()=>section,confirm:()=>true});
 return {c,calls,users,id:x=>{id=x;c.syncIdentity();},section:x=>{section=x;c.syncIdentity();},visible:x=>visible=x,lang:x=>lang=x,wait:x=>wait=x,member:x=>member=x};
}
test('owner can grant and revoke only through server RPC; privacy is independent',async()=>{
 const f=fixture(),{c}=f;await c.refresh();assert.equal(c.s.owner,true);assert.equal(c.s.sharing,false);assert.equal(c.s.adminReady,true);assert.equal(f.calls[0][2].p_module,null);
 assert.equal(await c.changeAccess(c.s.adminPeople[1],false),true);assert.equal(f.users[1].member,false);
 assert.equal(await c.changeAccess(c.s.adminPeople[1],true),true);assert.equal(f.users[1].member,true);
 assert.equal(c.changeAccess(c.s.adminPeople[0],false),false);
 await c.visibility(true);assert.equal(c.s.sharing,true);assert.equal(f.calls.filter(x=>x[1]==='mr_team_state').at(-1)[2].p_module,'obsada');await c.visibility(false);assert.equal(c.s.sharing,false);assert.equal(f.calls.filter(x=>x[1]==='mr_team_state').at(-1)[2].p_module,null);
 f.section(false);assert.equal(c.s.adminPeople.length,0);assert.equal(c.s.adminReady,false);
});
test('member cannot access owner UI or mutate; local/guest and hidden tab do not send requests',async()=>{
 const f=fixture(),{c}=f;f.id('member');await c.refresh();assert.equal(c.s.owner,false);assert.equal(c.s.adminPeople.length,0);
 assert.equal(c.changeAccess({id:'owner',confirmed:true},false),false);
 assert.ok(!f.calls.some(x=>x[1]==='mr_team_admin_state'||x[1]==='mr_team_set_access'));
 f.visible(false);let n=f.calls.length;await c.refresh();assert.equal(f.calls.length,n);
 f.id('');f.visible(true);await c.refresh();assert.equal(f.calls.length,n);assert.equal(c.s.ready,false);
});
test('account switch while old owner response in flight cannot leak admin data',async()=>{
 const f=fixture(),{c}=f;let resolve;f.wait(new Promise(r=>resolve=r));const old=c.refresh();await Promise.resolve();await Promise.resolve();
 f.id('member');resolve();await old;f.wait(null);await c.refresh();
 assert.equal(c.s.owner,false);assert.equal(c.s.adminPeople.length,0);assert.equal(c.s.id,'member');
});
test('all four locales plus PWA assets, actual template bindings and private SQL guards',()=>{
 const f=fixture();for(const lang of ['pl','ru','en','uk']){f.lang(lang);for(const k of ['team','share','privacy','owner','grant','revoke','activity','error','onlineNote'])assert.notEqual(f.c.t(k),k);}
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8'),sql=fs.readFileSync(require.resolve('../supabase/team_admin_setup.sql'),'utf8');
 for(const url of ['js/team-admin.js?v=4.0.0-team1','css/team-admin.css?v=4.0.0-team1','js/app.js?v=4.0.0-team1']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
 assert.match(html,/settingsSection==='admin'&&team.s.id&&team.s.owner/);
 assert.match(sql,/mr_team_private.is_owner\(who\)/);assert.match(sql,/public.mr_session_active\(\) is not true/);assert.match(sql,/revoke all on all tables in schema mr_team_private/);
 assert.match(sql,/on delete cascade/);assert.match(sql,/interval '90 seconds'/);assert.doesNotMatch(html,/horkiroman4408@gmail.com/);
});
test('new Vue panels and toolbar compile using the existing app Vue version',()=>{
 const vm=require('node:vm');const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../js/vue.global.js'),'utf8'),ctx);
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const panels=html.slice(html.indexOf('<section v-if="settingsSection===\'team\''),html.indexOf('<div class="settings-preferences"'));
 const toolbar=html.slice(html.indexOf('<div v-if="view!==\'settings\''),html.indexOf('<teleport to="body">'));
 assert.ok(panels.length>1000&&toolbar.length>1000);assert.equal(typeof ctx.Vue.compile(panels),'function');assert.equal(typeof ctx.Vue.compile(toolbar),'function');
});
