'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Life=require('../life.js');
const source=fs.readFileSync(path.join(__dirname,'..','chat-engine.js'),'utf8');
const SLOT=Life.SLOT, slot=123456;
const topic={id:'quiet-fixture',opener:'直義',when:{scenes:['shrine']},beats:[
 {who:'A',ja:'灯火',zh:'灯火'},{who:'B',ja:'そうじゃ',zh:'是啊'}]};
function fixture(){
 let ms=slot*SLOT+600000, n=0, wall=1000000, feedback='';
 const actor=rite=>({id:'incense',scene:'shrine',status:'active',rite,riteSlot:slot});
 const s={livingHistory:{actors:{'尊氏':actor('lamp'),'直义':actor('bloom')}},away:{},chatSeen:{}};
 const g={date:'1353-04-01',period:'afternoon',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'shrine'}}, timers=new Map();
 const doc={getElementById:id=>id==='dialog'?{nextElementSibling:box}:null,querySelector:()=>view,
 createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(el){feedback=el.textContent;}}};
 const w={SanjoChatTopics:[topic]};let tick;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','simMs','setTimeout','clearTimeout','setInterval','Date',source)(
 w,()=>g,s,doc,Life,[topic],0,true,false,()=>true,()=>ms,(f,delay)=>{timers.set(++n,{f,delay});return n;},id=>timers.delete(id),f=>{tick=f;},{now:()=>wall,parse:Date.parse});
 return {s,box,view,api:w.SanjoChat,actors:s.livingHistory.actors,
 age(v){ms=slot*SLOT+v;}, feedback:()=>feedback,
 tick(){wall+=1000000;tick();},
 advance(){const e=[...timers].find(([,v])=>v.delay>=4200&&v.delay<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}
function fits(f){return f.api.fits(topic,f.api.ctx(),true);}
for(const [rite,ages] of [['sutra',[90000,749999,750000,779999]],['still',[90000,600000]],['beads',[90000,600000,689999,690000,705000,719999,720000]],['road',[90000,600000]]]){
 for(const age of ages){const f=fixture();f.actors['直义'].rite=rite;f.age(age);assert.equal(fits(f),false,rite+age);assert.equal(f.api.poke('直義'),false);assert.ok(f.feedback().includes('礼佛'));assert.deepEqual(f.s.chatSeen,{});f.tick();assert.equal(f.box.textContent,'');}
}
for(const age of [0,89999,780000,899999]){const f=fixture();f.age(age);assert.equal(fits(f),false);}
for(const age of [90000,539999,540000,659999,660000,779999]){const f=fixture();f.age(age);assert.equal(fits(f),true);}
for(const age of [-1,900000]){const f=fixture();f.actors['直义'].rite='sutra';f.age(age);assert.equal(fits(f),true);}
{
 const f=fixture();f.actors['直义'].rite='still';f.actors['直义'].status='interrupted';assert.equal(fits(f),true);
 f.actors['直义'].status='active';f.actors['直义'].scene='study';assert.equal(fits(f),true);
}
{
 const f=fixture();assert.equal(f.api.poke('直義'),true);const before=f.box.textContent;
 f.age(780000);f.advance();assert.equal(f.box.textContent,before);
 assert.equal(f.api.poke('直義'),false);assert.equal(f.box.textContent,before);
}
{
 const f=fixture();f.actors['直义'].rite='still';f.view.dataset.scene='study';
 assert.equal(f.api.fits({...topic,when:{scenes:['study']}},f.api.ctx(),true),true);
}
console.log('shrine quiet: real observance boundaries, poke and tick, mid-chat closure, stale rites and unrelated rooms');
