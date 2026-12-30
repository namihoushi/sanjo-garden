'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'tea',scene:'veranda',status:'active'},'直义':{id:'rest',scene:'veranda',status:'active'}}}};
const window={};let now=100000,browse=false,visible=true,lease=true,delay=0;
const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>visible},document:{getElementById:()=>({nextElementSibling:box}),querySelector:()=>scene},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>lease,setInterval:()=>0,setTimeout:(_,d)=>{delay=d;return 1;},clearTimeout:()=>{}};
window.SanjoPresentation={browsing:()=>browse};
vm.runInNewContext(read('content/chat-topics.js'),sandbox);
const topic=window.SanjoChatTopics.find(t=>t.id==='gpt-veranda-tea-cup-bottom');
window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
vm.runInNewContext(read('chat-engine.js'),sandbox);
const C=window.SanjoChat;let n=0;
function eq(a,b,m){assert.equal(a,b,m);n++;}
eq(typeof C.spokenSmile,'function','production API');
eq(C.spokenSmile(),null,'before chat');
eq(C.poke('直義'),true);eq(C.spokenSmile(),null,'first line');
eq(C.poke('直義'),true);eq(C.spokenSmile(),null,'second line');
eq(C.poke('直義'),true);eq(C.spokenSmile(),'tada','third line actual speaker');
eq(delay>=4200&&delay<7000,true,'ordinary pacing');
const before=JSON.stringify(s),line=box.textContent;
now+=2199;eq(C.spokenSmile(),'tada');now++;eq(C.spokenSmile(),null,'expiry');now-=2200;
for(const [set,reset] of [
 [()=>box.textContent='other',()=>box.textContent=line],
 [()=>scene.dataset.scene='study',()=>scene.dataset.scene='veranda'],
 [()=>s.away.bro=true,()=>delete s.away.bro],
 [()=>s.livingHistory.actors['尊氏'].status='done',()=>s.livingHistory.actors['尊氏'].status='active'],
 [()=>browse=true,()=>browse=false],[()=>visible=false,()=>visible=true],[()=>lease=false,()=>lease=true],
 [()=>s.storyCaption='story',()=>delete s.storyCaption],
 [()=>g.period='night',()=>g.period='morning'],
 [()=>window.SanjoMetaPlaying=()=>true,()=>delete window.SanjoMetaPlaying]
]){set();eq(C.spokenSmile(),null,'invalid live cue');reset();eq(C.spokenSmile(),'tada');}
eq(JSON.stringify(s),before,'no save mutation');
eq(C.poke('直義'),true);eq(C.spokenSmile(),'bro','fourth line actual speaker');
eq(delay>=4200&&delay<7000,true);
now+=2200;eq(C.spokenSmile(),null);
const p=read('presentation.js');
for(const token of ['window.SanjoChat?.spokenSmile?.()','spokenSmile===p.id&&voice===p.id','!document.hidden&&!reduced.matches','p.amused=true;','D.person(id,pose,look,p.toward,p.company,p.outdoor,p.amused'])eq(p.includes(token),true,'renderer wiring '+token);
console.log('spoken smile: '+n+' assertions passed');
