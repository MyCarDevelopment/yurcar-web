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
 const {state,job}=statusOf(car),count=car?.tasks.length,late=car?.tasks.filter(t=>due(t,car)).length;
 const subtitle=!car?'Статус авто и план работ':state==='UNSET'?(count?'В плане · '+count:'Как машина?'):conditions[state];
 return `<section class="care-box ${state}" ${home?'':'data-garage-group="care"'}><button class="care-line" ${home?'data-plan':'data-condition'}><span aria-hidden="true">${state==='READY'?'✓':'♡'}</span><div><strong>Забота</strong><b>${subtitle}</b>${job?e(job.title):''}${late?'<small>Пора проверить · '+late+'</small>':''}</div>›</button>${car?`<div class="actions"><button class="quiet" data-condition>${state==='UNSET'?'Указать':'Изменить'} статус</button>${home?'<button class="quiet" data-plan>План · '+count+'</button>':''}${job?'<button class="secondary" data-quote>Запросить цены</button>':''}</div>`:''}</section>`;
}
export function editCondition(car,onSave){
 const {state,job}=statusOf(car);
 const dialog=document.createElement('dialog');dialog.className='full-dialog condition-editor';
 dialog.innerHTML=`<form><h2>Как машина?</h2><p>${e(car.brand+' '+car.model)}</p>${Object.entries(conditions).slice(1).map(([k,v])=>`<label><input required type="radio" name="state" value="${k}" ${state===k?'checked':''}> ${v}</label>`).join('')}<div><label>Что требуется<input name="job" list="plan-items" maxlength="100" placeholder="Например, заменить колодки" value="${e(job?.title||'')}"></label><datalist id="plan-items">${car.tasks.map(t=>`<option value="${e(t.title)}"></option>`).join('')}</datalist><p>Выберите работу из плана или введите новую. Добавим её без срока.</p></div><p role="alert"></p><button class="primary">Сохранить</button> <button type="button" class="quiet">Отмена</button></form>`;
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();
 const f=dialog.querySelector('form');f.onchange=()=>{f.querySelector('div').hidden=['READY',''].includes(f.elements.state.value)};f.onchange();
 f.querySelector('[type=button]').onclick=()=>dialog.close();
 f.onsubmit=async ev=>{ev.preventDefault();try{await onSave(f.elements.state.value,f.elements.job.value);dialog.close()}catch(err){f.querySelector('[role=alert]').textContent=err.message}};
 dialog.showModal();
}

export function taskLabel(task,car,day=today()){
 const km=task.mileage!=null&&car.mileage!=null?task.mileage-car.mileage:Infinity;
 if(km<=0||(task.date&&task.date<=day))return 'Пора проверить';
 if(km<=500||(task.date&&Date.parse(task.date)-Date.parse(day)<=30*86400000))return 'Скоро';
 if(task.mileage!=null&&car.mileage==null)return 'Нужен пробег';
 return task.date||task.mileage!=null?'Запланировано':'Без срока';
}
