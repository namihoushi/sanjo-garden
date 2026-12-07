const assert=require('node:assert/strict');
const Meta=require('../meta-engine.js');
const events=require('../content/meta-events.js');
const now=Date.parse('2027-03-01T13:00:00+09:00');
const state=()=>({livingHistory:{actors:{'直义':{id:'rest'},'尊氏':{id:'rest'}}}});
const common={now,date:'2027-03-01',scene:'veranda',visible:true,leader:true,idle:true,together:true,visibleMinutes:30,weather:'clear',period:'afternoon'};
const never=()=>1, always=()=>0;
const only=id=>events.filter(e=>e.id===id);
{
  const s=state();
  Meta.upgrade(s);
  assert.deepEqual(s.metaLife.changes,['pines']);
  assert.equal(Meta.settle(s,{...common,visible:false},always),null);
  assert.equal(Meta.settle(s,{...common,leader:false},always),null);
  assert.equal(Meta.settle(s,{...common,idle:false},always),null);
  assert.equal(Meta.settle(s,{...common,together:false},always),null);
  assert.equal(Meta.settle(s,{...common,visibleMinutes:17},always,only('guest')),null);
  const event=Meta.settle(s,common,always,only('guest'));
  assert.equal(event.row.effect,'third-bowl');
  assert.equal(event.lines.length,2);
  assert.ok(event.row.until>now);
  const restored=JSON.parse(JSON.stringify(s));
  assert.equal(Meta.settle(restored,common,always),null);
  assert.equal(Meta.settle(restored,{...common,now:now-600000},always),null);
}
{
  const s=state();
  Meta.upgrade(s);
  assert.ok(!Meta.settle(s,common,always,only('gift')));
  assert.ok(!Meta.offer(s,'__proto__',common.date));
  const gift=Meta.offer(s,'paper',common.date);
  assert.ok(!Meta.offer(s,'flowers',common.date));
  const event=Meta.settle(s,common,always,only('gift'));
  assert.equal(event.row.returned.gift,gift.id);
  assert.equal(event.row.returned.kind,'小画');
  assert.equal(s.metaLife.gifts[0].returned,common.date);
}
{
  const s={};
  Meta.upgrade(s);
  assert.equal(Meta.settle(s,{...common,scene:'pines'},always,only('new-path')),null);
  const old=state();
  Meta.upgrade(old);
  assert.ok(!Meta.settle(old,{...common,scene:'study'},always,only('works-office')));
  assert.ok(Meta.settle(old,{...common,scene:'pines'},always,only('new-path')));
  const later={...common,now:now+6*86400000,date:'2027-03-07'};
  assert.ok(Meta.settle(old,{...later,scene:'study'},always,only('works-office')));
  assert.ok(!Meta.settle(old,{...later,scene:'pines'},always,only('new-path')));
}
{
  const s=state();
  assert.ok(!Meta.settle(s,{...common,scene:'stream'},always,only('pattern')));
  s.livingHistory.depth={notes:{'直义':{water:{question:{status:'supported'}}}}};
  assert.ok(Meta.settle(s,{...common,scene:'stream'},always,only('pattern')));
}
{
  const s=state();
  assert.ok(!Meta.settle(s,common,never,only('plain-day')));
  assert.ok(!Meta.settle(s,common,always,only('plain-day')));
  assert.ok(Meta.settle(s,{...common,now:now+300000},always,only('plain-day')));
}
console.log('All six meta events passed provenance, session, cooldown and effect tests.');
