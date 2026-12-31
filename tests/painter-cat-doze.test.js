'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js'),Keepsakes=require('../keepsakes.js');
const slot=101,day=1;
function run(opts={}){
 const g={date:'2026-12-31',period:'noon',season:{name:'冬'},weather:{kind:opts.wet?'rain':'clear'}};
 const h={seed:'test',garden:{cat:{scene:'study',action:'near',changed:100,...opts.cat}},
  actors:{'尊氏':{status:'active',scene:'study',id:'jizo',intent:'project',since:99,until:103,...opts.painter},
   '直义':{status:'active',scene:'veranda',id:'rest',intent:'rest',since:99,until:103,...opts.reader}},
  quiet:{cat:{id:'bro',scene:'study',changed:100,...opts.visit}},household:{sketch:'brow'},recent:[],...opts.history};
 const before=JSON.stringify(h.actors),rows=[];
 const roll=(n,s)=>s.endsWith(':cat-painter-doze')||s.endsWith(':cat-reader-doze')?(opts.roll??0):.99;
 Depth.daylight(h,g,slot,day,!!opts.wet,roll,(...a)=>rows.push(a),!!opts.away);
 assert.equal(JSON.stringify(h.actors),before);
 assert.equal(rows.length,0);
 if(h.garden.cat.action==='sleep')Keepsakes.settle(h,g,slot,(...a)=>rows.push(a),!!opts.away);
 return h;
}
for(const wet of [false,true]){
 const h=run({wet});
 assert.deepEqual(h.garden.cat,{scene:'study',action:'sleep',changed:slot});
 assert.deepEqual(h.keepsakes.nap,{since:slot,spot:'painter'});
 assert.deepEqual(h.depth.catNaps,[{day,scene:'study'}]);
 assert.equal(h.depth.catSpots.study,1);
}
for(const opts of [{roll:.30},{away:true},{history:{invitation:{}}},{painter:{until:slot}},
 {painter:{id:'rest'}},{painter:{intent:'rest'}},{painter:{scene:'veranda'}},
 {visit:{changed:99}},{visit:{id:'tada'}},{visit:{scene:'veranda'}},{cat:{changed:slot}}]){
 const h=run(opts);assert.equal(h.garden.cat.action,'near');assert.equal(h.keepsakes?.nap,undefined);
}
const reader=run({visit:{id:'tada'},reader:{scene:'study',id:'reading',intent:'project'}});
assert.equal(reader.garden.cat.action,'sleep');assert.equal(reader.keepsakes.nap.spot,'reader');
console.log('painter cat doze: pass');
