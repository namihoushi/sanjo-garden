'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const w0={};new Function('window',read('content/chat-topics.js'))(w0);
const pair=w0.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-hearth-cat-ear-'));
const stage=new Function('module',read('stage-model.js')+';return module.exports;')({exports:{}});
function fixture(topic){
 const scene='robata',s={away:{},chatSeen:{},livingHistory:{garden:{cat:{scene,action:'watch'}},actors:{'尊氏':{id:'hearth',scene,status:'active'},'直义':{id:'hearth',scene,status:'active'}}}};
 const g={date:'1353-04-01',period:'noon',season:{name:'春'},weather:{kind:'rain'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}},timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic],SanjoStageModel:stage};
 const doc={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,w,box,view,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
assert.equal(pair.length,2);
for(const topic of pair){
 assert.equal(topic.opener,'直義');
 assert.equal(topic.cooldownWith[0],pair.find(t=>t!==topic).id);
 assert.equal(topic.when.activities['尊氏'],'hearth');
 assert.equal(topic.when.activities['直义'],'hearth');
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 const f=fixture(topic),before=JSON.stringify(f.s.livingHistory);
 assert.ok(stage.layout('robata',f.s).shared);
 assert.equal(f.api.fits(topic,f.api.ctx()),true);
 assert.equal(topic.when.needs,'cat-watching');
 const awake=fixture(topic);awake.s.livingHistory.garden.cat.action='sleep';assert.equal(awake.api.fits(topic,awake.api.ctx()),false);
 const gone=fixture(topic);gone.s.livingHistory.garden.cat.scene='study';assert.equal(gone.api.fits(topic,gone.api.ctx()),false);
 const night=fixture(topic);night.g.period='night';assert.equal(night.api.fits(topic,night.api.ctx()),false);
 const dusk=fixture(topic);dusk.g.period='dusk';assert.equal(dusk.api.fits(topic,dusk.api.ctx()),true);
 assert.equal(f.api.poke(topic.opener),true);
 f.advance();assert.ok(f.box.textContent.includes(topic.beats[1].ja));
 f.advance();assert.ok(f.box.textContent.includes(topic.beats[2].ja));
 assert.equal(JSON.stringify(f.s.livingHistory),before);
 const cooldown=fixture(topic);cooldown.s.chatSeen[topic.cooldownWith[0]]=cooldown.g.date;
 assert.equal(cooldown.api.fits(topic,cooldown.api.ctx()),false);
 assert.equal(cooldown.api.reprise(cooldown.api.ctx()).length,0);
 cooldown.g.date='1353-04-03';assert.equal(cooldown.api.fits(topic,cooldown.api.ctx()),true);
 for(const change of [
  f=>f.s.livingHistory.actors['尊氏'].id='tea',
  f=>f.s.livingHistory.actors['直义'].id='tea',
  f=>f.s.livingHistory.actors['尊氏'].status='interrupted',
  f=>f.s.livingHistory.actors['直义'].scene='study',
  f=>f.s.livingHistory.garden.cat.action='sleep',
  f=>f.s.livingHistory.garden.cat.scene='study',
  f=>f.s.away.cat=true,
  f=>f.s.away.bro=true,
  f=>f.s.away.tada=true,
  f=>f.view.dataset.scene='study'
 ]){
  const f=fixture(topic);assert.equal(f.api.poke(topic.opener),true);const line=f.box.textContent;
  change(f);assert.equal(f.api.fits(topic,f.api.ctx(),true),false);
  f.advance();assert.equal(f.box.textContent,line);
 }
}
assert.equal(new Set(w0.SanjoChatTopics.map(t=>t.id)).size,w0.SanjoChatTopics.length);
for(const topic of w0.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-stream-water-pattern'))) assert.deepEqual(topic.when.weather,['clear']);
const version = read('index.html').match(/content\/chat-topics\.js\?v=(\d+)/); assert.ok(version && Number(version[1])>=52 && read('sw.js').includes('content/chat-topics.js?v='+version[1]));
console.log('robata: cat attention uncertainty, independent hearth rest, shared cooldown and live interruption passed');
