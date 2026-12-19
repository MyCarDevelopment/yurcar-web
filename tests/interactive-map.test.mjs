import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interactive} from '../src/yandex.js';
import {content} from '../src/android-content.js';

test('interactive map exposes all places, selection and user position independently',()=>{
 let group,selected,position,destroyed=false;
 const layers=new Set();
 class Map{
  geoObjects={add:o=>layers.add(o),remove:o=>layers.delete(o)};
  setCenter(p){position=p}
  destroy(){destroyed=true}
 }
 class Clusterer{
  constructor(){group=this}
  add(pins){this.pins=pins}
  removeAll(){this.pins=[]}
 }
 class Placemark{
  events={add:(event,fn)=>this[event]=fn};
 }
 const map=interactive({Map,Clusterer,Placemark},{},p=>selected=p);
 map.update(content.places);
 assert.equal(group.pins.length,37);
 group.pins[1].click();assert.equal(selected,content.places[1]);
 map.update([selected],selected,{latitude:60,longitude:30},true);
 assert.equal(layers.size,2);
 assert.deepEqual(position,[selected.latitude,selected.longitude]);
 assert.equal(group.pins.length,1);
 map.update([],null,null,true);assert.equal(layers.size,1);
 map.destroy();assert.ok(destroyed);
});
