'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {finish,advance,');
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const L=root.SanjoLife,who='直义',date='2027-10-15',g={date,season:{name:'秋'}};
function run(slot,n=1,name=who,scene='study'){
  const h={active:{[name]:{id:'sutra',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[],milestones:[],depth:{items:{}}};
  L.finish(h,name,{id:'sutra',scene},g,slot);
  return h;
}
const kinds={plain:0,check:0,spacing:0};
for(let slot=2;slot<=240;slot++){
  const h=run(slot),row=h.recent.at(-1),t=row.text;
  const kind=t==='直义 · 核对经卷原文与方才抄下的数行，再继续落笔'?'check':
    t==='直义 · 略放慢笔势，留意字与字之间的疏密，抄写数行'?'spacing':'plain';
  kinds[kind]++;
  if(kind==='plain')assert.equal(t,'直义 · 抄写数行');
  assert.equal(row.done,false);
  assert.deepEqual([...row.participants],[who]);
  assert.equal(h.active[who].n,2);
  assert.equal(h.counts.sutra,1);
  assert.equal(h.traces.sutra,undefined);
  assert.equal(h.objects.sutra,undefined);
  assert.equal(h.milestones.length,0);
  assert.equal(JSON.stringify(h),JSON.stringify(run(slot)));
  assert.equal(run(slot,1,'尊氏').recent.at(-1).text,'尊氏 · 抄写数行');
  assert.equal(run(slot,1,who,'veranda').recent.at(-1).text,'直义 · 抄写数行');
  assert.equal(run(slot,0).recent.at(-1).text,'直义 · 展卷研墨');
  const final=run(slot,2);
  assert.equal(final.recent.at(-1).text,'直义 · 收起这一卷');
  assert.equal(final.recent.at(-1).done,true);
  assert.equal(final.traces.sutra,1);
  assert.equal(final.active[who],undefined);
  const before=JSON.stringify(h);
  L.finish(h,who,{id:'sutra',scene:'study'},g,slot+1);
  assert.equal(JSON.stringify(h),before);
}
assert.ok(kinds.plain&&kinds.check&&kinds.spacing);
console.log('sutra copying choices',kinds);
