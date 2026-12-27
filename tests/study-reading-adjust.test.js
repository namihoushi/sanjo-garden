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
// Alternate sessions adjust early, then settle the book without resuming reading.
for(const token of [101,106,111,116]){
  const pose={...p,token}, state={...h,cursor:130,actors:{'直义':{...h.actors['直义'],since:token,until:140}}};
  const snapshot=JSON.stringify({state,pose});
  const cycle=Array.from({length:127},(_,i)=>117000+i);
  const early=Math.floor(token/5)%2===1;
  const start=early?85:87;
  let adjustments=0,rests=0;
  for(const second of cycle){
    const phase=(second+token%31)%127;
    const rest=Q.studyReadingRest(state,pose,second),adjust=Q.studyReadingAdjust(state,pose,second);
    assert.equal(rest,phase>=84&&phase<90);
    assert.equal(adjust,phase>=start&&phase<start+3);
    if(rest)rests++;
    if(adjust)adjustments++;
    assert.equal(Q.studyReadingAdjust(state,{...pose,studyCatOffer:true},second),false);
  }
  assert.equal(rests,6);
  assert.equal(adjustments,3);
  assert.equal(JSON.stringify({state,pose}),snapshot);
}
// A longer rest ends with the book settled, not a repeated adjustment or gaze.
for(const token of [121,126,146,151,171,176]){
  const pose={...p,token},state={cursor:180,actors:{'直义':{...h.actors['直义'],since:token,until:190}}};
  const snapshot=JSON.stringify({state,pose});
  for(let second=162000;second<162127;second++){
    const phase=(second+token%31)%127, extended=token%25===21;
    assert.equal(Q.studyReadingRest(state,pose,second),phase>=84&&phase<(extended?93:90));
    if(phase>=90&&phase<93){
      assert.equal(Q.studyReadingAdjust(state,pose,second),false);
      assert.equal(Q.studyReadingWindowLook(state,pose,second,{open:true}),0);
      assert.equal(Q.studyReadingPeerGlance(state,pose,null,second),0);
      assert.equal(Q.studyReadingRest({...state,invitation:{}},pose,second),false);
      assert.equal(Q.studyReadingRest(state,{...pose,company:'tea'},second),false);
      assert.equal(Q.studyReadingRest(state,{...pose,catWatch:true},second),false);
    }
  }
  assert.equal(JSON.stringify({state,pose}),snapshot);
}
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
assert.ok(src.includes('p.catNapShape,p.studyReadingAdjust,p.hearthLook,'));
assert.ok(src.includes('p.studyWindowLook,p.studyReadingAdjust,p.hearthLook,'));
assert.ok(src.includes('data-study-reading-adjust="" transform="rotate('));
// Exercise the production scroll read branch with its rendering primitives stubbed.
const start=src.indexOf("    else if(p.pose==='read'){"),end=src.indexOf("    else if(p.pose==='paint'",start);
assert.ok(start>=0&&end>start);
const scroll=new Function('p','r','near','arm','prop','hand','if(false){}\n'+src.slice(start,end)+'return r.added.innerHTML;');
for(const near of [-23,23]){
  const draw=p=>scroll(p,{added:{}},near,(x,y)=>'arm '+x+' '+y,(n,x,y)=>n+' '+x+' '+y,(x,y)=>'hand '+x+' '+y);
  const flags={pose:'read',studyReadingPause:true,studyReadingAdjust:true};
  const svg=draw(flags);
  assert.ok(svg.includes('data-study-reading-adjust="" transform="rotate('+(near>0?-6:6)+' '+near+' -31)"'));
  assert.ok(svg.includes('arm '+near+' -31'));
  assert.ok(!draw({...flags,studyReadingAdjust:false}).includes('data-study-reading-adjust'));
  assert.ok(!draw({...flags,studyCatOffer:true}).includes('data-study-reading-adjust'));
  assert.ok(!draw({...flags,studyBookShow:true}).includes('data-study-reading-adjust'));
}
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent reading adjustment passed');
