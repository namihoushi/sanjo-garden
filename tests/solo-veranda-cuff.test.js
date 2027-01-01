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

 // Independently resting in the same room is not a joint interaction.
for(const id of ['bro','tada']){
  const bro=id==='bro',slot=bro?300:301;
  const actor={id:'rest',intent:'rest',status:'active',scene:'veranda',since:slot-1,until:slot+1};
  const h={cursor:slot,actors:{'尊氏':{...actor},'直义':{...actor}}};
  const p=M.layout('veranda',{livingHistory:h}).people.find(q=>q.id===id);
  const peer=M.layout('veranda',{livingHistory:h}).people.find(q=>q.id!==id);
  const start=bro?450000:540000,ms=slot*SLOT+start,g={period:'afternoon'};
  const run=(t=ms,pp=p,q=peer,hh=h,gg=g)=>M.soloVerandaCuff('veranda',hh,gg,t,pp,q);
  const before=JSON.stringify({h,p,peer});
  eq(run(),true);eq(run(ms-1),false);eq(run(ms+7999),true);eq(run(ms+8000),false);
  eq(run(ms,peer,p),false);eq(run(ms,p,{...peer,visible:false}),false);
  for(const field of ['company','amused','catWatch','peerLook','sleeveCare','peek','bow','gassho','pathLook','gardenNod','sketchView','shootWatch','outdoor']){
    eq(run(ms,{...p,[field]:true}),false);eq(run(ms,p,{...peer,[field]:true}),false);
  }
  for(const who of ['尊氏','直义'])for(const patch of [{id:'tea'},{intent:'join'},{status:'done'},{scene:'study'},{since:slot+1},{until:slot}]){
    eq(run(ms,p,peer,{...h,actors:{...h.actors,[who]:{...actor,...patch}}}),false);
  }
  eq(run(ms,p,{...peer,x:p.x+30}),false);eq(run(ms,p,{...peer,y:p.y+31}),false);
  eq(run(ms,p,peer,{...h,invitation:{}}),false);eq(run(ms,p,peer,{...h,cursor:slot-1}),false);
  eq(run(ms,p,peer,h,{period:'night'}),false);
  eq(JSON.stringify({h,p,peer}),before);
}

// Sitting beside a tea drinker does not suspend a person's own clothing care.
for(const id of ['bro','tada']){
  const bro=id==='bro',slot=bro?300:301,who=bro?'尊氏':'直义',other=bro?'直义':'尊氏';
  const base={intent:'rest',status:'active',scene:'veranda',since:slot,until:slot+1};
  const h={cursor:slot,actors:{[who]:{...base,id:'rest'},[other]:{...base,id:'tea'}}};
  const cast=M.layout('veranda',{livingHistory:h});
  const p=cast.people.find(q=>q.id===id),peer=cast.people.find(q=>q.id!==id);
  const ms=slot*SLOT+(bro?450000:540000),g={period:'noon'};
  const run=(t=ms,pp=p,q=peer,hh=h)=>M.soloVerandaCuff('veranda',hh,g,t,pp,q);
  const before=JSON.stringify({h,p,peer});
  eq(peer.pose,'tea');eq(run(),true);eq(run(ms-1),false);eq(run(ms+7999),true);eq(run(ms+8000),false);
  eq(run(ms,peer,p),false);
  for(const field of ['company','amused','catWatch','peerLook','sleeveCare','peek','bow','gassho','pathLook','gardenNod','sketchView','shootWatch','outdoor']){
    eq(run(ms,{...p,[field]:true}),false);eq(run(ms,p,{...peer,[field]:true}),false);
  }
  for(const patch of [{pose:'sit'},{visible:false},{token:slot-1},{toward:-peer.toward},{x:p.x+30},{y:p.y+31}])eq(run(ms,p,{...peer,...patch}),false);
  for(const patch of [{intent:'share'},{status:'done'},{scene:'study'},{since:slot+1},{until:slot},{id:'look'}])
    eq(run(ms,p,peer,{...h,actors:{...h.actors,[other]:{...h.actors[other],...patch}}}),false);
  eq(run(ms,p,peer,{...h,invitation:{}}),false);
  eq(run(ms,{...p,pose:'tea'},peer,{...h,actors:{...h.actors,[who]:{...base,id:'tea'}}}),false);
  eq(JSON.stringify({h,p,peer}),before);
}
console.log('solo veranda cuff: '+checks+' assertions');
