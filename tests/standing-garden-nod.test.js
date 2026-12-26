'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const C=require('../companionship.js'),M=require('../stage-model.js');
const window={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango,look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
let starts=0,replies=0,firsts=new Set();
for(let i=0;i<1000;i++){
  const slot=2000000+i,ms=slot*900000,g={minutes:728,period:'noon',weather:{kind:'clear'}};
  const a={id:'look',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1};
  const s={livingHistory:{seed:'garden-nod-test',cursor:slot,actors:{'尊氏':{...a},'直义':{...a}}}};
  const cast=M.layout('veranda',s),p=cast.people;
  const before=JSON.stringify([s,p]),call=(age,state=s,people=p,light=g)=>C.gardenNod(state,light,people,ms+age);
  assert.equal(call(479999),null);assert.equal(call(486000),null);assert.equal(call(488999),null);assert.equal(call(495000),null);
  const first=call(480000),reply=call(489000);
  assert.equal(call(485999),first);assert.equal(call(494999),reply);
  if(first){starts++;firsts.add(first);assert.ok(['bro','tada'].includes(first));}
  if(reply){replies++;assert.ok(first&&reply!==first);}
  assert.equal(call(480000,{...s,storyCaption:'story'}),null);
  assert.equal(call(480000,{...s,away:{cat:true}}),null);
  assert.equal(call(480000,{...s,livingHistory:{...s.livingHistory,invitation:{}}}),null);
  assert.equal(call(480000,s,p,{...g,weather:{kind:'rain'}}),null);
  assert.equal(call(480000,s,p,{...g,minutes:729}),null);
  for(const patch of [{visible:false},{outdoor:false},{pose:'sit'},{toward:-1},{company:'lean'},{amused:true},{token:slot-1},{x:900}]){
    assert.equal(call(480000,s,[{...p[0],...patch},p[1]]),null);
  }
  for(const patch of [{id:'flowers'},{scene:'study'},{until:slot},{status:'done'},{intent:'routine'}]){
    const h=s.livingHistory;assert.equal(call(480000,{...s,livingHistory:{...h,actors:{...h.actors,'尊氏':{...a,...patch}}}}),null);
  }
  assert.equal(JSON.stringify([s,p]),before);
}
assert.ok(starts>100&&starts<350);assert.ok(replies>50&&replies<starts);assert.equal(firsts.size,2);
for(const id of ['bro','tada']){
  const args=[id,'flowers',look,1,'',true,false,false,'','',0];
  const plain=D.person(...args),nod=D.person(...args,true);
  assert.notEqual(nod,plain);assert.ok(nod.includes('rotate(12)'));
  assert.equal(nod.replace('rotate(12)','rotate(0)'),plain);
  assert.equal(D.person(...args,false),plain);
}
const src=read('presentation.js');
assert.ok(src.includes('p.gardenNod?facing*16:p.bow'));
assert.ok(src.includes('p.gardenNod=p.id===gardenNod'));
require('./source-shape').includesAll(require('./source-shape').arrayItems(src,'const key=['),['p.gassho','p.bow','p.gardenNod','p.peerLook','p.pathLook','scene'],'render key');
{
 const Shape=require('./source-shape'),args=Shape.callArgs(src,'D.person(');
 const params=Shape.callArgs(read('dango.js'),'function person(').map(x=>x.split('=')[0]);
 assert.equal(args.indexOf('p.gardenNod'),params.indexOf('gardenNod'),'gardenNod reaches the dango renderer');
}
assert.ok(src.includes('!sketchView&&!voice&&!isBrowsing()&&!reduced.matches&&!greeting'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('standing nods:',starts,'responses:',replies);
