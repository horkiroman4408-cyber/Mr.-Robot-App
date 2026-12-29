const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {create,compare}=require('../js/obsada-version-history.js');
const model=(process='AUDIT')=>({records:[{day:'2026-12-29',shift:'06-16',slot:0,login:'P001',process}],history:[],competencies:[]});
function fixture(){
 let id='owner',current=3,owner=true,draft=null,denied=false,upload=0,restore=0,downloaded=null;
 let rows=[{revision:3,path:'r3',available:true},{revision:2,path:'r2',available:true},{revision:1,path:null,available:false}];
 const objects=new Map([['r3',new TextEncoder().encode(JSON.stringify(model('PACK')))],['r2',new TextEncoder().encode(JSON.stringify(model()))]]);
 const client={rpc:async(name,args)=>{
  if(denied)return {error:{code:'42501'}};
  if(name==='mr_obsada_history')return {data:{current,can_restore:owner,versions:rows.filter(r=>!args.p_before||r.revision<args.p_before)}};
  if(name==='mr_obsada_restore_version'){restore++;if(!owner)return {error:{code:'42501'}};if(args.p_expected!==current)return {error:{code:'40001'}};rows.unshift({revision:++current,path:args.p_path,available:true,restored_from:args.p_source});return {data:current};}
 },storage:{from:()=>({download:async path=>({data:new Blob([objects.get(path)])}),upload:async(path,blob)=>{upload++;objects.set(path,await blob.arrayBuffer());return {data:{path}};}})}};
 const c=create({identity:()=>id,connect:async()=>({client,id}),validate:b=>JSON.parse(new TextDecoder().decode(b)),cache:{read:async()=>draft},download:(b,n)=>downloaded={b,n},confirmRestore:()=>true,uuid:()=> 'test'});
 return {c,objects,get current(){return current},get uploads(){return upload},get restores(){return restore},get downloaded(){return downloaded},setCurrent:x=>current=x,setOwner:x=>owner=x,setDraft:x=>draft=x,deny:()=>denied=true,switch:()=>{id='new';c.reset();}};
}
test('exact assignment comparison detects additions removals changes, ignores timestamp-only edits',()=>{
 const a=model(),b=model('PACK');b.records.push({...b.records[0],login:'P002'});a.records.push({...a.records[0],login:'P003'});b.competencies=[{login:'P001'}];
 const d=compare(a,b);assert.deepEqual(d.counts,{added:1,removed:1,changed:1});assert.deepEqual(d.other,['competencies']);
 assert.equal(compare(model(),{records:[{...model().records[0],updated:'new'}],history:[],competencies:[]}).counts.changed,0);
});
test('owner can restore a byte-for-byte copy as new revision; earlier workbook remains intact',async()=>{
 const f=fixture(),{c}=f;await c.refresh();assert.equal(c.s.current,3);
 await c.preview(c.s.versions[0]);assert.equal(c.s.preview.diff.counts.changed,1);assert.equal(c.s.preview.canRestore,false);
 await c.preview(c.s.versions[1],'current');assert.equal(c.s.preview.canRestore,true);assert.equal(c.s.preview.diff.counts.changed,1);
 assert.equal(await c.restore(),true);assert.equal(f.current,4);assert.equal(f.uploads,1);assert.equal(f.restores,1);
 assert.deepEqual(Buffer.from(f.objects.get(c.s.versions[0].path)),Buffer.from(f.objects.get('r2')));assert.ok(f.objects.has('r3'));assert.equal(c.s.versions[0].restored_from,2);
});
test('member can compare/download but not restore; missing snapshot is visible',async()=>{
 const f=fixture(),{c}=f;f.setOwner(false);await c.refresh();await c.preview(c.s.versions[1],'current');assert.equal(c.s.preview.canRestore,false);assert.equal(await c.restore(),false);
 await c.downloadVersion(c.s.versions[1]);assert.equal(f.downloaded.n,'MrRobot_Obsada_revision-2.xlsx');assert.equal(await c.downloadVersion(c.s.versions[2]),false);
 assert.equal(f.uploads,0);
});
test('dirty draft and stale comparison prevent restore publication; denied account cannot list',async()=>{
 const f=fixture(),{c}=f;await c.refresh();await c.preview(c.s.versions[1],'current');f.setDraft({base:3});
 assert.equal(await c.restore(),false);assert.equal(c.s.error,'draft');assert.equal(f.uploads,0);
 f.setDraft(null);await c.preview(c.s.versions[1],'current');f.setCurrent(4);assert.equal(await c.restore(),false);assert.equal(c.s.error,'conflict');assert.equal(f.uploads,0);
 f.deny();await c.refresh();assert.equal(c.s.status,'denied');assert.equal(c.s.versions.length,0);
});
test('identity switch clears private state; new template compiles and PWA assets match',async()=>{
 const f=fixture();await f.c.refresh();f.switch();assert.equal(f.c.s.versions.length,0);assert.equal(f.c.s.owner,false);
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
 for(const url of ['js/obsada-version-history.js?v=4.2.0','css/obsada-version-history.css?v=4.2.0']){assert.ok(html.includes(url));assert.ok(sw.includes(url));}
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../js/vue.global.js'),'utf8'),ctx);
 const panel=html.slice(html.indexOf('<section id="mr-data-center"'),html.indexOf('<details v-show="settingsSection===\'data\'"'));
 assert.ok(panel.includes('obsadaVersions.restore()'));assert.equal(typeof ctx.Vue.compile(panel),'function');
 const sql=fs.readFileSync(require.resolve('../supabase/obsada_history_setup.sql'),'utf8');
 assert.match(sql,/mr_team_private.is_owner\(actor\) is not true/);assert.match(sql,/mr_obsada_private.publish\(p_expected,p_path\)/);assert.doesNotMatch(sql,/delete from storage\.objects/i);
});
