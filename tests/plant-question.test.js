'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const start=Date.parse('2027-10-01T00:00:00+09:00');
const base=start/900000;
function make(){
  const h={garden:{plant:{stage:'shoot',year:'2027'},bird:{stage:'away'},cat:{action:'sleep',scene:'study'}},
    actors:{'直义':{id:'flowers',scene:'veranda',status:'active'},'尊氏':{id:'rest',scene:'study',status:'ended'}}};
  Depth.prepare(h);return h;
}
function run(h,day,stage,offset=40){
  h.garden.plant.stage=stage;
  const date=new Date(start+day*86400000+9*3600000).toISOString().slice(0,10);
  const slot=base+day*96+offset;
  const rows=[];
  Depth.observe(h,{date,period:'noon',weather:{kind:'clear'}},slot,day,()=>1,(_h,_g,_slot,row)=>{rows.push(row);return row;});
  return rows;
}
const q=h=>h.depth.notes['直义']?.plant?.question;
const events=(rows,id)=>rows.filter(r=>r.id===id);
let h=make();
assert.equal(events(run(h,0,'shoot'),'plant-question').length,1);
assert.equal(q(h).status,'open');
assert.equal(q(h).first.fact,'shoot');
assert.equal(q(h).second,undefined);
assert.equal(events(run(h,0,'leaf',45),'compare-plant').length,0);
assert.equal(q(h).status,'open');
assert.equal(events(run(h,1,'leaf'),'compare-plant').length,1);
assert.equal(q(h).status,'revised');
assert.equal(q(h).second.fact,'leaf');
assert.ok(q(h).second.slot>q(h).first.slot);
assert.equal(events(run(h,2,'fruit'),'compare-plant').length,0);
assert.equal(events(run(h,3,'fruit'),'plant-question').length,0);
assert.equal(h.depth.notes['尊氏'],undefined);
assert.equal(Object.keys(h.depth.heard).length,0);
h=make();run(h,0,'flower');run(h,1,'flower');
assert.equal(q(h).status,'open');
const saved=JSON.parse(JSON.stringify(h));
const a=run(h,2,'flower'),b=run(saved,2,'flower');
assert.deepEqual(a,b);assert.deepEqual(h,saved);
assert.equal(q(h).status,'supported');
assert.ok(events(a,'compare-plant')[0].text.includes('尚不能断言'));
assert.deepEqual(events(a,'compare-plant')[0].participants,['直义']);
assert.equal(events(run(h,3,'flower'),'compare-plant').length,0);
h=make();run(h,0,'shoot');h.actors['直义'].status='ended';
assert.equal(run(h,15,'leaf').length,0);assert.equal(q(h).status,'ended');
h.actors['直义'].status='active';assert.equal(events(run(h,16,'leaf'),'compare-plant').length,0);
assert.equal(q(h).status,'ended');
h.garden.plant.year='2028';assert.equal(events(run(h,17,'shoot'),'plant-question').length,1);
assert.equal(q(h).status,'open');
for(const patch of [{id:'look'},{scene:'study'},{status:'ended'}]){
  h=make();Object.assign(h.actors['直义'],patch);run(h,0,'shoot');assert.equal(q(h),undefined);
}
h=make();h.actors['直义'].status='ended';h.actors['尊氏']={id:'flowers',scene:'veranda',status:'active'};
run(h,0,'leaf');assert.equal(h.depth.notes['尊氏'].plant.question,undefined);
h=make();h.depth.seeds.sprouted='2027-09-01';run(h,0,'shoot',42);assert.equal(q(h),undefined);
h=make();h.depth.notes['直义']={plant:{observations:0,previous:[],question:{kind:'other',status:'open'}}};
run(h,0,'shoot');assert.deepEqual(q(h),{kind:'other',status:'open'});
h=make();run(h,0,'shoot');q(h).first.slot=base+200;run(h,1,'leaf');assert.equal(q(h).status,'open');
console.log('private plant question: direct observations, provisional comparison, lapse, replay, legacy and privacy OK');
