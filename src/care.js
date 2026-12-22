import {kinds,details,areaOf,attachArea,quote,summary} from './need.js';
import {due,today} from './repository.js';
import {escapeHTML as e} from './extended.js';
export const conditions={UNSET:'Указать статус',READY:'Машина в строю',REPAIR:'Нужен ремонт',SERVICE:'Нужно ТО',UPGRADE:'Хочу доработку'};
export function statusOf(car){
 const job=car?.tasks.find(t=>t.id===car.focusTaskId);
 const state=car?.condition==='READY'?'READY':job&&Object.hasOwn(conditions,car.condition)?car.condition:'UNSET';
 return {state,job:state==='READY'||state==='UNSET'?null:job};
}
export function updateCondition(car,state,title){
 if(!Object.hasOwn(conditions,state)||state==='UNSET')throw Error('Выберите статус');
 let job;
 if(state!=='READY'){
  title=title.trim().replace(/\s+/g,' ');
  if(!title||title.length>100)throw Error('Укажите работу до 100 символов');
  job=car.tasks.find(t=>t.title.trim().replace(/\s+/g,' ').toLowerCase()===title.toLowerCase());
  if(!job){
   if(car.tasks.length>=200)throw Error('План заполнен. Выберите существующую работу.');
   job={id:crypto.randomUUID(),title,date:null,mileage:null,note:''};car.tasks.push(job);
  }
 }
 car.condition=state;car.focusTaskId=job?.id??null;
}
export function careBox(car,home=true){
 const {job}=statusOf(car),n=car?.need,late=car?.tasks.filter(t=>due(t,car)).length;
 return `<section class="care-box" ${home?'':'data-garage-group="care"'}><button class="care-line" ${car?'data-condition':'data-plan'}><span aria-hidden="true">♡</span><div><strong>Состояние вашего авто</strong><b>${e(n?summary(n):job?.title||'Что нужно машине?')}</b>${n?e(areaOf(n)):''}${late?'<small>Пора проверить · '+late+'</small>':''}</div>›</button>${car?`<div class="actions"><button class="quiet" data-condition>${n||job?'Изменить':'Указать'}</button>${quote(n)?'<button class="quiet" data-quote>Запросить цену →</button>':''}${home?'<button class="quiet" data-plan>План · '+car.tasks.length+'</button>':''}</div>`:''}</section>`;
}
export function editCondition(car,onSave){
 const {state,job}=statusOf(car),n=car.need||{},initial=n.kind||({REPAIR:'Нужен ремонт',SERVICE:'Нужно ТО'})[state];
 const dialog=document.createElement('dialog');dialog.className='full-dialog condition-editor';
 dialog.innerHTML=`<form><h2>${e(car.brand+' '+car.model)}</h2><h3>1　Что нужно?</h3>
 ${Object.keys(kinds).map(kind=>`<label class="kind"><input required type="radio" name="kind" value="${kind}" ${initial===kind?'checked':''}>${kind}</label>`).join('')}
 <div><label id="detail-wrap"><span></span><select name="detail"></select></label>
 <p id="deal-note">Автоподбор пока доступен только для личной записи.</p>
 <h3>2　Где и когда?</h3><div id="area"></div>
 <label>Адрес · только для себя<input name="address" maxlength="120"></label>
 <label>Дата · необязательно<input type="date" name="date" min="${today()}"></label>
 <div class="actions">${['Сегодня','Завтра','Через неделю','Без даты'].map((s,i)=>`<button type="button" class="quiet" data-days="${[0,1,7,-1][i]}">${s}</button>`).join('')}</div>
 <h3>3　Детали</h3><label>Комментарий · необязательно<textarea name="comment" maxlength="400"></textarea></label>
 <p>Сохранится в вашем аккаунте. Адрес и комментарий в заявку не попадут.</p></div>
 <p role="alert"></p><div class="actions"><button class="primary">Сохранить</button><button type="button" class="quiet" id="cancel">Отмена</button></div>
 ${car.need||job?'<button type="button" class="quiet" id="clear-need">Сбросить состояние</button>':''}</form>`;
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();
 const f=dialog.querySelector('form'),a=f.elements,location=attachArea(f.querySelector('#area'),n);
 a.address.value=n.address||'';a.date.value=n.date||'';a.comment.value=n.comment??job?.title??'';
 function sync(){
  const list=details(a.kind.value);
  f.querySelector('#detail-wrap').hidden=!list.length;
  f.querySelector('#detail-wrap span').textContent=a.kind.value==='Нужен ремонт'?'Что ремонтируем?':'Цель';
  f.querySelector('#deal-note').hidden=a.kind.value!=='Нужен автоподбор';
  a.detail.required=!!list.length;
  a.detail.replaceChildren(new Option('Выберите вариант',''),...list.map(v=>new Option(v,v)));
 }
 sync();if(n.detail)a.detail.value=n.detail;
 for(const radio of a.kind)radio.onchange=sync;
 for(const b of f.querySelectorAll('[data-days]'))b.onclick=()=>{
  const day=new Date(today()+'T00:00:00Z'),offset=Number(b.dataset.days);
  day.setUTCDate(day.getUTCDate()+offset);a.date.value=offset<0?'':day.toISOString().slice(0,10);
 };
 f.querySelector('#cancel').onclick=()=>dialog.close();
 async function store(value){
  try{await onSave(value);dialog.close()}catch(err){f.querySelector('[role=alert]').textContent=err.message}
 }
 const clear=f.querySelector('#clear-need');if(clear)clear.onclick=()=>store(null);
 f.onsubmit=ev=>{
  ev.preventDefault();
  store({kind:a.kind.value,detail:a.detail.value,...location(),address:a.address.value.trim(),date:a.date.value,comment:a.comment.value.trim()});
 };
 dialog.showModal();
}

export function taskLabel(task,car,day=today()){
 const km=task.mileage!=null&&car.mileage!=null?task.mileage-car.mileage:Infinity;
 if(km<=0||(task.date&&task.date<=day))return 'Пора проверить';
 if(km<=500||(task.date&&Date.parse(task.date)-Date.parse(day)<=30*86400000))return 'Скоро';
 if(task.mileage!=null&&car.mileage==null)return 'Нужен пробег';
 return task.date||task.mileage!=null?'Запланировано':'Без срока';
}
