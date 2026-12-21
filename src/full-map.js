import {content as c} from './android-content.js';
import {escapeHTML as e} from './extended.js';
import {normalized} from './full-model.js';
import {categories,route,widgetUrl,loadMaps,interactive} from './yandex.js';
import {webKey} from './map-config.js';

const places=[...c.places.filter(p=>p.type!=="PARKING"),...[{"latitude": 59.832351, "longitude": 30.373927, "type": "PARKING", "companyName": "Парковка · Купчино, Витебский проспект", "services": ["Витебский проспект, 92А", "Перехватывающая стоянка"], "sourceUrl": "https://urbanplaces.su/ru_sankt-peterburg/sankt-peterburg/card-70000001063943642-kupchino"}, {"latitude": 59.832505, "longitude": 30.376813, "type": "PARKING", "companyName": "Парковка · Купчино, Балканская", "services": ["Балканская, 5 лит. П", "У метро"], "sourceUrl": "https://urbanplaces.su/ru_sankt-peterburg/sankt-peterburg/card-1936355-gorodskoj-tsentr-upravleniya-parkovkami-sankt-peterburga"}, {"latitude": 59.930948, "longitude": 30.43577, "type": "PARKING", "companyName": "Парковка · Ладожская", "services": ["Перехватывающая стоянка у метро"], "sourceUrl": "https://parking.spb.ru/"}, {"latitude": 59.9317513, "longitude": 30.4410629, "type": "PARKING", "companyName": "Парковка · Ладожский вокзал", "services": ["Зольная улица", "У вокзала"], "sourceUrl": "https://spb.avtotochki.ru/catalog/parkovki-zolnaya-ulitsa/pt10c17244/"}]];
let cleanup=()=>{};
const state={types:[],query:''};
export function filterPlaces(query,types=[]){
 const words=normalized(query).trim().split(/\s+/);
 return places.filter(p=>{
  const text=normalized([p.companyName,categories[p.type][0],...p.services].join(' '));
  return (!types.length||types.includes(p.type))&&words.every(word=>text.includes(word));
 });
}
export const mapHTML=()=>`<section class="service-map">
 <div class="section-title"><div><h1>Сервисы на карте</h1><p class="muted">СПб и Ленобласть · подборка мест</p></div><button id="list-toggle" class="secondary" aria-controls="full-map-results">Список</button></div>
 <div class="map-links"><button class="secondary" id="map-services">Только услуги</button></div>
 <div class="map-search"><input id="full-map-search" type="search" placeholder="Название, услуга или адрес" aria-label="Поиск мест"><button class="secondary" id="geo-locate">Моё местоположение</button></div>
 <div class="map-filters" role="group" aria-label="Категории мест"><button data-type="">Все</button>${Object.entries(categories).map(([id,[label,color]])=>`<button data-type="${id}" style="--pin:${color}">${label} · <span></span></button>`).join('')}</div>
 <div class="map-toolbar"><span id="place-count" aria-live="polite"></span><button class="quiet" id="map-fit">Все на карте</button></div>
 <div class="map-layout"><div id="full-map" aria-label="Яндекс Карты"></div><div id="full-map-results"></div></div>
 <p id="map-status" role="status" class="muted"></p><section id="map-detail" class="panel" hidden></section>
 </section>`;
export function destroyMap(){cleanup();cleanup=()=>{}}
export async function mountMap(pointIndex){
 destroyMap();
 const root=document.querySelector('.service-map');
 if(!root)return;
 const $=s=>root.querySelector(s),box=$('#full-map'),list=$('#full-map-results'),detail=$('#map-detail'),query=$('#full-map-search'),status=$('#map-status'),toggle=$('#list-toggle');
 let loadingApi=Boolean(webKey&&navigator.onLine);
 let overview=Boolean(state.query||state.types.length||pointIndex||location.hash==='#map/pound'),active=true,api,user,focus,selected,rows=[],timer,open=!matchMedia('(max-width:760px)').matches;
 const point=/^\d+$/.test(pointIndex)?places[pointIndex]:null;
 if(point||location.hash==='#map/pound'){
  state.query='';state.types=point?[]:['POUND'];
 }
 query.value=state.query;
 function showList(value){
  open=value;list.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
  toggle.textContent=(open?'Скрыть':'Список')+' · '+rows.length;
  $('.map-layout').classList.toggle('with-list',open);
  api?.resize();
 }
 function draw(){
  if(!active)return;
  if(!navigator.onLine){
   if(!api)box.replaceChildren();
   status.textContent='Нет подключения. Выберите место из сохранённого списка.';
   box.hidden=true;showList(true);return;
  }
  box.hidden=false;
  if(api){api.resize();api.update(rows,focus,user,overview);status.textContent='Выберите метку на карте или место в списке.';return}
  if(loadingApi){status.textContent='Загружаем Яндекс Карты…';return}
  const url=widgetUrl(rows,focus,user,overview);
  if(box.firstChild?.src!==url){
   const frame=document.createElement('iframe');
   frame.src=url;frame.title='Яндекс Карты · '+(selected?.companyName||'Сервисы Санкт-Петербурга');
   frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';box.replaceChildren(frame);
  }
  status.textContent='Выберите место в списке, чтобы увидеть его на Яндекс Картах и построить маршрут.';
 }
 function card(p){
  detail.hidden=!p;
  if(!p){detail.replaceChildren();return}
  detail.innerHTML=`<div class="section-title"><p class="eyebrow">${categories[p.type][0]}</p><button class="quiet" aria-label="Закрыть карточку места">✕</button></div>
   <h2>${e(p.companyName)}</h2><p>${p.services.map(e).join(' · ')}</p>
   <div class="actions"><a class="primary" target="_blank" rel="noopener noreferrer" href="${e(route(p,user))}">Проложить маршрут ↗</a>
   ${p.sourceUrl?`<a class="secondary" target="_blank" rel="noopener noreferrer" href="${e(p.sourceUrl)}">Официальный источник ↗</a>`:''}</div>
   <p class="muted">${p.checkedAt?'Данные проверены '+e(p.checkedAt)+'. ':''}Услуги и адрес уточняйте перед поездкой.</p>`;
  detail.querySelector('button').onclick=()=>select(null);
 }
 function select(p){
  clearTimeout(timer);
  selected=focus=p;card(p);
  for(const b of list.querySelectorAll('[data-place]'))b.setAttribute('aria-pressed',String(places[b.dataset.place]===p));
  if(p&&matchMedia('(max-width:760px)').matches)showList(false);
  draw();
  if(p)detail.scrollIntoView({block:'nearest'});
 }
 function update(delay=0,fit=true){
  overview=fit;
  clearTimeout(timer);selected=focus=null;card(null);
  state.query=query.value;rows=filterPlaces(state.query,state.types);
  for(const b of root.querySelectorAll('[data-type]')){
   const id=b.dataset.type;b.setAttribute('aria-pressed',String(id?state.types.includes(id):!state.types.length));
   if(id)b.querySelector('span').textContent=filterPlaces(state.query,[id]).length;
  }
  $('#place-count').textContent='Найдено: '+rows.length;
  $('#map-fit').disabled=!rows.length;
  list.innerHTML=rows.map(p=>`<button data-place="${places.indexOf(p)}" style="--pin:${categories[p.type][1]}"><strong>${e(p.companyName)}</strong><small>${categories[p.type][0]}</small><span>${e(p.services.at(-1))}</span></button>`).join('')||'<h3>Места не найдены</h3><button class="secondary" id="map-reset">Сбросить фильтры</button>';
  list.scrollTop=0;showList(open||!rows.length);
  if($('#map-reset'))$('#map-reset').onclick=()=>{query.value='';state.types=[];update()};
  timer=setTimeout(draw,delay);
 }
 list.onclick=event=>{const b=event.target.closest('[data-place]');if(b)select(places[b.dataset.place])};
 toggle.onclick=()=>{showList(!open);if(open)list.scrollIntoView({block:'nearest'})};
 $('#map-fit').onclick=()=>{overview=true;select(null);box.scrollIntoView({block:'nearest'})};
 query.oninput=()=>{open=true;update(350)};
 $('#map-services').onclick=()=>{state.types=['STO','TIRE','BODYWORK','GLASS'];query.value='';update()};
 for(const b of root.querySelectorAll('[data-type]'))b.onclick=()=>{
  const id=b.dataset.type;
  state.types=!id?[]:state.types.includes(id)?state.types.filter(x=>x!==id):id==='PARKING'?[id]:[...state.types.filter(x=>x!=='PARKING'),id];
  update();
 };
 const geo=$('#geo-locate');
 geo.title='Показать координаты на Яндекс Картах. На устройстве они не сохраняются.';
 geo.onclick=()=>{
  if(!navigator.geolocation){status.textContent='Браузер не поддерживает геолокацию.';return}
  geo.disabled=true;status.textContent='Определяем местоположение для показа на Яндекс Картах…';
  navigator.geolocation.getCurrentPosition(pos=>{
   if(!active)return;
   geo.disabled=false;user={latitude:pos.coords.latitude,longitude:pos.coords.longitude};
   focus=user;card(selected);draw();status.textContent='Вы на карте. Маршрут будет построен от вашего местоположения.';
  },()=>{if(active){geo.disabled=false;status.textContent='Не удалось определить местоположение. Выберите место вручную.'}},{timeout:12000,maximumAge:60000});
 };
 cleanup=()=>{active=false;clearTimeout(timer);api?.destroy();window.removeEventListener('online',draw);window.removeEventListener('offline',draw)};
 window.addEventListener('online',draw);window.addEventListener('offline',draw);
 update(0,overview);
 if(point)select(point);
 if(loadingApi){
  try{
   const ym=await loadMaps(webKey);loadingApi=false;
   if(!active||!root.isConnected)return;
   box.replaceChildren();api=interactive(ym,box,select);draw();
  }catch{loadingApi=false;if(active){api?.destroy();api=null;draw()}}
 }
}
