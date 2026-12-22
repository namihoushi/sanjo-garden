const assert=require('node:assert/strict');
const Life=require('../life.js'), Depth=require('../life-depth.js'), Culture=require('../culture.js'), Daybook=require('../daybook.js'), Env=require('../env.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const start=Date.parse('2026-06-20T00:00:00+09:00'), end=start+70*86400000;
const g=Env.at(start+10*3600000), slot=Math.floor((start+10*3600000)/Life.SLOT), day=Math.floor((slot+36)/96);
function scene(action='watch'){
  const h={actors:{尊氏:{id:'rest',scene:'veranda',status:'active'},直义:{id:'rest',scene:'veranda',status:'active'}},garden:{cat:{action,scene:'veranda'},plant:{stage:'leaf'},bird:{stage:'nesting'}},recent:[],milestones:[]};
  Depth.prepare(h);return h;
}
const record=()=>{}, roll=()=>.99;
for(const action of ['watch','stretch','pounce','near','sleep']){
  const h=scene(action), old=copy(h);
  Depth.observe(h,g,slot,day,roll,record,true);
  assert.deepEqual(h.depth.notes,{});
  assert.deepEqual(h.garden,old.garden);
  Depth.observe(h,g,slot,day,roll,record);
  for(const who of Life.people)assert.equal(h.depth.notes[who].cat.latest.fact,action);
  const prior=copy(h.depth.notes);
  Depth.observe(h,g,slot+96,day+1,roll,record,true);
  assert.deepEqual(h.depth.notes,prior);
}
const flowers=scene();flowers.actors['直义'].id='flowers';
Depth.observe(flowers,g,slot,day,roll,record,true);
assert.equal(flowers.depth.notes['直义'].plant.latest.fact,'leaf');
const quiet=scene(), present=scene();
Culture.daylight(quiet,g,day,slot,record,()=>0,true);
Culture.daylight(present,g,day,slot,record,()=>0);
assert.equal(quiet.culture.cases.cat,undefined);
assert.equal(quiet.culture.cases['bug-cat'],undefined);
assert.ok(present.culture.cases.cat);
assert.ok(present.culture.cases['bug-cat']);
const tomorrow=Env.at(start+86400000+10*3600000);
Culture.daylight(present,tomorrow,day+1,slot+96,record,()=>0,true);
assert.equal(present.culture.cases.cat.notes.length,0);
Culture.daylight(present,tomorrow,day+1,slot+96,record,()=>0,false);
assert.equal(present.culture.cases.cat.notes.length,1);
const state={away:{cat:true},daybook:{start:g.date,last:'',pages:{}}};
Daybook.observe(state,scene(),g,slot);
for(const seen of state.daybook.draft.seen){assert.equal(seen.watch,undefined);assert.ok(Object.hasOwn(seen,'rest'));}
delete state.away.cat;
Daybook.observe(state,scene(),g,slot+1);
for(const seen of state.daybook.draft.seen)assert.ok(Object.hasOwn(seen,'watch'));
const away={away:{cat:true}}, home={};
Life.advance(away,start,end,Env.at);
Life.advance(home,start,end,Env.at);
assert.equal(away.livingHistory.habits['cat-watch'],undefined);
assert.equal(away.livingHistory.lastCatDay,undefined);
assert.ok(!away.livingHistory.milestones?.some(e=>e.id==='cat-watch'));
for(const who of Life.people)assert.equal(away.livingHistory.depth.notes[who]?.cat,undefined);
assert.equal(away.livingHistory.culture.cases.cat,undefined);
assert.ok(home.livingHistory.habits['cat-watch']>0);
assert.ok(home.livingHistory.depth.notes['直义'].cat);
// Compare persisted JSON, not transient undefined properties.
const reloaded=copy(away);Life.advance(reloaded,start,end,Env.at);assert.deepEqual(copy(reloaded),copy(away));
const split={away:{cat:true}};
for(let t=start;t<end;t+=86400000)Life.advance(split,t,t+86400000,Env.at);
assert.deepEqual(copy(split),copy(away));
delete away.away.cat;
Life.advance(away,end,end+30*86400000,Env.at);
assert.ok(away.livingHistory.depth.notes['直义'].cat);
console.log('cat absence: private observations, shared memories, cultural cases, daybook and return passed');
