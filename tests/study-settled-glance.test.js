'use strict';
const assert=require('node:assert/strict'),Q=require('../quiet-life.js');
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++;};
function setup(token){
 const slot=token+5,actor=(id,since)=>({id,since,until:slot+1,scene:'study',status:'active',intent:'project'});
 const h={cursor:slot,actors:{'直义':actor('reading',token),'尊氏':actor('jizo',token-1)}};
 const p={id:'tada',visible:true,pose:'read',token,x:281,y:353},peer={id:'bro',visible:true,pose:'paint',token:token-1,x:437,y:348};
 return {h,p,peer,base:slot*900};
}
for(const token of [2000021,2000071,2000001,2000011,2000026,2000046]){
 const {h,p,peer,base}=setup(token),before=JSON.stringify({h,p,peer});
 for(let t=base;t<base+127;t++){
  const phase=(t+token%31)%127,ordinary=Math.floor(token/5)%2===1,settled=token%50===21;
  const expected=(ordinary&&phase>=88&&phase<90)||(settled&&phase>=90&&phase<92)?1:0;
  eq(Q.studyReadingPeerGlance(h,p,peer,t),expected);
  if(expected){eq(Q.studyReadingRest(h,p,t),true);eq(Q.studyReadingAdjust(h,p,t),false);eq(Q.studyReadingWindowLook(h,p,t,{open:true}),0);}
 }
 eq(JSON.stringify({h,p,peer}),before);
}
const {h,p,peer,base}=setup(2000021),t=Array.from({length:127},(_,i)=>base+i).find(t=>(t+p.token%31)%127===90);
eq(Q.studyReadingPeerGlance(h,p,peer,t),1);
for(const patch of [{visible:false},{pose:'talk'},{catWatch:true},{peerLook:1},{studyPaintShow:'show'},{studyWindowLook:-1},{sketchView:'look'},{sleeveCare:true},{company:'lean'},{x:700}])eq(Q.studyReadingPeerGlance(h,p,{...peer,...patch},t),0);
for(const patch of [{studyCatOffer:true},{studyWindowLook:-1},{pose:'write'},{catWatch:true},{visible:false}])eq(Q.studyReadingPeerGlance(h,{...p,...patch},peer,t),0);
for(const patch of [{cursor:h.cursor-1},{invitation:{}},{actors:{...h.actors,'尊氏':{...h.actors['尊氏'],status:'done'}}}])eq(Q.studyReadingPeerGlance({...h,...patch},p,peer,t),0);
console.log('settled reading glance:',n,'assertions');
