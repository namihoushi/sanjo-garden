'use strict';
const assert=require('node:assert/strict'),Q=require('../quiet-life.js');
let hit=null;
for(let token=101;token<1101&&!hit;token+=50){
  for(let b=token-4;b<=token+2&&!hit;b++){
    if(b%5!==2)continue;
    const slot=Math.max(token,b);
    const h={cursor:slot,actors:{'直义':{id:'reading',scene:'study',intent:'project',status:'active',since:token,until:slot+2},'尊氏':{id:'jizo',scene:'study',intent:'project',status:'active',since:b,until:slot+2}}};
    const p={id:'tada',pose:'read',visible:true,token,x:281,y:353,toward:1};
    const peer={id:'bro',pose:'paint',visible:true,token:b,x:437,y:348,toward:-1,studyBrushRest:true};
    for(let t=slot*900;t<(slot+1)*900;t++){
      if(Q.studyReadingPeerGlance(h,p,peer,t)===1){hit={h,p,peer,t};break;}
    }
  }
}
assert.ok(hit,'find actual overlap of independent project pauses');
const {h,p,peer,t}=hit,before=JSON.stringify(hit);
assert.ok(Q.studyReadingRest(h,p,t));
assert.ok(Q.studyBrushRest(h,peer,t));
assert.equal(Q.studyReadingAdjust(h,p,t),false);
assert.equal(Q.studyReadingWindowLook(h,p,t,{open:true}),-1);
assert.equal(Q.studyReadingPeerGlance(h,p,peer,t),1);
for(const patch of [{studyBrushRest:false},{studyWindowLook:-1},{peerLook:-1},{studyPaintShow:true},{studyBookShow:true},{sketchView:true},{sleeveCare:true},{catWatch:true},{visible:false},{pose:'sit'},{token:peer.token+1}])
  assert.equal(Q.studyReadingPeerGlance(h,p,{...peer,...patch},t),0);
for(const patch of [{studyWindowLook:-1},{studyCatOffer:true},{catWatch:true},{peerLook:1},{visible:false},{pose:'write'}])
  assert.equal(Q.studyReadingPeerGlance(h,{...p,...patch},peer,t),0);
assert.equal(Q.studyReadingPeerGlance({...h,invitation:{}},p,peer,t),0);
assert.equal(Q.studyReadingPeerGlance({...h,cursor:h.cursor-1},p,peer,t),0);
for(let n=h.cursor*900;n<(h.cursor+1)*900;n++){
 const phase=(n+p.token%31)%127;
 const want=phase>=85&&phase<87&&Q.studyBrushRest(h,peer,n)?1:0;
 assert.equal(Q.studyReadingPeerGlance(h,p,peer,n),want);
}
assert.equal(JSON.stringify(hit),before);
console.log('Study brush pause: a reader notices an actual independent brush rest');


// Natural scheduler regression: same-start projects must not have mutually
// exclusive pause gates, even though synthetic offset projects could work.
const Life=require('../life.js'),Env=require('../env.js'),Bay=require('../study-bay.js'),Stage=require('../stage-model.js');
const start=Date.parse('2027-01-01T00:00:00+09:00'),state={};
const seenDates=new Set();let naturalSlots=0,seconds=0;
const anchor=Stage.spaces.study;
for(let ms=start;ms<start+365*86400000;ms+=Life.SLOT){
  Life.advance(state,ms,ms+Life.SLOT,Env.at);
  const world=state.livingHistory,b=world.actors['尊氏'],d=world.actors['直义'];
  if(b?.status!=='active'||d?.status!=='active'||b.scene!=='study'||d.scene!=='study'||
     b.id!=='jizo'||d.id!=='reading'||b.since!==d.since||d.since%10!==2)continue;
  const reader={id:'tada',zone:'study',pose:'read',visible:true,token:d.since,x:anchor.tada[0],y:anchor.tada[1],toward:1};
  const painter={id:'bro',zone:'study',pose:'paint',visible:true,token:b.since,x:anchor.bro[0],y:anchor.bro[1],toward:-1};
  const g=Env.at(world.cursor*Life.SLOT+300000),bay=Bay.arrange([reader,painter],g);
  let hits=0;
  for(let second=world.cursor*900;second<(world.cursor+1)*900;second++){
    if(!Q.studyReadingRest(world,reader,second)||Q.studyReadingAdjust(world,reader,second))continue;
    painter.studyBrushRest=Q.studyBrushRest(world,painter,second);
    painter.studyWindowLook=Q.studyWindowLook(world,painter,second,bay);
    painter.peerLook=painter.studyWindowLook?0:Q.studyPeerGlance(world,painter,reader,second);
    reader.studyWindowLook=Q.studyReadingWindowLook(world,reader,second,bay);
    if(Q.studyReadingPeerGlance(world,reader,painter,second)){
      const phase=(second+reader.token%31)%127;
      assert.ok(phase>=90&&phase<92);
      assert.ok(painter.studyBrushRest&&!painter.studyWindowLook&&!painter.peerLook);
      assert.equal(Q.studyReadingPeerGlance(world,reader,{...painter,studyBrushRest:false},second),0);
      assert.equal(Q.studyReadingPeerGlance(world,reader,{...painter,catWatch:true},second),0);
      assert.equal(Q.studyReadingPeerGlance(world,{...reader,studyWindowLook:-1},painter,second),0);
      // The extra reading pause is independent of the painter's presence.
      const solo={...world,actors:{'直义':d}};
      assert.ok(Q.studyReadingRest(solo,reader,second));
      assert.equal(Q.studyReadingPeerGlance(solo,reader,painter,second),0);
      hits++;
    }
    painter.studyWindowLook=0;painter.peerLook=0;reader.studyWindowLook=0;
  }
  if(hits){naturalSlots++;seconds+=hits;seenDates.add(g.date);}
}
assert.ok(naturalSlots>0&&seenDates.size>0,'same-start natural encounters must be reachable');
console.log('Natural same-start brush pause', {naturalSlots,seconds,dates:[...seenDates]});
