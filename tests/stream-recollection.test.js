'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const start=Date.parse('2027-06-01T00:00:00+09:00'), base=start/900000;
function make(who='尊氏'){
  const h={seed:'stream',garden:{plant:{stage:'leaf'},bird:{stage:'away'},cat:{scene:'study',action:'sleep'}},
    actors:{'尊氏':{id:'rest',scene:'study',status:'ended'},'直义':{id:'rest',scene:'study',status:'ended'}}};
  h.actors[who]={id:'listen',scene:'stream',status:'active'};
  Depth.prepare(h);return h;
}
function visit(h,day,fact,roll=0,weather='clear',period='noon'){
  h.depth.wetDay=fact==='high'?day-1:day-3;
  const slot=base+day*96+40,date=new Date(start+day*86400000+9*3600000).toISOString().slice(0,10);
  const rows=[];
  Depth.observe(h,{date,period,weather:{kind:weather}},slot,day,()=>roll,
    (_h,_g,_slot,row)=>{rows.push(row);return {...row,date,slot};});
  return rows.filter(r=>r.id==='stream-recollection');
}
const n=h=>h.depth.notes['尊氏']?.water;
function ready(first='high',second='low'){
  const h=make();assert.equal(visit(h,0,first).length,0);
  assert.equal(visit(h,2,second).length,0); // comparison wins this slot
  return h;
}
let h=ready(), saved=JSON.parse(JSON.stringify(h));
const a=visit(h,3,'low'),b=visit(saved,3,'low');
assert.deepEqual(a,b);assert.deepEqual(h,saved);
assert.equal(a.length,1);assert.deepEqual(a[0].participants,['尊氏']);
assert.equal(a[0].scene,'stream');assert.equal(a[0].fact,undefined);
assert.ok(a[0].text.includes('水漫过低石'));
assert.equal(n(h).lastStreamRecall.source,base+40);
assert.equal(n(h).lastStreamRecall.slot,base+3*96+40);
assert.equal(n(h).latest.fact,'low');assert.equal(n(h).observations,3);
assert.equal(h.depth.notes['直义'],undefined);assert.deepEqual(h.depth.heard,{});
assert.deepEqual(h.depth.recalls,{});
assert.equal(visit(h,4,'low').length,0);
assert.equal(visit(h,17,'low').length,0); // same old source not reused
h=ready('low','high');assert.ok(visit(h,3,'high')[0].text.includes('露在水面'));
h=ready();assert.equal(visit(h,3,'low',.18).length,0);
assert.equal(visit(h,4,'low',.17).length,1);
h=ready();assert.equal(visit(h,46,'low').length,0);
h=make();visit(h,0,'low');assert.equal(visit(h,3,'low').length,0);
h=ready();assert.equal(visit(h,3,'low',0,'rain').length,0);
h=ready();assert.equal(visit(h,3,'low',0,'clear','night').length,0);
for(const patch of [{id:'stones'},{scene:'study'},{status:'ended'}]){
  h=ready();Object.assign(h.actors['尊氏'],patch);
  assert.equal(visit(h,3,'low').length,0);
}
h=make('直义');visit(h,0,'high');visit(h,2,'low');assert.equal(visit(h,3,'low').length,0);
h=ready();n(h).previous=[];n(h).question.samples.high={...n(h).question.samples.high,place:'study'};
assert.equal(visit(h,3,'low').length,0);
h=ready();n(h).lastStreamRecall={slot:base+99*96,source:base};assert.equal(visit(h,3,'low').length,0);
h=ready();n(h).lastStreamRecall={slot:'old',source:base};assert.equal(visit(h,3,'low').length,0);
h=ready();visit(h,3,'low');assert.equal(visit(h,4,'high').length,0);
assert.equal(visit(h,17,'high').length,1); // genuinely newer opposite observation
console.log('private stream recollection: evidence, cooldown, scene, replay and privacy OK');
