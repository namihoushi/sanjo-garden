'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js');
let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++;}
function trial({place='veranda',wet=false,away=false,invitation=false,draw=.49,action=0,age=2,withPerson=false,prior=false}={}){
  const slot=102,day=1,other=place==='veranda'?'study':'veranda';
  const h={seed:'cat',actors:{'尊氏':{scene:withPerson?place:'pines',status:'active',id:'rest',intent:'rest',since:100,until:103},'直义':{scene:'stream',status:'active',id:'stream',since:100,until:103}},garden:{cat:{scene:place,action:'near',changed:slot-age}},household:{},depth:prior?{catRestDay:day,catNaps:[{day,scene:other}],catSpots:{[other]:1}}:{},quiet:{cat:{id:'bro',scene:place,changed:slot-age}}};
  if(invitation)h.invitation={id:'test'};
  const actors=JSON.stringify(h.actors),visit=JSON.stringify(h.quiet),entries=[];
  const roll=(_slot,salt)=>salt.endsWith('cat-place'+other)?.9:salt.endsWith('cat-place'+place)?.1:salt.endsWith('cat-act')?action:salt.endsWith('cat-nap-after-visit')?draw:.99;
  D.daylight(h,{period:'noon',weather:{kind:wet?'rain':'clear'}},slot,day,wet,roll,(_h,_g,_s,e)=>entries.push(e),away);
  eq(JSON.stringify(h.actors),actors);eq(JSON.stringify(h.quiet),visit);eq(h.keepsakes,undefined);eq(entries.length,0);
  return h;
}
for(const place of ['study','veranda']){
  const other=place==='study'?'veranda':'study';
  for(const withPerson of [false,true]){
    const h=trial({place,withPerson});eq(h.garden.cat,{scene:place,action:'sleep',changed:102});eq(h.depth.catNaps,[{day:1,scene:place}]);eq(h.depth.catSpots,{[place]:1});eq(h.household.catSpot,place);
  }
  for(const opts of [{draw:.5},{invitation:true},{away:true},{age:3}]){
    const h=trial({place,...opts});eq(h.garden.cat.scene,other);eq(h.garden.cat.action,'sleep');
    if(opts.away)eq(h.depth.catNaps,undefined);
  }
  const early=trial({place,age:1});eq(early.garden.cat,{scene:place,action:'near',changed:101});eq(early.depth.catNaps,undefined);
  const stretch=trial({place,action:.3});eq(stretch.garden.cat.action,'stretch');eq(stretch.garden.cat.scene,other);
  const prior=trial({place,prior:true});eq(prior.garden.cat.scene,place);eq(prior.depth.catNaps,[{day:1,scene:other}]);eq(prior.depth.catSpots,{[other]:1});
}
eq(trial({place:'veranda',wet:true}).garden.cat.scene,'study');
eq(trial({place:'study',wet:true}).garden.cat.scene,'study');
console.log('cat-nap-after-visit: '+checks+' assertions');
