'use strict';
const assert=require('node:assert/strict'),C=require('../companionship.js'),M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const counts={bro:0,tada:0,none:0,solo:0};
function setup(i,solo=false){
 const slot=2000000+i,ms=slot*900000;
 const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',intent:'rest',status:'active',scene:'veranda',since:slot,until:slot+1}]));
 if(solo)actors['直义']={...actors['直义'],id:'reading',intent:'project',scene:'study'};
 const s={livingHistory:{cursor:slot,seed:'pounce-attention',actors,garden:{cat:{scene:'veranda',action:'pounce',changed:slot}}}};
 const g={period:'noon',minutes:727},cast=M.layout('veranda',s);
 return {s,g,cast,ms,slot};
}
let sample;
for(let i=0;i<160;i++){
 const a=setup(i),{s,g,cast,ms}=a;
 const run=t=>C.sharedCatAttention(s,g,cast.people,cast.cat,ms+t);
 const before=JSON.stringify([s,cast]),cue=run(420000);
 eq(run(419999),null);eq(run(428000),null);
 eq(run(427999),cue);eq(JSON.stringify([s,cast]),before);
 if(cue){eq(cue.observers,[cue.first]);counts[cue.first]++;eq(C.stretchSmile(s,cue,ms+427000),null);sample=a;}
 else counts.none++;
 const b=setup(i,true),c=C.sharedCatAttention(b.s,b.g,b.cast.people,b.cast.cat,b.ms+420000);
 if(c){eq(c.observers,['bro']);counts.solo++;}
}
assert.ok(counts.bro&&counts.tada&&counts.none&&counts.solo);
const {s,g,cast,ms,slot}=sample;
const run=(state=s,clock=g,people=cast.people,cat=cast.cat)=>C.sharedCatAttention(state,clock,people,cat,ms+420000);
for(const patch of [{story:true},{storyCaption:'story'},{away:{cat:true}},{away:{bro:true}},{away:{tada:true}}])eq(run({...s,...patch}),null);
for(const patch of [{cursor:slot-1},{invitation:{}},{garden:{cat:{scene:'study',action:'pounce',changed:slot}}},{garden:{cat:{scene:'veranda',action:'pounce',changed:slot-1}}}])eq(run({livingHistory:{...s.livingHistory,...patch}}),null);
for(const patch of [{visible:false},{action:'sleep'},{x:700},{y:450}])eq(run(s,g,cast.people,{...cast.cat,...patch}),null);
eq(run(s,{...g,period:'night'}),null);eq(run(s,{...g,minutes:728}),null);
for(const patch of [{visible:false},{pose:'talk'},{company:'lean'},{outdoor:true},{token:slot-1},{toward:0}])eq(run(s,g,cast.people.map(p=>({...p,...patch}))),null);
console.log('pounce attention:',n,'assertions',counts);
