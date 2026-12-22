/* Seasonal preferences: independent of Vue and existing theme storage. */
(()=>{'use strict';const root=document.documentElement;const keys=['snow','lights','caps'];const prefs={};for(const k of keys){try{prefs[k]=localStorage.getItem('mr.holiday.'+k)!=='off'}catch{prefs[k]=true}root.dataset['holiday'+k]=prefs[k]?'on':'off'}
function sync(){for(const el of document.querySelectorAll('[data-holiday-toggle]'))el.checked=prefs[el.dataset.holidayToggle]}
document.addEventListener('change',e=>{const k=e.target.dataset?.holidayToggle;if(!keys.includes(k))return;prefs[k]=e.target.checked;root.dataset['holiday'+k]=prefs[k]?'on':'off';try{localStorage.setItem('mr.holiday.'+k,prefs[k]?'on':'off')}catch{}});
const observer=new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.('[data-holiday-toggle],.mr-holiday-settings')||n.querySelector?.('[data-holiday-toggle]')))))sync()});observer.observe(document.body,{childList:true,subtree:true});sync();document.addEventListener('visibilitychange',()=>root.classList.toggle('mr-holiday-paused',document.hidden));})();


/* Evergreen: one full-history tree assembled from overlapping photographic branch
   sections. Only viewport-adjacent sections are attached. No application state. */
(()=>{
 'use strict';
 const root=document.documentElement;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const desktop=window.matchMedia('(min-width: 721px)');
 const images=['assets/holiday/evergreen-tree-deluxe.webp','assets/holiday/evergreen-tree.webp'];
 const palette=['#ffe2a0','#fff2c4','#f88672','#87e2d0','#bbdbff'];
 // Coordinates correspond to bulbs/reflective ornaments in the original 793 × 1983 assets.
 const lamps=[
 [[373,255,0],[423,271,1],[289,475,0],[347,512,1],[239,836,2],[271,858,1],[137,909,0],[208,1007,0],[271,1082,3],[171,1193,0],[114,1237,3],[329,1247,1],[293,1405,0],[81,1479,0],[355,1504,0],[215,1590,0],[76,1627,1],[397,907,2]],
 [[390,251,0],[365,298,1],[342,385,0],[314,539,1],[349,582,0],[288,646,1],[329,794,0],[245,880,1],[317,920,0],[290,1083,0],[207,1226,1],[228,1277,0],[188,1417,1],[170,1518,0],[318,1579,1],[225,1700,0]]
 ];
 const reflections=[[[313,339,12],[185,619,16],[280,710,14],[289,981,13],[148,1087,18],[139,1389,18],[251,1538,12]],[[343,449,7],[313,683,7],[238,786,8],[332,1006,8],[260,1138,8],[123,1429,8],[275,1531,7]]];
 const sequence=[[0,720],[1,840],[0,865],[1,975],[0,800],[1,780],[0,900],[1,900]];
 let rail=null,stage=null,resize=null,raf=0,layout=[],lastH=-1,lastW=-1;
 const mounted=new Map();
 function planSections(height,width){
  const scale=width/793, whole=1983*scale;
  if(height<=0||width<=0)return [];
  if(height<=whole+80)return [{role:'single',asset:0,start:0,y:0,h:whole,fade:0}];
  const crownH=900*scale,baseH=733*scale,bodyH=720*scale,overlap=122*scale;
  const baseTop=height-baseH;
  const first=crownH-overlap;
  const gap=Math.max(0,baseTop-first);
  const count=Math.max(1,Math.ceil(gap/(bodyH-overlap)));
  const step=gap/count;
  const parts=[{role:'crown',asset:0,start:0,y:0,h:crownH,fade:overlap}];
  for(let i=0;i<count;i++){
   const [asset,start]=sequence[i%sequence.length];
   parts.push({role:'branch',asset,start,y:first+i*step,h:bodyH,fade:Math.min(overlap,bodyH-step)});
  }
  parts.push({role:'base',asset:0,start:1250,y:baseTop,h:baseH,fade:overlap});
  return parts;
 }
 function overlay(asset){
  let markup='<svg viewBox="0 0 793 1983" aria-hidden="true" focusable="false">';
  if(asset===0)markup+='<circle class="mr-tree-star-glow" cx="398" cy="122" r="20" fill="#ffd46c"/>';
  lamps[asset].forEach(([x,y,color],i)=>{
   const c=palette[color],phase=(i*1.19+asset*.9).toFixed(2),speed=(3.4+(i%5)*.57).toFixed(2);
   const style='--mr-phase:-'+phase+'s;--mr-speed:'+speed+'s';
   markup+='<g class="'+(color>=2?'mr-tree-color-shift':'')+'" style="'+style+'"><circle class="mr-tree-halo" cx="'+x+'" cy="'+y+'" r="13" fill="'+c+'"/><path class="mr-tree-twinkle" d="M'+(x-10)+' '+y+'h20 M'+x+' '+(y-10)+'v20" fill="none" stroke="'+c+'" stroke-width="1.5" stroke-linecap="round"/><circle class="mr-tree-twinkle" cx="'+x+'" cy="'+y+'" r="2.6" fill="#fffbed"/></g>';
  });
  reflections[asset].forEach(([x,y,r],i)=>{markup+='<ellipse class="mr-tree-shine" cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+(r*.55)+'" fill="#fff0c8" style="--mr-phase:-'+(i*1.77).toFixed(2)+'s;--mr-speed:'+(5.8+i%4)+'s"/>'});
  return markup+'</svg>';
 }
 function createPart(part,width){
  const section=document.createElement('div');
  section.className='mr-release-branch';
  section.dataset.role=part.role;
  section.style.top=part.y+'px';
  section.style.height=part.h+'px';
  section.style.setProperty('--mr-branch-fade',Math.max(1,part.fade)+'px');
  section.style.setProperty('--mr-source-offset',(-part.start*width/793)+'px');
  section.innerHTML='<div class="mr-release-branch-art"><img alt="" width="793" height="1983" decoding="async" draggable="false" src="'+images[part.asset]+'">'+overlay(part.asset)+'</div>';
  if(part.role==='single')section.style.maskImage='none';
  return section;
 }
 function dropMounted(){for(const node of mounted.values())node.remove();mounted.clear()}
 function clear(){
  if(rail)rail.classList.remove('mr-release-sections-active');
  dropMounted();
  if(stage)stage.remove();
  if(resize)resize.disconnect();
  if(raf)cancelAnimationFrame(raf);
  rail=stage=resize=null;raf=0;layout=[];lastH=lastW=-1;
 }
 function draw(){
  raf=0;
  if(!rail?.isConnected||!stage||root.dataset.holidaylights==='off'||reduced.matches||!desktop.matches||document.hidden)return;
  const box=rail.getBoundingClientRect(),width=stage.clientWidth,height=box.height;
  if(!width||!height)return;
  if(Math.abs(height-lastH)>1||Math.abs(width-lastW)>1){
   layout=planSections(height,width);lastH=height;lastW=width;dropMounted();
  }
  const vh=window.innerHeight||document.documentElement.clientHeight||800;
  const from=Math.max(0,-box.top-vh*.9),to=Math.min(height,-box.top+vh*1.9);
  // Positions are absolute within the page, so branches travel at normal scroll speed.
  for(let i=0;i<layout.length;i++){
   const part=layout[i];const visible=part.y+part.h>=from&&part.y<=to;
   if(visible&&!mounted.has(i)){
    const node=createPart(part,width);node.dataset.sectionIndex=String(i);
    // Keep paint order identical to the layout even when scrolling backwards.
    const next=[...stage.children].find(el=>Number(el.dataset.sectionIndex)>i);
    stage.insertBefore(node,next||null);mounted.set(i,node);
   }else if(!visible&&mounted.has(i)){mounted.get(i).remove();mounted.delete(i)}
  }
 }
 function schedule(){if(rail&&!raf)raf=requestAnimationFrame(draw)}
 function scan(){
  const target=root.dataset.theme==='evergreen'&&root.dataset.holidaylights!=='off'&&!reduced.matches&&desktop.matches?document.querySelector('.mr-release-tree'):null;
  if(target===rail){schedule();return}
  clear();if(!target)return;
  rail=target;stage=document.createElement('div');stage.className='mr-release-tree-stage';stage.setAttribute('aria-hidden','true');
  rail.appendChild(stage);rail.classList.add('mr-release-sections-active');
  if(typeof ResizeObserver==='function'){resize=new ResizeObserver(schedule);resize.observe(rail);resize.observe(stage)}
  schedule();
 }
 const relevant=node=>node.nodeType===1&&(node.matches?.('.mr-release-tree')||node.querySelector?.('.mr-release-tree'));
 new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(relevant)))scan()}).observe(document.body,{childList:true,subtree:true});
 new MutationObserver(scan).observe(root,{attributes:true,attributeFilter:['data-theme','data-holidaylights']});
 window.addEventListener('scroll',schedule,{passive:true,capture:true});
 window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',scan);desktop.addEventListener('change',scan);
 scan();
})();
