'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const H=require('../hotaru.js');
const ids=['gpt-hotaru-pause','gpt-hotaru-rhythm'];
let n=0;function eq(a,b){assert.equal(a,b);n++;}
function setup(id){
 const scene={dataset:{scene:'veranda'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2027-06-10',period:'night',minutes:1200,season:{name:'夏'},weather:{kind:'clear'},sun:{alt:-10},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{}}},cast=[{id:'bro',zone:'veranda',pose:'sit'},{id:'tada',zone:'veranda',pose:'sit'}];
 let shown={scene:'veranda',n:5},flies=[{style:{display:''}}],next;
 const window={SanjoHotaru:{...H,now:()=>shown},SanjoMountainModel:{cast:()=>cast},SanjoPresentation:{browsing:()=>false}};
 const sandbox={window,s,garden:()=>g,SanjoLife:{visible:()=>false},document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,querySelectorAll:()=>flies,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return 100000;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('content/chat-topics.js'),sandbox);
 const all=window.SanjoChatTopics,topic=all.find(t=>t.id===id),other=all.find(t=>ids.includes(t.id)&&t.id!==id);
 eq(all.filter(t=>t.id===id).length,1);eq(topic.cooldownDays,2);eq(topic.cooldownWith.includes(other.id),true);
 window.SanjoChatTopics=[topic];sandbox.SanjoChatTopics=window.SanjoChatTopics;
 vm.runInNewContext(read('chat-engine.js'),sandbox);
 return {s,g,scene,box,topic,other,cast,shown,flies,window,C:window.SanjoChat,advance:()=>next()};
}
for(const id of ids){
 const a=setup(id),A=a.topic.opener,B=A==='尊氏'?'直義':'尊氏';
 eq(a.C.fits(a.topic,a.C.ctx()),true);eq(a.C.poke(A),true);
 for(let i=0;i<a.topic.beats.length;i++){
  const b=a.topic.beats[i];eq(a.box.textContent,(b.who==='A'?A:B)+' · '+b.ja+' / '+b.zh);
  if(i<a.topic.beats.length-1)a.advance();
 }
 eq(a.s.chatSeen[id],a.g.date);eq(a.C.fits(a.other,a.C.ctx()),false);
 a.g.date='2027-06-12';eq(a.C.fits(a.other,a.C.ctx()),true);
 for(const change of [a=>a.g.weather.kind='rain',a=>a.g.weather.kind='snow',a=>a.g.date='2027-12-10',a=>a.g.sun.alt=-2,a=>a.g.period='afternoon',a=>a.shown.n=0,a=>a.shown.scene='stream',a=>a.flies[0].style.display='none',a=>a.cast[1].zone='study',a=>a.cast[1].pose='sleep',a=>delete a.window.SanjoHotaru]){
  const b=setup(id);change(b);eq(b.C.fits(b.topic,b.C.ctx()),false);
  const c=setup(id);eq(c.C.poke(A),true);const first=c.box.textContent;change(c);c.advance();eq(c.box.textContent,first);c.advance();eq(c.box.textContent,'');
 }
 const b=setup(id);b.scene.dataset.scene='stream';b.shown.scene='stream';b.cast.forEach(p=>p.zone='stream');eq(b.C.fits(b.topic,b.C.ctx()),true);
}
console.log('Firefly conversation: '+n+' assertions passed');
