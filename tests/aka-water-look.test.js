'use strict';
const assert=require('node:assert/strict'),M=require('../stage-model');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const bro=id==='bro',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏',slot=302;
 const start=slot*900000+(bro?390000:450000);
 const a={id:'aka',scene:'kakei',status:'active',intent:'rest',since:slot,until:slot+1};
 const b={id:'reading',scene:'study',status:'active',intent:'project',since:slot,until:slot+2};
 const h={cursor:slot,actors:{[who]:a,[other]:b}};
 const people=M.layout('kakei',{livingHistory:h}).people,p=people.find(q=>q.id===id),peer=people.find(q=>q.id!==id);
 const g={period:'morning',weather:{kind:'clear'}},expected={pathLook:bro?10:14},snapshot=JSON.stringify({h,p,peer});
 const run=(t=start,pp=p,hh=h,gg=g,q=peer,scene='kakei')=>M.akaWaterLook(scene,hh,gg,t,pp,q);
 for(const [dt,v] of [[-1,null],[0,expected],[7999,expected],[8000,null]])eq(run(start+dt),v);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','akaBucket'])eq(run(start,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{outdoor:false},{pose:'gather'},{token:slot-1},{toward:-p.toward},{x:NaN},{scale:NaN}])eq(run(start,{...p,...patch}),null);
 for(const patch of [{id:'listen'},{scene:'stream'},{status:'interrupted'},{intent:'invite'},{since:slot-1},{until:slot+2}])eq(run(start,p,{...h,actors:{...h.actors,[who]:{...a,...patch}}}),null);
 for(const patch of [{scene:'kakei'},{scene:'unknown'},{status:'done'},{since:slot+1},{until:slot}])eq(run(start,p,{...h,actors:{...h.actors,[other]:{...b,...patch}}}),null);
 for(const kind of ['clear','cloudy','rain','snow'])eq(run(start,p,h,{...g,weather:{kind}}),['clear','cloudy'].includes(kind)?expected:null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(start,p,h,{...g,period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(start,p,{...h,invitation:{}}),null);eq(run(start,p,{...h,cursor:slot-1}),null);
 eq(run(start,p,h,g,{...peer,visible:true}),null);eq(run(start,p,h,g,null),null);eq(run(start,p,h,g,peer,'stream'),null);eq(run(NaN),null);
 eq(M.akaBucket('kakei',h,g,start,p),null);
 eq(run(slot*900000+(bro?120000:150000)),null);
 eq(JSON.stringify({h,p,peer}),snapshot);
}
console.log('aka water look: '+n+' assertions passed');
