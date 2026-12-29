const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/cloud-account.js'),'utf8');
(async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 let sdkCalls=0,session=null,active=true,holdRow=null,activations=0,profile={id:'u1',first_name:'Raman',last_name:'Horki',job_role:'senior',avatar:2,theme:'dark',language:'pl'},calls=[];
 const response=data=>({data,error:null});
 function query(table){let mode='select',payload=null;const q={select(){return q},eq(){return q},not(){return q},neq(){return q},order(){return q},upsert(p){mode='upsert';payload=p;return q},update(p){mode='update';payload=p;return q},maybeSingle(){return holdRow?holdRow.promise:Promise.resolve(response(profile))},single(){return Promise.resolve(response({id:'u1'}))},then(resolve,reject){calls.push([table,mode,payload]);if(table==='mr_profiles'&&mode==='upsert')profile=payload;return Promise.resolve(response(table==='mr_devices'&&mode==='select'?[{device_id:'another',device_name:'iPhone'}]:null)).then(resolve,reject)}};return q}
 const sdk={auth:{onAuthStateChange(){},getSession:async()=>response({session}),signInWithPassword:async()=>{session={access_token:'test-token',user:{id:'u1',email:'test@example.com'}};storage.setItem('mrrobot-cloud-auth-v1',JSON.stringify(session));return response({session})},signOut:async(args)=>{calls.push(['signOut',args]);session=null;storage.removeItem('mrrobot-cloud-auth-v1');return response(null)}},rpc:async(n,p)=>{calls.push([n,p]);return response(n==='mr_session_active'?active:true)},from:query};
 const personal={activeId:'',menu:false,gate:''},timers=new Map(),events=new Map();let timerSerial=0;const lang={value:'ru'};
 const window={navigator:{userAgent:'Mozilla Windows Chrome/1',onLine:true},localStorage:storage,sessionStorage:storage,crypto:{randomUUID:()=> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'},supabase:{createClient(){sdkCalls++;return sdk}},URL,addEventListener(k,fn){events.set(k,fn)},confirm:()=>true,MRPersonal:{normalize:p=>p.name?p:null}};
 const ctx={window,location:{search:'',hash:'',href:'https://example.test/Mr.-Robot-App/',pathname:'/Mr.-Robot-App/'},URLSearchParams,document:{documentElement:{dataset:{theme:'dark'}},hidden:false},setInterval:fn=>{const id=++timerSerial;timers.set(id,fn);return id},clearInterval:id=>timers.delete(id),setTimeout,console};
 vm.createContext(ctx);vm.runInContext(src,ctx);
 const create=()=>window.MRCloudAccount.create({reactive:x=>x,language:lang,personal,activate:(p,enter=true)=>{if(!enter){assert.equal(personal.gate,'');return}activations++;personal.activeId='cloud:'+p.id;personal.gate=''},deactivate:()=>{personal.activeId=''}});
 let c=create();
 assert.equal(c.bridgeStatus,'bridgeInactive');assert.equal(c.autoLogin,false);assert.equal(await c.restore(),false);assert.equal(sdkCalls,0,'local startup must not connect');
 await c.show();assert.equal(c.screen,'login');c.email='test@example.com';c.password='test-password';await c.credentials();assert.equal(personal.activeId,'cloud:u1');assert.equal(c.profile.preset,'character-3');assert.equal(c.devices.length,1);assert.equal(c.screen,'account');assert.equal(c.bridgeStatus,'bridgeOnline');assert.equal(c.open,false,'password login enters workspace directly');
 await c.show();assert.equal(c.screen,'account');assert.equal(c.open,true,'settings can open management');c.close();
 // The previous bug occurred on the 30-second heartbeat after opening the chooser.
 const tick=[...timers.values()].at(-1);assert.equal(typeof tick,'function');let before=activations,apiBefore=calls.length;
 personal.gate='choose';
 for(let i=0;i<4;i++){tick();await new Promise(r=>setTimeout(r,1))}
 events.get('online')();await new Promise(r=>setTimeout(r,1));
 assert.equal(personal.gate,'choose');assert.equal(activations,before);assert.equal(calls.length,apiBefore);
 // Simulate an already-running request returning after selecting "switch profile".
 personal.gate='';let release;holdRow={promise:new Promise(r=>release=r)};tick();await new Promise(r=>setTimeout(r,3));
 assert.equal(c.busy,true);
 c.pauseForChooser();personal.activeId='';personal.gate='choose';release(response(profile));holdRow=null;
 await new Promise(r=>setTimeout(r,3));assert.equal(personal.gate,'choose');assert.equal(personal.activeId,'');assert.equal(activations,before);assert.equal(c.open,false);assert.equal(timers.size,0);
 await c.resumeRemembered();assert.equal(personal.gate,'');assert.equal(personal.activeId,'cloud:u1');assert.equal(c.open,false);
 await c.show();assert.equal(c.open,true);c.edit();c.draft.name='Updated';await c.save();assert.equal(profile.first_name,'Updated');assert.equal(c.screen,'account');assert.equal(c.open,true,'editing from settings keeps management open');c.close();assert.deepEqual(Object.keys(profile).sort(),['avatar','first_name','id','job_role','language','last_name','theme']);
 assert.equal(c.statusKey,'cloudOnline');assert.equal(c.remembered.id,'u1');
 map.set('mrrobot-cloud-autologin-v1','1'); // old release default must not cause auto-entry
 personal.activeId='';const callsBeforeMigration=sdkCalls;c=create();assert.equal(c.autoLogin,false);assert.equal(await c.restore(),false);assert.equal(sdkCalls,callsBeforeMigration);assert.equal(personal.activeId,'');assert.equal(c.remembered.id,'u1');
 await c.resumeRemembered();assert.equal(personal.activeId,'cloud:u1');
 c.setAutoLogin(false);assert.equal(map.get('mrrobot-cloud-autologin-v2'),'0');
 personal.activeId='';const callsBeforeRestart=sdkCalls;c=create();assert.equal(c.autoLogin,false);
 assert.equal(await c.restore(),false);assert.equal(sdkCalls,callsBeforeRestart);assert.equal(personal.activeId,'');assert.equal(c.remembered.id,'u1');assert.equal(c.statusKey,'cloudSaved');
 await c.resumeRemembered();assert.equal(personal.activeId,'cloud:u1');assert.equal(c.statusKey,'cloudOnline');
 c.detach();personal.activeId='local-profile';assert.equal(c.bridgeStatus,'bridgeInactive');assert.equal(c.remembered.id,'u1');assert.equal(c.profile,null);assert.equal(map.has('mrrobot-cloud-profile-v1'),true);
 await c.resumeRemembered();assert.equal(personal.activeId,'cloud:u1');
 c.setAutoLogin(true);personal.activeId='';window.navigator.onLine=false;c=create();assert.equal(await c.restore(),true);assert.equal(c.statusKey,'cloudOffline');assert.equal(c.bridgeStatus,'bridgeOffline');assert.equal(personal.activeId,'cloud:u1');assert.equal(c.open,false);
 window.navigator.onLine=true;c=create();personal.activeId='';assert.equal(await c.restore(),true);await new Promise(r=>setTimeout(r,10));assert.equal(c.statusKey,'cloudOnline');assert.equal(c.open,false);
 await c.revoke('another');assert(calls.some(x=>x[0]==='mr_revoke_device_session'));
 active=false;await c.sync();assert.equal(c.error,'expired');assert.equal(personal.activeId,'');assert.equal(c.profile,null);
 active=true;await c.show();c.email='test@example.com';c.password='test-password';await c.credentials();
 await c.removeFromDevice();assert.equal(c.remembered,null);assert.equal(map.has('mrrobot-cloud-profile-v1'),false);assert.equal(map.has('mrrobot-cloud-auth-v1'),false);assert.equal(personal.activeId,'');assert(!calls.some(x=>x[0]==='deleteAccount'));assert(calls.some(x=>x[0]==='signOut'&&x[1].scope==='local'));
 // Registration never enters the app before the email code is validated.
 let signupUnexpectedSession=false, otpCalls=0, resendCalls=0;
 sdk.auth.signUp=async({email})=>{assert.equal(email,'test@example.com');session=signupUnexpectedSession?{access_token:'test-token',user:{id:'u1',email}}:null;return response({session})};
 sdk.auth.verifyOtp=async({email,token,type})=>{otpCalls++;assert.equal(type,'email');if(token!=='123456')return {data:null,error:{status:403,message:'Token expired or invalid'}};session={access_token:'test-token',user:{id:'u1',email}};return response({session})};
 sdk.auth.resend=async({type,email})=>{assert.equal(type,'signup');assert.equal(email,'test@example.com');resendCalls++;return response({})};
 await c.show();c.nav('register');c.email='test@example.com';c.password='test-password';const activationBefore=activations;await c.credentials();
 assert.equal(c.screen,'confirmSignup');assert.equal(c.open,true);assert.equal(personal.activeId,'');assert.equal(activations,activationBefore);
 c.signupToken='xyz';await c.verifySignup();assert.equal(otpCalls,0);
 c.signupToken='999999';await c.verifySignup();assert.equal(c.error,'badCode');assert.equal(personal.activeId,'');
 await c.resendSignup();assert.equal(c.error,'rate');assert.equal(resendCalls,0);
 c.resendAt=0;await c.resendSignup();assert.equal(resendCalls,1);assert.equal(c.notice,'codeResent');
 c=create();await c.show();assert.equal(c.screen,'confirmSignup');assert.equal(personal.activeId,'');
 c.signupToken='123456';await c.verifySignup();assert.equal(c.screen,'account');assert.equal(c.open,false,'verified existing profile enters workspace');assert.equal(personal.activeId,'cloud:u1');assert.equal(c.signupEmail,'');
 await c.removeFromDevice();await c.show();c.nav('register');c.email='test@example.com';c.password='test-password';signupUnexpectedSession=true;await c.credentials();
 assert.equal(c.screen,'register');assert.equal(c.error,'confirmationConfig');assert.equal(personal.activeId,'');assert.equal(session,null);
 // A remembered SDK session cannot take over an explicit add/login/register action.
 signupUnexpectedSession=false;await c.show();c.email='test@example.com';c.password='test-password';await c.credentials();
 c.pauseForChooser();personal.activeId='';personal.gate='choose';const savedId=c.remembered.id;
 let getSessionCalls=0;const getSessionOriginal=sdk.auth.getSession;
 sdk.auth.getSession=async()=>{getSessionCalls++;return getSessionOriginal()};
 const oldActivations=activations;await c.show();assert.equal(c.screen,'login');assert.equal(getSessionCalls,0);c.openAdd();assert.equal(c.screen,'addProfile');
 await c.show('login');assert.equal(c.screen,'login');assert.equal(c.email,'');assert.equal(getSessionCalls,0);
 await c.show('register');assert.equal(c.screen,'register');assert.equal(getSessionCalls,0);
 assert.equal(activations,oldActivations);assert.equal(c.remembered.id,savedId);assert.equal(personal.gate,'choose');
 c.close();assert.equal(personal.activeId,'');await c.resumeRemembered();assert.equal(personal.activeId,'cloud:u1');
 c.pauseForChooser();personal.activeId='';personal.gate='choose';c.openAdd();await c.show('register');
 sdk.auth.signUp=async({email})=>{assert.equal(email,'new@example.com');return response({session:null})};
 sdk.auth.verifyOtp=async({email,token,type})=>{assert.equal(type,'email');assert.equal(email,'new@example.com');assert.equal(token,'123456');session={access_token:'new-token',user:{id:'u2',email}};storage.setItem('mrrobot-cloud-auth-v1',JSON.stringify(session));profile=null;return response({session})};
 c.email='new@example.com';c.password='test-password';await c.credentials();assert.equal(c.screen,'confirmSignup');assert.equal(c.remembered.id,'u1');assert.equal(personal.activeId,'');
 c.setAutoLogin(true);assert.equal(await c.restore(),false);assert.equal(personal.activeId,'');
 c.signupToken='123456';await c.verifySignup();assert.equal(c.screen,'edit');assert.equal(c.open,true,'new profile still requires onboarding');assert.equal(c.draft.id,'u2');assert.equal(c.remembered,null);assert.equal(c.profile,null);assert.equal(map.has('mrrobot-cloud-profile-v1'),false);
 c.draft.name='New Account';await c.save();assert.equal(personal.activeId,'cloud:u2');assert.equal(c.remembered.id,'u2');assert.equal(c.open,false,'completed onboarding enters workspace');await c.show();assert.equal(c.open,true);assert.equal(c.screen,'account');
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const bridgeStart=html.indexOf('class="mr-bp-tile mr-bp-cloud-tile"');const bridge=html.slice(bridgeStart,html.indexOf('</section>',bridgeStart));assert(bridge.includes('Supabase')&&bridge.includes('personal.cloud.bridgeStatus')&&bridge.includes("personal.cloud.show('login')"));assert(!bridge.includes('obsadaBridgeChooseFolder'));
 for(const l of ['ru','pl','en','uk']){lang.value=l;for(const k of ['bridgeOnline','bridgeOffline','bridgeInactive','bridgeUnverified'])assert.notEqual(c.t(k),k)}
 const chooser=html.slice(html.indexOf("personal.gate==='welcome'||personal.gate==='choose'"),html.indexOf("personal.gate==='form'",html.indexOf("personal.gate==='welcome'||personal.gate==='choose'")));
 const pickerStart=html.indexOf('class="mr-profile-type-grid"'); const picker=html.slice(pickerStart,html.indexOf('</template>',pickerStart));
 assert(chooser.includes("personal.cloud.show('login')"));assert(chooser.includes("personal.cloud.t('loginAccount')"));assert(chooser.includes("personal.cloud.t('createProfile')"));
 assert.equal((picker.match(/class="mr-profile-type-card"/g)||[]).length,2);
 assert(picker.includes('cloudDescription')&&picker.includes('localDescription'));
 assert(picker.includes("personal.cloud.show('register')")&&picker.includes("personal.cloud.close();personal.start()"));
 assert(!picker.includes("personal.cloud.show('login')"));
 for(const l of ['ru','pl','en','uk']){lang.value=l;for(const k of ['createProfile','chooseProfileType','loginAccount','cloudDescription','localDescription','workDataLocal'])assert.notEqual(c.t(k),k)}
 assert(!chooser.includes('>+</span>')&&!chooser.includes('>›</span>'));
 assert(picker.includes('mr-monitor-icon')&&!picker.includes('mr-profile-type-arrow')&&!picker.includes('▣'));
 const menuStart=html.indexOf('class="mr-account-menu"');const menu=html.slice(menuStart,html.indexOf('</teleport>',menuStart)).split('<teleport')[0];
 assert.equal((menu.match(/<button/g)||[]).length,4);assert(menu.includes('v-if="team.s.owner"'));assert(!menu.includes('personal.cloud.show()')&&!menu.includes('personal.start('));
 const settingsStart=html.indexOf('class="mr-profile-actions"');const settings=html.slice(settingsStart,html.indexOf('</section>',settingsStart));
 assert(!settings.includes('importProfile('));assert(!settings.includes('removeFromDevice()'));
 assert(settings.includes('personal.active&&!personal.cloud?.selected')&&settings.includes('personal.start(true)'));
 assert(settings.includes('personal.cloud?.selected')&&settings.includes('personal.cloud.show()'));
 const accountStart=html.indexOf("personal.cloud.screen==='account'\"");const account=html.slice(accountStart,html.indexOf('</template>',accountStart));
 assert(account.includes('personal.cloud.edit()')&&account.includes("personal.cloud.nav('security')"));
 assert(chooser.includes('personal.cloud.openAdd()'));assert(!chooser.includes('importProfile('));assert(chooser.includes('mr-entry-autologin'));assert(!chooser.includes('autoLoginNote'));
 const emailTemplate=fs.readFileSync(path.join(__dirname,'../SUPABASE_CONFIRM_SIGNUP_CODE.html'),'utf8');
 assert(emailTemplate.includes('{{ .Token }}'));assert(!emailTemplate.includes('.ConfirmationURL'));
 for(const l of ['ru','pl','en','uk']){lang.value=l;assert.notEqual(c.t('security'),'security')}
 assert.equal(window.MRCloudAccount.detectDevice({userAgent:'iPhone CPU iPhone OS 18_7 like Mac OS X',platform:'iPhone'}).name,'iPhone');
 console.log('PASS cloud inactive local boot, sign-in, profile mapping, profile-only payload, device revoke, revoked session fallback, 4 languages, OTP verification, resend, fail-closed registration');
})().catch(e=>{console.error(e);process.exitCode=1});
