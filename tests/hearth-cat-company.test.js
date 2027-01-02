'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js');
let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++;}
function trial({action='watch',age=1,draw=.24,warm=true,person='尊氏',wet=false,away=false,invite=false,expired=false,boundary=false,future=false,inactive=false,wrong=false,next=0,prior=false,preferHearth=false,arrival=.99,doze=.99,place='robata'}={}){
 const slot=102,day=1;
 const actor={id:wrong?'rest':'hearth',scene:warm?'robata':'pines',status:inactive?'ended':'active',since:future?102:100,until:expired?101:boundary?102:104};
 const h={seed:'hearth',actors:{[person]:actor},garden:{cat:{scene:place,action,changed:slot-age}},household:{},depth:prior?{catRestDay:day,catNaps:[{day,scene:'study'}],catSpots:{study:1}}:{},quiet:{cat:{id:'bro',scene:'robata',changed:slot-age}}};
 if(invite)h.invitation={id:'test'};
 const actors=JSON.stringify(h.actors),quiet=JSON.stringify(h.quiet),entries=[];
 const roll=(_slot,salt)=>salt.endsWith('cat-placestudy')?.95:salt.endsWith('cat-placeveranda')?.1:salt.endsWith('cat-placerobata')?(preferHearth?.99:.05):salt.endsWith('cat-act')?next:salt.endsWith('cat-hearth-arrival-company')?arrival:salt.endsWith('cat-hearth-early-doze')?doze:salt.endsWith('cat-hearth-approach')||salt.endsWith('cat-hearth-nap-after-visit')?draw:.99;
 D.daylight(h,{period:'noon',weather:{kind:wet?'rain':'clear'}},slot,day,wet,roll,(_h,_g,_s,e)=>entries.push(e),away);
 eq(JSON.stringify(h.actors),actors);eq(JSON.stringify(h.quiet),quiet);eq(h.keepsakes,undefined);eq(entries.length,0);
 return h;
}
for(const person of ['尊氏','直义'])for(const wet of [false,true]){
 const a=trial({person,wet});eq(a.garden.cat,{scene:'robata',action:'near',changed:102});eq(a.depth.catNaps,undefined);
 const b=trial({person,wet,action:'near',age:2,draw:.49});eq(b.garden.cat,{scene:'robata',action:'sleep',changed:102});eq(b.depth.catNaps,[{day:1,scene:'robata'}]);eq(b.depth.catSpots,{robata:1});eq(b.household.catSpot,'robata');
}
for(const opts of [{draw:.25},{warm:false},{away:true},{invite:true},{expired:true},{wrong:true}]){
 const a=trial(opts);eq(a.garden.cat,{scene:'robata',action:'watch',changed:101});
}
for(const opts of [{draw:.5},{warm:false},{away:true},{invite:true},{expired:true},{wrong:true},{age:3}]){
 const b=trial({action:'near',age:2,draw:.49,...opts});eq(b.garden.cat.scene,'study');eq(b.garden.cat.action,'sleep');
}
const early=trial({action:'near',age:1});eq(early.garden.cat.action,'near');eq(early.garden.cat.changed,101);
const stretch=trial({action:'near',age:2,next:.3});eq(stretch.garden.cat.action,'stretch');eq(stretch.garden.cat.scene,'study');
const prior=trial({action:'near',age:2,prior:true});eq(prior.garden.cat.scene,'robata');eq(prior.depth.catNaps,[{day:1,scene:'study'}]);eq(prior.depth.catSpots,{study:1});
// Short hearth sessions need not overlap a whole previous watch or visit.
for(const person of ['尊氏','直义'])for(const wet of [false,true]){
 const a=trial({person,wet,place:'study',age:2,preferHearth:true,next:.6,arrival:.249});
 eq(a.garden.cat,{scene:'robata',action:'near',changed:102});
 const b=trial({person,wet,action:'near',age:1,doze:.299});
 eq(b.garden.cat,{scene:'robata',action:'sleep',changed:102});
 eq(b.depth.catNaps,[{day:1,scene:'robata'}]);eq(b.depth.catSpots,{robata:1});
}
for(const opts of [{arrival:.25},{invite:true},{away:true},{expired:true},{wrong:true}]){
 const a=trial({place:'study',age:2,preferHearth:true,next:.6,arrival:.249,...opts});
 eq(a.garden.cat,{scene:'robata',action:'watch',changed:102});
}
for(const opts of [{doze:.30},{invite:true},{away:true},{expired:true},{wrong:true},{warm:false}]){
 const b=trial({action:'near',age:1,doze:.299,...opts});
 eq(b.garden.cat,{scene:'robata',action:'near',changed:101});
}
const earlyPrior=trial({action:'near',age:1,doze:0,prior:true});
eq(earlyPrior.depth.catNaps,[{day:1,scene:'study'}]);eq(earlyPrior.depth.catSpots,{study:1});
// Production daylight runs before actor settlement: the closing boundary is warm.
for(const person of ['尊氏','直义'])for(const wet of [false,true]){
 eq(trial({person,wet,boundary:true}).garden.cat.action,'near');
 eq(trial({person,wet,boundary:true,place:'study',age:2,preferHearth:true,next:.6,arrival:.249}).garden.cat.action,'near');
 eq(trial({person,wet,boundary:true,action:'near',age:1,doze:.299}).garden.cat.action,'sleep');
 eq(trial({person,wet,boundary:true,action:'near',age:2}).garden.cat.scene,'robata');
}
for(const opt of [{future:true},{inactive:true},{expired:true},{boundary:true,invite:true},{boundary:true,away:true}]){
 for(const situation of [{},{place:'study',age:2,preferHearth:true,next:.6},{action:'near',age:1},{action:'near',age:2}]){
  const a=trial({...situation,...opt,draw:0,arrival:0,doze:0});
  const b=trial({...situation,...opt,draw:.99,arrival:.99,doze:.99});
  eq(a.garden.cat,b.garden.cat);
 }
}
console.log('hearth-cat-company: '+checks+' assertions');
