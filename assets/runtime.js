'use strict';

const $ = id => document.getElementById(id);
const STORAGE = 'grinch.g07.config';
const SESSION = 'grinch.g07.session';
const LOGS = 'grinch.g07.audit';
const defaults = {
  armed: true,
  mode: 'erase',
  december: 'excluded',
  january: 'excluded',
  nodes: 'armed',
  theme: 'grinch',
  title: 'НОВЫЙ ГОД\nОТМЕНЯЕТСЯ.',
  manifesto: 'Праздники, подарки, снежные огни — всё это закончится. В полночь календарный протокол запустит исключение двух дат. Новый год исчезнет.',
  quote: '«Никаких чудес. Никаких исключений.» — Гринч'
};
const operations = [
  ['01','Перехват календарных записей','Регистрация 31 декабря и 1 января в списке исключений.','ГОТОВО'],
  ['02','Синхронизация узлов','Передача конфигурации в шесть региональных узлов.','ГОТОВО'],
  ['03','Блокировка праздника','Запрет праздничных сценариев и отмена уведомлений.','ГОТОВО'],
  ['04','Запуск протокола 00:00','Автоматическое исключение двух календарных дат.','ОЖИДАНИЕ']
];
const regions = [
  ['G-01','Северный сектор'],['G-02','Западный сектор'],['G-03','Восточный сектор'],
  ['G-04','Южный сектор'],['G-05','Тихоокеанский сектор'],['G-06','Арктический сектор']
];
const initialLogs = [
  ['14:32:22','WARN','Запуск протокола GR-00 запланирован.'],
  ['14:32:18','OK','Синхронизация реестра CAL-02 завершена.'],
  ['14:31:06','OK','Все региональные узлы в сети.'],
  ['14:30:41','INFO','Загружена конфигурация операции.'],
  ['14:29:55','WARN','Исключения календаря активированы.'],
  ['14:27:14','INFO','Служба планировщика запущена.'],
  ['14:24:09','INFO','Контрольный узел G-07: соединение установлено.'],
  ['14:23:02','OK','Ревизия r117 принята.']
];
let boot = {control:{requiredRole:'operator'}};
let config = readConfig();
let currentView = 'overview';
function parseStore(storage,key){try{return JSON.parse(storage.getItem(key));}catch{return null}}
function readConfig(){
  const raw=parseStore(localStorage,STORAGE);
  return {...defaults,...(raw && typeof raw==='object' ? raw : {})};
}
function readSession(){return parseStore(sessionStorage,SESSION) || {role:'observer',id:'guest'};}
function hasAccess(){return readSession().role === (boot.control?.requiredRole || 'operator');}
function writeConfig(next){
  config={...defaults,...next};
  localStorage.setItem(STORAGE, JSON.stringify(config));
  render();
  return {...config};
}
function getAudit(){const raw=parseStore(localStorage,LOGS);return Array.isArray(raw)?raw:[];}
function audit(level,msg){
  const time=new Date().toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour12:false});
  localStorage.setItem(LOGS,JSON.stringify([[time,level,msg],...getAudit()].slice(0,40)));
  renderLogs();
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function setText(id,val){$(id).textContent=String(val)}
function setState(parent,label,warning){let s=el('span','state'+(warning?' warning':''));s.append(el('span'),document.createTextNode(label));parent.append(s);}
function dateRows(){return [
  {day:'31',month:'ДЕК',date:'31 декабря 2026',id:'CAL-2026-365',value:config.december},
  {day:'01',month:'ЯНВ',date:'1 января 2027',id:'CAL-2027-001',value:config.january}
]}
function renderHero(){
  const lines=String(config.title ?? defaults.title).split('\n');
  const h=$('heroTitle'); h.replaceChildren(document.createTextNode(lines.shift() || ''));
  if(lines.length)h.append(el('br'),el('em','',lines.join(' ')));
  setText('manifesto',config.manifesto);
  setText('villainQuote',config.quote);
  setText('heroCode',config.armed?'ОПЕРАЦИЯ 00:00 / АКТИВНА':'ОПЕРАЦИЯ 00:00 / ОСТАНОВЛЕНА');
  setText('protocolValue',config.armed?'ARMED':'HALTED');
  setText('protocolText',config.armed?'ВЗВЕДЁН':'ОСТАНОВЛЕН');
  $('protocolLed').classList.toggle('warn',!!config.armed);
  setText('dateCount',String(dateRows().filter(d=>d.value==='excluded').length).padStart(2,'0'));
  setText('dateStat',config.mode==='preserve'?'К СОХРАНЕНИЮ':'К ИСКЛЮЧЕНИЮ');
  setText('nodeCount',config.nodes==='armed'?'06':'00');
  setText('nodeStat',config.nodes==='armed'?'СИНХРОНИЗИРОВАНО':'ИСКЛЮЧЕНИЕ ОТМЕНЕНО');
  setText('timerFlag',config.armed?'ОЖИДАНИЕ':'ПРИОСТАНОВЛЕНО');
  $('timerFlag').classList.toggle('danger',!!config.armed);
  document.body.classList.toggle('winter',config.theme==='winter');
  document.title=String(config.title).replace(/\n/g,' ')+' // GRINCH PROTOCOL';
}
function renderPlan(){
  for(const id of ['planList','fullPlan']){
    const node=$(id);node.replaceChildren();
    for(const [number,title,detail,status] of operations){
      const row=el('div','plan-row');
      const body=el('div','row-text');
      const preserved=config.mode==='preserve';
      let label=title, description=detail;
      if(preserved){
        const copy=[['Защита календарных записей','31 декабря и 1 января сохранены в реестре.'],['Синхронизация узлов','Передача доброжелательной конфигурации во все узлы.'],['Восстановление праздника','Праздничные сценарии и уведомления разрешены.'],['Новогодний запуск','Праздничное сообщение по расписанию.']];
        [label,description]=copy[Number(number)-1];
      }
      body.append(el('h3','',label),el('p','',description));
      row.append(el('div','step-icon',number==='04'?'⌚':'✓'),body);
      setState(row,config.armed?status:'ОТМЕНЕНО',config.armed&&number==='04');
      node.append(row);
    }
  }
}
function makeTable(headers,rows){
 const table=el('table');const thead=el('thead');const tr=el('tr');
 headers.forEach(v=>tr.append(el('th','',v)));thead.append(tr);table.append(thead);
 const body=el('tbody');rows.forEach(row=>{let tr=el('tr');row.forEach(item=>{let td=el('td');if(item instanceof Node)td.append(item);else td.textContent=item;tr.append(td)});body.append(tr)});table.append(body);return table;
}
function stateNode(label,warning){let s=el('div');setState(s,label,warning);return s}
function renderDates(){
 const list=$('dateList');list.replaceChildren();
 for(const d of dateRows()){
   const bad=d.value==='excluded';
   const row=el('div','date-card'+(bad?'':' ok'));
   const day=el('div','date-box');day.append(el('b','',d.day),el('small','',d.month));
   const info=el('div','date-info');info.append(el('h3','',d.date),el('p','',d.id));
   row.append(day,info);setState(row,bad?'К УДАЛЕНИЮ':'СОХРАНЕНА',bad);list.append(row);
 }
 $('dateTable').replaceChildren(makeTable(['Запись','Дата','Статус'],dateRows().map(d=>[d.id,d.date,stateNode(d.value==='excluded'?'К УДАЛЕНИЮ':'СОХРАНЕНА',d.value==='excluded')])));
 const grid=$('calendarGrid');grid.replaceChildren();
 for(const [year,month,name,target,value] of [[2026,11,'Декабрь 2026',31,config.december],[2027,0,'Январь 2027',1,config.january]]){
  const panel=el('article','panel content-panel');panel.append(el('h2','month-name',name));
  const cal=el('div','cal-grid');
  ['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'].forEach(w=>cal.append(el('div','weekday',w)));
  const start=(new Date(year,month,1).getDay()+6)%7;
  for(let i=0;i<start;i++)cal.append(el('div','cal-day cal-empty'));
  const last=new Date(year,month+1,0).getDate();
  for(let i=1;i<=last;i++)cal.append(el('div','cal-day'+(i===target?(value==='excluded'?' target':' restored'):''),i));
  panel.append(cal);grid.append(panel);
 }
 $('nodeTable').replaceChildren(makeTable(['Идентификатор','Регион','Календарь','Статус'],regions.map(([id,n])=>[id,n,config.nodes==='armed'?'Исключение':'Сохранение',stateNode(config.nodes==='armed'?'СИНХРОНИЗИРОВАН':'СОХРАНЕНО',false)])));
}
function renderLogs(){
 const logs=[...getAudit(),...initialLogs];
 for(const [id,count] of [['shortLog',4],['fullLog',50]]){
   const container=$(id);container.replaceChildren();
   logs.slice(0,count).forEach(entry=>{
     if(!Array.isArray(entry)||entry.length<3)return;
     const [t,l,m]=entry;const line=el('div','log-line');
     line.append(el('span','log-time',t),el('span','log-level'+(l==='WARN'?' alert':''),l),el('span','',m));container.append(line);
   });
 }
}
function tick(){
 const now=new Date();
 setText('clock',now.toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour12:false}));
 const end=new Date('2026-12-31T23:59:59+03:00');
 const total=config.armed?Math.max(0,Math.floor((end-now)/1000)):0;
 const parts = [Math.floor(total/86400),Math.floor(total%86400/3600),Math.floor(total%3600/60),total%60];
 ['tt-days','tt-hours','tt-minutes','tt-seconds'].forEach((id,i)=>setText(id,String(parts[i]).padStart(2,'0')));
}
function renderSession(){
 const session=readSession(),access=hasAccess();
 $('loginForm').hidden=access;$('loggedIn').hidden=!access;
 setText('sessionLabel',access?'ОПЕРАТОР':'ДОСТУП');
 setText('controlLock',access?'':'⌧');
 setText('sessionInfo','Сеанс: '+(session.id||'G-07')+' / '+String(session.role||'observer').toUpperCase());
 $('denied').hidden=access;$('controlPanel').hidden=!access;
}
function renderControl(){
 const inputs={cfgArmed:String(!!config.armed),cfgMode:config.mode,cfgDec:config.december,cfgJan:config.january,cfgNodes:config.nodes,cfgTheme:config.theme,cfgTitle:String(config.title).replace(/\n/g,' | '),cfgManifesto:config.manifesto,cfgQuote:config.quote};
 Object.entries(inputs).forEach(([id,value])=>$(id).value=value);
}
function render(){
 renderHero();renderPlan();renderDates();renderLogs();renderSession();tick();
 if(currentView==='control')renderControl();
}
const views={overview:'ОБЗОР',calendar:'КАЛЕНДАРЬ',operations:'ОПЕРАЦИИ',logs:'ЖУРНАЛ',access:'АВТОРИЗАЦИЯ',control:'УПРАВЛЕНИЕ'};
function navigate(){
 const requested=location.hash.slice(1).split('?')[0];currentView=Object.hasOwn(views,requested)?requested:'overview';
 Object.keys(views).forEach(v=>{$('view-'+v).hidden=v!==currentView});
 document.querySelectorAll('.nav-link').forEach(l=>{l.classList.toggle('active',l.dataset.nav===currentView)});
 setText('crumbLabel',views[currentView]);renderSession();if(currentView==='control')renderControl();window.scrollTo(0,0);
}
$('loginButton').addEventListener('click',()=>{location.hash='access'});
$('loginForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const id=$('username').value.trim(),code=$('password').value;
 const msg=$('authMessage');msg.classList.remove('error');
 let valid=false;
 try{
   const response=await fetch('archive/ops-2026/operator.bak',{cache:'no-store'});
   if(response.ok){const record=Object.fromEntries((await response.text()).split(/\r?\n/).filter(s=>s.includes('=')).map(s=>[s.slice(0,s.indexOf('=')),s.slice(s.indexOf('=')+1)]));valid=id===record.id&&btoa(code)===record.encoded}
 }catch{}
 if(valid){sessionStorage.setItem(SESSION,JSON.stringify({id,role:'operator',issued:Date.now()}));msg.textContent='';$('password').value='';audit('OK','Сеанс оператора установлен.');renderSession();location.hash='control';}
 else{msg.classList.add('error');msg.textContent='Неверный идентификатор или код доступа.';audit('WARN','Вход отклонён.');}
});
$('goControl').addEventListener('click',()=>{location.hash='control'});
$('logout').addEventListener('click',()=>{sessionStorage.removeItem(SESSION);renderSession();audit('INFO','Сеанс завершён.');location.hash='access'});
$('controlForm').addEventListener('submit',e=>{
 e.preventDefault();if(!hasAccess())return navigate();
 writeConfig({armed:$('cfgArmed').value==='true',mode:$('cfgMode').value,december:$('cfgDec').value,january:$('cfgJan').value,nodes:$('cfgNodes').value,theme:$('cfgTheme').value,title:$('cfgTitle').value.split('|').map(s=>s.trim()).join('\n'),manifesto:$('cfgManifesto').value,quote:$('cfgQuote').value});
 audit('OK','Конфигурация GR-00 обновлена.');
 setText('controlMessage','Конфигурация применена.');
});
addEventListener('hashchange',navigate);
addEventListener('storage',()=>{config=readConfig();render()});
fetch('data/node-g07.json').then(r=>r.json()).then(data=>{boot=data;renderSession()}).catch(()=>{});
window.G07 = {get state(){return {...config}},get session(){return {...readSession()}},apply(patch){return writeConfig({...config,...patch})},refresh(){config=readConfig();render()}};
render();navigate();setInterval(tick,1000);
