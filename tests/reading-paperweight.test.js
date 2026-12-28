'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../life.js'),'utf8');
const source=src.replace('const api = {advance,','const api = {finish,advance,');
assert.notEqual(src,source);
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const Life=root.SanjoLife,g={date:'2027-01-10',season:{name:'冬'}};
const actual=()=>({author:'尊氏',source:'stream',place:'study',slot:1,firstUse:2,useDate:g.date,uses:{'直义':{count:2,last:g.date}}});
function settle(stone,slot,n=2,who='直义',scene='study',id='reading'){
  const h={depth:{items:{stone}},active:{[who]:{id,n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[]};
  const actor={id,scene};
  const before=JSON.stringify(h.depth);
  Life.finish(h,who,actor,g,slot);
  assert.equal(JSON.stringify(h.depth),before);
  assert.equal(h.recent.length,1);
  assert.equal(h.recent[0].participants.join(','),who);
  assert.equal(h.counts[id],1);
  assert.equal(h.recent[0].done,n===Life.projects.find(p=>p.id===id).steps.length-1);
  const snap=JSON.stringify(h);
  Life.finish(h,who,actor,g,slot+1);
  assert.equal(JSON.stringify(h),snap);
  return h.recent[0].text;
}
assert.equal(Life.projects.find(p=>p.id==='reading').steps.length,4);
let seen=0;
for(let slot=20;slot<220;slot++){
  const line=settle(actual(),slot);
  assert.equal(line,settle(actual(),slot));
  assert.ok(line==='直义 · 继续阅读'||line==='直义 · 借案上圆石压住卷角，继续读下去');
  if(line.includes('圆石'))seen++;
  assert.equal(line,settle({...actual(),position:'paper'},slot));
  for(const stone of [undefined,{...actual(),position:'floor'},{...actual(),position:'brush'},{...actual(),position:'unknown'},{...actual(),place:'veranda'},{...actual(),useDate:'2027-01-09'},{...actual(),uses:{}},{...actual(),firstUse:slot},{...actual(),firstUse:null},{...actual(),author:'unknown'},{...actual(),source:'unknown'},{...actual(),slot:2}]){
    assert.equal(settle(stone,slot),'直义 · 继续阅读');
  }
}
assert.ok(seen>0&&seen<200);
assert.equal(settle(actual(),20,0),'直义 · 翻开书卷');
assert.equal(settle(actual(),20,3),'直义 · 读完这一卷');
assert.equal(settle(actual(),20,2,'尊氏'),'尊氏 · 继续阅读');
assert.equal(settle(actual(),20,2,'直义','veranda'),'直义 · 继续阅读');
console.log('reading paperweight: '+seen+'/200 eligible slots');
