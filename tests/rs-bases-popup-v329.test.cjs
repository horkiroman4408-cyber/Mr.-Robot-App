const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const root=require('path').resolve(__dirname,'..');
const storage=new Map([['mrrobot.kpi.norm-thresholds.v1',JSON.stringify({audit:360,scalanie:130,rozk:90,nv:650})]]);
const loc={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const noop=()=>{},classList={add:noop,remove:noop,toggle:noop,contains:()=>false};
const document={createElement(){return {style:{},classList,setAttribute:noop,append:noop,remove:noop,set innerHTML(x){const dec=v=>v.replace(/&(?:amp|lt|gt|quot|apos|#39);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[m]);this.textContent=dec(x);this.children=[{getAttribute:()=>dec(x.slice(10,-2))}]},textContent:''}},documentElement:{dataset:{theme:'light'},classList},body:{classList},getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,removeEventListener:noop,dispatchEvent:noop,baseURI:'http://localhost/'};
const handlers=new Map();
const ctx=vm.createContext({console,document,localStorage:loc,sessionStorage:loc,MutationObserver:class{observe(){}disconnect(){}},Event:class{},CustomEvent:class{},navigator:{},location:{origin:'http://localhost',href:'http://localhost/'},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,addEventListener:(type,fn)=>{if(!handlers.has(type))handlers.set(type,[]);handlers.get(type).push(fn);},removeEventListener:noop,dispatchEvent:noop,matchMedia:()=>({matches:false}),scrollTo:noop,URL,Blob,TextDecoder,TextEncoder,Uint8Array,ArrayBuffer,performance:{now:()=>0}});
ctx.window=ctx;ctx.self=ctx;
const run=p=>vm.runInContext(fs.readFileSync(root+'/'+p,'utf8'),ctx,{filename:p});
run('js/vue.global.js');
let setup;ctx.Vue.createApp=arg=>{setup=arg.setup;const chain={component:()=>chain,mount:()=>{ctx.state=setup();}};return chain;};
ctx.MRI18N={language:'pl',subscribe:noop,t:x=>String(x)};ctx.MRTheme={set:noop};
for(const p of ['js/data/shifts.js','js/changelog.js','js/cptable.js','js/xlsx.js','js/workers/kpi.js','js/workers/common.js','js/mrbot-intelligence.js','js/stock-intelligence.js','js/obsada.js','js/obsada-module.js','js/obsada-merge.js','js/obsada-planner.js','js/obsada-team-intelligence.js','js/obsada-unified-history.js','js/obsada-controls.js','js/employee-processes.js','js/app.js'])run(p);

const s=ctx.state;
const html=fs.readFileSync(root+'/index.html','utf8'),start=html.indexOf('>',html.indexOf('<div id="app"'))+1,end=html.lastIndexOf('</div>',html.indexOf('<script src="js/data/shifts.js"'));
const render=ctx.Vue.compile(html.slice(start,end));
function find(node,pred){
 if(!node||typeof node!=='object')return;
 if(Array.isArray(node)){for(const child of node){const n=find(child,pred);if(n)return n;}return;}
 if(pred(node))return node;
 return find(node.children,pred);
}
const cls=c=>n=>typeof n.props?.class==='string'&&n.props.class.split(/\s+/).includes(c);
const tree=()=>render(ctx.Vue.proxyRefs(s),[]);
const elements=()=>{const t=tree();return {panel:find(t,n=>n.props?.id==='rs-upload-block'),button:find(t,cls('mr-rs-base-toggle')),count:find(t,cls('mr-rs-base-count')),overlay:find(t,cls('mr-rs-base-overlay'))};};
(async()=>{
 s.view.value='rs';s.rsView.value='cards';await ctx.Vue.nextTick();
 let e=elements();assert(e.panel&&e.button);assert.equal(e.panel.props['aria-hidden'],'true');assert.equal(e.panel.props.inert,true);assert.equal(e.button.props['aria-expanded'],'false');assert.equal(e.count.children,'0/2');assert(!e.overlay);
 assert(find(e.panel,n=>n.props?.['data-mr-mp-base-input']==='true'));assert(find(e.panel,n=>n.props?.id==='rs-drop-rs'));
 e.button.props.onClick();assert(s.rsBasesOpen.value);e=elements();assert.equal(e.panel.props['aria-hidden'],'false');assert.equal(e.panel.props.inert,false);assert.equal(e.button.props['aria-expanded'],'true');assert(e.overlay);
 s.toteMp.records=[{ean:'100',qty:1}];s.toteMp.fileName='mp.xlsx';assert.equal(elements().count.children,'1/2');
 s.toteRs.records=[{ean:'100',qty:1}];s.toteRs.fileName='rs.xlsx';assert.equal(elements().count.children,'2/2');
 assert(s.rsBasesOpen.value,'menu must not close automatically after import');
 e=elements();e.overlay.props.onClick();assert(!s.rsBasesOpen.value);assert.equal(elements().count.children,'2/2');
 assert(find(elements().panel,n=>n.props?.['data-mr-mp-base-input']==='true'),'Bridge must retain MP input when closed');
 elements().button.props.onClick();for(const f of handlers.get('keydown')||[])f({key:'Escape'});assert(!s.rsBasesOpen.value);
 elements().button.props.onClick();s.rsView.value='manual';await ctx.Vue.nextTick();assert(!s.rsBasesOpen.value);s.rsView.value='cards';await ctx.Vue.nextTick();assert.equal(elements().button.props['aria-expanded'],'false');
 assert.equal(s.toteMp.fileName,'mp.xlsx');assert.equal(s.toteRs.fileName,'rs.xlsx');
 console.log('PASS RS popup: closed by default, both original inputs always present, counter 0/2 -> 1/2 -> 2/2, closes manually/Escape/navigation, preserves loaded files.');
})().catch(e=>{console.error(e);process.exitCode=1;});
