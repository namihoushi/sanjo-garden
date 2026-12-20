'use strict';
// Shared-moment recollections (chat-engine sharedMemoryTopic, a395ad7):
// a played scene is recalled only 1–7 game days later, only once per
// occurrence (chatSeen), with a 3-day cooldown, and only in its own scene.
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const src = fs.readFileSync(require.resolve('../chat-engine.js'), 'utf8');
const TODAY = '2027-03-10';
const day = n => new Date(Date.parse(TODAY) + n * 864e5).toISOString().slice(0, 10);

// rng always 0: the shared branch wins whenever a recall is available.
function recall(state, scene, recent) {
  const win = {};
  vm.runInNewContext(src, {window: win, garden() {}, setInterval() {}, s: state});
  const t = win.SanjoChat.compose({scene, g: {date: TODAY}, life: {recent}}, () => 0);
  return t && t.id.startsWith('shared-recall-') ? t : null;
}

const stories = [['stream-stone', 'stream'], ['sleeve-leaf', 'veranda'],
  ['cat-water', 'veranda'], ['stream-listen', 'stream'], ['ink-island', 'study'], ['two-brush-bird', 'study']];
const openers = {'sleeve-leaf': '尊氏', 'cat-water': '尊氏', 'stream-listen': '直義', 'ink-island': '直義', 'two-brush-bird': '尊氏'};
for (const [event, scene] of stories) {
  const row = {id: event, date: day(-2)};
  const t = recall({}, scene, [row]);
  assert.equal(t && t.id, 'shared-recall-' + event, event);
  assert.equal(t.beats[0].act, 'recall');
  assert.equal(t.beats[0].evidence, row.date);
  if (openers[event]) assert.equal(t.opener, openers[event], event);
  assert.ok(t.beats.length === 3 && t.beats.every(b => b.ja && b.zh), event);
  assert.equal(recall({}, scene === 'stream' ? 'veranda' : 'stream', [row]), null, event + ' other scene');
}

// The invented island is only remembered after the corresponding shared event.
assert.equal(recall({}, 'study', []), null);
assert.equal(recall({}, 'study', [{id:'brush-care', date:day(-2)}]), null);
assert.equal(recall({chatSeen:{'shared-recall-ink-island':day(-1)}}, 'study', [{id:'ink-island',date:day(-2)}]), null);
assert.equal(recall({}, 'study', [{id:'ink-island',date:day(0)}]), null);
assert.equal(recall({}, 'study', [{id:'ink-island',date:day(-8)}]), null);
const stone = n => ({id: 'stream-stone', date: day(n)});
// Age window: today / tomorrow excluded, 1–7 days back included, 8 and 40 excluded.
for (const [n, ok] of [[1, false], [0, false], [-1, true], [-7, true], [-8, false], [-40, false]])
  assert.equal(!!recall({}, 'stream', [stone(n)]), ok, 'age ' + n);
// Malformed dates are ignored.
for (const date of ['2027-02-30', 'yesterday', 20270308])
  assert.equal(recall({}, 'stream', [{id: 'stream-stone', date}]), null, String(date));

const seen = n => ({chatSeen: {'shared-recall-stream-stone': day(n)}});
// Recalled once: chatSeen on/after the occurrence suppresses it, even past cooldown.
assert.equal(recall(seen(-5), 'stream', [stone(-6)]), null);
assert.equal(recall(seen(-6), 'stream', [stone(-6)]), null);
// A newer occurrence after that recall is a new memory once cooldown has passed …
assert.equal(recall(seen(-5), 'stream', [stone(-6), stone(-2)]).beats[0].evidence, day(-2));
// … but stays quiet inside the 3-day cooldown.
assert.equal(recall(seen(-2), 'stream', [stone(-6), stone(-1)]), null);
// Old saves without chatSeen / recent compose without throwing.
recall({}, 'stream', undefined);
recall({chatSeen: undefined}, 'veranda', []);
// Both brushes must really be in use in the study; this is not an extension
// of the formal Jizo painting or sutra manuscript, and never the second event.
function birdMoment(bro, tada, scene='study', second=false) {
  const h = {habits:{}, jokes:{}, traces:{}, recent:second?[{id:'brush-care',date:TODAY}]:[], years:{},
    sharedDate:second?TODAY:null, actors:{'尊氏':bro,'直义':tada}};
  const before = JSON.stringify(h.actors), win = {}, box = {textContent:''}, memory = [];
  let saves = 0;
  const source = src.replace('window.SanjoChat = { poke', 'window.SanjoChat = { sharedMoment, poke');
  const math = Object.create(Math); math.random = () => 0;
  vm.runInNewContext(source,{window:win,garden(){},setInterval(){},setTimeout(){},s:{},
    Math:math,document:{getElementById(){return {nextElementSibling:box}}},
    SanjoMemory:{record(...args){memory.push(args)}},save(){saves++}});
  win.SanjoChat.sharedMoment({scene,g:{date:TODAY,season:{name:'春'}},life:h},h);
  assert.equal(JSON.stringify(h.actors), before);
  return {h,box,memory,saves};
}
const painter = {scene:'study',id:'jizo'}, scribe = {scene:'study',id:'sutra'};
const bird = birdMoment(painter,scribe);
assert.equal(bird.h.recent[0].id,'two-brush-bird');
assert.equal(bird.h.habits['two-brush-bird'],1);
assert.equal(bird.h.years['2027']['春']['two-brush-bird'],1);
assert.equal(bird.memory[0][2].event,'two-brush-bird');
assert.ok(bird.box.textContent.includes('山飞起来了'));
assert.equal(bird.saves,1);
for (const [bro,tada,scene,second] of [
  [painter,{scene:'study',id:'reading'}],[{scene:'study',id:'rest'},scribe],
  [painter,{...scribe,scene:'veranda'}],[undefined,scribe],[painter,undefined],
  [painter,scribe,'stream'],[painter,scribe,'study',true]
]) assert.ok(!birdMoment(bro,tada,scene,second).h.recent.some(e=>e.id==='two-brush-bird'));
assert.equal(recall({},'study',[{id:'two-brush-bird',date:day(0)}]),null);
assert.equal(recall({},'study',[{id:'two-brush-bird',date:day(-8)}]),null);
assert.equal(recall({chatSeen:{'shared-recall-two-brush-bird':day(-2)}},'study',[{id:'two-brush-bird',date:day(-3)}]),null);
assert.equal(recall({},'study',[{id:'two-brush-bird',date:day(-1)}]).beats[0].evidence,day(-1));
// Tadayoshi shares a real young shoot, not a fabricated plant observation.
function shootMoment(options={}) {
  const bro={scene:'veranda',id:'rest',status:'active',...options.bro};
  const tada={scene:'veranda',id:'flowers',status:'active',...options.tada};
  const h={habits:{},jokes:{},traces:{},recent:options.second?[{id:'tea-care',date:TODAY}]:[],
    years:{},sharedDate:options.second?TODAY:null,actors:{'尊氏':bro,'直义':tada},
    garden:{plant:{stage:options.stage||'shoot'},bird:{stage:'away'}}};
  const before=JSON.stringify({actors:h.actors,garden:h.garden}),win={},box={textContent:''},memory=[];
  let saves=0;
  const math=Object.create(Math);math.random=()=>0;
  vm.runInNewContext(src.replace('window.SanjoChat = { poke','window.SanjoChat = { sharedMoment, poke'),
    {window:win,garden(){},setInterval(){},setTimeout(){},s:{},Math:math,
      document:{getElementById(){return {nextElementSibling:box}}},
      SanjoMemory:{record(...args){memory.push(args)}},save(){saves++}});
  win.SanjoChat.sharedMoment({scene:options.scene||'veranda',
    g:{date:TODAY,period:options.period||'noon',weather:{kind:options.weather||'clear'},season:{name:'春'}},life:h},h);
  assert.equal(JSON.stringify({actors:h.actors,garden:h.garden}),before);
  return {h,box,memory,saves};
}
const shoot=shootMoment();
assert.equal(shoot.h.recent[0].id,'shoot-guess');
assert.equal(shoot.h.habits['shoot-guess'],1);
assert.equal(shoot.h.years['2027']['春']['shoot-guess'],1);
assert.equal(shoot.memory[0][2].event,'shoot-guess');
assert.ok(shoot.box.textContent.includes('没有急着下结论'));
assert.equal(shoot.saves,1);
assert.equal(shootMoment({bro:{id:'look'},weather:'cloudy'}).h.recent[0].id,'shoot-guess');
for(const options of [{stage:'flower'},{stage:'leaf'},{stage:'dormant'},
  {bro:{scene:'study'}},{bro:{id:'birds'}},{bro:{status:'ended'}},
  {tada:{scene:'study'}},{tada:{id:'rest'}},{tada:{status:'interrupted'}},
  {weather:'rain'},{weather:'snow'},{period:'night'},{scene:'study'},{second:true}])
  assert.ok(!shootMoment(options).h.recent.some(e=>e.id==='shoot-guess'),JSON.stringify(options));
const shootRecall=recall({},'veranda',[{id:'shoot-guess',date:day(-2)}]);
assert.equal(shootRecall.id,'shared-recall-shoot-guess');
assert.equal(shootRecall.opener,'直義');
assert.equal(shootRecall.beats[0].evidence,day(-2));
assert.ok(shootRecall.beats.length===3&&shootRecall.beats.every(b=>b.ja&&b.zh));
for(const n of [0,-8])assert.equal(recall({},'veranda',[{id:'shoot-guess',date:day(n)}]),null);
assert.equal(recall({},'study',[{id:'shoot-guess',date:day(-2)}]),null);
assert.equal(recall({chatSeen:{'shared-recall-shoot-guess':day(-1)}},'veranda',[{id:'shoot-guess',date:day(-2)}]),null);
console.log('shared-recall ok');

// A genuine shared walk is remembered from different perspectives on the veranda.
function pathRecall(opts={}) {
  const state=opts.state||{}, win={};
  const actors={'尊氏':{id:'tea',status:'active',scene:'veranda'},'直义':{id:'rest',status:'active',scene:'veranda'},...opts.actors};
  const life={actors,recent:opts.recent||[],milestones:opts.milestones||[]};
  const before=JSON.stringify({state,life});
  vm.runInNewContext(src,{window:win,garden(){},setInterval(){},s:state});
  const t=win.SanjoChat.compose({scene:opts.scene||'veranda',g:{date:TODAY,period:opts.period||'noon',weather:{kind:'clear'},season:{name:'春'}},life},()=>0);
  assert.equal(JSON.stringify({state,life}),before);
  return t?.id==='shared-recall-path-meeting'?t:null;
}
const encounter={id:'path-meeting',date:day(-2),slot:2000000,source:'simulation',scene:'pines',fact:'path-encounter',participants:['尊氏','直义']};
const path=pathRecall({milestones:[encounter]});
assert.equal(path.id,'shared-recall-path-meeting');
assert.equal(path.opener,'尊氏');
assert.equal(path.cooldownDays,3);
assert.equal(path.beats.length,4);
assert.equal(path.beats[0].evidence,encounter.date);
assert.equal(path.beats[0].act,'recall');
assert.ok(path.beats.every(b=>b.ja&&b.zh));
assert.ok(path.beats[0].zh.includes('拐弯处'));
assert.ok(path.beats[1].zh.includes('各自出门'));
assert.equal(path.beats.map(b=>b.who).join(','),'A,B,A,B');
assert.equal(pathRecall({recent:[encounter]}).id,path.id);
assert.equal(pathRecall({recent:[encounter],milestones:[encounter]}).id,path.id);
for(const patch of [{source:'generated'},{source:undefined},{scene:'veranda'},{fact:'other'},{participants:['尊氏']},{participants:['尊氏','尊氏']},{participants:['尊氏','直义','猫']},{slot:undefined},{slot:'2000000'},{slot:-1},{id:'stream-recollection'},{date:'2027-02-30'}])
  assert.equal(pathRecall({recent:[{...encounter,...patch}]}),null);
for(const n of [1,0,-8])assert.equal(pathRecall({recent:[{...encounter,date:day(n)}]}),null);
for(const n of [-1,-7])assert.ok(pathRecall({recent:[{...encounter,date:day(n)}]}));
assert.equal(pathRecall({recent:[encounter],scene:'pines'}),null);
assert.equal(pathRecall({recent:[encounter],period:'night'}),null);
for(const actor of [{id:'nap',scene:'veranda',status:'active'},{id:'rest',scene:'study',status:'active'},{id:'rest',scene:'veranda',status:'ended'},undefined])
  assert.equal(pathRecall({recent:[encounter],actors:{'直义':actor}}),null);
assert.equal(pathRecall({recent:[encounter],state:{away:{bro:true}}}),null);
assert.equal(pathRecall({recent:[encounter],state:{away:{tada:true}}}),null);
assert.equal(pathRecall({recent:[encounter],state:{chatSeen:{[path.id]:day(-1)}}}),null);
assert.equal(pathRecall({recent:[encounter],state:{chatSeen:{[path.id]:day(-2)}}}),null);
assert.equal(pathRecall({recent:[encounter],state:{chatSeen:{[path.id]:day(-5)}}}).id,path.id);
assert.equal(pathRecall({recent:[{...encounter,date:day(-1)}],state:{chatSeen:{[path.id]:day(-2)}}}),null);
console.log('path-meeting recall: actual shared evidence, distinct perspectives, present scene, cooldown and purity OK');
