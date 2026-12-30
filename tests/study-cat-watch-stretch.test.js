'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const slot=1002,day=10;
let count=0;
function check(v,m){assert.ok(v,m);count++;}
function run({wet=false,away=false,changed=slot-2,previous='watch',scene='study',invitation=false,stay=.1,act=.4,reader=false}={}){
  const h={seed:'cat-stretch',garden:{cat:{scene,action:previous,changed},bird:{stage:'away'}},actors:{},household:{catSpot:'study'},depth:{catSpots:{study:2},catRestDay:day,catNaps:[{day,scene:'study'}]},quiet:{}};
  if(reader)h.actors['直义']={scene:'study',id:'reading',intent:'project',status:'active',since:slot-3,until:slot+1};
  if(invitation)h.invitation={};
  const before=JSON.stringify([h.actors,h.depth.catNaps,h.depth.catSpots,h.household,h.quiet]),entries=[],salts=[];
  const roll=(_,salt)=>{salts.push(salt);return salt.endsWith(':cat-placeveranda')?.99:
    salt.endsWith(':cat-placestudy')?0:salt.endsWith(':cat-act')?act:
    salt.endsWith(':cat-study-watch-stretch')?stay:.99;};
  Depth.daylight(h,{period:'afternoon',weather:{kind:wet?'rain':'clear'}},slot,day,wet,roll,(_,__,___,e)=>entries.push(e),away);
  check(JSON.stringify([h.actors,h.depth.catNaps,h.depth.catSpots,h.household,h.quiet])===before,'human and existing nap state unchanged');
  check(!h.keepsakes&&entries.length===0,'no fabricated anchor or event');
  return {cat:h.garden.cat,salts};
}
for(const wet of [false,true])for(const reader of [false,true]){
  const {cat}=run({wet,reader});check(cat.scene==='study'&&cat.action==='stretch'&&cat.changed===slot,'independent stretch stays in study');
}
check(run({stay:.549}).cat.scene==='study','below boundary');
for(const options of [{away:true},{invitation:true},{stay:.55},{changed:slot-3},{changed:null},{changed:-1},{previous:'near'},{scene:'veranda'}]){
  const {cat,salts}=run(options);check(cat.scene==='veranda'&&cat.action==='stretch','ineligible or declined continuity');
  if(options.stay===undefined)check(!salts.some(s=>s.endsWith(':cat-study-watch-stretch')),'no unnecessary draw');
}
const early=run({changed:slot-1});check(early.cat.scene==='study'&&early.cat.action==='watch'&&early.cat.changed===slot-1,'no premature change');
for(const [act,action] of [[0,'sleep'],[.6,'pounce'],[.9,'watch']]){
  const {cat,salts}=run({act});check(cat.action===action,'independent action preserved');
  check(!salts.some(s=>s.endsWith(':cat-study-watch-stretch')),'other actions do not draw');
}
console.log('study cat watch stretch: '+count+' assertions passed');
