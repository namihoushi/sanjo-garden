'use strict';
const assert=require('node:assert/strict');
const D=require('../everyday'),L=require('../life'),E=require('../env');
const g={date:'2026-06-20',period:'morning',weather:{kind:'clear'},season:{name:'夏'}};
function fixture(eater='直义',meal='breakfast',quiet='look'){
  const other=eater==='直义'?'尊氏':'直义';
  const h={household:{date:g.date,events:[],persons:{[eater]:{[meal]:100},[other]:{[meal]:98}}},actors:{
    [eater]:{id:meal,intent:'routine',status:'active',scene:'veranda',since:100,until:102},
    [other]:{id:quiet,intent:'rest',status:'active',scene:'veranda',since:100,until:101}
  }};
  return {h,eater,other};
}
for(const eater of ['尊氏','直义'])for(const meal of ['breakfast','supper'])for(const quiet of ['look','rest','tea']){
  const {h,other}=fixture(eater,meal,quiet),rows=[];
  const before=JSON.stringify(h.actors);
  assert.equal(D.mealCompany(h,g,100,(_,__,slot,row)=>rows.push({slot,...row})),true);
  assert.equal(rows.length,1);assert.deepEqual(rows[0].participants,[eater,other]);
  assert.equal(rows[0].scene,'veranda');assert.equal(rows[0].id,'meal-company');
  assert.equal(h.household.events[0].text,rows[0].text);
  assert.equal(JSON.stringify(h.actors),before);
  assert.equal(D.mealCompany(JSON.parse(JSON.stringify(h)),g,100,()=>{throw Error('duplicate')}),false);
}
for(const change of [
  ({h,eater})=>h.actors[eater].status='ended',
  ({h,other})=>h.actors[other].scene='study',
  ({h,other})=>h.actors[other].intent='invite',
  ({h,other})=>h.actors[other].until=100,
  ({h,other})=>h.actors[other].id='nap',
  ({h,other})=>delete h.household.persons[other].breakfast,
  ({h,other})=>h.household.persons[other].breakfast=99,
  ({h,eater})=>h.household.persons[eater].breakfast=99,
  ({h})=>h.household.date='2026-06-19'
]){
  const q=fixture();change(q);const before=JSON.stringify(q.h);
  assert.equal(D.mealCompany(q.h,g,100,()=>{throw Error('unwitnessed')}),false);
  assert.equal(JSON.stringify(q.h),before);
}
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+60*86400000;
const initial={diaries:[{body:'旧日记'}],log:['旧记录']},state=structuredClone(initial),batch=structuredClone(initial);
const seen=new Set();let first=null;
for(let t=start;t<end;t+=L.SLOT){
  const previous=structuredClone(state);
  L.advance(state,t,t+L.SLOT,E.at);
  const h=state.livingHistory,date=E.at(t+L.SLOT).date;
  const row=h.recent.find(e=>e.id==='meal-company'&&e.slot===h.cursor);
  if(!row)continue;
  assert.ok(!seen.has(date));seen.add(date);
  const [eater,other]=row.participants;
  assert.ok(['breakfast','supper'].includes(h.actors[eater].id));
  assert.ok(['rest','look','tea'].includes(h.actors[other].id));
  assert.equal(h.actors[other].intent,'rest');
  if(!first){
    first=date;
    for(const away of [{bro:true},{tada:true}]){
      const absent=structuredClone(previous);absent.away=away;
      L.advance(absent,t,t+L.SLOT,E.at);
      assert.ok(!absent.livingHistory.recent.some(e=>e.id==='meal-company'&&e.slot===h.cursor));
    }
    const blocked=structuredClone(previous);
    L.advance(blocked,t,t+L.SLOT,E.at,()=>true);
    assert.ok(!blocked.livingHistory.recent.some(e=>e.id==='meal-company'&&e.slot===h.cursor));
  }
}
assert.ok(seen.size>0,'natural staggered meal company occurs');
L.advance(batch,start,end,E.at);
assert.deepEqual(batch,state);
assert.deepEqual(state.diaries,initial.diaries);assert.deepEqual(state.log,initial.log);
const restored=JSON.parse(JSON.stringify(state));L.advance(restored,start,end,E.at);
// JSON saves omit optional undefined properties (e.g. household.chestnutYear).
// Compare the persisted representation, while retaining strict batch/step equality above.
assert.deepEqual(restored,JSON.parse(JSON.stringify(state)));
console.log('meal company: '+seen.size+' natural days; first '+first+'; batch/step/reload identical');
