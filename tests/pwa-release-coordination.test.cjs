'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const source=read('js/pwa-register.js'),html=read('index.html'),sw=read('sw.js'),app=read('js/app.js');
const build=html.match(/name="mr-app-build" content="([^"]+)"/)[1];
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function fixture({waitingBuild=build,modal=true,success=false,oldWorker=false}={}){
 let active=modal,reloads=0,skip=0,successKey=success?String(Date.now()):null;
 const listeners={window:{},sw:{},reg:{}};
 const add=store=>(e,f)=>{(store[e]??=[]).push(f);};
 const fire=(store,e,args={})=>{for(const f of store[e]||[])f(args);};
 function el(){return {style:{},children:[],attrs:{},events:{},appendChild(o){this.children.push(o);},setAttribute(k,v){this.attrs[k]=v;},addEventListener(e,f){this.events[e]=f;}};}
 class Channel{constructor(){const p1={close(){},onmessage:null};this.port1=p1;this.port2={postMessage(data){p1.onmessage?.({data});}};}}
 const worker={postMessage(message,ports){if(message.type==='GET_VERSION')ports[0].postMessage(oldWorker?{type:'VERSION',revision:'legacy'}:{type:'VERSION',build:waitingBuild});else if(message.type==='SKIP_WAITING')skip++;}};
 const reg={waiting:worker,installing:null,update:()=>Promise.resolve(),addEventListener:add(listeners.reg)};
 const svc={controller:{},register:()=>Promise.resolve(reg),addEventListener:add(listeners.sw)};
 const body=el(),doc={body,readyState:'complete',createElement:el,querySelector:()=>({content:build}),addEventListener(){}};
 const w={MRI18N:{language:'en'},MRStartupModalActive:()=>active,MessageChannel:Channel,addEventListener:add(listeners.window)};
 const ctx={window:w,document:doc,navigator:{serviceWorker:svc,onLine:true},location:{protocol:'https:',hostname:'example.org',reload(){reloads++;}},MessageChannel:Channel,sessionStorage:{getItem(){return successKey;},removeItem(){successKey=null;},setItem(k,v){successKey=v;}},Date,Promise,Number,setTimeout:()=>1,clearTimeout(){},setInterval(){}};
 vm.runInNewContext(source,ctx);
 const pill=body.children[0];
 return {pill,reg,worker,open(){active=true;fire(listeners.window,'mr-startup-modal-change');},dismiss(){active=false;fire(listeners.window,'mr-startup-modal-change');},activate(){reg.waiting=null;fire(listeners.sw,'controllerchange');},click(){pill.children[2].events.click();},get reloads(){return reloads;},get skip(){return skip;}};
}
test('exact waiting build already loaded: startup modal and update card never duplicate',async()=>{
 const f=fixture();await flush();assert.equal(f.pill.style.display,'none');f.dismiss();await flush();assert.equal(f.pill.style.display,'none');assert.equal(f.reloads,0);assert.equal(f.skip,0);
});
test('genuinely different waiting build is offered after startup and only explicit click activates',async()=>{
 const f=fixture({waitingBuild:'next-build'});await flush();assert.equal(f.pill.style.display,'none');f.dismiss();await flush();assert.equal(f.pill.style.display,'flex');f.click();assert.equal(f.skip,1);assert.equal(f.reloads,0);f.activate();assert.equal(f.reloads,1);
});
test('legacy worker with unknown build is deferred, not discarded',async()=>{
 const f=fixture({oldWorker:true});await flush();assert.equal(f.pill.style.display,'none');f.dismiss();await flush();assert.equal(f.pill.style.display,'flex');assert.equal(f.skip,0);
});
test('other tab activation does not reload, and stale card cannot reload work',async()=>{
 const f=fixture({waitingBuild:'other',modal:false});await flush();assert.equal(f.pill.style.display,'flex');f.activate();assert.equal(f.pill.style.display,'none');f.click();assert.equal(f.reloads,0);
});
test('installation confirmation only appears when no startup modal is active',async()=>{
 const modal=fixture({success:true,modal:true});await flush();assert.equal(modal.pill.style.display,'none');modal.dismiss();await flush();assert.equal(modal.pill.style.display,'none');
 const normal=fixture({success:true,modal:false});await flush();assert.equal(normal.pill.attrs['data-update-state'],'success');assert.equal(normal.pill.style.display,'flex');
});
test('release notice stays in inbox but not in popup queue; app and worker share a build marker',()=>{
 assert.equal(sw.match(/const APP_BUILD = '([^']+)'/)[1],build);
 const fn=app.slice(app.indexOf('function offerNotificationPopup(events)'),app.indexOf('const notifications=window.MRNotificationCenter'));
 const offered=[];const offer=vm.runInNewContext(fn+';offerNotificationPopup',{notificationsOpen:{value:false},personal:{gate:false,cloud:{open:false}},document:{visibilityState:'visible'},obsadaActivityOpen:()=>false,view:{value:'hub'},notificationPopup:{offer:events=>offered.push(events)}});
 offer([{source:'release'}]);assert.equal(offered.length,0);offer([{source:'release'},{source:'app'}]);assert.equal(offered[0].length,1);assert.equal(offered[0][0].source,'app');
 assert.match(app,/notifications.put\(\{id:'release:'\+latestChangelog.version,source:'release'/);
 assert.match(sw,/event.ports\[0\].postMessage\(info\)/);
});
