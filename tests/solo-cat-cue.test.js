'use strict';
const assert=require('node:assert/strict');
const C=require('../companionship.js'), M=require('../stage-model.js');
const g={period:'morning',weather:{kind:'clear'}};
function fixture(slot,id){
  const who=id==='bro'?'尊氏':'直义',other=who==='尊氏'?'直义':'尊氏';
  const h={cursor:slot,seed:'test-cat',actors:{
    [who]:{status:'active',id:'rest',scene:'veranda',since:slot,until:slot+1},
    [other]:{status:'active',id:'reading',scene:'study',since:slot,until:slot+1}},
    garden:{cat:{scene:'veranda',action:'near',changed:slot}},
    quiet:{cat:{id,scene:'veranda',changed:slot}}};
  const s={livingHistory:h,away:{}},cast=M.layout('veranda',s);
  const p=cast.people.find(p=>p.id===id);
  Object.assign(cast.cat,{x:p.x+56,y:p.y+14});
  return {s,cast,slot};
}
const call=(f,t=79000,env=g)=>C.soloCatCue(f.s,env,f.cast.people,f.cast.cat,f.slot*900000+t);
for(const id of ['bro','tada']){
  let paw=0,yes=0,no=0,skip=0;
  for(let slot=2000000;slot<2000200;slot++){
    const f=fixture(slot,id),before=JSON.stringify(f),r=call(f);
    if(!r){skip++;continue;}
    paw++;assert.equal(r.paw,true);
    if(r.observer){yes++;assert.equal(r.observer,id);}else no++;
    assert.equal(call(f,74999),null);
    assert.deepEqual(call(f,75000),{paw:true,observer:null});
    assert.deepEqual(call(f,78999),{paw:true,observer:null});
    assert.deepEqual(call(f,83000),{paw:true,observer:r.observer});
    assert.deepEqual(call(f,86999),{paw:true,observer:r.observer});
    assert.deepEqual(call(f,87000),r.observer?{paw:false,observer:id}:null);
    assert.deepEqual(call(f,104999),r.observer?{paw:false,observer:id}:null);
    assert.equal(call(f,105000),null);
    assert.equal(call(f,900000+79000),null);
    assert.equal(call(f,79000,{period:'night'}),null);
    assert.equal(JSON.stringify(f),before);
    for(const mutate of [
      f=>f.s.story=true,f=>f.s.storyCaption='x',f=>f.s.away.cat=true,
      f=>f.s.livingHistory.invitation={},f=>f.s.livingHistory.cursor--,
      f=>f.s.livingHistory.garden.cat.changed--,f=>f.s.livingHistory.garden.cat.action='sleep',
      f=>delete f.s.livingHistory.quiet,f=>f.s.livingHistory.quiet.cat.changed--,
      f=>f.cast.cat.visible=false,f=>f.cast.cat.x+=60,
      f=>f.cast.cat.y+=40,f=>f.cast.people.find(p=>p.id!==id).visible=true,
      f=>f.cast.people.find(p=>p.id===id).company='lean',
      f=>f.cast.people.find(p=>p.id===id).pose='tea',
      f=>f.s.livingHistory.actors[id==='bro'?'尊氏':'直义'].until=slot,
      f=>f.s.livingHistory.actors[id==='bro'?'直义':'尊氏'].scene='veranda'
    ]){const bad=fixture(slot,id);mutate(bad);assert.equal(call(bad),null);}
  }
  assert.ok(paw>0&&yes>0&&no>0&&skip>0);
  console.log(id,{paw,yes,no,skip});
}
