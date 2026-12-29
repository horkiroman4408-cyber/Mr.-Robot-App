/* Private team directory, team presence and server-authorized owner tools. */
(function(root){
'use strict';
const labels={
 allColleagues:['Wszyscy koledzy','Все коллеги','All colleagues','Усі колеги'],
 team:['Koledzy','Коллеги','Colleagues','Колеги'],admin:['Mr. Robot Admin','Mr. Robot Admin','Mr. Robot Admin','Mr. Robot Admin'],
 online:['Online','В сети','Online','У мережі'],offline:['Offline','Не в сети','Offline','Не в мережі'],
 
 privacy:["Wspólna Obsada pokazuje członkom zespołu Twoje imię, awatar, aktualny moduł i ostatnią aktywność. Nie udostępnia zawartości plików ani historii ruchów.", "Участники общей Obsada видят твоё имя, аватар, текущий модуль и последнюю активность. Содержимое файлов и история переходов не передаются.", "Shared Obsada members see your name, avatar, current module and last seen. File contents and navigation history are not shared.", "Учасники спільної Obsada бачать твоє ім’я, аватар, поточний модуль і останню активність. Вміст файлів та історія переходів не передаються."],
 noAccess:['Poproś właściciela o dostęp do wspólnej Obsady.','Попроси владельца дать доступ к общей Obsada.','Ask the owner for access to shared Obsada.','Попроси власника надати доступ до спільної Obsada.'],
 empty:["Nie ma innych członków zespołu.", "Других участников пока нет.", "No other team members yet.", "Інших учасників поки немає."],
 error:['Nie udało się odświeżyć danych. Spróbuj ponownie.','Не удалось обновить данные. Попробуй ещё раз.','Could not update data. Try again.','Не вдалося оновити дані. Спробуй ще раз.'],
 load:['Ładowanie…','Загрузка…','Loading…','Завантаження…'],refresh:['Odśwież','Обновить','Refresh','Оновити'],
 users:['Użytkownicy','Пользователи','Users','Користувачі'],access:['Dostęp','Права доступа','Access','Права доступу'],activity:['Aktywność','Активность','Activity','Активність'],
 owner:['Właściciel','Владелец','Owner','Власник'],member:['Dostęp do Obsady','Доступ к Obsada','Obsada access','Доступ до Obsada'],
 noMember:['Brak dostępu','Нет доступа','No access','Немає доступу'],unconfirmed:['E-mail niepotwierdzony','Почта не подтверждена','Email not verified','Пошта не підтверджена'],
 grant:['Przyznaj dostęp','Дать доступ','Grant access','Надати доступ'],revoke:['Odbierz dostęp','Отозвать доступ','Revoke access','Відкликати доступ'],
 grantConfirm:['Przyznać dostęp do edycji wspólnej Obsady?','Дать право редактировать общую Obsada?','Grant editing access to shared Obsada?','Надати право редагувати спільну Obsada?'],
 revokeConfirm:['Odebrać dostęp do wspólnej Obsady?','Отозвать доступ к общей Obsada?','Revoke shared Obsada access?','Відкликати доступ до спільної Obsada?'],
 registrations:['Zarejestrowano','Дата регистрации','Registered','Дата реєстрації'],sessions:['Sesje logowania','Сеансы входа','Sign-in sessions','Сеанси входу'],
 lastSeen:['Ostatnia aktywność','Последняя активность','Last seen','Остання активність'],you:['Ty','Ты','You','Ти'],
 lastUpdate:['Ostatnia aktualizacja Obsady','Последнее обновление Obsada','Last Obsada update','Останнє оновлення Obsada'],
 audit:['Historia dostępu','Журнал доступа','Access log','Журнал доступу'],auditEmpty:['Brak nowych zmian dostępu.','Пока нет новых изменений доступа.','No new access changes yet.','Поки немає нових змін доступу.'],
 granted:['Przyznano','Доступ выдан','Granted','Доступ надано'],revoked:['Odebrano','Доступ отозван','Revoked','Доступ відкликано'],
 pending:['Bez dostępu','Без доступа','Without access','Без доступу'],onlineNote:["Status aktualizuje się co ok. 30 sekund; offline po ok. 90 sekundach bez sygnału.", "Статус обновляется примерно каждые 30 секунд; офлайн — примерно через 90 секунд без сигнала.", "Status refreshes about every 30 seconds; offline after about 90 seconds without a signal.", "Статус оновлюється приблизно кожні 30 секунд; офлайн — приблизно через 90 секунд без сигналу."],
 selfProtected:['Konto właściciela jest chronione.','Аккаунт владельца защищён.','The owner account is protected.','Акаунт власника захищено.'],
 hub:['Strona główna','Главная','Home','Головна'],settings:['Ustawienia','Настройки','Settings','Налаштування'],changelog:['Co nowego','Что нового','What’s new','Що нового'],
 inne:['Inne','Другое','Other','Інше'],kreseczki:['Kreseczki','Kreseczki','Kreseczki','Kreseczki'],przestoje:['Przestoje','Простои','Downtime','Простої'],artltt:['ARTLTT','ARTLTT','ARTLTT','ARTLTT']
};
const moduleNames=['hub','kpi','rs','mp','obsada','inne','kreseczki','przestoje','artltt','settings','changelog'];
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
function create({reactive=x=>x,connect,identity,language=()=> 'en',module=()=> 'hub',visible=()=>true,adminOpen=()=>false,confirm=()=>false,notice=()=>{},now=()=>Date.now()}){
 const s=reactive({id:'',ready:false,owner:false,member:false,sharing:false,people:[],adminPeople:[],audit:[],lastUpdate:null,adminReady:false,busy:false,loading:false,error:false,tab:'users'});
 let epoch=0,op=null,opContext='',queued=null,lastReadAt=-Infinity,lastContext='';
 const context=()=>module()+'|'+(adminOpen()?'admin':'team');
 const informed=new Set();
 const valid=(id,t)=>id&&id===identity()&&id===s.id&&t===epoch;
 const reset=(id='')=>{epoch++;op=null;opContext='';queued=null;lastReadAt=-Infinity;lastContext='';Object.assign(s,{id,ready:false,owner:false,member:false,sharing:false,people:[],adminPeople:[],audit:[],lastUpdate:null,adminReady:false,busy:false,loading:false,error:false,tab:'users'});};
 function clearAdmin(){s.adminPeople=[];s.audit=[];s.lastUpdate=null;s.adminReady=false;}
 const t=k=>labels[k]?.[({pl:0,ru:1,en:2,uk:3})[language()]??2]||k;
 const labelModule=k=>({kpi:'KPI',rs:'RS',mp:'MP',obsada:'Obsada'}[k]||t(k));
 const avatar=p=>Number.isInteger(p?.avatar)&&p.avatar>=0&&p.avatar<=10?'character-'+(p.avatar+1):'';
 const name=p=>[p?.name,p?.surname].filter(Boolean).join(' ')||p?.email||'—';
 const date=d=>{if(!d)return '—';try{return new Date(d).toLocaleString(language(),{dateStyle:'short',timeStyle:'short'});}catch{return '—';}};
 function syncIdentity(){const id=identity()||'';if(s.id!==id)reset(id);if(!adminOpen())clearAdmin();return id;}
 async function connection(id,e){const c=await connect();return valid(id,e)&&c?.id===id?c.client:null;}
 async function read(c,id,e){
  const mod=module();const args={p_module:informed.has(id)&&visible()&&moduleNames.includes(mod)?mod:null};
  let data=ok(await c.rpc('mr_team_state_v2',args));
  if(!valid(id,e))return false;
  if(data?.member===true&&!informed.has(id)){notice(id,t('privacy'));informed.add(id);if(!valid(id,e)||!visible())return false;data=ok(await c.rpc('mr_team_state_v2',{p_module:moduleNames.includes(mod)?mod:null}));}
  if(!valid(id,e))return false;
  Object.assign(s,{ready:true,owner:data?.owner===true,member:data?.member===true,sharing:data?.sharing===true,people:Array.isArray(data?.people)?data.people:[],error:false});
  if(s.owner&&adminOpen()){
   const a=ok(await c.rpc('mr_team_admin_state_v2'));
   if(!valid(id,e)||!adminOpen())return false;
   Object.assign(s,{adminPeople:Array.isArray(a?.people)?a.people:[],audit:Array.isArray(a?.audit)?a.audit:[],lastUpdate:a?.last_update||null,adminReady:true});
  }else clearAdmin();
  return true;
 }
 function run(action=null){
  const id=syncIdentity();if(!id||!visible())return Promise.resolve(false);
  const scope=context();
  if(op){
   if(action)return Promise.resolve(false);
   if(scope===opContext&&!queued)return op;
   if(queued)return queued;
   const pendingOp=op,gen=epoch;
   const follow=pendingOp.then(()=>{if(queued===follow)queued=null;if(gen!==epoch||id!==identity()||!visible())return false;return run();});
   queued=follow;return follow;
  }
  const e=epoch;opContext=scope;s.loading=!action;s.busy=!!action;
  const task=(async()=>{try{const c=await connection(id,e);if(!c)return false;
   const result=action?await action(c):null;
   if(!valid(id,e))return false;
 
   const success=await read(c,id,e);if(success&&valid(id,e)){lastReadAt=now();lastContext=scope;}return success;
  }catch(_){if(valid(id,e)){s.error=true;s.ready=false;s.owner=false;s.member=false;s.sharing=false;s.people=[];clearAdmin();}return false;}
  finally{if(valid(id,e)){s.busy=false;s.loading=false;}}})();
  const wrapped=task.finally(()=>{if(op===wrapped){op=null;opContext='';}});op=wrapped;return wrapped;
 }
 return {s,t,labelModule,avatar,name,date,reset,syncIdentity,clearAdmin,refresh:()=>run(),refreshIfStale:()=>{const id=syncIdentity();return id&&s.ready&&!s.error&&context()===lastContext&&now()-lastReadAt<10000?Promise.resolve(true):run();},
  changeAccess:(person,grant)=>{if(!s.ready||!s.owner||!s.adminReady||s.busy||person?.owner||person?.id===s.id||!person?.id||(grant&&!person.confirmed))return false;
   if(!confirm(t(grant?'grantConfirm':'revokeConfirm')+' '+name(person)))return false;
   return run(async c=>{ok(await c.rpc('mr_team_set_access',{p_target:person.id,p_grant:!!grant}));});}
 };
}
root.MRTeamAdmin={create};if(typeof module==='object'&&module.exports)module.exports=root.MRTeamAdmin;
})(typeof window!=='undefined'?window:globalThis);
