'use strict';
const assert=require('node:assert/strict'),L=require('../life.js');
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++;};
const slot=321,g={date:'2027-01-01',period:'morning',weather:{kind:'clear'}};
for(const who of ['尊氏','直义']){
 const base=who+'到懸樋汲了一些水，留作佛前供水。';
 const a={id:'tea',scene:'veranda',intent:'rest',status:'active',since:slot,until:slot+1};
 const h={actors:{[who]:a}},run=(patch={},extra={})=>L.akaCompletionText({...h,...extra,actors:{[who]:{...a,...patch}}},g,slot,who);
 const before=JSON.stringify(h);
 eq(run(),base+'随后到廊下沏茶。');
 eq(run({id:'rest'}),base+'随后到廊下歇息。');
 eq(run({id:'look'}),base+'随后到廊下看庭院。');
 eq(run({id:'incense',scene:'shrine'}),base+'随后去了小佛堂焚香。');
 for(const patch of [{id:'incense'},{scene:'study'},{id:'aka',scene:'kakei'},{id:'nap'},{intent:'invite'},{intent:'routine'},{intent:'project'},{status:'interrupted'},{since:slot-1},{until:slot+2}])eq(run(patch),base);
 eq(run({}, {invitation:{}}),base);
 eq(L.akaCompletionText({},g,slot,who),base);
 eq(JSON.stringify(h),before);
}
console.log('aka completion continuity: '+n+' assertions passed');
