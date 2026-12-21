'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js'), Life=require('../life.js'), Env=require('../env.js');
const slot=2000000, env={period:'morning',weather:{kind:'clear'}};
function fixture(from='直义'){
  const to=from==='直义'?'尊氏':'直义';
  const walk={id:'pine-watch',scene:'pines',status:'active',since:slot-1,until:slot+1};
  const h={cursor:slot,response:{slot,from,to,accepted:true},actors:{[from]:{...walk,intent:'join'},[to]:{...walk,intent:'share'}}};
  const s={away:{},livingHistory:h};
  return {h,s,people:M.layout('pines',s).people};
}
const call=(f,t=883000,g=env,scene='pines')=>M.pathFarewell(scene,f.h,g,slot*900000+t,f.people);
for(const from of ['尊氏','直义']){
  const f=fixture(from), before=JSON.stringify(f), first=from==='尊氏'?'bro':'tada',second=first==='bro'?'tada':'bro';
  for(const t of [0,24000,879999,896000,899999])assert.equal(call(f,t),null);
  for(const [t,bow] of [[880000,null],[881999,null],[882000,first],[885999,first],[886000,null],[887999,null],[888000,second],[891999,second],[892000,null],[895999,null]]){
    const p=call(f,t);assert.ok(p);
    for(const id of ['bro','tada']){
      assert.equal(p[id].pose,'stand');assert.equal(p[id].toward,id==='bro'?-1:1);assert.equal(p[id].bow,id===bow);
      assert.deepEqual(Object.keys(p[id]).sort(),['bow','pose','toward']);
    }
  }
  assert.equal(JSON.stringify(f),before);
  assert.deepEqual(M.layout('pines',f.s).people.map(p=>p.pose),['walk','walk']);
  assert.equal(M.pathGreeting('pines',f.h,env,slot*900000+11000,f.people),null);
}
for(const patch of [{accepted:false},{accepted:1},{slot:slot-1},{from:'尊氏'},{to:'直义'},{from:'cat'}]){
  const f=fixture();Object.assign(f.h.response,patch);assert.equal(call(f),null);
}
for(const who of ['尊氏','直义'])for(const patch of [{id:'listen'},{scene:'stream'},{status:'ended'},{intent:'rest'},{since:slot},{until:slot+2},{until:slot}]){
  const f=fixture();Object.assign(f.h.actors[who],patch);assert.equal(call(f),null);
}
for(const patch of [{visible:false},{outdoor:false},{pose:'sit'},{company:'lean'},{amused:true},{token:slot},{x:NaN},{x:0},{y:0}]){
  const f=fixture();Object.assign(f.people[0],patch);assert.equal(call(f),null);
}
for(const g of [{period:'night',weather:{kind:'clear'}},{period:'noon',weather:{kind:'rain'}},{period:'afternoon',weather:{kind:'snow'}}])assert.equal(call(fixture(),883000,g),null);
assert.ok(call(fixture(),883000,{period:'afternoon',weather:{kind:'cloudy'}}));
assert.equal(call(fixture(),883000,env,'stream'),null);
let f=fixture();f.h.invitation={from:'尊氏'};assert.equal(call(f),null);
f=fixture();delete f.h.response;assert.equal(call(f),null);
f=fixture();assert.equal(M.pathFarewell('pines',f.h,env,(slot+1)*900000+883000,f.people),null);
assert.equal(M.pathFarewell('pines',null,env,slot*900000+883000,[]),null);
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+90*86400000,s={};
let eligible=0,shown=0;const voices=new Set();
for(let t=start;t<end;t+=Life.SLOT){
  const now=t+Life.SLOT, n=now/Life.SLOT,g=Env.at(now);
  Life.advance(s,t,now,Env.at);
  const h=s.livingHistory;
  if(h.response?.slot!==n||h.response.accepted!==true||!['尊氏','直义'].every(w=>h.actors[w]?.id==='pine-watch'&&h.actors[w].scene==='pines'))continue;
  eligible++;
  const people=M.layout('pines',s).people;
  const p=M.pathFarewell('pines',h,g,now+883000,people);
  if(!p)continue;
  shown++;voices.add(h.response.from);
  assert.equal(p[h.response.from==='尊氏'?'bro':'tada'].bow,true);
  assert.equal(M.pathFarewell('pines',h,g,now+899999,people),null);
}
assert.ok(eligible>0);assert.ok(shown>0);assert.equal(voices.size,2);
console.log('90-day shared pine walks: '+eligible+' accepted, '+shown+' compatible closing gestures, '+voices.size+' initiators');
