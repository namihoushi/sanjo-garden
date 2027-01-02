'use strict';
const assert=require('node:assert/strict');
const C=require('../companionship.js'),M=require('../mountain-model.js');
let answered=0,quiet=0;const by=new Set();
for(let i=0;i<2400;i++){
 const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
 const slot=Date.parse(date)/900000+48;
 const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',scene:'veranda',status:'active',since:slot,until:slot+2}]));
 const h={seed:'lean-return',cursor:slot,actors,garden:{cat:{scene:'veranda',action:'sleep',changed:slot}}};
 const s={away:{},livingHistory:h},before=JSON.stringify(s);
 const at=n=>({date,period:'noon',minutes:720+n});
 const first=C.current(s,at(0)),reply=C.current(s,at(7));
 if(first?.kind!=='lean'){assert.notEqual(reply?.kind,'lean');continue;}
 assert.deepEqual(C.current(s,at(5)),first);
 assert.equal(C.current(s,at(6)),null);
 assert.equal(C.current(s,at(8)),null);
 if(!reply){quiet++;continue;}
 answered++;by.add(reply.by);
 assert.deepEqual(reply,{room:'veranda',kind:'lean',by:first.by==='bro'?'tada':'bro',cat:false});
 assert.deepEqual(C.current(s,at(7)),reply);
 assert.notDeepEqual(M.cast(s,at(7)).map(p=>p.foot),M.cast(s,at(6)).map(p=>p.foot));
 for(const patch of [{invitation:{}},{cursor:undefined},{cursor:slot+2}])
  assert.equal(C.current({...s,livingHistory:{...h,...patch}},at(7)),null);
 for(const who of ['尊氏','直义'])for(const patch of [{id:'tea'},{id:'look'},{status:'ended'},{scene:'study'},{since:slot+1},{until:slot}]){
  const altered={...s,livingHistory:{...h,actors:{...actors,[who]:{...actors[who],...patch}}}};
  assert.equal(C.current(altered,at(7)),null);
 }
 for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}}])
  assert.equal(C.current({...s,...patch},at(7)),null);
 assert.equal(C.current(s,{...at(7),period:'dusk'}),null);
 const withCat={...s,livingHistory:{...h,garden:{cat:{scene:'veranda',action:'near',changed:slot}}}};
 assert.deepEqual(C.current(withCat,at(7)),{...reply,cat:true});
 assert.deepEqual(C.current(withCat,at(8)),{room:'veranda',kind:'nearby',cat:true});
 assert.equal(JSON.stringify(s),before);
}
assert.ok(answered>0&&quiet>0);assert.equal(by.size,2);
console.log('Shoulder return:',{answered,quiet});
