'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js');
function fixture({stage='building',period='afternoon',weather='clear',wet=false,away=false,slot=100,age=2,changed,previous='watch',scene='veranda',chance=.1,act=.9,invitation=false,people=false,leaf=.1}={}){
 const bird=stage===null?undefined:{stage,day:1};
 const h={seed:'test',garden:{bird,cat:{scene,action:previous,changed:changed??slot-age}},actors:people?{'尊氏':{scene:'veranda',status:'active',id:'tea'}}:{},depth:{catRestDay:1,catNaps:[{day:1,scene:'study'}],catSpots:{study:1}},household:{catSpot:'study'},invitation:invitation?{}:null};
 const before=JSON.stringify([h.actors,h.garden.bird,h.depth.catNaps,h.depth.catSpots,h.household]),entries=[];
 const roll=(slot,salt)=>salt.endsWith('cat-placestudy')?.9:salt.endsWith('cat-placeveranda')?.1:salt.endsWith('cat-act')?act:salt.endsWith('cat-veranda-bird-watch')?chance:salt.endsWith('cat-leaf-sequence')?leaf:.99;
 D.daylight(h,{period,weather:weather===null?undefined:{kind:weather}},slot,1,wet,roll,(...args)=>entries.push(args),away);
 assert.equal(JSON.stringify([h.actors,h.garden.bird,h.depth.catNaps,h.depth.catSpots,h.household]),before);
 assert.equal(entries.length,0);
 return h.garden.cat;
}
for(const stage of ['building','nesting'])for(const people of [false,true]){
 assert.deepEqual(fixture({stage,people}),{scene:'veranda',action:'watch',changed:100});
}
assert.deepEqual(fixture({slot:102,period:'morning'}),{scene:'veranda',action:'watch',changed:102});
assert.deepEqual(fixture({slot:102}),{scene:'veranda',action:'pounce',changed:102});
for(const opts of [{stage:'away'},{stage:'empty'},{stage:null},{weather:null},{weather:'rain'},{chance:.35},{invitation:true},{act:.55}]){
 assert.deepEqual(fixture(opts),{scene:'veranda',action:'pounce',changed:100},JSON.stringify(opts));
}
for(const opts of [{wet:true},{away:true},{age:3},{changed:-2},{scene:'study'}]){
 assert.deepEqual(fixture(opts),{scene:'study',action:'watch',changed:100},JSON.stringify(opts));
}
assert.deepEqual(fixture({age:1}),{scene:'veranda',action:'watch',changed:99});
assert.deepEqual(fixture({previous:'pounce'}),{scene:'veranda',action:'watch',changed:100});
assert.deepEqual(fixture({act:0}),{scene:'study',action:'sleep',changed:100});
assert.deepEqual(fixture({act:.3}),{scene:'study',action:'stretch',changed:100});
assert.deepEqual(fixture({chance:.35,leaf:.9}),{scene:'study',action:'watch',changed:100});
console.log('cat: existing bird movement can sustain independent watching');
