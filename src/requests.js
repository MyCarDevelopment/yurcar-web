import {areaOf,attachArea,quote} from './need.js';
import {content} from './android-content.js';

const endpoint='https://api.yurcar.ru/v1/me/requests';
const slots=['Сегодня','Завтра','В течение недели','По согласованию'];
const categories=content.serviceCategories;
function add(parent,tag,text='',cls=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls) node.className=cls;
  parent.append(node);
  return node;
}
function button(parent,text,action,cls='secondary'){
  const b=add(parent,'button',text,cls);
  b.type='button';
  b.onclick=action;
  return b;
}
function field(parent,title,value,limit,required=true){
  const input=add(add(parent,'label',title),'input');
  input.required=required;
  input.maxLength=limit;
  input.minLength=2;
  input.value=value.slice(0,limit);
  return input;
}
function menu(parent,title,values){
  const select=add(add(parent,'label',title),'select');
  for(const [id,label] of values) select.add(new Option(label,id));
  return select;
}
export function attachRequests(member,vehicle){
  const model=vehicle?vehicle.brand+' '+vehicle.model:'';
  for(const entry of document.querySelectorAll('[data-new-price],[data-quote]'))entry.onclick=()=>{
    const preset=entry.hasAttribute('data-quote')?quote(vehicle?.need):null;
    openInbox(member,'care',preset?.title||'',model,'',null,preset);
  };
  for(const entry of document.querySelectorAll('[data-inbox]'))entry.onclick=()=>openInbox(member,'','',vehicle?vehicle.brand+' '+vehicle.model:'');
    if(!member?.consents_current)return;
  const profile=document.querySelector('#account-link');
  if(profile) button(profile.parentElement,member.account_type==='company'?'Заявки водителей':'Мои заявки и предложения',()=>openInbox(member),'secondary request-link');
  if(vehicle && member.account_type==='individual'){
  for(const action of document.querySelectorAll('.care-grid [data-action^="complete:"]')){
      const task=vehicle.tasks.find(t=>t.id===action.dataset.action.slice(9));
      if(task) button(action.parentElement,'Запросить цены',()=>openInbox(member,'care',task.title,vehicle.brand+' '+vehicle.model));
    }
  }
}

export function openInbox(member,source='',title='',car='',ticket='',inline=null,preset=null){
  if(!member?.consents_current){location.hash='settings';return;}
  const dialog=inline||add(document.body,'dialog','','full-dialog job-dialog');
  dialog.dataset.owner=member.id;
  if(!inline)dialog.onclose=()=>dialog.remove();
  const top=add(dialog,'div','','section-title');
  add(top,'h2','Заявки');
  if(!inline)button(top,'Закрыть',()=>dialog.close(),'quiet');
  const status=add(dialog,'p');
  status.role='status';
  const main=add(dialog,'div');
  if(!inline)dialog.showModal();
  let busy=false;
  async function send(path='',body){
    if(busy)return;
    busy=true;
    main.inert=true;
    status.textContent='Загрузка…';
    let saved=false;
    try{
      const options={credentials:'include',cache:'no-store',signal:AbortSignal.timeout(15000)};
      if(body){
        const res=await fetch(endpoint+path,{...options,method:'POST',headers:{'Content-Type':'application/json','X-Yurcar-CSRF':'1'},body:JSON.stringify(body)});
        if(!res.ok){
          const error=await res.json();
          throw Error(typeof error.detail==='string'?error.detail:'Проверьте поля заявки');
        }
        saved=true;
      }
      const res=await fetch(endpoint,options);
      if(!res.ok){
        const err=await res.json();
        throw Error(err.detail || 'Проверьте вход и соглашения в профиле.');
      }
      const data=await res.json();
      status.textContent=saved?(path.endsWith('close')?'Заявка закрыта':path?'Предложение отправлено':'Заявка опубликована'):'';
      main.replaceChildren();
      if(!data.ready)add(main,'p','Опубликуйте карточку с услугами в профиле.');
      else add(main,'p',data.business?'По категориям вашей компании. Один ответ на заявку.':'Для записи позвоните в сервис. Цены предварительные.');
      if(!data.business&&!ticket)button(main,'+ Создать заявку',compose,'primary');
      if(data.business&&data.ready){
        const answered=data.items.filter(row=>row.quotes.length).length;
        add(main,'h3','Без ответа · '+(data.items.length-answered)+'   /   Ваши отклики · '+answered);
      }
      button(main,'Обновить',()=>send());
      if(!data.items.length)add(main,'p','Активных заявок пока нет.');
      if(ticket)button(main,'Все заявки',()=>{ticket='';send()});
      if(ticket&&!data.items.some(x=>x.id===ticket))add(main,'p','Заявка больше не активна.');
      for(const row of data.items){
        if(ticket&&row.id!==ticket)continue;
        const card=add(main,'article','','panel');
        const base='/'+row.id;
        add(card,'small',row.source==='map'?'ПОМОЩЬ НА ДОРОГЕ':'ЗАПРОС ЦЕНЫ','eyebrow');
        add(card,'h3',row.title);
        add(card,'p',[row.area,row.car,categories.find(c=>c.id===row.category)?.title].filter(Boolean).join(' · '));
        add(card,'p','До '+new Date(row.expires*1000).toLocaleString('ru-RU'));
        for(const q of row.quotes){
          add(card,'h3',q.name+' · '+q.price.toLocaleString('ru-RU')+' ₽ · '+q.timing);
          if(!data.business){
            add(card,'p',q.address);
            add(card,'a','Позвонить '+q.phone,'primary').href='tel:'+q.phone;
          }
        }
        if(!data.business){
          if(!row.quotes.length)add(card,'p','Ожидаем предложений');
          button(card,'Закрыть заявку',()=>{if(confirm('Удалить заявку и все ответы?'))send(base+'/close',{});});
        }else if(!row.quotes.length){
          const form=add(card,'form');
          const price=field(form,'Цена, ₽','',7);
          price.type='number';price.min=1;price.max=9999999;
          const timing=menu(form,'Срок',slots.map(t=>[t,t]));
          timing.value=slots.at(-1);
          add(form,'button','Предложить услугу','primary');
          form.onsubmit=e=>{e.preventDefault();send(base+'/quote',{price:Number(price.value),timing:timing.value});};
        }
      }
    }catch(error){
      status.textContent=saved?'Сохранено. Обновите список.':error.message;
      if(saved||!main.children.length){main.replaceChildren();button(main,'Обновить',()=>send());}
    }finally{busy=false;main.inert=false;dialog.scrollTop=0;}
  }
  function compose(){
  source='care';
  main.replaceChildren();
  status.textContent='';
  add(main,'h3',source==='map'?'Помощь на дороге · 24 часа':'Новая заявка · 7 дней');
  if(source==='map')add(main,'p','Это не экстренный вызов. Ответ не гарантирован.');
  add(main,'p','Заявку увидят все компании, опубликовавшие услуги в этой категории. Юркар не проверяет их реквизиты. Не указывайте контакты, номера, VIN или точный адрес.');
  const form=add(main,'form');
  const category=menu(form,'Категория',categories.map(c=>[c.id,c.title]));
  category.value=preset?.category||(/эвакуа/i.test(title)?'towing':'maintenance');
  const job=field(form,'Опишите работу своими словами',title,80);
  const area=attachArea(form,preset||{});
  const model=field(form,'Марка и модель · необязательно',car,60,false);
  model.minLength=0;
  const opt=add(form,'label','Письмо о первом предложении');
  const notify=add(opt,'input');notify.type='checkbox';opt.prepend(notify);
  add(form,'button','Опубликовать заявку','primary');
  button(form,'Мои заявки',()=>send());
  form.onsubmit=e=>{e.preventDefault();send('',{source,category:category.value,title:job.value,area:areaOf(area()),car:model.value,notify:notify.checked});};
  }
  if(!source||member.account_type==='company')send();else compose();
}
