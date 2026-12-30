'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const id='gpt-veranda-cat-pounce-sketch',peer='gpt-cat-pounce-play';
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const cat={scene:'veranda',action:'pounce'},drawn={visible:true,action:'pounce'};
 const s={away:{},chatSeen:{},livingHistory:{garden:{cat},actors:{'尊氏':{id:'look',scene:'veranda',status:'active'},'直义':{id:'rest',scene:'veranda',status:'active'}}}};
 const window={SanjoPresentation:{browsing:()=>false},SanjoStageModel:{layout:()=>({cat:drawn})}};let now=100000,next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>t.id===peer);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,1);eq(other.cooldownDays,1);
 eq(topic.cooldownWith.includes(peer),true);eq(other.cooldownWith.includes(id),true);
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,cat,drawn,topic,other,C:window.SanjoChat,advance:()=>next(),time:d=>now+=d};
}
{
 const a=setup();eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke('尊氏'),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i],who=b.who==='A'?'尊氏':'直義';
  eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);eq(a.C.spokenSmile(),i===3?'tada':null);
  if(i<3)a.advance();
 }
 a.time(2199);eq(a.C.spokenSmile(),'tada');a.time(1);eq(a.C.spokenSmile(),null);
 eq(a.s.chatSeen[id],a.g.date);eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2026-12-31';eq(a.C.fits(a.other,a.C.ctx()),true);
}
{const a=setup();a.s.chatSeen[peer]=a.g.date;eq(a.C.fits(a.topic,a.C.ctx()),false);a.g.date='2026-12-31';eq(a.C.fits(a.topic,a.C.ctx()),true);}
for(const change of [a=>a.cat.action='watch',a=>a.cat.scene='study',a=>a.drawn.visible=false,a=>a.drawn.action='sleep',a=>a.s.away.cat=true,a=>a.s.livingHistory.actors['尊氏'].status='done',a=>a.s.livingHistory.actors['直义'].id='tea',a=>a.s.livingHistory.actors['直义'].scene='study',a=>a.g.period='night']){
 const a=setup();change(a);eq(a.C.fits(a.topic,a.C.ctx()),false);eq(a.C.poke('尊氏'),false);eq(a.s.chatSeen[id],undefined);
}
for(const change of [a=>a.cat.action='sleep',a=>a.cat.scene='study',a=>a.drawn.visible=false,a=>a.s.livingHistory.actors['直义'].status='done']){
 const a=setup();eq(a.C.poke('尊氏'),true);const first=a.box.textContent;change(a);a.advance();eq(a.box.textContent,first);eq(a.C.spokenSmile(),null);a.advance();eq(a.box.textContent,'');
}
console.log('cat pounce sketch: '+n+' assertions passed');
