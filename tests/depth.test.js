const assert=require('node:assert/strict');
const Life=require('../life.js');
const Env=require('../env.js');
const DAY=86400000;
const start=Date.parse('2026-01-01T00:00:00+09:00');
const envCache=new Map();
function environment(ms){
  if(!envCache.has(ms))envCache.set(ms,Env.at(ms));
  return envCache.get(ms);
}
const fingerprints=new Set();
for(const seed of ['pine','paper','quiet']){
  const s={livingHistory:{seed},items:{'玩家所赠':{n:1}},chronicle:[{text:'旧回忆'}]};
  const months={};
  const traces=[];
  let previous=0;
  const started=performance.now();
  for(let day=0;day<1096;day++){
    const from=start+day*DAY;
    Life.advance(s,from,from+DAY,environment);
    const h=s.livingHistory;
    for(const e of h.recent.filter(e=>e.slot>previous)) {
      assert.ok(/^\d{4}-\d\d-\d\d$/.test(e.date));
      assert.ok(e.slot<=h.cursor);
      if(['share-bird','notice-bird','show-painting','stone-paper','seedling'].includes(e.id))
        traces.push(e);
      if(e.done) months[e.id]=(months[e.id] || 0)+1;
    }
    previous=h.cursor;
  }
  const h=s.livingHistory,d=h.depth;
  assert.ok(Object.keys(d.years).length>=3,'annual traces span all three years');
  assert.ok(traces.some(e=>e.id==='seedling' && e.date.slice(0,4)!==String(d.seeds.year)));
  assert.ok(d.items.stone.slot<d.items.stone.firstUse && d.items.stone.place==='study');
  assert.ok(d.items.painting.date<=d.items.painting.shown && d.items.painting.shown<d.items.painting.placed);
  assert.ok(h.habits['pine-watch-together']>10);
  assert.ok(Object.values(months).length>=7 && Object.values(months).every(n=>n>8));
  for(const r of Object.values(d.recalls)){
    assert.ok(r.source<=r.slot);
    assert.equal(r.participants.length,2);
    assert.ok(traces.some(e=>e.id==='share-bird' && e.slot===r.slot && e.fact===r.fact));
  }
  assert.ok(d.notes['直义'].water.question.samples.high && d.notes['直义'].water.question.samples.low);
  assert.equal(s.items['玩家所赠'].n,1);
  assert.equal(s.chronicle[0].text,'旧回忆');
  fingerprints.add(JSON.stringify(months));
  const bytes=Buffer.byteLength(JSON.stringify(s));
  assert.ok(bytes<300000);
  console.log(seed,JSON.stringify(months),bytes+' B',Math.round(performance.now()-started)+' ms');
}
assert.equal(fingerprints.size,3);
console.log('Three seeds, three years each: evidence, provenance, growth, variation and save bound passed.');
