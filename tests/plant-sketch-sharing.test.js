'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root={SanjoDepth:{memorial(){}},SanjoEveryday:{activities:{}}};
const source=fs.readFileSync(require.resolve('../life.js'),'utf8');
assert.ok(source.includes(')sharePlantSketch(h,g,slot);'));
vm.runInNewContext(source.replace('const api = {advance,','const api = {sharePlantSketch,advance,'),root);
const share=root.SanjoLife.sharePlantSketch;
const date='2026-12-19', g={date,period:'noon',weather:{kind:'clear'},season:{name:'冬'}};
const prior={id:'flowers',source:'simulation',participants:['直义'],fact:'leaf',plantSketch:'leaf',date:'2026-12-18',slot:1};
function make(row=prior){
  return {seed:'ink',actors:{'尊氏':{id:'birds',scene:'veranda',status:'active'},'直义':{id:'flowers',scene:'veranda',status:'active'}},recent:row?[structuredClone(row)]:[],milestones:[],years:{}};
}
let accepted=0,declined=0,privateCount=0;
for(let slot=2;slot<502;slot++){
  const h=make(), before=JSON.stringify(h), actors=JSON.stringify(h.actors);
  share(h,g,slot);
  assert.equal(JSON.stringify(h.actors),actors);
  assert.equal(JSON.stringify(h.recent[0]),JSON.stringify(prior));
  if(h.recent.length===1){privateCount++;assert.equal(JSON.stringify(h),before);continue;}
  const row=h.recent.at(-1);
  assert.equal(row.source,'simulation');assert.equal(row.scene,'veranda');
  assert.equal(row.participants.join(','),'尊氏,直义');
  assert.equal(row.plantSketch,undefined);assert.equal(h.milestones.length,1);
  if(row.id==='plant-sketch-seen'){accepted++;assert.equal(row.fact,'plant-sketch-view');assert.equal(row.sketchSubject,'leaf');assert.ok(row.text.includes('新叶'));assert.equal(h.milestones[0].sketchSubject,'leaf');}
  else{declined++;assert.equal(row.sketchSubject,undefined);assert.equal(row.id,'plant-sketch-decline');assert.equal(row.fact,null);assert.ok(!row.text.includes('淡墨'));}
  const saved=JSON.stringify(h);
  share(h,g,slot);share(h,g,slot+1);assert.equal(JSON.stringify(h),saved);
  h.recent=[structuredClone(prior)];const retained=JSON.stringify(h);
  share(h,g,slot+2);assert.equal(JSON.stringify(h),retained);
  const replay=make();share(replay,g,slot);assert.equal(JSON.stringify(replay.recent.at(-1)),JSON.stringify(row));
}
assert.ok(accepted&&declined&&privateCount);
for(let slot=2;slot<102;slot++){
  for(const patch of [{source:'manual'},{participants:['尊氏']},{participants:['直义','尊氏']},{plantSketch:null},{fact:'fruit'},{date},{date:'2026-12-20'},{date:'2026-12-11'},{slot:undefined},{slot:999},{id:'look'},{fact:'unknown',plantSketch:'unknown'}]){
    const h=make({...prior,...patch});share(h,g,slot);assert.equal(h.recent.length,1);
  }
  for(const [who,patch] of [['尊氏',{status:'paused'}],['直义',{scene:'study'}],['尊氏',{id:'nap'}],['直义',{intent:'routine'}],['直义',{id:'sutra'}]]){
    const h=make();Object.assign(h.actors[who],patch);share(h,g,slot);assert.equal(h.recent.length,1);
  }
  for(const patch of [{period:'night'},{weather:{kind:'rain'}},{weather:{kind:'snow'}}]){
    const h=make();share(h,{...g,...patch},slot);assert.equal(h.recent.length,1);
  }
  const h=make();h.invitation={from:'尊氏'};share(h,g,slot);assert.equal(h.recent.length,1);
  const occupied=make();occupied.recent.push({slot,id:'other'});share(occupied,g,slot);assert.equal(occupied.recent.length,2);
  const empty=make(null);share(empty,g,slot);assert.equal(empty.recent.length,0);
}
// Every real subject survives serialization; the current garden is irrelevant.
for(const [subject,label] of Object.entries({shoot:'小芽',leaf:'新叶',flower:'花瓣',fruit:'果实',dormant:'枝叶'})){
  let seen=0;
  for(let slot=2;slot<502;slot++){
    const h=make({...prior,fact:subject,plantSketch:subject});h.garden={plant:{stage:'other'}};
    share(h,g,slot);
    const row=h.recent.at(-1);
    if(row.id==='plant-sketch-seen'){
      seen++;assert.equal(row.sketchSubject,subject);assert.ok(row.text.includes(label));
      assert.equal(JSON.parse(JSON.stringify(h)).milestones[0].sketchSubject,subject);
      assert.equal(row.plantSketch,undefined);
    }else assert.equal(row.sketchSubject,undefined);
  }
  assert.ok(seen);
}
console.log('plant sketch sharing: '+accepted+' seen, '+declined+' declined, '+privateCount+' private/no event; replay, boundaries and retention OK');
