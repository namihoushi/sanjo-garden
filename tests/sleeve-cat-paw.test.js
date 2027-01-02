'use strict';
const assert=require('node:assert/strict');
const C=require('../companionship.js');
let paws=0,quiet=0,withReply=0,withoutReply=0,noticed=0,unnoticed=0;
const by=new Set();
for(let i=0;i<5000;i++){
 const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
 const slot=Date.parse(date)/900000+48;
 const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',scene:'veranda',status:'active',since:slot,until:slot+2}]));
 const cat={scene:'veranda',action:'near',changed:slot};
 const h={seed:'sleeve-cat-paw',cursor:slot,actors,garden:{cat}};
 const s={away:{},livingHistory:h},before=JSON.stringify(s);
 const at=n=>({date,period:'noon',minutes:720+n});
 const first=C.current(s,at(0)),paw=C.catPaw(s,at(3));
 if(first?.kind!=='sleeve'){if(first?.kind!=='play')assert.equal(paw,false);continue;}
 if(!paw){quiet++;continue;}
 paws++;by.add(first.by);
 if(C.current(s,at(2))?.kind==='lean')withReply++;else withoutReply++;
 assert.equal(C.catPaw(s,at(3)),true);
 assert.equal(C.current(s,at(3)).kind,'nearby');
 for(const n of [0,1,2,4,5,6,7,8,14])assert.equal(C.catPaw(s,at(n)),false);
 for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}},{away:{cat:true}}])assert.equal(C.catPaw({...s,...patch},at(3)),false);
 for(const patch of [{invitation:{}},{cursor:undefined},{cursor:slot+2}])assert.equal(C.catPaw({...s,livingHistory:{...h,...patch}},at(3)),false);
 for(const patch of [{scene:'study'},{action:'sleep'},{action:'watch'},{changed:slot+1},{changed:undefined}])assert.equal(C.catPaw({...s,livingHistory:{...h,garden:{cat:{...cat,...patch}}}},at(3)),false);
 for(const who of ['尊氏','直义'])for(const patch of [{id:'tea'},{id:'look'},{status:'ended'},{scene:'study'},{since:slot+1},{until:slot}]){
   assert.equal(C.catPaw({...s,livingHistory:{...h,actors:{...actors,[who]:{...actors[who],...patch}}}},at(3)),false);
 }
 assert.equal(C.catPaw(s,{...at(3),period:'dusk'}),false);
 const people=[{id:'bro',visible:true,pose:'sit',x:400,y:376},{id:'tada',visible:true,pose:'sit',x:250,y:376}];
 const drawn={visible:true,action:'near',x:456,y:390};
 const observer=C.catObserver(s,at(3),people,drawn);
 assert.ok(observer===null||observer==='bro');
 if(observer)noticed++;else unnoticed++;
 assert.equal(C.catObserver(s,at(3),people,{...drawn,x:600}),null);
 assert.equal(JSON.stringify(s),before);
}
assert.ok(paws>0&&quiet>0&&withReply>0&&withoutReply>0&&noticed>0&&unnoticed>0);
assert.equal(by.size,2);
console.log('Sleeve cat paw:',{paws,quiet,withReply,withoutReply,noticed,unnoticed});
