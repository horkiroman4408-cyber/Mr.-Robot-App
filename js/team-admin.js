/* Private team directory, opt-in presence and server-authorized owner tools. */
(function(root){
'use strict';
const labels={
 team:['Koledzy','Коллеги','Colleagues','Колеги'],admin:['Mr. Robot Admin','Mr. Robot Admin','Mr. Robot Admin','Mr. Robot Admin'],
 online:['Online','В сети','Online','У мережі'],offline:['Offline','Не в сети','Offline','Не в мережі'],hidden:['Aktywność ukryta','Активность скрыта','Activity hidden','Активність приховано'],
 share:['Udostępniaj moją aktywność','Показывать мою активность','Share my activity','Показувати мою активність'],
 privacy:['Koledzy zobaczą imię, awatar, aktualny moduł i ostatnią aktywność. Możesz to wyłączyć w każdej chwili.','Коллеги увидят имя, аватар, открытый модуль и последнее присутствие. Это можно выключить в любой момент.','Colleagues can see your name, avatar, current module and recent presence. Turn this off at any time.','Колеги побачать ім’я, аватар, відкритий модуль і останню присутність. Це можна вимкнути будь-коли.'],
 noAccess:['Poproś właściciela o dostęp do wspólnej Obsady.','Попроси владельца дать доступ к общей Obsada.','Ask the owner for access to shared Obsada.','Попроси власника надати доступ до спільної Obsada.'],
 empty:['Nikt jeszcze nie udostępnia aktywności.','Пока никто не делится активностью.','Nobody is sharing activity yet.','Поки ніхто не ділиться активністю.'],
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
 pending:['Bez dostępu','Без доступа','Without access','Без доступу'],onlineNote:['Status dotyczy osób udostępniających aktywność i wygasa po ok. 90 sekundach.','Статусы только у тех, кто делится активностью; исчезают через 90 секунд без сигнала.','Only shared presence is shown; it expires after about 90 seconds without a signal.','Показано лише спільну присутність; статус зникає через 90 секунд без сигналу.'],
 selfProtected:['Konto właściciela jest chronione.','Аккаунт владельца защищён.','The owner account is protected.','Акаунт власника захищено.'],
 hub:['Strona główna','Главная','Home','Головна'],settings:['Ustawienia','Настройки','Settings','Налаштування'],changelog:['Co nowego','Что нового','What’s new','Що нового'],
 inne:['Inne','Другое','Other','Інше'],kreseczki:['Kreseczki','Kreseczki','Kreseczki','Kreseczki'],przestoje:['Przestoje','Простои','Downtime','Простої'],artltt:['ARTLTT','ARTLTT','ARTLTT','ARTLTT']
};
const moduleNames=['hub','kpi','rs','mp','obsada','inne','kreseczki','przestoje','artltt','settings','changelog'];
const ok=r=>{if(r?.error)throw r.error;return r?.data;};
function create({reactive=x=>x,connect,identity,language=()=> 'en',module=()=> 'hub',visible=()=>true,adminOpen=()=>false,confirm=()=>false}){
 const s=reactive({id:'',ready:false,owner:false,member:false,sharing:false,people:[],adminPeople:[],audit:[],lastUpdate:null,adminReady:false,busy:false,loading:false,error:false,tab:'users'});
 let epoch=0,op=null;
 const valid=(id,t)=>id&&id===identity()&&id===s.id&&t===epoch;
 const reset=(id='')=>{epoch++;op=null;Object.assign(s,{id,ready:false,owner:false,member:false,sharing:false,people:[],adminPeople:[],audit:[],lastUpdate:null,adminReady:false,busy:false,loading:false,error:false,tab:'users'});};
 function clearAdmin(){s.adminPeople=[];s.audit=[];s.lastUpdate=null;s.adminReady=false;}
 const t=k=>labels[k]?.[({pl:0,ru:1,en:2,uk:3})[language()]??2]||k;
 const labelModule=k=>({kpi:'KPI',rs:'RS',mp:'MP',obsada:'Obsada'}[k]||t(k));
 const avatar=p=>Number.isInteger(p?.avatar)&&p.avatar>=0&&p.avatar<=10?'character-'+(p.avatar+1):'';
 const name=p=>[p?.name,p?.surname].filter(Boolean).join(' ')||p?.email||'—';
 const date=d=>{if(!d)return '—';try{return new Date(d).toLocaleString(language(),{dateStyle:'short',timeStyle:'short'});}catch{return '—';}};
 function syncIdentity(){const id=identity()||'';if(s.id!==id)reset(id);if(!adminOpen())clearAdmin();return id;}
 async function connection(id,e){const c=await connect();return valid(id,e)&&c?.id===id?c.client:null;}
 async function read(c,id,e){
  const mod=module();const data=ok(await c.rpc('mr_team_state',{p_module:s.sharing&&visible()&&moduleNames.includes(mod)?mod:null}));
  if(!valid(id,e))return false;
  Object.assign(s,{ready:true,owner:data?.owner===true,member:data?.member===true,sharing:data?.sharing===true,people:Array.isArray(data?.people)?data.people:[],error:false});
  if(s.owner&&adminOpen()){
   const a=ok(await c.rpc('mr_team_admin_state'));
   if(!valid(id,e)||!adminOpen())return false;
   Object.assign(s,{adminPeople:Array.isArray(a?.people)?a.people:[],audit:Array.isArray(a?.audit)?a.audit:[],lastUpdate:a?.last_update||null,adminReady:true});
  }else clearAdmin();
  return true;
 }
 function run(action=null){
  const id=syncIdentity();if(!id||!visible())return Promise.resolve(false);if(op)return action?Promise.resolve(false):op.then(()=>id===identity()?run():false);
  const e=epoch;s.loading=!action;s.busy=!!action;
  const task=(async()=>{try{const c=await connection(id,e);if(!c)return false;
   const result=action?await action(c):null;
   if(!valid(id,e))return false;
   if(typeof result?.sharing==='boolean')s.sharing=result.sharing;
   return await read(c,id,e);
  }catch(_){if(valid(id,e)){s.error=true;s.ready=false;s.owner=false;s.member=false;s.sharing=false;s.people=[];clearAdmin();}return false;}
  finally{if(valid(id,e)){s.busy=false;s.loading=false;}}})();
  op=task;return task.finally(()=>{if(op===task)op=null;});
 }
 return {s,t,labelModule,avatar,name,date,reset,syncIdentity,clearAdmin,refresh:()=>run(),
  visibility:value=>{if(!s.ready||!s.member||s.busy)return false;return run(async c=>{ok(await c.rpc('mr_team_visibility',{p_enabled:!!value}));return {sharing:!!value};});},
  changeAccess:(person,grant)=>{if(!s.ready||!s.owner||!s.adminReady||s.busy||person?.owner||person?.id===s.id||!person?.id||(grant&&!person.confirmed))return false;
   if(!confirm(t(grant?'grantConfirm':'revokeConfirm')+' '+name(person)))return false;
   return run(async c=>{ok(await c.rpc('mr_team_set_access',{p_target:person.id,p_grant:!!grant}));});}
 };
}
root.MRTeamAdmin={create};if(typeof module==='object'&&module.exports)module.exports=root.MRTeamAdmin;
})(typeof window!=='undefined'?window:globalThis);
