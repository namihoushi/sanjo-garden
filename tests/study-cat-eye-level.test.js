'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const id='gpt-study-cat-eye-level';
let count=0;
const check=(v,m)=>{assert.ok(v,m);count++;};
const s={chatSeen:{},away:{}},window={};
const sandbox={window,s,garden:()=>({}),setInterval:()=>0};
for(const f of ['content/chat-topics.js','content/chat-topics-claude.js','chat-engine.js'])vm.runInNewContext(read(f),sandbox);
const all=window.SanjoChatTopics,fit=window.SanjoChat.fits;
const t=all.find(x=>x.id===id);
check(!!t,'topic registered');
check(all.filter(x=>x.id===id).length===1,'unique id');
check(t.opener==='尊氏'&&t.cooldownDays===2&&t.weight===.4,'opener and pacing');
check(t.beats.length===4&&t.beats.every((b,i)=>b.who===(i%2?'B':'A')&&b.ja&&b.zh&&!b.gesture),'bilingual and no invented gesture');
const actor=id=>({id,scene:'study',status:'active'});
const context=()=>({scene:'study',g:{date:'2026-12-30',period:'morning',weather:{kind:'clear'},season:{name:'冬'}},life:{actors:{'尊氏':actor('jizo'),'直义':actor('reading')},garden:{cat:{scene:'study',action:'watch'}}}});
for(const period of ['morning','noon','afternoon','dusk','night']){const c=context();c.g.period=period;check(fit(t,c)===['morning','noon','afternoon'].includes(period),'time gate');}
for(const kind of ['clear','cloudy','rain','snow']){const c=context();c.g.weather.kind=kind;check(fit(t,c),'indoor weather independent');}
{const c=context();c.life.actors['直义'].id='sutra';check(fit(t,c),'sutra alternative');}
for(const who of ['尊氏','直义']){
  for(const change of [{id:'nap'},{status:'done'},{scene:'veranda'}]){const c=context();Object.assign(c.life.actors[who],change);check(!fit(t,c),'wrong activity');}
  const c=context();delete c.life.actors[who];check(!fit(t,c),'missing actor');
  s.away[who==='尊氏'?'bro':'tada']=true;check(!fit(t,context()),'away actor');s.away={};
}
for(const action of ['sleep','stretch','near','pounce']){const c=context();c.life.garden.cat.action=action;check(!fit(t,c),'not currently watching');}
{const c=context();c.life.garden.cat.scene='veranda';check(!fit(t,c),'cat elsewhere');}
{const c=context();delete c.life.garden.cat;check(!fit(t,c),'missing cat');}
s.away.cat=true;check(!fit(t,context()),'cat away');s.away={};
window.SanjoStageModel={layout:()=>({cat:{visible:false,action:'watch'}})};
check(!fit(t,context()),'invisible cat');
window.SanjoStageModel={layout:()=>({cat:{visible:true,action:'sleep'}})};
check(!fit(t,context()),'rendered action differs');
window.SanjoStageModel={layout:()=>({cat:{visible:true,action:'watch'}})};
check(fit(t,context()),'rendered action agrees');delete window.SanjoStageModel;
s.chatSeen={[id]:'2026-12-30'};check(!fit(t,context()),'same day excluded');
check(fit(t,context(),true),'revalidate current beats without cooldown');
s.chatSeen={[id]:'2026-12-29'};check(!fit(t,context()),'next day excluded');
s.chatSeen={[id]:'2026-12-28'};check(fit(t,context()),'cooldown elapsed');
s.chatSeen={};const before=JSON.stringify(s);check(fit(t,context())&&JSON.stringify(s)===before,'eligibility does not mutate save');
console.log('study cat eye level: '+count+' assertions passed');
