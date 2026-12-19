import {openInbox} from './requests.js';
import {escapeHTML as e} from './extended.js';
export async function alertsFor(data){
 const rows=[],counts=new Map();
 for(const r of data.items){
  const area=[r.car,r.area].filter(Boolean).join(' · ');
  if(data.business){
   if(!r.quotes.length)rows.push({key:r.id,id:r.id,title:r.title,detail:area});
   continue;
  }
  for(const q of r.quotes){
   const bytes=new TextEncoder().encode(JSON.stringify([r.id,q.name,q.price,q.timing]));
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   const n=counts.get(hash)||0;counts.set(hash,n+1);
   rows.push({key:hash+'-'+n,id:r.id,title:q.name,detail:r.title+' · '+q.price.toLocaleString('ru-RU')+' ₽ · '+q.timing+' · '+area});
  }
 }
 return rows;
}
let dispose=()=>{};
export function mountBell(member){
 dispose();dispose=()=>{};
 const root=document.querySelector('[data-bell]');if(!root)return;
 root.innerHTML='<button class="bell" aria-label="Уведомления"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0"/></svg><b hidden></b></button>';
 const badge=root.querySelector('b'),key='yurcar.read.'+member?.id;
 let rows=[],seen=new Set(),busy=false,err='',stopped=false;
 try{seen=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
 const dialog=document.createElement('dialog');dialog.className='full-dialog alerts';document.body.append(dialog);
 function mark(keys){keys.forEach(k=>seen.add(k));try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}draw()}
 function draw(){
  const n=rows.filter(r=>!seen.has(r.key)).length;
  badge.hidden=!n;badge.textContent=n>99?'99+':n;
  if(!dialog.open)return;
  dialog.innerHTML=`<div class="section-title"><h2>Уведомления</h2><button class="quiet" data-close>Закрыть</button></div>
  ${member?.consents_current?`<div class="actions"><button class="secondary" data-refresh ${busy?'disabled':''}>${busy?'Загрузка…':'Обновить'}</button>${n?'<button class="quiet" data-all>Прочитать все ('+n+')</button>':''}</div>
  <p role="status">${err||(!rows.length&&!busy?'Новых уведомлений пока нет.':'')}</p>
  ${rows.map((r,i)=>`<button class="panel alert-item" data-index="${i}">${seen.has(r.key)?'':'<small class="eyebrow">Новое</small>'}<strong>${e(r.title)}</strong><p>${e(r.detail)}</p>Открыть заявку →</button>`).join('')}`:'<p>Войдите, чтобы получать уведомления о заявках.</p><a class="primary" href="#settings">Открыть профиль</a>'}`;
 }
 async function refresh(){
  if(!member?.consents_current||busy||stopped||document.hidden)return;
  busy=true;err='';draw();
  try{
   const res=await fetch('https://api.yurcar.ru/v1/me/requests',{credentials:'include',cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!res.ok)throw Error();
   const data=await res.json();if(data.business!==(member.account_type==='company'))throw Error();
   const next=await alertsFor(data);if(stopped)return;
   rows=next;seen=new Set(rows.filter(r=>seen.has(r.key)).map(r=>r.key));
  }catch{rows=[];err='Не удалось загрузить уведомления. Попробуйте ещё раз.'}
  finally{busy=false;if(!stopped)draw()}
 }
 root.querySelector('button').onclick=()=>{dialog.showModal();draw();refresh()};
 dialog.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close'))dialog.close();
  if(b.hasAttribute('data-refresh'))refresh();
  if(b.hasAttribute('data-all'))mark(rows.map(r=>r.key));
  if(b.dataset.index){
   const r=rows[b.dataset.index];mark([r.key]);dialog.close();openInbox(member,'','','',r.id);
   document.querySelector('.job-dialog')?.addEventListener('close',refresh,{once:true});
  }
 };
 refresh();const timer=setInterval(refresh,60000);
 dispose=()=>{stopped=true;clearInterval(timer);dialog.remove()};
}
