'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const planner=require('../js/obsada-planner.js');
const planning=html.slice(html.indexOf('<template v-else-if="obsada.state.tab===\'planning\'">'),html.indexOf('<section v-else class="obs-surface">'));
assert.equal((planning.match(/class="obs-day-teams-add"/g)||[]).length,1);
assert.ok(planning.includes('obs-day-team-dialog'));
assert.ok(planning.includes('obs-day-roster-heading'));
assert.ok(planning.includes('obs-day-roster-members'));
assert.ok(planning.includes('@click="obsadaPlan.removeTeamMember(login)"'));
assert.ok(!planning.includes('obs-plan-parallel-adding'));
assert.ok(!planning.includes('obs-plan-undobutton'));
assert.equal((planning.match(/class="obs-plan-teamadd-btn"/g)||[]).length,1);
const staffSide=planning.slice(planning.indexOf('<aside class="obs-plan-staffside">'),planning.indexOf('obs-plan-stafflist'));
assert.ok(!staffSide.includes('obs-plan-teamadd-btn'));
const oldInterval=global.setInterval;
global.setInterval=()=>0;
const instance=planner.create({reactive:x=>x,computed:f=>({get value(){return f()}}),source:()=>({employees:[],intervals:[]}),sourceName:()=>'',roster:()=>['ABC'],language:()=> 'en'});
instance.state.day='2020-11-17'; instance.state.shift='18-06';
instance.state.shiftTeams={'2020-11-17|18-06':['ABC']};
instance.state.records=planner.applyAssignment([],{day:'2020-11-17',shift:'18-06',from:0,to:2,login:'ABC',process:'AUDYT'});
// Removing a member with assignments is confirm-gated (history correction
// included): cancelling keeps roster and hours, confirming removes both.
let confirmValue=false;global.confirm=()=>confirmValue;
Promise.resolve(instance.removeTeamMember('ABC')).then(async result=>{
 assert.equal(result,false,'cancelled removal');
 assert.equal(instance.state.records.length,2);
 assert.deepEqual(instance.state.shiftTeams['2020-11-17|18-06'],['ABC']);
 confirmValue=true;
 assert.equal(await instance.removeTeamMember('ABC'),true,'confirmed removal');
 assert.equal(instance.state.records.length,0);
 assert.deepEqual(instance.team.value,[]);
 console.log('PASS no duplicate controls, confirm-gated member removal');
}).catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{global.setInterval=oldInterval;delete global.confirm;});
