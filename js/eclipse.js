/* Pointer effects are registered only while Eclipse Hub is mounted. */
(function(){
 'use strict';
 const root=document.documentElement,app=document.getElementById('app');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const fine=window.matchMedia('(hover: hover) and (pointer: fine)');
 let frame=0,cursor=null,x=0,y=0,lastPaint=-Infinity,card=null,target=null,listening=false;
 const hub=()=>root.dataset.theme==='dark'&&app?.dataset.activeModule==='hub'&&!document.hidden&&!reduced.matches&&fine.matches;
 function clearSpot(){if(card){card.classList.remove('mr-eclipse-spot-active');card.style.removeProperty('--eclipse-local-x');card.style.removeProperty('--eclipse-local-y');card=null;}}
 function clear(){
  if(frame){cancelAnimationFrame(frame);frame=0;}
  if(cursor){cursor.classList.remove('is-visible');cursor=null;}
  clearSpot();target=null;lastPaint=-Infinity;
 }
 function draw(now){
  frame=0;if(!hub()||!cursor?.isConnected){clear();return;}
  if(now-lastPaint<30){frame=requestAnimationFrame(draw);return;}
  lastPaint=now;
  const next=target?.closest?.('#app .mr-hub-three-column>.app-card[data-app]');
  const rect=next?.isConnected?next.getBoundingClientRect():null;
  if(next!==card)clearSpot();
  if(rect){
   card=next;
   card.style.setProperty('--eclipse-local-x',(x-rect.left)+'px');
   card.style.setProperty('--eclipse-local-y',(y-rect.top)+'px');
   card.classList.add('mr-eclipse-spot-active');
  }
  cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';cursor.classList.add('is-visible');
 }
 function move(e){
  if(e.pointerType==='touch'||!hub())return;
  const next=document.getElementById('mr-eclipse-cursor');
  if(!next){clear();return;}
  if(next!==cursor){clear();cursor=next;}
  x=e.clientX;y=e.clientY;target=e.target;
  if(!frame)frame=requestAnimationFrame(draw);
 }
 function out(e){if(!e.relatedTarget)clear();}
 function sync(){
  const active=hub()&&!!document.getElementById('mr-eclipse-cursor');
  if(active===listening)return;
  listening=active;
  if(active){
   document.addEventListener('pointermove',move,{passive:true});
   document.addEventListener('pointerout',out,{passive:true});
   window.addEventListener('scroll',clear,{passive:true});
  }else{
   document.removeEventListener('pointermove',move);
   document.removeEventListener('pointerout',out);
   window.removeEventListener('scroll',clear);clear();
  }
 }
 if(app)new MutationObserver(sync).observe(app,{childList:true,attributes:true,attributeFilter:['data-active-module']});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme']});
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('blur',clear);window.addEventListener('pagehide',clear);
 reduced.addEventListener?.('change',sync);fine.addEventListener?.('change',sync);sync();
})();

/* Original Atmosphere ribbon geometry, only the upper header canvas.
   Logical coordinates match the prototype; physical pixels capped at 1200 × 300,
   20 fps, no work in modules, hidden tabs or reduced-motion mode. */
(function(){
 'use strict';
 const root=document.documentElement;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const app=document.getElementById('app');
 let canvas=null,ctx=null,w=0,h=0,viewportH=0,frame=0,last=0,epoch=0;
 const allowed=()=>root.dataset.theme==='dark'&&app?.dataset.activeModule==='hub'&&canvas?.isConnected&&!document.hidden;
 const paletteA=['#0053ab','#52e3e3','#7c8eff','#ac58d8'];
 const paletteB=['#8161df','#3c8bea','#63d8ca','#406bb9'];
 function hue(hex,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const channels=[
   (.213+.787*c-.213*s)*r+(.715-.715*c-.715*s)*g+(.072-.072*c+.928*s)*b,
   (.213-.213*c+.143*s)*r+(.715+.285*c+.140*s)*g+(.072-.072*c-.283*s)*b,
   (.213-.213*c-.787*s)*r+(.715-.715*c+.715*s)*g+(.072+.928*c+.072*s)*b
  ].map(v=>Math.max(0,Math.min(255,Math.round(v))));
  return 'rgb('+channels.join(',')+')';
 }
 function ribbon(t,base,amp,phase,width,colors,alpha,angle){
  const steps=Math.max(42,Math.round(w/14)),pts=[];
  for(let i=0;i<=steps;i++){
   const u=i/steps,x=-w*.15+u*w*1.3;
   const y=base+Math.sin(u*6.9+phase+t*.22)*amp+Math.sin(u*12.6-phase+t*.15)*amp*.25+Math.cos(u*2.7+t*.18)*amp*.48;
   pts.push([x,y,.75+.3*Math.sin(u*6.4+phase),u*22+phase+t*.4]);
  }
  const grad=ctx.createLinearGradient(0,0,w,viewportH*.4);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),hue(c,angle)));
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let j=0;j<20;j++){
   const f=j/19,offset=(f-.5)*width;
   ctx.beginPath();
   for(let i=0;i<pts.length;i++){
    const [x,y,k,flutter]=pts[i],yy=y+offset*k+Math.sin(flutter+f*2.6)*width*.057;
    if(i===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
   }
   ctx.strokeStyle=grad;ctx.lineWidth=width/12;ctx.globalAlpha=alpha*Math.sin(Math.PI*f)*.42;ctx.stroke();
  }
  ctx.beginPath();pts.forEach(([x,y],i)=>{if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
  ctx.lineWidth=1.2;ctx.strokeStyle=grad;ctx.globalAlpha=alpha*.21;ctx.stroke();ctx.restore();
 }
 function draw(now){
  if(!ctx||!w||!h)return;
  ctx.clearRect(0,0,w,h);
  const t=(now-epoch)/1000,angle=t*Math.PI/6,top=Math.min(viewportH*.22,190),scale=Math.min(w/1200,1.25);
  ribbon(t,top*.49,67*scale,.6,140*scale,paletteA,.25,angle);
  ribbon(t,top*.86,52*scale,2.4,110*scale,paletteB,.16,angle);
 }
 function resize(){
  if(!canvas||!ctx)return;
  w=window.innerWidth;viewportH=window.innerHeight;h=Math.min(380,viewportH*.52);
  if(!w||!h)return;
  const d=Math.min(1,1200/w,300/h);
  canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  draw(performance.now());
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;}
 function tick(now){
  frame=0;if(!allowed()||reduced.matches)return;
  if(now-last>=50){last=now;draw(now);}
  frame=requestAnimationFrame(tick);
 }
 function start(){if(allowed()&&!reduced.matches&&ctx&&!frame)frame=requestAnimationFrame(tick);}
 function sync(){
  const next=root.dataset.theme==='dark'&&app?.dataset.activeModule==='hub'?document.getElementById('mr-eclipse-waves'):null;
  if(next===canvas){if(!allowed())stop();else start();return;}
  stop();canvas=next;ctx=null;
  if(!canvas)return;
  try{ctx=canvas.getContext('2d',{alpha:true});}catch(_){}
  if(!ctx)return;
  epoch=performance.now();last=0;resize();
  canvas.parentElement.classList.add('mr-waves-ready');start();
 }
 // Direct children only: no observer inside large work-module tables.
 if(app)new MutationObserver(sync).observe(app,{childList:true,attributes:true,attributeFilter:['data-active-module']});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme']});
 window.addEventListener('resize',()=>{if(allowed())resize();},{passive:true});
 function visibility(){root.classList.toggle('mr-eclipse-paused',document.hidden);if(document.hidden)stop();else sync();}
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',()=>{root.classList.add('mr-eclipse-paused');stop();});
 window.addEventListener('pageshow',visibility);
 reduced.addEventListener?.('change',()=>{stop();if(allowed()){if(reduced.matches)draw(epoch);else start();}});
 sync();
})();
