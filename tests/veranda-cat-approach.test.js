'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js'), Q=require('../quiet-life.js');
const slot=2000000, day=20833, g={period:'noon',date:'2026-12-26',weather:{kind:'clear'}};
const make=(who='尊氏')=>({seed:'test',garden:{cat:{scene:'veranda',action:'watch',changed:slot-1}},actors:{[who]:{scene:'veranda',id:'rest',status:'active',intent:'rest',since:slot-2,until:slot+3}},recent:[],active:{}});
const roll=(n,key)=>key.endsWith('cat-veranda-approach')?.1:key.endsWith('cat-placestudy')?.9:key.endsWith('cat-act')?.8:key.endsWith('cat-watch-after-visit')?.9:.1;
const tick=(h,n=slot,wet=false,away=false,r=roll)=>D.daylight(h,g,n,day,wet,r,()=>{throw Error('unexpected diary entry');},away);
for(const who of ['尊氏','直义']){
 const h=make(who), original=JSON.stringify(h.actors);
 tick(h);assert.deepEqual(h.garden.cat,{scene:'veranda',action:'near',changed:slot});
 Q.settle(h,g,slot,roll,()=>{},false);
 assert.equal(h.quiet.cat.id,who==='尊氏'?'bro':'tada');
 assert.equal(h.quiet.cat.changed,slot);
 tick(h,slot+1);assert.equal(h.garden.cat.action,'near');
 tick(h,slot+2);assert.equal(h.garden.cat.scene,'study');
 assert.equal(h.garden.cat.action,'watch');
 assert.equal(JSON.stringify(h.actors),original);
 assert.equal(h.depth.catNaps,undefined);
}
for(const change of [
 h=>h.actors['尊氏'].until=slot,
 h=>h.actors['尊氏'].since=slot+1,
 h=>h.actors['尊氏'].status='ended',
 h=>h.actors['尊氏'].scene='study',
 h=>h.actors['尊氏'].id='tea',
 h=>h.actors['尊氏'].intent='join',
 h=>h.invitation={},
 h=>h.actors={}
]){
 const h=make();change(h);tick(h);assert.equal(h.garden.cat.action,'watch');
}
for(const [wet,away] of [[true,false],[false,true]]){
 const h=make();tick(h,slot,wet,away);assert.equal(h.garden.cat.action,'watch');
}
const h=make();tick(h,slot,false,false,()=>.9);assert.equal(h.garden.cat.action,'watch');
const early=make();tick(early,slot-1);assert.equal(early.garden.cat.action,'watch');
const asleep=make();asleep.garden.cat.action='sleep';tick(asleep);assert.equal(asleep.garden.cat.action,'sleep');
// #458: after the visit, an independently chosen watch may stay on the dry veranda.
{const h=make();tick(h);tick(h,slot+1);
 tick(h,slot+2,false,false,(n,k)=>k.endsWith('cat-watch-after-visit')?.1:roll(n,k));
 assert.deepEqual(h.garden.cat,{scene:'veranda',action:'watch',changed:slot+2});}
console.log('veranda cat approach, voluntary stay and departure, real rest and absence gates passed');
