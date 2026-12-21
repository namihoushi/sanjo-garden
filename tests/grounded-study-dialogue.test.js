'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
const corpus=window.SanjoChatTopics, ids=['gpt-study-ink-and-character','gpt-study-picture-question'];
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
  const window={}, s={livingHistory:{actors:{}},away:{},chatSeen:{}};
  for(const [who,id] of Object.entries(topic.when.activities||{}))s.livingHistory.actors[who]={id,status:'active',scene:'study'};
  const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
  const box={textContent:'',querySelector:()=>null};
  const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>({dataset:{scene:'study'}})};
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
const generic={id:'generic',opener:'尊氏',when:{scenes:['study']},beats:[{who:'A',ja:'うむ。',zh:'嗯。'},{who:'B',ja:'はい。',zh:'好。'}]};
const ordinary=fixture(generic);
ordinary.s.livingHistory.actors={'尊氏':{id:'jizo',status:'active',scene:'study'},'直义':{id:'reading',status:'active',scene:'study'}};
assert.equal(ordinary.api.poke('尊氏'),true);
ordinary.s.livingHistory.actors['直义'].id='rest';ordinary.advance();assert.ok(ordinary.box.textContent.includes('はい。'));
console.log('grounded study dialogue: live subtitle continuation, interruption, cooldown and ordinary dialogue passed');
