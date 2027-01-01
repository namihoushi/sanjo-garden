'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
new Function('window',read('content/chat-topics-claude.js'))(window);
const corpus=window.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
 const scene=topic.when.scenes[0], w={}, s={livingHistory:{actors:{},garden:{cat:{scene,action:'watch',changed:1}}},away:{},chatSeen:{}};
 for(const [who,id] of Object.entries(topic.when.activities))s.livingHistory.actors[who]={id:Array.isArray(id)?id[0]:id,status:'active',scene};
 const g={date:'1353-04-01',period:'afternoon',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null}, view={dataset:{scene}};
 const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const timers=new Map();let next=0;
 w.SanjoChatTopics=[topic];
 const m={exports:{}};new Function('module',read('stage-model.js'))(m);w.SanjoStageModel=m.exports;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,document,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,view,box,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}


const ids=["gpt-veranda-cat-tea-guest","gpt-veranda-cat-tea-silence"];
const pair=ids.map(id=>corpus.find(t=>t.id===id));
assert.equal(pair.length,2);
for(const [i,t] of pair.entries()){
 const other=pair[1-i];
 assert.ok(t&&other);
 assert.equal(t.opener,'尊氏');
 assert.equal(t.when.needs,'cat-watching');
 assert.deepEqual(t.when.activities,{'尊氏':'look','直义':'tea'});
 // #585 added the reverse-seat pair to the same cooldown group; the partner must still be in it.
 assert.ok(t.cooldownWith.includes(other.id)&&!t.cooldownWith.includes(t.id));
 assert.equal(t.cooldownDays,2);
 assert.deepEqual(t.beats[0],other.beats[0]);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 for(const period of ['morning','noon','afternoon'])for(const activity of ['look']){
  const f=fixture(t);
  f.g.period=period;f.s.livingHistory.actors['尊氏'].id=activity;
  const before=JSON.stringify(f.s.livingHistory);
  assert.ok(f.api.fits(t,f.api.ctx()));
  assert.equal(f.api.poke('尊氏'),true);
  assert.ok(f.box.textContent.includes(t.beats[0].ja));
  assert.equal(f.api.fits(other,f.api.ctx()),false);
  assert.equal(f.api.reprise(f.api.ctx()).length,0);
  assert.deepEqual(Object.keys(f.s.chatSeen),[t.id]);
  for(let j=1;j<t.beats.length;j++){
   f.advance();assert.ok(f.box.textContent.includes(t.beats[j].ja));
   assert.equal(f.api.studyPaintShow(),false);
   assert.equal(f.api.studyBookShow(),false);
  }
  assert.equal(JSON.stringify(f.s.livingHistory),before);
  f.g.date='1353-04-02';assert.equal(f.api.fits(other,f.api.ctx()),false);
  f.g.date='1353-04-03';assert.equal(f.api.fits(other,f.api.ctx()),true);
 }
 for(const change of [
  q=>q.s.livingHistory.actors['尊氏'].id='jizo',
  q=>q.s.livingHistory.actors['直义'].id='reading',
  q=>q.s.livingHistory.garden.cat.action='sleep',
  q=>q.s.livingHistory.garden.cat.action='near',
  q=>q.s.livingHistory.garden.cat.scene='study',
  q=>q.s.away.cat=true,
  q=>q.s.livingHistory.actors['直义'].status='idle',
  q=>q.s.livingHistory.actors['直义'].scene='study',
  q=>q.s.away.tada=true,
  q=>q.view.dataset.scene='study'
 ]){
  const q=fixture(t);assert.equal(q.api.poke('尊氏'),true);
  const last=q.box.textContent;change(q);
  assert.equal(q.api.fits(t,q.api.ctx(),true),false);
  q.advance();assert.equal(q.box.textContent,last);
 }
 for(const weather of ['rain','snow','cloudy','clear']){const q=fixture(t);q.g.weather.kind=weather;assert.equal(q.api.fits(t,q.api.ctx()),true);}
 for(const period of ['dawn','dusk','night']){const q=fixture(t);q.g.period=period;assert.equal(q.api.fits(t,q.api.ctx()),false);}
}
const html=read('index.html'),sw=read('sw.js');
const version=html.match(/content\/chat-topics\.js\?v=\d+/)?.[0];assert.ok(version&&sw.includes(version));
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('veranda cat tea: autonomous watching, shared cooldown, departure abort');
