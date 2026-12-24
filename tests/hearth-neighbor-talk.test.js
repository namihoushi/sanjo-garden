'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../mountain-model.js'),Company=require('../companionship.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const topics={};new Function('window',read('content/chat-topics.js'))(topics);
const pair=topics.SanjoChatTopics.filter(t=>t.id.startsWith('gpt-hearth-neighbor-'));
function fixture(topic,pose='sleep',weather='snow'){
 const s={pose,away:{},chatSeen:{},livingHistory:{seed:'winter-evening',actors:{}}};
 const g={date:'2026-12-24',period:'night',minutes:19*60+35,season:{name:'冬',sekki:'冬至'},weather:{kind:weather},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'robata'}},timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic],SanjoMountainModel:M,SanjoCompanionship:Company,SanjoMountain:{indoor:()=>true},SanjoPresentation:{browsing:()=>true,hearthNeighbor:()=>g.minutes>=1170&&g.minutes<1185&&['rain','snow'].includes(g.weather.kind)&&!s.storyCaption}};
 const doc={getElementById:id=>id==='dialog'?{nextElementSibling:box}:null,querySelector:()=>view,createElement:()=>({setAttribute(){},style:{},remove(){}}),body:{append(){}}};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>false},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,w,box,view,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
assert.equal(pair.length,2);
for(const topic of pair){
 assert.equal(topic.cooldownWith[0],pair.find(t=>t!==topic).id);
 assert.equal(topic.when.needs,'hearth-neighbor');
 for(const weather of ['rain','snow']){
  const f=fixture(topic,'sleep',weather),before=JSON.stringify(f.s.livingHistory);
  assert.ok(f.api.fits(topic,f.api.ctx()));
  assert.ok(f.api.poke(topic.opener));
  for(let i=1;i<topic.beats.length;i++){f.advance();assert.ok(f.box.textContent.includes(topic.beats[i].ja));}
  assert.equal(JSON.stringify(f.s.livingHistory),before);
 }
 for(const change of [f=>f.g.minutes=1185,f=>f.g.weather.kind='clear',f=>f.w.SanjoPresentation.hearthNeighbor=()=>false,f=>f.s.storyCaption='story',f=>f.view.dataset.scene='study']){
  const f=fixture(topic);assert.ok(f.api.poke(topic.opener));const line=f.box.textContent;
  change(f);assert.equal(f.api.fits(topic,f.api.ctx(),true),false);
  f.advance();assert.equal(f.box.textContent,line);
 }
 const f=fixture(topic);f.s.chatSeen[topic.cooldownWith[0]]=f.g.date;
 assert.equal(f.api.fits(topic,f.api.ctx()),false);f.g.date='2026-12-26';assert.ok(f.api.fits(topic,f.api.ctx()));
}
const source=read('presentation.js');
const gate=source.match(/  function hearthNeighbor\(\)\{[\s\S]*?\n  \}/)[0];
const check=new Function('garden','document','stage','window','s','manualScene','liveRoom','hearthSeatStamp','hearthStamp','rigs',gate+';return hearthNeighbor()');
const g={date:'2026-12-24',minutes:1175,weather:{kind:'snow'}};
const stamp=g=>[g.date,g.minutes,g.weather.kind].join('/');
const args=[()=>g,{hidden:false},{dataset:{scene:'robata'}},{SanjoMountain:{indoor:()=>true}},{},'robata',true,stamp(g),stamp,{tada:{animation:{playState:'finished'}}}];
assert.ok(check(...args));
for(const [i,v] of [[1,{hidden:true}],[2,{dataset:{scene:'study'}}],[3,{SanjoMountain:{indoor:()=>false}}],[4,{away:{bro:true}}],[6,false],[7,null],[9,{tada:{animation:{playState:'running'}}}]]){
 const a=args.slice();a[i]=v;assert.ok(!check(...a));
}
g.minutes=1185;assert.ok(!check(...args));
for(const p of ['presentation.js','chat-engine.js','content/chat-topics.js']){
 const v=read('index.html').match(new RegExp(p.replace('.','\\.')+'\\?v=\\d+'))[0];
 assert.ok(read('sw.js').includes(v));
}
console.log('hearth neighbor dialogue: current room, seating, weather, cooldown and interruption passed');
