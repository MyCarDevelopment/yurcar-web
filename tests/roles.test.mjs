import {test} from 'node:test';
import assert from 'node:assert/strict';
import {taskLabel,statusOf,updateCondition} from '../src/care.js';
import {alertsFor} from '../src/alerts.js';
test('care links an existing job, keeps it on ready and resets if removed',()=>{
 const car={tasks:[{id:'a',title:'Замена масла'}]};
 updateCondition(car,'SERVICE','  замена   масла ');
 assert.equal(car.tasks.length,1);assert.equal(statusOf(car).job.id,'a');
 updateCondition(car,'READY','');assert.equal(car.tasks.length,1);
 updateCondition(car,'REPAIR','Колодки');assert.equal(car.tasks.length,2);
 car.tasks.pop();assert.equal(statusOf(car).state,'UNSET');
});
test('only unanswered requests notify companies, duplicate quotes stay distinct',async()=>{
 const q={name:'СТО',price:1200,timing:'Сегодня'};
 const items=[{id:'A',quotes:[q,q]},{id:'B',quotes:[]}];
 assert.deepEqual((await alertsFor({business:true,items})).map(x=>x.id),['B']);
 const driver=await alertsFor({business:false,items});
 assert.equal(new Set(driver.map(x=>x.key)).size,2);
 assert.ok(driver.every(x=>x.id==='A'));
});

test('care matches Android date and mileage boundaries',()=>{
 const label=(date,mileage=null,current=null)=>taskLabel({date,mileage},{mileage:current},'2026-12-19');
 assert.equal(label('2027-01-18',500),'Скоро');
 assert.equal(label('2027-01-19',500),'Нужен пробег');
 assert.equal(label(null,600,100),'Скоро');
 assert.equal(label(null,601,100),'Запланировано');
 assert.equal(label('2026-12-19'),'Пора проверить');
 assert.equal(label(null),'Без срока');
});
