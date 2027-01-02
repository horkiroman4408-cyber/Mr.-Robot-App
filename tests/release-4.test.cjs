const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const c=vm.createContext({window:{}});
vm.runInContext(read('js/mrbot-knowledge.js'),c);
vm.runInContext(read('js/mrbot-dialogue-data.js'),c);
const docs=c.window.MRBOT_DOCS,dlg=c.window.MRBOT_DIALOGUES,cat=docs.find(a=>a.id==='accounts'),grp=dlg.find(a=>a.id==='accounts');
assert.equal(cat.topics.length,9);assert.equal(grp.items.length,14);
for(const l of ['pl','ru','en','uk']){
 assert.ok(cat.title[l]&&grp.title[l]);
 for(const t of cat.topics){assert.ok(t.title[l]&&t.basic[l]&&t.tech[l]);for(const r of t.related)assert.ok(docs.find(d=>d.id===r.category)?.topics.some(x=>x.id===r.topic))}
 for(const q of grp.items){assert.ok(q.q[l]&&q.a[l].length===2);assert.ok(q.a[l].every(x=>x.length>40))}
}
const releases=vm.runInNewContext(read('js/changelog.js')+';CHANGELOG_ALL');
const latest=releases[0],update=releases.find(r=>r.version==='4.2.5');assert.equal(update.changes.length,4);
assert.ok(read('index.html').includes('Mr. Robot v'+latest.version));assert.ok(read('sw.js').includes('v'+latest.version));
assert.equal(latest.version,'4.2.6');assert.equal(latest.changes.length,3);
for(const c of latest.changes)for(const l of ['ru','en','uk'])assert.ok(c.textI18n[l]&&c.headingI18n[l]);
const prior=releases.find(r=>r.version==='4.2.4');assert.equal(prior.changes.length,2);
assert.deepEqual(Array.from(prior.changes,c=>c.module),['hub','mrbot']);
assert.equal(prior.title,'HUB i MR. BOT');
for(const label of Object.values(prior.titleI18n))assert.ok(label.includes('HUB')&&label.includes('MR. BOT'));
const labels=vm.runInNewContext(read('js/app.js').match(/const MODULE_LABELS=(\{[^\n]*\});/)[0]+';MODULE_LABELS');
assert.equal(labels.mrbot.label,'MR. BOT');assert.equal(labels.hub.label,'HUB');

const previous=releases.find(r=>r.version==='4.2.2');assert.equal(previous.changes.length,8);
assert.ok(releases.some(r=>r.version==='3.33.0'));
for(const item of update.changes){assert.ok(item.text);for(const l of ['ru','en','uk'])assert.ok(item.textI18n[l]);}
for(const f of ['sw.js','index.html'])for(const js of ['changelog','mrbot','mrbot-knowledge','mrbot-dialogue-data','app'])assert.ok(read(f).includes('js/'+js+'.js?v='+(['app','changelog'].includes(js)?'4.2.6':['mrbot-knowledge','mrbot-dialogue-data'].includes(js)?'4.2.2':'4.1.0')));
for(const f of ['README.md','README.pl.md','README.ru.md']){assert.ok(read(f).includes('Version '+releases[0].version));assert.ok(read(f).includes('Supabase Auth'));}
assert.ok(read('docs/media/badges/version.svg').includes(releases[0].version));
console.log('PASS 4.2.6 release metadata, 3 changes in 4 languages, multilingual bot guides and dialogues, related links, README and PWA assets');

assert.ok(releases.some(r=>r.version==='4.2.3'));assert.equal(releases.find(r=>r.version==='4.2.1').changes.length,8);
assert.equal(update.date,'2027-01-02');
for(const l of ['pl','ru','en','uk']){const k=docs.find(d=>d.id==='kpi');assert.ok(k.topics.find(t=>t.id==='calendar').basic[l].includes('KPI'));assert.ok(k.topics.find(t=>t.id==='processes').related.some(r=>r.topic==='shared-obsada'));assert.ok(dlg.find(g=>g.id==='help').items.slice(-2).every(t=>t.q[l]&&t.a[l].length));}

const printFix=previous.changes.find(c=>c.module==='obsada'&&c.type==='fix'&&c.text.includes('PDF'));assert.ok(printFix);for(const locale of ['ru','en','uk'])assert.ok(printFix.textI18n[locale].includes('PDF'));

