'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const planner=require('../js/obsada-planner.js');
for(const day of ['2026-03-29','2026-10-25','2026-12-22']){
 for(const shift of ['06-16','14-22','22-06','18-06','06-18']){
  for(let slot=0;slot<18;slot++)assert.deepEqual(planner.recordSlot({day,shift,slot}),planner.makeSlots(day,shift,4)[slot]);
 }
}
const records=Array.from({length:60000},(_,i)=>({day:'2026-11-'+String(i%28+1).padStart(2,'0'),shift:'06-16',slot:i%10,login:'P'+(i%90),process:'VAS'}));
assert.equal(planner.finishedHourCount(records,new Date('2026-12-01').getTime()),records.length);
const html=read('index.html'),sw=read('sw.js'),css=read('css/styles.css');
assert(html.includes('obsada.state.tab=\'planning\';view=\'obsada\''));
assert(html.includes('obsada.state.tab=\'competencies\';view=\'obsada\''));
assert(read('js/obsada-module.js').includes("tab:'planning'"));
assert(css.includes('--mr-page:#e8e2e7'));assert(css.includes('--mr-page:#f5f0e7'));
assert(css.includes('--mr-control-text:#665762'));
assert(css.includes('[data-theme="ivory"],[data-theme="cashmere"]) .app-card[data-app] .app-title'));
assert(read('css/mrbot.css').includes('--mb-accent:#76556f'));
for(const asset of ['js/obsada-module.js','js/obsada-planner.js','js/app.js','js/changelog.js','css/styles.css','css/mrbot.css','css/obsada-module.css','css/hub-signature.css','js/hub-signature.js']){
 const url=asset+'?v=3.32.0-signature-fix1';assert(html.includes(url),url);assert(sw.includes("'"+url+"'"),url);
}
console.log('PASS cached slot equivalence, 60k assignments, direct Planning entry, separate Cashmere palette, module accents and matching PWA assets.');
