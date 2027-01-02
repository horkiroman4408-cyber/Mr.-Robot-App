const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const base=path.resolve(__dirname,'..');const html=fs.readFileSync(path.join(base,'index.html'),'utf8');const css=fs.readFileSync(path.join(base,'css/obsada-module.css'),'utf8');const sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
// Always-visible local database bar with SVG icon actions; no collapse chevron.
assert.match(html,/class="obs-top-connection-row mr-obs-db-shell" id="obsada-local-database"/);
assert.match(html,/class="mr-obs-db-actions"[^]*?<svg viewBox="0 0 24 24"/);
assert.ok(!html.includes('obs-db-compact-chevron')&&!html.includes('showDatabase'));
assert.doesNotMatch(html,/showDatabase\?'⌃':'⌄'/);
assert.match(html,/@media\(max-width:500px\)\{[^]*?\.mr-obs-db-actions\{display:grid;grid-template-columns:repeat\(2/);
assert.match(html,/@click="obsadaPlan.download\(\)"/);
assert.match(html,/@change="obsadaPlan.previewColleagueFile\(\$event\)"/);
assert.match(html,/@click="obsadaPlan.applyColleagueMerge\(\)"/);
assert.match(html,/class="mr-obs-db-button mr-obs-db-file"/);
assert.equal((html.match(/class="mr-obs-db-merge-panel"/g)||[]).length,1);
assert.match(html,/\.mr-obs-db-shell\{[^}]*background:var\(--obs-surface\)/);
for(const x of ['Przekaż koledze','Передать коллеге','Share with colleague','Передати колезі','Odbierz od kolegi','Получить от коллеги','Receive from colleague','Отримати від колеги'])assert.ok(html.includes(x),x);
console.log('Obsada db exchange UI: PASS');
