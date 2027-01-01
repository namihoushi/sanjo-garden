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
