'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src=fs.readFileSync(require.resolve('../life.js'),'utf8');
const source=src.replace('const api = {advance,','const api = {finish,advance,');
assert.notEqual(source,src);
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const Life=root.SanjoLife, g={date:'2027-10-15',season:{name:'秋'}};
function settle(stage,n,slot,who='尊氏',scene='veranda',id='birds'){
  const h={active:{[who]:{id,n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[]};
  const actor={id,scene,observed:stage};
  const before=JSON.stringify(actor);
  Life.finish(h,who,actor,g,slot);
  assert.equal(JSON.stringify(actor),before);
  assert.equal(h.recent.length,1);
  const row=h.recent[0];
  assert.equal(row.fact,stage||null);
  assert.equal(row.participants.join(','),who);
  assert.equal(h.counts[id],1);
  const done=n===Life.projects.find(p=>p.id===id).steps.length-1;
  assert.equal(row.done,done);
  if(done){
    assert.equal(h.active[who],undefined);
    assert.equal(h.traces[id],1);
    assert.equal(h.objects[id].author,who);
    assert.equal(h.completed[id],g.date);
  }
  else assert.equal(h.active[who].n,n+1);
  const snapshot=JSON.stringify(h);
  Life.finish(h,who,actor,g,slot+1);
  assert.equal(JSON.stringify(h),snapshot);
  return h;
}
const line=h=>h.recent[0].text;
assert.equal(Life.projects.find(p=>p.id==='birds').steps.length,3);
let counts={};
for(const stage of ['away','empty']){
  assert.ok(line(settle(stage,0,20)).includes('松枝间的动静'));
  assert.ok(line(settle(stage,1,20)).includes('是否有动静'));
  let quiet=0;
  for(let slot=20;slot<220;slot++){
    const a=settle(stage,2,slot),b=settle(stage,2,slot);
    assert.equal(JSON.stringify(a),JSON.stringify(b));
    assert.ok(!line(a).includes('静静看了一会儿鸟'));
    assert.ok(line(a).includes('这样坐一会儿也好')||line(a).includes('结束这一轮观鸟'));
    if(line(a).includes('这样坐一会儿也好'))quiet++;
    assert.equal(a.milestones.length,1);
  }
  assert.ok(quiet>0&&quiet<200);
  counts[stage]=quiet;
}
for(const stage of ['building','nesting',undefined,'unknown','toString']){
  assert.ok(line(settle(stage,1,20)).includes('观察飞来的鸟'));
  assert.ok(line(settle(stage,2,20)).includes('静静看了一会儿鸟'));
}
assert.ok(line(settle('away',1,20,'直义')).includes('观察飞来的鸟'));
assert.ok(line(settle('away',1,20,'尊氏','study')).includes('观察飞来的鸟'));
assert.ok(line(settle(null,1,20,'直义','study','reading')).includes('读过一段并思索'));
console.log('bird quiet watch: optional closing per 200 slots',JSON.stringify(counts));
