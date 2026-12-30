'use strict';
const assert=require('node:assert/strict'), D=require('../life-depth.js');
let n=0;
const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const slot=2000000,day=Math.floor(slot/96),g={period:'noon',weather:{kind:'clear'}};
function run({scene='veranda',wet=false,away=false,invitation=false,age=2,prior='pounce',choice=wet?.5:.3,keep=.1}={}){
  const other=scene==='veranda'?'study':'veranda';
  const h={seed:'test',actors:{},garden:{cat:{scene,action:prior,changed:slot-age}}};
  if(invitation)h.invitation={};
  const events=[];
  const roll=(s,key)=>key.endsWith(':cat-place'+other)?.9:key.endsWith(':cat-place'+scene)?.1:
    key.endsWith(':cat-act')?choice:key.endsWith(':cat-stretch-after-play')?keep:.99;
  D.daylight(h,g,slot,day,wet,roll,(_h,_g,_s,event)=>events.push(event),away);
  eq(events,[]);eq(h.actors,{});
  return h;
}
for(const scene of ['veranda','study']){
  const other=scene==='veranda'?'study':'veranda';
  const kept=run({scene});
  eq(kept.garden.cat,{scene,action:'stretch',changed:slot});
  eq(kept.depth.catNaps,undefined);
  for(const patch of [{keep:.5},{away:true},{invitation:true},{age:3},{prior:'near'}]){
    eq(run({scene,...patch}).garden.cat,{scene:other,action:'stretch',changed:slot});
  }
  eq(run({scene,age:1}).garden.cat,{scene,action:'pounce',changed:slot-1});
  const nap=run({scene,choice:.1});
  eq(nap.garden.cat,{scene:other,action:'sleep',changed:slot});
  eq(nap.depth.catNaps,[{day,scene:other}]);
  eq(run({scene,choice:.9}).garden.cat,{scene:other,action:'watch',changed:slot});
}
eq(run({scene:'veranda',wet:true}).garden.cat,{scene:'study',action:'stretch',changed:slot});
eq(run({scene:'study',wet:true}).garden.cat,{scene:'study',action:'stretch',changed:slot});
console.log('cat play stretch:',n,'assertions');
