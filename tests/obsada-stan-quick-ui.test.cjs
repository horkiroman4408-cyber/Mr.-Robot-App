const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const planner=require('../js/obsada-planner.js');
const old=global.setInterval;global.setInterval=()=>0;
let p;try{p=planner.create({reactive:x=>x,computed:fn=>({get value(){return fn();}}),roster:()=>[],source:()=>({intervals:[],history:[]}),sourceName:()=>'',language:()=> 'ru'});}finally{global.setInterval=old;}
for(const name of ['compareStanPlan','applyStanReview','selectStanReview','dismissStanReview','syncFromSharePoint','stanSelectedCount'])assert.equal(p[name],undefined,name);
for(const name of ['stanChanges','stanReviewDay','stanReviewShift','stanNotice','stanDate','stanShift'])assert.equal(name in p.state,false,name);
assert.equal(p.state.stanSnapshot,null,'legacy persisted snapshot field retained');
p.state.processFilter='AUDYT';assert.equal(p.processFilterExisting.value,'');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
assert(html.includes('obs-plan-unified-process'));
assert(!html.includes('class="obs-plan-add"'));
// No obsolete review UI or API remains in the PWA.
assert(!html.includes('v-model="row.choice"'));
console.log('PASS: retired STAN review absent, legacy snapshot retained, one process field');
