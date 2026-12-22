'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
class Element {
 constructor(tag){this.tag=tag;this.attrs={};this.style={};this.dataset={};this.children=[];this.visible=true;}
 setAttribute(k,v){this.attrs[k]=String(v);}
 get firstElementChild(){return this.children[0];}
 append(e){this.children.push(e);e.parentNode=this;}
 removeChild(e){this.children=this.children.filter(x=>x!==e);e.parentNode=null;}
 replaceChildren(...e){this.children.forEach(c=>c.parentNode=null);this.children=[];e.forEach(c=>this.append(c));}
 getTotalLength(){return 30;}
 getClientRects(){return this.visible?[{}]:[];}
 animate(frames,options){const a={cancelled:false,cancel(){this.cancelled=true}};animations.push(a);return a;}
}
let clock=0,next=0,timers=new Map(),animations=[],handlers=new Map(),mediaHandlers=new Map();
const reduced={matches:false,addEventListener:(k,v)=>mediaHandlers.set(k,v),removeEventListener:(k,v)=>{assert.equal(mediaHandlers.get(k),v);mediaHandlers.delete(k)}};
const document={hidden:false,createElementNS:(ns,tag)=>new Element(tag),addEventListener:(k,v)=>handlers.set(k,v),removeEventListener:(k,v)=>{assert.equal(handlers.get(k),v);handlers.delete(k)}};
const ctx={window:null,document,matchMedia:()=>reduced,setTimeout:(fn,delay)=>{timers.set(++next,{fn,t:clock+delay});return next;},clearTimeout:id=>timers.delete(id)};
ctx.window=ctx;vm.runInNewContext(read('js/hub-signature.js'),ctx);
const api=ctx.MRHubSignature,langs=Object.keys(api.names);
assert.equal(langs.length,13);
for(let n=0;n<2000;n++){
 const a=api.shuffled();assert.equal(new Set(a.map(x=>x[0])).size,13);
 for(let i=1;i<a.length;i++)assert.notEqual(a[i][1],a[i-1][1]);
 const east=a.map((x,i)=>['ja','zh','ko'].includes(x[0])?i:-1).filter(i=>i>=0);
 assert(east[0]>=1&&east[0]<=3);assert(east[1]>=5&&east[1]<=7);assert(east[2]>=9&&east[2]<=10);
 assert.equal(a[12][0],'en');
}
const stage=new Element('span'),controller=api.mount(stage),seen=new Set;
let previous='',overlapSeen=false;
while(timers.size){
 if(stage.children.length===2)overlapSeen=true;
 if(stage.dataset.language!==previous){seen.add(stage.dataset.language);previous=stage.dataset.language;assert(stage.children[0]?.tag==='svg');}
 const [id,task]=[...timers].sort((a,b)=>a[1].t-b[1].t)[0];timers.delete(id);clock=task.t;task.fn();
 assert(clock<120000);
}
assert(overlapSeen);assert.equal(stage.children.length,1);assert.equal(seen.size,13);assert.equal(stage.dataset.language,'en');assert(animations.length>50);assert(animations.every(x=>x.cancelled));
controller.destroy();assert(!handlers.size&&!mediaHandlers.size);
const stage2=new Element('span'),c2=api.mount(stage2);assert(timers.size);c2.destroy();assert(!timers.size&&!handlers.size);
reduced.matches=true;
const stage3=new Element('span'),c3=api.mount(stage3);assert.equal(stage3.dataset.language,'en');assert.equal(timers.size,0);c3.destroy();reduced.matches=false;
const stage4=new Element('span'),c4=api.mount(stage4);document.hidden=true;handlers.get('visibilitychange')();assert.equal(stage4.dataset.language,'en');assert(!timers.size);c4.destroy();document.hidden=false;
const stage5=new Element('span');stage5.visible=false;const c5=api.mount(stage5);assert(!timers.size);assert.equal(stage5.dataset.language,'en');c5.destroy();
const html=read('index.html'),sw=read('sw.js'),css=read('css/hub-signature.css'),app=read('js/app.js');
for(const asset of ['css/hub-signature.css','js/hub-signature.js','js/app.js','js/changelog.js']){
 const url=asset+'?v=3.32.0-signature-fix1';assert(html.includes(url));assert(sw.includes("'"+url+"'"));
}
assert(html.indexOf('js/hub-signature.js')<html.indexOf('js/app.js'));
assert(html.includes('<mr-hub-signature></mr-hub-signature>'));
assert(app.includes("component('mr-hub-signature'"));
assert(css.includes('var(--ios-text)'));assert(css.includes('data:font/woff;base64,'));
assert(!/word-replay|prototype-toast|theme-pick/.test(read('js/hub-signature.js')));
assert(read('js/changelog.js').includes('"version":"3.32.0"'));
console.log('PASS 13 unique languages, stroke animation, static final, reduced motion, hidden and unmounted cancellation, offline cache and Vue wiring');
