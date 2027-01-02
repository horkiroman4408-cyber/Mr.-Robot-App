'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const css=fs.readFileSync(path.join(root,'css/obsada-module.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('Obsada is themed in all six app themes',()=>{
 for(const t of ['light','dark','evergreen','ivory','titan','cashmere']){
  assert.ok(html.includes(`data-theme-choice="${t}"`),t);
  assert.ok(css.includes(`[data-theme="${t}"]`),t);
 }
 assert(!html.includes('data-theme-choice="graphite"'));
 const theme=fs.readFileSync(path.join(root,'js/theme.js'),'utf8');
 assert.match(theme,/theme==='graphite'\?'evergreen'/);
});
test('Accessible summary labels and normal animated module badge',()=>{
 assert.match(html,/class="obs-icon module-context-badge obs-context-badge"/);
 assert.match(css,/\.obs-today-stat small,/);
 assert.match(html,/class="obs-today-stats[ "]/);
});
test('Wide card, no old standalone route',()=>{
 assert.match(html,/obsada-wide/);
 assert.match(css,/obsada-wide/);
 assert.doesNotMatch(html,/href="obsada\.html"/);
});
