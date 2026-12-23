const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Life = require('../life.js');
const Env = require('../env.js');
const DAY = 86400000;
const start = Date.parse('2026-06-20T00:00:00+09:00');
const end = start + 367*DAY;
const seed = {items:{河石:{n:2}},log:['旧记录'],diaries:[{body:'旧日记'}],memories:{河石:{first:null}},chronicle:[],
  livingHistory:{active:{尊氏:{id:'jizo',n:3,date:'2026-06-19'}},counts:{jizo:3}}};
const batch = structuredClone(seed);
const chunks = structuredClone(seed);
Life.advance(batch,start,end,Env.at);
for(let from=start; from<end; from+=DAY) Life.advance(chunks,from,from+DAY,Env.at);
assert.deepEqual(batch,chunks,'single and incremental settlements produce identical state');
const before = JSON.stringify(batch);
const reloaded = JSON.parse(before);
Life.advance(reloaded,start,end,Env.at);
Life.advance(reloaded,end,end-DAY,Env.at);
assert.equal(JSON.stringify(reloaded),before,'reload, duplicate settlement and rollback leave completed slots intact');
for(const key of ['items','log','diaries','memories','chronicle']) assert.deepEqual(batch[key],seed[key]);
const h = batch.livingHistory;
assert.ok(h.years['2026'] && h.years['2027']);
assert.ok(['夏','秋','冬'].every(s=>h.years['2026'][s]));
assert.ok(h.objects.jizo?.count && h.objects.sutra?.count && h.objects.stones?.count);
assert.ok(Object.values(h.years).some(y=>Object.values(y).some(s=>s.flower)));
assert.ok(Object.values(h.years).some(y=>Object.values(y).some(s=>s.fruit)));
assert.ok(h.habits['tea-together'] && h.habits['cat-watch']);
assert.ok(h.milestones.some(e=>e.fact==='cat-leaf' && e.participants.length===2));
const split = structuredClone(seed);
const pair = new Set();
const stages = new Set();
let resumed = false;
for(let t=start; t<start+70*DAY; t+=Life.SLOT){
  Life.advance(split,t,t+Life.SLOT,Env.at,(_,at)=>at===start+14*3600000);
  const actors=split.livingHistory.actors;
  if(actors['尊氏'] && actors['直义']) pair.add([actors['尊氏'].scene,actors['直义'].scene].join('/'));
  if(t===start+14*3600000-Life.SLOT) assert.equal(actors['尊氏']?.status,'interrupted');
  if(t===start+14*3600000) resumed=actors['尊氏']?.status==='active';
  stages.add(split.livingHistory.garden.bird.stage);
}
assert.ok(resumed && [...pair].some(pair=>new Set(pair.split('/')).size===2));
assert.ok(stages.has('building') && stages.has('nesting') && stages.has('empty'));

const win = {};
vm.runInNewContext(fs.readFileSync(require.resolve('../chat-engine.js'),'utf8'),
  {window:win,garden(){},SanjoLife:Life,setInterval(){},s:{}});
// Exercise the original milestone callback independently of the newer
// cultural notebook, which can also offer a witnessed cat conversation, and of
// the depth-grounded memories (a sprouted seed etc.) that open before it.
const ctx={scene:'veranda',g:{date:'2027-06-22'},life:{...h,culture:undefined,depth:undefined}};
const callback=win.SanjoChat.compose(ctx,()=>0.01);
assert.equal(callback.beats[0].act,'recall');
assert.equal(callback.beats[0].status,'witnessed');
assert.ok(h.milestones.some(e=>e.slot===callback.beats[0].evidence));
assert.equal(win.SanjoChat.compose({...ctx,life:undefined},()=>0.01),null);
const cultural=win.SanjoChat.compose({
  scene:'veranda',g:{date:'2027-02-25'},life:{culture:{
    plum:{stage:'fall'},packet:{shown:'2027-02-24',slot:101}
  }}
},()=>0.01);
assert.equal(cultural.id,'culture-pressed-plum');
assert.equal(cultural.beats[0].evidence,101);
const seen = new Set();
for(let i=0;i<100;i++){
  let n = Math.imul(i+1,0x9e3779b9);
  const t=win.SanjoChat.compose({scene:'stream'},()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/2**32);
  seen.add(t.opener);
  for(const [j,b] of t.beats.entries()){
    assert.equal(b.claim,'water-sound');
    assert.equal(b.replyTo,j?j-1:null);
    if(b.act==='accept'||b.act==='decline')assert.equal(t.beats[j-1].act,'verify');
    if(b.act==='counter')assert.equal(b.status,'unconfirmed');
  }
}
assert.equal(seen.size,2);
console.log('Living history: deterministic catch-up, year/season transitions, interruption, objects, memory and dialog passed.');
