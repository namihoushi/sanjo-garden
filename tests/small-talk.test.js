'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const win = {};
const s = {chatSeen:{}};
const context = {window:win,s,garden(){},setInterval(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../content/chat-topics.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(require.resolve('../chat-engine.js'),'utf8'),context);
const all=win.SanjoChatTopics;
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
const fits=win.SanjoChat.fits;
const date='2026-12-18';
const ctx=(scene,weather='clear',period='noon',cat=false)=>({scene,g:{date,weather:{kind:weather},period,season:{name:'冬'}},life:{garden:{cat:cat?{scene,action:cat==='sleep'?'sleep':'near'}:null}}});
const cases=[
 ['gpt-cat-curled-tail','直義',ctx('veranda','clear','noon','sleep'),[ctx('veranda'),ctx('veranda','clear','noon',true),ctx('veranda','clear','night','sleep'),ctx('stream','clear','noon','sleep')]],
 ['gpt-cat-sleeping-quiet','尊氏',ctx('study','clear','noon','sleep'),[ctx('study'),ctx('study','clear','noon',true),ctx('robata','clear','night','sleep'),ctx('stream','clear','noon','sleep')]],
 ['gpt-ink-cap-study','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-portrait-no-sitting','尊氏',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-bird-in-flight','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-picture-back','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-cat-name-play','直義',ctx('veranda','clear','noon',true),[ctx('veranda'),ctx('study','clear','noon',true)]],
 ['gpt-study-not-now','尊氏',ctx('study'),[ctx('veranda')]],
 ['gpt-rain-counting','直義',ctx('veranda','rain'),[ctx('veranda'),ctx('veranda','rain','night'),ctx('study','rain')]],
 ['gpt-cap-mischief','直義',ctx('veranda'),[ctx('veranda','clear','night'),ctx('study')]],
 ['gpt-cat-dream-guess','尊氏',ctx('robata','clear','noon','sleep'),[ctx('robata'),ctx('robata','clear','noon',true),ctx('study','clear','noon','sleep')]]
];
for(const [id,opener,yes,no] of cases){
 const t=all.find(x=>x.id===id);
 assert.ok(t,id);
 assert.equal(t.opener,opener);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&['A','B'].includes(b.who)));
 assert.ok(fits(t,yes));
 for(const c of no)assert.equal(fits(t,c),false);
 s.chatSeen[id]=date;
 assert.equal(fits(t,yes),false);
 assert.ok(fits(t,yes,true));
 s.chatSeen[id]=new Date(Date.parse(date)-t.cooldownDays*864e5).toISOString().slice(0,10);
 assert.ok(fits(t,yes));
 delete s.chatSeen[id];
}
assert.ok(fits(all.find(t=>t.id==='gpt-cat-dream-guess'),ctx('veranda','clear','noon','sleep')));
assert.ok(fits(all.find(t=>t.id==='gpt-cat-curled-tail'),ctx('robata','clear','noon','sleep')));
assert.ok(fits(all.find(t=>t.id==='gpt-cat-sleeping-quiet'),ctx('robata','clear','noon','sleep')));
// Portrait callbacks must follow actual shared viewing, never refusal or private art.
const recallDate='2026-12-16';
const viewing=id=>({id,date:recallDate,source:'simulation',scene:'study',participants:['尊氏','直义']});
const recall=(recent=[],milestones=[],scene='study',period='noon')=>{
 const c=ctx(scene,'clear',period);c.life.recent=recent;c.life.milestones=milestones;
 c.life.garden.plant={stage:'flower'};c.life.garden.bird={stage:'away'};
 return win.SanjoChat.compose(c,()=>0);
};
const isPortrait=t=>!!t?.id?.startsWith('shared-recall-portrait-');
for(const id of ['portrait-seen','portrait-question']){
 const row=viewing(id), key='shared-recall-'+id;
 const topic=recall([row]);
 assert.equal(topic.id,key);
 assert.equal(topic.opener,id==='portrait-seen'?'尊氏':'直義');
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&b.evidence===recallDate));
 assert.equal(topic.beats[0].status,'witnessed');
 assert.equal(recall([], [row]).id,key);
 assert.equal(recall([row],[row]).id,key);
 assert.equal(isPortrait(recall([row],[],'veranda')),false);
 for(const bad of [
  {...row,source:'manual'}, {...row,source:undefined},
  {...row,participants:['直义']}, {...row,participants:['尊氏','尊氏']},
  {...row,participants:undefined}, {...row,scene:'stream'},
  {...row,date:'2026-12-18'}, {...row,date:'2026-12-19'},
  {...row,date:'2026-12-10'}, {...row,date:'not-a-date'}
 ])assert.equal(isPortrait(recall([bad],[bad])),false);
 s.chatSeen[key]=date;
 assert.equal(isPortrait(recall([row],[row])),false);
 delete s.chatSeen[key];
}
for(const id of ['portrait-decline','hat-study','finish-brow','stone-portrait'])
 assert.equal(isPortrait(recall([viewing(id)],[viewing(id)])),false);
assert.equal(isPortrait(recall()),false);
console.log('small talk ok');

// A shared hat drawing can become a later joke, but private drawings and
// declined offers must not reveal their contents to the other person.
const isHat=t=>!!t?.id?.startsWith('shared-recall-hat-');
for(const id of ['hat-seen','hat-joke']){
 const row=viewing(id),key='shared-recall-'+id;
 const topic=recall([row]);
 assert.equal(topic.id,key);
 assert.equal(topic.opener,id==='hat-seen'?'直義':'尊氏');
 assert.equal(topic.cooldownDays,3);
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&b.evidence===recallDate));
 assert.equal(topic.beats[0].status,'witnessed');
 assert.deepEqual(Array.from(topic.beats,b=>b.who),['A','B','A','B']);
 assert.equal(recall([], [row]).id,key);
 assert.equal(recall([row],[row]).id,key);
 assert.equal(isHat(recall([row],[],'veranda')),false);
 assert.equal(isHat(recall([row],[],'study','night')),false);
 for(const bad of [
  {...row,source:'manual'}, {...row,source:undefined},
  {...row,participants:['直义']}, {...row,participants:['尊氏','尊氏']},
  {...row,participants:undefined}, {...row,scene:'stream'},
  {...row,date:'2026-12-18'}, {...row,date:'2026-12-19'},
  {...row,date:'2026-12-10'}, {...row,date:'2026-12-00'}, {...row,date:'not-a-date'}
 ])assert.equal(isHat(recall([bad],[bad])),false);
 s.chatSeen[key]=date;
 assert.equal(isHat(recall([row],[row])),false);
 delete s.chatSeen[key];
}
for(const id of ['hat-private','hat-study','hat-decline','portrait-decline','stone-portrait'])
 assert.equal(isHat(recall([viewing(id)],[viewing(id)])),false);
assert.equal(isHat(recall()),false);
console.log('hat recall ok');

 // Repeated nap history only selects present-tense observations, never fabricated shared memories.
 const today=Date.parse(date)/864e5;
 for(const [id,scene,opener,period] of [
  ['gpt-cat-person-or-place','study','尊氏','noon'],
  ['gpt-cat-sunny-company','veranda','直義','morning']
 ]){
  const t=all.find(x=>x.id===id);
  const rows=[{day:today-2,scene},{day:today-1,scene}];
  const contextFor=(history=rows,where=scene,time=period,cat='sleep',weather='clear')=>{
   const c=ctx(where,weather,time,cat);
   if(history!==undefined)c.life.depth={catNaps:history};
   return c;
  };
  const yes=contextFor();
  assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,3);
  assert.ok(t.beats.every(b=>b.ja&&b.zh));assert.deepEqual(Array.from(t.beats,b=>b.who),['A','B','A','B']);
  assert.ok(fits(t,yes));
  for(const history of [null,[],[rows[0]],[rows[0],rows[0]],
   [{day:today,scene},rows[0]],[{day:today+1,scene},rows[0]],
   [{day:today-14,scene},rows[0]],[{day:today-1.5,scene},rows[0]],
   [rows[0],{day:today-1,scene:'stream'}],
   [...rows,{day:today-1,scene:'robata'}]])
    assert.equal(fits(t,contextFor(history)),false);
  const old=ctx(scene,'clear',period,'sleep');old.life.depth={catSpots:{[scene]:100}};
  assert.equal(fits(t,old),false);
  assert.ok(fits(t,contextFor([{day:today-13,scene},rows[0]])));
  assert.equal(fits(t,contextFor(rows,scene,'night')),false);
  assert.equal(fits(t,contextFor(rows,scene,period,true)),false);
  assert.equal(fits(t,contextFor(rows,scene,period,false)),false);
  assert.equal(fits(t,contextFor(rows,'stream')),false);
  if(scene==='veranda'){
   assert.equal(fits(t,contextFor(rows,scene,period,'sleep','rain')),false);
   assert.equal(fits(t,contextFor(rows,scene,'afternoon')),false);
  }
  s.chatSeen[id]=date;assert.equal(fits(t,yes),false);
  s.chatSeen[id]=new Date(Date.parse(date)-3*864e5).toISOString().slice(0,10);assert.ok(fits(t,yes));
  delete s.chatSeen[id];
 }
 console.log('nap observations ok');

// Shared study talk must reflect both actual active projects, even on reprise.
for(const [id,activity,opener] of [
 ['gpt-study-page-and-brush','reading','尊氏'],
 ['gpt-study-two-brushes','sutra','直義']
]){
 const t=all.find(x=>x.id===id);
 const c=ctx('study');
 c.life.actors={'尊氏':{id:'jizo',status:'active',scene:'study'},'直义':{id:activity,status:'active',scene:'study'}};
 assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,2);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 assert.ok(fits(t,c));assert.ok(fits(t,c,true));
 for(const who of ['尊氏','直义']){
  for(const patch of [{id:'rest'},{status:'paused'},{scene:'veranda'}]){
   const bad={...c,life:{...c.life,actors:{...c.life.actors,[who]:{...c.life.actors[who],...patch}}}};
   assert.equal(fits(t,bad),false);assert.equal(fits(t,bad,true),false);
  }
  const missing={...c.life.actors};delete missing[who];
  assert.equal(fits(t,{...c,life:{...c.life,actors:missing}}),false);
  s.away={[who==='尊氏'?'bro':'tada']:true};assert.equal(fits(t,c,true),false);delete s.away;
 }
 assert.equal(fits(t,{...c,g:{...c.g,period:'night'}}),false);
 assert.equal(fits(t,{...c,scene:'veranda'}),false);
 s.chatSeen[id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));
 s.chatSeen[id]=new Date(Date.parse(date)-2*864e5).toISOString().slice(0,10);assert.ok(fits(t,c));
 delete s.chatSeen[id];
}
console.log('independent study activities ok');

// Tea offers are proposals, not completed actions. Both actors must really be present.
for (const [id,bro,tada,opener] of [
 ['gpt-tea-tada-resting-bro','rest','tea','直義'],
 ['gpt-tea-bro-garden-tada','tea','look','尊氏']
]) {
 const t=all.find(x=>x.id===id), c=ctx('veranda');
 c.life.actors={'尊氏':{id:bro,status:'active',scene:'veranda'},'直义':{id:tada,status:'active',scene:'veranda'}};
 assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,2);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));assert.equal(t.beats[1].end,.35);
 assert.ok(fits(t,c));assert.ok(fits(t,c,true));
 for(const who of ['尊氏','直义']) {
  for(const patch of [{id:'nap'},{status:'paused'},{scene:'study'}]) {
   const bad={...c,life:{...c.life,actors:{...c.life.actors,[who]:{...c.life.actors[who],...patch}}}};
   assert.equal(fits(t,bad),false);assert.equal(fits(t,bad,true),false);
  }
  s.away={[who==='尊氏'?'bro':'tada']:true};assert.equal(fits(t,c),false);delete s.away;
 }
 assert.equal(fits(t,{...c,g:{...c.g,period:'night'}}),false);
 assert.equal(fits(t,{...c,scene:'study'}),false);
 assert.equal(fits(t,{...c,life:{garden:c.life.garden}}),false);
 s.chatSeen[id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));
 s.chatSeen[id]=new Date(Date.parse(date)-2*864e5).toISOString().slice(0,10);assert.ok(fits(t,c));delete s.chatSeen[id];
}
console.log('tea offers and garden company ok');

 // Different interests can coexist in the same garden. Do not treat a question
 // or an intended ink sketch as a completed observation or artifact.
 for(const [id,bro,tada,opener] of [
  ['gpt-bird-waiting-pine','birds','look','尊氏'],
  ['gpt-leaf-ink-question','rest','flowers','直義']
 ]){
  const t=all.find(x=>x.id===id), c=ctx('veranda');
  c.life.actors={'尊氏':{id:bro,status:'active',scene:'veranda'},'直义':{id:tada,status:'active',scene:'veranda'}};
  assert.ok(t); assert.equal(t.opener,opener); assert.equal(t.cooldownDays,2);
  assert.deepEqual(Array.from(t.beats,b=>b.who),['A','B','A']);
  assert.ok(t.beats.every(b=>b.ja&&b.zh));
  const before=JSON.stringify(c);
  assert.ok(fits(t,c)); assert.ok(fits(t,c,true)); assert.equal(JSON.stringify(c),before);
  for(const weather of ['clear','cloudy','rain','snow']){
   const x={...c,g:{...c.g,weather:{kind:weather}}};
   assert.equal(fits(t,x),['clear','cloudy'].includes(weather));
   assert.equal(fits(t,x,true),['clear','cloudy'].includes(weather));
  }
  for(const who of ['尊氏','直义']){
   for(const patch of [{id:'nap'},{status:'paused'},{scene:'study'}]){
    const x={...c,life:{...c.life,actors:{...c.life.actors,[who]:{...c.life.actors[who],...patch}}}};
    assert.equal(fits(t,x),false); assert.equal(fits(t,x,true),false);
   }
   const actors={...c.life.actors};delete actors[who];
   assert.equal(fits(t,{...c,life:{...c.life,actors}},true),false);
   s.away={[who==='尊氏'?'bro':'tada']:true};
   assert.equal(fits(t,c),false);assert.equal(fits(t,c,true),false);delete s.away;
  }
  assert.equal(fits(t,{...c,g:{...c.g,period:'night'}},true),false);
  assert.equal(fits(t,{...c,scene:'study'},true),false);
  assert.equal(fits(t,{...c,life:{garden:c.life.garden}},true),false);
  s.chatSeen[id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));
  s.chatSeen[id]=new Date(Date.parse(date)-864e5).toISOString().slice(0,10);assert.equal(fits(t,c),false);
  s.chatSeen[id]=new Date(Date.parse(date)-2*864e5).toISOString().slice(0,10);assert.ok(fits(t,c));delete s.chatSeen[id];
 }
 console.log('independent garden interests ok');

 // Each actor can have several compatible activities, but all actors still
 // need to be present and actively doing one of their own allowed activities.
 {
  const c=ctx('veranda');
  c.life.actors={'尊氏':{id:'birds',status:'active',scene:'veranda'},'直义':{id:'flowers',status:'active',scene:'veranda'}};
  const topics=['gpt-bird-waiting-pine','gpt-leaf-ink-question'].map(id=>all.find(t=>t.id===id));
  for(const t of topics){
   const before=JSON.stringify(c);
   assert.ok(fits(t,c));assert.ok(fits(t,c,true));assert.equal(JSON.stringify(c),before);
   for(const who of ['尊氏','直义']){
    const original=c.life.actors[who];
    for(const patch of [{id:'nap'},{id:undefined},{status:'paused'},{scene:'study'}]){
     c.life.actors[who]={...original,...patch};
     assert.equal(fits(t,c),false);assert.equal(fits(t,c,true),false);
    }
    c.life.actors[who]=original;
    s.away={[who==='尊氏'?'bro':'tada']:true};
    assert.equal(fits(t,c),false);assert.equal(fits(t,c,true),false);delete s.away;
   }
   s.chatSeen[t.id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));delete s.chatSeen[t.id];
   assert.equal(fits(t,{...c,g:{...c.g,weather:{kind:'rain'}}},true),false);
   assert.equal(fits(t,{...c,g:{...c.g,period:'night'}},true),false);
  }
  for(const rule of [[],['look'],null,undefined,42]){
   const t={id:'test-array',when:{activities:{'尊氏':'birds','直义':rule}}};
   assert.equal(fits(t,c,true),false);
  }
  assert.ok(fits({id:'test-array',when:{activities:{'尊氏':['birds'],'直义':'flowers'}}},c,true));
  assert.equal(fits({id:'test-array',when:{activities:{'尊氏':['rest'],'直义':'flowers'}}},c,true),false);
 }
 console.log('alternative present activities ok');


// A shared plant sketch is known only after the actual accepted viewing event.
// A private observation or declined invitation never licenses this callback.
{
 const key='shared-recall-plant-sketch-seen';
 const row={id:'plant-sketch-seen',date:recallDate,source:'simulation',scene:'veranda',
  fact:'plant-sketch-view',participants:['尊氏','直义'],slot:100};
 const isSketch=t=>t?.id===key;
 const get=(recent=[],milestones=[],scene='veranda',period='noon')=>recall(recent,milestones,scene,period);
 const topic=get([row]);
 assert.equal(topic.id,key);
 assert.equal(topic.opener,'尊氏');
 assert.equal(topic.cooldownDays,3);
 assert.deepEqual(Array.from(topic.beats,b=>b.who),['A','B','A','B']);
 assert.ok(topic.beats.every(b=>b.ja&&b.zh&&b.evidence===recallDate));
 assert.equal(topic.beats[0].status,'witnessed');
 assert.equal(get([], [row]).id,key);
 assert.equal(get([row],[row]).id,key);
 assert.equal(isSketch(get([row],[],'study')),false);
 assert.equal(isSketch(get([row],[],'veranda','night')),false);
 for(const patch of [
  {id:'flowers',plantSketch:'flower'}, {id:'plant-sketch-decline'},
  {fact:undefined}, {fact:'flower'}, {source:'manual'}, {source:undefined},
  {scene:'study'}, {scene:undefined}, {participants:['直义']},
  {participants:['尊氏','尊氏']}, {participants:[]}, {participants:undefined},
  {participants:['尊氏','直义','猫']}, {date:'2026-12-18'},
  {date:'2026-12-19'}, {date:'2026-12-10'}, {date:'not-a-date'}, {date:'2026-12-00'}
 ]){
  const bad={...row,...patch};
  assert.equal(isSketch(get([bad],[bad])),false);
 }
 for(const date2 of ['2026-12-11','2026-12-17'])assert.ok(isSketch(get([{...row,date:date2}])));
 s.chatSeen[key]=date;assert.equal(isSketch(get([row],[row])),false);
 s.chatSeen[key]='2026-12-15';assert.ok(isSketch(get([row],[row])));
 s.chatSeen[key]=recallDate;assert.equal(isSketch(get([row],[row])),false);
 delete s.chatSeen[key];
 const c=ctx('veranda');c.life.recent=[row];c.life.milestones=[row];
 c.life.garden.plant={stage:'flower'};c.life.garden.bird={stage:'away'};
 const before=JSON.stringify(c);
 assert.ok(isSketch(win.SanjoChat.compose(c,()=>0)));
 assert.equal(JSON.stringify(c),before);
 assert.equal(isSketch(get()),false);
 console.log('shared plant sketch recall ok');
}

 // Present movements require actual same-room actors and a matching visible cat.
for (const [id, action, scenes] of [
 ['gpt-cat-stretch-no-hurry','stretch',['veranda','study','robata']],
 ['gpt-cat-pounce-play','pounce',['veranda']]
]) {
 const t=all.find(x=>x.id===id);
 assert.ok(t);
 assert.equal(t.cooldownDays,1);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 const current=(scene='veranda')=>{
   const c=ctx(scene);
   c.life.garden.cat={scene,action};
   c.life.actors={'尊氏':{id:'rest',scene,status:'active'},'直义':{id:'rest',scene,status:'active'}};
   return c;
 };
 for(const scene of ['veranda','study','robata','stream']){
   assert.equal(fits(t,current(scene)),scenes.includes(scene));
 }
 for(const change of [
   c=>{c.life.garden.cat.action='sleep'},
   c=>{c.life.garden.cat.action='watch'},
   c=>{c.life.garden.cat.scene='pines'},
   c=>{delete c.life.garden.cat},
   c=>{delete c.life.actors},
   c=>{c.life.actors['直义'].scene='study'},
   c=>{c.life.actors['尊氏'].status='paused'},
   c=>{c.life.actors['尊氏'].id='nap'},
   c=>{c.g.period='night'}
 ]){const c=current();change(c);assert.equal(fits(t,c),false);}
 s.away={cat:true};assert.equal(fits(t,current()),false);
 s.away={bro:true};assert.equal(fits(t,current()),false);
 s.away={tada:true};assert.equal(fits(t,current()),false);
 delete s.away;
 win.SanjoStageModel={layout:()=>({cat:{visible:false,action}})};
 assert.equal(fits(t,current()),false);
 win.SanjoStageModel={layout:()=>({cat:{visible:true,action:'sleep'}})};
 assert.equal(fits(t,current()),false);
 win.SanjoStageModel={layout:()=>({cat:{visible:true,action}})};
 const yes=current(), before=JSON.stringify(yes);
 assert.ok(fits(t,yes));
 assert.equal(JSON.stringify(yes),before);
 delete win.SanjoStageModel;
 s.chatSeen[id]=date;assert.equal(fits(t,current()),false);
 assert.ok(fits(t,current(),true));
 s.chatSeen[id]='2026-12-17';assert.ok(fits(t,current()));
 delete s.chatSeen[id];
}

 // Ordinary humor: only active same-room tea/rest pairs can make these remarks.
 for (const [id,activity,opener] of [
   ['gpt-tea-another-sip','tea','直義'],
   ['gpt-rest-doing-nothing','rest','尊氏']
 ]) {
   const t=all.find(x=>x.id===id);
   assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,1);
   assert.deepEqual(Array.from(t.beats,b=>b.who),['A','B','A','B']);
   assert.ok(t.beats.every(b=>b.ja&&b.zh));
   assert.equal(t.beats[2].end,.35);
   const current=()=>{
     const c=ctx('veranda');
     c.life.actors={'尊氏':{id:activity,scene:'veranda',status:'active'},'直义':{id:activity,scene:'veranda',status:'active'}};
     return c;
   };
   const c=current(),before=JSON.stringify(c);
   assert.ok(fits(t,c));assert.equal(JSON.stringify(c),before);
   for(const period of ['morning','noon','afternoon','dusk','night']){
     const x=current();x.g.period=period;
     assert.equal(fits(t,x),['morning','noon','afternoon'].includes(period));
   }
   for(const who of ['尊氏','直义']){
     for(const patch of [{id:activity==='rest'?'tea':'rest'},{id:'nap'},{scene:'study'},{status:'paused'}]){
       const x=current();Object.assign(x.life.actors[who],patch);
       assert.equal(fits(t,x),false);assert.equal(fits(t,x,true),false);
     }
     const x=current();delete x.life.actors[who];assert.equal(fits(t,x,true),false);
     s.away={[who==='尊氏'?'bro':'tada']:true};
     assert.equal(fits(t,current()),false);delete s.away;
   }
   assert.equal(fits(t,{...c,scene:'study'},true),false);
   s.chatSeen[id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));
   s.chatSeen[id]='2026-12-17';assert.ok(fits(t,c));delete s.chatSeen[id];
 }
 console.log('quiet humor ok');

 // Mixed activities: a declined cup stays declined; bird watching is not a claimed sighting.
 for(const [id,bro,tada,opener] of [
  ['gpt-tea-rest-busy','tea','rest','尊氏'],
  ['gpt-bird-tea-wait','birds','tea','直義']
 ]){
  const t=all.find(x=>x.id===id);
  assert.ok(t);assert.equal(t.opener,opener);assert.equal(t.cooldownDays,1);
  assert.deepEqual(Array.from(t.beats,b=>b.who),['A','B','A','B']);
  assert.ok(t.beats.every(b=>b.ja&&b.zh));assert.equal(t.beats[2].end,.35);
  const current=()=>{const c=ctx('veranda');c.life.actors={'尊氏':{id:bro,scene:'veranda',status:'active'},'直义':{id:tada,scene:'veranda',status:'active'}};return c;};
  const c=current(),before=JSON.stringify(c);
  assert.ok(fits(t,c));assert.equal(JSON.stringify(c),before);
  for(const period of ['morning','noon','afternoon','dusk','night']){
   const x=current();x.g.period=period;assert.equal(fits(t,x),['morning','noon','afternoon'].includes(period));
  }
  for(const weather of ['clear','cloudy','rain','snow']){
   const x=current();x.g.weather.kind=weather;assert.equal(fits(t,x),bro==='tea'||['clear','cloudy'].includes(weather));
  }
  for(const [who,other] of [['尊氏',tada],['直义',bro]]){
   for(const patch of [{id:other},{id:'nap'},{scene:'study'},{status:'paused'}]){
    const x=current();Object.assign(x.life.actors[who],patch);
    assert.equal(fits(t,x),false);assert.equal(fits(t,x,true),false);
   }
   const x=current();delete x.life.actors[who];assert.equal(fits(t,x,true),false);
   s.away={[who==='尊氏'?'bro':'tada']:true};assert.equal(fits(t,current(),true),false);delete s.away;
  }
  assert.equal(fits(t,{...c,scene:'study'},true),false);
  s.chatSeen[id]=date;assert.equal(fits(t,c),false);assert.ok(fits(t,c,true));
  s.chatSeen[id]='2026-12-17';assert.ok(fits(t,c));delete s.chatSeen[id];
 }
 console.log('mixed activity humor ok');

 // Curiosity is not a task or a claim of a discovered fact.
 for(const [id,scene,bro,tada,outdoor,endIndex,end] of [
  ['gpt-flower-leaf-order','veranda','tea','flowers',true,1,.3],
  ['gpt-book-unresolved-word','study','jizo','reading',false,2,.4]
 ]){
  const t=all.find(x=>x.id===id);
  assert.ok(t);assert.equal(t.opener,'直義');assert.equal(t.cooldownDays,2);
  assert.ok(t.beats.every((b,i)=>b.who===(i%2?'B':'A')&&b.ja&&b.zh));
  assert.equal(t.beats[endIndex].end,end);
  const current=()=>{const c=ctx(scene);c.life.actors={'尊氏':{id:bro,scene,status:'active'},'直义':{id:tada,scene,status:'active'}};return c;};
  const c=current(),before=JSON.stringify(c);assert.ok(fits(t,c));assert.equal(JSON.stringify(c),before);
  for(const period of ['morning','noon','afternoon','dusk','night']){
   const x=current();x.g.period=period;assert.equal(fits(t,x),['morning','noon','afternoon'].includes(period));
  }
  for(const weather of ['clear','cloudy','rain','snow']){
   const x=current();x.g.weather.kind=weather;assert.equal(fits(t,x),!outdoor||['clear','cloudy'].includes(weather));
  }
  for(const who of ['尊氏','直义']){
   for(const patch of [{id:'nap'},{id:'rest'},{scene:'stream'},{status:'paused'}]){
    const x=current();Object.assign(x.life.actors[who],patch);assert.equal(fits(t,x),false);assert.equal(fits(t,x,true),false);
   }
   const x=current();delete x.life.actors[who];assert.equal(fits(t,x,true),false);
   s.away={[who==='尊氏'?'bro':'tada']:true};assert.equal(fits(t,current(),true),false);delete s.away;
  }
  assert.equal(fits(t,{...c,scene:'stream'},true),false);
  s.chatSeen[id]=date;assert.equal(fits(t,c),false);
  s.chatSeen[id]='2026-12-17';assert.equal(fits(t,c),false);
  s.chatSeen[id]='2026-12-16';assert.ok(fits(t,c));delete s.chatSeen[id];
 }
 console.log('private curiosity ok');
