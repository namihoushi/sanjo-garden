'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
const h={cursor:110,actors:{'直义':{status:'active',scene:'study',intent:'project',id:'reading',since:101,until:120}}};
const p={id:'tada',visible:true,pose:'read',token:101,x:300,y:390};
const before=JSON.stringify({h,p});
const times=Array.from({length:127},(_,i)=>99000+i).filter(t=>Q.studyReadingRest(h,p,t));
assert.equal(times.length,6);
const t=times[0];
assert.equal(times[5]-t,5);
assert.equal(Q.studyReadingRest(h,p,t-1),false);
assert.equal(Q.studyReadingRest(h,p,t+6),false);
for(const patch of [{visible:false},{id:'bro'},{pose:'write'},{token:102},{catWatch:true},{company:'tea'},{peerLook:1},{outdoor:true},{amused:true},{sleeveCare:true},{sketchView:'look'},{studyBookShow:true},{studyPaintShow:'look'},{x:NaN}]){
  assert.equal(Q.studyReadingRest(h,{...p,...patch},t),false);
}
for(const patch of [{status:'done'},{scene:'veranda'},{intent:'rest'},{id:'sutra'},{until:110},{since:106}]){
  assert.equal(Q.studyReadingRest({...h,actors:{'直义':{...h.actors['直义'],...patch}}},p,t),false);
}
assert.equal(Q.studyReadingRest({...h,cursor:109},p,t),false);
assert.equal(Q.studyReadingRest({...h,invitation:{}},p,t),false);
assert.equal(Q.studyReadingRest({},p,t),false);
assert.equal(Q.studyReadingRest(h,p,NaN),false);
assert.equal(JSON.stringify({h,p}),before);
for(const dir of [-1,1]){
  const args=['tada','read',look,dir,'',false,false,false,'','',0,false,0,false,''];
  const a=w.SanjoDango.person(...args,true,false),b=w.SanjoDango.person(...args,false,false);
  assert.ok(a.includes('data-study-reading-pause="" transform="translate(0 9)"'));
  assert.ok(!a.includes('data-study-cat-offer'));
  assert.ok(!b.includes('data-study-reading-pause'));
  assert.ok(!w.SanjoDango.person(...args,true,true).includes('data-study-cat-offer'));
}
const catArgs=['tada','read',look,1,'',false,false,true,'','',1,false,0,false,''];
assert.ok(w.SanjoDango.person(...catArgs,true,true).includes('data-study-cat-offer'));
const src=read('presentation.js');
assert.ok(src.includes('studyReadingRest?.(story,p,quietSecond)'));
assert.ok(src.indexOf('p.studyCatOffer=!!')<src.indexOf('studyReadingRest?.(story,p,quietSecond)'));
assert.ok(src.includes("p.studyReadingPause?-31:-42"));
assert.ok(src.includes('p.studyReadingPause,p.studyCatOffer'));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent reading rest passed');
