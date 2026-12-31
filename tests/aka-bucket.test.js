'use strict';
const assert=require('node:assert/strict'),M=require('../stage-model');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const bro=id==='bro',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏',slot=302;
 const start=slot*900000+(bro?120000:150000);
 const a={id:'aka',scene:'kakei',status:'active',intent:'rest',since:slot,until:slot+1};
 const b={id:'reading',scene:'study',status:'active',intent:'project',since:slot,until:slot+1};
 const h={cursor:slot,actors:{[who]:a,[other]:b}};
 const p=M.layout('kakei',{livingHistory:h}).people.find(q=>q.id===id);
 const g={period:'morning',weather:{kind:'clear'}},snapshot=JSON.stringify({h,p});
 const run=(t=start,pp=p,hh=h,gg=g,scene='kakei')=>M.akaBucket(scene,hh,gg,t,pp);
 for(const [dt,v] of [[-1,null],[0,'low'],[5999,'low'],[6000,'raised'],[11999,'raised'],[12000,'low'],[17999,'low'],[18000,null]])eq(run(start+dt),v);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch'])eq(run(start,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{outdoor:false},{pose:'gather'},{token:slot-1},{toward:-p.toward},{x:NaN}])eq(run(start,{...p,...patch}),null);
 for(const patch of [{id:'listen'},{scene:'stream'},{status:'interrupted'},{intent:'invite'},{since:slot-1},{until:slot+2}])eq(run(start,p,{...h,actors:{...h.actors,[who]:{...a,...patch}}}),null);
 for(const kind of ['clear','cloudy','rain','snow'])eq(run(start,p,h,{...g,weather:{kind}}),['clear','cloudy'].includes(kind)?'low':null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(start,p,h,{...g,period}),['morning','noon','afternoon'].includes(period)?'low':null);
 eq(run(start,p,{...h,invitation:{}}),null);eq(run(start,p,{...h,cursor:slot-1}),null);eq(run(start,p,h,g,'stream'),null);eq(run(NaN),null);
 const both={...h,actors:{...h.actors,[other]:{...a}}};
 const people=M.layout('kakei',{livingHistory:both}).people;
 eq(M.akaBucket('kakei',both,g,start,people.find(q=>q.id!==id)),null);
 eq(JSON.stringify({h,p}),snapshot);
}
console.log('aka bucket: '+n+' assertions passed');
