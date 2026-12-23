'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const h={cursor:110,actors:{'尊氏':{status:'active',scene:'study',id:'jizo',since:107,until:120},
  '直义':{status:'active',scene:'study',id:'reading',since:109,until:120}},
  recent:[{id:'return-margin',slot:110,scene:'study',participants:['尊氏','直义']}]};
const old={margin:'bro',tada:{kind:'reading',step:1},stone:true,position:'paper'};
const next={...old,margin:'tada'};
const before=JSON.stringify({h,old,next});
const paper={selector:'[data-manuscript]',dx:12,dy:0};
const stone={selector:'[data-paperweight]',dx:12,dy:0};
assert.deepEqual(Q.deskMarginMotion(h,old,next),[paper,stone]);
assert.deepEqual(Q.deskMarginMotion(h,old,{...next,stone:false}),[paper]);
assert.deepEqual(Q.deskMarginMotion(h,{...old,position:'floor'},{...next,position:'floor'}),[paper]);
for(const [a,b] of [[null,next],[next,next],[old,old],[old,null],[{...old,slide:true},next],
  [old,{...next,slide:true}],[old,{...next,tada:null}],[old,{...next,tada:{kind:'sutra'}}]])
  assert.deepEqual(Q.deskMarginMotion(h,a,b),[]);
for(const change of [{recent:[]},{cursor:111},{invitation:{}},{recent:[{...h.recent[0],scene:'veranda'}]},
  {recent:[{...h.recent[0],participants:['直义']}]},{recent:[{...h.recent[0],id:'leave-margin'}]},
  {actors:{...h.actors,'直义':{...h.actors['直义'],scene:'veranda'}}},
  {actors:{...h.actors,'尊氏':{...h.actors['尊氏'],status:'interrupted'}}},
  {actors:{...h.actors,'尊氏':{...h.actors['尊氏'],until:110}}}])
  assert.deepEqual(Q.deskMarginMotion({...h,...change},old,next),[]);
assert.equal(JSON.stringify({h,old,next}),before);
const a=Q.desk(old),b=Q.desk(next);
assert.ok(a.includes('data-manuscript="reading" transform="translate(0 3)"'));
assert.ok(b.includes('data-manuscript="reading" transform="translate(-12 3)"'));
assert.ok(a.includes('data-paperweight="" transform="translate(331 353)"'));
assert.ok(b.includes('data-paperweight="" transform="translate(319 353)"'));
const p=read('presentation.js');
assert.ok(p.includes('live?SanjoQuiet.deskMarginMotion(s.livingHistory,liveDeskDetail,detail):[]'));
assert.ok(p.includes('liveDeskDetail=live?detail:null'));
assert.ok(p.includes("document.addEventListener('visibilitychange',()=>{liveDeskDetail=null;});"));
assert.ok(p.includes('}else liveDeskDetail=null;'));
assert.ok(p.includes('!manualScene&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&SanjoLife.visible(s)'));
assert.ok(p.includes("desk.querySelector(selector)?.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}]"));
for(const n of ['quiet-life.js','presentation.js']){
 const v=read('index.html').match(new RegExp(n.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(v&&read('sw.js').includes(v));
}
console.log('return-margin: live recorded movement, matching coordinates, and no replay passed');
