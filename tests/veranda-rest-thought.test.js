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


const ids=["gpt-veranda-rest-thought-private","gpt-veranda-rest-thought-empty","gpt-veranda-rest-thought-bro-private","gpt-veranda-rest-thought-bro-wordless"];
const pair=ids.map(id=>corpus.find(t=>t.id===id));
assert.equal(pair.length,4);
assert.equal(pair.reduce((sum,t)=>sum+t.weight,0),1.3);
for(const [i,t] of pair.entries()){
 const other=pair[i^1];
 const alternatives=pair.filter(v=>v!==t);
 assert.ok(t&&other);
 assert.equal(t.opener,i<2?'尊氏':'直義');
 assert.equal(t.when.needs,undefined);
 assert.deepEqual(t.when.activities,{'尊氏':'rest','直义':'rest'});
 assert.deepEqual(t.cooldownWith,alternatives.map(v=>v.id));
 assert.equal(t.cooldownDays,2);
 assert.deepEqual(t.beats[0],other.beats[0]);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&!b.gesture));
 for(const period of ['morning','noon','afternoon'])for(const activity of ['rest']){
  const f=fixture(t);
  f.g.period=period;f.s.livingHistory.actors['尊氏'].id=activity;
  const before=JSON.stringify(f.s.livingHistory);
  assert.ok(f.api.fits(t,f.api.ctx()));
  assert.equal(f.api.poke(t.opener),true);
  assert.ok(f.box.textContent.includes(t.beats[0].ja));
  for(const alt of alternatives)assert.equal(f.api.fits(alt,f.api.ctx()),false);
  assert.equal(f.api.reprise(f.api.ctx()).length,0);
  assert.deepEqual(Object.keys(f.s.chatSeen),[t.id]);
  for(let j=1;j<t.beats.length;j++){
   f.advance();assert.ok(f.box.textContent.includes(t.beats[j].ja));
   assert.equal(f.api.studyPaintShow(),false);
   assert.equal(f.api.studyBookShow(),false);
  }
  assert.equal(JSON.stringify(f.s.livingHistory),before);
  f.g.date='1353-04-02';for(const alt of alternatives)assert.equal(f.api.fits(alt,f.api.ctx()),false);
  f.g.date='1353-04-03';for(const alt of alternatives)assert.equal(f.api.fits(alt,f.api.ctx()),true);
 }
 for(const change of [
  q=>q.s.livingHistory.actors['尊氏'].id='jizo',
  q=>q.s.livingHistory.actors['直义'].id='reading',
  q=>q.s.livingHistory.actors['直义'].status='idle',
  q=>q.s.livingHistory.actors['直义'].scene='study',
  q=>q.s.away.tada=true,
  q=>q.view.dataset.scene='study'
 ]){
  const q=fixture(t);assert.equal(q.api.poke(t.opener),true);
  const last=q.box.textContent;change(q);
  assert.equal(q.api.fits(t,q.api.ctx(),true),false);
  q.advance();assert.equal(q.box.textContent,last);
 }
 const absent=fixture(t);delete absent.s.livingHistory.garden.cat;absent.s.away.cat=true;assert.equal(absent.api.fits(t,absent.api.ctx()),true);
 for(const weather of ['rain','snow','cloudy','clear']){const q=fixture(t);q.g.weather.kind=weather;assert.equal(q.api.fits(t,q.api.ctx()),true);}
 for(const period of ['dawn','dusk','night']){const q=fixture(t);q.g.period=period;assert.equal(q.api.fits(t,q.api.ctx()),false);}
}
const html=read('index.html'),sw=read('sw.js');
const version=html.match(/content\/chat-topics\.js\?v=\d+/)?.[0];assert.ok(version&&sw.includes(version));
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('veranda rest thoughts: both speakers, four-way shared cooldown, departure abort');
