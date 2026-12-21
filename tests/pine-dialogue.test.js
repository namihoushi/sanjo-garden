'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
const corpus=window.SanjoChatTopics, ids=['gpt-pines-still-bird','gpt-pines-unknown-voice'];
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
  const window={}, s={livingHistory:{actors:{}},away:{},chatSeen:{}};
  for(const [who,id] of Object.entries(topic.when.activities||{}))s.livingHistory.actors[who]={id,status:'active',scene:'pines'};
  const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
  const box={textContent:'',querySelector:()=>null};
  const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>({dataset:{scene:'pines'}})};
  const timers=new Map();let next=0;
  const setTimeout=(f,ms)=>{timers.set(++next,{f,ms});return next;};
  const clearTimeout=id=>timers.delete(id);
  window.SanjoChatTopics=[topic];
  new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true},[topic],0,true,false,()=>true,setTimeout,clearTimeout,()=>{});
  return {s,g,box,api:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const id of ids){
  const t=corpus.find(t=>t.id===id);assert.ok(t);assert.equal(t.cooldownDays,2);
  assert.ok(t.beats.every(b=>b.ja&&b.zh));
  assert.equal(t.when.activities['尊氏'],'pine-watch');
  assert.equal(t.when.activities['直义'],'pine-watch');
  assert.equal(t.beats.length,4);
  let f=fixture(t),before=JSON.stringify(f.s.livingHistory);
  assert.ok(f.api.fits(t,f.api.ctx()));assert.equal(f.api.poke(t.opener),true);
  const first=f.box.textContent;assert.ok(first.includes(t.beats[0].ja));
  assert.equal(f.api.fits(t,f.api.ctx()),false);
  f.advance();assert.ok(f.box.textContent.includes(t.beats[1].ja));
  assert.equal(JSON.stringify(f.s.livingHistory),before);
  for(const change of [
    s=>s.livingHistory.actors['直义'].id='rest',
    s=>s.livingHistory.actors['尊氏'].id='rest',
    s=>s.livingHistory.actors['直义'].status='idle',
    s=>s.livingHistory.actors['尊氏'].scene='veranda',
    s=>s.away.tada=true,
    s=>delete s.livingHistory.actors['直义']]){
    f=fixture(t);assert.equal(f.api.poke(t.opener),true);
    const line=f.box.textContent;change(f.s);assert.equal(f.api.fits(t,f.api.ctx(),true),false);
    f.advance();assert.equal(f.box.textContent,line);
  }
  f=fixture(t);f.s.chatSeen[t.id]='1353-03-31';assert.equal(f.api.fits(t,f.api.ctx()),false);
  f.s.chatSeen[t.id]='1353-03-30';assert.equal(f.api.fits(t,f.api.ctx()),true);
}
const generic={id:'generic',opener:'尊氏',when:{scenes:['pines']},beats:[{who:'A',ja:'うむ。',zh:'嗯。'},{who:'B',ja:'はい。',zh:'好。'}]};
const ordinary=fixture(generic);
ordinary.s.livingHistory.actors={'尊氏':{id:'jizo',status:'active',scene:'pines'},'直义':{id:'reading',status:'active',scene:'pines'}};
assert.equal(ordinary.api.poke('尊氏'),true);
ordinary.s.livingHistory.actors['直义'].id='rest';ordinary.advance();assert.ok(ordinary.box.textContent.includes('はい。'));
// Real 90-day activity simulation, not actual conversation counts.
const Life=require('../life.js'),Env=require('../env.js'), state={}, view={dataset:{scene:'pines'}};
let g;
const w={};
new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','setInterval',read('chat-engine.js'))(
 w,()=>g,state,{querySelector:()=>view},Life,corpus,()=>{});
const api=w.SanjoChat;
const start=Date.parse('2026-06-20T00:00:00+09:00');
let eligible=0;
for(let t=start;t<start+90*864e5;t+=Life.SLOT){
 const now=t+Life.SLOT;g=Env.at(now);Life.advance(state,t,now,Env.at);
 if(Life.visible(state)&&ids.every(id=>api.fits(corpus.find(t=>t.id===id),api.ctx())))eligible++;
}
assert.ok(eligible>0,'both new topics have real eligible slots');
console.log('pine dialogue: continuation, interruption, cooldown, ordinary dialogue and 90-day eligible slots:',eligible);
