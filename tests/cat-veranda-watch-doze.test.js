'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js');
function fixture({wet=false,away=false,changed=98,previous='watch',chance=.1,act=0,invitation=false,already=false,people=false}={}){
 const h={seed:'test',garden:{cat:{scene:'veranda',action:previous,changed}},actors:people?{'尊氏':{scene:'veranda',status:'active',id:'tea'}}:{},depth:already?{catRestDay:1,catNaps:[{day:1,scene:'study'}]}:{},household:{},invitation:invitation?{}:null};
 const before=JSON.stringify(h.actors), entries=[];
 const roll=(slot,salt)=>salt.endsWith('cat-placestudy')?.9:salt.endsWith('cat-placeveranda')?.1:salt.endsWith('cat-act')?act:salt.endsWith('cat-veranda-watch-doze')?chance:.99;
 D.daylight(h,{period:'afternoon'},100,1,wet,roll,(...args)=>entries.push(args),away);
 assert.equal(JSON.stringify(h.actors),before);
 assert.equal(entries.length,0);
 return h;
}
for(const people of [false,true]){
 const h=fixture({people});
 assert.deepEqual(h.garden.cat,{scene:'veranda',action:'sleep',changed:100});
 assert.deepEqual(h.depth.catNaps,[{day:1,scene:'veranda'}]);
 assert.equal(h.depth.catSpots.veranda,1);
 assert.equal(h.household.catSpot,'veranda');
}
for(const opts of [{wet:true},{away:true},{changed:97},{changed:-2},{chance:.45},{invitation:true},{previous:'near'}]){
 const h=fixture(opts);
 assert.equal(h.garden.cat.scene,'study',JSON.stringify(opts));
 assert.equal(h.garden.cat.action,'sleep');
 if(opts.away)assert.equal(h.depth.catNaps,undefined);
 else assert.deepEqual(h.depth.catNaps,[{day:1,scene:'study'}]);
}
const active=fixture({act:.9});assert.equal(active.garden.cat.scene,'study');assert.equal(active.garden.cat.action,'watch');
const same=fixture({already:true});assert.equal(same.garden.cat.scene,'veranda');assert.deepEqual(same.depth.catNaps,[{day:1,scene:'study'}]);assert.equal(same.depth.catSpots.veranda,undefined);
console.log('cat: autonomous watch-to-nap continuity');
