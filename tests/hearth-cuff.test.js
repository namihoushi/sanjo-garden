'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const bro=Object.freeze({id:'bro',visible:true,pose:'sit',x:574,y:374,toward:-1});
const tada=Object.freeze({id:'tada',visible:true,pose:'sit',x:704,y:350,toward:-1});
const people=Object.freeze([bro,tada]),before=JSON.stringify(people);
let example,counts={bro:0,tada:0,quiet:0};
for(let sec=90000;sec<95400;sec++){
  const cue=Q.hearthCuff(people,sec);
  if(!cue){counts.quiet++;continue;}
  example=sec;counts[cue]++;
  assert.equal(Q.hearthCuff([tada,bro],sec),cue);
  assert.equal(Q.hearthPeerGlance(people,sec),null);
  assert.ok(!people.some(p=>Q.hearthGlance(p,sec)||Q.hearthWarm(p,sec)));
}
assert.ok(counts.bro&&counts.tada&&counts.quiet>5200);
assert.equal(JSON.stringify(people),before);
for(const patch of [{visible:false},{pose:'walk'},{company:'lean'},{amused:true},{outdoor:true},{toward:1},{x:222},{y:500}])
  assert.equal(Q.hearthCuff([bro,{...tada,...patch}],example),null);
for(const sec of [-1,1.5,NaN])assert.equal(Q.hearthCuff(people,sec),null);
assert.equal(Q.hearthCuff([bro],example),null);
const source=read('presentation.js'),expr=source.match(/const hearthCuff=([\s\S]*?);/)[1];
const ctx={hearthSeats:true,talker:()=>null,document:{hidden:false},reduced:{matches:false},s:{},cast:{people},quietSecond:example,
  rigs:Object.fromEntries(people.map(p=>[p.id,{last:{...p,scene:'robata'}}])),window:{SanjoQuiet:Q}};
const evaluate=(patch={})=>vm.runInNewContext(expr,{...ctx,...patch});
assert.equal(evaluate(),Q.hearthCuff(people,example));
for(const patch of [{hearthSeats:false},{talker:()=> 'bro'},{document:{hidden:true}},{reduced:{matches:true}},
  {s:{story:true}},{s:{storyCaption:'text'}},{s:{away:{cat:true}}},{window:{SanjoQuiet:Q,SanjoMetaPlaying:()=>true}},
  {rigs:{...ctx.rigs,tada:{last:{...tada,x:222,scene:'robata'}}}},
  {rigs:{...ctx.rigs,tada:{...ctx.rigs.tada,animation:{playState:'running'}}}}])
  assert.ok(!evaluate(patch));
assert.ok(source.includes('if(hearthCuff===p.id&&!p.catWatch&&!p.peerLook'));
assert.ok(source.includes("p.sleeveCare?'adjust-sleeve'"));
assert.ok(source.includes('data-sleeve-care'));
const w={},doc={createElement:()=>({}),head:{append(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
for(const p of people){
 const look={palette:['#a58c71','#786149'],v:[0,0,5,0,0],trim:'#eee'};
 assert.ok(w.SanjoDango.person(p.id,'adjust-sleeve',look,-1).includes('data-sleeve-care'));
 assert.ok(!w.SanjoDango.person(p.id,'sit',look,-1).includes('data-sleeve-care'));
}
for(const name of ['quiet-life.js','presentation.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}
console.log('hearth cuff: independent cue, settled seats, interruption and both character rigs passed');
