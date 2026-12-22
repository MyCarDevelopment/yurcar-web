import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exchange,snapshot} from '../src/garage-sync.js';
import {emptyData} from '../src/repository.js';

test('local checklist stays on browser and remote garage replaces only garage fields',async()=>{
 const data={...emptyData(),checks:[0]};
 const r=await exchange('a',data,null,null,async payload=>{
  assert.equal(payload.owner,'a');
  assert.deepEqual(Object.keys(payload.local),['vehicles','activeId']);
  return {revision:2,garage:{...payload.local,checks:[2]}};
 });
 assert.deepEqual(r.next,data);
 assert.equal(await exchange('a',data,r.meta,null,async payload=>{
  assert.deepEqual(payload,{owner:'a',revision:2});
  return {revision:2};
 }),null);
});
test('stale client supplies original snapshot and waits for conflict decision',async()=>{
 const data=emptyData(),base=snapshot(data);
 const local={...data,vehicles:[{id:'one'}]};
 let count=0;
 const r=await exchange('a',local,{revision:1,base},null,async p=>{
  if(count++===0)return {retry:true,revision:2};
  assert.deepEqual(p.base,base);
  return {revision:2,conflicts:['Kia']};
 });
 assert.equal(count,2);assert.deepEqual(r.conflicts,['Kia']);
});
test('invalid reply and failed request cannot replace local edits',async()=>{
 const data=emptyData();
 await assert.rejects(exchange('a',data,null,null,async()=>({revision:2})));
 await assert.rejects(exchange('a',data,null,null,async()=>({revision:2,garage:{vehicles:[{}]}})));
 await assert.rejects(exchange('a',data,null,null,async()=>{throw Error('offline')}));
 assert.deepEqual(data,emptyData());
});
