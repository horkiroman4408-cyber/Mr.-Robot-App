/* Optional cloud identity: never reads or sends workspace data. */
(function(global){
'use strict';
const URL='https://ziflmdenewzanneyhwqv.supabase.co', KEY='sb_publishable_Fe5fUcr97X0C_BfxeLCYqA_Hjiry1-F';
const labels={
 bridgeOnline:['Подключено','Połączono','Connected','Підключено'],
 bridgeOffline:['Офлайн','Offline','Offline','Офлайн'],
 bridgeInactive:['Не подключено','Nie połączono','Not connected','Не підключено'],
 bridgeUnverified:['Не проверено','Niezweryfikowane','Not verified','Не перевірено'],

 createProfile:['Создать профиль','Utwórz profil','Create profile','Створити профіль'],
 chooseProfileType:['Выбери тип профиля','Wybierz typ profilu','Choose a profile type','Вибери тип профілю'],
 loginAccount:['Войти в аккаунт','Zaloguj się na konto','Sign in to account','Увійти до акаунта'],
 cloudDescription:['Регистрация по почте. Имя, аватар, тема и язык синхронизируются между устройствами.','Rejestracja e-mailem. Imię, awatar, motyw i język synchronizują się między urządzeniami.','Register by email. Your name, avatar, theme and language sync across devices.','Реєстрація поштою. Ім’я, аватар, тема й мова синхронізуються між пристроями.'],
 localDescription:['Без регистрации и пароля. Профиль хранится на этом устройстве и работает без интернета.','Bez rejestracji i hasła. Profil jest zapisany na tym urządzeniu i działa bez internetu.','No registration or password. Your profile stays on this device and works offline.','Без реєстрації та пароля. Профіль зберігається на цьому пристрої та працює без інтернету.'],
 workDataLocal:["Профиль и настройки синхронизируются в облаке. Общая Obsada требует отдельного доступа. Excel, WMS и файлы Bridge остаются локальными.", "Profil i ustawienia synchronizują się w chmurze. Wspólna Obsada wymaga osobnego dostępu. Raporty Excel, WMS i pliki Bridge pozostają lokalne.", "Profile and preferences sync in the cloud. Shared Obsada requires separate access. Excel reports, WMS and Bridge files remain local.", "Профіль і налаштування синхронізуються у хмарі. Спільна Obsada потребує окремого доступу. Excel, WMS і файли Bridge залишаються локальними."],

 addProfile:['Добавить профиль','Dodaj profil','Add profile','Додати профіль'],
 anotherAccount:['Войти в другой аккаунт','Zaloguj się na inne konto','Sign in to another account','Увійти до іншого акаунта'],
 newCloudAccount:['Создать облачный аккаунт','Utwórz konto w chmurze','Create cloud account','Створити хмарний акаунт'],
 switchAccountNote:['На устройстве сохраняется один облачный профиль. При входе в другой аккаунт сохранённый профиль заменится.','Na urządzeniu zapisywany jest jeden profil w chmurze. Po zalogowaniu na inne konto zapisany profil zostanie zastąpiony.','One cloud profile is saved on this device. Signing in to another account replaces the saved profile.','На пристрої зберігається один хмарний профіль. Після входу до іншого акаунта збережений профіль буде замінено.'],
 continueSignup:['Продолжить подтверждение почты','Kontynuuj potwierdzanie e-maila','Continue email verification','Продовжити підтвердження пошти'],

 signupCode:['Подтверждение почты','Potwierdzenie adresu e-mail','Confirm your email','Підтвердження пошти'],
 signupCodeNote:['Введи одноразовый код из письма. Проверь спам и карантин рабочей почты.','Wpisz jednorazowy kod z wiadomości. Sprawdź spam i kwarantannę poczty służbowej.','Enter the one-time code from the email. Check spam and your company mail quarantine.','Введи одноразовий код з листа. Перевір спам і карантин робочої пошти.'],
 codeLabel:['Код из письма','Kod z wiadomości','Email code','Код із листа'],
 codeVerify:['Подтвердить почту','Potwierdź e-mail','Confirm email','Підтвердити пошту'],
 resendCode:['Отправить код повторно','Wyślij kod ponownie','Resend code','Надіслати код повторно'],
 codeResent:['Код отправлен повторно. Проверь почту.','Kod został wysłany ponownie. Sprawdź pocztę.','Code resent. Check your email.','Код надіслано повторно. Перевір пошту.'],
 badCode:['Код неверный или истёк. Запроси новый.','Kod jest nieprawidłowy lub wygasł. Poproś o nowy.','The code is incorrect or expired. Request a new one.','Код неправильний або прострочений. Запроси новий.'],
 confirmationConfig:['Не удалось безопасно завершить регистрацию: требуется подтверждение почты. Обратись к администратору.','Nie można bezpiecznie zakończyć rejestracji: wymagane jest potwierdzenie e-maila. Skontaktuj się z administratorem.','Could not securely complete registration: email confirmation is required. Contact the administrator.','Не вдалося безпечно завершити реєстрацію: потрібне підтвердження пошти. Звернися до адміністратора.'],
 autoLogin:['Автоматический вход','Automatyczne logowanie','Automatic sign-in','Автоматичний вхід'],
 autoLoginNote:['Включи, только если хочешь пропускать выбор профиля при запуске.','Włącz tylko, jeśli chcesz pomijać wybór profilu przy uruchomieniu.','Enable only to skip the profile chooser at launch.','Увімкни, лише якщо хочеш пропускати вибір профілю під час запуску.'],
 cloudOnline:['Облачный · онлайн','Chmura · online','Cloud · online','Хмарний · онлайн'],
 cloudOffline:['Облачный · офлайн','Chmura · offline','Cloud · offline','Хмарний · офлайн'],
 cloudSaved:['Облачный · сохранён','Chmura · zapisane','Cloud · saved','Хмарний · збережений'],
 removeDeviceShort:['Убрать','Usuń','Remove','Прибрати'],
 removeDevice:['Убрать с устройства','Usuń z urządzenia','Remove from device','Прибрати з пристрою'],
 removeDeviceConfirm:['Выйти из облачного аккаунта на этом устройстве и убрать сохранённый профиль? Аккаунт и данные на других устройствах сохранятся.','Wylogować się z chmury na tym urządzeniu i usunąć zapisany profil? Konto i dane na innych urządzeniach pozostaną.','Sign out on this device and remove the saved cloud profile? The account and data on other devices will remain.','Вийти з хмарного акаунта на цьому пристрої та прибрати збережений профіль? Акаунт і дані на інших пристроях залишаться.'],
 removedOffline:['Профиль убран с устройства. Сервер не подтвердил завершение сеанса.','Profil usunięto z urządzenia. Serwer nie potwierdził zakończenia sesji.','Profile removed from this device. The server did not confirm session termination.','Профіль прибрано з пристрою. Сервер не підтвердив завершення сеансу.'],
 removedDevice:['Облачный профиль убран с устройства.','Profil w chmurze usunięto z urządzenia.','Cloud profile removed from this device.','Хмарний профіль прибрано з пристрою.'],
 cloud:['Облачный аккаунт','Konto w chmurze','Cloud account','Хмарний акаунт'],
 signIn:['Войти в облачный аккаунт','Zaloguj się do chmury','Sign in to cloud account','Увійти до хмарного акаунта'],
 register:['Создать аккаунт','Utwórz konto','Create account','Створити акаунт'],
 local:['Локальный профиль','Profil lokalny','Local profile','Локальний профіль'],
 scope:["Профиль и настройки синхронизируются в облаке. Общая Obsada требует отдельного доступа. Excel, WMS и файлы Bridge остаются локальными.", "Profil i ustawienia synchronizują się w chmurze. Wspólna Obsada wymaga osobnego dostępu. Raporty Excel, WMS i pliki Bridge pozostają lokalne.", "Profile and preferences sync in the cloud. Shared Obsada requires separate access. Excel reports, WMS and Bridge files remain local.", "Профіль і налаштування синхронізуються у хмарі. Спільна Obsada потребує окремого доступу. Excel, WMS і файли Bridge залишаються локальними."],
 email:['Электронная почта','Adres e-mail','Email address','Електронна пошта'],
 password:['Пароль','Hasło','Password','Пароль'],
 currentPassword:['Текущий пароль','Obecne hasło','Current password','Поточний пароль'],
 newPassword:['Новый пароль','Nowe hasło','New password','Новий пароль'],
 confirmPassword:['Повтори пароль','Powtórz hasło','Repeat password','Повтори пароль'],
 forgot:['Забыли пароль?','Nie pamiętasz hasła?','Forgot password?','Забули пароль?'],
 send:['Отправить письмо','Wyślij wiadomość','Send email','Надіслати лист'],
 confirmation:['Проверь почту, включая спам, и перейди по ссылке.','Sprawdź pocztę, także spam, i otwórz link.','Check your email, including spam, and open the link.','Перевір пошту, включно зі спамом, і відкрий посилання.'],
 security:['Пароль и безопасность','Hasło i bezpieczeństwo','Password and security','Пароль і безпека'],
 changePassword:['Изменить пароль','Zmień hasło','Change password','Змінити пароль'],
 changeEmail:['Изменить почту','Zmień adres e-mail','Change email','Змінити пошту'],
 deleteAccount:['Удалить аккаунт','Usuń konto','Delete account','Видалити акаунт'],
 deleteWarning:['Облачный аккаунт и его профиль будут удалены безвозвратно. Локальные рабочие данные останутся.','Konto w chmurze i profil zostaną trwale usunięte. Lokalne dane robocze pozostaną.','The cloud account and profile will be permanently deleted. Local work data will remain.','Хмарний акаунт і профіль буде видалено назавжди. Локальні робочі дані залишаться.'],
 confirmDelete:['Подтверждаю удаление аккаунта','Potwierdzam usunięcie konta','I confirm account deletion','Підтверджую видалення акаунта'],
 devices:['Устройства аккаунта','Urządzenia konta','Account devices','Пристрої акаунта'],
 thisDevice:['Это устройство','To urządzenie','This device','Цей пристрій'],
 revoke:['Завершить сеанс','Zakończ sesję','End session','Завершити сеанс'],
 revokeOthers:['Завершить другие сеансы','Zakończ inne sesje','End other sessions','Завершити інші сеанси'],
 activity:['Последняя активность','Ostatnia aktywność','Last activity','Остання активність'],
 sync:['Синхронизировать','Synchronizuj','Sync','Синхронізувати'],
 synced:['Профиль синхронизирован','Profil zsynchronizowany','Profile synced','Профіль синхронізовано'],
 offline:['Облако недоступно. Локальные модули работают как обычно.','Chmura niedostępna. Moduły lokalne działają normalnie.','Cloud unavailable. Local modules still work normally.','Хмара недоступна. Локальні модулі працюють як завжди.'],
 expired:['Сеанс завершён. Войди снова.','Sesja zakończona. Zaloguj się ponownie.','Session ended. Sign in again.','Сеанс завершено. Увійди знову.'],
 badLink:['Ссылка недействительна или истекла. Запроси новую.','Link jest nieprawidłowy lub wygasł. Poproś o nowy.','The link is invalid or expired. Request a new one.','Посилання недійсне або прострочене. Запроси нове.'],
 invalid:['Неверная почта или пароль.','Nieprawidłowy e-mail lub hasło.','Incorrect email or password.','Неправильна пошта або пароль.'],
 rate:['Слишком много попыток. Попробуй позже.','Zbyt wiele prób. Spróbuj później.','Too many attempts. Try again later.','Забагато спроб. Спробуй пізніше.'],
 unconfirmed:['Сначала подтверди почту.','Najpierw potwierdź e-mail.','Confirm your email first.','Спочатку підтвердь пошту.'],
 mismatch:['Пароли не совпадают.','Hasła nie są identyczne.','Passwords do not match.','Паролі не збігаються.'],
 failed:['Не удалось выполнить операцию. Попробуй ещё раз.','Nie udało się wykonać operacji. Spróbuj ponownie.','Could not complete the operation. Try again.','Не вдалося виконати операцію. Спробуй ще раз.'],
 changed:['Пароль изменён.','Hasło zmienione.','Password changed.','Пароль змінено.'],
 continue:['Продолжить работу','Przejdź do pracy','Continue to workspace','Продовжити роботу'],
 pending:['Изменения не синхронизированы. Повтори попытку.','Zmiany nie zostały zsynchronizowane. Ponów próbę.','Changes not synced. Try again.','Зміни не синхронізовано. Повтори спробу.'],
 deviceNote:['Список показывает активные сеансы, не физические устройства. Один браузер и PWA могут иметь разные сеансы.','Lista pokazuje aktywne sesje, nie fizyczne urządzenia. Przeglądarka i PWA mogą mieć odrębne sesje.','The list shows active sessions, not physical devices. A browser and PWA may have separate sessions.','Список показує активні сеанси, а не фізичні пристрої. Браузер і PWA можуть мати різні сеанси.'],
 close:['Закрыть','Zamknij','Close','Закрити'],
 profileRequired:['Заполни профиль, чтобы продолжить.','Uzupełnij profil, aby kontynuować.','Complete your profile to continue.','Заповни профіль, щоб продовжити.']
};
const read=(k)=>{try{return global.localStorage.getItem(k)}catch{return null}};
const put=(k,v)=>{try{global.localStorage.setItem(k,v)}catch{}};
const remove=k=>{try{global.localStorage.removeItem(k)}catch{}};
const cacheKey='mrrobot-cloud-profile-v1', selection='mrrobot-cloud-selected-v1', authKey='mrrobot-cloud-auth-v1', recoveryKey='mrrobot-cloud-recovery-v1', autoKey='mrrobot-cloud-autologin-v2', signupKey='mrrobot-cloud-pending-signup-v1';
const callback=(()=>{const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1));const get=k=>h.get(k)||q.get(k);return {active:!!(get('access_token')||get('token_hash')||get('code')||get('error_code')||q.get('flow')==='recovery'),recovery:get('type')==='recovery'||q.get('flow')==='recovery',token:get('access_token'),refresh:get('refresh_token'),hash:get('token_hash'),code:get('code'),error:get('error_code')||get('error'),type:get('type')}})();
const root=()=>new global.URL('./',location.href).href;
const requireOK=r=>{if(r.error)throw r.error;return r.data};
const encode=(p,id)=>({id,first_name:p.name.trim(),last_name:p.surname.trim(),job_role:p.role,avatar:Math.max(0,Number(p.preset?.split('-')[1]||1)-1),theme:p.theme,language:p.lang});
const decode=r=>global.MRPersonal.normalize({id:r.id,name:r.first_name,surname:r.last_name,role:r.job_role,preset:'character-'+(Number(r.avatar)+1),theme:r.theme,lang:r.language});
function detectDevice(nav=window.navigator||{}, standalone=false){
 const ua=String(nav.userAgent||''), platform=String(nav.platform||'');
 const ipad=/iPad/i.test(ua)||(/Mac/i.test(platform)&&Number(nav.maxTouchPoints)>1);
 const version=(re)=>{const m=ua.match(re);return m?m[1].replace(/_/g,'.'):''};
 let name='Device',os='Unknown OS',kind='desktop';
 if(ipad){name='iPad';os='iPadOS';kind='tablet'}
 else if(/iPhone|iPod/i.test(ua)){name=/iPod/i.test(ua)?'iPod':'iPhone';os='iOS';kind='phone'}
 else if(/Android/i.test(ua)){name=/Mobile/i.test(ua)?'Android phone':'Android tablet';os='Android';kind=/Mobile/i.test(ua)?'phone':'tablet'}
 else if(/Windows/i.test(ua)||/Win/i.test(platform)){name='Windows PC';os='Windows'}
 else if(/Macintosh|Mac OS X/i.test(ua)||/Mac/i.test(platform)){name='Mac';os='macOS'}
 else if(/CrOS/i.test(ua)){name='Chromebook';os='ChromeOS'}
 else if(/Linux/i.test(ua)||/Linux/i.test(platform)){name='Linux PC';os='Linux'}
 const ver=(os==='iOS'||os==='iPadOS')?version(/(?:CPU (?:iPhone )?|iPhone )OS ([0-9_]+)/i):os==='Android'?version(/Android ([0-9.]+)/i):'';
 if(ver)os+=' '+ver;
 let browser='In-app browser';
 if(/EdgiOS|EdgA|Edg\//i.test(ua))browser='Microsoft Edge';
 else if(/OPiOS|OPR\/|Opera/i.test(ua))browser='Opera';
 else if(/SamsungBrowser/i.test(ua))browser='Samsung Internet';
 else if(/CriOS|Chrome\/|Chromium\//i.test(ua))browser='Chrome';
 else if(/FxiOS|Firefox\//i.test(ua))browser='Firefox';
 else if(/Version\/[0-9.]+.*Safari\//i.test(ua))browser='Safari';
 return {name,os,browser:standalone?'PWA · '+browser:browser,kind,simulated:false};
}
function create({reactive,language,personal,activate,deactivate}){
 let client=null,user=null,pulseTimer=null,deviceId=read('mrrobot-cloud-device-id'),pending={},prefQueue=Promise.resolve(),generation=0;
 const memory=new Map();
 const storage={getItem(k){let v=read(k);if(v===null){try{v=global.sessionStorage.getItem(k)}catch{}}return v??memory.get(k)??null},setItem(k,v){memory.set(k,v);put(k,v);try{global.sessionStorage.setItem(k,v)}catch{}},removeItem(k){memory.delete(k);remove(k);try{global.sessionStorage.removeItem(k)}catch{}}};
 const device=detectDevice(global.navigator,!!(global.navigator?.standalone||global.matchMedia?.('(display-mode: standalone)').matches));
 function sdk(){if(!client){
  if(!global.supabase?.createClient)throw Error('SDK unavailable');
  if(!deviceId){deviceId=global.crypto.randomUUID();put('mrrobot-cloud-device-id',deviceId)}
  client=global.supabase.createClient(URL,KEY,{auth:{storage,storageKey:authKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT')setTimeout(()=>{if(!c.busy&&user){clear();c.error='expired'}},0)});
 }return client}
 function cachedProfile(){try{const p=JSON.parse(read(cacheKey)||'null');return p?.id?global.MRPersonal.normalize(p):null}catch{return null}}
 function cachedSessionMatches(id){try{const s=JSON.parse(storage.getItem(authKey)||'null');return !!s?.access_token&&s?.user?.id===id&&!read(recoveryKey)}catch{return false}}
 function signupRead(){try{return global.sessionStorage.getItem(signupKey)||''}catch{return ''}}
 function signupWrite(email){try{if(email)global.sessionStorage.setItem(signupKey,email);else global.sessionStorage.removeItem(signupKey)}catch{}}
 const c=reactive({signupEmail:signupRead(),signupToken:'',resendAt:0,remembered:cachedProfile(),autoLogin:read(autoKey)==='1',connectionLost:global.navigator?.onLine===false,deviceNotice:'',open:false,screen:'login',busy:false,error:'',notice:'',profile:null,email:'',devices:[],draft:{},password:'',current:'',repeat:'',newEmail:'',confirmed:false,online:false,
  t(k){return labels[k]?.[['ru','pl','en','uk'].indexOf(language.value)]||labels[k]?.[2]||k},
  get statusKey(){return this.online?'cloudOnline':this.connectionLost?'cloudOffline':'cloudSaved'},
  get bridgeStatus(){return !this.selected?'bridgeInactive':this.connectionLost?'bridgeOffline':this.online?'bridgeOnline':'bridgeUnverified'},
  setAutoLogin(v){this.autoLogin=!!v;put(autoKey,this.autoLogin?'1':'0')},
  async resumeRemembered(){
   if(this.busy||!this.remembered)return;const gen=generation;
   this.open=false;this.deviceNotice='';
   if(this.selected&&this.online){activate(this.profile);return}
   const saved=this.remembered;
   if(global.navigator?.onLine===false&&cachedSessionMatches(saved.id)){this.profile=saved;this.online=false;this.connectionLost=true;put(selection,saved.id);activate(saved);return}
   this.nav('login');
   await run(async()=>{const session=requireOK(await sdk().auth.getSession()).session;
    if(gen!==generation)return;if(!session||session.user.id!==saved.id){clear();this.open=true;this.nav('login');this.error='expired';return}
    user=session.user;await enterWorkspace()
   });
   if(gen!==generation)return;
   if(this.error==='offline'&&cachedSessionMatches(saved.id)){this.profile=saved;this.connectionLost=true;put(selection,saved.id);activate(saved);this.open=false}
   else if(this.error&&!this.selected)this.open=true;
  },
  async removeFromDevice(){if(this.busy||!global.confirm(this.t('removeDeviceConfirm')))return;await this.logout()},
  get selected(){return !!this.profile&&personal.activeId==='cloud:'+this.profile.id},
  // Reuse the active authenticated client. The shared workspace still performs
  // its own server-side membership and active-session checks on every request.
  async obsadaConnection(){
   if(!this.selected||personal.gate||this.open)return null;
   const gen=generation,id=this.profile?.id,connection=sdk();
   const session=requireOK(await connection.auth.getSession()).session;
   if(gen!==generation||!this.selected||personal.gate||this.profile?.id!==id||session?.user?.id!==id)return null;
   return {client:connection,id};
  },
  get currentDevice(){return deviceId},
  get currentEmail(){return user?.email||this.email},
  get hasUser(){return !!user||!!this.profile},
  get isRecovery(){return this.screen==='recovery'},
  nav(screen){this.screen=screen;this.error='';this.notice='';this.password='';this.current='';this.repeat='';this.newEmail='';this.confirmed=false},
  beginSignup(email){this.signupEmail=email;signupWrite(email);this.email=email;this.signupToken='';this.nav('confirmSignup')},
  cancelSignup(){this.signupEmail='';this.signupToken='';signupWrite('');this.nav('login')},
  async verifySignup(){if(!this.signupEmail||!/^\d{6,10}$/.test(this.signupToken.trim())){this.error='badCode';return}const email=this.signupEmail,token=this.signupToken.trim();this.signupToken='';
   await run(async()=>{await prefQueue.catch(()=>{});const r=await sdk().auth.verifyOtp({email,token,type:'email'});if(r.error){this.error=r.error.status===429?'rate':'badCode';return}const session=r.data?.session;if(!session?.user||session.user.email?.toLowerCase()!==email.toLowerCase()){this.error='badCode';return}acceptIdentity(session.user);this.signupEmail='';signupWrite('');await enterWorkspace()})},
  async resendSignup(){if(!this.signupEmail)return;if(Date.now()<this.resendAt){this.error='rate';return}await run(async()=>{requireOK(await sdk().auth.resend({type:'signup',email:this.signupEmail,options:{emailRedirectTo:root()}}));this.resendAt=Date.now()+60000;this.notice='codeResent'})},
  openAdd(){if(this.busy)return;this.open=true;personal.menu=false;this.email='';this.nav('addProfile')},
  async show(screen=''){if(this.busy)return;this.open=true;personal.menu=false;this.error='';if(screen==='edit'&&this.selected){this.edit();return}if(screen==='login'||screen==='register'){this.email='';if(screen==='register'&&this.signupEmail){this.beginSignup(this.signupEmail);return}this.nav(screen);return}if(!this.selected&&this.signupEmail){this.beginSignup(this.signupEmail);return}if(this.selected){this.nav('account');if(global.navigator?.onLine===false){this.online=false;this.connectionLost=true;return}await run(async()=>{if(!user){const session=requireOK(await sdk().auth.getSession()).session;if(session)user=session.user}await load()});return}this.email='';this.nav('login')},
  close(){if(this.busy||this.screen==='recovery')return;this.open=false;this.password=this.current=this.repeat=this.signupToken=''},
  edit(){this.draft={...this.profile};this.nav('edit')},
  async credentials(){let password=this.password;this.password='';const signup=this.screen==='register',email=this.email.trim();await run(async()=>{await prefQueue.catch(()=>{});const r=signup?await sdk().auth.signUp({email,password,options:{data:{lang:language.value},emailRedirectTo:root()}}):await sdk().auth.signInWithPassword({email,password});const data=requireOK(r);if(signup){
    if(data.session){try{await sdk().auth.signOut({scope:'local'})}catch{}storage.removeItem(authKey);clear();this.nav('register');this.error='confirmationConfig';return}
    this.beginSignup(email);this.resendAt=Date.now()+60000;return
   }if(!data.session){this.error='failed';return}acceptIdentity(data.session.user);this.signupEmail='';signupWrite('');await enterWorkspace()});if(!signup&&this.error==='unconfirmed')this.beginSignup(email);password=''},
  async forgot(){await run(async()=>{requireOK(await sdk().auth.resetPasswordForEmail(this.email.trim(),{redirectTo:root()+'?flow=recovery'}));this.nav('sent')})},
  async save(){const onboarding=!this.selected;await run(async()=>{if(!await verify())return;const p=global.MRPersonal.normalize({...this.draft,id:user.id});if(!p)throw Error('profile');await prefQueue.catch(()=>{});requireOK(await sdk().from('mr_profiles').upsert(encode(p,user.id),{onConflict:'id'}));pending={};if(onboarding)await enterWorkspace();else await load();this.notice='synced'})},
  async sync(){await run(async()=>{await prefQueue.catch(()=>{});if(!await verify())return;if(Object.keys(pending).length){requireOK(await sdk().from('mr_profiles').update(pending).eq('id',user.id).select('id').single());pending={}}await load();this.notice='synced'})},
  async revoke(id){if(id===deviceId||!global.confirm(this.t('revoke')+'?'))return;await run(async()=>{if(!await verify())return;requireOK(await sdk().rpc('mr_revoke_device_session',{target_device:id}));await load()})},
  async revokeOthers(){if(!global.confirm(this.t('revokeOthers')+'?'))return;await run(async()=>{if(!await verify())return;requireOK(await sdk().auth.signOut({scope:'others'}));requireOK(await sdk().from('mr_devices').update({signed_in:false}).eq('user_id',user.id).neq('device_id',deviceId).eq('signed_in',true));await load()})},
  async changePassword(){if(this.password!==this.repeat){this.error='mismatch';return}const password=this.password,current=this.current,recovery=this.screen==='recovery';await run(async()=>{if(!await verify())return;requireOK(await sdk().auth.updateUser(recovery?{password}:{password,current_password:current}));remove(recoveryKey);this.password=this.current=this.repeat='';if(recovery){requireOK(await sdk().auth.signOut({scope:'global'}));clear();this.nav('login')}else this.nav('security');this.notice='changed'})},
  async securityAction(action){const password=this.current,email=this.newEmail;await run(async()=>{if(!await verify())return;if(action==='delete'&&!this.confirmed)return;const result=await sdk().functions.invoke('mr-account-security-main',{body:{action,password,email,confirmation:action==='delete'?'УДАЛИТЬ':undefined}});requireOK(result);if(!result.data?.ok)throw Error('operation');if(action==='delete'){await sdk().auth.signOut({scope:'local'});clear();this.nav('login')}else this.nav('sent')})},
  async logout(){await run(async()=>{await prefQueue.catch(()=>{});let confirmed=false;
    try{if(global.navigator?.onLine!==false){const api=sdk();if(user){try{await touch(false)}catch{}}const res=await api.auth.signOut({scope:'local'});confirmed=!res.error}}catch{}
    try{await client?.auth.stopAutoRefresh?.()}catch{}
    storage.removeItem(authKey);storage.removeItem(authKey+'-code-verifier');client=null;
    clear();this.open=false;this.deviceNotice=confirmed?'removedDevice':'removedOffline';
   })},
  preference(key,v){if(!this.selected)return;const column=key==='lang'?'language':'theme';if(this.profile[key]===v)return;this.profile[key]=v;this.remembered={...this.profile};put(cacheKey,JSON.stringify(this.profile));pending[column]=v;if(!user){this.online=false;this.connectionLost=global.navigator?.onLine===false;this.error='pending';return}const id=user.id,gen=generation;prefQueue=prefQueue.catch(()=>{}).then(async()=>{if(gen!==generation||user?.id!==id)return;const patch={...pending};if(!Object.keys(patch).length)return;const res=await sdk().from('mr_profiles').update(patch).eq('id',id).select('id').single();if(res.error)throw res.error;for(const k in patch)if(pending[k]===patch[k])delete pending[k];this.online=true;this.connectionLost=false;this.notice='synced'}).catch(()=>{if(gen===generation){this.online=false;this.error='pending'}})},
  // A chooser is not an authenticated workspace. Cancel pending activation and its timer.
  pauseForChooser(){generation++;stopPulse();this.open=false;this.password=this.current=this.repeat=''},
  // Selecting a local profile detaches cloud identity without changing local records.
  detach(){generation++;pending={};this.profile=null;this.devices=[];this.online=false;remove(selection);stopPulse()},
  async restore(){if(!callback.active&&(this.signupEmail||!read(selection)))return false;
   if(callback.active){this.open=true;this.nav(callback.recovery?'recovery':'login');history.replaceState(null,'',location.pathname);await run(async()=>{if(callback.error)throw Object.assign(Error('link'),{link:true});let result;
    if(callback.hash)result=await sdk().auth.verifyOtp({token_hash:callback.hash,type:callback.recovery?'recovery':(callback.type||'email')});else if(callback.token&&callback.refresh)result=await sdk().auth.setSession({access_token:callback.token,refresh_token:callback.refresh});else if(callback.code)result=await sdk().auth.exchangeCodeForSession(callback.code);else throw Object.assign(Error('link'),{link:true});
    const s=requireOK(result).session;if(!s)throw Object.assign(Error('link'),{link:true});user=s.user;if(!callback.recovery){this.signupEmail='';signupWrite('')}if(callback.recovery){put(recoveryKey,sessionId(s));this.nav('recovery')}else await enterWorkspace()});if(this.error&&callback.recovery){this.screen='forgot';this.error='badLink';remove(recoveryKey)}return this.selected}
   if(!this.autoLogin)return false;
   const selected=read(selection);
   const cached=!!(this.remembered?.id===selected&&cachedSessionMatches(selected));
   if(cached){this.profile=this.remembered;activate(this.profile)}
   if(global.navigator?.onLine===false){this.connectionLost=true;return this.selected}
   // Never hold the local application waiting for a network request.
   const gen=generation;const resume=run(async()=>{const s=requireOK(await sdk().auth.getSession()).session;if(gen!==generation)return;if(!s||s.user.id!==selected){clear();return}user=s.user;if(read(recoveryKey)&&read(recoveryKey)===sessionId(s)){deactivate();this.open=true;this.nav('recovery');return}await load(false,!cached)},!cached);
   if(!this.selected)await resume;
   return this.selected
  }
 });
 function sessionId(s){try{return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).session_id||''}catch{return ''}}
 function stopPulse(){if(pulseTimer)clearInterval(pulseTimer);pulseTimer=null}
 function startPulse(){if(pulseTimer||personal.gate||!c.selected)return;pulseTimer=setInterval(()=>{if(c.selected&&!c.busy&&!document.hidden&&!personal.gate){const gen=generation;void run(async()=>{await prefQueue.catch(()=>{});if(gen!==generation||personal.gate)return;if(!Object.keys(pending).length)await load(false,false);else await verify(false)},false)}},30000)}
 function acceptIdentity(next){const previous=user?.id||c.remembered?.id||c.profile?.id;if(previous&&previous!==next.id){pending={};stopPulse();c.profile=null;c.remembered=null;c.devices=[];c.online=false;remove(selection);remove(cacheKey);remove(recoveryKey);c.setAutoLogin(false);deactivate()}user=next}
 function clear(){generation++;pending={};user=null;c.profile=null;c.remembered=null;c.devices=[];c.online=false;remove(selection);remove(cacheKey);remove(recoveryKey);stopPulse();deactivate()}
 function errorKey(e){const msg=e?.message||'';if(e?.link||/otp_expired|expired.*link/i.test(msg))return 'badLink';if(e?.status===429||/rate limit/i.test(msg))return 'rate';if(/invalid login|incorrect password|current.password|invalid password/i.test(msg))return 'invalid';if(/email not confirmed/i.test(msg))return 'unconfirmed';if(e?.status===401||/permission denied|JWT expired/i.test(msg))return 'expired';if(!global.navigator.onLine||/fetch|network|timeout/i.test(msg))return 'offline';return 'failed'}
 async function run(fn,interactive=true){if(c.busy)return;const gen=generation;c.busy=true;c.error='';try{await fn()}catch(e){if(gen!==generation)return;c.error=errorKey(e);c.online=false;c.connectionLost=c.error==='offline';if(c.error==='expired'){try{await sdk().auth.signOut({scope:'local'})}catch{}if(gen!==generation)return;clear();if(interactive){c.open=true;c.nav('login')}c.error='expired'}}finally{c.busy=false}}
 async function verify(interactive=true){const gen=generation;const s=requireOK(await sdk().auth.getSession()).session;if(gen!==generation)return false;if(!s||!user||s.user.id!==user.id){clear();if(interactive){c.open=true;c.nav('login')}c.error='expired';return false}const r=await sdk().rpc('mr_session_active');if(gen!==generation)return false;if(r.error)throw r.error;if(r.data!==true){try{await sdk().auth.signOut({scope:'local'})}catch{}if(gen!==generation)return false;clear();if(interactive){c.open=true;c.nav('login')}c.error='expired';return false}return true}
 async function touch(signed=true){if(!user)return;requireOK(await sdk().from('mr_devices').upsert({user_id:user.id,device_id:deviceId,device_name:device.name,os_name:device.os,browser_name:device.browser,device_kind:device.kind,signed_in:signed},{onConflict:'user_id,device_id'}))}
 // Authentication opens the workspace, never the management dialog.
 // Missing profile details and recovery must stay visible until completed.
 async function enterWorkspace(){const gen=generation;await load(false);if(gen===generation&&c.selected&&c.screen!=='recovery'){c.open=false;c.nav('account')}}
 async function load(showAccount=true,enter=true){const gen=generation;if(!await verify(enter)||gen!==generation)return;const id=user.id;const row=requireOK(await sdk().from('mr_profiles').select('id,first_name,last_name,job_role,avatar,theme,language').eq('id',id).maybeSingle());
 if(gen!==generation)return;if(read(recoveryKey)){const s=requireOK(await sdk().auth.getSession()).session;if(gen!==generation)return;if(s&&sessionId(s)===read(recoveryKey)){if(enter){c.open=true;c.nav('recovery')}return}remove(recoveryKey)}
 if(!row){if(!enter){c.online=false;return}c.draft={id,name:'',surname:'',role:'',preset:'character-1',theme:document.documentElement.dataset.theme||'light',lang:language.value};c.nav('edit');c.open=true;return}
 if(Object.keys(pending).length){row.theme=pending.theme??row.theme;row.language=pending.language??row.language}const p=decode(row);if(!p)throw Error('profile');c.profile=p;c.remembered={...p};c.email=user.email||'';if(enter||c.selected)put(selection,id);put(cacheKey,JSON.stringify(p));activate(p,enter);c.online=true;c.connectionLost=false;startPulse();
 await touch();if(gen!==generation)return;if(enter||c.open){const devices=requireOK(await sdk().from('mr_devices').select('device_id,device_name,os_name,browser_name,device_kind,last_seen').eq('user_id',id).eq('signed_in',true).not('auth_session_id','is',null).order('last_seen',{ascending:false}));if(gen!==generation)return;c.devices=devices;}
 if(enter&&showAccount&&gen===generation)c.nav('account')
 }
 global.addEventListener('storage',e=>{if(e.key===authKey&&e.newValue===null){memory.delete(authKey);try{global.sessionStorage.removeItem(authKey)}catch{}if(c.remembered||c.selected){clear();c.error='expired'}}});
 global.addEventListener('offline',()=>{c.online=false;c.connectionLost=true});
 global.addEventListener('online',()=>{c.connectionLost=false;if(c.selected&&!c.busy&&!personal.gate){const gen=generation;void run(async()=>{if(!user){const session=requireOK(await sdk().auth.getSession()).session;if(gen!==generation)return;if(session)user=session.user}if(gen!==generation||personal.gate)return;await load(false,false)},false)}});
 return c;
}
global.MRCloudAccount={create,detectDevice,encode};
})(window);
