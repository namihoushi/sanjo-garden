'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const h=()=>({garden:{cat:{}},actors:{},household:{},depth:{catSpots:{}}});
const g={period:'noon'};
const roll=(_,salt)=>salt.endsWith('cat-act')?0:salt.endsWith('cat-placeveranda')?.4:.5;
const step=(x,day,offset=0,away=false,wet=false)=>Depth.daylight(x,g,day*96+offset,day,wet,roll,()=>{},away);
const a=h();
a.depth.catSpots.veranda=1000;
step(a,100);
assert.equal(a.garden.cat.scene,'study','undated legacy total is not recent evidence');
assert.equal(a.depth.catSpots.veranda,1000);
assert.deepEqual(a.depth.catNaps,[{day:100,scene:'study'}]);
step(a,100,2);
assert.equal(a.depth.catNaps.length,1);
assert.equal(a.depth.catSpots.study,1);
step(a,101,0,true);
assert.equal(a.depth.catNaps.length,1);
assert.equal(a.depth.catSpots.study,1);
step(a,101,2);
assert.equal(a.depth.catNaps.length,2);
const b=h();
b.depth.catNaps=Array.from({length:5},(_,i)=>({day:95+i,scene:'veranda'}));
step(b,100);
assert.equal(b.garden.cat.scene,'veranda','recent naps can overcome a small random difference');
const c=h();
c.depth.catNaps=[{day:80,scene:'veranda'},{day:99,scene:'pines'},{day:120,scene:'veranda'},null];
step(c,100);
assert.equal(c.garden.cat.scene,'study');
assert.deepEqual(c.depth.catNaps,[{day:100,scene:'study'}]);
const e=h();
e.depth.catNaps=Array.from({length:14},(_,i)=>({day:86+i,scene:'robata'}));
step(e,100);
assert.notEqual(e.garden.cat.scene,'robata','cold unused hearth is not a candidate');
assert.equal(e.depth.catNaps.length,14);
const f=h();
f.depth.catNaps=Array.from({length:5},(_,i)=>({day:95+i,scene:'veranda'}));
Depth.daylight(f,g,100*96,100,false,(_,salt)=>salt.endsWith('cat-act')?0:salt.endsWith('cat-placeveranda')?0:.99,()=>{});
assert.equal(f.garden.cat.scene,'study','habit never forces a location');
const sim=(x,start,end)=>{for(let day=start;day<end;day++)for(let n=0;n<4;n++)step(x,day,n*2,day%7===0);return x;};
const continuous=sim(h(),100,190);
const split=sim(JSON.parse(JSON.stringify(sim(h(),100,145))),145,190);
assert.deepEqual(split,continuous);
assert.ok(continuous.depth.catNaps.length<=14);
console.log('cat nap habits ok');

 // Waking is an optional transition from real sleep, not a new nap or a
 // forced visit to the brothers. Stretching lasts one slot, then normal choice.
const wakeRoll=(chance=.1,act=.99)=>(_,salt)=>salt.endsWith('cat-waking-stretch')?chance:salt.endsWith('cat-act')?act:salt.endsWith('cat-placeveranda')?.1:.9;
const wake=(x,slot,away=false,chance=.1,act=.99)=>Depth.daylight(x,g,slot,100,false,wakeRoll(chance,act),()=>{},away);
const nap=(scene='veranda',changed=9600)=>{const x=h();x.garden.cat={scene,action:'sleep',changed};x.depth.catNaps=[{day:100,scene}];x.depth.catRestDay=100;x.depth.catSpots[scene]=1;return x;};
const w=nap();
wake(w,9601);
assert.equal(w.garden.cat.action,'sleep');
wake(w,9602);
assert.deepEqual(w.garden.cat,{scene:'veranda',action:'stretch',changed:9602});
assert.deepEqual(w.depth.catNaps,[{day:100,scene:'veranda'}]);
assert.equal(w.depth.catSpots.veranda,1);
assert.deepEqual(w.actors,{});
const reload=JSON.parse(JSON.stringify(w));
wake(w,9602);
assert.equal(w.garden.cat.action,'stretch','same slot cannot advance');
wake(w,9603);wake(reload,9603);
assert.deepEqual(w,reload);
assert.deepEqual(w.garden.cat,{scene:'study',action:'watch',changed:9603});
const skip=nap();wake(skip,9602,false,.9);
assert.equal(skip.garden.cat.scene,'study');
assert.equal(skip.garden.cat.action,'watch');
const continueSleep=nap();wake(continueSleep,9602,false,.1,0);
assert.equal(continueSleep.garden.cat.action,'sleep');
assert.equal(continueSleep.garden.cat.scene,'study');
const away=nap();wake(away,9602,true);
assert.equal(away.garden.cat.scene,'study');
assert.equal(away.garden.cat.action,'watch');
const cold=nap('robata');wake(cold,9602);
assert.equal(cold.garden.cat.scene,'study');
assert.equal(cold.garden.cat.action,'watch');
const stale=nap('veranda',9500);wake(stale,9602);
assert.equal(stale.garden.cat.action,'watch');
const legacy=nap();delete legacy.garden.cat.changed;wake(legacy,9602);
assert.equal(legacy.garden.cat.action,'watch');
const other=nap();other.garden.cat.action='watch';wake(other,9602);
assert.equal(other.garden.cat.action,'watch');
console.log('cat waking transitions ok');

 // A dry veranda permits a short watch/pounce sequence, without replacing
 // a choice to sleep, stretch or join a person; no invented past activity.
const leaf=(action='watch',scene='veranda',changed=9600)=>{
  const x=h();x.garden.cat={scene,action,changed};return x;
};
const leafStep=(x,slot=9602,{chance=.1,act=.99,wet=false,away=false}={})=>
  Depth.daylight(x,g,slot,100,wet,(_,salt)=>salt.endsWith('cat-leaf-sequence')?chance:
    salt.endsWith('cat-act')?act:salt.endsWith('cat-placeveranda')?.1:.9,()=>{},away);
const leafCat=leaf();
leafStep(leafCat,9601);
assert.equal(leafCat.garden.cat.action,'watch');
leafStep(leafCat);
assert.deepEqual(leafCat.garden.cat,{scene:'veranda',action:'pounce',changed:9602});
assert.deepEqual(leafCat.depth.catSpots,{});
assert.deepEqual(leafCat.actors,{});
const leafReload=JSON.parse(JSON.stringify(leafCat));
leafStep(leafCat,9602);
assert.equal(leafCat.garden.cat.action,'pounce');
leafStep(leafCat,9604);leafStep(leafReload,9604);
assert.deepEqual(leafCat,leafReload);
assert.deepEqual(leafCat.garden.cat,{scene:'veranda',action:'watch',changed:9604});
for(const opts of [{chance:.9},{wet:true},{away:true}]){
  const x=leaf();leafStep(x,9602,opts);
  assert.equal(x.garden.cat.scene,'study');assert.equal(x.garden.cat.action,'watch');
}
for(const x of [leaf('watch','study'),leaf('watch','veranda',9500),leaf('sleep')]){
  leafStep(x,9602,{chance:.1}); 
  if(x.garden.cat.action==='stretch')continue; // existing waking transition remains authoritative
  assert.equal(x.garden.cat.scene,'study');assert.equal(x.garden.cat.action,'watch');
}
const oldLeaf=leaf();delete oldLeaf.garden.cat.changed;leafStep(oldLeaf);
assert.equal(oldLeaf.garden.cat.scene,'study');
const sleepLeaf=leaf();leafStep(sleepLeaf,9602,{act:0});
assert.equal(sleepLeaf.garden.cat.action,'sleep');
assert.equal(sleepLeaf.garden.cat.scene,'study');
const stretchLeaf=leaf();leafStep(stretchLeaf,9602,{act:.3});
assert.equal(stretchLeaf.garden.cat.action,'stretch');
assert.equal(stretchLeaf.garden.cat.scene,'study');
const nearLeaf=leaf();nearLeaf.actors={'尊氏':{scene:'study',status:'active'}};
leafStep(nearLeaf);assert.equal(nearLeaf.garden.cat.action,'near');
assert.equal(nearLeaf.garden.cat.scene,'study');
console.log('cat leaf sequence ok');

 // A cat may curl up again after stretching, without a person's presence.
 // The chosen action remains sleep; the actual spot enters the normal dated
 // nap record, not a fabricated extra nap or a cold hearth.
const stretched=(scene='veranda',changed=9600)=>{
  const x=h();x.garden.cat={scene,action:'stretch',changed};return x;
};
const settleStep=(x,slot=9601,{chance=.1,act=0,wet=false,away=false}={})=>
  Depth.daylight(x,g,slot,100,wet,(_,salt)=>salt.endsWith('cat-settle-after-stretch')?chance:
    salt.endsWith('cat-act')?act:salt.endsWith('cat-placeveranda')?.1:.9,()=>{},away);
const curled=stretched();
settleStep(curled,9600);
assert.equal(curled.garden.cat.action,'stretch');
settleStep(curled);
assert.deepEqual(curled.garden.cat,{scene:'veranda',action:'sleep',changed:9601});
assert.deepEqual(curled.depth.catNaps,[{day:100,scene:'veranda'}]);
assert.equal(curled.household.catSpot,'veranda');
assert.equal(curled.depth.catSpots.veranda,1);
assert.deepEqual(curled.actors,{});
settleStep(curled);
assert.equal(curled.depth.catSpots.veranda,1);
const resumed=stretched(), resumedReload=JSON.parse(JSON.stringify(resumed));
settleStep(resumed);settleStep(resumedReload);
assert.deepEqual(resumed,resumedReload);
for(const chance of [.5499,.55,.99]){
  const x=stretched();settleStep(x,9601,{chance});
  assert.equal(x.garden.cat.scene,chance<.55?'veranda':'study');
  assert.equal(x.garden.cat.action,'sleep');
}
const rainy=stretched();settleStep(rainy,9601,{wet:true});
assert.equal(rainy.garden.cat.scene,'veranda');
const hearth=stretched('robata');hearth.actors={'尊氏':{scene:'robata',status:'active'}};
settleStep(hearth);assert.equal(hearth.garden.cat.scene,'robata');
const coldHearth=stretched('robata');settleStep(coldHearth);
assert.equal(coldHearth.garden.cat.scene,'study');
const awayStretch=stretched();settleStep(awayStretch,9601,{away:true});
assert.equal(awayStretch.garden.cat.scene,'study');
assert.equal(awayStretch.depth.catNaps,undefined);
const earlierNap=stretched();earlierNap.depth.catRestDay=100;
earlierNap.depth.catNaps=[{day:100,scene:'study'}];earlierNap.depth.catSpots.study=1;
settleStep(earlierNap);
assert.equal(earlierNap.garden.cat.scene,'veranda');
assert.deepEqual(earlierNap.depth.catNaps,[{day:100,scene:'study'}]);
assert.deepEqual(earlierNap.depth.catSpots,{study:1});
for(const x of [stretched('veranda',9599),stretched('pines'),stretched('veranda',9602)]){
  const future=x.garden.cat.changed>9601;
  settleStep(x);
  assert.equal(x.garden.cat.scene,future?'veranda':'study');
  assert.equal(x.garden.cat.action,future?'stretch':'sleep');
}
const legacyStretch=stretched();delete legacyStretch.garden.cat.changed;
settleStep(legacyStretch);assert.equal(legacyStretch.garden.cat.scene,'study');
for(const [act,expected] of [[.3,'stretch'],[.6,'pounce'],[.99,'watch']]){
  const x=stretched();settleStep(x,9601,{act});
  assert.equal(x.garden.cat.scene,'study');
  assert.equal(x.garden.cat.action,expected);
}
const nearStretch=stretched();nearStretch.actors={'直义':{scene:'study',status:'active'}};
settleStep(nearStretch,9601,{act:.99});assert.equal(nearStretch.garden.cat.scene,'study');
assert.equal(nearStretch.garden.cat.action,'near');
console.log('cat settling after stretch ok');

 // The cat may also simply sit and look around after stretching. The
 // choice is optional and must not record a nap or require companionship.
const watchStep=(x,slot=9601,{chance=.1,act=.99,wet=false,away=false}={})=>
  Depth.daylight(x,g,slot,100,wet,(_,salt)=>salt.endsWith('cat-watch-after-stretch')?chance:
    salt.endsWith('cat-act')?act:salt.endsWith('cat-placeveranda')?.1:.9,()=>{},away);
const watching=stretched();
watchStep(watching,9600);
assert.equal(watching.garden.cat.action,'stretch');
const saved=JSON.parse(JSON.stringify(watching));
watchStep(watching);watchStep(saved);
assert.deepEqual(watching,saved);
assert.deepEqual(watching.garden.cat,{scene:'veranda',action:'watch',changed:9601});
assert.equal(watching.depth.catNaps,undefined);
assert.deepEqual(watching.depth.catSpots,{});
assert.deepEqual(watching.actors,{});
assert.deepEqual(watching.household,{});
const still=JSON.stringify(watching);
watchStep(watching,9602);
assert.equal(JSON.stringify(watching),still,'watch retains its ordinary two-slot duration');
for(const chance of [0,.4999,.5,.99]){
  const x=stretched();watchStep(x,9601,{chance});
  assert.equal(x.garden.cat.scene,chance<.5?'veranda':'study');
  assert.equal(x.garden.cat.action,'watch');
}
for(const opts of [{wet:true},{away:true}]){
  const x=stretched();watchStep(x,9601,opts);
  assert.equal(x.garden.cat.scene,opts.away?'study':'veranda');
  assert.equal(x.garden.cat.action,'watch');
}
const warmWatch=stretched('robata');
warmWatch.actors={'尊氏':{scene:'robata',status:'active'}};
// Choose study and watch, while hearth remains available.
Depth.daylight(warmWatch,g,9601,100,false,(_,salt)=>salt.endsWith('cat-watch-after-stretch')?.1:
 salt.endsWith('cat-act')?.99:salt.endsWith('cat-placestudy')?.99:0,()=>{});
assert.equal(warmWatch.garden.cat.scene,'robata');
assert.equal(warmWatch.garden.cat.action,'watch');
for(const x of [stretched('robata'),stretched('pines'),stretched('veranda',9599)]){
  watchStep(x);assert.equal(x.garden.cat.scene,'study');assert.equal(x.garden.cat.action,'watch');
}
const oldWatch=stretched();delete oldWatch.garden.cat.changed;
watchStep(oldWatch);assert.equal(oldWatch.garden.cat.scene,'study');
const nearWatch=stretched();nearWatch.actors={'直义':{scene:'study',status:'active'}};
watchStep(nearWatch);assert.equal(nearWatch.garden.cat.action,'near');
assert.equal(nearWatch.garden.cat.scene,'study');
console.log('cat watching after stretch ok');

  // A real one-slot visit to an active reader can end in a floor nap.
  const Keepsakes=require('../keepsakes.js');
  function readerVisit(){
    const x=h();
    x.garden.cat={scene:'study',action:'near',changed:9600};
    x.quiet={cat:{id:'tada',scene:'study',changed:9600}};
    x.actors={'直义':{id:'reading',scene:'study',status:'active',intent:'project',since:9600,until:9602}};
    return x;
  }
  const doze=(x,{chance=.1,away=false,slot=9601,wet=false}={})=>
    Depth.daylight(x,g,slot,100,wet,(_,salt)=>salt.endsWith('cat-reader-doze')?chance:.9,()=>{},away);
  const readerCat=readerVisit(), beforeReader=JSON.parse(JSON.stringify(readerCat.actors));
  doze(readerCat);
  assert.deepEqual(readerCat.garden.cat,{scene:'study',action:'sleep',changed:9601});
  assert.deepEqual(readerCat.keepsakes.nap,{since:9601,spot:'reader'});
  assert.deepEqual(readerCat.depth.catNaps,[{day:100,scene:'study'}]);
  assert.deepEqual(readerCat.actors,beforeReader);
  assert.equal(readerCat.depth.catSpots.study,1);
  const floor={visible:true,action:'sleep',x:530,y:381};
  assert.equal(Keepsakes.seat(readerCat,floor),true);
  assert.deepEqual([floor.x,floor.y],[289,409]);
  doze(readerCat);
  assert.equal(readerCat.depth.catSpots.study,1);
  delete readerCat.actors['直义'];
  doze(readerCat,{slot:9602});
  assert.deepEqual(readerCat.keepsakes.nap,{since:9601,spot:'reader'});
  assert.equal(readerCat.garden.cat.action,'sleep');
  const reloaded=readerVisit(), copy=JSON.parse(JSON.stringify(reloaded));
  doze(reloaded);doze(copy);assert.deepEqual(reloaded,copy);
  for(const change of [
    x=>{x.quiet.cat.id='bro'},x=>{x.quiet.cat.changed=9599},
    x=>{delete x.quiet},x=>{x.actors['直义'].until=9601},
    x=>{x.actors['直义'].scene='veranda'},x=>{x.actors['直义'].id='sutra'},
    x=>{x.actors['直义'].status='interrupted'},x=>{x.invitation={}},
    x=>{x.garden.cat.changed=9601},x=>{x.garden.cat.scene='veranda'}
  ]){
    const x=readerVisit();change(x);doze(x);
    assert.equal(x.garden.cat.action,'near');
    assert.equal(x.keepsakes,undefined);
  }
  for(const opts of [{chance:.30},{chance:.99},{away:true},{slot:9600}]){
    const x=readerVisit();doze(x,opts);assert.equal(x.garden.cat.action,'near');
    assert.equal(x.keepsakes,undefined);
  }
  const rainReader=readerVisit();doze(rainReader,{wet:true});
  assert.equal(rainReader.keepsakes.nap.spot,'reader');
  const priorNap=readerVisit();priorNap.depth.catRestDay=100;
  priorNap.depth.catNaps=[{day:100,scene:'veranda'}];priorNap.depth.catSpots.veranda=1;
  doze(priorNap);
  assert.deepEqual(priorNap.depth.catNaps,[{day:100,scene:'veranda'}]);
  assert.deepEqual(priorNap.depth.catSpots,{veranda:1});
  console.log('cat reader visit to nap ok');
