'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
new Function('window',read('content/chat-topics-claude.js'))(window);
const corpus=window.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
 const scene=topic.when.scenes[0], w={}, s={livingHistory:{actors:{}},away:{},chatSeen:{}};
 for(const [who,id] of Object.entries(topic.when.activities))s.livingHistory.actors[who]={id,status:'active',scene};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null}, view={dataset:{scene}};
 const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const timers=new Map();let next=0;
 w.SanjoChatTopics=[topic];
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,document,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,view,box,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const [id,scene,activity,opener] of [
 ['gpt-veranda-pine-age','veranda','look','尊氏'],
 ['gpt-pines-bird-language','pines','pine-watch','直義']
]){
 const t=corpus.find(t=>t.id===id);assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,2);
 assert.equal(t.when.scenes[0],scene);assert.equal(t.when.activities['尊氏'],activity);assert.equal(t.when.activities['直义'],activity);
 assert.equal(t.beats.map(b=>b.who).join(''),'ABABA');assert.ok(t.beats.every(b=>b.ja&&b.zh));assert.equal(t.beats[3].end,0.35);
 let f=fixture(t),before=JSON.stringify(f.s.livingHistory);
 assert.ok(f.api.fits(t,f.api.ctx()));assert.equal(f.api.poke(t.opener),true);
 assert.ok(f.box.textContent.includes(t.beats[0].ja));assert.equal(f.api.fits(t,f.api.ctx()),false);
 f.advance();assert.ok(f.box.textContent.includes(t.beats[1].ja));
 f.advance();assert.ok(f.box.textContent.includes(t.beats[2].ja));
 f.advance();assert.ok(f.box.textContent.includes(t.beats[3].ja));
 assert.equal(JSON.stringify(f.s.livingHistory),before);
 for(const change of [
  f=>f.s.livingHistory.actors['直义'].id='rest',
  f=>f.s.livingHistory.actors['尊氏'].status='idle',
  f=>f.s.livingHistory.actors['尊氏'].scene='study',
  f=>f.s.away.tada=true,
  f=>delete f.s.livingHistory.actors['直义']
 ]){
  f=fixture(t);assert.equal(f.api.poke(t.opener),true);f.advance();
  const line=f.box.textContent;change(f);assert.equal(f.api.fits(t,f.api.ctx(),true),false);f.advance();assert.equal(f.box.textContent,line);
 }
 f=fixture(t);f.s.chatSeen[t.id]='1353-03-31';assert.equal(f.api.fits(t,f.api.ctx()),false);
 f.s.chatSeen[t.id]='1353-03-30';assert.equal(f.api.fits(t,f.api.ctx()),true);
 f.g.period='night';assert.equal(f.api.fits(t,f.api.ctx()),false);
}
// Check the optional final beat can end naturally or play, without changing life.
for(const id of ['gpt-veranda-pine-age','gpt-pines-bird-language']){
 const t=corpus.find(t=>t.id===id);
 for(const random of [0.1,0.9]){
  const original=Math.random;Math.random=()=>random;
  try{const f=fixture(t);assert.equal(f.api.poke(t.opener),true);f.advance();f.advance();f.advance();const line=f.box.textContent;assert.ok(line.includes(t.beats[3].ja));f.advance();if(random<0.35)assert.equal(f.box.textContent,line);else assert.ok(f.box.textContent.includes(t.beats[4].ja));}finally{Math.random=original;}
 }
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
assert.ok(html.includes('sw.js?v=216'));
console.log('private humor: both directions, punchline, interruption, cooldown and offline references');
