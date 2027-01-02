'use strict';
const assert=require('node:assert/strict');
const C=require('../companionship.js');
const M=require('../mountain-model.js');
let answered=0,quiet=0;const initiators=new Set();
for(let i=0;i<2000;i++){
 const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
 const slot=Date.parse(date)/900000+48;
 const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',scene:'veranda',status:'active',since:slot,until:slot+2}]));
 const h={seed:'sleeve-lean',cursor:slot,actors,garden:{cat:{scene:'veranda',action:'sleep',changed:slot}}};
 const s={away:{},livingHistory:h},before=JSON.stringify(s);
 const at=n=>({date,period:'noon',minutes:720+n});
 const first=C.current(s,at(0)),reply=C.current(s,at(2));
 if(first?.kind!=='sleeve')continue;
 assert.equal(C.current(s,at(1)),null);
 assert.equal(C.current(s,at(3)),null);
 if(!reply){quiet++;continue;}
 answered++;initiators.add(reply.by);
 assert.deepEqual(reply,{room:'veranda',kind:'lean',by:first.by==='bro'?'tada':'bro',cat:false});
 assert.deepEqual(C.current(s,at(2)),reply);
 assert.notDeepEqual(M.cast(s,at(2)).map(p=>p.foot),M.cast(s,at(3)).map(p=>p.foot));
 for(const patch of [{invitation:{}},{cursor:undefined},{cursor:slot+2}]){
  assert.equal(C.current({...s,livingHistory:{...h,...patch}},at(2)),null);
 }
 for(const who of ['尊氏','直义'])for(const patch of [{id:'tea'},{id:'look'},{status:'ended'},{scene:'study'},{since:slot+1},{until:slot}]){
  const altered={...s,livingHistory:{...h,actors:{...actors,[who]:{...actors[who],...patch}}}};
  assert.equal(C.current(altered,at(2)),null);
 }
 for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}}])assert.equal(C.current({...s,...patch},at(2)),null);
 assert.equal(C.current(s,{...at(2),period:'dusk'}),null);
 const cat={scene:'veranda',action:'near',changed:slot};
 const withCat={...s,livingHistory:{...h,garden:{cat}}};
 assert.deepEqual(C.current(withCat,at(2)),{...reply,cat:true});
 assert.deepEqual(C.current(withCat,at(3)),{room:'veranda',kind:'nearby',cat:true});
 assert.equal(JSON.stringify(s),before);
}
assert.ok(answered>0&&quiet>0);assert.equal(initiators.size,2);
console.log('Sleeve then shoulder:',{answered,quiet});
