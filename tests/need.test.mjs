import {test} from 'node:test';
import assert from 'node:assert/strict';
import {areas,areaOf,kinds,details,quote} from '../src/need.js';

test('Private address and note stay out of service requests',()=>{
 const n={kind:'Нужен ремонт',detail:'Подвеска и рулевое',city:'Пушкин',district:'Пушкинский',
  address:'Дом 15',comment:'Личное',date:'2027-03-01'};
 assert.deepEqual(quote(n),{category:'suspension',title:'Нужен ремонт · Подвеска и рулевое · 01.03.2027',city:n.city,district:n.district});
 assert.equal(quote({...n,kind:'Нужен автоподбор',detail:'Купить авто'}),null);
});
test('Every district and service fits the request fields',()=>{
 for(const [city,names] of Object.entries(areas))for(const district of names.split('|'))
  assert.ok(areaOf({city,district}).length<=50);
 for(const kind of Object.keys(kinds)){
  const choices=details(kind);
  for(const detail of choices.length?choices:['']){
   const q=quote({kind,detail,date:'2027-01-30'});
   if(kind==='Нужен автоподбор')assert.equal(q,null);
   else assert.ok(q.category&&q.title.length<=80);
  }
 }
});
