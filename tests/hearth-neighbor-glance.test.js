'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const bro=Object.freeze({id:'bro',visible:true,pose:'sit',x:574,y:374,toward:-1});
const tada=Object.freeze({id:'tada',visible:true,pose:'sit',x:704,y:350,toward:-1});
const people=Object.freeze([bro,tada]),before=JSON.stringify(people);
let both=0,solo=0,quiet=0,b=0,t=0,example;
for(let second=90000;second<95400;second++){
  const cue=Q.hearthPeerGlance(people,second);
  if(!cue){quiet++;continue}
  example=second;
  if(cue.bro){b++;assert.equal(cue.bro,1)}
  if(cue.tada){t++;assert.equal(cue.tada,-1)}
  if(cue.bro&&cue.tada)both++;else solo++;
  assert.ok(!people.some(p=>Q.hearthGlance(p,second)||Q.hearthWarm(p,second)));
  assert.deepEqual(Q.hearthPeerGlance([tada,bro],second),cue);
}
assert.ok(b&&t&&both&&solo&&quiet>5000);
assert.equal(JSON.stringify(people),before);
for(const patch of [{visible:false},{pose:'talk'},{pose:'walk'},{company:'lean'},{amused:true},{outdoor:true},{toward:1},{x:222},{x:610},{y:500}])
  assert.equal(Q.hearthPeerGlance([bro,{...tada,...patch}],example),null);
for(const second of [-1,1.5,NaN])assert.equal(Q.hearthPeerGlance(people,second),null);
assert.equal(Q.hearthPeerGlance([bro],example),null);
const w={},doc={createElement:()=>({}),head:{append(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
for(const p of people){
 const look={palette:['#a58c71','#786149'],v:[0,0,5,0,0],trim:'#eee'};
 const args=[p.id,'sit',look,-1,'',false,false,false,'','',0,false];
 const normal=w.SanjoDango.person(...args,0),glance=w.SanjoDango.person(...args,p.id==='bro'?1:-1);
 assert.ok(!normal.includes('data-peer-look'));
 assert.ok(glance.includes('data-peer-look'));
 assert.ok(glance.includes('scale(1 1)'));
}
const p=read('presentation.js');
assert.ok(p.includes('const hearthPeer=hearthSeats&&!voice&&!isBrowsing()&&!document.hidden&&!reduced.matches'));
assert.ok(p.includes('hearthPeerGlance?.(cast.people,quietSecond)'));
assert.ok(p.includes('hearthPeer?.[p.id]||0'));
assert.ok(p.includes('!p.catWatch&&!p.hearthLook&&!p.peerLook'));
for(const name of ['quiet-life.js','presentation.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}
