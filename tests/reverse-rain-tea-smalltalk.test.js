'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-rain-tea-eaves","gpt-rain-tea-cup"];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(id){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-31',period:'morning',season:{name:'冬'},weather:{kind:'rain'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'rain-listen',scene:'veranda',status:'active'},'直义':{id:'tea',scene:'veranda',status:'active'}}}};
 const window={SanjoPresentation:{browsing:()=>false}};let next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return 100000;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>ids.includes(t.id)&&t.id!==id);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,1);eq(topic.cooldownWith.includes(other.id),true);
 eq(topic.opener,id===ids[0]?'尊氏':'直義');
 const group=["gpt-rain-tea-pace","gpt-rain-tea-silence","gpt-rain-tea-eaves","gpt-rain-tea-cup"];
 for(const member of all.filter(t=>group.includes(t.id))) {eq(member.cooldownDays,1);for(const peer of group.filter(k=>k!==member.id))eq(member.cooldownWith.includes(peer),true);}
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,other,C:window.SanjoChat,advance:()=>next()};
}
for(const id of ids){
 const a=setup(id),before=JSON.stringify(a.s.livingHistory),opener=a.topic.opener;eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke(opener),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i],who=b.who==='A'?opener:opener==='尊氏'?'直義':'尊氏';
  eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);eq(a.C.studyPaintShow(),false);eq(a.C.studyBookShow(),false);eq(a.C.acceptedSleeveHelp(),null);
  if(b.expression==='smile')eq(a.C.spokenSmile(),who==='尊氏'?'bro':'tada');
  if(i<a.topic.beats.length-1)a.advance();
 }
 eq(JSON.stringify(a.s.livingHistory),before);eq(a.s.chatSeen[id],a.g.date);eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2027-01-01';eq(a.C.fits(a.other,a.C.ctx()),true);
 for(const old of ['gpt-rain-tea-pace','gpt-rain-tea-silence']){const b=setup(id);b.s.chatSeen[old]=b.g.date;eq(b.C.fits(b.topic,b.C.ctx()),false);eq(b.C.reprise(b.C.ctx()).length,0);b.g.date='2027-01-01';eq(b.C.fits(b.topic,b.C.ctx()),true);}
 for(const change of [a=>a.g.period='night',a=>a.g.weather.kind='clear',a=>a.g.weather.kind='snow',a=>a.s.livingHistory.actors['尊氏'].id='tea',a=>a.scene.dataset.scene='stream',a=>a.s.livingHistory.actors['直义'].id='rest',a=>a.s.livingHistory.actors['尊氏'].status='done',a=>a.s.away.bro=true,a=>a.s.away.tada=true]){
  const b=setup(id);change(b);eq(b.C.fits(b.topic,b.C.ctx()),false);eq(b.C.poke(opener),false);
 }
 for(const change of [b=>b.s.livingHistory.actors['直义'].status='done',b=>b.g.weather.kind='clear',b=>b.s.livingHistory.actors['尊氏'].id='rest']){const b=setup(id);eq(b.C.poke(opener),true);const first=b.box.textContent;change(b);b.advance();eq(b.box.textContent,first);b.advance();eq(b.box.textContent,'');}
}
console.log('Reverse rain tea parallel smalltalk: '+n+' assertions passed');
