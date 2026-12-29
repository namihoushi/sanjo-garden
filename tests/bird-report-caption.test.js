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
 garden:()=>g,simMs:()=>ms,Date:{now:()=>now,parse:Date.parse},SanjoLife:{SLOT,visible:()=>true},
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

for(const [subject,word] of [['shoot','小芽'],['leaf','新叶'],['flower','花瓣'],['fruit','果实'],['dormant','冬枝']]){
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

function stoneFixture(scene='veranda',recall=false){
 const f=fixture(recall?'stone-recalled':'stone-seen',recall?'round-stone-recall':'round-stone-seen');
 f.row.scene=f.stage.dataset.scene=scene;
 const h=f.state.livingHistory;
 const stone={author:'尊氏',source:'stream',place:scene,slot:slot-400,seenTogether:recall?slot-200:slot};
 if(recall)stone.recalledTogether=slot;
 if(scene==='study'){stone.position='paper';stone.firstUse=slot-300;f.g.weather.kind='rain';}
 h.depth={items:{stone}};
 for(const [who,a] of Object.entries(h.actors)){
  a.scene=scene;
  if(scene==='study'){a.id=who==='尊氏'?'jizo':'sutra';a.intent='project';}
 }
 return {...f,stone};
}
for(const scene of ['veranda','study'])for(const recall of [false,true]){
 const f=stoneFixture(scene,recall),before=JSON.stringify(f.state);
 f.tick();assert.ok(f.box.textContent.startsWith(scene==='study'?'直義':'尊氏'));
 assert.ok(f.box.textContent.includes(recall?'端详':scene==='study'?'更平':'不甚圆'));
 f.run();assert.ok(f.box.textContent.startsWith(scene==='study'?'尊氏':'直義'));
 if(!recall){f.run();assert.ok(f.box.textContent.includes(scene==='study'?'卷角':'原处'));}
 f.run();f.run();assert.equal(f.box.textContent,'');f.tick();assert.equal(f.box.textContent,'');
 assert.equal(f.memories(),0);assert.equal(JSON.stringify(f.state),before);
}
for(const patch of [{source:'legacy'},{author:'直义'},{place:'stream'},{slot},{seenTogether:slot-1},{position:'paper'}]){
 const f=stoneFixture();Object.assign(f.stone,patch);f.tick();assert.equal(f.box.textContent,'');
}
for(const patch of [{firstUse:slot},{firstUse:undefined},{position:'shelf'}]){
 const f=stoneFixture('study');Object.assign(f.stone,patch);f.tick();assert.equal(f.box.textContent,'');
}
for(const patch of [{fact:'stone-seen'},{source:'legacy'},{scene:'study'},{participants:['尊氏']}]){
 const f=stoneFixture('veranda',true);Object.assign(f.row,patch);f.tick();assert.equal(f.box.textContent,'');
}
f=stoneFixture('study');f.state.livingHistory.actors['直义'].id='reading';f.tick();assert.ok(f.box.textContent.includes('更平'));f.stone.place='veranda';f.run();f.run();assert.equal(f.box.textContent,'');
f=stoneFixture('study');f.state.livingHistory.actors['尊氏'].id='rest';f.tick();assert.equal(f.box.textContent,'');
f=stoneFixture();f.g.weather.kind='rain';f.tick();assert.equal(f.box.textContent,'');
f=stoneFixture('study',true);f.stone.recalledTogether=slot-1;f.tick();assert.equal(f.box.textContent,'');
f=stoneFixture();f.state.livingHistory.depth.items={};f.tick();assert.equal(f.box.textContent,'');
f=stoneFixture('study');f.setMs(slot*SLOT+90000);f.tick();assert.equal(f.box.textContent,'');
f=stoneFixture('study');f.setMs(slot*SLOT+85000);f.tick();assert.ok(f.box.textContent.includes('更平'));f.setMs(slot*SLOT+100000);f.run();assert.ok(f.box.textContent.includes('没留意'));f.setMs((slot+1)*SLOT);f.run();f.run();assert.equal(f.box.textContent,'');
console.log('round stone captions: first encounter and recall, both rooms, actual object and activity gates');

// A real accepted report drives the paper pose through the first two spoken beats.
const M=require('../stage-model.js');
const people=[{id:'bro',visible:true,pose:'sit',x:440,y:376},{id:'tada',visible:true,pose:'sit',x:291,y:375}];
const showing=f=>f.root.SanjoChat.plantSketchShowing();
for(const subject of ['shoot','leaf','flower','fruit','dormant']){
 const f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject=subject;
 const h=f.state.livingHistory;h.cursor=slot;f.setMs(slot*SLOT+85000);f.tick();
 assert.equal(showing(f),subject);
 assert.equal(M.sketchCue('veranda',h,f.g,slot*SLOT+85000,people),false);
 assert.equal(M.sketchSubject('veranda',h,f.g,slot*SLOT+85000,people,showing(f)),subject);
 assert.equal(M.sketchCue('veranda',h,f.g,slot*SLOT+85000,people,'invalid'),false);
 f.setMs(slot*SLOT+100000);f.run();assert.equal(showing(f),subject);
 assert.equal(M.sketchSubject('veranda',h,f.g,slot*SLOT+100000,people,showing(f)),subject);
 f.run();assert.equal(showing(f),null);assert.equal(f.memories(),0);
}
for(const disrupt of [f=>f.box.textContent='other caption',f=>f.root.readOnly=true,f=>f.state.livingHistory.actors['直义'].scene='study',f=>f.setMs((slot+1)*SLOT),f=>f.row.sketchSubject='fruit',f=>f.root.SanjoPresentation={browsing:()=>true}]){
 const f=fixture('plant-sketch-view','plant-sketch-seen');f.row.sketchSubject='leaf';f.tick();assert.equal(showing(f),'leaf');disrupt(f);assert.equal(showing(f),null);
}
f=fixture(null,'plant-sketch-decline');f.tick();assert.equal(showing(f),null);f.run();assert.equal(showing(f),null);
f=fixture();f.tick();assert.equal(showing(f),null);
console.log('plant sketch presentation: actual accepted caption, matching ink and late opening, no refusal or interrupted cue');

// Live first inspection, not recollection: a head-only study gesture.
const looking=f=>f.root.SanjoChat.roundStoneLooking();
const desk=[{id:'bro',visible:true,pose:'paint',toward:-1,x:437,y:348},{id:'tada',visible:true,pose:'write',toward:1,x:281,y:353}];
for(const recall of [false,true]){
 const f=stoneFixture('study',recall),before=JSON.stringify(f.state);f.tick();
 assert.equal(looking(f),!recall);
 assert.equal(M.roundStoneGlance('study',f.state.livingHistory,desk,looking(f)),!recall);
 f.run();assert.equal(looking(f),!recall);f.run();assert.equal(looking(f),false);
 assert.equal(JSON.stringify(f.state),before);assert.equal(f.memories(),0);
}
for(const disrupt of [f=>f.box.textContent='other caption',f=>f.root.readOnly=true,f=>f.stone.position='floor',f=>f.setMs((slot+1)*SLOT),f=>f.root.SanjoPresentation={browsing:()=>true}]){
 const f=stoneFixture('study');f.tick();assert.equal(looking(f),true);disrupt(f);assert.equal(looking(f),false);
}
for(const patch of [{visible:false},{company:'lean'},{pose:'doze'},{toward:1},{x:100},{peek:true}]){
 const f=stoneFixture('study');f.tick();assert.equal(M.roundStoneGlance('study',f.state.livingHistory,[{...desk[0],...patch},desk[1]],looking(f)),false);
}
{const f=stoneFixture();f.tick();assert.equal(M.roundStoneGlance('veranda',f.state.livingHistory,desk,looking(f)),false);}
console.log('round stone presentation: verified first inspection only; both desks, no mutation');


function portraitFixture(id='portrait-seen'){
 const f=fixture(null,id),h=f.state.livingHistory;
 f.row.scene=f.stage.dataset.scene='study';
 Object.assign(h.actors['尊氏'],{scene:'study',id:'jizo',intent:'project',since:slot-1});
 Object.assign(h.actors['直义'],{scene:'study',id:'reading',intent:'project'});
 h.keepsakes={finished:'2027-05-10',portraitOffer:{slot,date,reply:id}};
 return f;
}
for(const [id,words] of [
 ['portrait-seen',['小像','断案']],
 ['portrait-question',['看看这个','低头','知道我在画你']],
 ['portrait-decline',['小画','读书','嗯']]
]){
 const f=portraitFixture(id),before=JSON.stringify(f.state);
 for(let i=0;i<words.length;i++){
  if(i===0)f.tick();else f.run();
  assert.ok(f.box.textContent.startsWith(i%2?'直義':'尊氏'));
  assert.ok(f.box.textContent.includes(words[i]));
  if(id==='portrait-decline')assert.ok(!/小像|眉間|眉间|画你/.test(f.box.textContent));
 }
 f.run();f.run();assert.equal(f.box.textContent,'');f.tick();assert.equal(f.box.textContent,'');
 assert.equal(f.memories(),0);assert.equal(JSON.stringify(f.state),before);
}
for(const change of [
 f=>f.row.source='legacy',f=>f.row.fact='private',f=>f.row.participants=['尊氏'],
 f=>f.state.livingHistory.keepsakes.finished=date,
 f=>delete f.state.livingHistory.keepsakes.finished,
 f=>f.state.livingHistory.keepsakes.portraitOffer.reply='portrait-decline',
 f=>f.state.livingHistory.keepsakes.portraitOffer.slot=slot-1,
 f=>f.state.livingHistory.keepsakes.portraitOffer.date='2027-05-11',
 f=>f.state.livingHistory.actors['直义'].since=slot-1,
 f=>f.state.livingHistory.actors['直义'].id='sutra',
 f=>f.state.livingHistory.actors['尊氏'].id='rest',
 f=>f.state.livingHistory.invitation={},
 f=>f.setMs(slot*SLOT+90000),f=>f.root.readOnly=true
]){
 const f=portraitFixture();change(f);f.tick();assert.equal(f.box.textContent,'');
}
{
 const f=portraitFixture('portrait-question');f.g.weather.kind='rain';f.setMs(slot*SLOT+85000);
 f.tick();assert.ok(f.box.textContent.includes('看看这个'));f.setMs(slot*SLOT+100000);
 f.run();assert.ok(f.box.textContent.includes('低头'));
 f.setMs((slot+1)*SLOT);f.run();f.run();assert.equal(f.box.textContent,'');
}
{
 const f=portraitFixture('portrait-question');f.tick();
 f.state.livingHistory.keepsakes.portraitOffer.reply='portrait-decline';
 f.run();f.run();assert.equal(f.box.textContent,'');
}
console.log('portrait captions: actual completed artwork offer, three outcomes, refusal privacy and replay boundaries');

function hatFixture(id='hat-seen'){
 const f=portraitFixture(id),h=f.state.livingHistory;
 h.actors['直义'].since=slot-1;
 h.keepsakes={hatSketch:'2027-05-10',hatOffer:{slot,date,reply:id}};
 return f;
}
for(const [id,words] of [
 ['hat-seen',['更喜欢','没有人戴过']],
 ['hat-joke',['两顶乌帽子','歪的这顶','全在兄长自己']],
 ['hat-decline',['小图','先收着','知道了']]
]){
 const f=hatFixture(id),before=JSON.stringify(f.state);
 for(let i=0;i<words.length;i++){
  if(i===0)f.tick();else f.run();
  assert.ok(f.box.textContent.startsWith(i%2?'尊氏':'直義'));
  assert.ok(f.box.textContent.includes(words[i]));
  if(id==='hat-decline')assert.ok(!/烏帽子|乌帽子|歪|傾いた/.test(f.box.textContent));
 }
 f.run();f.run();assert.equal(f.box.textContent,'');f.tick();assert.equal(f.box.textContent,'');
 assert.equal(f.memories(),0);assert.equal(JSON.stringify(f.state),before);
}
for(const change of [
 f=>f.row.id='hat-private',f=>f.row.source='legacy',f=>f.row.fact='private',
 f=>f.row.participants=['直义'],f=>f.row.slot=slot-1,
 f=>f.state.livingHistory.keepsakes.hatSketch='2027-05-11',
 f=>f.state.livingHistory.keepsakes.hatSketch='invalid',
 f=>delete f.state.livingHistory.keepsakes.hatSketch,
 f=>f.state.livingHistory.keepsakes.hatOffer.reply='hat-private',
 f=>f.state.livingHistory.keepsakes.hatOffer.slot=slot-1,
 f=>f.state.livingHistory.keepsakes.hatOffer.date='2027-05-11',
 f=>f.state.livingHistory.actors['直义'].since=slot,
 f=>f.state.livingHistory.actors['尊氏'].since=slot,
 f=>f.state.livingHistory.actors['直义'].id='sutra',
 f=>f.state.livingHistory.actors['尊氏'].id='rest',
 f=>f.state.livingHistory.invitation={},
 f=>f.setMs(slot*SLOT+90000),f=>f.root.readOnly=true
]){
 const f=hatFixture();change(f);f.tick();assert.equal(f.box.textContent,'');
}
{
 const f=hatFixture('hat-joke');f.g.weather.kind='rain';f.setMs(slot*SLOT+85000);
 f.tick();assert.ok(f.box.textContent.includes('两顶乌帽子'));f.setMs(slot*SLOT+100000);
 f.run();assert.ok(f.box.textContent.includes('歪的这顶'));
 f.setMs((slot+1)*SLOT);f.run();f.run();assert.equal(f.box.textContent,'');
}
{
 const f=hatFixture('hat-joke');f.tick();
 f.state.livingHistory.keepsakes.hatOffer.reply='hat-decline';
 f.run();f.run();assert.equal(f.box.textContent,'');
}
console.log('hat captions: both established activities, actual offer, three outcomes, no private reveal or state mutation');

// The finished portrait is held for the first two accepted lines only.
for(const id of ['portrait-seen','portrait-question','portrait-decline']){
 const f=portraitFixture(id),show=()=>f.root.SanjoChat.studyPaintShow(),before=JSON.stringify(f.state);
 assert.equal(show(),false);f.tick();assert.equal(show(),id==='portrait-decline'?false:'portrait');
 f.run();assert.equal(show(),id==='portrait-decline'?false:'portrait');
 f.run();assert.equal(show(),false);f.run();assert.equal(show(),false);
 assert.equal(JSON.stringify(f.state),before);assert.equal(f.memories(),0);
}
for(const change of [f=>f.root.readOnly=true,f=>f.box.textContent='other caption',f=>f.stage.dataset.scene='veranda',f=>f.setMs((slot+1)*SLOT),f=>f.state.livingHistory.keepsakes.portraitOffer.reply='portrait-decline',f=>f.root.SanjoPresentation={browsing:()=>true},f=>f.root.SanjoMetaPlaying=()=>true]){
 const f=portraitFixture();f.tick();assert.equal(f.root.SanjoChat.studyPaintShow(),'portrait');change(f);assert.equal(f.root.SanjoChat.studyPaintShow(),false);
}
console.log('portrait gesture: accepted only, first two lines, interruptions, no saved changes');

for(const id of ['hat-seen','hat-joke','hat-decline']){
 const f=hatFixture(id),show=()=>f.root.SanjoChat.hatSketchShowing(),before=JSON.stringify(f.state);
 const expected=id!=='hat-decline';
 assert.equal(show(),false);f.tick();assert.equal(show(),expected);
 f.run();assert.equal(show(),expected);f.run();assert.equal(show(),false);
 f.run();assert.equal(show(),false);assert.equal(JSON.stringify(f.state),before);assert.equal(f.memories(),0);
}
for(const change of [f=>f.root.readOnly=true,f=>f.box.textContent='other caption',f=>f.stage.dataset.scene='veranda',f=>f.setMs((slot+1)*SLOT),f=>f.state.livingHistory.keepsakes.hatOffer.reply='hat-decline',f=>f.root.SanjoPresentation={browsing:()=>true},f=>f.root.SanjoMetaPlaying=()=>true]){
 const f=hatFixture();f.tick();assert.equal(f.root.SanjoChat.hatSketchShowing(),true);change(f);assert.equal(f.root.SanjoChat.hatSketchShowing(),false);
}
{
 const seats=[desk[0],{...desk[1],pose:'read'}];
 assert.equal(M.hatSketchCue('study',seats,true),true);
 assert.equal(M.hatSketchCue('study',seats,false),false);
 assert.equal(M.hatSketchCue('veranda',seats,true),false);
 for(const patch of [{visible:false},{pose:'write'},{toward:-1},{x:0},{company:'lean'},{peek:true}])
  assert.equal(M.hatSketchCue('study',[seats[0],{...seats[1],...patch}],true),false);
 assert.ok(M.sketchInk('hat-pair')!==M.sketchInk('leaf'));
 assert.ok(M.sketchInk('hat-pair').includes('M2 7'));
}
console.log('hat gesture: witnessed accepted offer only, seat gate, distinct ink, no saved changes');
