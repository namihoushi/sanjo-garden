'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require.resolve('../life.js'),'utf8');
// Expose the actual private finish function only in this isolated test.
const source = src.replace('const api = {advance,','const api = {finish,advance,');
assert.notEqual(source,src);
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const Life=root.SanjoLife, date='2027-10-15', g={date,season:{name:'秋'}};
function settle(stage,n=2,recent=[],opts={}){
  const who=opts.who||'直义', id=opts.id||'flowers';
  const h={active:{[who]:{id,n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[...recent]};
  const actor={id,scene:opts.scene||'veranda',observed:stage};
  const before=JSON.stringify(actor);
  Life.finish(h,who,actor,g,opts.slot??12);
  assert.equal(JSON.stringify(actor),before);
  assert.equal(h.recent.length,recent.length+1);
  assert.equal(h.counts[id],1);
  assert.equal(h.recent.at(-1).fact,stage||null);
  const snapshot=JSON.stringify(h);
  Life.finish(h,who,actor,g,(opts.slot??12)+1);
  assert.equal(JSON.stringify(h),snapshot);
  return h;
}
for(const [stage,word] of [['shoot','小芽'],['leaf','叶片'],['flower','花瓣'],['fruit','果实'],['dormant','枝叶']]){
  for(let n=0;n<4;n++){
    const h=settle(stage,n);
    assert.ok(h.recent.at(-1).text.includes(n===3?'札记':n===2?word:n===0&&stage==='leaf'?'新叶':n===1&&stage==='leaf'?'叶缘':n===0&&stage==='flower'?'山茶花':n===0&&stage==='fruit'?'果实':word),h.recent.at(-1).text);
    assert.equal(h.recent.at(-1).done,n===3);
    assert.equal(h.traces.flowers||0,n===3?1:0);
  }
}
const row=(fact,d='2027-10-14',participants=['直义'])=>({id:'flowers',fact,date:d,participants});
const textOf=h=>h.recent.at(-1).text;
assert.ok(textOf(settle('shoot',2,[row('shoot')])).includes('仍愿意多看一回'));
assert.ok(textOf(settle('leaf',2,[row('shoot')])).includes('先记下差别'));
for(const r of [row('shoot',date),row('shoot','2027-10-16'),row('shoot','2027-10-07'),row('shoot','2027-10-14',['尊氏']),row('unknown'),{...row('shoot'),id:'shoot-guess'}])
  assert.ok(!textOf(settle('leaf',2,[r])).includes('；'));
for(const stage of [undefined,'unknown','toString'])
  assert.ok(textOf(settle(stage)).includes('再看一次，记下疑问'));
assert.ok(!textOf(settle('shoot',2,[row('shoot')],{scene:'study'})).includes('小芽'));
assert.ok(textOf(settle(null,1,[],{id:'reading',scene:'study'})).includes('读过一段并思索'));
assert.equal(Life.projects.find(p=>p.id==='flowers').steps.length,4);
console.log('flower observation: stage-aware notes, witnessed comparison, old saves, completion and duplicate settlement OK');

 // Closing is an optional private choice, not a claim of future observations.
const endings={shoot:'不急着给它定名',leaf:'尚不明白的叶脉',flower:'今日只想再欣赏片刻',fruit:'不凭今日的形态推断成熟的日子',dormant:'暂不推断何时会有新芽'};
const counts={};
for(const [stage,phrase] of Object.entries(endings)){
  let variants=0;
  for(let slot=20;slot<220;slot++){
    const a=settle(stage,3,[],{slot}), b=settle(stage,3,[],{slot});
    const row=a.recent.at(-1);
    if(row.text.includes(phrase)) variants++;
    assert.equal(row.done,true);
    assert.equal(row.participants.join(','),'直义');
    assert.equal(a.traces.flowers,1);
    assert.equal(a.objects.flowers.author,'直义');
    assert.equal(a.active['直义'],undefined);
    assert.equal(JSON.stringify(a),JSON.stringify(b));
    assert.ok(!textOf(settle(stage,2,[],{slot})).includes(phrase));
    assert.ok(!textOf(settle(stage,3,[],{slot,scene:'study'})).includes(phrase));
    assert.ok(!textOf(settle(stage,3,[],{slot,who:'尊氏'})).includes(phrase));
  }
  assert.ok(variants>0&&variants<200,stage);
  counts[stage]=variants;
}
for(const stage of [undefined,'unknown','toString'])assert.ok(textOf(settle(stage,3,[],{slot:30})).includes('收起本轮观察札记'));
console.log('flower closing variants per 200 slots:',JSON.stringify(counts));
