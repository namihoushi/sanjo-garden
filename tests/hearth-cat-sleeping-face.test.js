'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
new Function('window',read('content/chat-topics-claude.js'))(window);
const corpus=window.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
 const scene=topic.when.scenes[0], w={}, s={livingHistory:{actors:{},garden:{cat:{scene,action:'sleep',changed:1}}},away:{},chatSeen:{}};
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



const ids=["gpt-hearth-cat-face-sleep","gpt-hearth-cat-face-awake"];
const pair=ids.map(id=>corpus.find(t=>t.id===id));
assert.ok(pair.every(Boolean));
assert.equal(pair.reduce((sum,t)=>sum+t.weight,0),0.9);
assert.deepEqual(pair[0].beats[0],pair[1].beats[0]);
for(const [i,t] of pair.entries()){
 const other=pair[1-i];
 assert.equal(t.opener,'尊氏');
 assert.deepEqual(t.when.activities,{'尊氏':'hearth','直义':'hearth'});
 assert.deepEqual(t.cooldownWith,[other.id]);
 assert.equal(t.when.needs,'cat-asleep');
 assert.equal(t.cooldownDays,2);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 for(const period of ['morning','noon','afternoon']){
  const f=fixture(t);f.g.period=period;
  const before=JSON.stringify(f.s.livingHistory);
  assert.ok(f.api.fits(t,f.api.ctx()));
  assert.equal(f.api.poke('尊氏'),true);
  assert.ok(f.box.textContent.includes(t.beats[0].ja));
  assert.equal(f.api.fits(other,f.api.ctx()),false);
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
  q=>q.s.livingHistory.actors['尊氏'].id='rest',
  q=>q.s.livingHistory.actors['直义'].id='reading',
  q=>q.s.livingHistory.actors['直义'].status='idle',
  q=>q.s.livingHistory.actors['直义'].scene='veranda',
  q=>q.s.away.tada=true,
  q=>q.view.dataset.scene='veranda',
  q=>q.s.livingHistory.garden.cat.action='watch',
  q=>q.s.livingHistory.garden.cat.scene='study',
  q=>q.s.away.cat=true
 ]){
  const q=fixture(t);assert.equal(q.api.poke('尊氏'),true);
  const last=q.box.textContent;change(q);
  assert.equal(q.api.fits(t,q.api.ctx(),true),false);
  q.advance();assert.equal(q.box.textContent,last);
 }
 for(const period of ['dawn','dusk','night']){const q=fixture(t);q.g.period=period;assert.equal(q.api.fits(t,q.api.ctx()),false);}
 for(const change of [q=>q.s.livingHistory.garden.cat.action='watch',q=>q.s.livingHistory.garden.cat.scene='study',q=>q.s.away.cat=true]){const q=fixture(t);change(q);assert.equal(q.api.fits(t,q.api.ctx()),false);}
}
const html=read('index.html'),sw=read('sw.js');
const version=html.match(/content\/chat-topics\.js\?v=\d+/)?.[0];assert.ok(version&&sw.includes(version));
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('hearth cat sleeping face: shared cooldown, live cat and independent activities');
