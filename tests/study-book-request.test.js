'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const w={};new Function('window',read('content/chat-topics.js'))(w);
const ids=['gpt-study-book-request-now','gpt-study-book-request-later'];
const pair=ids.map(id=>w.SanjoChatTopics.find(t=>t.id===id));
function setup(t){
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}}}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'study'}},window={SanjoChatTopics:[t]};
 const document={getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>view,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}};
 const timers=new Map();let next=0;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(window,()=>g,s,document,{visible:()=>true},[t],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {g,s,box,view,C:window.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const [i,t] of pair.entries()){
 assert.ok(t);assert.equal(t.opener,'尊氏');assert.equal(t.cooldownDays,2);assert.deepEqual(t.cooldownWith,[ids[1-i]]);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 const a=setup(t),before=JSON.stringify(a.s.livingHistory);
 assert.equal(a.C.fits(t,a.C.ctx()),true);assert.equal(a.C.poke(t.opener),true);assert.equal(a.C.studyBookShow(),false);
 a.advance();assert.equal(a.C.studyBookShow(),i===0);assert.equal(a.box.textContent,'直義 · '+t.beats[1].ja+' / '+t.beats[1].zh);
 a.advance();assert.equal(a.C.studyBookShow(),false);assert.equal(JSON.stringify(a.s.livingHistory),before);
 for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
 a.g.date='2027-01-01';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),false);
 a.g.date='2027-01-02';for(const other of pair)assert.equal(a.C.fits(other,a.C.ctx()),true);
 for(const change of [a=>a.g.period='night',a=>a.view.dataset.scene='veranda',a=>a.s.livingHistory.actors['尊氏'].id='rest',a=>a.s.livingHistory.actors['直义'].status='ended',a=>a.s.away.bro=true,a=>a.s.away.tada=true]){
  const b=setup(t);assert.equal(b.C.poke(t.opener),true);change(b);assert.equal(b.C.studyBookShow(),false);const line=b.box.textContent;b.advance();assert.equal(b.box.textContent,line);assert.equal(b.C.studyBookShow(),false);
 }
}
for(const t of pair){const a=setup(t);a.C.poke(t.opener);a.advance();a.s.away.tada=true;assert.equal(a.C.studyBookShow(),false);}
const forged=JSON.parse(JSON.stringify(pair[0]));delete forged.beats[0].gesture;
const b=setup(forged);b.C.poke(forged.opener);b.advance();assert.equal(b.C.studyBookShow(),false);
for(const id of ['gpt-study-read-aloud','gpt-study-read-together','gpt-study-read-later']){
 const t=w.SanjoChatTopics.find(t=>t.id===id),a=setup(t);
 assert.equal(a.C.poke(t.opener),true);a.advance();assert.equal(a.C.studyBookShow(),false);
 a.advance();assert.equal(a.C.studyBookShow(),id!=='gpt-study-read-later');
}
