'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-cat-pounce-play","gpt-veranda-cat-pounce-sketch","gpt-tea-pounce-bro","gpt-tea-pounce-tada"];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(i){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const cat={scene:'veranda',action:'pounce'},drawn={visible:true,action:'pounce'};
 const actors={'尊氏':{id:i===2?'tea':'rest',scene:'veranda',status:'active'},'直义':{id:i===3?'tea':'rest',scene:'veranda',status:'active'}};
 const s={away:{},chatSeen:{},livingHistory:{garden:{cat},actors}};
 const window={SanjoPresentation:{browsing:()=>false},SanjoStageModel:{layout:()=>({cat:drawn})}};let now=100000,next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===ids[i]);
 for(const id of ids){const t=all.find(t=>t.id===id);eq(all.filter(t=>t.id===id).length,1);eq(t.cooldownDays,1);eq(t.cooldownWith.slice().sort().join(','),ids.filter(x=>x!==id).sort().join(','));}
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,cat,drawn,actors,topic,C:window.SanjoChat,advance:()=>next(),time:d=>now+=d};
}
for(const i of [2,3]){
 const a=setup(i),who=i===2?'尊氏':'直義',speaker=i===2?'bro':'tada',before=JSON.stringify(a.s.livingHistory);
 eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke(who),true);
 for(let j=0;j<a.topic.beats.length;j++){const b=a.topic.beats[j],name=b.who==='A'?who:who==='尊氏'?'直義':'尊氏';eq(a.box.textContent,name+' · '+b.ja+' / '+b.zh);eq(a.C.spokenSmile(),j===2?speaker:null);if(j<2)a.advance();}
 a.time(2199);eq(a.C.spokenSmile(),speaker);a.time(1);eq(a.C.spokenSmile(),null);
 eq(JSON.stringify(a.s.livingHistory),before);eq(a.s.chatSeen[ids[i]],a.g.date);
 for(const peer of ids.filter(x=>x!==ids[i])){const q=setup(i);q.s.chatSeen[peer]=q.g.date;eq(q.C.fits(q.topic,q.C.ctx()),false);q.g.date='2027-01-01';eq(q.C.fits(q.topic,q.C.ctx()),true);}
 for(const change of [q=>q.cat.action='watch',q=>q.cat.scene='study',q=>q.drawn.visible=false,q=>q.drawn.action='sleep',q=>q.s.away.cat=true,q=>q.actors['尊氏'].status='done',q=>q.actors['直义'].scene='study',q=>q.g.period='night',q=>q.actors[i===2?'尊氏':'直义'].id='rest',q=>q.actors[i===2?'直义':'尊氏'].id='tea']){
  const q=setup(i);change(q);eq(q.C.fits(q.topic,q.C.ctx()),false);eq(q.C.poke(who),false);eq(q.s.chatSeen[ids[i]],undefined);
 }
 for(const change of [q=>q.cat.action='sleep',q=>q.drawn.visible=false,q=>q.actors['直义'].status='done']){const q=setup(i);eq(q.C.poke(who),true);const first=q.box.textContent;change(q);q.advance();eq(q.box.textContent,first);eq(q.C.spokenSmile(),null);}
}
console.log('tea cat pounce: '+n+' assertions passed');
