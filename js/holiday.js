/* Seasonal preferences: independent of Vue and existing theme storage. */
(()=>{'use strict';const root=document.documentElement;const keys=['snow','lights','caps'];const prefs={};for(const k of keys){try{prefs[k]=localStorage.getItem('mr.holiday.'+k)!=='off'}catch{prefs[k]=true}root.dataset['holiday'+k]=prefs[k]?'on':'off'}
function sync(){for(const el of document.querySelectorAll('[data-holiday-toggle]'))el.checked=prefs[el.dataset.holidayToggle]}
document.addEventListener('change',e=>{const k=e.target.dataset?.holidayToggle;if(!keys.includes(k))return;prefs[k]=e.target.checked;root.dataset['holiday'+k]=prefs[k]?'on':'off';try{localStorage.setItem('mr.holiday.'+k,prefs[k]?'on':'off')}catch{}});
const app=document.getElementById('app');
const observer=new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.('[data-holiday-toggle],.mr-holiday-settings')||n.querySelector?.('[data-holiday-toggle]')))))sync()});
let observing=false;
function settingsScope(){const active=app?.dataset.activeModule==='settings'&&root.dataset.theme==='evergreen';if(active===observing)return;observing=active;observer.disconnect();if(active){observer.observe(app,{childList:true,subtree:true});sync()}}
if(app)new MutationObserver(settingsScope).observe(app,{attributes:true,attributeFilter:['data-active-module']});
new MutationObserver(settingsScope).observe(root,{attributes:true,attributeFilter:['data-theme']});
settingsScope();document.addEventListener('visibilitychange',()=>root.classList.toggle('mr-holiday-paused',document.hidden));})();

/* Evergreen: one seamless tree travels through the entire release history.
   Decorative only; no application state or Vue mutations. */
(()=>{
 'use strict';
 const root=document.documentElement,app=document.getElementById('app');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const desktop=window.matchMedia('(min-width: 721px)');
 let rail=null,frame=null,art=null,resize=null,raf=0;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 function clear(){
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(rail)rail.classList.remove('mr-release-scroll-active');
  if(frame)frame.style.transform='';
  if(art)art.style.transform='';
  if(resize)resize.disconnect();
  rail=frame=art=resize=null;
 }
 function draw(){
  raf=0;
  if(!rail?.isConnected||root.dataset.holidaylights==='off'||reduced.matches||!desktop.matches||document.hidden)return;
  const box=rail.getBoundingClientRect();
  const travel=Math.max(0,box.height-frame.clientHeight);
  const position=clamp(12-box.top,0,travel);
  // The actual rail height covers every release, irrespective of entry count or language.
  const progress=travel>0?clamp(position/travel,0,1):0;
  const imageTravel=Math.max(0,art.offsetHeight-frame.clientHeight);
  // Keep the gifts below the visible window until the last tenth of the history.
  // The first part starts slightly faster, then continues without stopping or resetting.
  const gate=.90;
  const giftTop=art.offsetHeight*(1715/1983);
  const beforeGifts=clamp(giftTop-frame.clientHeight-10,0,imageTravel);
  const q=progress/gate;
  const offset=progress<=gate
   ?beforeGifts*(.65*q+.35*(1-Math.pow(1-q,2)))
   :beforeGifts+(imageTravel-beforeGifts)*((progress-gate)/(1-gate));
  frame.style.transform='translate3d(0,'+position+'px,0)';
  art.style.transform='translate3d(0,'+(-offset)+'px,0)';
 }
 function schedule(){if(rail&&!raf)raf=requestAnimationFrame(draw)}
 function scan(){
  const target=app?.dataset.activeModule==='changelog'&&root.dataset.theme==='evergreen'&&root.dataset.holidaylights!=='off'&&!reduced.matches&&desktop.matches?document.querySelector('.mr-release-tree'):null;
  if(target===rail){schedule();return}
  clear();
  if(!target)return;
  rail=target;frame=rail.querySelector('.mr-release-tree-window');art=rail.querySelector('.mr-release-tree-image');
  if(!frame||!art){clear();return}
  rail.classList.add('mr-release-scroll-active');
  if(typeof ResizeObserver==='function'){resize=new ResizeObserver(schedule);resize.observe(rail);resize.observe(art)}
  schedule();
 }
 const relevant=node=>node.nodeType===1&&(node.matches?.('.mr-release-tree')||node.querySelector?.('.mr-release-tree'));
 // The release tree may change while rendering history, but working tables
 // must never trigger subtree scans.
 const treeObserver=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(relevant)))scan()});
 let observing=false;
 function scope(){
  const active=app?.dataset.activeModule==='changelog'&&root.dataset.theme==='evergreen';
  if(active!==observing){observing=active;treeObserver.disconnect();if(active)treeObserver.observe(app,{childList:true,subtree:true});}
  scan();
 }
 if(app)new MutationObserver(scope).observe(app,{attributes:true,attributeFilter:['data-active-module']});
 new MutationObserver(scope).observe(root,{attributes:true,attributeFilter:['data-theme','data-holidaylights']});
 window.addEventListener('scroll',schedule,{passive:true,capture:true});
 window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',scan);desktop.addEventListener('change',scan);
 scope();
})();
