'use strict';
const assert=require('node:assert/strict'),M=require('../stage-model');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
for(const id of ['bro','tada']){
 const bro=id==='bro',who=bro?'尊氏':'直义',other=bro?'直义':'尊氏',slot=302;
 const start=slot*900000+(bro?300000:330000);
 const a={id:'tea',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1};
 const b={id:'reading',scene:'study',status:'active',intent:'project',since:slot,until:slot+2};
 const live={scene:'veranda',action:'watch',changed:slot};
 const h={cursor:slot,actors:{[who]:a,[other]:b},garden:{cat:live}};
 const cast=M.layout('veranda',{livingHistory:h}),p=cast.people.find(q=>q.id===id),cat=cast.cat;
 const g={period:'morning'},expected={catWatch:true},snapshot=JSON.stringify({h,p,cat});
 const run=(t=start,pp=p,hh=h,cc=cat,gg=g,scene='veranda')=>M.teaCatGlance(scene,hh,gg,t,pp,cc);
 for(const [dt,v] of [[-1,null],[0,expected],[6999,expected],[7000,null]])eq(run(start+dt),v);
 for(const action of ['sleep','near','stretch','paw','walk']){eq(run(start,p,h,{...cat,action}),null);eq(run(start,p,{...h,garden:{cat:{...live,action}}}),null);}
 for(const patch of [{visible:false},{x:p.x},{x:p.x-p.toward*60},{x:p.x+p.toward*111},{y:p.y+36},{x:NaN}])eq(run(start,p,h,{...cat,...patch}),null);
 for(const k of ['company','amused','catWatch','peerLook','pathLook','peek','bow','gassho','gardenNod','sleeveCare','sketchView','shootWatch'])eq(run(start,{...p,[k]:true}),null);
 for(const patch of [{visible:false},{outdoor:true},{pose:'sit'},{token:slot-1},{toward:-p.toward}])eq(run(start,{...p,...patch}),null);
 for(const patch of [{id:'rest'},{scene:'study'},{status:'done'},{intent:'invite'},{since:slot-1},{until:slot}])eq(run(start,p,{...h,actors:{...h.actors,[who]:{...a,...patch}}}),null);
 for(const period of ['dawn','morning','noon','afternoon','dusk','night'])eq(run(start,p,h,cat,{period}),['morning','noon','afternoon'].includes(period)?expected:null);
 eq(run(start,p,{...h,invitation:{}}),null);eq(run(start,p,{...h,cursor:slot-1}),null);
 eq(run(start,p,{...h,garden:{cat:{...live,scene:'study'}}}),null);eq(run(start,p,h,cat,g,'study'),null);eq(run(NaN),null);
 eq(M.teaBowlLook('veranda',h,g,start,p),null);
 eq(JSON.stringify({h,p,cat}),snapshot);
}
console.log('tea cat glance: '+n+' assertions passed');
