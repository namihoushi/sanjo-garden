'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
new Function('window',read('content/chat-topics-claude.js'))(window);
const corpus=window.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
 const scene=topic.when.scenes[0], w={}, s={livingHistory:{actors:{}},away:{},chatSeen:{}};
 for(const [who,id] of Object.entries(topic.when.activities))s.livingHistory.actors[who]={id,status:'active',scene};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null}, view={dataset:{scene}};
 const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const timers=new Map();let next=0, now=100000;
 const Date={now:()=>now};
 w.SanjoChatTopics=[topic];
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','Date',read('chat-engine.js'))(w,()=>g,s,document,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{},Date);
 return {s,g,view,box,api:w.SanjoChat,age(ms){now=100000+ms;},advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}

const C=require('../companionship.js');
for(const [id,opener,helper] of [
 ['gpt-rest-sleeve-help-tada','直義','tada'],
 ['gpt-rest-sleeve-help-bro','尊氏','bro'],
 ['gpt-rest-sleeve-help-decline','尊氏',null]
]){
 const t=corpus.find(t=>t.id===id);assert.ok(t);assert.equal(t.cooldownDays,2);
 const f=fixture(t),before=JSON.stringify(f.s.livingHistory);
 assert.equal(f.api.poke(opener),true);
 assert.equal(f.api.acceptedSleeveHelp(),null);
 f.advance();assert.equal(f.api.acceptedSleeveHelp(),helper);
 for(const [age,phase] of [[0,'approach'],[1999,'approach'],[2000,'contact'],[4499,'contact'],[4500,'return'],[6499,'return'],[6500,null]]){f.age(age);assert.equal(f.api.acceptedSleeveHelpPhase(),helper?phase:null);}
 f.age(0);
 const line=f.box.textContent;f.box.textContent='interrupted';assert.equal(f.api.acceptedSleeveHelp(),null);assert.equal(f.api.acceptedSleeveHelpPhase(),null);f.box.textContent=line;
 f.view.dataset.scene='study';assert.equal(f.api.acceptedSleeveHelp(),null);f.view.dataset.scene='veranda';
 f.s.away.bro=true;assert.equal(f.api.acceptedSleeveHelp(),null);delete f.s.away.bro;
 f.s.livingHistory.actors['直义'].id='tea';assert.equal(f.api.acceptedSleeveHelp(),null);f.s.livingHistory.actors['直义'].id='rest';
 assert.equal(f.api.acceptedSleeveHelp(),helper);
 f.advance();assert.equal(f.api.acceptedSleeveHelp(),null);
 assert.equal(JSON.stringify(f.s.livingHistory),before);
}
const state={livingHistory:{actors:{'尊氏':{id:'rest',scene:'veranda',status:'active',since:12},'直义':{id:'rest',scene:'veranda',status:'active',since:12}}}};
const people=[{id:'bro',visible:true,pose:'talk',x:440,y:376,token:12},{id:'tada',visible:true,pose:'turn',x:291,y:375,token:12}];
const light={period:'morning'},cat={visible:false},before=JSON.stringify([state,people,cat]);
for(const id of ['bro','tada']){
 const approach=C.sleeveHelp(state,light,people,cat,id,'approach');
 assert.equal(approach.bro.x,438);assert.equal(approach.tada.x,353);assert.equal(approach.bro.company,undefined);assert.equal(approach.tada.company,undefined);
 const back=C.sleeveHelp(state,light,people,cat,id,'return');assert.equal(Object.keys(back.bro).length,0);assert.equal(Object.keys(back.tada).length,0);
 assert.equal(C.sleeveHelp(state,light,people,cat,id,'bad'),null);
 for(const phase of ['approach','contact','return'])assert.equal(C.sleeveHelp(state,light,people,{visible:true,x:366},id,phase),null);
 const cue=C.sleeveHelp(state,light,people,cat,id,'contact');assert.equal(cue.bro.x,438);assert.equal(cue.tada.x,353);assert.equal(cue.bro.companyBy,id);
 assert.equal(C.sleeveHelp(state,light,people,{visible:true,x:366},id),null);
 assert.equal(C.sleeveHelp(state,light,people,{visible:true},id),null);
 assert.equal(C.sleeveHelp(state,light,[{...people[0],outdoor:true},people[1]],cat,id),null);
 assert.equal(C.sleeveHelp({...state,story:true},light,people,cat,id),null);
 assert.equal(C.sleeveHelp(state,light,[{...people[0],token:11},people[1]],cat,id),null);
}
assert.equal(C.sleeveHelp(state,light,people,cat,null),null);
assert.equal(JSON.stringify([state,people,cat]),before);
const src=read('presentation.js');
assert.ok(src.includes('window.SanjoChat?.acceptedSleeveHelp?.()'));
assert.ok(src.includes('if(help)for(const p of cast.people)Object.assign(p,help[p.id])'));
assert.ok(src.includes('window.SanjoChat?.acceptedSleeveHelpPhase?.()'));
assert.ok(src.includes('cat,acceptedHelper,helpPhase)'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('sleeve help phases: approach without contact, contact, return, interruption, refusal and offline references');
