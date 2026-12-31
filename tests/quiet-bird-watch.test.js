'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const observed of ['away','empty']){
 const slot=302,ms=slot*900000+410000;
 const a={id:'birds',intent:'project',scene:'veranda',status:'active',since:slot-1,until:slot+1,observed};
 const other={id:'reading',intent:'project',scene:'study',status:'active',since:slot,until:slot+2};
 const h={cursor:slot,actors:{'尊氏':a,'直义':other},garden:{bird:{stage:observed}}};
 const {people}=M.layout('veranda',{livingHistory:h});
 const p=people.find(q=>q.id==='bro'),peer=people.find(q=>q.id==='tada');
 const g={period:'morning',weather:{kind:'clear'}};
 const run=(t=ms,pp=p,q=peer,hh=h,gg=g,scene='veranda')=>M.quietBirdTilt(scene,hh,gg,t,pp,q);
 const expected={pathLook:-8},before=JSON.stringify({h,p,peer});
 eq(run(),expected);eq(run(ms-1),null);eq(run(ms+6999),expected);eq(run(ms+7000),null);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch','outdoor'])eq(run(ms,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{pose:'sit'},{token:slot},{toward:1},{x:NaN},{id:'tada'}])eq(run(ms,{...p,...patch}),null);
 for(const patch of [{id:'rest'},{intent:'rest'},{scene:'study'},{status:'done'},{since:slot},{until:slot},{observed:'building'}])eq(run(ms,p,peer,{...h,actors:{...h.actors,'尊氏':{...a,...patch}}}),null);
 for(const patch of [{scene:'veranda'},{status:'done'},{since:slot+1},{until:slot}])eq(run(ms,p,peer,{...h,actors:{...h.actors,'直义':{...other,...patch}}}),null);
 for(const stage of ['building','nesting',undefined])eq(run(ms,p,peer,{...h,garden:{bird:{stage}}}),null);
 eq(run(ms,p,peer,{...h,garden:{}}),null);eq(run(ms,p,peer,{...h,invitation:{}}),null);
 eq(run(ms,p,peer,{...h,cursor:slot-1}),null);eq(run(ms,p,{...peer,visible:true}),null);eq(run(ms,p,null),null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(ms,p,peer,h,{...g,period}),['morning','noon','afternoon'].includes(period)?expected:null);
 for(const kind of ['clear','cloudy','rain','snow'])eq(run(ms,p,peer,h,{...g,weather:{kind}}),['clear','cloudy'].includes(kind)?expected:null);
 eq(run(ms,p,peer,h,g,'study'),null);eq(run(NaN),null);eq(JSON.stringify({h,p,peer}),before);
}
console.log('Quiet bird watch: '+n+' assertions passed');
