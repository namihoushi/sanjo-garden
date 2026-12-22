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

// Private re-reading: never reopens the original evidence or records a field observation.
function shelved(){
  const h=make();run(h,0,'shoot');h.actors['直义'].status='ended';
  run(h,15,'leaf');return h;
}
function read(h,day,roll=.1,patch={}){
  const slot=base+day*96+40, date=new Date(start+day*86400000+9*3600000).toISOString().slice(0,10);
  h.actors['直义']={id:'reading',scene:'study',status:'active',until:slot+1,...patch};
  const rows=[];Depth.observe(h,{date,period:'noon',weather:{kind:'clear'}},slot,day,()=>roll,
    (_h,_g,_slot,row)=>{rows.push(row);return row;});return {rows,slot,date};
}
function priorScroll(h){h.depth.notes['直义'].scroll={status:'supported',slot:base};}
h=shelved();priorScroll(h);
assert.equal(events(read(h,17).rows,'reread-plant-note').length,0);
assert.equal(q(h).revisited,undefined);
assert.equal(events(read(h,18,.22).rows,'reread-plant-note').length,0);
assert.equal(q(h).revisited,undefined);
const before=JSON.parse(JSON.stringify(q(h))), nBefore=JSON.parse(JSON.stringify(h.depth.notes['直义'].plant.latest));
const savedRevisit=JSON.parse(JSON.stringify(h));
const rr=read(h,18), rr2=read(savedRevisit,18);
assert.deepEqual(rr,rr2);assert.deepEqual(h,savedRevisit);
assert.equal(events(rr.rows,'reread-plant-note').length,1);
assert.deepEqual(events(rr.rows,'reread-plant-note')[0].participants,['直义']);
assert.equal(events(rr.rows,'reread-plant-note')[0].scene,'study');
assert.equal(q(h).revisited,rr.slot);
assert.deepEqual(q(h),{...before,revisited:rr.slot});
assert.deepEqual(h.depth.notes['直义'].plant.latest,nBefore);
assert.equal(Object.keys(h.depth.heard).length,0);
assert.equal(h.depth.notes['尊氏'],undefined);
assert.equal(events(read(h,19).rows,'reread-plant-note').length,0);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant',rr.date,rr.slot),0);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant','2027-10-20',rr.slot+96),.08);
assert.equal(Depth.plantRevisitInterest(h,'尊氏','plant','2027-10-20',rr.slot+96),0);
assert.equal(Depth.plantRevisitInterest(h,'直义','water','2027-10-20',rr.slot+96),0);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant',nBefore.date,rr.slot+96),0);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant','2027-10-26',rr.slot+7*96),.08);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant','2027-10-27',rr.slot+7*96+1),0);
assert.equal(Depth.plantRevisitInterest({},'直义','plant',rr.date,rr.slot),0);
h.actors['直义']={id:'flowers',scene:'veranda',status:'active'};
assert.equal(events(run(h,20,'fruit'),'compare-plant').length,0);
assert.equal(q(h).status,'ended');
h.garden.plant.year='2028';assert.equal(events(run(h,21,'shoot'),'plant-question').length,1);
assert.equal(q(h).revisited,undefined);
assert.equal(Depth.plantRevisitInterest(h,'直义','plant','2027-10-23',rr.slot+4*96),0);
for(const patch of [{scene:'veranda'},{status:'ended'},{until:base+99*96},{id:'rest'}]){
 h=shelved();priorScroll(h);assert.equal(events(read(h,18,.1,patch).rows,'reread-plant-note').length,0);
 assert.equal(q(h).revisited,undefined);
}
h=shelved();assert.equal(events(read(h,18).rows,'reading-question').length,1);
assert.equal(q(h).revisited,undefined);
assert.equal(events(read(h,19).rows,'reread-plant-note').length,1);
h=shelved();priorScroll(h);assert.equal(events(read(h,76).rows,'reread-plant-note').length,0);
h=shelved();priorScroll(h);delete q(h).first;assert.equal(events(read(h,18).rows,'reread-plant-note').length,0);
h=shelved();priorScroll(h);q(h).status='supported';assert.equal(events(read(h,18).rows,'reread-plant-note').length,0);
console.log('private rereading: optional, bounded, no new evidence, no sharing, replay OK');

 // The optional field revisit is new evidence, not retroactive closure.
 function returned(stage='leaf',day=20,patch={}){
   const h=shelved();priorScroll(h);const rr=read(h,18);
   h.actors['直义']={id:'flowers',scene:'veranda',status:'active',...patch};
   return {h,rr,rows:run(h,day,stage)};
 }
 for(const stage of ['shoot','leaf','flower','fruit']){
   const {h,rr,rows}=returned(stage);
   const question=q(h), record=question.fieldRevisit;
   assert.equal(events(rows,'plant-note-field-revisit').length,1);
   assert.deepEqual(events(rows,'plant-note-field-revisit')[0].participants,['直义']);
   assert.equal(events(rows,'plant-note-field-revisit')[0].scene,'veranda');
   assert.equal(question.status,'ended');
   assert.equal(question.second,undefined);
   assert.equal(question.first.fact,'shoot');
   assert.equal(record.fact,stage);
   assert.ok(record.slot>rr.slot);
   assert.ok(events(rows,'plant-note-field-revisit')[0].text.includes(stage==='shoot'?'形态与旧札记相同':'形态已与旧札记不同'));
   assert.equal(Depth.plantRevisitInterest(h,'直义','plant','2027-10-24',rr.slot+5*96),0);
   assert.equal(events(run(h,21,'fruit'),'plant-note-field-revisit').length,0);
   assert.deepEqual(q(h).fieldRevisit,record);
   assert.equal(Object.keys(h.depth.heard).length,0);
 }
 for(const patch of [{id:'look'},{scene:'study'},{status:'ended'}]){
   const {h,rows}=returned('leaf',20,patch);
   assert.equal(events(rows,'plant-note-field-revisit').length,0);
   assert.equal(q(h).fieldRevisit,undefined);
 }
 for(const day of [18,26]){
   const {h,rows}=returned('leaf',day);
   assert.equal(events(rows,'plant-note-field-revisit').length,0);
   assert.equal(q(h).fieldRevisit,undefined);
 }
 const atLimit=returned('leaf',25);
 assert.equal(events(atLimit.rows,'plant-note-field-revisit').length,1);
 h=shelved();priorScroll(h);read(h,18);h.actors['直义']={id:'flowers',scene:'veranda',status:'active'};
 const beforeField=JSON.parse(JSON.stringify(h));
 assert.deepEqual(run(h,20,'flower'),run(beforeField,20,'flower'));
 assert.deepEqual(h,beforeField);
 h=shelved();h.actors['直义']={id:'flowers',scene:'veranda',status:'active'};
 assert.equal(events(run(h,20,'leaf'),'plant-note-field-revisit').length,0);
 console.log('plant field revisit: actual new observation, original lapse retained, no repeat, bounded interest, replay OK');
