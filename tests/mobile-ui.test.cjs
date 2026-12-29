const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'),sw=read('sw.js'),app=read('js/app.js'),bot=read('js/mrbot.js'),css=read('css/mobile.css'),botCss=read('css/mrbot.css');
const detection=html.match(/<script>\/\* Touch devices[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
for(const [ua,platform,touches,coarse,expected] of [
 ['iPhone','iPhone',5,false,true],['iPad','iPad',5,false,true],['Mozilla Macintosh','MacIntel',5,false,true],
 ['Android Mobile','Linux',5,false,true],['Android tablet','Linux',5,false,true],['Windows','Win32',0,false,false],
 ['Macintosh','MacIntel',0,false,false],['Windows','Win32',2,true,true]
]){
 const classes=[];const ctx={window:{},navigator:{userAgent:ua,platform,maxTouchPoints:touches},matchMedia:()=>({matches:coarse}),document:{documentElement:{classList:{add:x=>classes.push(x)}}}};
 vm.runInNewContext(detection,ctx);assert.equal(ctx.window.MR_MOBILE_LITE,expected,ua);assert.equal(classes.includes('mr-mobile-lite'),expected);
}
// A mobile keyboard and visual viewport resize update both overlay heights.
{
 const vars={},events={};const vv={height:700,offsetTop:0,addEventListener:(k,f)=>events[k]=f};
 const ctx={window:{visualViewport:vv},navigator:{userAgent:'iPhone'},matchMedia:()=>({matches:true}),document:{documentElement:{classList:{add(){}},style:{setProperty:(k,v)=>vars[k]=v}}}};
 vm.runInNewContext(detection,ctx);assert.equal(vars['--mr-visual-height'],'700px');
 vv.height=390;vv.offsetTop=20;events.resize();assert.equal(vars['--mr-visual-height'],'390px');assert.equal(vars['--mr-visual-top'],'20px');
}
const settings=app.slice(app.indexOf("const settingsSection=ref("),app.indexOf("function openBridgeSettings"));
for(const [mobile,narrow] of [[true,true],[true,false],[false,true]]){
 const view={value:'hub'},ctx={window:{MR_MOBILE_LITE:mobile,scrollY:52,scrollTo(){}},matchMedia:()=>({matches:narrow}),requestAnimationFrame:f=>f(),ref:v=>({value:v}),view};
 vm.runInNewContext(settings+'\nthis.section=settingsSection;this.openSettings=openSettings;this.closeSettings=closeSettings;this.select=selectSettingsSection',ctx);
 ctx.openSettings();assert.equal(ctx.section.value,mobile&&narrow?'menu':'profile');assert.equal(view.value,'settings');
 ctx.select('appearance');assert.equal(ctx.section.value,'appearance');ctx.closeSettings();assert.equal(view.value,'hub');
 ctx.openSettings('data');assert.equal(ctx.section.value,'data');ctx.closeSettings();assert.equal(view.value,'hub');
}
for(const p of ['css/mobile.css','css/mrbot.css','js/mrbot.js','js/app.js','js/changelog.js']){const url=p+'?v='+(['js/changelog.js','js/app.js'].includes(p)?'4.1.1':p==='js/mrbot.js'?'4.1.0':'3.33.1-mobile-fix1');assert.ok(html.includes(url),url);assert.ok(sw.includes(url),url)}
assert.match(css,/\.mr-personal-fields input\{font-size:16px!important\}/);
assert.match(css,/\.mr-settings-mobile-detail \.mr-personal-settings-side\{display:none\}/);
assert.match(css,/\.mr-settings-mobile-list \.mr-personal-settings-main\{display:none\}/);
assert.match(css,/\.theme-choices\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(botCss,/\.chupapi-canvas-key \.chupapi-video\{opacity:0!important\}/);
assert.match(botCss,/\.chupapi-key-canvas\{position:absolute;inset:0;width:100%;height:100%/);
assert.match(botCss,/height:100dvh/);
// Exercise the actual avatar implementation with media and DOM doubles.
function environment(mobile,ios,failed=false){
 const handlers=new Map(),frames=new Map();let seq=0,plays=0,pauses=0;
 function el(tag){
  const events={},classes=new Set();
  return {tag,children:[],dataset:{},style:{},paused:true,readyState:2,
   classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,v)=>v?classes.add(x):classes.delete(x)},
   appendChild(x){this.children.push(x)},setAttribute(){},addEventListener(n,f){events[n]=f},emit:n=>events[n]?.(),
   play(){plays++;if(failed)return Promise.reject(new Error('unsupported'));this.paused=false;this.emit('playing');return Promise.resolve()},pause(){pauses++;this.paused=true;},canPlayType:()=>ios?'':'probably',
   getContext:()=>({drawImage(){},getImageData(){return{data:new Uint8ClampedArray(4)}},putImageData(){}}),remove(){}};
 }
 const doc={hidden:false,createElement:el,addEventListener(n,f){handlers.set(n,f)},removeEventListener(){}};
 const ctx={window:{MR_MOBILE_LITE:mobile},document:doc,navigator:{userAgent:ios?'iPhone':'Android',platform:'',maxTouchPoints:5},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),performance:{now:()=>1},setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:i=>frames.delete(i)};
 const code=bot.slice(bot.indexOf('const CHUPAPI_VIDEO_MAP='),bot.indexOf('const avatar=USE_CHUPAPI_VIDEO_AVATAR?'));
 vm.runInNewContext(code+'\nthis.Avatar=ChupapiVideoAvatar',ctx);
 return {avatar:new ctx.Avatar(el('host')),plays:()=>plays,pauses:()=>pauses,frames};
}
(async()=>{
 let {avatar,plays,frames}=environment(true,true);
 assert.equal(plays(),0,'closed mobile mascot does not play video');
 assert.equal(frames.size,0,'closed mobile mascot does not key canvas');
 assert.ok(avatar.box.children.some(x=>x.src==='assets/chupapi/poster.webp'&&x.className==='chupapi-fallback'));
 avatar.compact=false;avatar.onMotion();assert.equal(plays(),1);
 avatar.drawKeyFrame();assert.ok(avatar.box.classList.contains('chupapi-ready'));
 avatar.compact=true;avatar.onMotion();assert.equal(frames.size,0);assert.ok(!avatar.box.classList.contains('chupapi-ready'));
 avatar.task({taskId:'test',phase:'progress',percent:25});assert.equal(avatar.jobs.size,1);assert.equal(plays(),1);
 avatar.task({taskId:'test',phase:'done'});assert.equal(avatar.jobs.size,0);
 let direct=environment(false,false);assert.equal(direct.plays(),1);assert.ok(direct.avatar.box.classList.contains('chupapi-ready'));
 let broken=environment(true,true,true);broken.avatar.compact=false;broken.avatar.onMotion();await Promise.resolve();await Promise.resolve();assert.ok(!broken.avatar.box.classList.contains('chupapi-ready'));assert.equal(broken.frames.size,0);
 console.log('PASS phone/iPad detection, mobile settings and explicit shortcuts, offline asset versions, mobile mascot sleep, Safari canvas sizing/fallback, desktop video, failed playback and task state');
})().catch(e=>{console.error(e);process.exit(1)});
