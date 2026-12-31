'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=['gpt-stream-familiar-sound-yes','gpt-stream-familiar-sound-unsure'];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(id){
 const scene={dataset:{scene:'stream'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'listen',scene:'stream',status:'active'},'直义':{id:'stream',scene:'stream',status:'active'}}}};
 const window={SanjoPresentation:{browsing:()=>false}};let next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return 100000;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>ids.includes(t.id)&&t.id!==id);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,2);eq(topic.cooldownWith.includes(other.id),true);
 eq(topic.opener,'直義');eq(topic.beats[0].ja,other.beats[0].ja);
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,other,C:window.SanjoChat,advance:()=>next()};
}
for(const id of ids){
 const a=setup(id),before=JSON.stringify(a.s.livingHistory);eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke('直義'),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i],who=b.who==='A'?'直義':'尊氏';
  eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);eq(a.C.studyPaintShow(),false);eq(a.C.studyBookShow(),false);
  if(i<a.topic.beats.length-1)a.advance();
 }
 eq(JSON.stringify(a.s.livingHistory),before);eq(a.s.chatSeen[id],a.g.date);eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2026-12-31';eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2027-01-01';eq(a.C.fits(a.other,a.C.ctx()),true);
 for(const change of [a=>a.g.period='night',a=>a.g.weather.kind='rain',a=>a.g.weather.kind='snow',a=>a.s.livingHistory.actors['尊氏'].id='stones',a=>a.scene.dataset.scene='veranda',a=>a.s.livingHistory.actors['直义'].id='reading',a=>a.s.livingHistory.actors['尊氏'].status='done',a=>a.s.away.bro=true]){
  const b=setup(id);change(b);eq(b.C.fits(b.topic,b.C.ctx()),false);eq(b.C.poke('直義'),false);
 }
 for(const change of [b=>b.s.livingHistory.actors['直义'].status='done',b=>b.g.weather.kind='rain',b=>b.s.livingHistory.actors['尊氏'].id='stones']){const b=setup(id);eq(b.C.poke('直義'),true);const first=b.box.textContent;change(b);b.advance();eq(b.box.textContent,first);b.advance();eq(b.box.textContent,'');}
 const cloudy=setup(id);cloudy.g.weather.kind='cloudy';eq(cloudy.C.fits(cloudy.topic,cloudy.C.ctx()),true);
}
console.log('Familiar stream sound: '+n+' assertions passed');
