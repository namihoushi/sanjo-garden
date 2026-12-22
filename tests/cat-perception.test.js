'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const corpusWindow={};
new Function('window',read('content/chat-topics.js'))(corpusWindow);
const corpus=corpusWindow.SanjoChatTopics;
const scene='veranda';
function fixture(topic,action='watch',useModel=true){
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'rest',scene,status:'active'},'直义':{id:'rest',scene,status:'active'}},garden:{cat:{scene,action}}}};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene}};
 const doc={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const timers=new Map();let next=0;
 const w={SanjoChatTopics:[topic]};
 if(useModel)w.SanjoStageModel={layout:(room)=>({cat:{visible:s.livingHistory.garden.cat.scene===room,action:s.livingHistory.garden.cat.action}})};
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,doc,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,box,w,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
for(const [id,action] of [['gpt-cat-watch-unknown','watch'],['gpt-cat-stretch-no-hurry','stretch'],['gpt-cat-pounce-play','pounce'],['gpt-cat-sleep-quiet','sleep'],['ordinary2-cat-name','watch']]){
 const t=corpus.find(t=>t.id===id);assert.ok(t);
 for(const useModel of [true,false]){
  for(const change of [f=>f.s.away.cat=true,f=>f.s.livingHistory.garden.cat.scene='study']){
   const f=fixture(t,action,useModel);
   assert.equal(f.api.fits(t,f.api.ctx()),true);
   assert.equal(f.api.poke(t.opener),true);
   assert.ok(f.box.textContent.includes(t.beats[0].ja));
   const line=f.box.textContent;change(f);
   assert.equal(f.api.fits(t,f.api.ctx(),true),false);
   f.advance();assert.equal(f.box.textContent,line);
   assert.equal(f.api.reprise(f.api.ctx()).length,0);
  }
 }
}
const t=corpus.find(t=>t.id==='gpt-cat-watch-unknown');
for(const change of [f=>f.s.livingHistory.garden.cat.action='sleep',f=>f.s.livingHistory.actors['尊氏'].status='idle',f=>f.s.livingHistory.actors['直义'].scene='study',f=>f.w.SanjoStageModel.layout=()=>({cat:{visible:false,action:'watch'}})]){
 const f=fixture(t);change(f);assert.equal(f.api.fits(t,f.api.ctx()),false);
}
const normal=fixture(t);const before=JSON.stringify(normal.s.livingHistory);
assert.equal(normal.api.poke(t.opener),true);normal.advance();assert.ok(normal.box.textContent.includes(t.beats[1].ja));
assert.equal(JSON.stringify(normal.s.livingHistory),before);
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('cat perception: present, away, changes of room/action, subtitle interruption, no simulation writes');
