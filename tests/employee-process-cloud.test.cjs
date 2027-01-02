const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const api=require('../js/employee-process-cloud.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const xctx={console,setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Date};
vm.runInNewContext(read('js/xlsx.js'),xctx,{timeout:12000});
const XLSX=xctx.XLSX,planner=require('../js/obsada-planner.js'),processes=require('../js/employee-processes.js');
const build=(process)=>XLSX.write(planner.buildWorkbook(XLSX,[
 {day:'2027-01-02',shift:'16-02',slot:0,login:'PD999999',process,updated:'2027-01-02T15:00:00Z'},
 {day:'2027-01-02',shift:'16-02',slot:1,login:'PD999999',process,updated:'2027-01-02T15:00:00Z'},
 {day:'2027-01-02',shift:'16-02',slot:0,login:'PD888888',process:'OTHER',updated:'2027-01-02T15:00:00Z'}
]),{type:'array',bookType:'xlsx'});
const parse=bytes=>planner.readDatabase(XLSX,XLSX.read(bytes,{type:'array'}));
function harness(){
 let id='a',allowed=true,online=true,revision=1,object='obj1',data=build('PACK'),hold=null,downloadHold=null;
 let headReads=0,downloads=0,parses=0;
 const client={from(table){assert.equal(table,'mr_obsada_shared_head');return {select(cols){assert.equal(cols,'revision,object_path');return {eq(k,v){assert.deepEqual([k,v],['id','main']);return {async maybeSingle(){headReads++;if(hold)await hold;return {data:allowed?{revision,object_path:object}:null}}}}}}}},
  storage:{from(bucket){assert.equal(bucket,'mr-obsada-shared');return {async download(p){downloads++;const snapshot=data;if(downloadHold)await downloadHold;return {data:new Blob([snapshot])}}}}},rpc(){throw Error('must never call RPC')}};
 const reader=api.create({identity:()=>id,connect:async()=>({client,id}),validate:bytes=>{parses++;return parse(bytes)},online:()=>online});
 return {reader,counts:()=>[headReads,downloads,parses],setId:x=>{id=x},setAllowed:x=>{allowed=x},setOnline:x=>{online=x},setHold:x=>{hold=x},setDownloadHold:x=>{downloadHold=x},setHead:(r,p,b)=>{revision=r;object=p;data=b}};
}
test('real workbook is read without writing; two employee hours merge and unrelated logins are excluded; cached revision avoids downloads',async()=>{
 const h=harness(),r=h.reader;
 assert.equal(await r.refresh(),true);assert.equal(r.state.status,'ready');assert.equal(r.state.revision,1);
 const list=processes.create(r.state.records,processes.aliases('PD999999','SINSAY'),planner.makeSlots,new Date('2027-01-02T20:00:00').getTime());
 assert.equal(list.length,1);assert.equal(list[0].process,'PACK');assert.equal(list[0].from,'16:00');assert.equal(list[0].to,'18:00');
 assert.equal(processes.forDate(list,'2027-01-02').length,1);
 assert.equal(await r.refresh(),true);assert.deepEqual(h.counts(),[2,1,1]);
 h.setHead(2,'obj2',build('VAS'));await r.refresh();
 assert.equal(r.state.records.find(x=>x.login==='PD999999').process,'VAS');assert.equal(r.state.revision,2);assert.deepEqual(h.counts(),[3,2,2]);
});
test('permission revoked, no workbook, offline, and re-authorized are distinct; no stale results displayed',async()=>{
 const h=harness(),r=h.reader;await r.refresh();h.setAllowed(false);await r.refresh();
 assert.equal(r.state.status,'denied');assert.equal(r.state.records.length,0);
 h.setAllowed(true);h.setHead(0,null,null);await r.refresh();assert.equal(r.state.status,'empty');
 h.setOnline(false);await r.refresh();assert.equal(r.state.status,'offline');
 h.setOnline(true);h.setHead(1,'obj1',build('PACK'));await r.refresh();assert.equal(r.state.status,'ready');
});
test('concurrent reads coalesce and late download cannot leak across account change',async()=>{
 const h=harness(),r=h.reader;
 let release;h.setDownloadHold(new Promise(res=>{release=res}));
 const old=r.refresh();assert.strictEqual(old,r.refresh());
 // Ensure the old download has actually started.
 await new Promise(res=>setTimeout(res,0));assert.equal(h.counts()[1],1);
 h.setId('b');r.reset();h.setDownloadHold(null);h.setHead(2,'obj2',build('VAS'));
 await r.refresh();release();assert.equal(await old,false);
 assert.equal(r.state.status,'ready');assert.equal(r.state.revision,2);assert.equal(r.state.records.find(x=>x.login==='PD999999').process,'VAS');
 h.setId('');r.reset();assert.equal(r.state.records.length,0);assert.equal(r.state.status,'idle');
});
test('invalid workbook or failed download does not masquerade as zero assignments',async()=>{
 const h=harness(),r=h.reader;h.setHead(3,'bad',new Uint8Array([1,2,3]));
 assert.equal(await r.refresh(),false);assert.equal(r.state.status,'error');assert.equal(r.state.records.length,0);
});
test('profile integration is isolated from shared planner and Vue compiles both profile tabs',()=>{
 const html=read('index.html'),sw=read('sw.js'),app=read('js/app.js');
 for(const url of ['js/employee-process-cloud.js?v=4.2.1-cloud-process-20270102','css/employee-process-cloud.css?v=4.2.1-cloud-process-20270102','js/app.js?v=4.2.1-notification-typed-cloud-process']){assert.ok(html.includes(url));assert.ok(sw.includes(url))}
 assert.match(app,/watch\(employeeProcessIdentity,\(\)=>employeeProcessCloud\.reset\(\),\{flush:'sync'\}\)/);
 assert.match(app,/employeeProcessCloudState\.records:\[\]\):localObsadaPlan\.state\.records/);
 assert.match(app,/validate:bytes=>readObsadaWorkbook\(bytes\)/);
 assert.ok(html.includes('Обновить назначения'));assert.ok(html.includes('employeeProcessCloudMessage'));
 assert.ok(html.includes('mr-roster-period-summary'));assert.ok(html.includes('Работайте с отчётами'));
 const a=html.indexOf('<div v-if="employeeProfile && employeeSelected"'),b=html.indexOf('\n</section></div></div>',a)+'\n</section></div></div>'.length;
 assert.ok(a>=0&&b>a);
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(read('js/vue.global.js'),ctx);
 assert.equal(typeof ctx.Vue.compile(html.slice(a,b)),'function');
});
