import {content as c} from './android-content.js';
import {escapeHTML as e} from './extended.js';
const external=(url,title)=>`<a class="quiet" href="${e(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
const labels=[
 ['На дороге','Что делать в первые минуты','M12 3 2 21h20L12 3Zm0 6v5m0 3v.2'],
 ['Техническая помощь','Остановиться и найти помощь','M21 7a6 6 0 0 1-8 6L5 21a2 2 0 0 1-3-3l8-8a6 6 0 0 1 7-8l-4 4 4 4 4-4Z'],
 ['Поиск автомобиля','Узнать, куда увезли машину','M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
 ['Оформление ДТП','Проверить условия и документы','M5 3h10l4 4v14H5ZM9 12l2 2 5-5M9 17h6']
];
function contacts(d){
 return `<p>${e(d.instruction)}</p><div class="actions"><a class="primary" href="tel:+78126803333">Справочная +7 (812) 680-33-33</a><a class="secondary" href="tel:${e(d.phone)}">${e(d.contact)} · ${e(d.phone)}</a></div>
 <p class="muted">Контакты проверены по официальным публикациям 05.12.2026</p>
 <div class="actions">${external(c.sosLinks[1],'Официальный поиск по госномеру')}<a class="secondary" href="#map/pound">Штрафстоянки на карте</a>${external(c.sosLinks[2],'Комитет по транспорту')}${d.source!==c.sosLinks[2]?external(d.source,'Источник районного телефона'):''}</div>`;
}
function cities(){
 let saved;try{saved=localStorage.getItem('yurcar.evacuation.city')}catch{}
 const current=c.districts.find(d=>d.title===saved)||c.districts[0];
 return `<section class="panel city"><h2>Где эвакуировали авто?</h2><label>Выберите город из списка<select id="sos-city">${c.districts.map(d=>`<option ${d===current?'selected':''}>${e(d.title)}</option>`).join('')}</select></label><div id="city-info" aria-live="polite">${contacts(current)}</div></section>`;
}
export function mountCity(){
 const select=document.querySelector('#sos-city');
 if(select)select.onchange=()=>{document.querySelector('#city-info').innerHTML=contacts(c.districts[select.selectedIndex]);try{localStorage.setItem('yurcar.evacuation.city',select.value)}catch{}};
}
export function emergency(id){
 const t=c.sos.find(x=>x.id===id);
 if(t)return `<div class="rescue"><a class="back-link" href="#sos">← Срочная помощь</a><p class="eyebrow">ПЛАН ДЕЙСТВИЙ / SOS</p><h1>${e(t.title)}</h1><p>${e(t.summary)}</p>
 ${id==='evacuated'?cities():''}${id==='accident'?'<a class="primary" href="tel:112">Позвонить 112</a>':''}
 <section class="panel"><h2>Действуйте по порядку</h2><ol>${t.steps.map(s=>`<li>${e(s)}</li>`).join('')}</ol></section>
 ${id==='accident'?`<section class="panel"><h2>Особые ситуации</h2>${c.situations.map(s=>`<details name="accident"><summary>${e(s.first)}</summary><p>${e(s.second)}</p></details>`).join('')}${external(c.sosLinks[0],'Разъяснение по ПДД 2.6 и 2.6.1')}</section>`:''}
 <section class="panel"><h2>${e(t.checklistTitle)}</h2><ul>${t.checklist.map(s=>`<li>${e(s)}</li>`).join('')}</ul><p class="callout danger">${e(t.note)}</p>${external(t.sourceUrl,e(t.sourceTitle))}</section><a class="secondary" href="#guide/section/ROAD_HELP">Памятки по поломкам и помощи в пути →</a></div>`;
 return `<div class="rescue"><h1>Помощь рядом</h1><p>SOS / Сначала люди. Затем автомобиль.</p>
 <section class="hotline"><small>ЭКСТРЕННАЯ ПОМОЩЬ</small><strong>112</strong><h2>Есть угроза жизни?</h2><p>Пострадавшие, пожар или опасность на дороге</p><a href="tel:112">Набрать 112</a><span>Откроется экран набора номера</span></section>
 <h2>Что случилось?</h2><p>Выберите ситуацию — подскажем первые шаги</p>
 ${c.sos.map((s,i)=>`<a class="strip ${s.id}" href="#sos/${s.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${labels[i][2]}"/></svg><div><small>${labels[i][0]}</small><h3>${e(s.title)}</h3><span>${labels[i][1]}</span></div><b>›</b></a>`).join('')}
 <section class="panel"><h3>Не нашли машину?</h3><p>Узнайте адрес спецстоянки и порядок получения по госномеру.</p><a class="secondary" href="tel:+78126803333">+7 (812) 680-33-33</a></section>
 <div class="actions"><a href="#guide/section/ROAD_HELP">Памятки по поломкам и помощи в пути →</a><a href="#map">Открыть карту сервисов →</a></div><p>В экстренной ситуации следуйте указаниям диспетчера и служб на месте.</p></div>`;
}
