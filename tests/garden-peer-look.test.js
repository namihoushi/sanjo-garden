'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const C=require('../companionship.js'),M=require('../stage-model.js');
const window={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango,look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
let starts=0,replies=0,delayed=0,silent=0,firsts=new Set(),delayedFirsts=new Set();
for(let i=0;i<1000;i++){
  const slot=2000000+i,ms=slot*900000,g={minutes:730,period:'noon',weather:{kind:'clear'}};
  const a={id:'look',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1};
  const s={livingHistory:{seed:'garden-peer-test',cursor:slot,actors:{'尊氏':{...a},'直义':{...a}}}};
  const p=M.layout('veranda',s).people,before=JSON.stringify([s,p]);
  const call=(age,state=s,people=p,light=g)=>C.gardenPeerLook(state,light,people,ms+age);
  assert.equal(call(599999),null);assert.equal(call(622000),null);
  assert.equal(C.gardenNod(s,g,p,ms+600000),null);
  const first=call(600000),overlap=call(604000),tail=call(610000),later=call(613000);
  if(first){starts++;firsts.add(first.first);assert.equal(first.observers.length,1);assert.equal(first.observers[0],first.first);
    assert.deepEqual(call(603999),first);assert.deepEqual(call(609999),overlap);
    assert.equal(overlap.first,first.first);assert.equal(overlap.observers[0],first.first);
    const other=first.first==='bro'?'tada':'bro';
    if(overlap.observers.length===2){
      replies++;assert.equal(overlap.observers[1],other);assert.deepEqual(tail.observers,[other]);
      assert.deepEqual(later,tail);assert.deepEqual(call(613999),tail);assert.equal(call(614000),null);
    }else if(later.observers.length){
      delayed++;delayedFirsts.add(first.first);
      assert.deepEqual(tail.observers,[]);assert.deepEqual(call(612999),tail);
      assert.deepEqual(later.observers,[other]);assert.equal(later.first,first.first);
      assert.deepEqual(call(614000),later);assert.deepEqual(call(621999),later);
      assert.equal(call(615000,{...s,storyCaption:'story'}),null);
      assert.equal(call(615000,{...s,livingHistory:{...s.livingHistory,invitation:{}}}),null);
      assert.equal(call(615000,s,[{...p[0],visible:false},p[1]]),null);
      assert.equal(call(615000,s,p,{...g,weather:{kind:'rain'}}),null);
    }else{
      silent++;assert.deepEqual(tail.observers,[]);assert.deepEqual(later,tail);
      assert.deepEqual(call(613999),tail);assert.equal(call(614000),null);
    }
  }else{assert.equal(overlap,null);assert.equal(tail,null);assert.equal(later,null);assert.equal(call(621999),null);}
  assert.equal(call(600000,{...s,storyCaption:'story'}),null);
  assert.equal(call(600000,{...s,away:{bro:true}}),null);
  assert.equal(call(600000,{...s,livingHistory:{...s.livingHistory,invitation:{}}}),null);
  assert.equal(call(600000,s,p,{...g,weather:{kind:'rain'}}),null);
  assert.equal(call(600000,s,p,{...g,minutes:728}),null);
  for(const patch of [{visible:false},{outdoor:false},{pose:'sit'},{toward:-1},{company:'lean'},{amused:true},{token:slot-1},{x:900}]){
    assert.equal(call(600000,s,[{...p[0],...patch},p[1]]),null);
  }
  for(const patch of [{id:'flowers'},{scene:'study'},{until:slot},{status:'done'},{intent:'routine'}]){
    const h=s.livingHistory;assert.equal(call(600000,{...s,livingHistory:{...h,actors:{...h.actors,'尊氏':{...a,...patch}}}}),null);
  }
  assert.equal(JSON.stringify([s,p]),before);
}
assert.ok(starts>90&&starts<300);assert.ok(replies>20&&delayed>15&&silent>30);assert.equal(replies+delayed+silent,starts);assert.equal(firsts.size,2);assert.equal(delayedFirsts.size,2);
for(const [id,side] of [['bro',-1],['tada',1]]){
  const args=[id,'flowers',look,1,'',true,false,false,'','',0,false];
  const plain=D.person(...args),glance=D.person(...args,side);
  assert.ok(glance.includes('data-peer-look=""'));
  const expected='rotate('+(4*side)+') scale(1 1)';
  assert.ok(glance.includes(expected));
  assert.equal(glance.replace('data-peer-look="" ','').replace(expected,'rotate(0) scale('+(id==='bro'?-1:1)+' 1)'),plain);
  assert.equal(D.person(...args,0),plain);
}
const src=read('presentation.js');
const Shape=require('./source-shape');
// The native head flips toward the peer whenever peerLook differs from the body facing
// (#272 shares the same flip with studyWindowLook).
assert.ok(/\(?[^;]*p\.peerLook\)?&&\(?[^;]*p\.peerLook\)?!==p\.toward\?' translate\('\+\(2\*r\.x\)\+' 0\) scale\(-1 1\)'/.test(src));
Shape.includesAll(Shape.arrayItems(src,'const key=['),['p.gardenNod','p.peerLook','scene'],'render key');
const personArgs=Shape.callArgs(src,'D.person(');
assert.equal(personArgs.indexOf('p.peerLook'),personArgs.indexOf('p.gardenNod')+1);
const params=Shape.callArgs(read('dango.js'),'function person(').map(x=>x.split('=')[0]);
assert.equal(personArgs.indexOf('p.gardenNod'),params.indexOf('gardenNod'),'gardenNod lands on the dango parameter');
assert.equal(personArgs.indexOf('p.peerLook'),params.indexOf('peerLook'),'peerLook lands on the dango parameter');
assert.ok(src.includes('!voice && !sharedCat && !gardenNod && !peerLook'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('garden peer looks:',starts,'immediate:',replies,'delayed:',delayed,'silent:',silent);
