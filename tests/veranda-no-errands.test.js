'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const id='gpt-veranda-no-errands';
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const all=window.SanjoChatTopics,fit=window.SanjoChat.fits;
const t=all.find(x=>x.id===id);
let count=0;
const check=(v,m)=>{assert.ok(v,m);count++;};
check(!!t,'topic registered');
check(all.filter(x=>x.id===id).length===1,'unique id');
check(t.opener==='直義'&&t.cooldownDays===2&&t.weight===.45,'initiative and pacing');
check(t.beats.length===4&&t.beats.every((b,i)=>b.who===(i%2?'B':'A')&&b.ja&&b.zh&&!b.gesture),'bilingual alternating dialogue without action');
const actor=()=>({id:'rest',scene:'veranda',status:'active'});
const context=()=>({scene:'veranda',g:{date:'2026-12-30',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':actor(),'直义':actor()}}});
for(const period of ['morning','noon','afternoon','dusk','night']){const c=context();c.g.period=period;check(fit(t,c)===['morning','noon','afternoon'].includes(period),'period gate');}
for(const kind of ['clear','cloudy','rain','snow']){const c=context();c.g.weather.kind=kind;check(fit(t,c),'weather independent');}
for(const who of ['尊氏','直义']){
  for(const change of [{id:'tea'},{id:'nap'},{status:'done'},{scene:'study'}]){const c=context();Object.assign(c.life.actors[who],change);check(!fit(t,c),'wrong activity');}
  const c=context();delete c.life.actors[who];check(!fit(t,c),'missing actor');
  s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,context()),'away actor');s.away={};
}
{const c=context();c.scene='study';check(!fit(t,c),'other scene');}
for(const [date,expected] of [['2026-12-30',false],['2026-12-29',false],['2026-12-28',true]]){s.chatSeen={[id]:date};check(fit(t,context())===expected,'cooldown boundary');check(fit(t,context(),true),'beat revalidation');}
s.chatSeen={};const before=JSON.stringify(s);check(fit(t,context())&&JSON.stringify(s)===before,'no save changes');
console.log('veranda no errands: '+count+' assertions passed');
