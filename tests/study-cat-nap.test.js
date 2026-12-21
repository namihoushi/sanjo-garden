'use strict';
const assert=require('node:assert/strict');
const Life=require('../life.js'), Env=require('../env.js'), K=require('../keepsakes.js'), M=require('../stage-model.js'), C=require('../companionship.js'), Q=require('../quiet-life.js');
const g={period:'morning',weather:{kind:'clear'},season:{name:'冬'}};
function fixture(slot,id){
  const who=id==='bro'?'尊氏':'直义',other=who==='尊氏'?'直义':'尊氏';
  return {garden:{cat:{scene:'study',action:'sleep',changed:slot}},
    actors:{[who]:{status:'active',scene:'study',intent:'project',id:id==='bro'?'jizo':'reading',since:slot,until:slot+2},
      [other]:{status:'active',scene:'veranda',id:'rest',since:slot,until:slot+1}}};
}
for(const id of ['bro','tada']){
  let yes=0,no=0;
  for(let slot=2000000;slot<2000200;slot++){
    const h=fixture(slot,id),who=id==='bro'?'尊氏':'直义',other=who==='尊氏'?'直义':'尊氏',before=JSON.stringify(h);
    const spot=K.studyNapSpot(h,g,slot);
    assert.equal(JSON.stringify(h),before);
    if(!spot){no++;continue;}
    yes++;assert.equal(spot,id==='bro'?'painter':'reader');
    assert.equal(K.studyNapSpot(h,g,slot,true),null);
    assert.equal(K.studyNapSpot(h,g,slot+1),null);
    assert.equal(K.studyNapSpot(h,{...g,weather:{kind:'rain'}},slot),null);
    assert.equal(K.studyNapSpot(h,{...g,season:{name:'夏'}},slot),null);
    assert.equal(K.studyNapSpot(h,{...g,period:'night'},slot),null);
    for(const mutate of [h=>h.invitation={},h=>h.garden.cat.changed--,h=>h.garden.cat.scene='veranda',h=>h.garden.cat.action='near',
      h=>h.actors[who].status='ended',h=>h.actors[who].intent='rest',h=>h.actors[who].id='rest',h=>h.actors[who].until=slot,
      h=>h.actors[other].scene='study']){
      const bad=fixture(slot,id);mutate(bad);assert.equal(K.studyNapSpot(bad,g,slot),null);
    }
  }
  assert.ok(yes>0&&no>0);
}
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+365*86400000,s={};
const counts={painter:0,reader:0,stayed:0,soloCandidate:0,soloShown:0};
let nap=null;
for(let t=start;t<end;t+=Life.SLOT){
  const now=t+Life.SLOT,n=now/Life.SLOT,g=Env.at(now);
  Life.advance(s,t,now,Env.at);
  const h=s.livingHistory,cat=h.garden.cat,spot=K.studyNapSpot(h,g,n);
  if(spot){
    assert.equal(h.keepsakes.nap.spot,spot);
    const cast=M.layout('study',s);K.seat(h,cast.cat);
    assert.equal(cast.cat.x,spot==='painter'?465:289);
    counts[spot]++;nap={since:n,spot};
  }
  if(nap&&cat.scene==='study'&&cat.action==='sleep'&&cat.changed===nap.since&&n===nap.since+1){
    assert.equal(h.keepsakes.nap.spot,nap.spot);counts.stayed++;
  }
  if(cat.scene==='veranda'&&cat.action==='near'&&cat.changed===n&&h.quiet?.cat?.changed===n&&h.quiet.seats){
    const cast=M.layout('veranda',s);Q.seats(cast,'veranda',g,h.quiet);
    const p=cast.people.find(p=>p.visible&&p.id===h.quiet.cat.id);
    if(p){cast.cat.x=p.x+56;cast.cat.y=p.y+14;counts.soloCandidate++;
      if(C.soloCatCue(s,g,cast.people,cast.cat,now+79000))counts.soloShown++;
    }
  }
}
console.log('365-day cat companionship',counts);
// Natural frequency varies by starting date and seed; both actor branches
// were explicitly covered above. A natural run must reach the new behavior.
assert.ok(counts.painter+counts.reader>0&&counts.stayed>0);
assert.ok(counts.soloShown>0);
