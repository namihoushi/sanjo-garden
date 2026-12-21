'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Life=require('../life.js'),Env=require('../env.js');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
const corpus=window.SanjoChatTopics;
const ids=['gpt-veranda-look-without-purpose','gpt-stream-two-sounds'];
const topics=ids.map(id=>corpus.find(t=>t.id===id));
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
const state={}, view={dataset:{scene:'veranda'}}; let g;
new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','setInterval',read('chat-engine.js'))(
 window,()=>g,state,{querySelector:()=>view},Life,corpus,()=>{});
const api=window.SanjoChat;
for(const t of topics){
 assert.ok(t);assert.equal(t.cooldownDays,2);
 assert.equal(t.beats.length,3);assert.equal(t.beats[1].end,0.35);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 view.dataset.scene=t.when.scenes[0];
 g={date:'2026-06-20',period:'morning',weather:{kind:'clear'},season:{name:'夏'},moon:{alt:0}};
 state.livingHistory={actors:Object.fromEntries(Object.entries(t.when.activities).map(([who,id])=>[who,{id,scene:view.dataset.scene,status:'active'}]))};
 assert.ok(api.fits(t,api.ctx()));
 for(const who of Object.keys(t.when.activities)){
  const actor=state.livingHistory.actors[who], old={...actor};
  for(const change of [{id:'nap'},{status:'interrupted'},{scene:'study'}]){
   Object.assign(actor,change);assert.equal(api.fits(t,api.ctx()),false);Object.assign(actor,old);
  }
 }
 state.away={bro:true};assert.equal(api.fits(t,api.ctx()),false);state.away={};
 state.chatSeen={[t.id]:'2026-06-19'};assert.equal(api.fits(t,api.ctx()),false);
 state.chatSeen[t.id]='2026-06-18';assert.equal(api.fits(t,api.ctx()),true);
}
assert.equal(topics[0].opener,'尊氏');assert.equal(topics[1].opener,'直義');
// No fabricated activities: use actual Env/Life for 90 consecutive days.
// These are eligible fifteen-minute slots, not conversations actually spoken.
delete state.livingHistory;delete state.chatSeen;delete state.away;
const start=Date.parse('2026-06-20T00:00:00+09:00');
const counts=Object.fromEntries(ids.map(id=>[id,0]));let shared=0;
for(let t=start;t<start+90*864e5;t+=Life.SLOT){
 const now=t+Life.SLOT;g=Env.at(now);Life.advance(state,t,now,Env.at);
 const a=state.livingHistory.actors['尊氏'],b=state.livingHistory.actors['直义'];
 if(!Life.visible(state)||a.scene!==b.scene||a.id==='nap'||b.id==='nap'||!['morning','noon','afternoon'].includes(g.period))continue;
 shared++;view.dataset.scene=a.scene;
 const c=api.ctx();
 for(const tp of topics)if(api.fits(tp,c))counts[tp.id]++;
}
for(const id of ids)assert.ok(counts[id]>0,id+' has natural eligible slots');
console.log('90-day shared attention eligible slots',shared,counts);
