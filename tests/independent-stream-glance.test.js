'use strict';
const assert=require('node:assert/strict'),M=require('../stage-model.js');
const g={period:'afternoon',weather:{kind:'clear'}};
function fixture(slot=100){
 const a={id:'listen',scene:'stream',status:'active',intent:'rest',since:slot,until:slot+1};
 const h={cursor:slot,actors:{'尊氏':{...a},'直义':{...a}}};
 return {slot,h,people:M.layout('stream',{livingHistory:h}).people};
}
const call=(f,t,i,env=g,scene='stream')=>M.independentStreamGlance(scene,f.h,env,f.slot*900000+t,f.people[i],f.people[1-i]);
for(const slot of [100,101]){
 const f=fixture(slot),before=JSON.stringify(f),first=slot%2===0?1:0;
 for(const t of [0,539999,546000,549999,556000,899999])for(const i of [0,1])assert.equal(call(f,t,i),null);
 for(const [start,i] of [[540000,first],[550000,1-first]])for(const t of [start,start+3000,start+5999]){
  assert.deepEqual(call(f,t,i),{peerLook:i===0?-1:1});
  assert.equal(call(f,t,1-i),null);
  assert.equal(call(f,t,i,{...g,weather:{kind:'cloudy'}}).peerLook,i===0?-1:1);
  assert.equal(M.sharedStreamGlance('stream',f.h,g,slot*900000+t,f.people[i],f.people[1-i]),null);
 }
 assert.equal(JSON.stringify(f),before);
}
for(const who of ['尊氏','直义'])for(const patch of [{id:'stones'},{scene:'study'},{status:'ended'},{intent:'join'},{intent:'share'},{since:99},{until:100},{stoneVisit:100}]){
 const f=fixture();Object.assign(f.h.actors[who],patch);assert.equal(call(f,543000,1),null);
}
for(const i of [0,1])for(const patch of [{visible:false},{outdoor:false},{pose:'talk'},{token:99},{x:NaN},{x:600},{y:50},{company:'lean'},{amused:true},{catWatch:true},{peerLook:1},{pathLook:12},{bow:true},{sleeveCare:true},{sketchView:true}]){
 const f=fixture();Object.assign(f.people[i],patch);assert.equal(call(f,543000,1),null);
}
for(const patch of [{cursor:99},{invitation:{}}]){const f=fixture();Object.assign(f.h,patch);assert.equal(call(f,543000,1),null);}
for(const kind of ['rain','snow'])assert.equal(call(fixture(),543000,1,{...g,weather:{kind}}),null);
for(const period of ['night','dusk'])assert.equal(call(fixture(),543000,1,{...g,period}),null);
assert.equal(call(fixture(),543000,1,g,'study'),null);
console.log('Independent stream glance: actual parallel rests, staggered gaze, unchanged state');
