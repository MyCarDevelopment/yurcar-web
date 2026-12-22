import {validate,STORAGE_KEY} from './repository.js';

export const snapshot=({vehicles,activeId})=>({vehicles,activeId});
export const cloudKey=id=>STORAGE_KEY+'.account.'+id+'.sync';
export async function exchange(owner,data,meta,preference,request){
 const local=snapshot(data);
 const dirty=!meta || JSON.stringify(local)!==JSON.stringify(meta.base);
 const payload={owner,revision:meta?.revision??null};
 if(dirty)payload.local=local;
 if(preference)Object.assign(payload,preference);
 let result=await request(payload);
 if(result.retry){
  if(!meta?.base)throw Error('Нет исходной версии');
  result=await request({...payload,base:meta.base});
 }
 if(result.conflicts)return result;
 if(!result.garage){
  if(dirty||result.revision!==meta.revision)throw Error('Нет подтверждения записи');
  return null;
 }
 if(!Number.isInteger(result.revision))throw Error('Неверная версия');
 const next=validate({...data,...snapshot(result.garage)});
 return {next,meta:{revision:result.revision,base:snapshot(next)}};
}
export function garageCloud({getMember,getData,locked,apply,render}){
 let timer,running=false,conflict=null,notice='',user=null;
 const canSync=()=>getMember()?.account_type==='individual'&&getMember().consents_current&&!locked();
 function show(){
  const el=document.querySelector('#garage-sync');
  if(!el)return;
  el.replaceChildren();
  if(!canSync())return;
  const btn=(title,fn)=>{
   const b=document.createElement('button');b.className='quiet';b.textContent=title;b.onclick=fn;el.append(b);
  };
  if(conflict&&conflict.owner===getMember().id){
   el.append('Изменения расходятся. Выберите версию для спорных полей. '+conflict.conflicts.join(', '));
   for(const [key,label] of [['local','С этого устройства'],['remote','С сервера']]){
    btn(label,()=>sync({prefer:key,conflict_revision:conflict.revision}));
   }
  }else btn(user===getMember().id&&notice?notice:'Синхронизация…',()=>sync());
 }
 function schedule(changed=false){
  clearTimeout(timer);
  if(changed){conflict=null;notice='Сохранено в браузере · ожидает отправки';user=getMember()?.id;show()}
  timer=setTimeout(()=>sync(),changed?250:60);
 }
 const editing=()=>document.querySelector('#modal[open],.condition-editor[open]');
 async function sync(preference){
  if(!canSync()||editing()||document.hidden)return;
  if(running){clearTimeout(timer);timer=setTimeout(()=>sync(preference),500);return}
  const owner=getMember().id,key=STORAGE_KEY+'.account.'+owner;
  user=owner;
  running=true;
  try{
   const before=getData(),raw=localStorage.getItem(key);
   const meta=raw&&JSON.parse(localStorage.getItem(cloudKey(owner))||'null');
   if(raw&&JSON.stringify(JSON.parse(raw))!==JSON.stringify(before)){
    const current=validate(JSON.parse(raw));
    if(!current.tripItems)current.tripItems=before.tripItems;
    if(!JSON.parse(raw).tripItems)localStorage.setItem(key,JSON.stringify(current));
    apply(current);render();schedule();return;
   }
   const result=await exchange(owner,before,meta,preference,async body=>{
    const r=await fetch('https://api.yurcar.ru/v1/garage/sync',{method:'POST',credentials:'include',cache:'no-store',
     headers:{'X-Yurcar-CSRF':'1','Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(16000)});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
   });
   if(!canSync()||getMember().id!==owner||editing())return;
   if(before!==getData()||localStorage.getItem(key)!==raw){schedule();return}
   conflict=result?.conflicts?{...result,owner}:null;
   if(conflict)return;
   if(result){
    const value=JSON.stringify(result.next);
    if(value!==raw)localStorage.setItem(key,value);
    if(value!==JSON.stringify(before))apply(result.next);
    localStorage.setItem(cloudKey(owner),JSON.stringify(result.meta));
    if(value!==JSON.stringify(before)&&['','home','garage'].includes(location.hash.slice(1)))render();
   }
   notice='Синхронизировано с аккаунтом';
  }catch(err){
   notice=({'401':'Войдите снова','403':'Проверьте аккаунт и согласия','409':'Проверьте лимиты гаража','422':'Проверьте данные гаража','413':'Гараж слишком большой'})[err.message]||'Данные в браузере · повторить синхронизацию';
  }finally{running=false;show()}
 }
 window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY+'.account.'+getMember()?.id)schedule()});
 document.addEventListener('close',e=>{if(e.target.matches('#modal,.condition-editor'))schedule()},true);
 setInterval(()=>{if(!running&&!document.hidden)sync()},30000);
 return {schedule,show};
}
