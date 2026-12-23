'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {versionInSync}=require('./source-shape');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const Q=require('../quiet-life.js');
const h={cursor:110,actors:{'尊氏':{status:'active',scene:'study',id:'jizo',since:107,until:120},
  '直义':{status:'active',scene:'study',id:'reading',since:109,until:120}},
  recent:[{id:'leave-margin',slot:110,scene:'study',participants:['尊氏','直义']}]};
const old={tada:{kind:'reading',step:1},bro:{kind:'jizo',step:1}};
const next={...old,margin:'bro'};
const before=JSON.stringify({h,old,next});
const ink=[{selector:'[data-inkstone]',dx:-14,dy:0}];
assert.deepEqual(Q.deskMarginMotion(h,old,next),ink);
assert.deepEqual(Q.deskMarginMotion(h,{...old,margin:null},next),ink);
for(const [a,b] of [[null,next],[old,old],[next,next],[{...old,margin:'tada'},next],
 [old,{...next,slide:true}],[{...old,slide:true},next],[old,null]])
  assert.deepEqual(Q.deskMarginMotion(h,a,b),[]);
for(const change of [{recent:[]},{cursor:111},{invitation:{}},{recent:[{...h.recent[0],scene:'veranda'}]},
 {recent:[{...h.recent[0],participants:['尊氏']}]},{recent:[{...h.recent[0],id:'return-margin'}]},
 {actors:{...h.actors,'直义':{...h.actors['直义'],scene:'veranda'}}},
 {actors:{...h.actors,'尊氏':{...h.actors['尊氏'],status:'interrupted'}}},
 {actors:{...h.actors,'尊氏':{...h.actors['尊氏'],until:110}}}])
  assert.deepEqual(Q.deskMarginMotion({...h,...change},old,next),[]);
assert.equal(JSON.stringify({h,old,next}),before);
assert.ok(!Q.desk(old).includes('data-inkstone'));
assert.ok(Q.desk(next).includes('data-inkstone="" transform="translate(492 340)"'));
// The later courtesy shifts Tadayoshi's manuscript, not Takauji's inkstone back.
const returned={...next,margin:'tada'};
const returnHistory={...h,recent:[{...h.recent[0],id:'return-margin'}]};
const restored=Q.desk(returned);
assert.ok(restored.includes('data-inkstone="" transform="translate(492 340)"'));
assert.ok(restored.includes('data-manuscript="reading" transform="translate(-12 -10)"'));
assert.ok(restored.includes('<g transform="translate(16 -10)"><path d="M401 355'));
assert.deepEqual(Q.deskMarginMotion(returnHistory,next,returned),[{selector:'[data-manuscript]',dx:12,dy:0}]);
assert.deepEqual(Q.deskMarginMotion(returnHistory,null,returned),[]);
assert.ok(!Q.desk({...old,margin:'unknown'}).includes('data-inkstone'));
const art=read('assets/study.svg');
assert.ok(art.includes('<rect x="478" y="350"'));
assert.ok(read('presentation.js').includes("id:'roomPrint',transform:'translate(0 -10)'"));
assert.equal(492+ink[0].dx,478);
versionInSync(read('index.html'),read('sw.js'),'quiet-life.js');
console.log('leave-margin: live inkstone motion, no replay, correct print coordinates');
