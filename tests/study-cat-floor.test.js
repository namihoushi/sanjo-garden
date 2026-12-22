'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const corpusWindow={};new Function('window',read('content/chat-topics.js'))(corpusWindow);
const topic=corpusWindow.SanjoChatTopics.find(t=>t.id==='gpt-cat-tail-book');
const stage=new Function('module',read('stage-model.js')+';return module.exports;')({exports:{}});
const keepsakes=new Function('module',read('keepsakes.js')+';return module.exports;')({exports:{}});
function fixture(){
 const scene='study',s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene,status:'active'},'直义':{id:'reading',scene,status:'active'}},garden:{cat:{scene,action:'sleep',changed:12}},keepsakes:{nap:{since:12,spot:'reader'}}}};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}},timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic],SanjoStageModel:stage,SanjoKeepsakes:keepsakes};
 let visible=true;
 const doc={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>visible},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,w,box,view,api:w.SanjoChat,hide(){visible=false;},advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
assert.ok(topic);assert.equal(topic.when.needs,'cat-study-floor');
const normal=fixture(),before=JSON.stringify(normal.s.livingHistory);
assert.equal(normal.api.fits(topic,normal.api.ctx()),true);
const drawn=stage.layout('study',normal.s).cat;assert.equal(keepsakes.seat(normal.s.livingHistory,drawn),true);
assert.equal(drawn.x,289);assert.equal(drawn.y,409);
assert.equal(normal.api.poke(topic.opener),true);
normal.advance();assert.ok(normal.box.textContent.includes(topic.beats[1].ja));
assert.equal(JSON.stringify(normal.s.livingHistory),before);
for(const change of [
 f=>f.s.livingHistory.keepsakes.nap.spot='painter',
 f=>f.s.livingHistory.keepsakes.nap.spot='sun',
 f=>f.s.livingHistory.keepsakes.nap.spot='shade',
 f=>f.s.livingHistory.keepsakes.nap.since=11,
 f=>{delete f.s.livingHistory.keepsakes;},
 f=>{delete f.s.livingHistory.garden.cat.changed;delete f.s.livingHistory.keepsakes.nap.since;},
 f=>f.s.livingHistory.garden.cat.action='watch',
 f=>f.s.livingHistory.garden.cat.scene='veranda',
 f=>f.s.away.cat=true,
 f=>f.s.livingHistory.actors['直义'].id='sutra',
 f=>f.s.livingHistory.actors['尊氏'].scene='veranda',
 f=>f.s.livingHistory.actors['尊氏'].status='idle',
 f=>f.g.period='night',
 f=>f.hide(),
 f=>{delete f.w.SanjoKeepsakes;},
 f=>{delete f.w.SanjoStageModel;}
]){
 const f=fixture();assert.equal(f.api.poke(topic.opener),true);const line=f.box.textContent;
 change(f);assert.equal(f.api.fits(topic,f.api.ctx(),true),false);
 f.advance();assert.equal(f.box.textContent,line);
 assert.equal(f.api.reprise(f.api.ctx()).length,0);
}
const corpus=corpusWindow.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
for(const id of ['cat-law','gpt-cat-seat','gpt-seat-cat-occupied','gpt-cat-reading-paradox','gpt-night-cat-weight','gpt-night-third-cat']){
 const t=corpus.find(t=>t.id===id);assert.ok(t.beats.every(b=>b.ja&&b.zh));
}
assert.equal(corpus.find(t=>t.id==='gpt-robata-cat-paw').when.needs,'cat-stretching');
console.log('study cat: actual floor anchor, no invented book contact, current nap and actors, subtitle interruption');
