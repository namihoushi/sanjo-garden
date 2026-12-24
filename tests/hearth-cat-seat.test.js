'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const pair=corpus.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-hearth-cat-seat-'));
const stage=new Function('module',read('stage-model.js')+';return module.exports;')({exports:{}});
function fixture(topic){
 const scene='robata',s={away:{},chatSeen:{},livingHistory:{garden:{cat:{scene,action:'sleep'}},actors:{'尊氏':{id:'hearth',scene,status:'active'},'直义':{id:'hearth',scene,status:'active'}}}};
 const g={date:'2026-12-24',period:'noon',season:{name:'冬'},weather:{kind:'snow'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}},timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic],SanjoStageModel:stage};
 const doc={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,box,view,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
assert.equal(pair.length,2);
for(const t of pair){
 assert.equal(t.opener,'尊氏');assert.equal(t.cooldownDays,2);
 assert.equal(t.cooldownWith[0],pair.find(x=>x!==t).id);
 assert.equal(t.when.needs,'cat-asleep');
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 for(const period of ['morning','noon','afternoon']){
  const f=fixture(t);f.g.period=period;
  const before=JSON.stringify(f.s.livingHistory);
  const layout=stage.layout('robata',f.s);
  assert.ok(layout.shared&&layout.cat.visible&&layout.cat.action==='sleep');
  assert.equal(f.api.fits(t,f.api.ctx()),true);
  assert.equal(f.api.poke(t.opener),true);
  assert.ok(f.box.textContent.includes(t.beats[0].ja));
  for(const b of t.beats.slice(1)){f.advance();assert.ok(f.box.textContent.includes(b.ja));}
  assert.equal(JSON.stringify(f.s.livingHistory),before);
 }
 for(const change of [
  f=>f.s.livingHistory.garden.cat.action='watch',
  f=>f.s.livingHistory.garden.cat.scene='study',
  f=>f.s.away.cat=true,
  f=>f.s.away.bro=true,
  f=>f.s.away.tada=true,
  f=>f.s.livingHistory.actors['尊氏'].id='tea',
  f=>f.s.livingHistory.actors['直义'].scene='study',
  f=>f.s.livingHistory.actors['直义'].status='interrupted',
  f=>f.g.period='night',
  f=>f.view.dataset.scene='study'
 ]){
  const before=fixture(t);change(before);assert.equal(before.api.fits(t,before.api.ctx()),false);
  const f=fixture(t);assert.equal(f.api.poke(t.opener),true);const line=f.box.textContent;
  change(f);assert.equal(f.api.fits(t,f.api.ctx(),true),false);
  f.advance();assert.equal(f.box.textContent,line);
 }
 const c=fixture(t);c.s.chatSeen[t.cooldownWith[0]]=c.g.date;
 assert.equal(c.api.fits(t,c.api.ctx()),false);assert.equal(c.api.reprise(c.api.ctx()).length,0);
 c.g.date='2026-12-26';assert.equal(c.api.fits(t,c.api.ctx()),true);
}
assert.equal(new Set(corpus.SanjoChatTopics.map(t=>t.id)).size,corpus.SanjoChatTopics.length);
const version=read('index.html').match(/content\/chat-topics\.js\?v=(\d+)/);
assert.ok(version&&Number(version[1])>=56&&read('sw.js').includes('content/chat-topics.js?v='+version[1]));
console.log('hearth cat seat: voluntary rest, bilingual branches, actual presence, interruption and cooldown passed');
