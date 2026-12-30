'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const id='gpt-veranda-tea-cup-bottom',all=window.SanjoChatTopics,t=all.find(x=>x.id===id),fit=window.SanjoChat.fits;
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
const ctx=()=>({scene:'veranda',g:{date:'2026-12-30',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':{id:'tea',scene:'veranda',status:'active'},'直义':{id:'rest',scene:'veranda',status:'active'}}}});
check(!!t,'topic registered');
check(all.filter(x=>x.id===id).length===1,'unique topic');
check(t.opener==='直義'&&t.cooldownDays===2&&t.weight===0.45,'initiative and cooldown');
check(t.beats.length===4&&t.beats.every((b,i)=>b.who===(i%2?'B':'A')&&b.ja&&b.zh&&!b.gesture),'bilingual dialogue, no forced gesture');
for(const period of ['morning','noon','afternoon','dusk','night']){const c=ctx();c.g.period=period;check(fit(t,c)===['morning','noon','afternoon'].includes(period),'period');}
for(const who of ['尊氏','直义']){
 for(const change of [{id:who==='尊氏'?'rest':'tea'},{status:'done'},{scene:'study'}]){const c=ctx();Object.assign(c.life.actors[who],change);check(!fit(t,c),'real activity');}
 const c=ctx();delete c.life.actors[who];check(!fit(t,c),'missing actor');
 s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,ctx()),'away');s.away={};
}
for(const kind of ['clear','cloudy','rain','snow']){const c=ctx();c.g.weather.kind=kind;check(fit(t,c),'weather');}
{const c=ctx();c.scene='study';check(!fit(t,c),'other scene');}
for(const [day,want] of [['30',false],['29',false],['28',true]]){s.chatSeen={[id]:'2026-12-'+day};check(fit(t,ctx())===want,'cooldown');check(fit(t,ctx(),true),'revalidation');}
s.chatSeen={};const before=JSON.stringify(s);check(fit(t,ctx())&&JSON.stringify(s)===before,'no save mutation');
console.log('tea cup bottom: '+n+' assertions passed');
