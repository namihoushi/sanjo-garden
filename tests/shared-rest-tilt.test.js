'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const slot of [300,301]){
 const id=slot%2?'tada':'bro',start=id==='bro'?670000:700000;
 const actor={id:'rest',intent:'rest',scene:'veranda',status:'active',since:slot-1,until:slot+1};
 const h={cursor:slot,actors:{'尊氏':{...actor},'直义':{...actor}}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id===id),peer=people.find(q=>q!==p),g={period:'morning'};
 const ms=slot*900000+start,expected={pathLook:id==='bro'?-6:8};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.sharedRestTilt(scene,hh,gg,t,pp,q);
 const before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+7999),expected);eq(run(ms+8000),null);
 eq(run(ms,peer,p),null);eq(run(ms,p,null),null);
 for(const field of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor']){
  eq(run(ms,{...p,[field]:true}),null);eq(run(ms,p,{...peer,[field]:true}),null);
 }
 for(const patch of [{visible:false},{pose:'talk'},{token:slot},{x:NaN}]){
  eq(run(ms,{...p,...patch}),null);eq(run(ms,p,{...peer,...patch}),null);
 }
 for(const who of ['尊氏','直义'])for(const patch of [{id:'tea'},{intent:'join'},{status:'done'},{scene:'study'},{until:slot},{since:slot+1}]){
  eq(run(ms,p,peer,{...h,actors:{...h.actors,[who]:{...actor,...patch}}}),null);
 }
 eq(run(ms,p,peer,{...h,invitation:{}}),null);eq(run(ms,p,peer,{...h,cursor:slot-1}),null);
 for(const period of ['morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);
 eq(JSON.stringify({h,p,peer}),before);
}
console.log('shared rest tilt: '+n+' assertions passed');
