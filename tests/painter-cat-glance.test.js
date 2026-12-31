'use strict';
const assert=require('node:assert/strict');
const Q=require('../quiet-life.js');
let n=0;const eq=(a,b)=>{assert.strictEqual(a,b);n++};
const slot=100;
function fixture(){
 return {h:{cursor:slot,garden:{cat:{scene:'study',action:'near',changed:99}},quiet:{cat:{id:'bro',scene:'study',changed:99}},actors:{'尊氏':{id:'jizo',scene:'study',status:'active',intent:'project',since:100,until:102}}},
 p:{id:'bro',visible:true,pose:'paint',toward:-1,token:100,x:437,y:348},cat:{visible:true,action:'near',x:493,y:409}};
}
const when=phase=>slot*900+((phase-(slot*900%67+99%23+13)%67+67)%67);
const observe=(x,t=when(34))=>Q.studyVisitObserver(x.h,x.p,x.cat,t);
let x=fixture(),before=JSON.stringify(x);
for(let phase=0;phase<67;phase++)eq(observe(x,when(phase)),phase>=32&&phase<38);
eq(JSON.stringify(x),before);
eq(Q.studyCatOffer(x.h,x.p,x.cat,when(34)),false);
eq(Q.studyReadingPause(x.h,x.p,x.cat,when(34)),false);
for(const patch of [{visible:false},{pose:'read'},{toward:1},{company:true},{amused:true},{outdoor:true},{peerLook:1},{sleeveCare:true},{sketchView:true},{studyPaintShow:'hand'},{token:99},{x:NaN}]){
 x=fixture();Object.assign(x.p,patch);eq(observe(x),false);
}
for(const patch of [{visible:false},{action:'sleep'},{x:500},{x:480},{y:400}]){
 x=fixture();Object.assign(x.cat,patch);eq(observe(x),false);
}
for(const patch of [{id:'tada'},{scene:'veranda'},{changed:98}]){
 x=fixture();Object.assign(x.h.quiet.cat,patch);eq(observe(x),false);
}
for(const patch of [{scene:'veranda'},{action:'watch'},{changed:101}]){
 x=fixture();Object.assign(x.h.garden.cat,patch);eq(observe(x),false);
}
for(const patch of [{id:'sutra'},{status:'interrupted'},{intent:'rest'},{scene:'veranda'},{until:100}]){
 x=fixture();Object.assign(x.h.actors['尊氏'],patch);eq(observe(x),false);
}
x=fixture();x.h.invitation={};eq(observe(x),false);
x=fixture();x.h.cursor=99;eq(observe(x),false);
x=fixture();x.p={id:'tada',visible:true,pose:'read',toward:1,token:99,x:281,y:353};x.cat.x=337;x.h.quiet.cat.id='tada';x.h.actors['直义']={id:'reading',scene:'study',status:'active',intent:'project',since:99,until:102};
for(let phase=0;phase<67;phase++)eq(observe(x,when(phase)),phase>=21&&phase<29);
console.log('painter cat glance: '+n+' assertions passed');
