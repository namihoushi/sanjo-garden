'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const w={},doc={createElement:()=>({}),head:{append(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
const D=w.SanjoDango;
const bro={id:'bro',visible:true,pose:'sit',x:574,y:374,toward:-1};
const tada={id:'tada',visible:true,pose:'sit',x:228,y:376,toward:1};
const before=JSON.stringify([bro,tada]);
for(let slot=100;slot<109;slot++){
  let bn=0,tn=0;
  for(let second=slot*900;second<slot*900+113;second++){
    const b=Q.hearthGlance(bro,second),t=Q.hearthGlance(tada,second);
    assert.ok(!(b&&t));
    if(b)bn++;if(t)tn++;
    for(const p of [bro,tada])assert.equal(Q.hearthGlance({...p,visible:false},second),false);
  }
  assert.equal(bn,slot%3===0?0:5);
  assert.equal(tn,slot%3===1?0:7);
}
assert.equal(JSON.stringify([bro,tada]),before);
const second=Array.from({length:900},(_,i)=>100*900+i).find(s=>Q.hearthGlance(bro,s));
assert.ok(Number.isSafeInteger(second));
for(const patch of [{pose:'recline'},{pose:'talk'},{company:'lean'},{amused:true},{outdoor:true},{toward:1},{x:400},{y:500},{id:'cat'}])
  assert.equal(Q.hearthGlance({...bro,...patch},second),false);
assert.equal(Q.hearthGlance(bro,-1),false);
assert.equal(Q.hearthGlance(bro,1.5),false);
for(const p of [bro,tada]){
  const look={palette:['#a58c71','#786149'],v:[0,0,5,0,0],trim:'#eee'};
  const args=[p.id,'sit',look,p.toward,'',false,false,false,'','',0,false,0,false,'',false,false,false,0,false];
  const normal=D.person(...args),glance=D.person(...args,true);
  assert.ok(!normal.includes('data-hearth-look'));
  assert.ok(glance.includes('data-hearth-look'));
  assert.ok(glance.includes('rotate('+10*p.toward+')'));
}
const p=read('presentation.js');
assert.ok(p.includes("scene==='robata'&&winterEvening&&calm"));
assert.ok(p.includes('(!manualScene||liveRoom&&window.SanjoMountain?.indoor())'));
assert.ok(p.includes('!talker()&&!document.hidden&&!reduced.matches&&!p.catWatch'));
assert.ok(p.includes("p.hearthLook&&!speaker?'hearth'"));
assert.ok(p.includes('p.studyReadingAdjust,p.hearthLook,p.hearthCatSide);'));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&read('sw.js').includes(version));
}
