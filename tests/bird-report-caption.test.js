'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../chat-engine.js'),'utf8');
const SLOT=900000,slot=2000000,date='2027-05-12';
function fixture(fact='bird-report-building',id='bird-observation-shared'){
 const actor=()=>({id:'rest',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1});
 const row={id,fact,slot,date,source:'simulation',scene:'veranda',participants:['尊氏','直义']};
 const state={livingHistory:{actors:{'尊氏':actor(),'直义':actor()},recent:[row]},away:{}};
 const box={textContent:'',querySelector:()=>null},stage={dataset:{scene:'veranda'}};
 const g={date,period:'noon',weather:{kind:'clear'},season:{name:'春'},moon:{alt:0}};
 let now=1000,ms=slot*SLOT+5000,memories=0,seq=0;
 const timers=new Map();
 const root={s:state,manual:0,isLeader:true,readOnly:false,ownLease:()=>true,
 garden:()=>g,simMs:()=>ms,Date:{now:()=>now},SanjoLife:{SLOT,visible:()=>true},
 SanjoChatTopics:[],SanjoMemory:{yearAgo:()=>[],record:()=>memories++},
 document:{getElementById:()=>({nextElementSibling:box}),querySelector:()=>stage},
 setInterval:()=>0,setTimeout:(fn,delay)=>{timers.set(++seq,[fn,delay]);return seq;},
 clearTimeout:id=>timers.delete(id)};
 root.window=root;
 vm.runInNewContext(source,root);
 return {root,row,state,box,stage,g,tick:()=>root.SanjoChat.tick(),
  run:()=>{const first=timers.entries().next().value;if(first){timers.delete(first[0]);now+=first[1][1];first[1][0]();}},
  setMs:v=>ms=v,memories:()=>memories};
}
for(const [fact,word] of [['bird-report-building','衔草'],['bird-report-nesting','伏在巢里'],['bird-report-empty','鸟巢是空的']]){
 const f=fixture(fact),before=JSON.stringify(f.state);
 f.tick();assert.ok(f.box.textContent.includes(word));
 f.run();assert.ok(f.box.textContent.includes('什么时候'));
 f.run();assert.ok(f.box.textContent.includes('观鸟'));
 f.run();f.run();assert.equal(f.box.textContent,'');
 f.tick();assert.equal(f.box.textContent,'');assert.equal(f.memories(),0);
 assert.equal(JSON.stringify(f.state),before);
}
let f=fixture(null,'bird-observation-declined');
f.tick();assert.ok(f.box.textContent.includes('想听么'));
f.run();assert.ok(f.box.textContent.includes('静坐'));
f.run();assert.ok(f.box.textContent.includes('嗯'));
assert.equal(f.memories(),0);assert.equal(f.state.chatSeen,undefined);
for(const patch of [{fact:'unknown'},{source:'legacy'},{slot:slot-1},{date:'2027-05-11'},{participants:['尊氏']},{scene:'study'},{id:'birds'}]){
 f=fixture();Object.assign(f.row,patch);f.tick();assert.equal(f.box.textContent,'');
}
f=fixture(null,'bird-observation-shared');f.tick();assert.equal(f.box.textContent,'');
f=fixture('bird-report-building','bird-observation-declined');f.tick();assert.equal(f.box.textContent,'');
for(const who of ['尊氏','直义'])for(const patch of [{id:'nap'},{scene:'study'},{intent:'project'},{status:'ended'},{since:slot+1},{until:slot}]){
 f=fixture();Object.assign(f.state.livingHistory.actors[who],patch);f.tick();assert.equal(f.box.textContent,'');
}
for(const patch of [{story:{}},{storyCaption:'story'},{away:{bro:true}}]){
 f=fixture();Object.assign(f.state,patch);f.tick();assert.equal(f.box.textContent,'');
}
f=fixture();f.root.readOnly=true;f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.stage.dataset.scene='study';f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.setMs(slot*SLOT+90000);f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.box.textContent='existing caption';f.tick();assert.equal(f.box.textContent,'existing caption');
f=fixture();f.state.livingHistory.invitation={};f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.g.weather.kind='rain';f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.g.period='night';f.tick();assert.equal(f.box.textContent,'');
f=fixture();f.tick();f.state.livingHistory.actors['直义'].scene='study';f.run();f.run();assert.equal(f.box.textContent,'');
f=fixture();f.tick();f.box.textContent='new owner';f.run();f.run();assert.equal(f.box.textContent,'new owner');
console.log('bird report captions: replay, refusal, interruption and no duplicate state');

for(const [subject,word] of [['shoot','小芽'],['leaf','新叶'],['flower','花瓣'],['fruit','果实'],['dormant','枝叶']]){
 const f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject=subject;
 const before=JSON.stringify(f.state);f.tick();assert.ok(f.box.textContent.includes(word));assert.ok(f.box.textContent.includes('直義'));
 f.run();assert.ok(f.box.textContent.includes('墨色虽淡'));f.run();assert.ok(f.box.textContent.includes('收起来'));
 f.run();f.run();assert.equal(f.box.textContent,'');f.tick();assert.equal(f.box.textContent,'');
 assert.equal(f.memories(),0);assert.equal(JSON.stringify(f.state),before);
}
f=fixture(null,'plant-sketch-decline');f.tick();assert.ok(f.box.textContent.includes('小图'));
f.run();assert.ok(f.box.textContent.includes('静坐'));f.run();assert.ok(f.box.textContent.includes('这样啊'));assert.equal(f.memories(),0);
for(const patch of [{sketchSubject:'unknown'},{fact:null},{source:'legacy'},{slot:slot-1},{participants:['直义']}]){
 f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject='leaf';Object.assign(f.row,patch);f.tick();assert.equal(f.box.textContent,'');
}
f=fixture(null,'plant-sketch-decline');f.row.sketchSubject='leaf';f.tick();assert.equal(f.box.textContent,'');
f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject='flower';
 Object.assign(f.state.livingHistory.actors['尊氏'],{id:'birds',intent:'project'});
 Object.assign(f.state.livingHistory.actors['直义'],{id:'flowers',intent:'project'});
 f.tick();assert.ok(f.box.textContent.includes('花瓣'));f.state.livingHistory.actors['直义'].intent='routine';f.run();f.run();assert.equal(f.box.textContent,'');
f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject='shoot';f.setMs(slot*SLOT+85000);f.tick();assert.ok(f.box.textContent.includes('小芽'));f.setMs(slot*SLOT+100000);f.run();assert.ok(f.box.textContent.includes('墨色虽淡'));f.setMs((slot+1)*SLOT);f.run();f.run();assert.equal(f.box.textContent,'');
f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject='leaf';f.setMs(slot*SLOT+90000);f.tick();assert.equal(f.box.textContent,'');
console.log('plant sketch captions: five subjects, refusal, project activities, late continuation and state protection');
