'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const slot=1002,day=10;
let count=0;
function check(v,m){assert.ok(v,m);count++;}
function run({wet=false,away=false,changed=slot-2,previous='sleep',invitation=false,watchRoll=.1,stretchRoll=.99,act=.9,reader=false}={}){
  const h={seed:'cat-wake',garden:{cat:{scene:'study',action:previous,changed},bird:{stage:'away'}},actors:{},household:{catSpot:'study'},depth:{catSpots:{study:2},catRestDay:day,catNaps:[{day,scene:'study'}]},quiet:{}};
  if(reader)h.actors['直义']={scene:'study',id:'reading',intent:'project',status:'active',since:slot-3,until:slot+1};
  if(invitation)h.invitation={};
  const actors=JSON.stringify(h.actors),nap=JSON.stringify(h.depth.catNaps),entries=[],salts=[];
  const roll=(_,salt)=>{salts.push(salt);return salt.endsWith(':cat-placeveranda')?.99:
    salt.endsWith(':cat-placestudy')?0:salt.endsWith(':cat-act')?act:
    salt.endsWith(':cat-study-waking-watch')?watchRoll:
    salt.endsWith(':cat-waking-stretch')?stretchRoll:.99;};
  Depth.daylight(h,{period:'afternoon',weather:{kind:wet?'rain':'clear'}},slot,day,wet,roll,(_,__,___,e)=>entries.push(e),away);
  check(JSON.stringify(h.actors)===actors,'human activities untouched');
  check(JSON.stringify(h.depth.catNaps)===nap&&h.depth.catSpots.study===2&&h.household.catSpot==='study','no new nap accounting');
  check(!h.quiet.cat&&!h.keepsakes&&entries.length===0,'no fabricated visit, anchor or event');
  return {cat:h.garden.cat,salts};
}
for(const wet of [false,true])for(const reader of [false,true]){
  const {cat}=run({wet,reader});
  check(cat.scene==='study'&&cat.action==='watch'&&cat.changed===slot,'study nap becomes watch in same room');
}
for(const options of [{away:true},{invitation:true},{watchRoll:.5},{changed:slot-3},{changed:null},{changed:-1},{previous:'near'}]){
  const {cat,salts}=run(options);check(cat.scene==='veranda'&&cat.action==='watch','ineligible or declined continuity');
  if(options.watchRoll===undefined)check(!salts.some(s=>s.endsWith(':cat-study-waking-watch')),'no needless draw');
}
const early=run({changed:slot-1});check(early.cat.scene==='study'&&early.cat.action==='sleep'&&early.cat.changed===slot-1,'no premature waking');
const stretch=run({stretchRoll:.1});check(stretch.cat.scene==='study'&&stretch.cat.action==='stretch','earlier waking stretch wins');
const sleep=run({act:0});check(sleep.cat.scene==='veranda'&&sleep.cat.action==='sleep','independent sleep wins');
const play=run({act:.6});check(play.cat.scene==='veranda'&&play.cat.action==='pounce','independent play wins');
console.log('study cat waking watch: '+count+' assertions passed');
