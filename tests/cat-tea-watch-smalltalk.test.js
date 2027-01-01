'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ids=["gpt-veranda-cat-tea-guest","gpt-veranda-cat-tea-silence","gpt-veranda-cat-tea-gaze","gpt-veranda-cat-tea-unknown"];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(id,kind='rain',observer='look',renderer=true){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-31',period:'morning',season:{name:'春'},weather:{kind},moon:{alt:0}};
 const bro=ids.indexOf(id)<2?observer:'tea',tada=ids.indexOf(id)<2?'tea':observer;
 const cat={action:'watch',scene:'veranda'},drawn={visible:true,action:'watch'};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:bro,scene:'veranda',status:'active'},'直义':{id:tada,scene:'veranda',status:'active'}},garden:{cat}}};
 const window={SanjoPresentation:{browsing:()=>false}};if(renderer)window.SanjoStageModel={layout:()=>({cat:drawn})};let next;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return 100000;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>ids.includes(t.id)&&t.id!==id);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,2);eq(topic.cooldownWith.length,3);for(const otherId of ids.filter(x=>x!==id))eq(topic.cooldownWith.includes(otherId),true);eq(topic.opener,ids.indexOf(id)<2?'尊氏':'直義');
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,other,cat,drawn,C:window.SanjoChat,advance:()=>next()};
}
for(const id of ids){
 for(const kind of ['clear','cloudy','rain'])for(const observer of ['look']){
  const a=setup(id,kind,observer),before=JSON.stringify(a.s.livingHistory),opener=a.topic.opener;
  eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke(opener),true);
  for(let j=0;j<a.topic.beats.length;j++){
   const b=a.topic.beats[j],who=b.who==='A'?opener:opener==='尊氏'?'直義':'尊氏';
   eq(a.box.textContent,who+' · '+b.ja+' / '+b.zh);
   if(b.expression==='smile')eq(a.C.spokenSmile(),who==='尊氏'?'bro':'tada');
   if(j<a.topic.beats.length-1)a.advance();
  }
  eq(JSON.stringify(a.s.livingHistory),before);eq(a.s.chatSeen[id],a.g.date);
  a.advance();a.advance();eq(a.box.textContent,'');
 }
 for(const otherId of ids.filter(x=>x!==id)){const a=setup(id);a.s.chatSeen[otherId]='2026-12-31';eq(a.C.fits(a.topic,a.C.ctx()),false);a.g.date='2027-01-01';eq(a.C.fits(a.topic,a.C.ctx()),false);a.g.date='2027-01-02';eq(a.C.fits(a.topic,a.C.ctx()),true);}
 const fallback=setup(id,'rain','look',false);eq(fallback.C.fits(fallback.topic,fallback.C.ctx()),true);fallback.cat.scene='study';eq(fallback.C.fits(fallback.topic,fallback.C.ctx()),false);fallback.cat.scene='veranda';fallback.cat.action='sleep';eq(fallback.C.fits(fallback.topic,fallback.C.ctx()),false);
 for(const change of [b=>b.drawn.action='sleep',b=>b.drawn.visible=false,b=>b.s.away.cat=true,b=>b.g.period='night',b=>b.scene.dataset.scene='study',b=>b.s.livingHistory.actors['尊氏'].id='nap',b=>b.s.livingHistory.actors['直义'].status='ended',b=>b.s.away.bro=true,b=>b.s.away.tada=true]){
  const b=setup(id);change(b);eq(b.C.fits(b.topic,b.C.ctx()),false);eq(b.C.poke(b.topic.opener),false);
 }
 for(const change of [b=>b.drawn.action='sleep',b=>b.drawn.visible=false,b=>b.s.away.cat=true,b=>b.s.livingHistory.actors['直义'].status='ended']){
  const b=setup(id);eq(b.C.poke(b.topic.opener),true);const first=b.box.textContent;change(b);b.advance();eq(b.box.textContent,first);b.advance();eq(b.box.textContent,'');
 }
}
console.log('Cat tea watching smalltalk: '+n+' assertions passed');
