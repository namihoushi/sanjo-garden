'use strict';
// The spoken recollection must be grounded in an actual shared inspection.
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../chat-engine.js'),'utf8');
const id='shared-recall-round-stone-seen';
const today='2027-03-10',day=n=>new Date(Date.parse(today)+n*864e5).toISOString().slice(0,10);
function fixture(code=source,slot=2000000){
 const scene='study',g={date:today,period:'noon',weather:{kind:'clear'},season:{name:'春'},moon:{alt:0}};
 const row={id:'round-stone-seen',fact:'stone-seen',source:'simulation',scene:'veranda',slot,date:day(-2),participants:['尊氏','直义']};
 const stone={author:'尊氏',source:'stream',slot:slot-300,seenTogether:slot,place:'study'};
 const life={cursor:slot+192,recent:[],milestones:[row],depth:{items:{stone},notes:{},years:{},seeds:{}},actors:{
  '尊氏':{id:'jizo',scene,status:'active'},'直义':{id:'reading',scene,status:'active'}}};
 const s={livingHistory:life,chatSeen:{},away:{}},w={SanjoChatTopics:[]},box={textContent:'',querySelector:()=>null},view={dataset:{scene}};
 const timers=new Map();let seq=0;
 const math=Object.create(Math);math.random=()=>0;
 const doc={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const lifeApi={visible:()=>true,depth:{recall:()=>null}};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','Math',code)
  (w,()=>g,s,doc,lifeApi,[],0,true,false,()=>true,(f,ms)=>{timers.set(++seq,{f,ms});return seq;},i=>timers.delete(i),()=>{},math);
 const api=w.SanjoChat;
 return {g,row,stone,life,s,box,view,api,topic(){const before=JSON.stringify(s);const t=api.compose(api.ctx(),()=>0);assert.equal(JSON.stringify(s),before);return t?.id===id?t:null;},
  advance(){const t=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7000);assert.ok(t);timers.delete(t[0]);t[1].f();}};
}
for(const slot of [2000000,2000001]){
 for(const scene of ['veranda','study']){
  const f=fixture(source,slot);f.row.scene=scene;
  const t=f.topic();assert.ok(t);assert.equal(t.opener,slot%2?'尊氏':'直義');
  assert.equal(t.cooldownDays,3);assert.equal(t.beats.length,3);
  assert.equal(t.beats[0].evidence,f.row.date);assert.equal(t.beats[0].status,'witnessed');
  assert.ok(t.beats.every(b=>b.ja&&b.zh));
  const before=JSON.stringify(f.life);
  f.api.force();assert.ok(f.box.textContent.includes(t.beats[0].ja));
  for(let i=1;i<t.beats.length;i++){f.advance();assert.ok(f.box.textContent.includes(t.beats[i].ja));assert.ok(f.box.textContent.includes(t.beats[i].zh));}
  assert.equal(JSON.stringify(f.life),before);assert.equal(f.s.chatSeen[id],today);assert.equal(f.topic(),null);
 }
}
const recent=fixture();recent.life.recent=[recent.row];recent.life.milestones=[];assert.ok(recent.topic());
const moved=fixture();moved.stone.place='veranda';assert.ok(moved.topic());
for(const change of [
 f=>f.life.milestones=[],f=>f.row.source='fiction',f=>f.row.fact='other',f=>f.row.scene='stream',
 f=>f.row.participants=['尊氏'],f=>f.row.participants=['直义','直义'],f=>f.row.participants=['尊氏','直义','猫'],
 f=>f.row.slot--,f=>f.row.slot=String(f.row.slot),f=>delete f.stone.seenTogether,
 f=>f.stone.seenTogether=String(f.row.slot),f=>f.stone.slot=f.row.slot,
 f=>f.stone.author='直义',f=>f.stone.source='study',f=>delete f.life.depth.items.stone,
 f=>f.life.cursor=f.row.slot-1,f=>f.row.date=day(0),f=>f.row.date=day(-8),
 f=>f.row.date='2027-02-30',f=>f.g.period='night',f=>f.view.dataset.scene='veranda',
 f=>f.life.actors['直义'].status='interrupted',f=>f.life.actors['尊氏'].id='rest',
 f=>f.life.actors['直义'].scene='veranda',f=>f.s.away.tada=true,
 f=>f.s.chatSeen[id]=day(-1)
]){const f=fixture();change(f);assert.equal(f.topic(),null);}
for(const n of [-1,-7]){const f=fixture();f.row.date=day(n);assert.ok(f.topic());}
const interrupted=fixture();const t=interrupted.topic();interrupted.api.force();
const last=interrupted.box.textContent;interrupted.life.actors['直义'].status='interrupted';interrupted.advance();assert.equal(interrupted.box.textContent,last);
console.log('round stone shared subtitles: real evidence, both voices, cooldown, interruption, no life mutation');
