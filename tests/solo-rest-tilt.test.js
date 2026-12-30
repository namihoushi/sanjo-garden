'use strict';
const assert=require('node:assert/strict'),M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const slot of [301,302]){
 const bro=slot===301,id=bro?'bro':'tada',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏';
 const actor={id:'rest',intent:'rest',scene:'veranda',status:'active',since:slot-1,until:slot+1};
 const h={cursor:slot,actors:{[who]:actor,[other]:{...actor,id:'reading',scene:'study',intent:'project'}}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id===id),peer=people.find(q=>q!==p),g={period:'morning'};
 const ms=slot*900000+(bro?580000:620000),expected={pathLook:bro?-6:8};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.soloRestTilt(scene,hh,gg,t,pp,q);
 const before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+7999),expected);eq(run(ms+8000),null);
 eq(run(ms,peer,p),null);eq(run(ms,p,null),null);eq(run(ms,p,{...peer,visible:true}),null);
 for(const field of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor'])
   eq(run(ms,{...p,[field]:true}),null);
 for(const patch of [{visible:false},{pose:'talk'},{token:slot},{x:NaN},{toward:0}])
   eq(run(ms,{...p,...patch}),null);
 for(const [name,patches] of [[who,[{id:'tea'},{intent:'join'},{status:'done'},{scene:'study'},{until:slot},{since:slot+1}]],
 [other,[{status:'done'},{scene:'veranda'},{scene:'unknown'},{until:slot},{since:slot+1}]]])
   for(const patch of patches)eq(run(ms,p,peer,{...h,actors:{...h.actors,[name]:{...h.actors[name],...patch}}}),null);
 eq(run(ms,p,peer,{...h,invitation:{}}),null);eq(run(ms,p,peer,{...h,cursor:slot-1}),null);
 for(const period of ['morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);
 eq(M.sharedRestTilt('veranda',h,g,ms,p,peer),null);
 eq(M.soloVerandaCuff('veranda',h,g,ms,p,peer),false);
 eq(JSON.stringify({h,p,peer}),before);
}
console.log('solo rest tilt: '+n+' assertions passed');
