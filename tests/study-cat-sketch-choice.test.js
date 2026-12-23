'use strict';
const assert=require('node:assert/strict'),K=require('../keepsakes');
const g={date:'2027-03-06',period:'noon',weather:{kind:'clear'},season:{name:'春'}};
function make(){
 return {actors:{尊氏:{id:'jizo',status:'active',scene:'study',since:99},直义:{id:'reading',status:'active',scene:'study',since:99}},
 garden:{cat:{scene:'study',action:'sleep',changed:99}},household:{},recent:[],
 keepsakes:{brow:'2027-03-01',finished:'2027-03-02',study:3,hatSketch:'2027-03-03',hatOffer:{reply:'hat-private'},portraitOffer:{reply:'portrait-decline'}}};
}
function tick(h,slot=100,env=g,away=false){K.settle(h,env,slot,(_h,_g,s,row)=>h.recent.push({...row,slot}),away);}
const h=make(),actors=JSON.stringify(h.actors),cat=JSON.stringify(h.garden.cat);
tick(h);assert.equal(h.household.sketch,'cat');assert.equal(h.keepsakes.cat,g.date);
assert.deepEqual(h.recent.map(e=>e.id),['sleeping-paw']);assert.deepEqual(h.recent[0].participants,['尊氏']);
assert.equal(JSON.stringify(h.actors),actors);assert.equal(JSON.stringify(h.garden.cat),cat);
tick(h,101);assert.equal(h.recent.length,1);
for(const change of [
 h=>h.garden.cat.action='watch',h=>h.garden.cat.scene='veranda',
 h=>h.actors.尊氏.status='interrupted',h=>h.actors.尊氏.scene='veranda',
 h=>h.invitation={from:'直义'},h=>h.recent.push({id:'other',slot:100}),
 h=>h.household.sketch='brow',h=>h.keepsakes.finished=g.date
]){const s=make();change(s);tick(s);assert.equal(s.keepsakes.cat,undefined);}
const absent=make();tick(absent,100,g,true);assert.equal(absent.keepsakes.cat,undefined);
const first=make();delete first.keepsakes.finished;tick(first);
assert.equal(first.household.sketch,'brow');assert.equal(first.keepsakes.cat,undefined);
const already=make();delete already.keepsakes.finished;already.keepsakes.cat=g.date;already.household.sketch='cat';
tick(already);assert.equal(already.household.sketch,'cat');assert.equal(already.keepsakes.finished,undefined);
already.household={};tick(already,196,{...g,date:'2027-03-07'});assert.equal(already.household.sketch,'brow');
console.log('PASS sleeping cat sketch while both work; no duplicate or same-day overwrite');
