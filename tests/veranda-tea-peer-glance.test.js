'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const slot=302,who=id==='bro'?'尊氏':'直义',other=id==='bro'?'直义':'尊氏';
 const start=id==='bro'?760000:780000,ms=slot*900000+start;
 const a={intent:'rest',scene:'veranda',status:'active',since:slot,until:slot+1};
 const h={cursor:slot,actors:{[who]:{...a,id:'rest'},[other]:{...a,id:'tea'}}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id===id),peer=people.find(q=>q!==p),g={period:'morning'};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.sharedRestTilt(scene,hh,gg,t,pp,q);
 const expected={peerLook:id==='bro'?-1:1},before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+5999),expected);eq(run(ms+6000),null);
 eq(run(ms,peer,p),null);eq(run(ms,p,null),null);
 for(const field of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor']){
  eq(run(ms,{...p,[field]:true}),null);eq(run(ms,p,{...peer,[field]:true}),null);
 }
 for(const patch of [{visible:false},{pose:'talk'},{token:slot-1},{x:NaN},{toward:0}]){
  eq(run(ms,{...p,...patch}),null);eq(run(ms,p,{...peer,...patch}),null);
 }
 for(const name of [who,other])for(const patch of [{id:'look'},{intent:'join'},{status:'done'},{scene:'study'},{until:slot},{since:slot+1}]){
  eq(run(ms,p,peer,{...h,actors:{...h.actors,[name]:{...h.actors[name],...patch}}}),null);
 }
 for(const q of [{...peer,x:p.x},{...peer,x:p.x+300},{...peer,y:p.y+31},{...peer,x:p.x-p.toward*149}])eq(run(ms,p,q),null);
 eq(run(ms,p,peer,{...h,invitation:{}}),null);eq(run(ms,p,peer,{...h,cursor:slot-1}),null);
 for(const period of ['morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);
 eq(JSON.stringify({h,p,peer}),before);
}
console.log('Veranda tea peer glance: '+n+' assertions passed');
