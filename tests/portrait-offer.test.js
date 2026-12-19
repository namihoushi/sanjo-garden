'use strict';
const assert=require('node:assert/strict'),K=require('../keepsakes');
const g={date:'2027-03-06',period:'morning',weather:{kind:'clear'},season:{name:'春'}};
function make(slot){
 return {actors:{尊氏:{id:'jizo',status:'active',scene:'study'},直义:{id:'reading',status:'active',scene:'study',since:slot}},
 garden:{cat:{scene:'veranda',action:'sleep'}},household:{},recent:[],
 keepsakes:{brow:'2027-03-01',finished:'2027-03-02',memory:'2027-03-03',study:3}};
}
function tick(h,slot,env=g){
 K.settle(h,env,slot,(_h,_g,s,row)=>h.recent.push({...row,slot:s}),false);
}
const results={};
for(let slot=100;slot<220;slot++){
 const h=make(slot),before=JSON.stringify(h.actors);
 tick(h,slot);
 const row=h.recent[0],id=h.keepsakes.portraitOffer.reply;
 assert.equal(row.id,id);assert.deepEqual(row.participants,['尊氏','直义']);
 assert.equal(row.scene,'study');assert.equal(JSON.stringify(h.actors),before);
 assert.ok(K.essays[id][0]&&K.essays[id][1]);
 results[id]=(results[id]||0)+1;
 if(id==='portrait-decline')assert.ok(K.essays[id][1].includes('并未见画'));
 tick(h,slot);h.actors.直义.since=slot+96;
 tick(h,slot+96,{...g,date:'2027-03-07'});
 assert.equal(h.recent.length,1);
 assert.equal(h.keepsakes.portraitOffer.reply,id);
}
assert.equal(Object.keys(results).length,3);
for(const mutate of [
 h=>delete h.keepsakes.finished,
 h=>h.keepsakes.finished=g.date,
 h=>h.invitation={from:'尊氏'},
 h=>h.actors.直义.scene='veranda',
 h=>h.actors.直义.status='interrupted',
 h=>h.actors.直义.since=99,
 h=>h.actors.尊氏.status='interrupted',
 h=>h.recent.push({id:'other',slot:100}),
]){
 const h=make(100);mutate(h);tick(h,100);assert.equal(h.keepsakes.portraitOffer,undefined);
}
const night=make(100);tick(night,100,{...g,period:'night'});assert.equal(night.keepsakes.portraitOffer,undefined);
console.log('portrait offers',JSON.stringify(results));
