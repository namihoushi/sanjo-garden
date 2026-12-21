'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const base=Date.parse('2027-06-22T00:00:00+09:00')/900000;
const date=slot=>new Date((slot+36)*900000).toISOString().slice(0,10);
const scene={look:'veranda',listen:'stream','pine-watch':'pines'};
function make(who='直义',id='listen',days=[1,3]){
  const other=who==='尊氏'?'直义':'尊氏';
  const h={garden:{plant:{stage:'leaf'},bird:{stage:'away'},cat:{scene:'shrine',action:'sleep'}},
    actors:{[other]:{id:'rest',scene:'study',status:'active'},[who]:{id,scene:scene[id],status:'active',intent:'rest'}},
    milestones:days.map(ago=>{const slot=base-ago*96+40;return {id:id+'-together',fact:id,source:'simulation',slot,date:date(slot),participants:[other,who]};}),recent:[]};
  Depth.prepare(h);return h;
}
function run(h,who='直义',day=0,roll=0,patch={},env={}){
  const slot=base+day*96+40;
  Object.assign(h.actors[who],{since:slot,until:slot+1},patch);
  const rows=[];const g={date:date(slot),period:'noon',weather:{kind:'clear'},...env};
  Depth.observe(h,g,slot,Math.floor((slot+36)/96),()=>roll,(_h,_g,_slot,row)=>{
    const record={...row,slot,date:g.date};rows.push(record);h.recent.push(record);return record;
  });
  return rows.filter(r=>r.id==='borrowed-habit-reflection');
}
for(const who of ['尊氏','直义'])for(const id of Object.keys(scene)){
  const h=make(who,id), copy=JSON.parse(JSON.stringify(h));
  const a=run(h,who),b=run(copy,who);
  assert.deepEqual(a,b);assert.deepEqual(h,copy);assert.equal(a.length,1,who+id);
  assert.deepEqual(a[0].participants,[who]);assert.equal(a[0].scene,scene[id]);
  assert.equal(a[0].fact,undefined);assert.ok(a[0].text.includes(who==='尊氏'?'弟弟':'兄长'));
  assert.deepEqual(h.depth.heard,{});assert.deepEqual(h.depth.recalls,{});
  assert.equal(h.depth.habitReflections[who],base+40);
  assert.equal(run(h,who).length,0);assert.equal(run(h,who,13).length,0);
  assert.equal(run(h,who,14).length,1,who+id+' cooldown');
}
for(const patch of [{status:'ended'},{intent:'join'},{intent:'share'},{intent:'invite'},{scene:'study'},{since:base+39},{until:base+40},{id:'tea'}]){
  const h=make();assert.equal(run(h,'直义',0,0,patch).length,0);assert.equal(h.depth.habitReflections,undefined);
}
for(const days of [[],[1],[1,1],[1,22],[0,1]])assert.equal(run(make('直义','listen',days)).length,0);
for(const env of [{period:'night'},{weather:{kind:'rain'}},{weather:{kind:'snow'}}])assert.equal(run(make(),'直义',0,0,{},env).length,0);
for(const patch of [{scene:'stream'},{status:'ended'},{scene:null}]){
  const h=make();Object.assign(h.actors['尊氏'],patch);assert.equal(run(h).length,0);
}
let h=make();h.invitation={from:'直义',to:'尊氏'};assert.equal(run(h).length,0);
h=make();h.milestones[0].source='generated';assert.equal(run(h).length,0);
h=make();h.milestones[0].participants.reverse();assert.equal(run(h).length,0);
h=make();assert.equal(run(h,'直义',0,.20).length,0);assert.equal(run(h,'直义',1,.19).length,1);
h=make();h.depth.habitReflections={'直义':base+999};assert.equal(run(h).length,0);
h=make();h.recent.push({slot:base+40,participants:['直义'],id:'other'});assert.equal(run(h).length,0);
h=make();delete h.milestones;assert.equal(run(h).length,0);
console.log('borrowed habit reflection: actual solo choice, witnessed invitations, privacy, replay and cooldown OK');
