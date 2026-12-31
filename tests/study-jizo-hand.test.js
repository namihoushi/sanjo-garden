'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=['gpt-study-jizo-hand-now','gpt-study-jizo-hand-later'];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(id){
 const scene={dataset:{scene:'study'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}}}};
 const window={SanjoPresentation:{browsing:()=>false}};let now=100000,next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>ids.includes(t.id)&&t.id!==id);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,2);eq(topic.cooldownWith.includes(other.id),true);
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,other,C:window.SanjoChat,advance:()=>next(),time:d=>now+=d};
}
for(const id of ids){
 const a=setup(id);eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke('尊氏'),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i],who=b.who==='A'?'尊氏':'直義';
  eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);
  eq(a.C.studyPaintShow(),id===ids[0]&&i===2?'hand':false);
  if(i===2&&id===ids[0]){a.time(6499);eq(a.C.studyPaintShow(),'hand');a.time(1);eq(a.C.studyPaintShow(),false);}
  if(i<a.topic.beats.length-1)a.advance();
 }
 eq(a.s.chatSeen[id],a.g.date);eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2027-01-01';eq(a.C.fits(a.other,a.C.ctx()),true);
 for(const change of [a=>a.g.period='night',a=>a.scene.dataset.scene='veranda',a=>a.s.livingHistory.actors['直义'].id='sutra',a=>a.s.livingHistory.actors['尊氏'].status='done']){
  const b=setup(id);change(b);eq(b.C.fits(b.topic,b.C.ctx()),false);eq(b.C.poke('尊氏'),false);
 }
}
{const a=setup(ids[0]);eq(a.C.poke('尊氏'),true);a.advance();a.s.livingHistory.actors['直义'].status='done';a.advance();eq(a.C.studyPaintShow(),false);}
console.log('Jizo hand sharing: '+n+' assertions passed');
