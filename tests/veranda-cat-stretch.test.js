'use strict';
const assert=require('node:assert/strict');
const D=require('../life-depth.js'), Q=require('../quiet-life.js');
const slot=2000000, day=20833, g={period:'noon',date:'2026-12-26',weather:{kind:'clear'}};
const make=(who='尊氏')=>({seed:'test',garden:{cat:{scene:'veranda',action:'near',changed:slot-2}},actors:{[who]:{scene:'veranda',id:'rest',status:'active',intent:'rest',since:slot-4,until:slot+3}},quiet:{cat:{id:who==='尊氏'?'bro':'tada',scene:'veranda',changed:slot-2},seats:{},visits:{},papers:{}},recent:[],active:{}});
const roll=(n,key)=>key.endsWith('cat-placestudy')?.9:key.endsWith('cat-act')?.3:key.endsWith('cat-watch-after-stretch')?.9:key.endsWith('cat-watch-after-visit')?.9:.1;
const tick=(h,n=slot,wet=false,away=false,r=roll)=>D.daylight(h,g,n,day,wet,r,()=>{throw Error('unexpected diary entry');},away);
for(const who of ['尊氏','直义']){
 const h=make(who), original=JSON.stringify(h.actors);
 tick(h);assert.deepEqual(h.garden.cat,{scene:'veranda',action:'stretch',changed:slot});
 Q.settle(h,g,slot,roll,()=>{},false);
 assert.equal(h.quiet.cat,undefined);
 assert.equal(h.depth.catNaps,undefined);
 tick(h,slot+1,false,false,(n,k)=>k.endsWith('cat-act')?.9:roll(n,k));
 assert.deepEqual(h.garden.cat,{scene:'study',action:'watch',changed:slot+1});
 assert.equal(JSON.stringify(h.actors),original);
}
for(const change of [
 h=>delete h.quiet.cat,
 h=>h.quiet.cat.changed--,
 h=>h.quiet.cat.scene='study',
 h=>h.quiet.cat.id='tada',
 h=>h.actors['尊氏'].until=slot,
 h=>h.actors['尊氏'].since=slot+1,
 h=>h.actors['尊氏'].status='ended',
 h=>h.actors['尊氏'].scene='study',
 h=>h.actors['尊氏'].id='tea',
 h=>h.actors['尊氏'].intent='join',
 h=>h.invitation={},
 h=>{h.garden.cat.changed=-1;h.quiet.cat.changed=-1;},
 h=>{h.garden.cat.changed--;h.quiet.cat.changed--;}
]){
 const h=make();change(h);tick(h);assert.equal(h.garden.cat.scene,'study');assert.equal(h.garden.cat.action, 'stretch');
}
for(const [wet,away] of [[true,false],[false,true]]){
 const h=make();tick(h,slot,wet,away,(n,k)=>k.endsWith('cat-act')?.4:roll(n,k));assert.equal(h.garden.cat.scene,'study');
}
const decline=make();tick(decline,slot,false,false,(n,k)=>k.endsWith('cat-veranda-visit-stretch')?.55:roll(n,k));assert.equal(decline.garden.cat.scene,'study');
const watch=make();tick(watch,slot,false,false,(n,k)=>k.endsWith('cat-act')?.9:roll(n,k));assert.deepEqual(watch.garden.cat,{scene:'study',action:'watch',changed:slot});
const early=make();tick(early,slot-1);assert.equal(early.garden.cat.action,'near');
console.log('veranda visit stretch respects independent activity and departure');
