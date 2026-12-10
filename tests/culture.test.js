const assert=require('node:assert/strict');
const Culture=require('../culture.js');
const Life=require('../life.js');
const Env=require('../env.js');
const DAY=86400000;
const now=Date.parse('2026-12-07T12:00:00+09:00');
const day=Math.floor((now+9*3600000)/DAY);
const h={recent:[],actors:{'直义':{status:'active',id:'look',scene:'veranda'},'尊氏':{status:'active',id:'rest',scene:'veranda'}},
  garden:{cat:{action:'watch',scene:'veranda'}},depth:{items:{painting:{placed:true,slot:22},sutra:{slot:23}},notes:{'直义':{water:{question:{closed:12}}}}}};
const row=(state,g,slot,event)=>state.recent.push({...event,date:g.date,slot});
const roll=()=>0;
const clear=(date,period='afternoon')=>({date,period,weather:{kind:'clear'},season:{name:'冬'},moon:{alt:19,illum:.92}});
Culture.daylight(h,clear('2026-12-07'),day,10,row,roll);
assert.equal(h.culture.plum.planted,'2026-12-07');
assert.ok(h.culture.cases.cat);
// 143b4f4: the repaired-bug recollections open only under their own conditions, never as a story lock.
assert.equal(h.culture.cases['bug-cat']?.source?.kind,'fictional-bug-recollection');
assert.ok(!h.culture.cases['bug-tea']);
Culture.bloom(h,clear('2027-02-01'),day+55,20,row);
assert.equal(h.culture.plum.stage,'bloom');
assert.equal(Culture.relocate(h,{id:'reading',scene:'study'},'直义',clear('2027-02-01')),'veranda');
assert.equal(Culture.relocate(h,{id:'jizo',scene:'study'},'尊氏',clear('2027-02-01')),'study');
h.actors['直义'].id='reading';
Culture.daylight(h,clear('2027-02-02'),day+56,21,row,roll);
assert.ok(h.culture.tastes['尊氏']['plum-watching']);
assert.equal(h.culture.works['2027plum'].source,'game-original');
Culture.daylight(h,clear('2027-02-03'),day+57,22,row,roll);
Culture.daylight(h,clear('2027-02-04'),day+58,23,row,roll);
assert.equal(h.culture.works['2027plum'].status,'shared');
Culture.bloom(h,clear('2027-02-20'),day+74,24,row);
Culture.daylight(h,clear('2027-02-20'),day+74,24,row,roll);
assert.ok(h.culture.packet);
h.actors['直义'].scene='study';
h.actors['尊氏'].scene='study';
Culture.daylight(h,clear('2027-02-21'),day+75,25,row,roll);
assert.ok(h.culture.cases.jizo);
Culture.twilight(h,clear('2027-02-21','night'),day+75,26,row,roll);
assert.ok(h.culture.cases.sutra);
Culture.daylight(h,clear('2027-02-22'),day+76,27,row,roll);
assert.ok(h.culture.cases.time);
assert.ok(h.culture.cases.sutra.notes.length);
Culture.daylight(h,clear('2027-02-23'),day+77,28,row,roll);
assert.equal(h.culture.cases.sutra.notes.length,2);
h.actors['直义'].scene='stream';
Culture.twilight(h,clear('2027-02-22','dusk'),day+76,30,row,roll);
assert.ok(h.culture.cases.moon);
Culture.twilight(h,clear('2027-02-23','dusk'),day+77,32,row,roll);
assert.ok(h.culture.cases.moon.notes.length);
const state={livingHistory:h,items:{河石:{n:2}}};
Culture.guest(state,clear('2027-02-23'),{effect:'shared-rest',at:now});
assert.ok(!h.culture.cases.tea);
Culture.guest(state,clear('2027-02-23'),{id:'guest',effect:'third-bowl',at:now});
assert.ok(h.culture.cases.tea);
const town=now+(11-day%11)%11*DAY;
const townEnv=Env.at(town);
Culture.returnFromTown(state,townEnv,town);
assert.ok(!h.culture.cases.woman);
state.townOuting=townEnv.date;
Culture.returnFromTown(state,townEnv,town);
assert.ok(h.culture.cases.woman);
assert.deepEqual(state.items,{河石:{n:2}});
assert.equal(Object.keys(h.culture.cases).length,8);
{
  const t={recent:[],actors:{'直义':{status:'active',id:'tea',scene:'veranda'},'尊氏':{status:'active',id:'rest',scene:'veranda'}},garden:{cat:{action:'sleep',scene:'study'}}};
  Culture.daylight(t,clear('2026-12-08'),day+1,40,row,roll);
  assert.ok(!t.culture.cases['bug-tea'],'one brother alone with tea does not open 茶碗の怪');
  assert.ok(!t.culture.cases['bug-cat'],'猫のみぞ知る needs the cat on the veranda');
  t.actors['尊氏'].id='tea';
  Culture.daylight(t,clear('2026-12-08'),day+1,41,row,roll);
  assert.ok(!t.culture.cases['bug-tea'],'original story must finish first');
  t.teaStoryCompleted=true;
  Culture.daylight(t,clear('2026-12-08'),day+1,41,row,roll);
  assert.equal(t.culture.cases['bug-tea'].source.fix,'#42 #43');
  const before=t.recent.length;
  Culture.daylight(t,clear('2026-12-08'),day+1,42,row,roll);
  assert.ok(!t.recent.slice(before).some(e=>e.id==='odd-bug-tea'),'茶碗の怪 opens only once');
  Culture.daylight(t,clear('2026-12-09'),day+2,43,row,roll);
  assert.ok(t.culture.cases['bug-tea'].notes.length,'the second half is told on a later day with both present');
  assert.deepEqual(t.culture.cases['bug-tea'].notes[0].witness,['直义','尊氏']);
}
{
  // 7b2b750: 夜の沈黙 / もう一つの庵 open in the evening with both brothers on the veranda.
  // At night Life.tick sets both brothers to 'interrupted', so the gate must not require 'active'.
  const night=(date,minutes,kind='clear')=>({date,period:'night',minutes,weather:{kind},season:{name:'冬'},moon:{alt:-5,illum:.5}});
  const n={recent:[],actors:{'直义':{status:'interrupted',id:'rest',scene:'veranda'},'尊氏':{status:'interrupted',id:'rest',scene:'study'}},garden:{cat:{action:'sleep',scene:'veranda'}}};
  Culture.twilight(n,night('2026-12-08',20*60),day+1,80,row,roll);
  assert.ok(!n.culture.cases['bug-echo'],'夜の沈黙 needs both brothers on the veranda');
  n.actors['尊氏'].scene='veranda';
  Culture.twilight(n,night('2026-12-08',2*60),day+1,81,row,roll);
  assert.ok(!n.culture.cases['bug-echo'],'not after midnight, when they have retired');
  Culture.twilight(n,night('2026-12-08',20*60,'rain'),day+1,82,row,roll);
  assert.equal(n.culture.cases['bug-echo']?.source?.fix,'#41 fad752d');
  assert.ok(!n.culture.cases['bug-lantern'],'no distant lamp is seen through rain');
  Culture.twilight(n,night('2026-12-09',20*60),day+2,83,row,roll);
  assert.equal(n.culture.cases['bug-lantern']?.source?.kind,'fictional-bug-recollection');
  const before=n.recent.length;
  Culture.twilight(n,night('2026-12-10',20*60),day+3,84,row,roll);
  assert.ok(!n.recent.slice(before).some(e=>/^odd-bug-/.test(e.id)),'each opens only once');
}
{
  // Over three settled years both night recollections actually open, exactly once.
  const s3={items:{},diaries:[],livingHistory:{}};
  const t0=Date.parse('2026-12-07T00:00:00+09:00');
  for(let i=0;i<3*365;i++) Life.advance(s3,t0+i*DAY,t0+(i+1)*DAY,Env.at); // one call settles at most 370 days
  const cs=s3.livingHistory.culture.cases;
  // With the default empty seed, 夜の沈黙 first opens 2027-09-10; もう一つの庵 (fine evenings only, .03 since 5f9d01b) 2027-09-28.
  assert.ok(cs['bug-echo'],'the night gate is reachable through Life.advance');
  assert.ok(cs['bug-lantern'],'もう一つの庵 also opens within three years');
  assert.ok(!cs['bug-tea'],'茶碗の怪 stays closed until the original story has finished');
}
const start=Date.parse('2026-12-07T00:00:00+09:00');
const sim={items:{},livingHistory:{seed:'plum'}};
for(let i=0;i<730;i++) Life.advance(sim,start+i*DAY,start+(i+1)*DAY,Env.at);
assert.ok(sim.livingHistory.culture.plum.planted);
assert.ok(sim.livingHistory.culture.packet);
assert.ok(Object.values(sim.livingHistory.culture.works).some(w=>w.status==='shared'));
console.log('Gated folktales (incl. four repaired-bug recollections), seasonal plum, observation links, original waka and two years of normal settlement passed.');
