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
for(let slot=100;slot<108;slot++){
 let bn=0,tn=0;
 for(let second=slot*900;second<slot*900+113;second++){
  const b=Q.hearthWarm(bro,second),t=Q.hearthWarm(tada,second);
  assert.ok(!(b&&t));
  assert.ok(!(b||t)||(!Q.hearthGlance(bro,second)&&!Q.hearthGlance(tada,second)));
  if(b)bn++;if(t)tn++;
 }
 assert.equal(bn,slot%4===1?6:0);assert.equal(tn,slot%4===3?8:0);
}
assert.equal(JSON.stringify([bro,tada]),before);
const second=Array.from({length:113},(_,i)=>101*900+i).find(s=>Q.hearthWarm(bro,s));
assert.ok(Number.isSafeInteger(second));
for(const patch of [{visible:false},{pose:'recline'},{pose:'talk'},{company:'lean'},{amused:true},{outdoor:true},{toward:1},{x:400},{y:500},{id:'cat'}])
 assert.equal(Q.hearthWarm({...bro,...patch},second),false);
assert.equal(Q.hearthWarm(bro,-1),false);assert.equal(Q.hearthWarm(bro,1.5),false);
for(const p of [bro,tada]){
 const look={palette:['#a58c71','#786149'],v:[0,0,5,0,0],trim:'#eee'};
 const normal=D.person(p.id,'sit',look,p.toward),warm=D.person(p.id,'hearth-warm',look,p.toward);
 assert.ok(!normal.includes('data-hearth-warm'));assert.ok(warm.includes('data-hearth-warm'));
 assert.ok(warm.includes('cx="62" cy="-32"'));assert.ok(warm.includes('scale('+p.toward+' 1)'));
 assert.equal(D.person(p.id,'sit',look,p.toward),normal);
}
const p=read('presentation.js');
assert.ok(p.includes("p.hearthWarm=!!(scene==='robata'&&winterEvening&&calm"));
assert.ok(p.includes("!p.sleeveCare&&!p.peek&&!p.bow&&!p.gassho"));
assert.ok(p.includes("!talker()&&!document.hidden&&!reduced.matches&&!p.catWatch&&!p.hearthLook"));
assert.ok(p.includes("['body','expression','sleeve','hands','prop'].some"));
assert.ok(p.includes("p.hearthWarm?'hearth-warm':p.pose"));
assert.ok(p.includes("reach||p.hearthWarm?'0':'1'"));
assert.ok(p.includes("arm(near*2,-38)"));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}
