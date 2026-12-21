'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const slot=2000000;
const env={period:'morning',weather:{kind:'clear'}};
function fixture(n=slot){
  const walk={id:'pine-watch',scene:'pines',status:'active',intent:'rest',since:n,until:n+1};
  const s={away:{},livingHistory:{cursor:n,actors:{'尊氏':{...walk},'直义':{...walk}},garden:{cat:{scene:'pines',action:'watch'}}}};
  return {s,h:s.livingHistory,cast:M.layout('pines',s)};
}
const call=(f,t=11000,g=env,scene='pines')=>M.pathGreeting(scene,f.h,g,f.h.cursor*900000+t,f.cast.people);
for(const n of [slot,slot+1]){
  const f=fixture(n),before=JSON.stringify(f);
  const first=n%2===0?'bro':'tada',second=first==='bro'?'tada':'bro';
  for(const t of [0,7999,24000,899999])assert.equal(call(f,t),null);
  for(const [t,bow] of [[8000,null],[9999,null],[10000,first],[13999,first],[14000,null],[15999,null],[16000,second],[19999,second],[20000,null],[23999,null]]){
    const p=call(f,t);assert.ok(p);
    assert.equal(p.bro.pose,'stand');assert.equal(p.tada.pose,'stand');
    assert.equal(p.bro.toward,-1);assert.equal(p.tada.toward,1);
    for(const id of ['bro','tada']){
      assert.equal(p[id].bow,id===bow);
      assert.deepEqual(Object.keys(p[id]).sort(),['bow','pose','toward']);
    }
  }
  assert.equal(JSON.stringify(f),before);
  assert.deepEqual(f.cast.people.map(p=>p.pose),['walk','walk']);
  assert.deepEqual(M.layout('pines',f.s).people.map(p=>p.pose),['walk','walk']);
}
for(const patch of [{id:'listen'},{scene:'stream'},{status:'ended'},{intent:'invite'},{intent:'share'},{intent:'join'},{since:slot-1},{until:slot}]){
  for(const who of ['尊氏','直义']){
    const f=fixture();Object.assign(f.h.actors[who],patch);assert.equal(call(f),null);
  }
}
for(const patch of [{visible:false},{outdoor:false},{pose:'sit'},{company:'lean'},{amused:true},{token:slot-1},{x:NaN},{x:0},{y:0}]){
  const f=fixture();Object.assign(f.cast.people[0],patch);assert.equal(call(f),null);
}
for(const g of [{period:'night',weather:{kind:'clear'}},{period:'noon',weather:{kind:'rain'}},{period:'afternoon',weather:{kind:'snow'}}])
  assert.equal(call(fixture(),11000,g),null);
assert.ok(call(fixture(),11000,{period:'afternoon',weather:{kind:'cloudy'}}));
assert.equal(call(fixture(),11000,env,'stream'),null);
let f=fixture();f.h.invitation={from:'尊氏'};assert.equal(call(f),null);
f=fixture();assert.equal(M.pathGreeting('pines',f.h,env,(slot+1)*900000+11000,f.cast.people),null);
assert.equal(M.pathGreeting('pines',null,env,slot*900000+11000,[]),null);
assert.equal(M.pathGreeting('pines',f.h,env,NaN,f.cast.people),null);
f.cast.people.reverse();assert.equal(call(f).bro.bow,true);
f.cast.people[0].id='bro';assert.equal(call(f),null);
console.log('pine greeting: two real independent walkers, alternating nods, resume and no state changes');
