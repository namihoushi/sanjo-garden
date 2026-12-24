'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../mountain-model.js'),Company=require('../companionship.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const topics={};new Function('window',read('content/chat-topics.js'))(topics);
const pair=topics.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-hearth-ink-fire-'));
function fixture(topic,pose='sleep',weather='snow'){
 const s={pose,away:{},chatSeen:{},livingHistory:{seed:'winter-evening',actors:{}}};
 const g={date:'2026-12-24',period:'night',minutes:19*60,season:{name:'冬',sekki:'冬至'},weather:{kind:weather},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'robata'}},timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic],SanjoMountainModel:M,SanjoCompanionship:Company,SanjoMountain:{indoor:()=>true},SanjoPresentation:{browsing:()=>false}};
 const doc={getElementById:id=>id==='dialog'?{nextElementSibling:box}:null,querySelector:()=>view,createElement:()=>({setAttribute(){},style:{},remove(){}}),body:{append(){}}};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>false},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,w,box,view,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
assert.equal(pair.length,2);
for(const topic of pair){
 assert.equal(topic.cooldownWith[0],pair.find(t=>t!==topic).id);
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 assert.equal(topic.opener,'直義');
 assert.equal(topic.when.needs,'winter-hearth');
 assert.equal(topic.cooldownDays,2);
 for(const weather of ['clear','cloudy','rain','snow'])for(const pose of ['sleep','rest']){
  const f=fixture(topic,pose,weather),before=JSON.stringify(f.s.livingHistory);
  assert.ok(M.cast(f.s,f.g).every(p=>p.zone==='robata'&&p.pose==='sit'));
  assert.equal(f.api.fits(topic,f.api.ctx()),true);
  assert.equal(f.api.poke(topic.opener),true);
  assert.ok(f.box.textContent.includes(topic.beats[0].ja));
  f.advance();assert.ok(f.box.textContent.includes(topic.beats[1].ja));
  f.advance();assert.ok(f.box.textContent.includes(topic.beats[2].ja));
  if(topic.beats.length===4){f.advance();assert.ok(f.box.textContent.includes(topic.beats[3].ja));}
  assert.equal(JSON.stringify(f.s.livingHistory),before);
  assert.equal(f.s.pose,pose);
 }
 for(const change of [f=>f.g.minutes=21*60,f=>f.g.minutes=0,f=>f.g.season={name:'夏'},f=>f.s.away.bro=true,f=>f.s.storyCaption='story',f=>f.view.dataset.scene='study',f=>f.s.pose='study']){
  const f=fixture(topic);assert.equal(f.api.poke(topic.opener),true);const line=f.box.textContent;
  change(f);assert.equal(f.api.fits(topic,f.api.ctx(),true),false);
  f.advance();assert.equal(f.box.textContent,line);
 }
 const c=fixture(topic);c.s.chatSeen[topic.cooldownWith[0]]=c.g.date;
 assert.equal(c.api.fits(topic,c.api.ctx()),false);assert.equal(c.api.reprise(c.api.ctx()).length,0);
 c.g.date='2026-12-26';assert.equal(c.api.fits(topic,c.api.ctx()),true);
 const off=fixture(topic);off.view.dataset.scene='study';assert.equal(off.api.poke(topic.opener),false);
}
assert.equal(new Set(topics.SanjoChatTopics.map(t=>t.id)).size,topics.SanjoChatTopics.length);
const other={};new Function('window',read('content/chat-topics-claude.js'))(other);
const all=topics.SanjoChatTopics.concat(other.SanjoChatTopics||[]);
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
// 缓存版本只要求不低于本话题加入时的 59，并且 index.html 与 sw.js 一致（与其他话题测试相同），后续话题升版本时不必改这里。
const version=read('index.html').match(/content\/chat-topics\.js\?v=(\d+)/);
assert.ok(version&&Number(version[1])>=59&&read('sw.js').includes('content/chat-topics.js?v='+version[1]));
console.log('hearth ink fire: conditional dialogue, shared cooldown, weather independence and bedtime guards passed');
