'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const h={cursor:110,actors:{'直义':{status:'active',scene:'study',intent:'project',id:'reading',since:101,until:120}}};
const p={id:'tada',visible:true,pose:'read',token:101,x:300,y:390};
const bay={open:true},before=JSON.stringify({h,p,bay});
const times=Array.from({length:127},(_,i)=>99000+i);
const lookTimes=times.filter(t=>Q.studyReadingWindowLook(h,p,t,bay)===-1);
assert.equal(lookTimes.length,2);
const t=lookTimes[0];
for(const s of times){
  const gaze=Q.studyReadingWindowLook(h,p,s,bay);
  const phase=(s+101%31)%127;
  assert.equal(gaze,phase>=85&&phase<87?-1:0);
  if(gaze){assert.equal(Q.studyReadingRest(h,p,s),true);assert.equal(Q.studyReadingAdjust(h,p,s),false);}
  assert.equal(Q.studyReadingWindowLook(h,p,s,{open:false}),0);
  assert.equal(Q.studyReadingWindowLook(h,p,s,null),0);
}
for(const patch of [{visible:false},{id:'bro'},{pose:'write'},{token:102},{catWatch:true},{company:'tea'},{peerLook:1},{outdoor:true},{amused:true},{sleeveCare:true},{sketchView:'look'},{studyBookShow:true},{studyPaintShow:'look'},{studyCatOffer:true},{x:168},{x:NaN}]){
  assert.equal(Q.studyReadingWindowLook(h,{...p,...patch},t,bay),0);
}
for(const patch of [{status:'done'},{scene:'veranda'},{intent:'rest'},{id:'sutra'},{until:110},{since:106}]){
  assert.equal(Q.studyReadingWindowLook({...h,actors:{'直义':{...h.actors['直义'],...patch}}},p,t,bay),0);
}
assert.equal(Q.studyReadingWindowLook({...h,cursor:109},p,t,bay),0);
assert.equal(Q.studyReadingWindowLook({...h,invitation:{}},p,t,bay),0);
assert.equal(Q.studyReadingWindowLook({},p,t,bay),0);
assert.equal(Q.studyReadingWindowLook(h,p,NaN,bay),0);
const odd={...h,actors:{'直义':{...h.actors['直义'],since:106}}};
for(const s of times)assert.equal(Q.studyReadingWindowLook(odd,{...p,token:106},s,bay),0);
assert.equal(JSON.stringify({h,p,bay}),before);
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
for(const dir of [-1,1]){
  const args=['tada','read',look,dir,'',false,false,false,'','',0,false,0,false,'',true,false,false];
  const a=w.SanjoDango.person(...args,-1,false),b=w.SanjoDango.person(...args,0,false);
  assert.ok(a.includes('data-study-window-look=""'));
  assert.ok(a.includes('data-study-reading-pause=""'));
  assert.ok(!a.includes('data-study-cat-offer'));
  assert.ok(!b.includes('data-study-window-look'));
  assert.ok(b.includes('data-study-reading-pause=""'));
}
const src=read('presentation.js');
assert.ok(src.includes('studyReadingWindowLook?.(story,p,quietSecond,studyBayState)'));
assert.ok(src.includes('if(p.studyReadingPause&&!p.studyReadingAdjust)'));
assert.ok(src.includes('if(p.studyBrushRest)p.studyWindowLook='));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent reading window passed');
