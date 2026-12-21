import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterPlaces} from '../src/full-map.js';
import {route,widgetUrl,categories} from '../src/yandex.js';
import {content} from '../src/android-content.js';

test('Android map search includes service category, multiword address and ё',()=>{
 const parking=filterPlaces('', ['PARKING']);
 assert.equal(parking.length,4);
 assert.equal(filterPlaces('Купчино',['PARKING']).length,2);
 assert.deepEqual(filterPlaces(''),[...content.places,...parking]);
 assert.equal(filterPlaces('Салова 17',['POUND']).length,1);
 assert.equal(filterPlaces('Салова 17',['TIRE']).length,0);
 assert.deepEqual(filterPlaces('автостекла'),filterPlaces('Автостёкла'));
 assert.equal(filterPlaces('', ['POUND','GLASS']).length,5);
 for(const p of content.places)assert.ok(categories[p.type]);
});
test('Yandex widget pins use lon,lat while route uses lat,lon',()=>{
 const places=filterPlaces(''),p=places[0];
 const all=new URL(widgetUrl(places));
 assert.equal(all.host,'yandex.ru');
 assert.equal(all.searchParams.get('pt').split('~').length,places.length);
 const focus=new URL(widgetUrl(places,p));
 assert.equal(focus.searchParams.get('ll'),'30.375,59.89');
 assert.equal(new URL(route(p)).searchParams.get('rtext'),'~59.89,30.375');
 assert.equal(new URL(route(p,{latitude:60,longitude:30})).searchParams.get('rtext'),'60,30~59.89,30.375');
});
