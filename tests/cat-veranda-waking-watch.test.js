'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js');
function fixture({wet=false,away=false,changed=98,previous='sleep',scene='veranda',chance=.1,stretch=.9,act=.9,invitation=false,people=false}={}){
 const h={seed:'test',garden:{cat:{scene,action:previous,changed}},actors:people?{'尊氏':{scene:'veranda',status:'active',id:'tea'}}:{},depth:{catRestDay:1,catNaps:[{day:1,scene:'veranda'}],catSpots:{veranda:1}},household:{catSpot:'veranda'},invitation:invitation?{}:null};
 const before=JSON.stringify(h.actors), entries=[];
 const roll=(slot,salt)=>salt.endsWith('cat-placestudy')?.9:salt.endsWith('cat-placeveranda')?.1:salt.endsWith('cat-act')?act:salt.endsWith('cat-waking-stretch')?stretch:salt.endsWith('cat-veranda-waking-watch')?chance:.99;
 D.daylight(h,{period:'afternoon'},100,1,wet,roll,(...args)=>entries.push(args),away);
 assert.equal(JSON.stringify(h.actors),before);
 assert.equal(entries.length,0);
 assert.deepEqual(h.depth.catNaps,[{day:1,scene:'veranda'}]);
 assert.deepEqual(h.depth.catSpots,{veranda:1});
 assert.equal(h.household.catSpot,'veranda');
 return h.garden.cat;
}
for(const people of [false,true]) assert.deepEqual(fixture({people}),{scene:'veranda',action:'watch',changed:100});
for(const opts of [{wet:true},{away:true},{changed:97},{changed:-2},{changed:97.5},{chance:.5},{invitation:true},{previous:'near'},{scene:'study'}]){
 assert.deepEqual(fixture(opts),{scene:'study',action:'watch',changed:100},JSON.stringify(opts));
}
assert.deepEqual(fixture({stretch:.1}),{scene:'veranda',action:'stretch',changed:100});
assert.deepEqual(fixture({act:.55}),{scene:'study',action:'pounce',changed:100});
assert.deepEqual(fixture({act:0}),{scene:'study',action:'sleep',changed:100});
assert.deepEqual(fixture({changed:99}),{scene:'veranda',action:'sleep',changed:99});
console.log('cat: autonomous wake-to-watch continuity');
