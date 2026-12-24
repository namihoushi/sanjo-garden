'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const [bx,by,bs]=M.spaces.robata.bro,[tx,ty,ts]=M.spaces.robata.tada,[cx,cy]=M.spaces.robata.cat;
const bro=Object.freeze({id:'bro',visible:true,pose:'sit',x:bx,y:by,scale:bs,toward:-1});
const tada=Object.freeze({id:'tada',visible:true,pose:'sit',x:tx,y:ty,scale:ts,toward:1});
const cat=Object.freeze({visible:true,action:'sleep',x:cx,y:cy});
const cast=Object.freeze({people:Object.freeze([bro,tada]),cat});
const before=JSON.stringify(cast);
for(const kind of ['rain','snow','clear','cloudy']){
 for(let minutes=1160;minutes<=1195;minutes++){
  const g={period:'night',minutes,weather:{kind}};
  const plan=M.hearthSideSeats(g,cast);
  const expected=['rain','snow'].includes(kind)&&minutes>=1170&&minutes<1185;
  assert.equal(!!plan,expected);
  if(plan){
   assert.deepEqual(plan,{tada:{x:704,y:350,scale:.72,toward:-1}});
   assert.ok(plan.tada.x-bx>=120); // conservative painted widths from #308
   assert.ok(plan.tada.x-60>522&&plan.tada.x+60<800);
   assert.ok(!Object.hasOwn(plan,'bro')&&!Object.hasOwn(plan,'cat'));
  }
 }
}
assert.equal(JSON.stringify(cast),before);
const g={period:'night',minutes:1173,weather:{kind:'rain'}};
for(const patch of [{visible:false},{pose:'recline'},{pose:'walk'},{company:'lean'},{outdoor:true},{x:300},{y:400}]){
 assert.equal(M.hearthSideSeats(g,{...cast,people:[bro,{...tada,...patch}]}),null);
}
for(const patch of [{action:'near'},{action:'watch'},{x:600},{y:390}])
 assert.equal(M.hearthSideSeats(g,{...cast,cat:{...cat,...patch}}),null);
assert.ok(M.hearthSideSeats(g,{...cast,cat:{...cat,visible:false}}));
assert.ok(M.hearthSideSeats(g,{...cast,people:[bro,{...tada,pose:'talk'}]}));
assert.equal(M.hearthSideSeats({...g,period:'afternoon'},cast),null);
assert.equal(M.hearthSideSeats(g,{people:[bro],cat}),null);
assert.ok(M.hearthSeatCrossing('robata',tada,{...tada,x:704}));
assert.ok(M.hearthSeatCrossing('robata',{...tada,x:704},tada));
assert.ok(!M.hearthSeatCrossing('robata',bro,{...bro,x:710}));
assert.ok(!M.hearthSeatCrossing('veranda',tada,{...tada,x:704}));
assert.ok(!M.hearthSeatCrossing('robata',tada,{...tada,x:250}));
const p=read('presentation.js');
assert.ok(p.includes("scene==='robata'&&winterEvening&&calm&&"));
assert.ok(p.includes("M.hearthSideSeats(garden(),cast)"));
assert.ok(p.includes("!M.hearthSeatCrossing(scene,r.last,p)"));
// A crossing fades out in place and back in on the new seat (Claude, 2026-12-24); no transform keyframe ever lies between the two seats.
const fade=p.slice(p.indexOf("M.hearthSeatCrossing(scene,r.last,p)){"));
assert.ok(fade.includes("opacity:0,offset:.5}")&&fade.includes("duration:600"));
assert.equal((fade.slice(0,fade.indexOf('duration:600')).match(/transform:css\(/g)||[]).length,4);
// The outer 円座 is painted in assets/robata.svg (Claude, 2026-12-24), centred 6 below the anchor, and no longer drawn twice.
assert.ok(!p.includes('data-hearth-outer-seat'));
assert.ok(read('assets/robata.svg').includes('<ellipse cx="'+M.hearthOuterSeat[0]+'" cy="'+(M.hearthOuterSeat[1]+6+10)+'" rx="44" ry="11"'));
for(const name of ['stage-model.js','presentation.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}
