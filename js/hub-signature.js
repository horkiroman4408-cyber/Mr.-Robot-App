/* Mr. Robot Hub Signature — original multilingual SVG pen paths.
 * Runs only while Hub is mounted; no network, storage or theme mutations. */
(function(global){
 'use strict';
 const ns='http://www.w3.org/2000/svg';
 const names={en:'Mr. Robot',pl:'Pan Robot',ru:'Мистер Робот',uk:'Містер Робот',de:'Herr Roboter',fr:'Monsieur Robot',es:'Señor Robot',it:'Signor Robot',pt:'Senhor Robô',nl:'Meneer Robot',ja:'ミスター・ロボット',zh:'机器人先生',ko:'미스터 로봇'};
 // Original pen paths, defined in writing order, each segment is a genuine stroke.
 // x advances, baseline y=66, ascender y=9, descender y=91.
 const g={
 'M':[52,'M 0 66 C 7 62 14 29 18 13 Q 23 -1 24 16 L 21 51 Q 35 25 43 12 Q 50 0 47 17 L 39 53 Q 36 70 52 64'],
 'R':[44,'M 0 66 Q 9 44 14 18 Q 16 8 20 9 Q 44 7 44 25 C 44 39 24 42 17 40 Q 28 40 33 55 Q 37 69 44 64'],
 'P':[43,'M 0 66 Q 10 43 15 13 Q 17 6 22 9 C 45 4 52 28 34 36 Q 25 41 16 39'],
 'r':[26,'M 0 64 Q 7 58 10 36 Q 14 30 16 40 L 12 51 Q 19 34 25 37 Q 27 38 26 43'],
 'o':[34,'M 0 64 Q 7 58 8 46 C 9 33 26 29 29 42 C 33 55 21 68 12 64 C 3 62 8 44 15 36 M 26 48 Q 30 54 34 51'],
 'b':[34,'M 0 64 Q 14 51 20 22 C 25 1 36 3 30 20 Q 22 38 12 48 C 4 67 16 72 26 59 C 35 48 30 36 23 43 Q 25 52 34 50'],
 't':[27,'M 0 64 Q 10 51 19 21 Q 13 40 11 54 C 8 70 22 69 27 62 M 5 38 Q 17 34 25 35'],
 'a':[36,'M 0 64 Q 6 55 10 44 C 14 33 30 32 28 45 Q 22 64 12 65 C 1 62 10 37 23 36 M 29 37 Q 22 56 24 62 Q 28 69 36 63'],
 'n':[38,'M 0 64 Q 8 56 12 37 L 9 63 Q 14 48 22 40 Q 32 31 30 45 L 26 58 Q 25 69 38 63'],
 'и':[41,'M 0 63 Q 8 53 13 35 Q 7 54 10 62 Q 16 73 29 37 Q 25 55 28 63 Q 33 69 41 62'],
 'с':[29,'M 0 64 Q 6 58 9 46 C 14 31 30 32 27 43 Q 25 45 24 43 C 10 37 4 65 19 66 Q 24 66 29 62'],
 'т':[53,'M 0 64 Q 7 57 11 36 L 8 63 Q 14 43 23 37 Q 29 34 28 43 L 23 63 Q 34 38 43 36 Q 50 35 45 50 Q 38 68 53 63'],
 'е':[31,'M 0 64 Q 8 55 10 44 C 16 29 31 35 24 45 Q 17 52 10 50 C 5 66 21 71 31 61'],
 'р':[37,'M 0 64 Q 8 54 13 37 L 4 89 Q 4 95 8 86 L 18 43 C 27 29 40 37 34 52 Q 28 65 19 60 Q 25 68 37 62'],
 'б':[37,'M 0 64 Q 10 55 11 43 C 10 27 21 18 34 15 Q 41 13 43 8 M 12 47 C 22 31 34 39 32 52 C 30 66 14 72 10 59 Q 8 53 12 47 M 32 58 Q 34 65 37 63'],
 'і':[23,'M 0 64 Q 9 55 14 38 Q 8 56 10 63 Q 15 70 23 62 M 17 26 l 1 -2'],
 '.':[14,'M 6 66 l 1 -1'],
 ' ':[20]
 };
 // Reuse shapes shared by Latin and Cyrillic without transliteration of names.
 Object.assign(g,{'М':g.M,'Р':g.P,'о':g.o});
  // Additional cursive glyphs: original paths, not font outlines.
 Object.assign(g,{
 'H':[50,'M 2 65 Q 15 32 19 10 M 46 10 Q 34 39 33 65 M 10 39 Q 28 34 42 37'],
 'S':[46,'M 43 14 C 28 -3 8 15 14 29 C 19 40 40 37 35 52 C 30 72 8 73 1 61'],
 'i':[22,'M 0 64 Q 8 55 14 38 Q 8 56 10 63 Q 15 70 22 62 M 17 26 l 1 -2'],
 'e':[31,'M 0 64 Q 8 55 10 44 C 16 29 31 35 24 45 Q 17 52 10 50 C 5 66 21 71 31 61'],
 's':[28,'M 0 64 Q 9 52 13 39 C 22 40 10 48 22 54 C 32 63 13 72 7 62 Q 18 67 28 62'],
 'u':[38,'M 0 63 Q 8 53 13 35 Q 7 54 10 62 Q 16 73 29 37 Q 25 55 28 63 Q 33 69 38 62'],
 'h':[38,'M 0 64 Q 13 46 18 21 C 22 3 35 5 26 24 Q 20 40 9 62 Q 16 45 26 39 Q 35 34 31 48 L 26 58 Q 25 69 38 63'],
 'g':[35,'M 0 64 Q 8 50 12 41 C 22 29 33 38 25 52 Q 17 67 9 60 Q 3 51 15 41 M 29 38 Q 22 60 17 78 C 10 100 -5 87 8 78 Q 16 72 35 62'],
 'ñ':[38,'M 0 64 Q 8 56 12 37 L 9 63 Q 14 48 22 40 Q 32 31 30 45 L 26 58 Q 25 69 38 63 M 11 25 Q 16 18 22 24 T 34 22'],
 'ô':[34,'M 0 64 Q 7 58 8 46 C 9 33 26 29 29 42 C 33 55 21 68 12 64 C 3 62 8 44 15 36 M 26 48 Q 30 54 34 51 M 12 25 L 22 17 L 31 25']
 });
 // Upright architectural lettering – genuinely different from the joined script.
 const p={
 'A':[49,'M 3 68 L 23 10 L 45 68','M 11 47 H 36'],
 'B':[47,'M 6 68 V 10 H 24 Q 45 10 42 27 Q 41 37 24 38 H 6','M 24 38 Q 45 38 44 53 Q 44 68 24 68 H 6'],
 'C':[48,'M 44 19 Q 35 9 24 10 Q 4 11 4 39 Q 4 67 24 68 Q 36 68 44 58'],
 'D':[49,'M 6 68 V 10 H 22 Q 45 10 45 39 Q 45 68 22 68 Z'],
 'E':[42,'M 37 10 H 6 V 68 H 37','M 6 38 H 32'],
 'F':[42,'M 37 10 H 6 V 68','M 6 38 H 31'],
 'G':[51,'M 45 19 Q 36 9 24 10 Q 4 11 4 39 Q 4 67 25 68 Q 40 68 46 58 V 42 H 29'],
 'H':[48,'M 6 10 V 68','M 42 10 V 68','M 6 38 H 42'],
 'I':[25,'M 4 10 H 21','M 12 10 V 68','M 4 68 H 21'],
 'J':[35,'M 30 10 V 51 Q 30 68 17 68 Q 5 68 3 58'],
 'K':[46,'M 6 10 V 68','M 42 10 L 6 43','M 20 30 L 44 68'],
 'L':[40,'M 6 10 V 68 H 36'],
 'M':[60,'M 6 68 V 10 L 30 46 L 54 10 V 68'],
 'N':[51,'M 6 68 V 10 L 45 68 V 10'],
 'O':[52,'M 26 10 C 12 10 4 21 4 39 C 4 57 12 68 26 68 C 40 68 48 57 48 39 C 48 21 40 10 26 10'],
 'P':[45,'M 6 68 V 10 H 23 Q 42 10 42 27 Q 42 43 23 43 H 6'],
 'R':[46,'M 6 68 V 10 H 23 Q 42 10 42 27 Q 42 43 23 43 H 6','M 24 43 L 43 68'],
 'S':[46,'M 41 17 Q 32 9 22 10 Q 5 11 5 25 Q 5 37 24 40 Q 43 43 43 55 Q 43 69 22 68 Q 8 68 3 60'],
 'T':[47,'M 3 10 H 44','M 23.5 10 V 68'],
 'U':[51,'M 6 10 V 49 Q 6 68 25 68 Q 45 68 45 49 V 10'],
 'V':[48,'M 3 10 L 24 68 L 45 10'],
 'W':[64,'M 3 10 L 17 68 L 32 26 L 47 68 L 61 10'],
 'X':[48,'M 4 10 L 44 68','M 44 10 L 4 68'],
 'Y':[47,'M 3 10 L 23 40 L 44 10','M 23 40 V 68'],
 'Z':[47,'M 4 10 H 42 L 4 68 H 43'],
 'Ñ':[51,'M 6 68 V 10 L 45 68 V 10','M 13 0 Q 20 -7 27 0 T 40 -1'],
 'Ô':[52,'M 26 10 C 12 10 4 21 4 39 C 4 57 12 68 26 68 C 40 68 48 57 48 39 C 48 21 40 10 26 10','M 15 1 L 26 -6 L 37 1'],
 'И':[51,'M 6 10 V 68 L 45 10 V 68'],
 'Б':[47,'M 40 10 H 6 V 68 H 24 Q 44 68 44 51 Q 44 36 24 36 H 6'],
 'І':[25,'M 4 10 H 21','M 12 10 V 68','M 4 68 H 21'],
 '.':[18,'M 9 67 l 0.1 0.1'],' ':[22]
 };
 Object.assign(p,{'М':p.M,'Р':p.P,'О':p.O,'С':p.C,'Т':p.T,'Е':p.E});
 // East Asian glyphs use individually authored pen strokes, not clipped text.
 const east={
 'ミ':[66,'M 13 13 Q 37 17 53 25','M 18 34 Q 37 37 50 45','M 10 55 Q 35 60 56 72'],
 'ス':[66,'M 10 16 H 51 Q 42 48 6 70','M 32 46 Q 48 57 61 70'],
 'タ':[66,'M 26 7 Q 20 25 5 36','M 22 16 H 56 Q 48 53 15 73','M 25 32 L 44 44'],
 'ー':[66,'M 7 42 Q 32 40 59 41'],
 '・':[30,'M 14 40 l 1 0'],
 'ロ':[66,'M 10 14 L 10 66','M 10 14 H 55 L 53 65','M 10 64 H 53'],
 'ボ':[66,'M 7 25 H 57','M 32 8 V 71 L 20 64','M 19 38 Q 15 52 4 60','M 45 37 Q 53 46 60 58','M 47 5 l 6 9','M 57 2 l 6 9'],
 'ッ':[52,'M 9 29 l 6 15','M 24 23 l 5 16','M 46 28 Q 40 55 14 67'],
 'ト':[66,'M 24 6 V 73','M 25 29 Q 42 38 55 47'],
 '机':[76,'M 3 28 H 36','M 20 6 V 73','M 20 29 Q 14 46 2 58','M 22 37 L 35 48','M 43 15 Q 44 56 34 71','M 43 15 H 62 V 61 Q 62 69 70 67 L 73 58'],
 '器':[76,'M 9 6 V 25','M 9 6 H 31 V 25','M 9 25 H 31','M 45 6 V 25','M 45 6 H 67 V 25','M 45 25 H 67','M 4 38 H 72','M 38 29 Q 34 46 4 52','M 38 38 Q 46 47 72 52','M 54 29 l 5 5','M 10 55 V 73','M 10 55 H 31 V 73','M 10 73 H 31','M 46 55 V 73','M 46 55 H 67 V 73','M 46 73 H 67'],
 '人':[76,'M 39 8 Q 36 48 5 72','M 37 31 Q 53 59 72 71'],
 '先':[76,'M 22 7 Q 17 22 7 30','M 18 20 H 60','M 38 6 V 40','M 4 40 H 71','M 28 42 Q 22 64 6 73','M 49 42 V 61 Q 49 71 56 71 H 62 Q 70 71 71 61'],
 '生':[76,'M 20 8 Q 17 24 5 36','M 16 22 H 65','M 39 6 V 71','M 13 44 H 62','M 4 71 H 72'],
 '미':[76,'M 7 13 V 61','M 7 13 H 38 V 61','M 7 61 H 38','M 62 8 V 73'],
 '스':[76,'M 38 7 Q 34 24 11 42','M 38 18 Q 51 34 66 42','M 5 61 H 71'],
 '터':[76,'M 7 12 H 35','M 7 12 V 61 H 37','M 7 36 H 31','M 47 36 H 62','M 62 8 V 73'],
 '로':[76,'M 10 10 H 65 V 26 H 13 V 43 H 66','M 38 43 V 64','M 5 64 H 71'],
 '봇':[76,'M 13 6 V 25 H 64 V 6','M 13 15 H 64','M 38 25 V 38','M 5 38 H 71','M 38 44 Q 30 61 14 72','M 38 54 Q 51 68 66 72'],
 ' ':[24]
 };

 const penStyle={en:'signature',pl:'marker',ru:'fine',uk:'blueprint',de:'blueprint',fr:'fine',es:'marker',it:'signature',pt:'marker',nl:'blueprint',ja:'japan',zh:'china',ko:'korea'};
 const signatures=Object.keys(penStyle).map(l=>[l,penStyle[l]]);
 // One Asian signature per third, never adjacent; English closes the cycle.
 function shuffled(previous=null,random=Math.random){
  const eastern=new Set(['ja','zh','ko']);
  const slots=[1+Math.floor(random()*3),5+Math.floor(random()*3),9+Math.floor(random()*2)];
  const end=signatures.find(v=>v[0]==='en');
  function solve(remaining,last,pos){
   if(!remaining.length)return last?.[1]===end[1]?null:[end];
   const candidates=remaining.map((v,i)=>({v,i})).filter(({v})=>
    eastern.has(v[0])===slots.includes(pos)&&(!last||v[0]!==last[0]&&v[1]!==last[1]));
   for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
   for(const {v,i} of candidates){const rest=solve(remaining.filter((_,k)=>k!==i),v,pos+1);if(rest)return [v,...rest];}
   return null;
  }
  return solve(signatures.filter(v=>v[0]!=='en'),previous,0)||
   ['pl','ja','de','ru','it','ko','es','uk','fr','zh','pt','nl','en'].map(l=>[l,penStyle[l]]);
 }
 function node(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;}
 let prismSerial=0;
 const prismPalette=['#65ddff','#89b1ff','#bb9cff','#f99bdf','#ffad9e','#ffe09a','#7ff5cf'];
 function ink(stage,text,lang,style,animate,anim){
  const paths=[];let x=10;
  const prism=document.documentElement?.dataset.theme==='dark';let prismIndex=0;
  const svg=node('svg',{class:prism?'wordmark-ink mr-eclipse-prism-ink':'wordmark-ink','aria-hidden':'true',focusable:'false',preserveAspectRatio:'xMidYMid meet'});
  const profile={
   signature:{slant:-10,weight:3.1,scale:1.04,spacing:0},fine:{slant:-19,weight:1.8,scale:1,spacing:1.5},
   marker:{slant:-3,weight:6.4,scale:.98,spacing:3},blueprint:{slant:0,weight:3.4,scale:.91,spacing:3,cap:'square'},
   japan:{slant:-3,weight:4.7,scale:.88,spacing:1.5},china:{slant:0,weight:4.4,scale:1,spacing:3},
   korea:{slant:0,weight:5.2,scale:1,spacing:5,cap:'square'}
  }[style];
  const alphabet=style==='blueprint'?p:['japan','china','korea'].includes(style)?east:g;
  if(style==='blueprint')text=text.toLocaleUpperCase(lang);
  const body=node('g',{transform:'translate(13 0) skewX('+profile.slant+') scale('+profile.scale+' 1)',fill:'none',stroke:'currentColor','stroke-width':profile.weight,'stroke-linecap':profile.cap||'round','stroke-linejoin':style==='blueprint'?'miter':'round'});
  if(prism){
   const id='mr-prism-bloom-'+(++prismSerial);
   const defs=node('defs',{}),filter=node('filter',{id,x:'-18%',y:'-45%',width:'136%',height:'190%','color-interpolation-filters':'sRGB'});
   filter.append(node('feGaussianBlur',{in:'SourceGraphic',stdDeviation:'4.6',result:'glow'}));
   const merge=node('feMerge',{});
   merge.append(node('feMergeNode',{in:'glow'}));merge.append(node('feMergeNode',{in:'glow'}));merge.append(node('feMergeNode',{in:'glow'}));merge.append(node('feMergeNode',{in:'SourceGraphic'}));
   filter.append(merge);defs.append(filter);svg.append(defs);body.setAttribute('filter','url(#'+id+')');
  }
  for(const char of text){
   const glyph=alphabet[char];if(!glyph)throw Error('Missing pen glyph: '+char);
   const [advance,...strokes]=glyph;
   const letter=node('g',{transform:'translate('+x+' 0)'});
   if(prism){
    const c=prismPalette[prismIndex++%prismPalette.length];
    // Near-white neon core, with the original hue carried by the shared bloom.
    const rgb=[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.80+255*.20));
    letter.setAttribute('stroke','rgb('+rgb.join(',')+')');
   }
   for(const d of strokes){
    // Separate pen lifts (M) so that each real stroke is drawn in order.
    for(const segment of d.match(/M[^M]+/g)||[]){const p=node('path',{d:segment});letter.append(p);paths.push(p);}
   }
   body.append(letter);x+=advance+profile.spacing;
  }
  svg.setAttribute('viewBox','-8 -10 '+Math.ceil(x*profile.scale+43)+' 113');svg.append(body);
  // Keep the visual cap height steady across short and long localised names.
  svg.style.width='min(100%, '+Math.round((x*profile.scale+43)*1.48)+'px)';
  if(animate&&stage.firstElementChild)stage.append(svg);
  else stage.replaceChildren(svg);
  if(!animate||paths.some(p=>typeof p.getTotalLength!=='function'||typeof p.animate!=='function'))return {svg,paths,duration:0};
  let lengths=paths.map(p=>Math.max(1,p.getTotalLength())),sum=lengths.reduce((a,b)=>a+b,0),delay=0;
  const drawTime=Math.min(3600,Math.max(1800,paths.length*68));
  paths.forEach((p,i)=>{
   const len=lengths[i],duration=Math.max(45,drawTime*len/sum);
   p.style.strokeDasharray=String(len+1);p.style.strokeDashoffset=String(len+1);
   const a=p.animate([{strokeDashoffset:len+1},{strokeDashoffset:0}],{duration,delay,fill:'forwards',easing:'linear'});anim.push(a);delay+=duration;
  });
  return {svg,paths,duration:delay};
 }

 function mount(stage){
  const reduced=global.matchMedia?.('(prefers-reduced-motion: reduce)');
  let stopped=false,finished=false,index=0,run=0,timeout,overlapTimer,anim=[],current=null;
  const order=shuffled();
  function cancel(){
   run++;clearTimeout(timeout);clearTimeout(overlapTimer);timeout=overlapTimer=undefined;
   anim.forEach(a=>a.cancel());anim=[];
  }
  function finishInk(){
   // Commit completed strokes before cancelling WAAPI; otherwise they flash back to hidden.
   current?.paths.forEach(p=>{p.style.strokeDashoffset='0';});
  }
  function draw(lang,style,motion){
   stage.dataset.language=lang;stage.dataset.style=style;
   try{return ink(stage,names[lang],lang,style,motion,anim);}
   catch(error){
    cancel();
    stage.textContent='Mr. Robot';stage.dataset.language='en';stage.dataset.style='signature';
    return null;
   }
  }
  function settle(){
   finishInk();cancel();finished=true;
   // English is drawn as the final frame; keep that same SVG instead of replacing it.
   if(current&&stage.dataset.language==='en'){
    if(stage.children.length!==1||stage.firstElementChild!==current.svg)stage.replaceChildren(current.svg);
   }else current=draw('en',penStyle.en,false);
  }
  function frame(){
   if(stopped)return;
   finishInk();cancel();
   if(document.hidden||reduced?.matches||!stage.getClientRects().length){settle();return;}
   if(index>=order.length){settle();return;}
   const old=current?.svg;
   const [lang,style]=order[index],token=run;
   current=draw(lang,style,true);
   if(!current?.duration){settle();return;}
   if(old&&old!==current.svg){
    // Leave the completed outgoing signature visible while new strokes begin.
    // Forward fill prevents the former one-frame opacity rebound.
    anim.push(old.animate([{opacity:1},{opacity:0}],{duration:620,easing:'ease-in-out',fill:'forwards'}));
    anim.push(current.svg.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out',fill:'forwards'}));
    overlapTimer=setTimeout(()=>{
     if(stopped||token!==run)return;
     if(old.parentNode===stage)stage.removeChild(old);
    },640);
   }
   timeout=setTimeout(()=>{
    if(stopped||token!==run)return;
    if(index===order.length-1){settle();return;}
    index++;frame();
   },current.duration+1450);
  }
  function onVisibility(){if(document.hidden&&!finished)settle();}
  function onMotion(){if(reduced?.matches&&!finished)settle();}
  document.addEventListener('visibilitychange',onVisibility);
  reduced?.addEventListener?.('change',onMotion);
  frame();
  return {destroy(){if(stopped)return;stopped=true;finishInk();cancel();document.removeEventListener('visibilitychange',onVisibility);reduced?.removeEventListener?.('change',onMotion);}};
 }
 const component={
  setup(){
   const stage=global.Vue.ref(null);let controller;
   global.Vue.onMounted(()=>{controller=mount(stage.value);});
   global.Vue.onBeforeUnmount(()=>controller?.destroy());
   return ()=>global.Vue.h('h1',{id:'wordmark-stage',class:'mr-hub-wordmark','aria-label':'Mr. Robot'},[
    global.Vue.h('span',{ref:stage,class:'mr-hub-wordmark-stage','aria-hidden':'true'},'Mr. Robot')
   ]);
  }
 };
 global.MRHubSignature=Object.freeze({component,mount,shuffled,names:Object.freeze(names)});
})(window);
