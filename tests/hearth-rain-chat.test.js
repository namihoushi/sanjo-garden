'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../mountain-model.js'),Company=require('../companionship.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const topics={};new Function('window',read('content/chat-topics.js'))(topics);
const pair=topics.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-hearth-rain-'));
function fixture(topic,pose='sleep'){
 const s={pose,away:{},chatSeen:{},livingHistory:{seed:'winter-evening',actors:{}}};
 const g={date:'2026-12-24',period:'night',minutes:19*60,season:{name:'冬',sekki:'冬至'},weather:{kind:'rain'},moon:{alt:0}};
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
 assert.equal(topic.opener,'尊氏');
 assert.deepEqual(topic.when.weather,['rain']);
 for(const pose of ['sleep','rest']){
  const f=fixture(topic,pose),before=JSON.stringify(f.s.livingHistory);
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
 for(const change of [f=>f.g.weather.kind='clear',f=>f.g.weather.kind='snow',f=>f.g.minutes=21*60,f=>f.g.minutes=0,f=>f.g.season={name:'夏'},f=>f.s.away.bro=true,f=>f.s.storyCaption='story',f=>f.view.dataset.scene='study',f=>f.s.pose='study']){
  const f=fixture(topic);assert.equal(f.api.poke(topic.opener),true);const line=f.box.textContent;
  change(f);assert.equal(f.api.fits(topic,f.api.ctx(),true),false);
  f.advance();assert.equal(f.box.textContent,line);
 }
 const c=fixture(topic);c.s.chatSeen[topic.cooldownWith[0]]=c.g.date;
 assert.equal(c.api.fits(topic,c.api.ctx()),false);assert.equal(c.api.reprise(c.api.ctx()).length,0);
 c.g.date='2026-12-26';assert.equal(c.api.fits(topic,c.api.ctx()),true);
 for(const weather of ['clear','snow','cloudy']){const dry=fixture(topic);dry.g.weather.kind=weather;assert.equal(dry.api.poke(topic.opener),false);}
 const off=fixture(topic);off.view.dataset.scene='study';assert.equal(off.api.poke(topic.opener),false);
}
assert.equal(new Set(topics.SanjoChatTopics.map(t=>t.id)).size,topics.SanjoChatTopics.length);
console.log('hearth rain chat: independent attention, weather interruption, shared cooldown and bedtime guards passed');
