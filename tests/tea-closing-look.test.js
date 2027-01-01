'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const bro=id==='bro',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏';
 const slot=302,ms=slot*900000+(bro?876000:884000);
 const a={id:'tea',intent:'rest',scene:'veranda',status:'active',since:slot,until:slot+1};
 const b={id:'reading',intent:'project',scene:'study',status:'active',since:slot-1,until:slot+1};
 const h={cursor:slot,actors:{[who]:a,[other]:b}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id===id),peer=people.find(q=>q.id!==id);
 const g={period:'morning',weather:{kind:'rain'}};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.teaClosingLook(scene,hh,gg,t,pp,q);
 const expected={pathLook:bro?-9:-6},before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+5999),expected);eq(run(ms+6000),null);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor'])eq(run(ms,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{pose:'sit'},{token:slot-1},{toward:0},{x:NaN}])eq(run(ms,{...p,...patch}),null);
 for(const patch of [{id:'rest'},{intent:'share'},{status:'done'},{scene:'study'},{since:slot-1},{until:slot+2}])eq(run(ms,p,peer,{...h,actors:{...h.actors,[who]:{...a,...patch}}}),null);
 for(const patch of [{scene:'veranda'},{scene:'unknown'},{status:'done'},{since:slot+1},{until:slot}])eq(run(ms,p,peer,{...h,actors:{...h.actors,[other]:{...b,...patch}}}),null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{...g,period}),['morning','noon','afternoon'].includes(period)?expected:null);
 for(const kind of ['clear','cloudy','rain','snow'])eq(run(ms,p,peer,h,{...g,weather:{kind}}),expected);
 eq(run(ms,p,{...peer,visible:true}),null);eq(run(ms,p,null),null);eq(run(ms,p,peer,{...h,invitation:{}}),null);eq(run(ms,p,peer,{...h,cursor:slot-1}),null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);
 const early=slot*900000+(bro?180000:90000);
 eq(M.teaBowlLook('veranda',h,g,early,p),{pathLook:bro?-6:8});
 eq(run(early),null);eq(M.teaBowlLook('veranda',h,g,ms,p),null);
 // A real seated brother may be present at the end of the tea break.
 for(const activity of ['rest','tea']){
  const hh={...h,actors:{...h.actors,[other]:{...b,id:activity,intent:'rest',scene:'veranda'}}};
  const pp=M.layout('veranda',{livingHistory:hh}).people;
  const drinker=pp.find(q=>q.id===id),neighbour=pp.find(q=>q.id!==id);
  const sharedBefore=JSON.stringify({hh,pp}),want={peerLook:drinker.toward};
  eq(run(ms,drinker,neighbour,hh),want);eq(run(ms-1,drinker,neighbour,hh),null);
  eq(run(ms+5999,drinker,neighbour,hh),want);eq(run(ms+6000,drinker,neighbour,hh),null);
  for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor'])eq(run(ms,drinker,{...neighbour,[k]:true},hh),null);
  for(const patch of [{visible:false},{pose:'read'},{token:slot+1},{toward:0},{x:NaN},{x:drinker.x+drinker.toward*89},{x:drinker.x+drinker.toward*201},{x:drinker.x-drinker.toward*149},{y:drinker.y+31}])eq(run(ms,drinker,{...neighbour,...patch},hh),null);
  for(const patch of [{id:'reading'},{intent:'share'},{status:'done'},{scene:'study'},{since:slot+1},{until:slot}])eq(run(ms,drinker,neighbour,{...hh,actors:{...hh.actors,[other]:{...hh.actors[other],...patch}}}),null);
  eq(run(ms,drinker,neighbour,{...hh,invitation:{}}),null);
  eq(JSON.stringify({hh,pp}),sharedBefore);
 }
 eq(JSON.stringify({h,p,peer}),before);
}
console.log('Tea closing look: '+n+' assertions passed');
