'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const SLOT=900000;
let checks=0;
function eq(a,b){assert.equal(a,b);checks++}
for(const id of ['bro','tada']){
  const bro=id==='bro',slot=bro?300:301,who=bro?'尊氏':'直义',other=bro?'直义':'尊氏';
  const h={cursor:slot,actors:{[who]:{id:'rest',intent:'rest',status:'active',scene:'veranda',since:slot,until:slot+1},
    [other]:{id:bro?'reading':'jizo',intent:'project',status:'active',scene:'study',since:slot-1,until:slot+2}}};
  const g={period:'morning'},cast=M.layout('veranda',{livingHistory:h});
  const p=cast.people.find(x=>x.id===id),peer=cast.people.find(x=>x.id!==id);
  const start=bro?420000:510000,ms=slot*SLOT+start;
  const before=JSON.stringify({h,p,peer});
  const run=(hh=h,gg=g,t=ms,pp=p,q=peer,scene='veranda')=>M.soloVerandaCuff(scene,hh,gg,t,pp,q);
  eq(run(),true);eq(run(h,g,ms-1),false);eq(run(h,g,ms+7999),true);eq(run(h,g,ms+8000),false);
  for(const field of ['company','amused','catWatch','peerLook','sleeveCare','peek','bow','gassho','pathLook','gardenNod','sketchView','shootWatch','outdoor'])eq(run(h,g,ms,{...p,[field]:true}),false);
  eq(run(h,g,ms,{...p,visible:false}),false);eq(run(h,g,ms,{...p,pose:'doze'}),false);
  eq(run(h,g,ms,{...p,token:slot-1}),false);eq(run(h,g,ms,{...p,x:NaN}),false);
  eq(run(h,g,ms,p,{...peer,visible:true}),false);eq(run(h,g,ms,p,null),false);
  eq(run({...h,invitation:{} }),false);eq(run({...h,cursor:slot-1}),false);
  eq(run({...h,actors:{...h.actors,[other]:{...h.actors[other],scene:'veranda'}}}),false);
  eq(run({...h,actors:{...h.actors,[other]:{...h.actors[other],until:slot}}}),false);
  eq(run({...h,actors:{...h.actors,[who]:{...h.actors[who],until:slot}}}),false);
  eq(run(h,{period:'night'}),false);eq(run(h,g,ms,p,peer,'study'),false);
  eq(run(h,g,NaN),false);eq(run(null),false);eq(JSON.stringify({h,p,peer}),before);
}
console.log('solo veranda cuff: '+checks+' assertions');
