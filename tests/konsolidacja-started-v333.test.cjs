'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'js/app.js'),'utf8');
const start=source.indexOf('const scalanieTab=ref(');
const end=source.indexOf('const mpAuditBrand=ref(',start);
assert.ok(start>=0&&end>start);
function fixture(){
 const row=(ean,location,qty)=>({ean,location,qty,locationType:'SHELF_L'});
 const records=[row('001','MP2-MAIN',100),row('001','MP2-A',4),row('001','MP2-B',15),row('001','MP3-C',19),
  row('002','MP2-MAIN2',100),row('002','MP2-D',3)];
 const copied=[];
 const ctx={ref:v=>({value:v}),reactive:x=>x,toteMpLoaded:{value:true},toteMp:{records,loading:false},mpLocationAllowed:()=>true,showToast:()=>{},navigator:{clipboard:{writeText:async s=>copied.push(s)}}};
 vm.createContext(ctx);
 vm.runInContext(source.slice(start,end)+'\nthis.api={konsolidacja,konsolidacjaRun,konsolidacjaInvalidate,konsolidacjaClearResult,konsolidacjaReset,konsolidacjaSetStarted,konsolidacjaIsStarted,konsolidacjaSelCount,konsolidacjaSelAll,konsolidacjaToggle,konsolidacjaCopyCard};',ctx);
 const a=ctx.api;
 a.konsolidacja.minLocations=1;a.konsolidacja.percent=20;a.konsolidacjaRun();
 const find=ean=>a.konsolidacja.report.find(e=>e.ean===ean);
 return {a,ctx,find,copied};
}
test('manual marking is independent of selection, clipboard, and expanded card state',async()=>{
 const {a,find,copied}=fixture();
 const e=find('001');
 assert.equal(a.konsolidacjaIsStarted(e),false);
 a.konsolidacjaSetStarted(e,true);
 assert.equal(a.konsolidacjaIsStarted(e),true);
 assert.equal(a.konsolidacjaIsStarted(find('002')),false);
 assert.equal(a.konsolidacjaSelCount(e),3);
 a.konsolidacjaToggle(e.ean);
 await a.konsolidacjaCopyCard(e);
 assert.equal(copied[0],'MP2-A\nMP2-B\nMP3-C');
 a.konsolidacjaSelAll(e);
 assert.equal(a.konsolidacjaSelCount(e),0);
 assert.equal(a.konsolidacjaIsStarted(e),true);
 a.konsolidacjaSetStarted(e,false);
 assert.equal(a.konsolidacjaIsStarted(e),false);
});
test('same data/locations across reruns or reordered rows restore the flag; changed candidate set does not',()=>{
 const {a,ctx,find}=fixture();
 a.konsolidacjaSetStarted(find('001'),true);
 a.konsolidacja.percent=21;a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
 a.konsolidacja.minLocations=4;a.konsolidacjaRun();
 assert.equal(find('001'),undefined);
 a.konsolidacja.minLocations=1;a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
 a.konsolidacja.percent=10;a.konsolidacjaRun();
 assert.equal(find('001').smallCount,1);
 assert.equal(a.konsolidacjaIsStarted(find('001')),false);
 a.konsolidacjaSetStarted(find('001'),true);
 a.konsolidacja.percent=20;a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
 // Identical location set returned in a different source order.
 ctx.toteMp.records.reverse();a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
 // A different MP prefix changes the set, restoring the prefix restores the mark.
 ctx.mpLocationAllowed=loc=>loc.startsWith('MP2');a.konsolidacjaInvalidate();a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),false);
 ctx.mpLocationAllowed=()=>true;a.konsolidacjaInvalidate();a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
 // Clearing the result and recomputing from the same file does not discard marks.
 a.konsolidacjaClearResult();a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),true);
});
test('new MP base and removal clear marks even when the new file has identical records',()=>{
 const {a,find}=fixture();
 a.konsolidacjaSetStarted(find('001'),true);
 a.konsolidacjaInvalidate(true);a.konsolidacjaRun();
 assert.equal(a.konsolidacjaIsStarted(find('001')),false);
 assert.deepEqual(Object.keys(a.konsolidacja.started),[]);
 for(const fn of ['toteOnMpFile','toteResetMp']){
  const i=source.indexOf('function '+fn+'(');
  assert.match(source.slice(i,source.indexOf('\n',i)),/konsolidacjaInvalidate\(true\)/);
 }
 assert.match(source,/function mpToggleLocationPrefix[\s\S]*?konsolidacjaInvalidate\(\);/);
});
test('checkbox is bound only to manual report marker and cache points to updated resources',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 assert.match(html,/:checked="konsolidacjaIsStarted\(e\)" @change="konsolidacjaSetStarted\(e,\$event.target.checked\)"/);
 assert.match(html,/v-model="konsolidacja.sel\[e.ean\]\[sidx\]"/);
 for(const file of ['js/app.js','css/styles.css']){
  const start=html.indexOf('"'+file+'?v=');
  assert.ok(start>=0,'Versioned resource is linked: '+file);
  const url=html.slice(start+1,html.indexOf('"',start+1));
  assert.ok(sw.includes("'"+url+"'"),'Same resource is precached: '+url);
 }
 const changelog=fs.readFileSync(path.join(root,'js/changelog.js'),'utf8');
 const release=vm.runInNewContext(changelog+'\nCHANGELOG_ALL[0].version;');
 assert.ok(html.includes('Mr. Robot v'+release));
});
