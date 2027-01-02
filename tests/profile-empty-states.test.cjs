const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the eight empty states span all table columns and compile as real tbody rows',()=>{
 const html=read('index.html');
 const rows=[...html.matchAll(/<tr v-if="([^"]+)" class="mr-table-empty-row"><td colspan="(\d+)" class="mr-table-empty">/g)];
 assert.equal(rows.length,8);
 const expected={'!employeeFilteredTraining.length':9,'!employeeSelected.resignations.length':8,'!employeeCurrentRows.length':8,'!rsScalGeekRows.length':7,'!obsadaHistoryTable.length':7,'!intelAuditRows.length':4,'!intelFmtDetails.parts.length':4,'!intelVisibleRows.length':4};
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const document={createElement(){return {set innerHTML(s){this.textContent=decode(s);this.children=[{getAttribute:()=>decode(s.match(/^<div foo="(.*)">$/s)?.[1]||'')}];}}}};
 const ctx={document,console};vm.createContext(ctx);vm.runInContext(read('js/vue.global.js'),ctx);
 for(const row of rows){
  const [whole,condition,cols]=row;assert.equal(Number(cols),expected[condition]);
  const start=html.lastIndexOf('<table',row.index),end=html.indexOf('</table>',row.index)+8;
  const table=html.slice(start,end);
  assert.equal((table.slice(0,table.indexOf('</thead>')).match(/<th\b/g)||[]).length,Number(cols));
  assert.ok(table.indexOf('<tbody')<table.indexOf(whole));assert.ok(table.indexOf(whole)<table.indexOf('</tbody>'));
  assert.equal(typeof ctx.Vue.compile(table),'function');
  assert.ok(!html.includes('<p v-if="'+condition+'"'));
 }
});
test('source and refresh stay in the same no-wrap group; revision remains a tooltip; cache matches',()=>{
 const html=read('index.html'),sw=read('sw.js'),css=read('css/employee-process-cloud.css');
 assert.match(css,/#app \.employee-process-heading > \.employee-process-source-tools\{\s*display:inline-flex;align-items:center;gap:8px;flex-wrap:nowrap/);
 assert.match(css,/\.employee-process-source\{[\s\S]*?background:transparent/);
 assert.match(css,/td\.mr-table-empty\{\s*text-align:center!important/);
 assert.ok(html.includes('employeeProcessCloudState.revision'));
 assert.match(html,/class="employee-process-source" :title="[^"]*employeeProcessCloudState\.revision/);
 assert.match(html,/employee-process-source-tools[\s\S]*?employee-process-refresh/);
 assert.ok(html.includes('css/employee-process-cloud.css?v=4.2.2'));
 assert.ok(sw.includes('css/employee-process-cloud.css?v=4.2.2'));
 const version=vm.runInNewContext(read('js/changelog.js')+';CHANGELOG_ALL')[0].version;
 assert.ok(sw.includes('v'+version+'-20270102'));
});

