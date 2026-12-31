'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const slot=100,ms=slot*900000,g={period:'morning',weather:{kind:'clear'}};
let n=0;function eq(a,b){assert.deepEqual(a,b);n++;}
function fixture(id){
 const who=id==='bro'?'尊氏':'直义',other=id==='bro'?'直义':'尊氏';
 const h={cursor:slot,actors:{[who]:{id:'listen',scene:'stream',status:'active',intent:'rest',since:slot,until:slot+1},
 [other]:{id:'reading',scene:'study',status:'active',intent:'project',since:slot,until:slot+2}}};
 const people=M.layout('stream',{livingHistory:h}).people;
 return {h,who,other,p:people.find(p=>p.id===id),peer:people.find(p=>p.id!==id)};
}
for(const id of ['bro','tada']){
 const x=fixture(id),before=JSON.stringify(x),cue={pathLook:id==='bro'?8:12};
 eq(x.p.visible,true);eq(x.peer.visible,false);
 for(const t of [0,350000,509999,518000,899999])eq(M.streamSecondLook('stream',x.h,g,ms+t,x.p),null);
 for(const t of [510000,514000,517999])eq(M.streamSecondLook('stream',x.h,g,ms+t,x.p),cue);
 eq(JSON.stringify(x),before);
 eq(M.streamSecondLook('stream',x.h,{...g,weather:{kind:'cloudy'}},ms+514000,x.p),cue);
 for(const kind of ['rain','snow'])eq(M.streamSecondLook('stream',x.h,{...g,weather:{kind}},ms+514000,x.p),null);
 for(const period of ['night','dusk'])eq(M.streamSecondLook('stream',x.h,{...g,period},ms+514000,x.p),null);
 for(const patch of [{intent:'invite'},{intent:'join'},{intent:'share'},{status:'interrupted'},{stoneVisit:slot},{until:slot+2},{since:slot-1},{id:'rest'}]){
  const y=fixture(id);Object.assign(y.h.actors[y.who],patch);eq(M.streamSecondLook('stream',y.h,g,ms+514000,y.p),null);
 }
 for(const patch of [{scene:'stream'},{status:'interrupted'},{scene:null}]){
  const y=fixture(id);Object.assign(y.h.actors[y.other],patch);eq(M.streamSecondLook('stream',y.h,g,ms+514000,y.p),null);
 }
 for(const patch of [{visible:false},{outdoor:false},{company:true},{amused:true},{pose:'talk'},{token:slot-1},{pathLook:2},{catWatch:true},{peerLook:true},{peek:true},{bow:true},{gassho:true},{gardenNod:true},{sleeveCare:true},{x:NaN}]){
  eq(M.streamSecondLook('stream',x.h,g,ms+514000,{...x.p,...patch}),null);
 }
 eq(M.streamSecondLook('stream',{...x.h,invitation:{}},g,ms+514000,x.p),null);
 eq(M.streamSecondLook('stream',{...x.h,cursor:slot-1},g,ms+514000,x.p),null);
}
console.log('solo stream listening: '+n+' assertions passed');
