/* Only the mounted Hub cursor gets position updates, on its own compositor layer.
   No layout reads, inherited style changes, observer of application DOM or idle loop. */
(function(){
 'use strict';
 const root=document.documentElement;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const fine=window.matchMedia('(hover: hover) and (pointer: fine)');
 let frame=0,cursor=null,x=0,y=0,lastPaint=-Infinity;
 function clear(){
  if(frame){cancelAnimationFrame(frame);frame=0;}
  if(cursor){cursor.classList.remove('is-visible');cursor=null;}
  lastPaint=-Infinity;
 }
 function draw(now){
  frame=0;
  if(!cursor?.isConnected||root.dataset.theme!=='dark'||document.hidden||reduced.matches||!fine.matches){clear();return;}
  if(now-lastPaint<30){frame=requestAnimationFrame(draw);return;}
  lastPaint=now;
  cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';
  cursor.classList.add('is-visible');
 }
 function move(e){
  if(e.pointerType==='touch'||root.dataset.theme!=='dark'||document.hidden||reduced.matches||!fine.matches)return;
  // Element does not exist in work modules or any other theme.
  const next=document.getElementById('mr-eclipse-cursor');
  if(!next){clear();return;}
  if(next!==cursor){clear();cursor=next;}
  x=e.clientX;y=e.clientY;
  if(!frame)frame=requestAnimationFrame(draw);
 }
 document.addEventListener('pointermove',move,{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear();},{passive:true});
 document.addEventListener('visibilitychange',clear);
 window.addEventListener('blur',clear);
 window.addEventListener('pagehide',clear);
 window.addEventListener('scroll',clear,{passive:true});
 reduced.addEventListener?.('change',clear);
 fine.addEventListener?.('change',clear);
 new MutationObserver(clear).observe(root,{attributes:true,attributeFilter:['data-theme']});
})();
