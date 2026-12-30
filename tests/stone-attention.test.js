'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../life.js'),'utf8');
const source=src.replace('const api = {advance,','const api = {finish,advance,');
assert.notEqual(src,source);
let made=0;
const root={SanjoDepth:{memorial(){},made(){made++}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const L=root.SanjoLife,who='尊氏',g={date:'2027-10-15',season:{name:'秋'}};
const plain='尊氏 · 比较石头的形状';
const choices=['尊氏 · 将石头在掌中转了转，觉得不甚圆的一面反倒有趣','尊氏 · 不急着挑最圆的石头，先留意握在手中的分量',plain];
function run(slot,{n=1,person=who,change={},seed='stone'}={}){
  const h={seed,active:{[person]:{id:'stones',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[],milestones:[],depth:{items:{}}};
  const actor={id:'stones',scene:'stream',status:'active',intent:'project',since:slot-2,until:slot,...change};
  const before=JSON.stringify(actor),calls=made;
  L.finish(h,person,actor,g,slot);
  const row=h.recent.at(-1);
  assert.equal(JSON.stringify(actor),before);
  assert.equal(row.participants.join(','),person);
  assert.equal(row.done,n===2);
  assert.equal(h.counts.stones,1);
  assert.equal(made-calls,n===2?1:0);
  assert.equal(h.milestones.length,n===2?1:0);
  assert.equal(h.objects.stones?.author,n===2?person:undefined);
  assert.deepEqual(Object.keys(h.depth.items),[]);
  const snapshot=JSON.stringify(h);
  L.finish(h,person,actor,g,slot+1);
  assert.equal(JSON.stringify(h),snapshot);
  return row.text;
}
const seen=[0,0,0];
for(let slot=10;slot<110;slot++){
  const line=run(slot),kind=choices.indexOf(line);
  assert.ok(kind>=0,line);seen[kind]++;
  assert.equal(run(slot),line);
  for(const change of [{scene:'study'},{status:'interrupted'},{intent:'join'},{since:slot},{until:slot+1},{since:null},{until:null}])
    assert.equal(run(slot,{change}),plain);
  assert.equal(run(slot,{person:'直义'}),'直义 · 比较石头的形状');
  assert.equal(run(slot,{n:0}),'尊氏 · 沿溪寻找圆石');
  assert.equal(run(slot,{n:2}),'尊氏 · 选出一块喜欢的石头');
}
assert.ok(seen.every(Boolean),'both alternative stone choices must occur');
console.log('stone attention choices',seen);
