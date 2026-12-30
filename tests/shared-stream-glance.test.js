'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const slot=100,ms=slot*900000,g={period:'morning',weather:{kind:'clear'}};
function fixture(from='直义'){
 const to=from==='直义'?'尊氏':'直义';
 const a={id:'listen',scene:'stream',status:'active',since:slot-1,until:slot+1};
 const h={cursor:slot,response:{slot,from,to,accepted:true},actors:{[from]:{...a,intent:'join'},[to]:{...a,intent:'share'}}};
 return {h,people:M.layout('stream',{livingHistory:h}).people};
}
const call=(f,t,i,env=g,scene='stream')=>M.sharedStreamGlance(scene,f.h,env,ms+t,f.people[i],f.people[1-i]);
for(const from of ['尊氏','直义']){
 const f=fixture(from),before=JSON.stringify(f),guest=from==='尊氏'?0:1,host=1-guest;
 for(const t of [0,609999,616000,619999,626000,899999])for(const i of [0,1])assert.equal(call(f,t,i),null);
 for(const [start,i] of [[610000,guest],[620000,host]])for(const t of [start,start+3000,start+5999]){
  assert.deepEqual(call(f,t,i),{peerLook:i===0?-1:1});
  assert.equal(call(f,t,1-i),null);
  const rendered={...f.people[i],...call(f,t,i)};
  assert.equal(rendered.x,f.people[i].x);assert.equal(rendered.y,f.people[i].y);
  assert.equal(rendered.pose,'watch');
 }
 assert.equal(JSON.stringify(f),before);
 assert.ok(call(f,613000,guest,{...g,weather:{kind:'cloudy'}}));
 for(const kind of ['rain','snow'])assert.equal(call(f,613000,guest,{...g,weather:{kind}}),null);
 for(const period of ['dusk','night'])assert.equal(call(f,613000,guest,{...g,period}),null);
 assert.equal(call(f,613000,guest,g,'study'),null);
}
for(const patch of [{accepted:false},{accepted:1},{slot:slot-1},{from:'cat'},{from:'尊氏'}]){
 const f=fixture();Object.assign(f.h.response,patch);assert.equal(call(f,613000,1),null);
}
for(const who of ['尊氏','直义'])for(const patch of [{id:'stream'},{scene:'study'},{status:'ended'},{intent:'rest'},{since:slot},{until:slot}]){
 const f=fixture();Object.assign(f.h.actors[who],patch);assert.equal(call(f,613000,1),null);
}
for(const i of [0,1])for(const patch of [{visible:false},{outdoor:false},{pose:'talk'},{token:slot},{x:NaN},{x:500},{company:'lean'},{amused:true},{catWatch:true},{peerLook:1},{pathLook:12},{bow:true},{sleeveCare:true}]){
 const f=fixture();Object.assign(f.people[i],patch);assert.equal(call(f,613000,1),null);
}
for(const patch of [{cursor:slot-1},{invitation:{}},{response:null}]){
 const f=fixture();Object.assign(f.h,patch);assert.equal(call(f,613000,1),null);
}
console.log('shared stream glance: accepted visit, staggered gaze, unchanged state');
