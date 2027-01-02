const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const bot=read('js/mrbot.js'),app=read('js/app.js'),css=read('css/hub-polish.css');
const window={__MRBOT_VIEW__:{value:'obsada'}};
const c=vm.createContext({window,chatLocale:()=>c.lang,lang:'pl'});
vm.runInContext(read('js/mrbot-knowledge.js'),c);
vm.runInContext(bot.slice(bot.indexOf('function context()'),bot.indexOf('let docSmartReturn'))+';this.smartContext=smartContext;this.context=context;',c);
const state={tab:'today'};
const a=vm.createContext({view:{value:'obsada'},obsada:{state}});
vm.runInContext(app.slice(app.indexOf('const mrBotHelpState='),app.indexOf('window.__MRBOT_HELP_STATE__='))+';this.help=mrBotHelpState;',a);
window.__MRBOT_HELP_STATE__=a.help;
for(const [tab,topic] of Object.entries({today:'overview',planning:'planning',nextday:'tomorrow',competencies:'competencies',intelligence:'analysis',history:'history'})){
 state.tab=tab;
 for(const lang of ['pl','ru','en','uk']){
  c.lang=lang;
  assert.equal(c.context(),'obsada');
  const hint=c.smartContext();assert.equal(hint.doc.category,'obsada');assert.equal(hint.doc.topic,topic);assert.ok(hint.label.startsWith('Obsada · '));assert.equal(hint.stage,null);
 }
}
assert.match(bot,/\['obsada','👥'\]/u);
assert.match(bot,/guideCategory==='obsada'.*smartOpenDoc/);
assert.match(app,/obsadaTab:obsada.state.tab/);
assert.match(css,/#app\[data-active-module="hub"\]\{padding-bottom:calc\(100px/);
console.log('PASS Obsada context for all six tabs and four languages, direct documentation links, HUB bottom action clearance');
