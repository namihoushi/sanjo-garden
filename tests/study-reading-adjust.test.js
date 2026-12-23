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
const times=Array.from({length:127},(_,i)=>99000+i);
const adjusted=times.filter(t=>Q.studyReadingAdjust(h,p,t));
assert.equal(adjusted.length,3);
for(const t of times)assert.equal(Q.studyReadingAdjust(h,p,t),Q.studyReadingRest(h,p,t)&&((t+101%31)%127>=87));
const t=adjusted[0];
for(const patch of [{studyCatOffer:true},{catWatch:true},{studyBookShow:true},{studyPaintShow:'look'},{peerLook:1},{visible:false},{token:102},{pose:'write'}])assert.equal(Q.studyReadingAdjust(h,{...p,...patch},t),false);
assert.equal(Q.studyReadingAdjust({...h,cursor:109},p,t),false);
assert.equal(Q.studyReadingAdjust({...h,invitation:{}},p,t),false);
assert.equal(JSON.stringify({h,p}),before);
for(const dir of [-1,1]){
  const args=['tada','read',look,dir,'',false,false,false,'','',0,false,0,false,''];
  const render=(pause,offer,adjust)=>w.SanjoDango.person(...args,pause,offer,false,0,adjust);
  assert.ok(render(true,false,true).includes('data-study-reading-adjust="" transform="rotate(-6 -25 -25)"'));
  assert.ok(!render(true,false,false).includes('data-study-reading-adjust'));
  assert.ok(!render(false,false,true).includes('data-study-reading-adjust'));
  assert.ok(!render(true,true,true).includes('data-study-reading-adjust'));
}
const src=read('presentation.js');
assert.ok(src.includes('p.studyReadingAdjust=false;'));
assert.ok(src.includes('p.studyReadingPause&&!!window.SanjoQuiet?.studyReadingAdjust?.(story,p,quietSecond)'));
assert.ok(src.includes('p.catNapShape,p.studyReadingAdjust].join'));
assert.ok(src.includes('p.studyWindowLook,p.studyReadingAdjust);'));
assert.ok(src.includes('data-study-reading-adjust="" transform="rotate('));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent reading adjustment passed');
