'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/theme.js'),'utf8');
const writes=[],handlers={},root={dataset:{}},system={matches:false,addEventListener(){}};
const doc={documentElement:root,getElementById:()=>null,addEventListener:(name,fn)=>handlers[name]=fn};
const ctx={document:doc,window:null,queueMicrotask,matchMedia:()=>system,indexedDB:{open(){const req={};queueMicrotask(()=>{req.result={transaction(){const tx={objectStore(){return {get(){const r={result:'graphite'};queueMicrotask(()=>r.onsuccess());return r;},put(value){writes.push(value);queueMicrotask(()=>tx.oncomplete?.());}}}};return tx;},close(){}};req.onsuccess();});return req;}}};
ctx.window=ctx;ctx.MRI18N={t:x=>x};vm.runInNewContext(src,ctx);
(async()=>{await new Promise(r=>setTimeout(r,5));assert.equal(root.dataset.theme,'evergreen');assert(writes.includes('evergreen'));
for(const t of ['light','dark','evergreen','ivory','titan','cashmere']){ctx.MRTheme.set(t);assert.equal(root.dataset.theme,t)}
ctx.MRTheme.set('unknown');assert.equal(root.dataset.theme,'cashmere');
ctx.MRTheme.set('graphite');assert.equal(root.dataset.theme,'evergreen');
handlers.click({target:{closest:()=>true}});assert.equal(root.dataset.theme,'light');
console.log('PASS six theme choices, legacy Graphite migration, safe invalid preference and toggle');})().catch(err=>{console.error(err);process.exitCode=1;});
