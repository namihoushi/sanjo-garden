'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const id='gpt-study-resume-place';
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(){
 const scene={dataset:{scene:'study'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}}}};
 const window={SanjoPresentation:{browsing:()=>false}};let now=100000,next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:(f)=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const topics=window.SanjoChatTopics,topic=topics.find(t=>t.id===id);
 eq(topics.filter(t=>t.id===id).length,1);
 eq(topic.cooldownDays,2);eq(topic.beats.length,5);
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,C:window.SanjoChat,advance:()=>next(),time:d=>now+=d};
}
{
 const a=setup();eq(a.C.poke('直義'),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i],who=b.who==='A'?'直義':'尊氏';
  eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);
  eq(a.C.spokenSmile(),i===2?'tada':null);
  if(i===2){a.time(2199);eq(a.C.spokenSmile(),'tada');a.time(1);eq(a.C.spokenSmile(),null);}
  if(i<4)a.advance();
 }
 eq(a.s.chatSeen[id],a.g.date);
}
for(const change of [a=>a.g.period='night',a=>a.scene.dataset.scene='veranda',a=>a.s.livingHistory.actors['尊氏'].id='rest',a=>a.s.livingHistory.actors['直义'].status='done',a=>a.s.livingHistory.actors['直义'].scene='veranda',a=>a.s.away.bro=true]){
 const a=setup();change(a);eq(a.C.poke('直義'),false);eq(a.s.chatSeen[id],undefined);
}
for(const change of [a=>a.s.livingHistory.actors['尊氏'].status='done',a=>a.s.livingHistory.actors['直义'].id='sutra',a=>a.s.livingHistory.actors['直义'].scene='veranda']){
 const a=setup();eq(a.C.poke('直義'),true);const first=a.box.textContent;change(a);a.advance();eq(a.box.textContent,first);eq(a.C.spokenSmile(),null);a.advance();eq(a.box.textContent,'');
}
console.log('study resume place: '+n+' assertions passed');
