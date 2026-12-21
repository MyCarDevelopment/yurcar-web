import {content} from './android-content.js';
const categories=Object.fromEntries(content.serviceCategories.map(s=>[s.id,s.title]));
export const businessHTML=`<div class="section-title"><h1>Компания</h1><div data-bell></div></div><p role="status" id="biz-message">Загружаем карточку…</p><section id="business" hidden>
      <div class="biz-head"><small>ЮРКАР  /  БИЗНЕС</small><h2 id="biz-title"></h2><span id="biz-state"></span></div>
      <div class="plans">
        <div><strong id="biz-count"></strong><small>Услуги</small></div>
        <div><strong id="biz-categories"></strong><small>Категории</small></div>
      </div>
      <details id="biz-editor"><summary>Управлять карточкой и услугами</summary>
        <form id="biz-form">
          <label>Город и адрес<input name="address" maxlength="180" placeholder="Санкт-Петербург, улица, дом"></label>
          <label>Рабочий телефон<input name="phone" type="tel" placeholder="+79991234567" pattern="([+]7|8)[0-9]{10}" maxlength="12"></label>
          <label>Часы работы<input list="schedules" name="hours" maxlength="80" placeholder="Пн–Сб, 09:00–20:00"></label>
          <label>Марки автомобилей<input name="brands" maxlength="120" placeholder="Kia, Hyundai, Lada"></label>
          <label>О компании<textarea name="about" rows="3" maxlength="400"></textarea></label>
          <h3>Услуги и цены</h3>
          <div id="offers"></div>
          <button type="button" class="quiet" id="add-offer">＋ Добавить услугу</button>
          <p>Пользователи каталога увидят название компании и все поля этой формы. Указывайте только рабочие контакты.</p>
          <button type="submit" value="publish" class="primary" id="publish">Опубликовать бесплатно</button>
          <button class="quiet" type="submit" value="draft" id="draft">Сохранить черновик</button>
          <button type="button" class="quiet" id="reload-card">Отменить изменения</button>
        </form>
      </details>
      <section class="panel"><h2>Базовый · бесплатно</h2><p>Карточка, контакты, график и до 20 услуг с ценами. Пока идёт тестирование, отклики бесплатны.</p></section>
      <details class="biz-head" open><summary>Юркар Про · готовится</summary>
      <h2>20 пробных откликов</h2><p>Планируем считать только отправленные предложения. Просмотр заявок останется бесплатным.</p>
      <h3>Витрина компании</h3><p>Размещайте услуги, товары и автомобили с ценами и адресами.</p>
      <h3>Продвижение</h3><p>Показывайте рекламу и акции прямо над каталогом.</p>
      <h3>Статистика</h3><p>Сравнивайте просмотры, звонки и отклики. Отслеживайте, какие акции приводят клиентов.</p>
      <small>Цена ещё не установлена. Оплата отключена.</small>
      </details>

    </section>
    <template id="offer-template">
      <fieldset class="offer">
        <label>Категория<select></select></label>
        <label>Название услуги<input maxlength="80" placeholder="Например, замена масла"></label>
        <label>Цена от, ₽<input type="number" min="1" max="9999999" step="1" inputmode="numeric"></label>
        <button type="button" class="quiet">Убрать услугу</button>
      </fieldset>
    </template>`;

export function businessPanel(api, message) {
  const container=document.getElementById("app");
  const el = id => container.querySelector("#"+id);
  const form = el("biz-form"), rows = el("offers"), panel = el("business");
  let generation = 0, revision = 0;
  function clear() {
    generation++;
    panel.hidden = true;
    el("biz-editor").open = false;
    form.reset();
    rows.replaceChildren();
    el("biz-title").textContent = "";
  }
  function add(row = {}) {
    const item = el("offer-template").content.firstElementChild.cloneNode(true);
    const select = item.querySelector("select");
    for (const [id, label] of Object.entries(categories)) select.add(new Option(label, id));
    select.value = row.category || "maintenance";
    const [title, price] = item.querySelectorAll("input");
    title.value = row.title || "";
    price.value = row.price || "";
    item.querySelector("button").onclick = () => { item.remove(); el("add-offer").disabled = false; };
    rows.append(item);
    el("add-offer").disabled = rows.childElementCount >= 20;
  }
  function display(card) {
    revision = card.revision;
    el("biz-state").textContent = card.published ? "В каталоге  ·  Базовый" : "Черновик  ·  Базовый";
    el("biz-count").textContent = card.offers.length + " / 20";
    el("biz-categories").textContent = new Set(card.offers.map(o => o.category)).size;
    el("publish").textContent = card.published ? "Обновить публикацию" : "Опубликовать бесплатно";
    el("draft").textContent = card.published ? "Снять с публикации и сохранить" : "Сохранить черновик";
    for (const input of form.querySelectorAll("[name]")) input.value = card[input.name];
    rows.replaceChildren();
    el("add-offer").disabled = false;
    card.offers.forEach(add);
    el("biz-editor").open = !revision;
    panel.hidden = false;
  }
  let current;
  async function open(name) {
    const stamp = ++generation;
    el("biz-title").textContent = name;
    try {
      const {data} = await api.request("/me/business");
      if (stamp === generation && panel.isConnected) {message("");display(current = data);}
    } catch { if (stamp === generation) message("Не удалось загрузить кабинет компании. Обновите страницу."); }
  }
  el("reload-card").onclick = () => { display(current); message(""); };
  el("add-offer").onclick = () => add();
  form.onkeydown = event => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && !event.isComposing) event.preventDefault();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.inert || !form.isConnected) return;
    const stamp = generation;
    const published = event.submitter?.value === "publish";
    const offers = [...rows.children].map(item => {
      const [title, price] = item.querySelectorAll("input");
      return {title:title.value.trim(), price:Number(price.value), category:item.querySelector("select").value};
    });
    const selected=published?offers.filter(o=>o.title||o.price):offers;
    if(published&&(!selected.length||selected.some(o=>!o.title||o.price<1))){message('Добавьте услугу с названием и положительной ценой.');return}
    const body = {...Object.fromEntries(new FormData(form)), revision, published, offers:selected};
    form.inert = true;
    try {
      const {data} = await api.request("/me/business", {method:"POST", body});
      if (stamp !== generation || !panel.isConnected) return;
      display(current = {...body, ...data});
      message(published ? "Карточка в каталоге" : "Черновик сохранён. Карточка скрыта.");
      panel.scrollIntoView({block:"center"});
    } catch (error) {
      if (stamp === generation && panel.isConnected) message(error.message);
    } finally { form.inert = false; }
  };
  return {clear, open};
}
import {YurcarApi} from './account-api.js';
export function mountCompany(member){
 const root=document.querySelector('#business'),message=document.querySelector('#biz-message');
 const panel=businessPanel(new YurcarApi('https://api.yurcar.ru'),text=>{message.textContent=text;if(text)message.scrollIntoView({block:'nearest'})});
 panel.open(member.company_name||member.display_name);
 const form=root.querySelector('form'),brands=form.elements.brands;
 const choices=document.createElement('select');
 choices.setAttribute('aria-label','Добавить марку');
 choices.add(new Option('Добавить марку…',''));
 for(const brand of ['Все марки',...new Set(content.vehicles.map(v=>v.brand).sort((a,b)=>a.localeCompare(b,'ru')))])choices.add(new Option(brand,brand));
 choices.onchange=()=>{
  const value=choices.value;choices.value='';if(!value)return;
  const list=brands.value.split(',').map(x=>x.trim()).filter(x=>x&&x!=='Все марки');
  const next=value==='Все марки'?value:[...new Set([...list,value])].join(', ');
  if(next.length<=120)brands.value=next;else message.textContent='Марки должны поместиться в 120 знаков.';
 };
 brands.closest('label').after(choices);
 const schedule=document.createElement('datalist');schedule.id='schedules';
 for(const label of ['Круглосуточно','Ежедневно 08:00–20:00','Ежедневно 09:00–21:00','Ежедневно 10:00–22:00','Пн–Пт 09:00–18:00','Пн–Сб 09:00–19:00','По записи'])schedule.append(new Option(label,label));
 form.append(schedule);
 const map=document.createElement('a');map.className='quiet';map.textContent='Проверить адрес на карте ↗';map.target='_blank';map.rel='noopener noreferrer';map.href='https://yandex.ru/maps/';
 map.onclick=()=>map.href='https://yandex.ru/maps/?text='+encodeURIComponent(form.elements.address.value);
 form.elements.address.closest('label').after(map);
}
