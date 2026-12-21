export const categories={
 PARKING:['Парковки','#5ab7ff','P','bl'],
 STO:['СТО','#ffa666','С','or'], TIRE:['Шиномонтаж','#9bd5c0','Ш','gn'],
 BODYWORK:['Кузовной ремонт','#b7c6ff','К','vv'], POUND:['Штрафстоянки','#ffd88d','П','yl'],
 GLASS:['Автостёкла','#89d7f1','А','bl']
};
export const coords=p=>[p.latitude,p.longitude];
export function route(p,user){
 return 'https://yandex.ru/maps/?rtext='+(user?coords(user).join(','):'')+'~'+coords(p).join(',')+'&rtt=auto';
}
export function widgetUrl(places,focus,user,overview=true){
 const points=focus?[focus]:places;
 const pins=points.filter(p=>p.type).map(p=>p.longitude+','+p.latitude+',pm2'+categories[p.type][3]+'m');
 if(user)pins.push(user.longitude+','+user.latitude+',pm2rdm');
 let center=[30.335099,59.93428],zoom=11;
 if(points.length&&(focus||overview)){
  const bounds=key=>{const values=points.map(p=>p[key]);return [Math.min(...values),Math.max(...values)]};
  const [w,e]=bounds('longitude'),[s,n]=bounds('latitude');
  center=[(w+e)/2,(s+n)/2];
  zoom=points.length===1?15:Math.min(15,Math.floor(Math.log2(315/Math.max(e-w,2*(n-s)))));
 }
 return 'https://yandex.ru/map-widget/v1/?ll='+center.join(',')+'&z='+zoom+'&l=map'+(pins.length?'&pt='+pins.join('~'):'');
}

let loading;
export function loadMaps(key){
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{clearTimeout(timer);script.remove();loading=null;reject(Error('Карта недоступна'))};
  const timer=setTimeout(fail,12000);
  script.src='https://api-maps.yandex.ru/2.1/?lang=ru_RU&apikey='+encodeURIComponent(key);
  script.onerror=fail;
  script.onload=()=>{
   const ym=window.ymaps;
   if(!ym?.ready||ym.env?.apikeyValid===false)return fail();
   ym.ready(()=>{
    if(ym.env?.apikeyValid===false)return fail();
    clearTimeout(timer);resolve(ym);
   },fail);
  };
  document.head.append(script);
 });
 return loading;
}

export function interactive(ym,container,select){
 const map=new ym.Map(container,{center:[59.93428,30.335099],zoom:11,controls:['zoomControl','fullscreenControl']});
 const group=new ym.Clusterer({preset:'islands#invertedOrangeClusterIcons',gridSize:64});
 map.geoObjects.add(group);
 let marker;
 return {
  update(places,focus,user,overview){
   group.removeAll();
   group.add(places.map(p=>{
    const [,color,letter]=categories[p.type];
    const pin=new ym.Placemark(coords(p),{iconContent:letter,hintContent:p.companyName},{preset:'islands#circleIcon',iconColor:color});
    pin.events.add('click',()=>select(p));return pin;
   }));
   if(marker){map.geoObjects.remove(marker);marker=null}
   if(user){
    marker=new ym.Placemark(coords(user),{hintContent:'Вы здесь'},{preset:'islands#blueCircleDotIcon'});
    map.geoObjects.add(marker);
   }
   if(focus)map.setCenter(coords(focus),15);
   else if(!overview)map.setCenter([59.93428,30.335099],11);
   else if(places.length===1)map.setCenter(coords(places[0]),15);
   else if(places.length)map.setBounds(group.getBounds(),{zoomMargin:45,checkZoomRange:true});
  },
  resize(){map.container.fitToViewport()},
  destroy(){map.destroy()}
 };
}
