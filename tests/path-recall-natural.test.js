'use strict';
// Real life scheduling, controlled dialogue selection (not browser timing).
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const Life=require('../life.js'),Env=require('../env.js');
const source=fs.readFileSync(require.resolve('../chat-engine.js'),'utf8');
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+90*86400000;
const state={},win={};
vm.runInNewContext(source,{window:win,garden(){},setInterval(){},s:state,SanjoLife:Life});
const id='shared-recall-path-meeting', voices=new Set(),used=new Set();
let encounters=0,opportunities=0,selected=0;
for(let now=start;now<end;now+=Life.SLOT){
  const t=now+Life.SLOT,g=Env.at(t);Life.advance(state,now,t,Env.at);
  const life=state.livingHistory,actors=life.actors;
  encounters+=life.recent.filter(e=>e.id==='path-meeting'&&e.slot===t/Life.SLOT).length;
  if(!['morning','noon','afternoon'].includes(g.period)||!['尊氏','直义'].every(w=>actors[w]?.scene==='veranda'&&actors[w].status==='active'&&['rest','tea','look'].includes(actors[w].id)))continue;
  opportunities++;
  const c={scene:'veranda',g,life},before=JSON.stringify(state);
  // Skip competing cultural topics; favor shared memories when available.
  const select=()=>{let n=0;return win.SanjoChat.compose(c,()=>++n===1?.31:0)};
  const topic=select();
  assert.equal(JSON.stringify(state),before,'compose is read-only');
  if(topic?.id!==id)continue;
  const date=topic.beats[0].evidence,row=[...life.milestones,...life.recent].findLast(e=>e.id==='path-meeting'&&e.date===date);
  assert.ok(row&&row.source==='simulation'&&row.fact==='path-encounter'&&row.scene==='pines');
  const age=(Date.parse(g.date)-Date.parse(date))/864e5;
  assert.ok(age>=1&&age<=7);assert.equal(topic.opener,row.slot%2?'直義':'尊氏');
  assert.ok(topic.beats.every(b=>b.ja&&b.zh));assert.ok(!used.has(date));
  used.add(date);voices.add(topic.opener);selected++;
  (state.chatSeen||={})[id]=g.date;
  assert.notEqual(select()?.id,id,'cooldown after selected recall');
}
assert.ok(encounters>0&&opportunities>0&&selected>0);
console.log('90-day recall: '+encounters+' encounters, '+opportunities+' veranda slots, '+selected+' selected with controlled chat RNG, '+voices.size+' openers');
for(const slot of [2000000,2000001]){
  const state={},w={};vm.runInNewContext(source,{window:w,garden(){},setInterval(){},s:state,SanjoLife:Life});
  const row={id:'path-meeting',date:'2027-03-08',slot,source:'simulation',scene:'pines',fact:'path-encounter',participants:['尊氏','直义']};
  const c={scene:'veranda',g:{date:'2027-03-10',period:'noon',weather:{kind:'clear'},season:{name:'春'}},life:{recent:[row],actors:{'尊氏':{id:'rest',scene:'veranda',status:'active'},'直义':{id:'tea',scene:'veranda',status:'active'}}}};
  const topic=w.SanjoChat.compose(c,()=>0);
  assert.equal(topic.id,id);assert.equal(topic.opener,slot%2?'直義':'尊氏');
  assert.equal(topic.cooldownDays,3);assert.equal(topic.beats[0].evidence,row.date);
  state.chatSeen={[id]:'2027-03-10'};assert.notEqual(w.SanjoChat.compose(c,()=>0)?.id,id);
}
