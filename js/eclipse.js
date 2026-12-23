/* Eclipse surface lighting: delegated, at most one update per frame.
   Internal theme id stays "dark"; no storage, timers, clicks or operational handlers. */
(function(){
 'use strict';
 const root=document.documentElement;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const selector='#app .mr-hub-three-column>.app-card[data-app]';
 let frame=0,active=null,activeButton=null,last=null;
 const buttonSelector=selector+' .launch-btn';
 const allowed=()=>root.dataset.theme==='dark'&&!document.hidden&&!reduced.matches;
 function clearCard(){if(active){active.classList.remove('mr-eclipse-active');active.style.removeProperty('--eclipse-card-x');active.style.removeProperty('--eclipse-card-y');active=null;}}
 function clearButton(){if(activeButton){activeButton.classList.remove('mr-eclipse-button-active');activeButton.style.removeProperty('--eclipse-button-x');activeButton.style.removeProperty('--eclipse-button-y');activeButton=null;}}
 function clear(){
  if(frame){cancelAnimationFrame(frame);frame=0;}
  last=null;clearCard();clearButton();delete root.dataset.eclipsePointer;
  root.style.removeProperty('--mr-eclipse-x');root.style.removeProperty('--mr-eclipse-y');
 }
 function draw(){
  frame=0;if(!allowed()||!last){clear();return;}
  const {x,y,target}=last;
  root.style.setProperty('--mr-eclipse-x',x+'px');root.style.setProperty('--mr-eclipse-y',y+'px');root.dataset.eclipsePointer='on';
  const button=target?.closest?.(buttonSelector);
  if(button!==activeButton)clearButton();
  if(button?.isConnected){const r=button.getBoundingClientRect();button.style.setProperty('--eclipse-button-x',(x-r.left)+'px');button.style.setProperty('--eclipse-button-y',(y-r.top)+'px');button.classList.add('mr-eclipse-button-active');activeButton=button;}
  const card=target?.closest?.(selector);
  if(card!==active)clearCard();
  if(card?.isConnected){
   const r=card.getBoundingClientRect();
   card.style.setProperty('--eclipse-card-x',(x-r.left)+'px');card.style.setProperty('--eclipse-card-y',(y-r.top)+'px');
   card.classList.add('mr-eclipse-active');active=card;
  }
 }
 document.addEventListener('pointermove',e=>{
  if(!allowed()||e.pointerType==='touch')return;
  last={x:e.clientX,y:e.clientY,target:e.target};
  if(!frame)frame=requestAnimationFrame(draw);
 },{passive:true});
 document.addEventListener('pointerdown',e=>{
  if(!allowed()||e.button!==0)return;
  const button=e.target?.closest?.(buttonSelector);if(!button?.isConnected||typeof button.animate!=='function')return;
  const r=button.getBoundingClientRect(),ripple=document.createElement('span');ripple.className='mr-eclipse-ripple';ripple.setAttribute('aria-hidden','true');
  ripple.style.left=(e.clientX-r.left)+'px';ripple.style.top=(e.clientY-r.top)+'px';
  button.append(ripple);const anim=ripple.animate([{transform:'translate(-50%,-50%) scale(0)',opacity:.35},{transform:'translate(-50%,-50%) scale('+Math.max(r.width,r.height)/14+')',opacity:0}],{duration:420,easing:'ease-out'});
  anim.finished.then(()=>ripple.remove(),()=>ripple.remove());
 },{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear();},{passive:true});
 window.addEventListener('blur',clear);
 window.addEventListener('pagehide',clear);
 window.addEventListener('scroll',clear,{passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){root.dataset.eclipsePaused='on';clear();}
  else delete root.dataset.eclipsePaused;
 });
 reduced.addEventListener?.('change',clear);
 new MutationObserver(()=>{if(!allowed())clear();}).observe(root,{attributes:true,attributeFilter:['data-theme']});
 // Avoid retaining a detached Hub card after navigation or a Vue view change.
 const app=document.getElementById('app');
 if(app)new MutationObserver(clear).observe(app,{attributes:true,attributeFilter:['data-active-module']});
})();
