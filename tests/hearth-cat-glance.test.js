'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const bro=Object.freeze({id:'bro',visible:true,pose:'sit',x:574,y:374,toward:-1});
const tada=Object.freeze({id:'tada',visible:true,pose:'sit',x:704,y:350,toward:-1});
const people=Object.freeze([bro,tada]),cat=Object.freeze({visible:true,action:'sleep',x:632,y:412});
const before=JSON.stringify({people,cat});
let both=0,solo=0,b=0,t=0,example;
for(let sec=90000;sec<95400;sec++){
  const cue=Q.hearthCatAttention(people,cat,sec);
  if(!cue)continue;
  example=sec;
  if(cue.bro){b++;assert.equal(cue.bro,1);}
  if(cue.tada){t++;assert.equal(cue.tada,-1);}
  if(cue.bro&&cue.tada)both++;else solo++;
  assert.equal(Q.hearthPeerGlance(people,sec),null);
  assert.equal(Q.hearthCuff(people,sec),null);
  assert.ok(!people.some(p=>Q.hearthGlance(p,sec)||Q.hearthWarm(p,sec)));
}
assert.ok(b&&t&&both&&solo&&both+solo<300);
assert.equal(JSON.stringify({people,cat}),before);
for(const change of [{visible:false},{action:'near'},{action:'watch'},{x:240},{y:350}])
  assert.equal(Q.hearthCatAttention(people,{...cat,...change},example),null);
for(const change of [{visible:false},{pose:'walk'},{company:'lean'},{amused:true},{outdoor:true},{toward:1},{x:222}])
  assert.equal(Q.hearthCatAttention([bro,{...tada,...change}],cat,example),null);
const source=read('presentation.js'),expr=source.match(/const hearthCat=([\s\S]*?);/)[1];
const ctx={hearthSeats:true,talker:()=>null,document:{hidden:false},reduced:{matches:false},
  s:{livingHistory:{garden:{cat:{scene:'robata',action:'sleep'}}}},cat,cast:{people},quietSecond:example,
  rigs:{bro:{last:{...bro,scene:'robata'}},tada:{last:{...tada,scene:'robata'}},cat:{last:{...cat,scene:'robata',pose:'sleep'}}},
  window:{SanjoQuiet:Q}};
const evaluate=(patch={})=>vm.runInNewContext(expr,{...ctx,...patch});
assert.deepEqual(evaluate(),Q.hearthCatAttention(people,cat,example));
for(const patch of [{hearthSeats:false},{talker:()=> 'bro'},{document:{hidden:true}},{reduced:{matches:true}},
  {s:{story:true}},{s:{storyCaption:'story'}},{s:{away:{cat:true}}},
  {s:{livingHistory:{garden:{cat:{scene:'veranda',action:'sleep'}}}}},
  {window:{SanjoQuiet:Q,SanjoMetaPlaying:()=>true}},
  {rigs:{...ctx.rigs,cat:{last:{...ctx.rigs.cat.last,visible:false}}}},
  {rigs:{...ctx.rigs,tada:{...ctx.rigs.tada,animation:{playState:'running'}}}}])
  assert.ok(!evaluate(patch));
assert.ok(source.includes('if(p.hearthCatSide)p.catWatch=true;'));
assert.ok(source.includes('p.studyReadingAdjust,p.hearthLook,p.hearthCatSide);'));
const w={},doc={createElement:()=>({}),head:{append(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
for(const p of people){
  const look={palette:['#a58c71','#786149'],v:[0,0,5,0,0],trim:'#eee'};
  const args=[p.id,'sit',look,-1,'',false,false,true,'','',0,false,0,false,'',false,false,false,0,false,false];
  const xml=w.SanjoDango.person(...args,p.id==='bro'?1:-1);
  assert.ok(xml.includes('data-cat-watch=""'));
  assert.ok(xml.includes(p.id==='bro'?'rotate(-10) scale(1 1)':'rotate(10) scale(1 1)'));
}
for(const name of ['quiet-life.js','presentation.js','dango.js','content/chat-topics.js']){
  const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&read('sw.js').includes(version));
}
console.log('hearth cat attention: staggered floor-nap cues, real live gate, both actors, cache passed');
