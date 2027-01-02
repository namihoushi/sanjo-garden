'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-rest-sleeve-help-tada","gpt-rest-sleeve-help-bro","gpt-rest-sleeve-help-decline","gpt-rest-sleeve-help-tada-decline","gpt-rest-sleeve-request-tada","gpt-rest-sleeve-request-bro","gpt-rest-sleeve-request-tada-later","gpt-rest-sleeve-request-bro-later"];
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
const pair=ids.map(id=>all.find(t=>t.id===id));
function setup(t){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'rest',scene:'veranda',status:'active'},'直义':{id:'rest',scene:'veranda',status:'active'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'veranda'}},window={SanjoChatTopics:[t]};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {g,s,box,view,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const [i,t] of pair.entries()){
 assert.ok(t);assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,ids.filter(id=>id!==t.id));
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 for(const period of ['morning','noon','afternoon']){
  const a=setup(t);a.g.period=period;const before=JSON.stringify(a.s.livingHistory);
  assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);
  assert.equal(a.C.acceptedSleeveHelp(),null);
  a.advance();
  assert.equal(a.C.acceptedSleeveHelp(),i===0||i===5?'tada':i===1||i===4?'bro':null);
  assert.equal(a.box.textContent,(t.opener==='直義'?'尊氏':'直義')+' · '+t.beats[1].ja+' / '+t.beats[1].zh);
  a.advance();assert.equal(a.C.acceptedSleeveHelp(),null);
  assert.equal(JSON.stringify(a.s.livingHistory),before);
  for(const other of pair){assert.equal(a.C.fits(other,a.C.ctx()),false);}
  a.g.date='2027-01-01';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-02';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),true);
 }
 for(const change of [a=>a.g.period='night',a=>a.view.dataset.scene='study',a=>a.s.livingHistory.actors['尊氏'].id='tea',a=>a.s.livingHistory.actors['直义'].status='ended',a=>a.s.away.bro=true,a=>a.s.away.tada=true]){
  const a=setup(t);assert.equal(a.C.poke(t.opener),true);change(a);assert.equal(a.C.fits(t,a.C.ctx()),false);const first=a.box.textContent;a.advance();assert.equal(a.box.textContent,first);assert.equal(a.C.acceptedSleeveHelp(),null);
 }
 const b=setup(t);assert.equal(b.C.poke(t.opener),true);b.advance();b.s.away.bro=true;assert.equal(b.C.acceptedSleeveHelp(),null);
}
console.log('Sleeve help: reciprocal refusal, accepted cues, shared cooldown and interruption');

// An acceptance without a real request must never animate the helper.
for(const t of pair.slice(4,6)){
 const forged=JSON.parse(JSON.stringify(t));delete forged.beats[0].gesture;
 const a=setup(forged);assert.equal(a.C.poke(forged.opener),true);a.advance();assert.equal(a.C.acceptedSleeveHelp(),null);
}
