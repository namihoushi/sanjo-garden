'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const corpus={};new Function('window',read('content/chat-topics.js'))(corpus);
const all=corpus.SanjoChatTopics;
const ids=["gpt-cat-nearby-seat-bro","gpt-cat-nearby-seat-tada","gpt-cat-nearby-tea-path"];
const pair=ids.map(id=>all.find(t=>t.id===id));
function setup(t,scene,bro='tea',tada='tea'){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{cursor:101,actors:{'尊氏':{id:scene==='study'?'jizo':bro,scene,status:'active'},'直义':{id:scene==='study'?'sutra':tada,scene,status:'active'}},garden:{cat:{scene,action:'near'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}},window={SanjoChatTopics:[t],SanjoStageModel:{layout:()=>({cat:{visible:true,action:s.livingHistory.garden.cat.action}})}};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','simMs',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true,observance:()=>null},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{},()=>0);
 return {g,s,box,view,window,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}

assert.equal(new Set(all.map(t=>t.id)).size,all.length);
for(const t of pair){
 assert.ok(t);assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,ids.filter(id=>id!==t.id));
 for(const period of ['morning','noon','afternoon']){
  const a=setup(t,'veranda');a.g.period=period;const before=JSON.stringify(a.s.livingHistory);
  assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);
  for(const [i,b] of t.beats.entries()){if(i)a.advance();assert.equal(a.box.textContent,(b.who==='A'?t.opener:t.opener==='直義'?'尊氏':'直義')+' · '+b.ja+' / '+b.zh);}
  assert.equal(JSON.stringify(a.s.livingHistory),before);
  for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-01';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
  a.g.date='2027-01-02';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),true);
 }
 for(const change of [
  a=>a.s.livingHistory.garden.cat.action='sleep',
  a=>a.s.livingHistory.garden.cat.scene='stream',
  a=>a.s.away.cat=true,
  a=>a.window.SanjoStageModel.layout=()=>({cat:{visible:false,action:'near'}}),
  a=>a.window.SanjoStageModel.layout=()=>({cat:{visible:true,action:'watch'}}),
  a=>a.s.livingHistory.actors['尊氏'].scene='stream',
  a=>a.s.livingHistory.actors['直义'].status='ended',
  a=>a.s.livingHistory.actors['尊氏'].id='nap',
  a=>a.s.away.tada=true,
  a=>a.g.period='night'
 ]){
  const a=setup(t,'veranda');assert.equal(a.C.poke(t.opener),true);change(a);
  assert.equal(a.C.fits(t,a.C.ctx(),true),false);const first=a.box.textContent;a.advance();assert.equal(a.box.textContent,first);
 }
 for(const bro of ['rest','tea','look'])for(const tada of ['rest','tea','look']){
  const a=setup(t,'veranda',bro,tada);
  const expected=t.id===ids[2]?bro==='tea'&&tada==='tea':bro!=='look'&&tada!=='look';
  assert.equal(a.C.fits(t,a.C.ctx()),expected,`${t.id}: ${bro}/${tada}`);
  if(expected){assert.equal(a.C.poke(t.opener),true);a.s.livingHistory.actors['直义'].id='look';assert.equal(a.C.fits(t,a.C.ctx(),true),false);const first=a.box.textContent;a.advance();assert.equal(a.box.textContent,first);}
 }
 const b=setup(t,'study');assert.equal(b.C.fits(t,b.C.ctx()),false);
}
console.log('Cat nearby: both voices, observed current proximity, shared cooldown and interrupted captions');
