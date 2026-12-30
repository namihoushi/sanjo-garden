'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const slot=1002,day=10;
let count=0;
function check(v,m){assert.ok(v,m);count++;}
function run({wet=false,away=false,changed=slot-2,action='watch',invitation=false,rollDoze=.1,act=0,reader=false,priorNap=false,spotCount=0}={}){
  const h={seed:'cat-test',garden:{cat:{scene:'study',action,changed},bird:{stage:'away'}},actors:{},household:{},depth:{catSpots:{study:spotCount}},quiet:{}};
  if(reader)h.actors['直义']={scene:'study',id:'reading',intent:'project',status:'active',since:slot-3,until:slot+1};
  if(invitation)h.invitation={};
  if(priorNap){h.depth.catRestDay=day;h.depth.catNaps=[{day,scene:'veranda'}];}
  const beforeActors=JSON.stringify(h.actors),entries=[],salts=[];
  const roll=(_,salt)=>{salts.push(salt);return salt.endsWith(':cat-placeveranda')?.99:
    salt.endsWith(':cat-placestudy')?0:salt.endsWith(':cat-act')?act:
    salt.endsWith(':cat-study-watch-doze')?rollDoze:.99;};
  Depth.daylight(h,{period:'afternoon',weather:{kind:wet?'rain':'clear'}},slot,day,wet,roll,(_,__,___,e)=>entries.push(e),away);
  check(JSON.stringify(h.actors)===beforeActors,'human activities untouched');
  check(!h.quiet.cat&&!h.keepsakes,'no fabricated visit or nap anchor');
  return {h,cat:h.garden.cat,entries,salts};
}
for(const wet of [false,true])for(const reader of [false,true]){
  const {h,cat,entries}=run({wet,reader});
  check(cat.scene==='study'&&cat.action==='sleep'&&cat.changed===slot,'watch becomes sleep in same study');
  check(h.depth.catNaps.length===1&&h.depth.catNaps[0].scene==='study'&&h.depth.catNaps[0].day===day,'normal dated nap');
  check(h.depth.catSpots.study===1&&h.household.catSpot==='study','normal preference accounting');
  check(entries.length===0,'no extra event');
}
for(const options of [{away:true},{invitation:true},{rollDoze:.45},{changed:slot-3},{changed:undefined,action:'near'},{changed:-1}]){
  const {cat}=run(options);check(cat.scene==='veranda'&&cat.action==='sleep','ineligible or declined continuity');
}
const early=run({changed:slot-1});check(early.cat.scene==='study'&&early.cat.action==='watch'&&early.cat.changed===slot-1,'does not shorten watching');
const other=run({act:.9});check(other.cat.scene==='veranda'&&other.cat.action==='watch','other independent action wins');
const prior=run({priorNap:true});check(prior.cat.scene==='study'&&prior.h.depth.catNaps.length===1&&prior.h.depth.catNaps[0].scene==='veranda'&&prior.h.depth.catSpots.study===0,'no double nap accounting');
const fifth=run({spotCount:4});check(fifth.entries.length===1&&fifth.entries[0].id==='cat-home','existing fifth-nap milestone');
console.log('study cat watch to doze: '+count+' assertions passed');
