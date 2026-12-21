'use strict';
const assert=require('node:assert/strict');
const K=require('../keepsakes.js'), Life=require('../life.js'), Env=require('../env.js');
const winter={period:'morning',weather:{kind:'rain'},season:{name:'冬'}};
function fixture(slot){return {garden:{cat:{scene:'study',action:'sleep',changed:slot}},actors:{
  '尊氏':{status:'active',scene:'study',intent:'project',id:'jizo',since:slot,until:slot+2},
  '直义':{status:'active',scene:'study',intent:'project',id:'reading',since:slot,until:slot+2}}};}
const counts={};
for(const [kind,season] of [['rain','冬'],['snow','冬'],['cloudy','春'],['clear','夏'],['clear','冬']]){
  const g={...winter,weather:{kind},season:{name:season}},tally={painter:0,reader:0,none:0};
  for(let slot=2000000;slot<2000200;slot++){
    const h=fixture(slot),before=JSON.stringify(h),spot=K.studyNapSpot(h,g,slot);
    tally[spot||'none']++;
    assert.equal(JSON.stringify(h),before);
    assert.equal(K.studyNapSpot(h,g,slot),spot);
    assert.equal(K.studyNapSpot(h,g,slot,true),null);
    assert.equal(K.studyNapSpot(h,g,slot+1),null);
    for(const mutate of [x=>x.invitation={},x=>x.actors['尊氏'].status='ended',x=>x.actors['直义'].intent='join',x=>x.garden.cat.action='near']){
      const bad=fixture(slot);mutate(bad);assert.equal(K.studyNapSpot(bad,g,slot),null);
    }
    if(kind!=='clear'||season==='夏'){
      assert.ok(spot==='painter'||spot==='reader');
      const solo=fixture(slot);solo.actors['尊氏'].scene='veranda';
      assert.equal(K.studyNapSpot(solo,g,slot),null);
    }
  }
  assert.ok(tally.painter>0&&tally.reader>0);
  assert.equal(tally.none>0,kind==='clear'&&season!=='夏');
  counts[kind+season]=tally;
}
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+365*864e5,s={};
const actual={painter:0,reader:0,sun:0,shade:0,held:0,all:0};
let previous;
for(let t=start;t<end;t+=Life.SLOT){
  const now=t+Life.SLOT,slot=now/Life.SLOT,g=Env.at(now);
  Life.advance(s,t,now,Env.at);
  const h=s.livingHistory,cat=h.garden.cat,nap=h.keepsakes?.nap;
  if(previous&&cat.scene==='study'&&cat.action==='sleep'&&cat.changed===previous.since){
    assert.equal(nap.spot,previous.spot);actual.held++;
  }
  previous=undefined;
  if(cat.scene!=='study'||cat.action!=='sleep'||cat.changed!==slot||!['morning','noon','afternoon'].includes(g.period))continue;
  actual.all++;
  previous=nap;
  if(Object.values(h.actors).every(a=>a.status==='active'&&a.scene==='study'&&a.intent==='project'&&['reading','sutra','jizo'].includes(a.id))){
    actual[nap.spot]++;
    const chosen=K.studyNapSpot(h,g,slot);
    if(chosen)assert.equal(nap.spot,chosen);
  }
}
assert.ok(actual.reader>0&&actual.painter>0&&actual.held>0);
console.log('study cat weather fixtures',counts,'365-day dual workers',actual);
