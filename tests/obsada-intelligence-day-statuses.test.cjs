'use strict';
const assert=require('node:assert/strict');
const t=require('../js/obsada-team-intelligence.js');
const rows=[
 {date:'2026-11-14',login:'PD1',kind:'status',status:'URLOP',hours:0},
 {date:'2026-11-13',login:'PD1',kind:'status',process:'WOLNY',hours:0},
 {date:'2026-11-14',login:'PD2',kind:'status',status:'WOLNY',excluded:true},
 {date:'2026-11-13',login:'PD2',kind:'status',status:'L4'},
 {date:'2026-11-14',login:'PD3',kind:'work',process:'METKI',hours:8},
 {date:'2026-11-14',login:'PD3',kind:'status',status:'URLOP'},
 {date:'2026-11-13',login:'PD3',kind:'status',status:'WOLNY'},
];
// Yesterday/day-before status lists were replaced by lastActivities: the two
// newest events, where explicit statuses show between actual shifts.
const cards=t.summarize(rows,['PD1','PD2','PD3'],'2026-10-01','2026-10-31','2026-11-15').cards;
assert.deepEqual(cards[0].lastActivities.map(e=>[e.date,e.kind,e.status]),[['2026-11-14','status','leave'],['2026-11-13','status','dayOff']]);
assert.equal(cards[0].hours,0,'day statuses must not count as working hours');
assert.deepEqual(cards[1].lastActivities.map(e=>[e.date,e.kind,e.status]),[['2026-11-13','status','sick']],'excluded status ignored');
assert.deepEqual(cards[2].lastActivities.map(e=>[e.date,e.kind]),[['2026-11-14','work'],['2026-11-13','status']],'counted work takes precedence over a same-day status');
assert.deepEqual(cards[2].lastActivities[0].processes.map(r=>[r.process,r.hours]),[['METKI',8]]);
assert.equal(cards[2].lastActivities[1].status,'dayOff');
// Period totals: statuses count as their own days, never as working hours.
const nov=t.summarize(rows,['PD1','PD2','PD3'],'2026-11-01','2026-11-30','2026-11-15').cards;
assert.deepEqual([nov[0].hours,nov[0].leaveDays,nov[0].dayOffDays],[0,1,1]);
assert.deepEqual([nov[1].hours,nov[1].sickDays,nov[1].dayOffDays],[0,1,0]);
assert.deepEqual([nov[2].hours,nov[2].leaveDays,nov[2].dayOffDays],[8,1,1]);
const html=require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
assert.ok(html.includes('v-for="(event,i) in card.lastActivities"'));
assert.ok(html.includes("event.status==='dayOff'"));
assert.ok(html.includes("event.status==='leave'"));
const app=require('fs').readFileSync(require('path').join(__dirname,'../js/app.js'),'utf8');
assert.ok(app.includes('function obsadaTeamDayStatus(value)'));
assert.ok(app.includes('MRObsadaTeamIntelligence.summarize'));
console.log('PASS: URLOP/WOLNY and absence statuses shown without adding hours, old periods work');
