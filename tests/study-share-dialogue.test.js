'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const window={};
new Function('window',read('content/chat-topics.js'))(window);
new Function('window',read('content/chat-topics-claude.js'))(window);
const corpus=window.SanjoChatTopics;
assert.equal(new Set(corpus.map(t=>t.id)).size,corpus.length);
function fixture(topic){
 const scene=topic.when.scenes[0], w={}, s={livingHistory:{actors:{}},away:{},chatSeen:{}};
 for(const [who,id] of Object.entries(topic.when.activities))s.livingHistory.actors[who]={id,status:'active',scene};
 const g={date:'1353-04-01',period:'morning',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null}, view={dataset:{scene}};
 const document={getElementById:()=>({nextElementSibling:box}),querySelector:()=>view};
 const timers=new Map();let next=0;
 w.SanjoChatTopics=[topic];
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval',read('chat-engine.js'))(w,()=>g,s,document,{visible:()=>true},[topic],0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{});
 return {s,g,view,box,api:w.SanjoChat,advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}};
}


const ids=['gpt-study-read-aloud','gpt-study-read-later'];
const pair=ids.map(id=>corpus.find(t=>t.id===id));
for(const [i,t] of pair.entries()){
 const other=pair[1-i]; assert.ok(t&&other); assert.equal(t.opener,'直義'); assert.equal(t.cooldownDays,2);
 // #603 added gpt-study-read-together to the shared cooldown (its own test covers the three-way set).
 assert.deepEqual(t.cooldownWith.filter(id=>id!=='gpt-study-read-together'),[other.id]); assert.ok(t.beats.every(b=>b.ja&&b.zh));
 assert.deepEqual(t.beats.filter(b=>b.gesture).map(b=>b.gesture),i===0?['accept-study-reading','show-study-book']:[]);
 const f=fixture(t), before=JSON.stringify(f.s.livingHistory);
 assert.ok(f.api.fits(t,f.api.ctx())); assert.ok(f.api.fits(other,f.api.ctx()));
 assert.equal(f.api.poke('直義'),true); assert.ok(f.box.textContent.includes(t.beats[0].ja)); assert.equal(f.api.studyBookShow(),false);
 assert.equal(f.api.fits(other,f.api.ctx()),false);
 assert.equal(f.api.fits(other,f.api.ctx(),true),true);
 assert.equal(f.api.reprise(f.api.ctx()).length,0);
 assert.deepEqual(Object.keys(f.s.chatSeen),[t.id]);
 f.advance(); assert.ok(f.box.textContent.includes(t.beats[1].ja)); assert.equal(f.api.studyBookShow(),false);
 f.advance(); assert.ok(f.box.textContent.includes(t.beats[2].ja)); assert.equal(f.api.studyBookShow(),i===0);
 assert.equal(JSON.stringify(f.s.livingHistory),before);
 assert.equal(f.api.acceptedSleeveHelp(),null);
 const savedLine=f.box.textContent; f.box.textContent='external'; assert.equal(f.api.studyBookShow(),false); f.box.textContent=savedLine;
 f.view.dataset.scene='veranda'; assert.equal(f.api.studyBookShow(),false); f.view.dataset.scene='study';
 f.s.away.bro=true; assert.equal(f.api.studyBookShow(),false); delete f.s.away.bro;
 f.s.livingHistory.actors['直义'].id='sutra'; assert.equal(f.api.studyBookShow(),false); f.s.livingHistory.actors['直义'].id='reading';
 f.advance(); assert.equal(f.api.studyBookShow(),false);
 f.g.date='1353-04-02'; assert.equal(f.api.fits(other,f.api.ctx()),false);
 f.g.date='1353-04-03'; assert.equal(f.api.fits(other,f.api.ctx()),true);
 for(const change of [
  f=>f.s.livingHistory.actors['直义'].id='sutra',
  f=>f.s.livingHistory.actors['尊氏'].status='idle',
  f=>f.s.livingHistory.actors['尊氏'].scene='veranda',
  f=>f.s.away.tada=true
 ]){
  const q=fixture(t); assert.equal(q.api.poke('直義'),true);
  const last=q.box.textContent;change(q);
  assert.equal(q.api.fits(t,q.api.ctx(),true),false);
  q.advance(); assert.equal(q.box.textContent,last);
 }
 const old=fixture(t); old.s.chatSeen[other.id]='1353-03-31';
 assert.equal(old.api.fits(t,old.api.ctx()),false); assert.equal(old.api.reprise(old.api.ctx()).length,0);
 old.s.chatSeen[other.id]='1353-03-30'; assert.equal(old.api.fits(t,old.api.ctx()),true);
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
assert.ok(/sw\.js\?v=\d+/.test(html));
console.log('study sharing: two alternatives, linked cooldown, reprise, interruption, no new save keys');

const document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango, look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
for(const id of ['tada','bro'])for(const pose of ['read','paint']){
 const args=[id,pose,look,1,'',false,false,false,'','',0,false,0];
 const plain=D.person(...args), raised=D.person(...args,true);
 assert.equal(raised.includes('data-study-book-show'),id==='tada'&&pose==='read');
 if(id==='tada'&&pose==='read')assert.ok(raised!==plain);else assert.equal(raised,plain);
 assert.equal(D.person(...args,false),plain);
}
const presentation=read('presentation.js');
for(const part of ['data-study-book-show','window.SanjoChat?.studyBookShow?.()'])assert.ok(presentation.includes(part),part);
{
 const Shape=require('./source-shape'),args=Shape.callArgs(presentation,'D.person(');
 const params=Shape.callArgs(fs.readFileSync(path.join(__dirname,'..','dango.js'),'utf8'),'function person(').map(x=>x.split('=')[0]);
 Shape.includesAll(Shape.arrayItems(presentation,'const key=['),['p.studyBookShow','p.studyPaintShow','p.studyReadingPause'],'render key');
 for(const n of ['peerLook','studyBookShow','studyPaintShow','studyReadingPause'])assert.equal(args.indexOf('p.'+n),params.indexOf(n),n+' reaches the dango renderer');
}
