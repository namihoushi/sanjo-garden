'use strict';
const assert=require('node:assert/strict'),C=require('../companionship.js'),M=require('../stage-model.js');
const g={period:'noon',minutes:727};
function fixture(slot,solo){
  const a=scene=>({id:'rest',scene,status:'active',intent:'rest',since:slot,until:slot+1});
  const s={livingHistory:{cursor:slot,seed:'stretch-notice',actors:{'尊氏':a(solo==='tada'?'study':'veranda'),'直义':a(solo==='bro'?'study':'veranda')},garden:{cat:{scene:'veranda',action:'stretch',changed:slot}}}};
  const cast=M.layout('veranda',s);
  return {s,cast,ms:slot*900000};
}
for(const solo of [null,'bro','tada']){
  const counts={bro:0,tada:0,none:0};
  for(let i=0;i<200;i++){
    const {s,cast,ms}=fixture(2000000+i,solo);
    const at=(n,c=cast.cat,p=cast.people)=>C.sharedCatAttention(s,g,p,c,ms+n);
    const before=JSON.stringify([s,cast]),cue=at(420000);
    assert.equal(at(419999),null);assert.equal(at(431000),null);
    assert.deepEqual(at(430999),cue);
    if(cue){
      assert.deepEqual(cue.observers,[cue.first]);
      if(solo)assert.equal(cue.first,solo);
      counts[cue.first]++;
      assert.equal(at(420000,{...cast.cat,visible:false}),null);
      assert.equal(at(420000,{...cast.cat,x:700}),null);
      assert.equal(at(420000,{...cast.cat,action:'watch'}),null);
      assert.equal(at(420000,cast.cat,cast.people.map(p=>({...p,pose:'tea'}))),null);
      s.livingHistory.garden.cat.changed--;assert.equal(at(420000),null);s.livingHistory.garden.cat.changed++;
      s.livingHistory.invitation={};assert.equal(at(420000),null);delete s.livingHistory.invitation;
    }else counts.none++;
    assert.equal(JSON.stringify([s,cast]),before);
  }
  assert.ok(counts.none>0);
  if(solo!=='tada')assert.ok(counts.bro>0);
  if(solo!=='bro')assert.ok(counts.tada>0);
  // An original stretch beside the outward side of Bro is not a visible inward glance.
  const {s,cast,ms}=fixture(2000000,solo);
  assert.equal(C.sharedCatAttention(s,g,cast.people,{...cast.cat,x:496,y:390},ms+420000),null);
  console.log('stretch attention',solo,counts);
}
