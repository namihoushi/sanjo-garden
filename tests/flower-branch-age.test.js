'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const w0={};new Function('window',read('content/chat-topics.js'))(w0);
const pair=w0.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-flower-branch-'));
const stage=new Function('module',read('stage-model.js')+';return module.exports;')({exports:{}});
function fixture(topic){
 const scene='veranda',s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'look',scene,status:'active'},'直义':{id:'flowers',scene,status:'active'}}}};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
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
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 const alternative=fixture(topic);alternative.s.livingHistory.actors['尊氏'].id='rest';assert.equal(alternative.api.fits(topic,alternative.api.ctx()),true);
 const f=fixture(topic),before=JSON.stringify(f.s.livingHistory);
 assert.ok(stage.layout('veranda',f.s).shared);
 assert.equal(f.api.fits(topic,f.api.ctx()),true);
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
  f=>f.s.livingHistory.actors['直义'].id='look',
  f=>f.s.livingHistory.actors['尊氏'].status='interrupted',
  f=>f.s.livingHistory.actors['直义'].scene='study',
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
const version = read('index.html').match(/content\/chat-topics\.js\?v=(\d+)/); assert.ok(version && Number(version[1])>=46 && read('sw.js').includes('content/chat-topics.js?v='+version[1]));
console.log('flower branch age: independent inquiry, tentative replies, shared cooldown and live activity interruption passed');
