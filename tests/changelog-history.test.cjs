'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const app=read('js/app.js'),html=read('index.html'),css=read('css/styles.css');
const start=app.indexOf('const MODULE_LABELS='),end=app.indexOf('function median',start);
const {labels,filter,counts,kind,keys}=vm.runInNewContext(app.slice(start,end)+';({labels:MODULE_LABELS,filter:clFilterEntries,counts:clCounts,kind:clType,keys:clModuleKeys})');
const releases=vm.runInNewContext(read('js/changelog.js')+';CHANGELOG_ALL');
const {presentation,renderChangelogPreview,featured}=vm.runInNewContext(read('js/changelog.js')+';({presentation:CHANGELOG_PRESENTATION,renderChangelogPreview,featured:CHANGELOG_FEATURED_RELEASES})');
const copy=JSON.stringify(releases);
const update=releases.find(r=>r.version==='4.2.5'),releaseIndex=releases.indexOf(update),total=releases.reduce((n,r)=>n+r.changes.length,0);
test('all 126 versions and 615 changes preceding 4.2.5 remain filterable',()=>{
 assert.ok(releaseIndex>=0);assert.equal(releases.slice(releaseIndex+1).length,126);
 assert.equal(releases.slice(releaseIndex+1).reduce((sum,r)=>sum+r.changes.length,0),615);
 assert.equal(filter(releases,'','').length,releases.length);
 assert.equal(filter(releases,'','').reduce((n,r)=>n+r.matched.length,0),total);
 assert.equal(new Set(releases.map(r=>r.version)).size,releases.length);
 for(const module of keys(releases)){
  assert.ok(labels[module],module);
  for(const type of ['', 'new','upd','fix']){
   const got=filter(releases,module,type);
   const expected=releases.flatMap(r=>r.changes).filter(c=>c.module===module&&(!type||kind(c.type)===type));
   assert.equal(got.reduce((n,r)=>n+r.matched.length,0),expected.length);
   for(const r of got)for(const item of r.matched)assert.equal(item.change,r.changes[item.index]);
  }
 }
 assert.equal(filter(releases,'missing','fix').length,0);
 assert.equal(JSON.stringify(releases),copy,'No history mutation');
});
test('historical improvement aliases count as improvements; displayed totals match filter results',()=>{
 for(const t of ['improve','improved','improvement','upd'])assert.equal(kind(t),'upd');
 const changes=releases.flatMap(r=>r.changes);
 const c=counts(changes);assert.equal(c.new+c.upd+c.fix,total);
 for(const k of ['new','upd','fix'])assert.equal(c[k],filter(releases,'',k).reduce((n,r)=>n+r.matched.length,0));
});
function lum(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0)}
function ratio(a,b){return (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)}
test('all new chips and both version-gradient stops reach 4.5:1 contrast',()=>{
 for(const [k,v] of Object.entries(labels))assert.ok(ratio(v.color,v.fg)>=4.5,k);
 assert.notEqual(labels.cloud.color,labels.rs.color);assert.notEqual(labels.hub.color,labels.ui.color);
 for(const [fg,bg] of [['#6841aa','#eee9fa'],['#e1d5ff','#3a3150'],['#145481','#e2f1fc'],['#b8e4ff','#243c50'],['#166443','#e3f3e9'],['#b6edca','#263f35'],['#795016','#fff0d4'],['#ffe0a4','#493d28']])assert.ok(ratio(fg,bg)>=4.5,fg);
 assert.ok(ratio('#585acb','#ffffff')>=4.5);assert.ok(ratio('#4f46e5','#ffffff')>=4.5);
});
test('localized headings, toggles, counts, filters, reset and both visual examples are present',()=>{
 for(const c of update.changes)for(const lang of ['pl','ru','en','uk'])assert.ok(c.headingI18n[lang]&&(lang==='pl'?c.text:c.textI18n[lang]));
 assert.match(html,/v-model="clModule"/);assert.match(html,/v-model="clKind"/);assert.match(html,/@click="clReset"/);
 assert.match(html,/:aria-expanded="clIsOpen\(entry\)"/);assert.match(html,/@click="clToggle\(entry\)"/);
 assert.match(html,/v-if="clIsOpen\(entry\)"/);assert.match(html,/clCounts\(entry.matched.map/);
 assert.match(html,/item.change.preview==='palette'/);assert.match(html,/item.change.preview==='filters'/);
 const fragment=html.slice(html.indexOf('class="changelog-change cl-change"'),html.indexOf('</main>',html.indexOf('class="changelog-change cl-change"')));
 const comparison=fragment.match(/<details[^>]+class="cl-change-details"[^>]*>/)[0];
 assert.doesNotMatch(comparison,/\bopen\b/,'All comparison panels start closed, even in the latest release');
 assert.ok(fragment.indexOf('class="text" v-html=')<fragment.indexOf('<details'),'Full text is always visible outside the comparison');

 assert.match(html,/mr-holiday-tree mr-release-tree/);assert.match(css,/\.cl-compare\{display:grid/);
 assert.ok(app.includes("clExpanded.value[entry.version]??(Boolean(clModule.value||clKind.value)||entry.version===latestChangelog?.version)"));
 assert.ok(app.includes("watch([clModule,clKind,clReleaseCategory],()=>{clExpanded.value={};})"));
});
test('the actual Vue release-history template compiles and renders filtered versions with the real Vue runtime',()=>{
 // Lightweight renderer-independent compile/render check. Real browser visual testing is separate.
 const context=vm.createContext({console:{warn(){},error:console.error},document:{createElement(){return {set innerHTML(s){this.textContent=s;this.children=[{getAttribute:()=>s.match(/foo="([\s\S]*)">/)[1]}]}}}}});
 vm.runInContext(read('js/vue.global.js'),context);
 const start=html.indexOf('<div class="changelog-era current">',html.indexOf('<template v-else-if="view === \'changelog\'">'));
 const fragment=html.slice(start,html.indexOf('</main>',start));
 const render=context.Vue.compile(fragment,{onError:e=>{throw e}});
 const opts=vm.runInNewContext(app.slice(app.indexOf('function clIsFeatured('),app.indexOf('const startupChanges='))+';({clIsFeatured,clFeaturedKind,clFeaturedHighlights,clPreview,clPreviewMarkup,clHeading})',{CHANGELOG_FEATURED_RELEASES:featured,CHANGELOG_PRESENTATION:presentation,renderChangelogPreview,uiLanguage:{value:'en'},tr:s=>String(s)});
 const mock={...opts,tr:s=>String(s),clWord:s=>s,clLabel:k=>labels[k].label,clType:kind,clCounts:counts,clChip:k=>({background:labels[k].color,color:labels[k].fg}),clModule:'rs',clKind:'fix',clReleaseCategory:'',clReleaseCategories:['generation','major','milestone','special'],clModuleOptions:keys(releases),clFiltered:filter(releases,'rs','fix'),clTotal:filter(releases,'rs','fix').reduce((n,r)=>n+r.matched.length,0),clActiveFilter:true,clReset(){},clToggle(){},clIsOpen:()=>true,isChangelogEntryNew:()=>false,uiLanguage:'en',latestChangelog:releases[0],moduleLabels:labels};
 const vnode=render.call(mock,mock,[]);
 assert.ok(vnode);
 function visit(v,out){if(Array.isArray(v)){for(const x of v)visit(x,out);return;}if(!v||typeof v!=='object')return;out.push(v);visit(v.children,out);}
 const nodes=[];visit(vnode,nodes);
 assert.equal(nodes.filter(n=>String(n.props?.class||'').includes('cl-release-toggle')).length,mock.clFiltered.length);
 assert.equal(nodes.filter(n=>String(n.props?.class||'').includes('cl-change-meta')).length,mock.clTotal);
 // Render every version in each locale, including only the deliberately curated comparisons.
 for(const language of ['pl','ru','en','uk']){
  const localized=vm.runInNewContext(app.slice(app.indexOf('function clIsFeatured('),app.indexOf('const startupChanges='))+';({clIsFeatured,clFeaturedKind,clFeaturedHighlights,clPreview,clPreviewMarkup,clHeading})',{CHANGELOG_FEATURED_RELEASES:featured,CHANGELOG_PRESENTATION:presentation,renderChangelogPreview,uiLanguage:{value:language},tr:v=>String(v)});
  const all={...mock,...localized,uiLanguage:language,clModule:'',clKind:'',clActiveFilter:false,clFiltered:filter(releases,'',''),clTotal:total};
  const allNodes=[];visit(render.call(all,all,[]),allNodes);
  assert.equal(allNodes.filter(n=>String(n.props?.class||'').includes('cl-visual-comparison')).length,Object.keys(presentation).length,language);
  assert.equal(allNodes.filter(n=>String(n.props?.class||'').includes('cl-change-meta')).length,total,language);
  const previews=allNodes.filter(n=>n.type==='details'&&String(n.props?.class||'').includes('cl-change-details'));
  assert.equal(previews.length,Object.keys(presentation).length+2,language);
  assert.ok(previews.every(n=>!n.props?.open),language);
  assert.equal(allNodes.filter(n=>n.props?.class==='text'&&n.props?.innerHTML!==undefined).length,total,language);
  const collapsed={...all,clIsOpen:()=>false};
  const cards=[];visit(render.call(collapsed,collapsed,[]),cards);
  assert.equal(cards.filter(n=>n.props?.class==='cl-major-badge').length,Object.keys(featured).length,language);
  assert.equal(cards.filter(n=>n.props?.class==='cl-featured-highlight').length,Object.values(featured).reduce((n,x)=>n+x.highlights.length,0),language);
  for(const entry of all.clFiltered){
   assert.equal(localized.clIsFeatured(entry),Object.hasOwn(featured,entry.version));
   for(const item of localized.clFeaturedHighlights(entry))assert.ok(item.label&&entry.matched.some(m=>m.index===item.index&&m.change.module===item.module));
  }
  for(const entry of filter(releases,'obsada','fix')){
   for(const item of localized.clFeaturedHighlights(entry))assert.ok(entry.matched.some(m=>m.index===item.index&&m.change.module==='obsada'&&kind(m.change.type)==='fix'));
  }


 }

});
test('release expansion state follows filters, supports toggling and resets cleanly',async()=>{
 const context=vm.createContext({console});
 vm.runInContext(read('js/vue.global.js'),context);
 const start=app.indexOf('const clModule=ref('),end=app.indexOf('const startupChanges=',start);
 const model=vm.runInContext("const {ref,computed,watch}=Vue; const view=ref('changelog'),uiLanguage=ref('pl');"+app.slice(app.indexOf('const MODULE_LABELS='),app.indexOf('function median'))+";"+read('js/changelog.js')+";const changelogAll=CHANGELOG_ALL,moduleLabels=MODULE_LABELS,latestChangelog=CHANGELOG_ALL[0];"+app.slice(start,end)+";({clModule,clKind,clReleaseCategory,clFiltered,clTotal,clIsOpen,clToggle,clReset,view,nextTick:Vue.nextTick,latestChangelog})",context);
 const older=releases[1];assert.equal(model.clIsOpen(model.latestChangelog),true);assert.equal(model.clIsOpen(older),false);
 model.clToggle(older);assert.equal(model.clIsOpen(older),true);model.clToggle(older);assert.equal(model.clIsOpen(older),false);
 model.clModule.value='rs';model.clKind.value='fix';await model.nextTick();
 assert.ok(model.clFiltered.value.length>0);assert.ok(model.clIsOpen(model.clFiltered.value[0]));
 model.clToggle(model.clFiltered.value[0]);assert.equal(model.clIsOpen(model.clFiltered.value[0]),false);
 model.clReset();await model.nextTick();assert.equal(model.clTotal.value,total);assert.equal(model.clIsOpen(older),false);
 model.clReleaseCategory.value='featured';await model.nextTick();
 assert.equal(model.clFiltered.value.length,12);
 assert.ok(model.clFiltered.value.every(r=>Object.hasOwn(featured,r.version)));
 assert.ok(model.clFiltered.value.every(r=>!model.clIsOpen(r)),'category-only filtering must keep summaries collapsed');
 for(const category of ['generation','major','milestone','special']){
  model.clReleaseCategory.value=category;await model.nextTick();
  assert.equal(model.clFiltered.value.length,Object.values(featured).filter(f=>f.kind===category).length);
  assert.ok(model.clFiltered.value.every(r=>featured[r.version].kind===category));
 }
 model.clReleaseCategory.value='major';model.clModule.value='obsada';model.clKind.value='new';await model.nextTick();
 const expected=filter(releases,'obsada','new').filter(r=>featured[r.version]?.kind==='major');
 assert.equal(model.clFiltered.value.length,expected.length);
 assert.equal(model.clTotal.value,expected.reduce((n,r)=>n+r.matched.length,0));
 model.clReset();await model.nextTick();assert.equal(model.clReleaseCategory.value,'');assert.equal(model.clTotal.value,total);

 model.clModule.value='obsada';await model.nextTick();model.view.value='hub';await model.nextTick();
 assert.equal(model.clModule.value,'');assert.equal(model.clKind.value,'');assert.equal(model.clReleaseCategory.value,'');
});

test('historical comparisons are localized and attached only to real changes',()=>{
 const historic=Object.keys(presentation).filter(k=>!k.startsWith('4.2.5:'));
 assert.ok(historic.length>0&&historic.length<30);
 assert.notEqual(presentation['4.2.2:1'],undefined);
 assert.ok(!presentation['4.2.3:0']&&!presentation['4.2.3:2'],'logic-only changes must not acquire filler visuals');
 assert.doesNotMatch(html,/cl-viz-token|cl-viz-head/);
 assert.doesNotMatch(app,/plain\.slice\(0,98\)/);
 for(const [key,scene] of Object.entries(presentation)){
  const [v,i]=key.split(':');assert.ok(releases.find(r=>r.version===v)?.changes[Number(i)],key);
  for(const lang of ['pl','ru','en','uk']){
   const before=renderChangelogPreview(scene,'before',lang),after=renderChangelogPreview(scene,'after',lang);
   assert.ok(before.includes('cl-ui-')&&after.includes('cl-ui-'),key+' '+lang);
   assert.notEqual(before,after,key+' '+lang);
   assert.doesNotMatch(before+after,/undefined|NaN|<script|<button|<input/);
  }
 }
 assert.match(renderChangelogPreview('period','after','ru'),/01\/2027[\s\S]*cl-ui-menu[\s\S]*SINSAY[\s\S]*MOHITO/);
 assert.doesNotMatch(renderChangelogPreview('period','before','ru'),/cl-ui-menu/);
 assert.match(renderChangelogPreview('empty','after','ru'),/cl-ui-centered/);
 assert.doesNotMatch(renderChangelogPreview('empty','before','ru'),/cl-ui-centered/);
 assert.match(renderChangelogPreview('dec-tsu','before','en'),/>TSU</);
 assert.doesNotMatch(renderChangelogPreview('dec-tsu','after','en'),/>TSU</);
 assert.match(renderChangelogPreview('startup','before','ru'),/cl-ui-toast[\s\S]*cl-ui-dialog[\s\S]*cl-ui-update/);
 assert.doesNotMatch(renderChangelogPreview('startup','after','ru'),/cl-ui-toast|cl-ui-update/);
 assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(releases.slice(1))).digest('hex'),'28cae7f72537ff358cb50ed7b9414005c79cc7d4e802094f7c3131898821a5aa');
 assert.equal(releases[0].version,'4.2.6');
 assert.equal(releases.length,128);assert.equal(total,622);
 assert.ok(!featured['4.2.6']&&!featured['4.2.5']);
 assert.ok(featured['4.0.0']&&featured['4.1.0']);
  const expected={'1.0.0':'milestone','2.2.0':'milestone','3.3.0':'milestone','3.6.7':'milestone','3.6.18':'major','3.8.0':'major','3.18.0':'major','3.25.0':'major','3.33.0':'special','4.0.0':'generation','4.1.0':'major','4.2.0':'major'};
 assert.deepEqual(Object.fromEntries(Object.entries(featured).map(([v,f])=>[v,f.kind])),expected);
 for(const [v,meta] of Object.entries(featured))for(const item of meta.highlights){
  assert.ok(releases.find(r=>r.version===v)?.changes[item.index]);assert.equal(item.labels.length,4);assert.ok(item.labels.every(Boolean));
 }
 const raw=read('js/changelog.js');const old=JSON.stringify(releases.slice(releaseIndex+1));
 assert.equal(require('node:crypto').createHash('sha256').update(old).digest('hex'),'fe6db250ef0066d24f7de937211da9af94a716557162c7ebffb1316411498bdc');
});
