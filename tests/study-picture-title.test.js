'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const id='gpt-study-picture-title-order';
let count=0;const check=(v,m)=>{assert.ok(v,m);count++;};
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const all=window.SanjoChatTopics,fit=window.SanjoChat.fits;
const t=all.find(x=>x.id===id);
check(!!t,'title topic registered');
check(all.filter(x=>x.id===id).length===1,'unique ID');
check(t.opener==='直義','Tadayoshi opens');
check(t.cooldownDays===2&&t.weight===0.65,'short cooldown');
check(t.beats.length===4&&t.beats.every((b,i)=>b.who===(i%2?'B':'A')&&b.ja&&b.zh&&!b.gesture),'bilingual conversation, no invented action');
const actor=id=>({id,scene:'study',status:'active'});
const context=()=>({scene:'study',g:{date:'2026-12-29',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':actor('jizo'),'直义':actor('reading')}}});
for(const period of ['morning','noon','afternoon']){const c=context();c.g.period=period;check(fit(t,c),'daytime pair');}
for(const period of ['dusk','night']){const c=context();c.g.period=period;check(!fit(t,c),'night excluded');}
for(const who of ['尊氏','直义']){
  for(const change of [{id:'nap'},{status:'done'},{scene:'veranda'}]){const c=context();Object.assign(c.life.actors[who],change);check(!fit(t,c),'wrong activity');}
  const c=context();delete c.life.actors[who];check(!fit(t,c),'missing actor');
  s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,context()),'away actor');s.away={};
}
const c=context();c.scene='veranda';check(!fit(t,c),'wrong room');
s.chatSeen={[id]:'2026-12-29'};check(!fit(t,context()),'same day excluded');
s.chatSeen={[id]:'2026-12-28'};check(!fit(t,context()),'next day excluded');
s.chatSeen={[id]:'2026-12-27'};check(fit(t,context()),'cooldown elapsed');
s.chatSeen={};const before=JSON.stringify(s);check(fit(t,context())&&JSON.stringify(s)===before,'eligibility does not write save');
console.log('picture title dialogue: '+count+' assertions passed');
