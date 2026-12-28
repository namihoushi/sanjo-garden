'use strict';
const assert=require('node:assert/strict');
const depth=require('../life-depth.js');
const slot=100;
function run({scene='study',wet=false,away=false,invite=false,changed=98,action='near',pick=.99,stay=.1,person=false}={}){
 const h={seed:'test',garden:{cat:{scene,action,changed},bird:{stage:'away'}},actors:person?{'直义':{scene,status:'active',id:'rest',intent:'rest',since:90,until:110}}:{},invitation:invite?{}:null};
 const other=scene==='study'?'veranda':'study';
 const g={period:'afternoon',weather:{kind:wet?'rain':'clear'}};
 const roll=(_,salt)=>{
  if(salt.endsWith('cat-place'+other))return .99;
  if(salt.endsWith('cat-place'+scene))return 0;
  if(salt.endsWith('cat-act'))return pick;
  if(salt.endsWith('cat-watch-after-visit'))return stay;
  return .99;
 };
 const before=JSON.stringify(h.actors), events=[];
 depth.daylight(h,g,slot,1,wet,roll,(_,__,___,row)=>events.push(row),away);
 assert.equal(JSON.stringify(h.actors),before);
 assert.equal(events.length,0);
 return h.garden.cat;
}
for(const scene of ['study','veranda'])for(const person of [false,true]){
 const other=scene==='study'?'veranda':'study';
 assert.deepEqual(run({scene,person}),{scene,action:'watch',changed:slot});
 assert.deepEqual(run({scene,person,stay:.5}),{scene:other,action:'watch',changed:slot});
 assert.equal(run({scene,person,away:true}).scene,other);
 assert.equal(run({scene,person,invite:true}).scene,other);
 assert.equal(run({scene,person,changed:97}).scene,other);
 assert.equal(run({scene,person,changed:99}).changed,99);
 assert.equal(run({scene,person,action:'watch'}).scene,other);
 assert.equal(run({scene,person,pick:.35}).action,'stretch');
 assert.equal(run({scene,person,pick:.35}).scene,other);
}
assert.equal(run({scene:'veranda',wet:true}).scene,'study');
assert.equal(run({scene:'study',wet:true}).scene,'study');
assert.equal(run({scene:'study',changed:null}).scene,'veranda');
assert.equal(run({scene:'study',changed:98.5}).changed,98.5);
console.log('cat stays to watch: independent action, no new visit, weather and time gates');
