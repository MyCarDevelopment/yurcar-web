import {content as c} from './android-content.js';
import {escapeHTML as e,gearLabels,fuelLabels} from './extended.js';
let catalog;
const norm=s=>String(s||'').trim().toLowerCase();
export function parseCatalog(text){
 const index=new Map();
 for(const line of text.split(/\r?\n/)){
  if(!line||line.startsWith('#'))continue;
  const [brand,model,name,start,end,engine,fuel,gearbox,photo,credit,source]=line.split('\t');
  const key=norm(brand)+'\t'+norm(model);
  if(!index.has(key))index.set(key,new Map());
  const group=index.get(key),id=[name,start,end].join('|');
  if(!group.has(id))group.set(id,{name,start:+start,end:+end||new Date().getFullYear(),photo,credit,source,options:[]});
  group.get(id).options.push({engine,fuel,gearbox});
 }
 return index;
}
export async function versionPicker(form){
 const field=k=>form.elements.namedItem(k);
 const root=document.createElement('div');root.className='versions';
 field('generation').closest('label').before(root);
 root.innerHTML='<label>Поколение по каталогу<select id="series"></select></label><div id="body-photo"></div><label hidden style="display:none">Модификация<select id="version"></select></label><small><a href="./assets/garage_catalog_license.txt" target="_blank">Источники и лицензия ODbL</a> · <a href="./assets/garage_generations.tsv" download>Скачать каталог</a></small>';
 const series=root.querySelector('#series'),version=root.querySelector('#version'),photo=root.querySelector('#body-photo');
 try{catalog??=fetch('./assets/garage_generations.tsv').then(r=>{if(!r.ok)throw Error();return r.text()}).then(parseCatalog);const index=await catalog;
 if(!root.isConnected)return;
 let choices=[],previous='';
 const reset=()=>{field('engine').value='';field('fuel').value=field('gearbox').value='UNKNOWN'};
 function apply(){const v=choices[series.value]?.options[version.value];if(v)for(const k of ['engine','fuel','gearbox'])field(k).value=v[k]}
 function show(change){
  const g=choices[series.value];photo.innerHTML='';
  if(change){reset();field('generation').value=g?.name||''}
  version.innerHTML='<option value="">Указать вручную</option>'+(g?.options||[]).map((v,i)=>`<option value="${i}">${e(v.engine)} · ${fuelLabels[v.fuel]} · ${gearLabels[v.gearbox]}</option>`).join('');
  version.disabled=!g;
  if(!g)return;
  if(g.photo)photo.innerHTML=`<img src="./assets/garage_photos/${encodeURIComponent(g.photo)}" alt="${e(g.name)}"><a class="quiet" href="${e(g.source)}" target="_blank" rel="noopener">${e(g.credit)} ↗</a>`;
  if(change&&g.options.length===1){version.value='0';apply()}
  if(!change){const i=g.options.findIndex(v=>Object.keys(v).every(k=>v[k]===field(k).value));if(i>=0)version.value=String(i)}
 }
 function update(){
  const key=norm(field('brand').value)+'\t'+norm(field('model').value),y=+field('year').value;
  const changed=previous&&previous!==key;previous=key;
  choices=[...(index.get(key)?.values()||[])].filter(g=>!y||String(y).length<4||y>=g.start&&y<=g.end).sort((a,b)=>b.start-a.start);
  const old=series.value;
  series.innerHTML='<option value="">Указать вручную</option>'+choices.map((g,i)=>`<option value="${i}">${e(g.name)} · ${g.start}–${g.end}</option>`).join('');
  const i=choices.findIndex(g=>g.name===field('generation').value);
  if(!changed&&i>=0)series.value=String(i);
  show(Boolean(changed||old&&i<0));
  if(choices.length===1&&!field('generation').value&&!field('engine').value){series.value='0';show(true)}
 }
 series.onchange=()=>show(true);version.onchange=()=>version.value===''?reset():apply();
 for(const k of ['brand','model','year'])field(k).oninput=update;
 field('generation').oninput=()=>{series.value='';show(false)};
 for(const k of ['engine','fuel','gearbox'])field(k).oninput=()=>version.value='';
 update();
 }catch{catalog=null;root.textContent='Каталог недоступен. Заполните данные вручную.'}
}
export function advice(v,date){
 const rows=c.insights.find(r=>r.slice(0,7).every((x,i)=>norm(x)===norm([v.brand,v.model,v.year,v.generation,v.engine,v.fuel,v.gearbox][i])))?.[7]||[];
 const brand=norm(v.brand),model=norm(v.model),engine=norm(v.engine),gen=norm(v.generation);
 const extra=[];
 if(v.year&&brand==='geely'&&v.fuel==='PETROL'){
  if(['coolray','atlas pro'].includes(model)&&engine.includes('jlh-3g15td'))extra.push(c.manualInsights[0]);
  if(['monjaro','tugella'].includes(model)&&engine.includes('jlh-4g20td'))extra.push(c.manualInsights[1]);
 }
 if(brand==='toyota'&&['land cruiser','land cruiser 300'].includes(model)&&gen.includes('300')&&[2021,2022].includes(+v.year))extra.push(c.manualInsights[2]);
 if(v.year&&v.fuel==='PETROL'){
  function include(modelName,id,match=()=>true){
   const card=c.insights.filter(r=>r[1]===modelName&&match(r)).flatMap(r=>r[7]).find(x=>x.id==='insight-'+id);
   if(card&&!rows.some(x=>x.id===card.id))extra.push({...card,reason:v.brand+' '+v.model+' · '+v.year});
  }
  if(brand==='hyundai'&&model==='solaris'&&v.year>=2017&&v.year<=2022&&(/hcr|^ii(?:\s|$)/.test(gen))){
   include('Solaris','solaris-coolant');include('Solaris','hyundai-oil-2026');
   const sizes=['1.4','1.6'].filter(size=>engine.replaceAll(',','.').match(/(?:^|[^0-9])1\.[46](?![0-9])/g)?.some(x=>x.endsWith(size)));
   if(sizes.length===1)include('Solaris','solaris-plugs',r=>r[4].includes(sizes[0]));
  }
  if(brand==='kia'&&model==='rio'&&+v.year===2022&&/fb|^iv(?:\s|$)/.test(gen)){include('Rio','rio-oil-level');include('Rio','rio-smart-key')}
  if(brand==='lada'&&model==='granta'&&+v.year===2024&&gen.includes('fl')&&v.gearbox==='AUTO'&&engine.includes('21126'))include('Granta','granta-auto-tow');
  if(brand==='lada'&&model==='vesta'&&[2024,2025].includes(+v.year)&&gen.includes('ng')&&v.gearbox==='CVT')include('Vesta','vesta-cvt-hill');
 }
 const temporary=date>='2026-08-03'&&date<='2026-12-31'&&[...rows,...extra].some(x=>x.id==='insight-hyundai-oil-2026');
 return [...rows,...extra].filter(x=>x.id!==(temporary?'variant-oil':'insight-hyundai-oil-2026'));
}
