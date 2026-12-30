'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../life.js'),'utf8');
const source=src.replace('const api = {advance,','const api = {finish,advance,');
assert.notEqual(src,source);
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const L=root.SanjoLife,who='直义',date='2027-10-15',g={date,season:{name:'秋'}};
const plain='直义 · 读过一段并思索';
const variants=['直义 · 回读方才的一段，想一想前后文如何相接','直义 · 在一处尚未读明白的地方停了片刻，且不急着下结论',plain];
function run(slot,{n=1,person=who,change={},seed='reading'}={}){
  const h={seed,active:{[person]:{id:'reading',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[],milestones:[],depth:{items:{}}};
  const actor={id:'reading',scene:'study',status:'active',intent:'project',since:slot-2,until:slot,...change};
  const before=JSON.stringify(actor);
  L.finish(h,person,actor,g,slot);
  assert.equal(JSON.stringify(actor),before);
  const row=h.recent.at(-1);
  assert.equal(row.participants.join(','),person);
  assert.equal(h.counts.reading,1);
  assert.equal(row.done,n===3);
  assert.equal(h.traces.reading,n===3?1:undefined);
  assert.equal(h.milestones.length,n===3?1:0);
  const snapshot=JSON.stringify(h);
  L.finish(h,person,actor,g,slot+1);
  assert.equal(JSON.stringify(h),snapshot);
  return row.text;
}
const seen=[0,0,0];
for(let slot=10;slot<210;slot++){
  const line=run(slot),kind=variants.indexOf(line);
  assert.ok(kind>=0,line);seen[kind]++;
  assert.equal(run(slot),line);
  for(const change of [{scene:'veranda'},{status:'interrupted'},{intent:'join'},{since:slot},{until:slot+1},{since:null},{until:null}])
    assert.equal(run(slot,{change}),plain);
  assert.equal(run(slot,{person:'尊氏'}),'尊氏 · 读过一段并思索');
  assert.equal(run(slot,{n:0}),'直义 · 翻开书卷');
  assert.equal(run(slot,{n:2}),'直义 · 继续阅读');
  assert.equal(run(slot,{n:3}),'直义 · 读完这一卷');
}
assert.ok(seen.every(Boolean),'both alternative reading choices must occur');
console.log('reading attention choices',seen);
