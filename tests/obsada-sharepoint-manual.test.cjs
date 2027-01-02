'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const load=f=>fs.readFileSync(path.join(root,f),'utf8');
test('obsolete PWA SharePoint refresh and setup routes are absent',()=>{
 const s=load('js/app.js'),html=load('index.html');
 for(const name of ['obsadaBridgeRefresh','obsadaManualSyncFile','obsadaBridgeCheck','obsadaBridgePermissionOpen','obsadaBridgeSaveSource','obsadaBridgeClearSource','spAskBridge']) {
  assert.ok(!s.includes(name)&&!html.includes(name),name);
 }
 assert.doesNotMatch(s,/MR_SP_(?:JOB|SOURCE|PERMISSION)_/);
 assert.doesNotMatch(load('css/obsada-module.css'),/\.obs-stan-review|\.obs-db-compact\b/);
});
test('active folder picker remains wired and invokes existing planner in the click stack',async()=>{
 const vm=require('node:vm'),s=load('js/app.js');
 const start=s.indexOf('async function obsadaBridgeChooseFolder()'),end=s.indexOf("const view=ref('hub');",start);
 const calls=[],obsadaBridge={};
 let selected=true;
 const obsadaPlan={state:{error:''},chooseFolder(){calls.push('pick');return Promise.resolve(selected);},getSharePointFolder(){calls.push('get');return Promise.resolve({name:'SharePoint'});}};
 const choose=vm.runInNewContext(s.slice(start,end)+';obsadaBridgeChooseFolder',{obsadaBridge,obsadaPlan,spErrorText:s=>s,spFolderPut:async()=>calls.push('save'),eMsg:(pl,ru)=>ru});
 const pending=choose();assert.deepEqual(calls,['pick']);await pending;
 assert.deepEqual(calls,['pick','get','save']);assert.equal(obsadaBridge.folderName,'MrRobot');assert.equal(obsadaBridge.error,'');
 selected=false;obsadaPlan.state.error='MRROBOT_FOLDER_REQUIRED';await choose();
 assert.match(obsadaBridge.error,/MrRobot/);assert.deepEqual(calls,['pick','get','save','pick']);
});
test('Bridge version and release metadata point to same version',()=>{
 const latest=JSON.parse(load('extension/openreports-bridge/latest.json'));
 const history=JSON.parse(load('extension/openreports-bridge/history.json'));
 const manifest=JSON.parse(load('extension/openreports-bridge/manifest.json'));
 assert.equal(latest.version,manifest.version);assert.equal(history.releases[0].version,latest.version);
 assert.equal(latest.download,`downloads/OpenReports-Bridge-v${manifest.version}.zip`);
});
test('Settings shows separate bridge source states and app exports bridge methods',()=>{
 const html=load('index.html'),js=load('js/app.js');
 // Settings is now a bridge dashboard with a tile per source instead of the
 // old SharePoint settings block.
 assert.match(html,/id="settings-openreports"[^>]*mr-bridge-settings/);
 assert.match(html,/aria-label="OpenReports"/);
 assert.match(html,/aria-label="MrRobot folder"/);
 assert.match(html,/@click="obsadaBridgeChooseFolder"/);
 assert.match(js,/async function obsadaBridgeChooseFolder/);
 assert.match(js,/obsadaPlan.chooseFolder\(\)/);
 assert.match(js,/function documentOpenReportsFolder\(\)\{document.dispatchEvent\(new CustomEvent\('mr-bridge-openreports-folder-pick'\)\);?\}/);
});
