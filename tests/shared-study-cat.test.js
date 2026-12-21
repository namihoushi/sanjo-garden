'use strict';
const assert=require('node:assert/strict');
const K=require('../keepsakes.js');
const g={period:'morning',weather:{kind:'clear'},season:{name:'冬'}};
function fixture(slot){return {garden:{cat:{scene:'study',action:'sleep',changed:slot}},actors:{
  '尊氏':{status:'active',scene:'study',intent:'project',id:'jizo',since:slot,until:slot+2},
  '直义':{status:'active',scene:'study',intent:'project',id:'reading',since:slot,until:slot+2}}};}
const counts={reader:0,painter:0,none:0};
for(let slot=2000000;slot<2000400;slot++){
  const h=fixture(slot),before=JSON.stringify(h),spot=K.studyNapSpot(h,g,slot);
  counts[spot||'none']++;
  assert.equal(K.studyNapSpot(h,g,slot),spot);
  assert.equal(JSON.stringify(h),before);
  assert.equal(K.studyNapSpot(h,g,slot,true),null);
  assert.equal(K.studyNapSpot(h,g,slot+1),null);
  for(const change of [h=>h.invitation={},h=>h.actors['尊氏'].until=slot,h=>h.actors['直义'].intent='join',h=>h.actors['尊氏'].id='rest',h=>h.garden.cat.action='near']){
    const bad=fixture(slot);change(bad);assert.equal(K.studyNapSpot(bad,g,slot),null);
  }
  const sutra=fixture(slot);sutra.actors['直义'].id='sutra';assert.equal(K.studyNapSpot(sutra,g,slot),spot);
  if(spot){h.keepsakes={nap:{since:slot,spot}};const cat={visible:true,action:'sleep',x:0,y:0};assert.equal(K.seat(h,cat),true);assert.equal(cat.x,spot==='reader'?289:465);}
}
assert.ok(counts.reader>0&&counts.painter>0&&counts.none>0);
console.log('shared study cat choices',counts);
