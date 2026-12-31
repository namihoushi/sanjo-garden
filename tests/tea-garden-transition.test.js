'use strict';
const assert=require('node:assert/strict');
const L=require('../life.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const who of ['尊氏','直义']){
 const slot=302,g={date:'2026-12-31',period:'morning',weather:{kind:'rain'}};
 const prior={id:'tea',scene:'veranda',intent:'rest',status:'active',since:slot-1,until:slot};
 const next={id:'look',scene:'veranda',intent:'rest',status:'active',since:slot,until:slot+1};
 const h={actors:{[who]:next},recent:[]};
 const run=(p=prior,hh=h,gg=g,s=slot)=>L.teaGardenTransition(hh,gg,s,who,p);
 const expected={id:'tea-garden-transition',scene:'veranda',participants:[who],text:who+' · 饮茶之后，在原处看看庭院。'};
 const before=JSON.stringify({prior,h,g});
 eq(run(),expected);
 for(const patch of [{id:'rest'},{scene:'study'},{intent:'share'},{intent:'invite'},{status:'interrupted'},{status:'ended'},{since:slot-2},{until:slot+1}])eq(run({...prior,...patch}),null);
 for(const patch of [{id:'tea'},{id:'reading'},{scene:'robata'},{intent:'invite'},{status:'ended'},{since:slot-1},{until:slot+2}])eq(run(prior,{...h,actors:{[who]:{...next,...patch}}}),null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(prior,h,{...g,period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(prior,{...h,invitation:{}}),null);
 eq(run(prior,{...h,recent:[{id:'tea-garden-transition',date:g.date,participants:[who]}]}),null);
 eq(run(prior,{...h,recent:[{id:'tea-garden-transition',date:'2026-12-30',participants:[who]}]}),expected);
 eq(run(prior,{...h,recent:[{id:'tea-garden-transition',date:g.date,participants:[who==='尊氏'?'直义':'尊氏']}]}),expected);
 const rain={...h,actors:{[who]:{...next,id:'rain-listen'}}};
 eq(run(prior,rain)?.text,who+' · 茶歇过后，仍坐在廊下听檐雨。');
 eq(run(prior,rain,{...g,weather:{kind:'clear'}}),null);
 eq(run(prior,{...h,actors:{[who]:{...next,id:'rest'}}})?.text,who+' · 茶歇过后，仍在廊下歇息片刻。');
 eq(run(prior,h,g,NaN),null);eq(run(prior,h,g,slot+1),null);
 eq(JSON.stringify({prior,h,g}),before);
}
console.log('Tea garden transition: '+n+' assertions passed');
