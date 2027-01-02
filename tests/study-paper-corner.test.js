'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
const ids=["gpt-study-paper-corner-bro","gpt-study-paper-corner-tada"];
const pair=ids.map(id=>all.find(t=>t.id===id));
function setup(t){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'sutra',scene:'study',status:'active'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'study'}},window={SanjoChatTopics:[t]};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {g,s,box,view,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}

assert.equal(new Set(all.map(t=>t.id)).size,all.length);
assert.equal(all.find(t=>t.id==='gpt-rest-sleeve-request-bro-later').beats[2].ja,'うむ、では自分で直そう。');
for(const t of pair){
 assert.ok(t);assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,ids.filter(id=>id!==t.id));
 for(const period of ['morning','noon','afternoon']){
  const a=setup(t);a.g.period=period;const before=JSON.stringify(a.s.livingHistory);
  assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);
  for(const [i,b] of t.beats.entries()){
   if(i)a.advance();
   const other=t.opener==='直義'?'尊氏':'直義';
   assert.equal(a.box.textContent,(b.who==='A'?t.opener:other)+' · '+b.ja+' / '+b.zh);
  }
  assert.equal(JSON.stringify(a.s.livingHistory),before);
  for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-01';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-02';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),true);
 }
 for(const change of [a=>a.g.period='night',a=>a.view.dataset.scene='veranda',a=>a.s.livingHistory.actors['尊氏'].id='tea',a=>a.s.livingHistory.actors['直义'].id='reading',a=>a.s.livingHistory.actors['直义'].status='ended',a=>a.s.away.bro=true,a=>a.s.away.tada=true]){
  const a=setup(t);assert.equal(a.C.poke(t.opener),true);change(a);assert.equal(a.C.fits(t,a.C.ctx()),false);const first=a.box.textContent;a.advance();assert.equal(a.box.textContent,first);
 }
}
console.log('Paper corner: both voices, activity gates, bilingual captions, shared cooldown and interruption');
