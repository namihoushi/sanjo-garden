'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
const ids=["gpt-garden-parallel-recall-bro","gpt-garden-parallel-recall-tada"];
const pair=ids.map(id=>all.find(t=>t.id===id));
function setup(t){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{cursor:101,recent:[{date:g.date,slot:100,id:'garden-parallel',fact:'garden-parallel',source:'simulation',scene:'veranda',participants:['尊氏','直义']}],actors:{'尊氏':{id:'rest',scene:'veranda',status:'active'},'直义':{id:'tea',scene:'veranda',status:'active'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'veranda'}},window={SanjoChatTopics:[t]};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;let quiet=false;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','simMs',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true,observance:()=>quiet?{action:'焚香合掌'}:null},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{},()=>0);
 return {g,s,box,view,quiet(){quiet=true;},C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}

assert.equal(new Set(all.map(t=>t.id)).size,all.length);
for(const t of pair){
 assert.ok(t);assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,ids.filter(id=>id!==t.id));
 for(const period of ['morning','noon','afternoon']){
  const a=setup(t);a.g.period=period;const before=JSON.stringify(a.s.livingHistory);
  assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);
  for(const [i,b] of t.beats.entries()){
   if(i)a.advance();
   assert.equal(a.box.textContent,(b.who==='A'?t.opener:t.opener==='直義'?'尊氏':'直義')+' · '+b.ja+' / '+b.zh);
  }
  assert.equal(JSON.stringify(a.s.livingHistory),before);
  for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-01';a.s.livingHistory.recent[0].date=a.g.date;for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-02';a.s.livingHistory.recent[0].date=a.g.date;for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),true);
 }
 const m=setup(t);m.s.livingHistory.milestones=m.s.livingHistory.recent;delete m.s.livingHistory.recent;assert.equal(m.C.fits(t,m.C.ctx()),true);
 for(const change of [
  a=>delete a.s.livingHistory.recent,a=>a.s.livingHistory.recent[0].source='manual',
  a=>a.s.livingHistory.recent[0].fact=null,a=>a.s.livingHistory.recent[0].scene='study',
  a=>a.s.livingHistory.recent[0].participants=['直义'],a=>a.s.livingHistory.recent[0].slot=101,
  a=>a.s.livingHistory.recent[0].slot=102,a=>a.s.livingHistory.recent[0].date='2026-12-30',
  a=>a.s.livingHistory.recent[0].id='flowers',a=>a.s.storyCaption='busy',
  a=>a.s.livingHistory.actors['直义'].id='reading',a=>a.s.livingHistory.actors['尊氏'].status='ended',
  a=>a.s.away.bro=true,a=>a.s.away.tada=true,a=>a.view.dataset.scene='study',a=>a.g.period='night'
 ]){
  const a=setup(t);assert.equal(a.C.poke(t.opener),true);change(a);assert.equal(a.C.fits(t,a.C.ctx()),false);const first=a.box.textContent;a.advance();assert.equal(a.box.textContent,first);
 }
}
console.log('Garden parallel recall: two voices, genuine past records, shared cooldown and interrupted captions');
