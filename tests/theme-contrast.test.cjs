'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const css=read('css/theme-contrast.css');
function luminance(hex){
 let h=hex.slice(1);if(h.length===3)h=h.split('').map(c=>c+c).join('');
 const linear=h.match(/../g).map(c=>parseInt(c,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const vars=s=>Object.fromEntries([...s.matchAll(/(--mr-[\w-]+):\s*(#[\da-f]+)/gi)].map(m=>[m[1],m[2]]));
const base=vars(css.match(/html\s*\{([^}]+)\}/)[1]);
// Representative solid surfaces from theme tokens; not a computed-style or screenshot audit.
const surfaces={light:['#ffffff','#f8f2f3'],dark:['#192232','#282535'],titan:['#19212d','#212a36'],evergreen:['#1a2a25','#23352f'],ivory:['#fffaf3','#f6ece8'],cashmere:['#fbf8fa','#f3e7ed']};
for(const [theme,bgs] of Object.entries(surfaces))test(theme+' selected controls and employee labels meet 4.5:1 on representative surfaces',()=>{
 const themeRule=css.match(new RegExp('html\\[data-theme="'+theme+'"\\]\\s*\\{([^}]+)\\}'));
 const v={...base,...(themeRule?vars(themeRule[1]):{})};
 for(const [a,b] of [['--mr-obs-selected-fg','--mr-obs-selected-bg'],['--mr-bot-action-fg','--mr-bot-action-bg']])assert.ok(contrast(v[a],v[b])>=4.5,a+' '+contrast(v[a],v[b]));
 for(const fg of ['--mr-process-muted','--mr-process-today'])for(const bg of bgs)assert.ok(contrast(v[fg],bg)>=4.5,fg+' '+bg+' '+contrast(v[fg],bg));
});
test('Evergreen has white version lettering on a darker indigo badge and retains the original button and offline assets',()=>{
 assert.ok(contrast('#2b2110','#e7cc92')>=4.5); // unchanged startup primary action
 assert.match(css,/html\[data-theme="evergreen"\] \.changelog-version \{color:#fff\}/);
 assert.doesNotMatch(css,/changelog-pill/); // no overrides of the original floating button or emoji
 const style=read('css/styles.css');
 for(const selector of ['.changelog-version','.changelog-pill .ico-wrap']){
  const rule=style.slice(style.indexOf(selector+'{'));
  assert.ok(rule.slice(0,rule.indexOf('}')).includes(selector==='.changelog-version'?'linear-gradient(135deg,#585acb 0%,#4f46e5 100%)':'linear-gradient(135deg,#a5b4fc 0%,#6366f1 100%)'));
 }
 for(const bg of ['#585acb','#4f46e5'])assert.ok(contrast('#ffffff',bg)>=4.5);
 for(const bg of surfaces.evergreen)assert.ok(contrast('#b9b7ff',bg)>=4.5);
 assert.ok(contrast('#ffffff','#08758b')>=4.5); // MR. BOT category chip
 assert.ok(read('index.html').includes('css/theme-contrast.css?v=4.2.3'));
 assert.ok(read('sw.js').includes('css/theme-contrast.css?v=4.2.3'));
 assert.doesNotMatch(read('css/obsada-module.css'),/\.obs-db-compact\b/);
 assert.doesNotMatch(read('index.html'),/\bobs-db-compact\b/);
 assert.match(read('css/obsada-module.css'),/\.obs-db-exchange-merge\{/);
});
