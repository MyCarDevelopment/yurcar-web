export const areas={
  "Санкт-Петербург": "Адмиралтейский|Василеостровский|Выборгский|Калининский|Кировский|Колпинский|Красногвардейский|Красносельский|Кронштадтский|Курортный|Московский|Невский|Петроградский|Петродворцовый|Приморский|Пушкинский|Фрунзенский|Центральный",
  "Зеленогорск": "Курортный",
  "Колпино": "Колпинский",
  "Красное Село": "Красносельский",
  "Кронштадт": "Кронштадтский",
  "Ломоносов": "Петродворцовый",
  "Павловск": "Пушкинский",
  "Петергоф": "Петродворцовый",
  "Пушкин": "Пушкинский",
  "Сестрорецк": "Курортный",
  "Всеволожск": "Всеволожский",
  "Гатчина": "Гатчинский округ",
  "Кудрово": "Всеволожский",
  "Мурино": "Всеволожский",
  "Ленинградская область": "Бокситогорский|Волосовский|Волховский|Всеволожский|Выборгский|Гатчинский округ|Кингисеппский|Киришский|Кировский|Лодейнопольский|Ломоносовский|Лужский|Подпорожский|Приозерский|Сланцевский|Тихвинский|Тосненский|Сосновый Бор"
};
const repairs={
  "Подвеска и рулевое": "suspension",
  "Под капотом · двигатель": "engine",
  "Электрика": "electrical",
  "Тормоза": "brakes",
  "Коробка передач": "transmission",
  "Кузов": "bodywork",
  "Охлаждение": "cooling",
  "Кондиционер": "climate",
  "Выхлоп": "exhaust",
  "Стёкла": "glass",
  "Шины и колёса": "tyres",
  "Не знаю, нужна диагностика": "diagnostics"
};
export const kinds={'Нужно ТО':'maintenance','Нужен ремонт':'','Нужна диагностика':'diagnostics','Нужен эвакуатор':'towing','Нужен автоподбор':''};
export const details=kind=>kind==='Нужен ремонт'?Object.keys(repairs):kind==='Нужен автоподбор'?['Купить авто','Продать авто','Обменять авто']:[];
export const areaOf=n=>[n.city,n.district].filter(Boolean).join(', ');
export const summary=n=>[n.kind,n.detail,n.date?.split('-').reverse().join('.')].filter(Boolean).join(' · ');
export function quote(n){
 if(!n)return null;
 const category=n.kind==='Нужен ремонт'?repairs[n.detail]:kinds[n.kind];
 return category?{category,title:summary(n),city:n.city,district:n.district}:null;
}
export function attachArea(root,initial={}){
 function select(label){
  const wrap=document.createElement('label'),input=document.createElement('select');
  wrap.textContent=label;wrap.append(input);root.append(wrap);return input;
 }
 const city=select('Город или область'),district=select('Район');
 city.required=true;
 city.add(new Option('Выберите город или область',''));
 for(const name of Object.keys(areas))city.add(new Option(name,name));
 city.onchange=()=>{
  const names=areas[city.value]?.split('|')||[];
  district.replaceChildren(new Option('Любой район',''));
  for(const name of names)district.add(new Option(name,name));
  district.parentElement.hidden=!names.length;
  if(names.length===1)district.value=names[0];
 };
 city.value=initial.city||'';city.onchange();
 if(initial.district && [...district.options].some(o=>o.value===initial.district))district.value=initial.district;
 return ()=>({city:city.value,district:district.value});
}
