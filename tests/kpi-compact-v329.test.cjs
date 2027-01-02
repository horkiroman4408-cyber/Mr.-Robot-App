const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const root=require('path').resolve(__dirname,'..');
const storage=new Map([['mrrobot.kpi.norm-thresholds.v1',JSON.stringify({audit:360,scalanie:130,rozk:90,nv:650})]]);
const loc={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const noop=()=>{},classList={add:noop,remove:noop,toggle:noop,contains:()=>false};
const document={createElement(){return {style:{},classList,setAttribute:noop,append:noop,remove:noop,set innerHTML(x){const dec=v=>v.replace(/&(?:amp|lt|gt|quot|apos|#39);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[m]);this.textContent=dec(x);this.children=[{getAttribute:()=>dec(x.slice(10,-2))}]},textContent:''}},documentElement:{dataset:{theme:'light'},classList},body:{classList},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,removeEventListener:noop,dispatchEvent:noop,baseURI:'http://localhost/'};
const ctx=vm.createContext({console,document,localStorage:loc,sessionStorage:loc,MutationObserver:class{observe(){}disconnect(){}},Event:class{},CustomEvent:class{},navigator:{},location:{origin:'http://localhost',href:'http://localhost/',search:'',hash:'',pathname:'/'},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,addEventListener:noop,removeEventListener:noop,dispatchEvent:noop,matchMedia:()=>({matches:false}),scrollTo:noop,URL,URLSearchParams,crypto:require("node:crypto").webcrypto,structuredClone,Blob,TextDecoder,TextEncoder,Uint8Array,ArrayBuffer,performance:{now:()=>0}});
ctx.window=ctx;ctx.self=ctx;
const run=p=>vm.runInContext(fs.readFileSync(root+'/'+p,'utf8'),ctx,{filename:p});
run('js/vue.global.js');
let setup;ctx.Vue.createApp=arg=>{setup=arg.setup;const chain={component:()=>chain,mount:()=>{ctx.state=setup();}};return chain;};
ctx.MRI18N={language:'pl',subscribe:noop,t:x=>String(x)};ctx.MRTheme={set:noop};
for(const p of ['js/data/shifts.js','js/changelog.js','js/cptable.js','js/xlsx.js','js/workers/kpi.js','js/workers/common.js','js/mrbot-intelligence.js','js/stock-intelligence.js','js/obsada.js','js/obsada-module.js','js/obsada-merge.js','js/obsada-planner.js','js/obsada-team-intelligence.js','js/obsada-unified-history.js','js/obsada-controls.js','js/employee-processes.js','js/hub-signature.js','js/cloud-account.js','js/personal.js','js/obsada-shared-cloud.js','js/employee-process-cloud.js','js/team-admin.js','js/obsada-version-history.js','js/obsada-activity.js','js/notification-catalog.js','js/notification-center.js','js/app.js'])run(p);
const s=ctx.state;
assert(s);assert.equal(s.kpiDecNormThreshold.value,250);assert.equal(s.kpiNadweNormThreshold.value,650);assert.equal(s.kpiVasNormThreshold.value,650);
s.kpiNv.records=[{login:'PD01',group:'sinsay',shift:'AB',rodzaj:'NADWE',items:300,time:1,perHour:300},{login:'PD01',group:'sinsay',shift:'AB',rodzaj:'VAS',items:700,time:1,perHour:700}];
s.kpiNadweNormThreshold.value=250;s.kpiVasNormThreshold.value=750;
assert.equal(s.kpiStatsNadwe.value.above,1);assert.equal(s.kpiStatsVas.value.below,1);
s.kpiNadwe.statusFilter='below';assert.equal(s.kpiNadweFiltered.value.length,0);assert.equal(s.kpiVasFiltered.value.length,1);s.kpiNadwe.statusFilter='all';assert.equal(s.kpiNvReportRows.value.length,1);
s.kpiDec.records=[{login:'PD02',group:'sinsay',shift:'AB',items:500,time:2,perHour:250,tsu:5,sourceRows:[{excelRow:4,items:500,time:2,tsu:5}],period:{from:'2026-12-18 16:00:00',to:'2026-12-19 01:59:59'}}];s.kpiDec.fileName='sample.xlsx';
assert(!('totalTsu' in s.kpiStatsDec.value));assert.equal(s.kpiStatsDec.value.above,1);assert.equal(s.kpiDecPeriod.value.from,'2026-12-18 16:00:00');
s.intelOpenKpi('decoversell',s.kpiDec.records[0]);assert(!('tsu' in s.intelPanel.value));assert.equal(s.intelPanel.value.ruleKey,'decOversellRule');
assert(s.kpiTabLoaded('decoversell'));assert(s.kpiAnyLoaded.value);
let output;
ctx.XLSX.writeFile=(wb,name)=>{output={wb,name};};
s.kpiExportDec();
assert.equal(output.name,'MrRobot_Dec_Oversell_Norms.xlsx');
const exportRows=ctx.XLSX.utils.sheet_to_json(output.wb.Sheets['Dec Oversell'],{header:1});
assert(!exportRows[0].includes('NUMBER OF TSU'));assert.equal(exportRows[0][8],'STATUS');
s.kpiExportNadwe();
assert.equal(output.name,'MrRobot_NADWE_Norms.xlsx');
s.kpiExportVas();
assert.equal(output.name,'MrRobot_VAS_Norms.xlsx');
s.kpiExportNv();
assert(output.wb.SheetNames.length>0);
console.log('PASS individual Dec/NADWE/VAS XLSX and shared export');
console.log('PASS Vue setup & independent NV thresholds/filters, shared report, Dec stats/Intelligence');

const html=fs.readFileSync(root+'/index.html','utf8'),start=html.indexOf('>',html.indexOf('<div id="app"'))+1,end=html.lastIndexOf('</div>',html.indexOf('<script src="js/data/shifts.js"'));let compileErrors=[];
const render=ctx.Vue.compile(html.slice(start,end),{onError:e=>compileErrors.push(String(e.message))});
assert.equal(compileErrors.length,0);
s.view.value='kpi';
for(const tab of s.KPI_TABS){s.kpiTab.value=tab;try{render(ctx.Vue.proxyRefs(s),[]);}catch(e){console.error('RENDER FAILED',tab,e.message);throw e;}}
for(const tab of s.KPI_TABS.slice(0,6)){s.kpiStatsTab.value=tab;try{render(ctx.Vue.proxyRefs(s),[]);}catch(e){console.error('STATS RENDER FAILED',tab,e.message);throw e;}}
console.log('PASS full Vue template compiles and KPI tab VNodes render');

function walk(node,fn){if(!node)return;if(Array.isArray(node)){for(const n of node)walk(n,fn);return;}if(typeof node==='object'){fn(node);if(node.children)walk(node.children,fn);}}
function hasClass(vnode,name){let found=false;walk(vnode,n=>{if(typeof n.props?.class==='string'&&n.props.class.split(/\s+/).includes(name))found=true;});return found;}
s.kpiNv.records=[];s.kpiAudit.records=[];s.kpiScalanie.records=[];s.kpiRozk.records=[];
s.kpiDec.records=[
 {login:'PD02',group:'sinsay',shift:'AB',items:500,time:2,perHour:250},
 {login:'PD01',group:'sinsay',shift:'AB',items:100,time:2,perHour:50},
 {login:'PD03',group:'sinsay',shift:'AB',items:0,time:0,perHour:null},
 {login:'PD04',group:'sinsay',shift:'AB',items:1000,time:2,perHour:500}
];
s.kpiDec.fileName='sample.xlsx';s.kpiTab.value='stats';s.kpiStatsTab.value='decoversell';
assert(s.kpiHasAnyReport.value);assert.equal(s.kpiStatsView.value.rated,3);assert.equal(s.kpiStatsView.value.groups[0].rows.length,2);assert.equal(s.kpiStatsView.value.groups[1].rows.length,1);assert.equal(s.kpiStatsView.value.groups[2].rows.length,1);
assert.deepEqual(Array.from(s.kpiStatsView.value.groups[0].rows,r=>r.login),['PD02','PD04']);
let tree=render(ctx.Vue.proxyRefs(s),[]);
assert(hasClass(tree,'mr-kpi-stat-dashboard'),'Dec-only report must render statistics dashboard');
assert(!hasClass(tree,'mr-kpi-stat-empty'),'Dec-only report must not render no-report message');
assert(!hasClass(tree,'top-rank'),'Employee rankings must not render');
s.kpiStatsTab.value='audit';tree=render(ctx.Vue.proxyRefs(s),[]);assert(hasClass(tree,'mr-kpi-stat-empty'));assert(!hasClass(tree,'mr-kpi-stat-dashboard'));
s.kpiStatsTab.value='decoversell';s.kpiDec.records=[];tree=render(ctx.Vue.proxyRefs(s),[]);assert(hasClass(tree,'mr-kpi-stat-empty'));assert(s.kpiHasAnyReport.value,'valid zero-row workbook is still loaded');
console.log('PASS rendered Dec-only statistics; neutral threshold groups; no ranking; proper zero/no-report states');
const sample=(login,perHour,rodzaj)=>({login,group:'sinsay',shift:'AB',items:perHour,time:1,perHour,rodzaj,infoTime:0,auditTime:0,notice:0});
s.kpiAudit.records=[sample('PDA',400)];
s.kpiScalanie.records=[sample('PDS',200)];
s.kpiRozk.records=[sample('PDR',200,'SCAL')];
s.kpiNv.records=[sample('PDN',300,'NADWE'),sample('PDV',800,'VAS')];
s.kpiDec.records=[sample('PDD',250)];
for(const key of s.KPI_PROCESSES){
 s.kpiStatsTab.value=key;
 assert.equal(s.kpiStatsView.value.rows.length,1,key);
 assert(hasClass(render(ctx.Vue.proxyRefs(s),[]),'mr-kpi-stat-dashboard'),key);
}
console.log('PASS actual populated statistics dashboard in all six processes');
