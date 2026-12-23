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


const ids=["gpt-study-paint-question-now","gpt-study-paint-question-later"];
const pair=ids.map(id=>corpus.find(t=>t.id===id));
for(const [i,t] of pair.entries()){
 const other=pair[1-i];
 assert.ok(t&&other);
 assert.equal(t.opener,'尊氏');
 assert.deepEqual(t.cooldownWith,[other.id]);
 assert.equal(t.cooldownDays,2);
 assert.deepEqual(t.beats[0],other.beats[0]);
 assert.ok(t.beats.every(b=>b.ja&&b.zh));
 assert.deepEqual(t.beats.filter(b=>b.gesture).map(b=>b.gesture),i===0?['accept-study-paint','show-study-paint']:[]);
 const f=fixture(t), before=JSON.stringify(f.s.livingHistory);
 assert.ok(f.api.fits(t,f.api.ctx()));
 assert.equal(f.api.poke('尊氏'),true);
 assert.ok(f.box.textContent.includes(t.beats[0].ja));
 assert.equal(f.api.studyPaintShow(),false);
 assert.equal(f.api.fits(other,f.api.ctx()),false);
 assert.equal(f.api.reprise(f.api.ctx()).length,0);
 assert.deepEqual(Object.keys(f.s.chatSeen),[t.id]);
 for(let j=1;j<3;j++){
  f.advance();assert.ok(f.box.textContent.includes(t.beats[j].ja));
  assert.equal(f.api.studyBookShow(),false);
  assert.equal(f.api.studyPaintShow(),i===0&&j===2);
  assert.equal(f.api.acceptedSleeveHelp(),null);
 }
 if(i===0){
  const line=f.box.textContent;
  f.box.textContent='external';assert.equal(f.api.studyPaintShow(),false);f.box.textContent=line;
  f.view.dataset.scene='veranda';assert.equal(f.api.studyPaintShow(),false);f.view.dataset.scene='study';
  f.s.away.tada=true;assert.equal(f.api.studyPaintShow(),false);delete f.s.away.tada;
  f.s.livingHistory.actors['尊氏'].id='sutra';assert.equal(f.api.studyPaintShow(),false);f.s.livingHistory.actors['尊氏'].id='jizo';
  f.advance();assert.ok(f.box.textContent.includes(t.beats[3].ja));assert.equal(f.api.studyPaintShow(),false);
 }
 assert.equal(JSON.stringify(f.s.livingHistory),before);
 f.g.date='1353-04-02';assert.equal(f.api.fits(other,f.api.ctx()),false);
 f.g.date='1353-04-03';assert.equal(f.api.fits(other,f.api.ctx()),true);
 for(const change of [
  q=>q.s.livingHistory.actors['尊氏'].id='sutra',
  q=>q.s.livingHistory.actors['直义'].id='sutra',
  q=>q.s.livingHistory.actors['直义'].status='idle',
  q=>q.s.livingHistory.actors['直义'].scene='veranda',
  q=>q.s.away.tada=true
 ]){
  const q=fixture(t);
  assert.equal(q.api.poke('尊氏'),true);
  const last=q.box.textContent;change(q);
  assert.equal(q.api.fits(t,q.api.ctx(),true),false);
  q.advance();assert.equal(q.box.textContent,last);
 }
 const old=fixture(t);old.s.chatSeen[other.id]='1353-03-31';
 assert.equal(old.api.fits(t,old.api.ctx()),false);
 assert.equal(old.api.reprise(old.api.ctx()).length,0);
 old.s.chatSeen[other.id]='1353-03-30';assert.equal(old.api.fits(t,old.api.ctx()),true);
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
assert.ok(/sw\.js\?v=\d+/.test(html));
console.log('study painting: reverse initiative, independent opinions, shared cooldown, activity interruption');

const document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango, look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
for(const id of ['tada','bro'])for(const pose of ['read','paint']){
 const args=[id,pose,look,id==='bro'?-1:1,'',false,false,false,'','',0,false,0,false];
 const plain=D.person(...args), shown=D.person(...args,'show'), glanced=D.person(...args,'look');
 assert.equal(shown.includes('data-study-paint-show'),id==='bro'&&pose==='paint');
 assert.equal(glanced.includes('data-study-paint-look'),id==='tada'&&pose==='read');
 if(id==='bro'&&pose==='paint'){assert.ok(shown!==plain);assert.ok(!shown.includes('class="dg-pen"'));}else assert.equal(shown,plain);
 if(id==='tada'&&pose==='read')assert.ok(glanced!==plain);else assert.equal(glanced,plain);
 assert.equal(D.person(...args,''),plain);
}
const presentation=read('presentation.js');
for(const part of ['data-study-paint-show','window.SanjoChat?.studyPaintShow?.()','p.studyPaintShow===\'look\'?0'])assert.ok(presentation.includes(part),part);
{
 const Shape=require('./source-shape'),args=Shape.callArgs(presentation,'D.person(');
 const params=Shape.callArgs(fs.readFileSync(path.join(__dirname,'..','dango.js'),'utf8'),'function person(').map(x=>x.split('=')[0]);
 Shape.includesAll(Shape.arrayItems(presentation,'const key=['),['p.studyPaintShow','p.studyReadingPause'],'render key');
 for(const n of ['studyBookShow','studyPaintShow','studyReadingPause'])assert.equal(args.indexOf('p.'+n),params.indexOf(n),n+' reaches the dango renderer');
}
