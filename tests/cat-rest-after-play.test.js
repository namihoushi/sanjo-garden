'use strict';
const assert=require('node:assert/strict');
const depth=require('../life-depth.js');
const slot=100, day=1;
function run({scene='veranda',wet=false,away=false,invite=false,changed=98,action='pounce',pick=.05,stay=.1,repeat=false,person=false}={}){
 const h={seed:'test',garden:{cat:{scene,action,changed},bird:{stage:'away'}},actors:person?{'直义':{scene:'veranda',status:'active',id:'rest',intent:'rest',since:90,until:110}}:{},invitation:invite?{}:null,household:{}};
 const g={period:'afternoon',weather:{kind:wet?'rain':'clear'}};
 const roll=(_,salt)=>{
  if(salt.endsWith('cat-placestudy'))return .99;
  if(salt.endsWith('cat-placeveranda'))return 0;
  if(salt.endsWith('cat-act'))return pick;
  if(salt.endsWith('cat-rest-after-play'))return stay;
  return .99;
 };
 const before=JSON.stringify(h.actors), events=[];
 depth.daylight(h,g,slot,day,wet,roll,(_,__,___,row)=>events.push(row),away);
 if(repeat)depth.daylight(h,g,slot,day,wet,roll,(_,__,___,row)=>events.push(row),away);
 assert.equal(JSON.stringify(h.actors),before);
 assert.deepEqual(events,[]);
 return h;
}
for(const person of [false,true]){
 const h=run({person,repeat:true});
 assert.deepEqual(h.garden.cat,{scene:'veranda',action:'sleep',changed:slot});
 assert.deepEqual(h.depth.catNaps,[{day,scene:'veranda'}]);
 assert.equal(h.depth.catSpots.veranda,1);
 assert.equal(h.household.catSpot,'veranda');
 assert.equal(h.depth.catRestDay,day);
}
for(const opts of [{stay:.5},{wet:true},{away:true},{invite:true},{changed:97},{changed:null},{changed:-1},{scene:'study'}]){
 const h=run(opts);
 assert.deepEqual(h.garden.cat,{scene:'study',action:'sleep',changed:slot});
 if(!opts.away)assert.deepEqual(h.depth.catNaps,[{day,scene:'study'}]);
 else assert.equal(h.depth.catNaps,undefined);
}
for(const changed of [99,98.5])assert.equal(run({changed}).garden.cat.changed,changed);
for(const [pick,action] of [[.35,'stretch'],[.65,'pounce'],[.95,'watch']]){
 const h=run({pick});
 assert.deepEqual(h.garden.cat,{scene:'study',action,changed:slot});
 assert.equal(h.depth.catNaps,undefined);
}
console.log('cat rests after playing: autonomous sleep, valid scene, normal nap accounting');
