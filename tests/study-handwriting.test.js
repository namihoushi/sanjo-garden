'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-study-handwriting-recognition","gpt-study-handwriting-unreadable"];
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const all=window.SanjoChatTopics,fit=window.SanjoChat.fits;
let count=0;
const check=(v,m)=>{assert.ok(v,m);count++;};
const ctx=()=>({scene:'study',g:{date:'2026-12-30',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'sutra',scene:'study',status:'active'}}}});
for(const [i,id] of ids.entries()){
 const t=all.find(x=>x.id===id),other=ids[1-i];
 check(!!t,'topic registered');
 check(all.filter(x=>x.id===id).length===1,'unique id');
 check(t.opener==='直義'&&t.cooldownDays===2&&t.cooldownWith?.length===1&&t.cooldownWith[0]===other,'shared cooldown and initiative');
 check(t.beats.length===4&&t.beats.every((b,j)=>b.who===(j%2?'B':'A')&&b.ja&&b.zh&&!b.gesture),'bilingual dialogue');
 for(const period of ['morning','noon','afternoon','dusk','night']){const c=ctx();c.g.period=period;check(fit(t,c)===['morning','noon','afternoon'].includes(period),'period');}
 for(const who of ['尊氏','直义']){
  for(const change of [{id:'rest'},{status:'done'},{scene:'veranda'}]){const c=ctx();Object.assign(c.life.actors[who],change);check(!fit(t,c),'real activity');}
  const c=ctx();delete c.life.actors[who];check(!fit(t,c),'missing actor');
  s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,ctx()),'away');s.away={};
 }
 for(const kind of ['clear','cloudy','rain','snow']){const c=ctx();c.g.weather.kind=kind;check(fit(t,c),'weather');}
 {const c=ctx();c.scene='veranda';check(!fit(t,c),'other scene');}
 for(const key of [id,other])for(const [day,want] of [['30',false],['29',false],['28',true]]){s.chatSeen={[key]:'2026-12-'+day};check(fit(t,ctx())===want,'shared cooldown');check(fit(t,ctx(),true),'revalidation');}
 s.chatSeen={};const before=JSON.stringify(s);check(fit(t,ctx())&&JSON.stringify(s)===before,'no save mutation');
}
check(all.find(t=>t.id===ids[0]).beats[0].ja===all.find(t=>t.id===ids[1]).beats[0].ja,'same question');
console.log('study handwriting: '+count+' assertions passed');
