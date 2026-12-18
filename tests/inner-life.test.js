const assert=require('node:assert/strict');
const I=require('../inner-life'),D=require('../daybook'),L=require('../life'),E=require('../env');
const t=Date.parse('2027-01-01T00:00:00+09:00'),day=86400000;
function run(step,away=false){
  let s={away:{cat:away}};
  D.enable(s,t,E.at);
  for(let i=0;i<90;i+=step){
    L.advance(s,t+i*day,t+(i+step)*day,E.at);
    s=JSON.parse(JSON.stringify(s));
  }
  return s;
}
const s=run(90),split=run(3),w=s.livingHistory.inner;
assert.deepEqual(w,split.livingHistory.inner);
assert.deepEqual(s.daybook,split.daybook);
const pages=Object.values(s.daybook.pages);
const art=pages.filter(p=>p.home.landscape),water=pages.filter(p=>p.home.banks);
assert.ok(art.length>1&&water.length>1);
assert.ok(new Set(art.map(p=>I.painting(p.home.landscape))).size>1);
assert.ok(art.some(p=>p.home.landscape.cat));
assert.ok(!Object.values(run(90,true).daybook.pages).some(p=>p.home.landscape?.cat));
for(const page of water){
  const [a,b]=page.home.banks;
  assert.ok(a.date<b.date&&b.date<page.date&&a.high!==b.high);
}
for(const p of Object.values(w.people)){
  assert.ok(p.company>=0&&p.company<=1&&p.memories.length<=18);
  assert.ok(p.memories.every(m=>m.together||w.people[m.who]===p));
}
assert.ok(w.people['直义'].memories.some(m=>m.title==='夹卷'));
console.log(art.length,'sketches',water.length,'comparisons, split simulation and cat absence OK');
