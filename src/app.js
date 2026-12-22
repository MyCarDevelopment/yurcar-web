import {garageCloud,cloudKey} from './garage-sync.js';
import {taskLabel,careBox,editCondition} from './care.js';
import {mountBell} from './alerts.js';
import {businessHTML,mountCompany} from './business.js';
import {icon as navIcon} from './nav.js';
import {openInbox} from './requests.js';
import {attachRequests} from './requests.js';
import {versionPicker} from './versions.js';
import {registerPwa} from './pwa-updates.js';
import {LocalRepository,emptyData,validate,today,due} from './repository.js';
import {guide,checklist,services} from './data.js';
import {extendedPage,garageSupplement,carFields} from './extended.js';
import {profilePage,preferencesPage,afterRender,initParity} from './parity.js';
import {completePage,afterComplete,initComplete} from './full.js';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accountUrl = 'https://api.yurcar.ru/account/';
async function account() {
  try {
    const response = await fetch('https://api.yurcar.ru/v1/me', {
      credentials:'include', cache:'no-store', signal:AbortSignal.timeout(6000)
    });
    if (response.status === 401) return null;
    if (!response.ok) throw Error();
    return await response.json();
  } catch { return undefined; }
}
let member;
const localKey = key => member?.id ? key+'.account.'+member.id : key;
let accountRequest = 0;
async function refreshAccount() {
  const request = ++accountRequest;
  const result = await account();
  if (request !== accountRequest) return;
  if(result===undefined&&member?.id)return;
  if(result?.id && result.id===member?.id && result.account_type===member.account_type && result.consents_current===member.consents_current && document.querySelector('#biz-editor[open]'))return;
  if (result?.id !== member?.id || result?.account_type!==member?.account_type || result?.consents_current!==member?.consents_current) {
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    if(member?.id&&result!==undefined)history.replaceState(null,'',result?.account_type==='company'?'#company':'#home');

    document.querySelector('#modal')?.close();
    member = result;
    data = emptyData();
    locked = false;
    try { data = await repo.load(); } catch { locked = true; }
  } else member = result;
  render();
  cloud.schedule();
}
let data=emptyData(),locked=false,installPrompt;const repo=new LocalRepository({getItem:key=>window.localStorage.getItem(localKey(key)),setItem:(key,value)=>window.localStorage.setItem(localKey(key),value)});
const cloud=garageCloud({getMember:()=>member,getData:()=>data,locked:()=>locked,apply:value=>{data=value},render});
try{data=await repo.load();}catch{locked=true;}
const routes=[['home','⌂','Главная'],['sos','!','SOS'],['services','⚒','Услуги'],['map','⌖','Карта'],['settings','◉','Профиль'],['garage','▱','Мой авто'],['guide','▤','Справочник'],['atlas','◇','Атлас автомобиля'],['indicators','◉','Приборная панель'],['products','▧','Товары'],['trip','↗','Перед дорогой'],['legal','▤','Документы']];
const active=()=>member?.consents_current ? (data.vehicles.find(v=>v.id===data.activeId)||data.vehicles[0]) : undefined;
const num=n=>n===null?'Не указан':Number(n).toLocaleString('ru-RU');
const button=(label,action,cls='secondary')=>`<button class="${cls}" data-action="${action}">${label}</button>`;
const heading=(over,title,text,extra='')=>`<div class="page-heading"><div><p class="eyebrow">${over}</p><h1>${title}</h1><p class="muted">${text}</p></div>${extra}</div>`;
function carArt(){return `<svg class="car-art" viewBox="0 0 600 260" aria-hidden="true"><defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#b4c3c8"/><stop offset=".5" stop-color="#52656c"/><stop offset="1" stop-color="#253139"/></linearGradient></defs><ellipse cx="310" cy="222" rx="247" ry="17" fill="#000" opacity=".3"/><path d="M67 168l46-30 86-18 66-67q20-18 52-18h92q29 0 49 26l47 69 51 20 16 43-17 17H76l-22-17z" fill="url(#body)" stroke="#9caeb3" stroke-width="2"/><path d="M217 119l57-59h49l-3 59zm118-59h65q15 0 24 16l29 43H333z" fill="#131f26" stroke="#a0b2b9" stroke-width="2"/><path d="M78 157l70-12-17 20-57 6zm423-10l42 14 6 10-45-4z" fill="#fff3cb"/><path d="M179 132h281M330 126v71M208 126l-19 71" stroke="#26383d" stroke-width="3"/><g fill="#13181c" stroke="#64757c" stroke-width="5"><circle cx="163" cy="200" r="39"/><circle cx="461" cy="200" r="39"/></g><g fill="#819097" stroke="#28353b" stroke-width="7"><circle cx="163" cy="200" r="23"/><circle cx="461" cy="200" r="23"/></g></svg>`;}
function home(){const v=active();return heading('ЮРКАР · ВЕБ-ПРИЛОЖЕНИЕ','Спокойнее за рулём.','Ваш автомобиль и всё, что с ним связано — в одном месте.')+`<section class="hero"><div><span class="pill">ВАШ ЛИЧНЫЙ ГАРАЖ</span><h2>${v?esc(v.brand+' '+v.model):'Большая забота.\nО вашем автомобиле.'}</h2><p>${v?'История обслуживания, планы и пробег всегда под рукой.':'Добавьте автомобиль, сохраняйте обслуживание и готовьтесь к следующей поездке.'}</p>${button(v?'Открыть гараж ↗':'Добавить автомобиль +',v?'garage':'new-car','primary')}<span class="hero-note">Личный гараж</span></div>${carArt()}</section><div class="stats"><div><span>Автомобили в гараже</span><strong>${data.vehicles.length.toString().padStart(2,'0')}</strong></div><div><span>Запланированные работы</span><strong>${data.vehicles.reduce((n,v)=>n+v.tasks.length,0).toString().padStart(2,'0')}</strong></div><div><span>Готовность к поездке</span><strong>${data.checks.length}<small> / ${checklist.length}</small></strong></div></div><div class="section-title"><h2>Всё для вашей дороги</h2><span>Каждый день, в одном месте</span></div><div class="feature-grid"><a class="feature sage" href="#guide"><span class="feature-icon">▤</span><span class="eyebrow">ЗНАТЬ БОЛЬШЕ</span><h2>Понятно об автомобиле</h2><p>Проверки и обслуживание без лишней сложности.</p><span class="arrow">↗</span></a><a class="feature sand" href="#services"><span class="feature-icon">⚒</span><span class="eyebrow">НАЙТИ РЕШЕНИЕ</span><h2>Услуги для автомобиля</h2><p>Выберите вид работ и найдите сервис рядом.</p><span class="arrow">↗</span></a><a class="feature lavender" href="#trip"><span class="feature-icon">↗</span><span class="eyebrow">В ПУТЬ</span><h2>Ничего не забыть</h2><p>Короткий список проверок перед дорогой.</p><span class="arrow">↗</span></a></div><div class="local-banner"><span>◎</span><div><h3>Ваш помощник — даже без сети</h3><p>Гараж и сохранённые данные доступны после первого открытия. Установите Юркар на главный экран.</p></div>${button('Как установить ↗','install','quiet')}</div>`;}
function garage(){const v=active();return heading('ЛИЧНОЕ ПРОСТРАНСТВО','Мой авто','История и планы отдельно для каждого автомобиля.',button('+ Автомобиль','new-car','primary'))+(!v?`<section class="empty"><span>▱</span><h2>У каждой машины — своя история</h2><p>Добавьте авто, чтобы собрать план работ и историю обслуживания в одном месте. В каталоге 3 259 моделей и 180 марок.</p>${button('Добавить автомобиль','new-car','primary')}</section>`:`<div class="vehicle-tabs">${data.vehicles.map(c=>button(esc(c.brand+' '+c.model),'select:'+c.id,c.id===v.id?'selected':'secondary')).join('')}</div><section class="vehicle-card"><div><p class="eyebrow">АКТИВНЫЙ АВТОМОБИЛЬ</p><h2>${esc(v.brand+' '+v.model)}</h2><p>${v.year||'Год не указан'} · ${num(v.mileage)} ${v.mileage===null?'':'км'}</p>${button('Редактировать','edit-car','quiet')} ${button('Удалить','delete-car','quiet danger')}</div>${carArt()}</section><div class="care-grid">${['tasks','records'].map(key=>`<section class="panel"><div class="section-title"><h2>${key==='tasks'?'Планы обслуживания':'История работ'}</h2>${button('+ Добавить','new-'+key,'quiet')}</div>${v[key].length?[...v[key]].sort((a,b)=>key==='records'?(b.date||'').localeCompare(a.date||''):Number(due(b,v))-Number(due(a,v))||(a.date||'9999').localeCompare(b.date||'9999')).map(e=>`<article class="entry"><div><h3>${esc(e.title)}</h3><p>${esc(e.date||'Без даты')} · ${e.mileage===null?'Пробег не задан':num(e.mileage)+' км'}</p><p>${esc(e.note)}</p>${key==='tasks'?`<span class="badge ${due(e,v)?'due':''}">${taskLabel(e,v)}</span>`:''}</div><div class="entry-actions">${key==='tasks'?button('✓ Выполнить','complete:'+e.id,'quiet'):''}${button('Изменить','edit-'+key+':'+e.id,'quiet')}${button('Удалить','remove-'+key+':'+e.id,'quiet')}</div></article>`).join(''):'<p class="muted">Пока пусто. Добавьте свою первую запись.</p>'}</section>`).join('')}</div><p class="muted">Сроки задаёте вы по документам автомобиля. Фоновые уведомления пока не подключены.</p>`);}
function render(){let route=location.hash.slice(1);if(!route){try{route=localStorage.getItem('yurcar.intro.complete')||localStorage.getItem('yurcar.web.v1')?'home':'welcome/0';}catch{route='home';}}const company=member?.account_type==='company';
const menu=company?[['company','','Компания'],['requests','','Заявки'],['settings','','Профиль']]:routes;
if(company&&!['company','requests','settings','legal','auth','consents'].includes(route.split('/')[0])){
 route='company';history.replaceState(null,'','#company');
}
if(!company&&['company','requests'].includes(route))route='settings';
$('nav').innerHTML=menu.map(([id,icon,title])=>`<a href="#${id}" ${id===route.split('/')[0]?'aria-current="page"':''}><span>${navIcon(id,icon)}</span>${title}</a>`).join('');$('#breadcrumb').textContent=menu.find(r=>r[0]===route)?.[2]||'Юркар';if (['garage','services','products','company','requests'].includes(route.split('/')[0]) && !member?.consents_current) {
  $('#app').innerHTML = '<section class="panel"><h2>Аккаунт Юркар</h2><p id="gate"></p><a class="primary" href="'+accountUrl+'">Войти или проверить соглашения</a> <a class="secondary" href="#home">На главную</a></section>';
  mountBell(null);afterComplete('gate',{data,active,carArt});
  $('#gate').textContent = member === undefined ? 'Для проверки аккаунта нужно подключение к серверу.' : member ? 'Обновились обязательные документы.' : 'Войдите или создайте аккаунт, чтобы открыть раздел.';
  return;
}
const pages={company:()=>businessHTML,requests:()=>'<section class="job-dialog" id="company-inbox"></section>',home,garage,guide:()=>heading('БАЗА ЗНАНИЙ','Понятно об автомобиле','Базовые материалы из сценариев Android-приложения.')+`<label class="search">⌕ <input id="search" type="search" placeholder="Найти материал" aria-label="Поиск по справочнику"></label><div id="articles" class="article-grid">${articles('')}</div>`,services:()=>heading('ВСЁ ДЛЯ АВТО','Услуги','Выберите категорию. Поиск откроется на Яндекс Картах.')+`<div class="article-grid">${services.map((s,i)=>`<a class="panel service" target="_blank" rel="noopener noreferrer" href="https://yandex.ru/maps/?text=${encodeURIComponent(s+' рядом')}"><span class="eyebrow">0${i+1} / УСЛУГИ</span><h2>${s}</h2><p>Найти на карте ↗</p></a>`).join('')}</div><p class="muted">Онлайн-запись, отзывы и реклама будут доступны после подключения общего сервера.</p>`,trip:()=>heading('МАЛЕНЬКИЙ РИТУАЛ','Перед дорогой','Несколько минут внимания для спокойной дороги.')+`<section class="panel trip"><div class="section-title"><h2>Готово ${data.checks.length} из ${(data.tripItems||checklist).length}</h2>${button('Сбросить','reset-checks','quiet')}</div><progress max="${(data.tripItems||checklist).length}" value="${data.checks.length}"></progress>${(data.tripItems||checklist).map((s,i)=>`<label class="check"><input type="checkbox" data-check="${i}" ${data.checks.includes(i)?'checked':''}><span>${esc(s)}</span><button type="button" class="quiet" data-action="rename-trip:${i}">Изменить</button><button type="button" class="quiet" data-action="delete-trip:${i}">Удалить</button></label>`).join('')}${button("+ Своя проверка","add-trip","secondary")}</section>`,settings:()=>heading('ВАШЕ ПРОСТРАНСТВО','Данные и настройки','Настройки этого браузера.')+`<section class="panel"><h2>Данные на этом устройстве</h2><p>Войдите в один аккаунт на сайте и в Android. Автомобили, состояние, план и история синхронизируются. Перед очисткой браузера дождитесь синхронизации или скачайте копию.</p><div class="actions">${button('Скачать копию JSON','export')}${button('Восстановить из копии','import')}${button('Удалить локальные данные','reset','quiet danger')}</div><input type="file" id="import-file" accept="application/json,.json" hidden></section><section class="panel"><h2>Установить Юркар</h2><p>В Android откройте меню браузера → «Установить приложение». На iPhone: Safari → «Поделиться» → «На экран Домой». Для установки нужен HTTPS или localhost.</p>${button('Установить','install')}</section><a class="secondary" href="#settings">Мой профиль</a>`};$('#app').innerHTML=(locked?`<section class="panel error"><h2>Не удалось прочитать сохранённые данные</h2><p>Исходные данные сохранены. Скачайте копию в настройках, прежде чем удалять их.</p><a href="#settings">Открыть настройки</a></section>`:'')+(completePage(route,{data,active,carArt})??profilePage(route)??preferencesPage(route)??extendedPage(route,{active,carArt})??(pages[route==='settings/data'?'settings':route]||home)());if(route==='garage'&&active())$('#app').insertAdjacentHTML('beforeend','<div id="garage-extra">'+garageSupplement(active())+'</div>');if(route==='settings/data')$('#app').insertAdjacentHTML('beforeend','<a class="secondary" href="#legal">Документы и конфиденциальность →</a>');afterRender(route);afterComplete(route,{data,active,carArt});
if(route==='garage'){
 const status=document.createElement('div');status.id='garage-sync';status.setAttribute('role','status');
 const head=$('#app h1');if(head)head.after(status);else $('#app').prepend(status);
 cloud.show();
}
if(route==='company')mountCompany(member);
if(route==='requests')openInbox(member,'','','','',$('#company-inbox'));
if(route==='trip')$('#app').insertAdjacentHTML('beforeend','<section class="panel"><h2>Набор на случай</h2><p>Короткий путь к нужной памятке</p><div class="garage-service-links"><a class="service-action" href="#guide/article/flat-tyre">Прокол колеса →</a><a class="service-action" href="#guide/article/flat-battery">Сел аккумулятор →</a><a class="service-action" href="#guide/article/road-stop">Остановка на дороге →</a></div></section>');
mountBell(member);
attachRequests(member,active());
const feed=$('#city-feed');
if(feed)fetch('https://api.yurcar.ru/v1/city-stories',{cache:'no-store',signal:AbortSignal.timeout(10000)})
 .then(r=>r.json()).then(data=>{
   const entries=data[route.split('/')[1]]||[];
   if(!entries.length)throw Error();
   feed.replaceChildren();
   for(const item of entries){
     if(!item.url.startsWith('https://'))continue;
     const a=document.createElement('a');a.className='secondary';a.href=item.url;a.target='_blank';a.rel='noopener';a.textContent=item.title;feed.append(a);
   }
 }).catch(()=>feed.textContent='Лента недоступна. Ниже есть ссылки на источники.');
for(const b of document.querySelectorAll('[data-plan]'))b.onclick=()=>{try{sessionStorage.setItem('yurcar.garage.tab','care')}catch{}location.hash='garage'};
for(const b of document.querySelectorAll('[data-condition]'))b.onclick=()=>{
 const owner=member?.id,car=active();if(!car)return;
 editCondition(car,async need=>{
  if(owner!==member?.id||active()!==car)throw Error('Карточка изменилась. Откройте её заново.');
  const next=structuredClone(data);Object.assign(next.vehicles.find(v=>v.id===car.id),{need,condition:"UNSET",focusTaskId:null});await save(next);
 });
};
if ($('#full-service-search')) businessListings(route);
if ($('#account-title')) {
  if (member) {
    $('#account-title').textContent = member.company_name || member.display_name;
    $('#account-detail').textContent = member.email;
    $('#account-link').textContent = member.is_admin ? 'Аккаунт и журнал согласий' : 'Аккаунт, соглашения и выход';
    if (member.account_type === 'company') {
      $('#account-link').textContent = 'Аккаунт, соглашения и выход';
      const trips=$('.profile-card').nextElementSibling;
      if(trips?.textContent==='Для ваших поездок'){trips.nextElementSibling.remove();trips.remove()}
      $('.profile-card').insertAdjacentHTML('beforeend','<a class="secondary" href="#company">Управлять услугами</a>');
      $('#account-detail').textContent = 'Базовый · Бесплатное размещение';
    }
  } else if (member === undefined) $('#account-detail').textContent = 'Сервер аккаунтов недоступен. Проверьте подключение.';
}}
async function businessListings(route) {
  const search = $('#full-service-search');
  const box = document.createElement('div');
  box.className = 'article-grid biz-results';
  const top = $('#service-top');
  if(top){
    top.before(search.closest('label'));
    if(member?.account_type==='company')document.querySelector('#quick-price')?.remove();
    search.addEventListener('input',()=>{
      const q=search.value.trim().toLowerCase();
      top.hidden=!!q;
      for(const entry of document.querySelectorAll('.native-service-category'))
        entry.hidden=!entry.textContent.toLowerCase().includes(q);
    });
  }
  $('#full-service-results').before(box);
  if (member?.account_type === 'company') {
    const link = document.createElement('a');
    link.className = 'primary';
    link.href = accountUrl;
    link.textContent = 'Моя компания · Управлять услугами →';
    $('#app h1')?.after(link);
  }
  const category = route.split('/')[1];
  try {
    const response = await fetch('https://api.yurcar.ru/v1/services', {
      credentials:'include', cache:'no-store', signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) throw Error();
    const cards = await response.json();
    if (!box.isConnected) return;
    if(top){
      const featured=cards.find(c=>c.advert);
      if(featured)$('#featured').innerHTML='<small>РЕКЛАМА</small><h2>'+esc(featured.company_name)+'</h2><a class="primary" href="tel:'+esc(featured.phone)+'">'+esc(featured.advert)+'</a>';
      const promos=cards.filter(c=>c.promotion);
      if(promos.length)$('#promos').innerHTML=promos.map(c=>'<a class="secondary" href="tel:'+esc(c.phone)+'">'+esc(c.company_name)+' · '+esc(c.promotion)+'</a>').join('');
    }
    function draw() {
      box.replaceChildren();
      for (const card of cards) {
        const offers = card.offers.filter(o => !category || o.category === category);
        const info = [card.company_name,card.address,card.hours,card.brands,card.about];
        const terms = [...info,...offers.map(o=>o.title)].join(' ').toLowerCase();
        if (!offers.length || !terms.includes(search.value.trim().toLowerCase())) continue;
        const article = document.createElement('article');
        article.className = 'panel biz-listing';
        function append(tag,value) {
          const el = document.createElement(tag);
          el.textContent = value;
          article.append(el);
          return el;
        }
        append('small','ДАННЫЕ КОМПАНИИ').className = 'eyebrow';
        append('h2',info.shift());
        info.filter(Boolean).forEach(line=>append('p',line));
        for (const o of offers) append('strong',o.title+' · от '+o.price.toLocaleString('ru-RU')+' ₽');
        const call = append('a','Позвонить '+card.phone);
        call.href = 'tel:'+card.phone;
        call.className = 'primary';
        const map = append('a','На карте');
        map.href = 'https://yandex.ru/maps/?text='+encodeURIComponent(card.address);
        map.className = 'secondary';
        box.append(article);
      }
    }
    search.addEventListener('input',draw);
    draw();
  } catch { box.textContent = 'Предложения компаний сейчас недоступны. Ниже — встроенный справочник.'; }
}
function articles(q){const found=guide.filter(a=>(a.title+' '+a.text).toLowerCase().includes(q.toLowerCase()));return found.length?found.map(a=>`<article class="panel article"><span class="feature-icon">${a.icon}</span><p class="eyebrow">${a.category}</p><h2>${a.title}</h2><p>${a.text}</p></article>`).join(''):'<p class="muted">Ничего не найдено. Попробуйте другой запрос.</p>';}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('visible');setTimeout(()=>$('#toast').classList.remove('visible'),4000);}
async function save(next){for(const car of next.vehicles)if(car.focusTaskId&&!car.tasks.some(t=>t.id===car.focusTaskId)){car.condition='UNSET';car.focusTaskId=null;}if(member?.id){
 const raw=localStorage.getItem(localKey('yurcar.web.v1'));
 if(raw){
  const stored=JSON.parse(raw);
  if(stored.tripItems&&JSON.stringify(stored)!==JSON.stringify(data)){
   cloud.schedule();throw Error('В другой вкладке есть изменения. Закройте форму и проверьте гараж.');
  }
 }
}
if(locked)throw Error('Сначала восстановите данные или удалите повреждённую копию в настройках');await repo.save(next);data=next;render();cloud.schedule(true);}
const field=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
function editor(type,id){const v=active(),key=type.includes('records')?'records':'tasks',entry=id?v?.[key].find(e=>e.id===id):null,car=type==='car';if(car&&!id&&data.vehicles.length>=10)throw Error('Можно добавить до 10 автомобилей');$('#dialog-title').textContent=car?(id?'Редактировать автомобиль':'Новый автомобиль'):(entry?'Изменить запись':key==='records'?'Выполненная работа':'Новый план');$('#fields').innerHTML=car?field('brand','Марка',id?v.brand:'','text','required maxlength="60" list="brands"')+field('model','Модель',id?v.model:'','text','required maxlength="60" list="models"')+(`<label>Год выпуска<select name="year"><option value="">Не указан</option>${Array.from({length:new Date().getFullYear()-1898},(_,i)=>new Date().getFullYear()+1-i).map(y=>`<option value="${y}" ${id&&Number(v.year)===y?'selected':''}>${y}</option>`).join('')}</select></label>`)+field('mileage','Текущий пробег, км',id?v.mileage??'':'','number','min="0" max="9999999"')+carFields(id?v:null):field('title','Название работы',entry?.title,'text','required maxlength="100"')+field('date',key==='records'?'Дата работы':'Срок по дате',entry?.date??(key==='records'?today():''),'date',key==='records'?`required max="${today()}"`:'')+field('mileage',key==='records'?'Пробег на момент работы, км':'Срок по пробегу, км',entry?.mileage??'','number','min="0" max="9999999"')+`<label>Заметка<textarea name="note" maxlength="500">${esc(entry?.note??'')}</textarea></label>`;if(car)$('#fields').insertAdjacentHTML('afterbegin','<button type="button" class="secondary" data-open-catalog>Выбрать из каталога · 3 259 моделей</button>');$('#form-error').textContent='';$('#editor').onsubmit=async e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target));const n=structuredClone(data),cv=n.vehicles.find(c=>c.id===v?.id);if(car){const values={brand:f.brand.trim(),model:f.model.trim(),year:f.year?Number(f.year):null,mileage:f.mileage?Number(f.mileage):null,generation:f.generation.trim(),engine:f.engine.trim(),fuel:f.fuel,gearbox:f.gearbox,driving:f.driving};if(id)Object.assign(cv,values);else{const c={id:crypto.randomUUID(),...values,records:[],tasks:[]};n.vehicles.push(c);n.activeId=c.id;}}else{if(!f.title.trim())throw Error('Укажите название');if(key==='records'&&f.date>today())throw Error('Будущую работу добавьте как план');const value={id:entry?.id||crypto.randomUUID(),title:f.title.trim(),date:f.date||null,mileage:f.mileage?Number(f.mileage):null,note:f.note.trim()};if(entry)cv[key]=cv[key].map(x=>x.id===entry.id?value:x);else {if(cv[key].length>=200)throw Error('Можно сохранить до 200 записей каждого типа на автомобиль');cv[key].push(value);}}await save(n);$('#modal').close();toast('Сохранено в браузере');}catch(err){$('#form-error').textContent=err.message;}};$('#modal').showModal();if(car)versionPicker($('#editor'));}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(!el)return;try{const [action,id]=el.dataset.action.split(':'),n=structuredClone(data),v=n.vehicles.find(c=>c.id===active()?.id);if(['add-trip','rename-trip','delete-trip'].includes(action)){const items=[...(n.tripItems||checklist)];if(action==='add-trip'){if(items.length>=30)throw Error('Можно добавить до 30 проверок');const title=prompt('Название проверки (до 100 символов)');if(!title?.trim())return;items.push(title.trim().slice(0,100));}if(action==='rename-trip'){const title=prompt('Название проверки',items[Number(id)]);if(!title?.trim())return;items[Number(id)]=title.trim().slice(0,100);n.checks=n.checks.filter(x=>x!==Number(id));}if(action==='delete-trip'){items.splice(Number(id),1);n.checks=n.checks.filter(x=>x!==Number(id)).map(x=>x>Number(id)?x-1:x);}n.tripItems=items;await save(n);return;}if(action==='garage'){location.hash='garage';return;}if(action==='new-car'||action==='edit-car'){editor('car',action==='edit-car'?active()?.id:null);return;}if(action.startsWith('new-')||action.startsWith('edit-')){editor(action,id);return;}if(action==='select')n.activeId=id;else if(action==='delete-car'){if(!confirm('Удалить автомобиль, историю и планы со всех устройств аккаунта?'))return;n.vehicles=n.vehicles.filter(c=>c.id!==v.id);n.activeId=n.vehicles[0]?.id||null;}else if(action==='complete'){if(v.records.length>=200)throw Error('История заполнена: сначала удалите ненужную запись');if(!confirm('Перенести работу в историю с сегодняшней датой и текущим пробегом?'))return;const t=v.tasks.find(x=>x.id===id);v.records.push({...t,id:v.records.some(r=>r.id===t.id)?crypto.randomUUID():t.id,date:today(),mileage:v.mileage});v.tasks=v.tasks.filter(t=>t.id!==id);}else if(action.startsWith('remove-')){if(!confirm('Удалить запись на всех устройствах?'))return;const k=action.slice(7);v[k]=v[k].filter(x=>x.id!==id);}else if(action==='reset-checks')n.checks=[];else if(action==='export'){const blob=new Blob([localStorage.getItem(localKey('yurcar.web.v1'))||JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`yurcar-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}else if(action==='import'){$('#import-file').click();return;}else if(action==='reset'){if(!confirm('Сбросить данные браузера? Несинхронизированные изменения исчезнут. Гараж из аккаунта загрузится заново.'))return;if(member?.id)localStorage.removeItem(cloudKey(member.id));await repo.save(emptyData());locked=false;data=emptyData();render();cloud.schedule();return;}else if(action==='install'){await install();return;}await save(n);}catch(err){toast(err.message);}});
document.addEventListener('change',async e=>{try{if(e.target.matches('[data-check]')){const n=structuredClone(data),i=Number(e.target.dataset.check);n.checks=e.target.checked?[...new Set([...n.checks,i])]:n.checks.filter(x=>x!==i);await save(n);}if(e.target.id==='import-file'){const file=e.target.files[0],importOwner=member?.id;if(!file)return;if(file.size>2000000)throw Error('Файл слишком большой');const n=validate(JSON.parse(await file.text()));if(member?.id!==importOwner)return;if(!confirm('Заменить текущие данные копией? Изменения гаража синхронизируются на всех устройствах.'))return;await repo.save(n);data=n;locked=false;render();cloud.schedule(true);toast('Копия восстановлена');}}catch(err){toast(err.message);render();}});
document.addEventListener('input',e=>{if(e.target.id==='search')$('#articles').innerHTML=articles(e.target.value);});
$('#close-dialog').onclick=()=>$('#modal').close();
try{document.documentElement.dataset.theme=localStorage.getItem('yurcar.theme')||'dark';}catch{}
$('#theme').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('yurcar.theme',t);}catch{}};
async function install(){if(installPrompt){await installPrompt.prompt();installPrompt=null;}else{location.hash='settings/data';toast('Инструкция по установке — в настройках');}}
$('#install').onclick=install;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
const connection=()=>$('#connection').textContent=navigator.onLine?'В сети':'Без сети · данные доступны';window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();window.addEventListener('hashchange',()=>{render();if(['#garage','#home'].includes(location.hash))cloud.schedule();window.scrollTo(0,0);});initParity(render);initComplete(render);render();
window.addEventListener('pageshow', event => { if (event.persisted) refreshAccount(); });
window.addEventListener('online', refreshAccount);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshAccount(); });
refreshAccount();
registerPwa(()=>toast('Офлайн-режим не подключён. Проверьте HTTPS.'));
