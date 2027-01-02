'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const bro=id==='bro',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏';
 const slot=302,ms=slot*900000+(bro?460000:480000);
 const a={id:'rain-listen',intent:'rest',scene:'veranda',status:'active',since:slot,until:slot+1};
 const b={id:'reading',intent:'project',scene:'study',status:'active',since:slot-1,until:slot+1};
 const h={cursor:slot,actors:{[who]:a,[other]:b}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id===id),peer=people.find(q=>q.id!==id);
 const g={period:'morning',weather:{kind:'rain'}};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.quietRainTilt(scene,hh,gg,t,pp,q);
 const expected={pathLook:bro?8:12},before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+6999),expected);eq(run(ms+7000),null);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor'])eq(run(ms,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{pose:'sit'},{token:slot-1},{toward:-1},{x:NaN}])eq(run(ms,{...p,...patch}),null);
 for(const patch of [{id:'rest'},{intent:'project'},{status:'done'},{scene:'study'},{since:slot-1},{until:slot+2}])eq(run(ms,p,peer,{...h,actors:{...h.actors,[who]:{...a,...patch}}}),null);
 for(const patch of [{scene:'veranda'},{scene:'unknown'},{status:'done'},{since:slot+1},{until:slot}])eq(run(ms,p,peer,{...h,actors:{...h.actors,[other]:{...b,...patch}}}),null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{...g,period}),['morning','noon','afternoon'].includes(period)?expected:null);
 for(const kind of ['clear','cloudy','rain','snow'])eq(run(ms,p,peer,h,{...g,weather:{kind}}),kind==='rain'?expected:null);
 for(const activity of ['rest','tea','look']){
   const hh={...h,actors:{...h.actors,[other]:{...b,id:activity,scene:'veranda',intent:'rest',since:slot}}};
   // 軒の内 (Claude, 2027-01-02): the layout sees the same rain, so a garden look stays seated under the eaves.
   const pp=M.layout('veranda',{livingHistory:hh},{g}).people;
   if(activity==='look'){const q=pp.find(q=>q.id!==id);eq([q.pose,q.outdoor,q.toward],['watch',false,1]);}
   const me=pp.find(q=>q.id===id),neighbor=pp.find(q=>q.id!==id);
   const snapshot=JSON.stringify({hh,pp});
   eq(run(ms,me,neighbor,hh),expected);
   eq(run(ms-1,me,neighbor,hh),null);
   eq(run(ms+7000,me,neighbor,hh),null);
   for(const patch of [{visible:false},{pose:'talk'},{token:slot-1},{x:NaN},{company:true},{pathLook:8},{catWatch:true},{sleeveCare:true}])eq(run(ms,me,{...neighbor,...patch},hh),null);
   for(const patch of [{intent:'invite'},{id:'rain-listen'},{id:'birds'},{status:'done'},{until:slot}])eq(run(ms,me,neighbor,{...hh,actors:{...hh.actors,[other]:{...hh.actors[other],...patch}}}),null);
   eq(JSON.stringify({hh,pp}),snapshot);
 }
 eq(run(ms,p,{...peer,visible:true}),null);eq(run(ms,p,null),null);eq(run(ms,p,peer,{...h,invitation:{}}),null);eq(run(ms,p,peer,{...h,cursor:slot-1}),null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);eq(JSON.stringify({h,p,peer}),before);
}
console.log('Quiet rain listen: '+n+' assertions passed');
