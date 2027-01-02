'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
const ids=["gpt-cat-stretch-no-hurry","gpt-cat-stretch-tada-guess","gpt-cat-stretch-tada-wait"];
const group=ids.map(id=>all.find(t=>t.id===id));
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
function setup(t,scene){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{cursor:101,actors:{'尊氏':{id:scene==='study'?'jizo':'rest',scene,status:'active'},'直义':{id:scene==='study'?'sutra':'rest',scene,status:'active'}},garden:{cat:{scene,action:'stretch'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}},window={SanjoChatTopics:[t],SanjoStageModel:{layout:()=>({cat:{visible:true,action:s.livingHistory.garden.cat.action}})}};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','simMs',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true,observance:()=>null},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{},()=>0);
 return {g,s,box,view,window,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const t of group){
 assert.ok(t);assert.equal(t.cooldownDays,1);for(const other of ids.filter(i=>i!==t.id))assert.ok(t.cooldownWith.includes(other));
}
for(const t of group.slice(1))for(const scene of ['veranda','study']){
 const a=setup(t,scene);const before=JSON.stringify(a.s.livingHistory);
 assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);
 for(const [i,b] of t.beats.entries()){if(i)a.advance();assert.equal(a.box.textContent,(b.who==='A'?t.opener:'尊氏')+' · '+b.ja+' / '+b.zh);}
 assert.equal(JSON.stringify(a.s.livingHistory),before);
 for(const other of group)assert.equal(a.C.fits(other,a.C.ctx()),false);
 a.g.date='2027-01-01';for(const other of group)assert.equal(a.C.fits(other,a.C.ctx()),true);
 for(const change of [
  a=>a.s.livingHistory.garden.cat.action='sleep',
  a=>a.s.livingHistory.garden.cat.scene='stream',
  a=>a.s.away.cat=true,
  a=>a.window.SanjoStageModel.layout=()=>({cat:{visible:false,action:'stretch'}}),
  a=>a.s.livingHistory.actors['尊氏'].scene='stream',
  a=>a.s.livingHistory.actors['直义'].status='ended',
  a=>a.s.livingHistory.actors['尊氏'].id='nap',
  a=>a.g.period='night'
 ]){
  const b=setup(t,scene);assert.equal(b.C.poke(t.opener),true);change(b);assert.equal(b.C.fits(t,b.C.ctx(),true),false);const first=b.box.textContent;b.advance();assert.equal(b.box.textContent,first);
 }
}
console.log('Cat stretch: reciprocal cooldown, real visible movement and interrupted captions');
