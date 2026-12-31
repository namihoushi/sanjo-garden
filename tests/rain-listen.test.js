'use strict';
const assert=require('node:assert/strict'),Life=require('../life.js'),Env=require('../env.js'),Stage=require('../stage-model.js');
const start=Date.parse('2027-06-01T00:00:00+09:00'),S=Life.SLOT;
const weather=kind=>t=>{const g=Env.at(t);return {...g,weather:{...g.weather,kind}};};
const seen=new Set(),records=new Set(),attention={尊氏:new Set(),直义:new Set()};let alone=0,starts=0;
for(const seed of ['rain-rest-test','rain-second','rain-third']){
const state={livingHistory:{seed}};
for(let t=start;t<start+12*86400000;t+=S){
  Life.advance(state,t,t+S,weather('rain'));
  const h=state.livingHistory,slot=h.cursor,g=weather('rain')(t+S);
  for(const [who,id,other] of [['尊氏','bro','直义'],['直义','tada','尊氏']]){
    const a=h.actors[who];
    if(a?.id!=='rain-listen'||a.status!=='active')continue;
    seen.add(who);starts++;
    assert.equal(a.intent,'rest');assert.equal(a.scene,'veranda');assert.equal(a.since,slot);assert.equal(a.until,slot+1);
    assert.ok(!h.invitation||h.invitation.from!==who);
    if(h.actors[other]?.scene!=='veranda')alone++;
    const before=JSON.stringify(state),p=Stage.layout('veranda',state).people.find(p=>p.id===id);
    assert.ok(p.visible);assert.equal(p.pose,'watch');assert.equal(p.outdoor,false);assert.equal(p.toward,1);
    assert.equal(JSON.stringify(state),before);
    const rows=h.recent.filter(e=>e.id==='rain-listen'&&e.date===g.date&&e.participants.includes(who));
    assert.equal(rows.length,1);assert.equal(rows[0].participants.length,1);assert.equal(rows[0].scene,'veranda');
    assert.ok(rows[0].text.startsWith(who));
    assert.match(rows[0].text,/雨/);
    attention[who].add(rows[0].text);
    records.add(seed+who+g.date);
    const copy=JSON.parse(before);copy.livingHistory.actors[other].scene='study';
    const cast=Stage.layout('veranda',copy);
    assert.equal(cast.people.find(p=>p.id===id).pose,'watch');
    assert.equal(cast.people.find(p=>p.id!==id).visible,false);
  }
}}
console.log('rain listening starts',starts,'natural separate-room starts',alone,'person-days',records.size);
assert.equal(seen.size,2);assert.ok(records.size>=2);
for(const who of ['尊氏','直义']){
  assert.equal(attention[who].size,3,who+' should have two personal rain details and an ordinary record');
}
assert.ok([...attention.尊氏].some(s=>s.includes('屋檐与庭中')));
assert.ok([...attention.直义].some(s=>s.includes('疏密')));
for(const kind of ['clear','snow']){
 const dry={livingHistory:{seed:'rain-rest-test'}};
 for(let t=start;t<start+3*86400000;t+=S){
  Life.advance(dry,t,t+S,weather(kind));
  assert.ok(Object.values(dry.livingHistory.actors).every(a=>a.id!=='rain-listen'));
 }
}
const batch={livingHistory:{seed:'rain-rest-test'}},chunks={livingHistory:{seed:'rain-rest-test'}},end=start+3*86400000;
Life.advance(batch,start,end,weather('rain'));
for(let t=start;t<end;t+=S)Life.advance(chunks,t,t+S,weather('rain'));
assert.equal(JSON.stringify(batch),JSON.stringify(chunks));
const before=JSON.stringify(batch);Life.advance(batch,start,end,weather('rain'));assert.equal(JSON.stringify(batch),before);
console.log('rain listening: both characters, no invitations, dry/snow gate, deterministic settlement');
