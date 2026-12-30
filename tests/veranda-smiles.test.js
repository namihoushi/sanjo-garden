'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const cases={
 'gpt-veranda-no-errands':[null,null,'tada','bro'],
 'gpt-veranda-rest-thought-private':[null,'tada',null],
 'gpt-veranda-rest-thought-empty':[null,null,'bro'],
 'gpt-veranda-rest-thought-bro-private':[null,'bro','tada'],
 'gpt-veranda-rest-thought-bro-wordless':[null,null,'tada']
};
let n=0;
function eq(a,b,m){assert.equal(a,b,m);n++;}
for(const [id,expected] of Object.entries(cases)){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'rest',scene:'veranda',status:'active'},'直义':{id:'rest',scene:'veranda',status:'active'}}}};
 const window={};let now=100000,delay=0;
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>true},document:{getElementById:()=>({nextElementSibling:box}),querySelector:()=>scene},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:(_,d)=>{delay=d;return 1;},clearTimeout:()=>{}};
 window.SanjoPresentation={browsing:()=>false};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const topic=window.SanjoChatTopics.find(t=>t.id===id);
 eq(topic.beats.length,expected.length,id+' beats');
 eq(topic.cooldownDays,2,id+' cooldown');
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 const C=window.SanjoChat;
 eq(C.spokenSmile(),null,id+' before dialogue');
 for(let i=0;i<expected.length;i++){
  eq(C.poke(topic.opener),true,id+' advance '+i);
  const before=JSON.stringify(s),line=box.textContent;
  eq(C.spokenSmile(),expected[i],id+' speaker '+i);
  eq(delay>=4200&&delay<7000,true,id+' ordinary timing');
  now+=2199;eq(C.spokenSmile(),expected[i],id+' last valid millisecond');
  now++;eq(C.spokenSmile(),null,id+' expiry');now-=2200;
  box.textContent='other';eq(C.spokenSmile(),null,id+' subtitle ownership');box.textContent=line;
  s.livingHistory.actors['直义'].status='done';eq(C.spokenSmile(),null,id+' ended activity');s.livingHistory.actors['直义'].status='active';
  eq(C.spokenSmile(),expected[i],id+' restored valid context');
  eq(JSON.stringify(s),before,id+' cue reads do not write save');
 }
}
console.log('veranda smiles: '+n+' assertions passed');
