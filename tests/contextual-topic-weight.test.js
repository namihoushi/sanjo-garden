'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const w={};
for(const name of ['content/chat-topics.js','content/chat-topics-claude.js'])
 new Function('window',read(name))(w);
const corpus=w.SanjoChatTopics;
const build=new Function('window','garden','s','document','SanjoLife','SanjoChatTopics',
 'setInterval','setTimeout','clearTimeout','isLeader','readOnly','ownLease','manual','Math',read('chat-engine.js'));
const day='2026-06-20';
function run(scene,activities,draw,seen={},topics=corpus,gates=[0.9,0.9,0.9]){
 const w={SanjoChatTopics:topics},s={chatSeen:{...seen},livingHistory:{actors:
  Object.fromEntries(Object.entries(activities).map(([who,id])=>[who,{id,scene,status:'active'}]))}};
 const g={date:day,period:'morning',season:{name:'夏'},weather:{kind:'clear'},moon:{alt:0}};
 const b={textContent:'',querySelector:()=>null};
 const doc={querySelector:()=>({dataset:{scene}}),getElementById:()=>({nextElementSibling:b})};
 const rolls=[...gates,draw];const math=Object.create(Math);math.random=()=>rolls.length?rolls.shift():0.9;
 build(w,()=>g,s,doc,{visible:()=>true},topics,()=>{},()=>0,()=>{},true,false,()=>true,0,math);
 const eligible=topics.filter(t=>w.SanjoChat.fits(t,w.SanjoChat.ctx()));
 w.SanjoChat.force();
 const selected=Object.keys(s.chatSeen).find(id=>s.chatSeen[id]===day&&seen[id]!==day);
 return {eligible,selected,text:b.textContent};
}
const weight=(t,boost)=>(t.weight||1)*(boost&&Object.keys(t.when?.activities||{}).length?3:1);
function expected(pool,draw,boost){let n=draw*pool.reduce((a,t)=>a+weight(t,boost),0);
 return (pool.find(t=>(n-=weight(t,boost))<=0)||pool.at(-1)).id;}
const N=400;
for(const [scene,acts,target] of [
 ['veranda',{'尊氏':'look','直义':'look'},'gpt-veranda-look-without-purpose'],
 ['stream',{'尊氏':'listen','直义':'listen'},'gpt-stream-two-sounds'],
 ['study',{'尊氏':'jizo','直义':'reading'},'gpt-study-picture-question']
]){
 let old=0,now=0,generic=0;
 for(let i=0;i<N;i++){
  const draw=(i+0.5)/N,{eligible,selected}=run(scene,acts,draw);
  assert.ok(eligible.some(t=>t.id===target));assert.equal(selected,expected(eligible,draw,true));
  if(expected(eligible,draw,false)===target)old++;
  if(selected===target)now++;
  if(!eligible.find(t=>t.id===selected).when?.activities)generic++;
 }
 assert.ok(now>old);assert.ok(generic>0);
 // A recent activity topic is not boosted back into the fresh pool.
 const cooled=run(scene,acts,0.99,{[target]:day});
 assert.ok(!cooled.eligible.some(t=>t.id===target));assert.ok(cooled.selected!==target);
 console.log(scene,'target old/new',old,now,'of',N,'generic',generic);
}
const generic={id:'plain',opener:'尊氏',beats:[{who:'A',ja:'うむ',zh:'嗯'}]};
const grounded={...generic,id:'specific',when:{activities:{'尊氏':'look','直义':'look'}}};
const acts={'尊氏':'look','直义':'look'};
assert.equal(run('veranda',acts,0.6,{},[generic,grounded]).selected,'specific');
assert.equal(run('veranda',acts,0.4,{plain:'2026-06-19',specific:'2026-06-19'},[generic,grounded]).selected,'plain');
assert.equal(run('veranda',acts,0.6,{},[generic,grounded],[0.9,0.9,0.01]).selected,undefined);
assert.equal(run('veranda',{'尊氏':'rest','直义':'look'},0.99,{},[generic,grounded]).selected,'plain');
console.log('contextual topic weights: real corpus tick, cooldown, reprise, silence, mismatch passed');
