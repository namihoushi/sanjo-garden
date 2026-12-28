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
// The delayed reply is separated by two neutral seconds, and can belong to either brother.
let delayedBro=0,delayedTada=0;
for(let sec=0;sec<5400;sec++){
  const clock=sec+Math.floor(sec/900)%29,cycle=Math.floor(clock/113),phase=clock%113;
  if(cycle%3!==0||![3,6].includes(cycle%8))continue;
  const first=cycle%2===0?'tada':'bro',other=first==='bro'?'tada':'bro';
  const cue=Q.hearthPeerGlance(people,sec);
  const expected=phase>=8&&phase<13?{[first]:first==='bro'?1:-1}:
    phase>=15&&phase<20?{[other]:other==='bro'?1:-1}:null;
  assert.deepEqual(cue,expected);
  if(phase>=15&&phase<20){
    if(other==='bro')delayedBro++;else delayedTada++;
    assert.equal(Q.hearthCuff(people,sec),null);
    assert.ok(!people.some(p=>Q.hearthGlance(p,sec)||Q.hearthWarm(p,sec)));
    assert.equal(Q.hearthCatAttention(people,{visible:true,action:'sleep',x:632,y:412},sec),null);
  }
}
assert.ok(delayedBro&&delayedTada);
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
assert.ok(p.includes('const hearthPeer=hearthSeats&&!talker()&&!document.hidden&&!reduced.matches'));
assert.ok(p.includes('hearthPeerGlance?.(cast.people,quietSecond)'));
assert.ok(p.includes('hearthPeer?.[p.id]||0'));
assert.ok(p.includes('!p.catWatch&&!p.hearthLook&&!p.peerLook'));
for(const name of ['quiet-life.js','presentation.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}

 // Exercise the actual presentation predicates together, not just the gesture selector.
 // Nighttime life actors may be interrupted even when the live room is visible.
 const seatsExpr=p.match(/const hearthSeats=([\s\S]*?);/)[1];
 const peerExpr=p.match(/const hearthPeer=([\s\S]*?);/)[1];
 const evaluate=(expr,ctx)=>vm.runInNewContext(expr,ctx);
 const seatContext={scene:'robata',winterEvening:true,calm:true,manualScene:true,liveRoom:true,
   window:{SanjoMountain:{indoor:()=>true}},cast:{people},artwork:{},
   M:{hearthSideSeats:()=>({tada:{x:704,y:350,scale:.72,toward:-1}})},garden:()=>({})};
 const seatGate=(patch={})=>evaluate(seatsExpr,{...seatContext,...patch});
 assert.ok(seatGate());
 assert.ok(!seatGate({liveRoom:false}));
 assert.ok(!seatGate({scene:'study'}));
 assert.ok(!seatGate({winterEvening:false}));
 assert.ok(!seatGate({window:{...seatContext.window,SanjoFestivalPlaying:()=>true}}));
 let calls=0;
 const ctx={hearthSeats:seatGate(),voice:null,isBrowsing:()=>true,talker:()=>null,
   document:{hidden:false},reduced:{matches:false},s:{},cast:{people},quietSecond:example,
   window:{SanjoQuiet:{hearthPeerGlance:(...args)=>{calls++;return Q.hearthPeerGlance(...args)}}}};
 assert.deepEqual(evaluate(peerExpr,ctx),Q.hearthPeerGlance(people,example));
 assert.equal(calls,1);
 for(const patch of [{hearthSeats:seatGate({liveRoom:false})},{talker:()=> 'bro'},
   {talker:()=> 'tada'},{document:{hidden:true}},{reduced:{matches:true}},
   {s:{story:true}},{s:{storyCaption:'text'}},{s:{away:{bro:true}}}])
   assert.ok(!evaluate(peerExpr,{...ctx,...patch}));
 assert.equal(calls,1);
