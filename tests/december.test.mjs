import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {parseCatalog,advice} from '../src/versions.js';
import {emergency} from '../src/emergency.js';
import {content as c} from '../src/android-content.js';
test('SOS cities and accident situations are complete',()=>{
 assert.equal(c.districts.length,10);assert.equal(c.situations.length,4);
 for(const d of c.districts){assert.match(d.phone,/^\+7\d{10}$/);assert.match(d.source,/^https:/)}
 assert.match(emergency('accident'),/трамвайных путях/);
 assert.match(emergency('evacuated'),/map\/pound/);
});
test('catalog retains generation years, body images and variants',async()=>{
 const index=parseCatalog(await readFile('assets/garage_generations.tsv','utf8'));
 const groups=[...index.values()].flatMap(m=>[...m.values()]);
 assert.equal(groups.length,7441);assert.equal(groups.reduce((n,g)=>n+g.options.length,0),31032);
 for(const g of groups)if(g.photo)await access('assets/garage_photos/'+g.photo);
});
test('version-specific cards expire and do not leak to unrelated engines',()=>{
 const v={brand:'Hyundai',model:'Solaris',generation:'II HCR',engine:'1,4',year:2020,fuel:'PETROL'};
 assert.ok(advice(v,'2026-12-31').some(t=>t.id==='insight-hyundai-oil-2026'));
 assert.ok(!advice(v,'2027-01-01').some(t=>t.id==='insight-hyundai-oil-2026'));
 assert.equal(advice({...v,fuel:'DIESEL'},'2026-12-12').length,0);
 assert.equal(advice({...v,brand:'Geely',model:'Monjaro',engine:'JLH-4G20TD'},'2026-12-12').length,1);
});
