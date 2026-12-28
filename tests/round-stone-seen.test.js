'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {shareRoundStone,advance,');
const root={SanjoDepth:{memorial(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const share=root.SanjoLife.shareRoundStone;
assert.equal(typeof share,'function');
const g={date:'2027-04-15',period:'morning',season:{name:'春'},weather:{kind:'clear'}};
const make=(slot,study=false)=>({recent:[],years:{},actors:{
 '尊氏':{id:study?'jizo':'tea',scene:study?'study':'veranda',status:'active',since:slot-1,until:slot+1},
 '直义':{id:study?'reading':'rest',scene:study?'study':'veranda',status:'active',since:slot-1,until:slot+1}},
 depth:{items:{stone:{author:'尊氏',source:'stream',place:study?'study':'veranda',slot:10,date:'2027-04-10',uses:{},...(study?{firstUse:20,position:'paper'}:{})}}}});
for(const study of [false,true]){
 let count=0;
 for(let slot=100;slot<500;slot++){
  const h=make(slot,study),before=JSON.stringify(h.actors),stone=h.depth.items.stone,original=JSON.stringify(stone);
  share(h,g,slot);
  assert.equal(JSON.stringify(h.actors),before);
  if(!h.recent.length){assert.equal(JSON.stringify(stone),original);continue;}
  count++;
  const row=h.recent[0];
  assert.equal(row.id,'round-stone-seen');
  assert.equal(row.scene,stone.place);
  assert.deepEqual([...row.participants],['尊氏','直义']);
  assert.equal(row.fact,'stone-seen');
  assert.equal(stone.seenTogether,slot);
  const {seenTogether,...rest}=stone;
  assert.equal(JSON.stringify(rest),original);
  share(h,g,slot+1);
  assert.equal(h.recent.length,1);
  for(const mutate of [
    x=>delete x.depth.items.stone,
    x=>x.depth.items.stone.author='直义',
    x=>x.depth.items.stone.source='study',
    x=>x.depth.items.stone.slot=slot,
    x=>x.depth.items.stone.seenTogether=slot-2,
    x=>x.depth.items.stone.position='floor',
    x=>x.actors['尊氏'].until=slot,
    x=>x.actors['直义'].scene='pines',
    x=>x.actors['直义'].status='interrupted',
    x=>x.invitation={},
    x=>x.recent.push({slot})
  ]){
    const bad=make(slot,study);mutate(bad);
    const snapshot=JSON.stringify(bad);share(bad,g,slot);
    assert.equal(JSON.stringify(bad),snapshot);
  }
  const night=make(slot,study),snapshot=JSON.stringify(night);
  share(night,{...g,period:'night'},slot);assert.equal(JSON.stringify(night),snapshot);
  if(study){
    const bad=make(slot,true);delete bad.depth.items.stone.firstUse;
    const snapshot=JSON.stringify(bad);share(bad,g,slot);assert.equal(JSON.stringify(bad),snapshot);
  }else{
    const bad=make(slot,false),snapshot=JSON.stringify(bad);
    share(bad,{...g,weather:{kind:'rain'}},slot);assert.equal(JSON.stringify(bad),snapshot);
  }
 }
 assert.ok(count>0&&count<400);
 console.log((study?'study':'veranda')+': '+count+' witnessed encounters in 400 slots');
}
console.log('round stone: real provenance, one witnessed event, no move or activity change');
