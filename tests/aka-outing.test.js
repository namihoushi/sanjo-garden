'use strict';
const assert=require('node:assert/strict'),Life=require('../life'),Env=require('../env'),Stage=require('../stage-model'),MapModel=require('../mountain-model');
const g={date:'2027-04-02',period:'morning',weather:{kind:'clear'}},who='直义',p=Life.ordinary.listen;
const setup=()=>({household:{persons:{[who]:{effort:1,restThreshold:6}}},actors:{},recent:[]});
const choose=(h,x=g,activity=p,roll=()=>0)=>Life.akaChoice(h,who,x,100,activity,roll);
assert.equal(choose(setup()).id,'aka');
assert.equal(choose(setup(),g,p,()=>.32),p);
for(const kind of ['rain','snow'])assert.equal(choose(setup(),{...g,weather:{kind}}),p);
for(const period of ['dawn','dusk','night'])assert.equal(choose(setup(),{...g,period}),p);
for(const id of ['incense','rest','tea','nap'])assert.equal(choose(setup(),g,Life.ordinary[id]),Life.ordinary[id]);
for(const mutate of [h=>h.household.persons[who].effort=6,h=>h.invitation={},h=>h.actors[who]={id:'aka'},h=>h.recent.push({id:'aka',date:g.date,participants:[who]})]){const h=setup();mutate(h);assert.equal(choose(h),p);}
const start=Date.parse('2027-01-01T00:00:00+09:00'),end=start+90*86400000,s={},offline={};
let count=0,completed=0;const seen=new Set();
for(let t=start;t<end;t+=Life.SLOT){
 Life.advance(s,t,t+Life.SLOT,Env.at);
 const h=s.livingHistory,weather=Env.at(t+Life.SLOT);
 for(const [name,id] of [['尊氏','bro'],['直义','tada']]){
  const a=h.actors[name];if(a?.id!=='aka'||a.status!=='active')continue;
  seen.add(name);count++;assert.equal(a.scene,'kakei');assert.equal(a.intent,'rest');assert.equal(a.until-a.since,1);assert(['clear','cloudy'].includes(weather.weather.kind));
  assert(!h.invitation||h.invitation.id!=='aka');
  if(Life.visible(s)){
   const person=Stage.layout('kakei',s).people.find(x=>x.id===id);assert(person.visible&&person.outdoor);assert.equal(person.pose,'stand');
   const pin=MapModel.cast(s,weather).find(x=>x.id===id);assert.equal(pin.zone,'kakei');assert.equal(pin.action,'汲閼伽水');
  }
 }
 for(const row of h.recent.filter(e=>e.id==='aka'&&e.slot===h.cursor)){completed++;assert.equal(row.scene,'kakei');assert.equal(row.participants.length,1);assert.equal(row.source,'simulation');}
}
assert(count>0&&completed>0);assert.equal(seen.size,2);
Life.advance(offline,start,end,Env.at);assert.deepEqual(offline.livingHistory,s.livingHistory);
console.log('aka outings',count,'completed records',completed);
