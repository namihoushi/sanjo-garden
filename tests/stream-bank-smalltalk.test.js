'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-stream-bank-footing","gpt-stream-bank-waterline"];
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
const pair=ids.map(id=>all.find(t=>t.id===id));
function setup(t){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'stones',scene:'stream',status:'active'},'直义':{id:'stream',scene:'stream',status:'active'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'stream'}},window={SanjoChatTopics:[t]};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {g,s,box,view,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const [i,t] of pair.entries()){
 assert.ok(t);assert.equal(t.opener,'直義');assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,[ids[1-i]]);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&!b.gesture));assert.deepEqual(t.beats[0],pair[1-i].beats[0]);
 for(const weather of ['clear','cloudy'])for(const period of ['morning','noon','afternoon']){
  const a=setup(t);a.g.weather.kind=weather;a.g.period=period;const before=JSON.stringify(a.s.livingHistory);
  assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke('直義'),true);
  for(const [j,b] of t.beats.entries()){
   if(j)a.advance();assert.equal(a.box.textContent,(b.who==='A'?'直義':'尊氏')+' · '+b.ja+' / '+b.zh);
   if(b.expression==='smile')assert.equal(a.C.spokenSmile(),'tada');
  }
  assert.equal(JSON.stringify(a.s.livingHistory),before);assert.deepEqual(Object.keys(a.s.chatSeen),[t.id]);
  assert.equal(a.C.fits(pair[1-i],a.C.ctx()),false);a.g.date='2027-01-01';assert.equal(a.C.fits(pair[1-i],a.C.ctx()),false);
  a.g.date='2027-01-02';assert.equal(a.C.fits(pair[1-i],a.C.ctx()),true);
 }
 for(const change of [a=>a.g.weather.kind='rain',a=>a.g.weather.kind='snow',a=>a.g.period='night',a=>a.view.dataset.scene='study',a=>a.s.livingHistory.actors['尊氏'].id='listen',a=>a.s.livingHistory.actors['直义'].status='ended',a=>a.s.livingHistory.actors['直义'].scene='study',a=>a.s.away.bro=true,a=>a.s.away.tada=true]){
  const a=setup(t);change(a);assert.equal(a.C.fits(t,a.C.ctx()),false);
  const b=setup(t);assert.equal(b.C.poke('直義'),true);const first=b.box.textContent;change(b);b.advance();assert.equal(b.box.textContent,first);
 }
}
console.log('Stream bank: bilingual dialogue, independent activities, two-day cooldown, interruption');
