'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const base=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const css=fs.readFileSync(path.join(base,'css/obsada-module.css'),'utf8');
const sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
test('STAN today shows total and per-department dashboard metrics',()=>{
 const start=html.indexOf('<template v-if="obsada.state.tab===\'today\'">');
 const end=html.indexOf('<template v-else-if="obsada.state.tab===\'planning\'">',start);
 const block=html.slice(start,end);
 assert.equal((block.match(/class="obs-today-stat[ "]/g)||[]).length,4);
 assert.match(block,/obsadaPlan\.readonlyRoster\.count/);
 assert.match(block,/obsadaPlan\.readonlyDepartments\.local\.count/);
 assert.match(block,/obsadaPlan\.readonlyDepartments\.functional\.count/);
 assert.match(block,/obsadaPlan\.readonlyDepartments\.other\.count/);
 assert.match(block,/obsadaPlan\.readonlyDepartments\.local\.processCount/);
 assert.doesNotMatch(block,/SUMA z arkusza/);
});
test('process cards show workers directly and use shared KPI employee profile',()=>{
 assert.equal((html.match(/<article v-for="\(item,i\) in obsadaPlan\.readonlyDepartments\.(?:local|functional|other)\.groups"/g)||[]).length,3);
 assert.match(html,/class="obs-person-button" draggable="false" @click="employeeOpen\(p\.login\)"/);
 assert.doesNotMatch(html,/<details v-for="\(item,i\) in obsadaPlan\.readonlyDepartments/);
 assert.match(html,/v-if="employeeProfile && employeeSelected" class="employee-overlay"/);
});
test('layout adapts to narrow screens and respects reduced motion',()=>{
 assert.match(css,/obs-process-roster\{display:grid;grid-template-columns:repeat\(3/);
 assert.match(css,/@media\(max-width:620px\)/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('service worker and HTML use matching asset revision',()=>{
 const m=html.match(/obsada-module\.css\?v=([^"']+)/);
 assert.ok(m,'obsada-module.css referenced with a revision in HTML');
 assert.ok(sw.includes('obsada-module.css?v='+m[1]),'CSS revision matches service worker');
 assert.match(sw,/CACHE_REVISION = 'v[^']+'/);
});
