'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-study-short-book-small-picture","gpt-study-short-book-later"];
let count=0;const check=(v,m)=>{assert.ok(v,m);count++;};
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const all=window.SanjoChatTopics,fit=window.SanjoChat.fits;
const actor=id=>({id,scene:'study',status:'active'});
const context=()=>({scene:'study',g:{date:'2026-12-29',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':actor('jizo'),'直义':actor('reading')}}});
for(const [i,id] of ids.entries()){
  const t=all.find(t=>t.id===id);
  check(!!t,'new topic registered');check(all.filter(x=>x.id===id).length===1,'unique ID');check(t.opener==='尊氏','bro opens');
  check(t.cooldownDays===2&&t.cooldownWith.length===1&&t.cooldownWith[0]===ids[1-i],'reciprocal cooldown');
  check(t.beats.length===3&&t.beats.every((b,j)=>b.who===(j%2?'B':'A')&&b.ja&&b.zh),'bilingual turns');
  for(const period of ['morning','noon','afternoon']){const c=context();c.g.period=period;check(fit(t,c),'daytime pair');}
  for(const period of ['dusk','night']){const c=context();c.g.period=period;check(!fit(t,c),'night excluded');}
  for(const who of ['尊氏','直义']){
    for(const change of [{id:'nap'},{status:'done'},{scene:'veranda'}]){const c=context();Object.assign(c.life.actors[who],change);check(!fit(t,c),'wrong activity');}
    const c=context();delete c.life.actors[who];check(!fit(t,c),'missing actor');
    s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,context()),'away actor');s.away={};
  }
  const c=context();c.scene='veranda';check(!fit(t,c),'wrong room');
  for(const id of ids){s.chatSeen={[id]:'2026-12-28'};check(!fit(t,context()),'shared cooldown');s.chatSeen={[id]:'2026-12-27'};check(fit(t,context()),'cooldown elapsed');}
  s.chatSeen={};
}
console.log('short book dialogue: '+count+' assertions passed');
