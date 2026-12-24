'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
for(const [id,who,token,pose,project] of [['bro','尊氏',102,'paint','jizo'],['tada','直义',104,'write','sutra']]){
  const h={cursor:110,actors:{[who]:{status:'active',scene:'study',intent:'project',id:project,since:token,until:120}}};
  const p={id,visible:true,pose,token,x:300,y:390},before=JSON.stringify({h,p});
  const times=Array.from({length:113},(_,i)=>99000+i).filter(t=>Q.studyBrushRest(h,p,t));
  assert.equal(times.length,5);
  const t=times[0];
  assert.equal(times[4]-t,4);
  assert.equal(Q.studyBrushRest(h,p,t-1),false);
  assert.equal(Q.studyBrushRest(h,p,t+5),false);
  for(const patch of [{visible:false},{catWatch:true},{company:'tea'},{peerLook:1},{pose:'read'},{studyPaintShow:'show'},{token:token+1},{outdoor:true},{amused:true},{sleeveCare:true},{sketchView:'look'},{studyBookShow:true}]){
    assert.equal(Q.studyBrushRest(h,{...p,...patch},t),false);
  }
  for(const patch of [{status:'done'},{scene:'veranda'},{intent:'rest'},{id:'reading'},{until:110},{since:111}]){
    assert.equal(Q.studyBrushRest({...h,actors:{[who]:{...h.actors[who],...patch}}},p,t),false);
  }
  assert.equal(Q.studyBrushRest({...h,cursor:109},p,t),false);
  assert.equal(Q.studyBrushRest({...h,invitation:{}},p,t),false);
  assert.equal(JSON.stringify({h,p}),before);
  for(const dir of [-1,1]){
    const args=[id,pose,look,dir,'',false,false,false,'','',0,false,0,false,'',false,false];
    const a=w.SanjoDango.person(...args,true),b=w.SanjoDango.person(...args,false);
    assert.ok(a.includes('data-study-brush-rest="" transform="translate(0 -12)"'));
    assert.ok(!a.includes('class="dg-pen"'));
    assert.ok(!b.includes('data-study-brush-rest'));
    assert.ok(b.includes('class="dg-pen"'));
  }
}
const src=read('presentation.js');
assert.ok(src.includes('window.SanjoQuiet?.studyBrushRest?.(story,p,quietSecond)'));
assert.ok(src.includes('!isBrowsing()&&!document.hidden&&!reduced.matches&&!voice&&!greeting&&!help'));
assert.ok(src.includes("p.studyCatOffer,p.studyBrushRest")&&/const key=\[[^\n]*p\.studyWindowLook[^\n]*\]\.join/.test(src));
assert.ok(src.includes('p.studyReadingPause,p.studyCatOffer,p.studyBrushRest,p.studyWindowLook,p.studyReadingAdjust,p.hearthLook,p.hearthCatSide);'));
assert.ok(src.includes("prop('paper',near,-10)+'<g data-study-brush-rest"));
const html=read('index.html'),sw=read('sw.js');
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const version=html.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&sw.includes(version));
}
console.log('study brush rest passed');

const bayWindow={};new Function('globalThis',read('study-bay.js'))(bayWindow);
const g={sun:{alt:10},weather:{kind:'clear'},light:{sky:'#eee'}};
const open=bayWindow.SanjoBay.arrange([{id:'tada',zone:'study',pose:'write'}],g);
const closed=bayWindow.SanjoBay.arrange([{id:'tada',zone:'study',pose:'write'}],{...g,weather:{kind:'rain'}});
assert.equal(open.open,true);assert.equal(closed.open,false);
for(const [id,who,token,pose,project] of [['bro','尊氏',102,'paint','jizo'],['tada','直义',104,'write','sutra']]){
  const h={cursor:110,actors:{[who]:{status:'active',scene:'study',intent:'project',id:project,since:token,until:120}}};
  const p={id,visible:true,pose,token,x:300,y:350};
  const before=JSON.stringify({h,p,open});
  const times=Array.from({length:113},(_,i)=>99000+i).filter(t=>Q.studyWindowLook(h,p,t,open)===-1);
  assert.equal(times.length,3);
  assert.equal(times[2]-times[0],2);
  assert.equal(Q.studyWindowLook(h,p,times[0]-1,open),0);
  assert.equal(Q.studyWindowLook(h,p,times[2]+1,open),0);
  for(const t of times){
    assert.equal(Q.studyBrushRest(h,p,t),true);
    assert.equal(Q.studyWindowLook(h,p,t,closed),0);
    assert.equal(Q.studyWindowLook(h,p,t,null),0);
    assert.equal(Q.studyWindowLook(h,{...p,x:168},t,open),0);
    assert.equal(Q.studyWindowLook(h,{...p,catWatch:true},t,open),0);
    assert.equal(Q.studyWindowLook(h,{...p,visible:false},t,open),0);
    assert.equal(Q.studyWindowLook({...h,invitation:{}},p,t,open),0);
  }
  const alternate={...p,token:token+5};
  const h2={...h,actors:{[who]:{...h.actors[who],since:token+5}}};
  assert.equal(Array.from({length:113},(_,i)=>99000+i).filter(t=>Q.studyBrushRest(h2,alternate,t)).length,5);
  assert.equal(Array.from({length:113},(_,i)=>99000+i).filter(t=>Q.studyWindowLook(h2,alternate,t,open)).length,0);
  assert.equal(JSON.stringify({h,p,open}),before);
  for(const dir of [-1,1]){
    const args=[id,pose,look,dir,'',false,false,false,'','',0,false,0,false,'',false,false,true];
    const a=w.SanjoDango.person(...args,-1),b=w.SanjoDango.person(...args,0);
    assert.ok(a.includes('data-study-window-look="" transform="translate(0 -80) rotate(0) scale('+((id==='bro'?-1:1)*-dir)+' 1)"'));
    assert.ok(a.includes('data-study-brush-rest'));
    assert.ok(!a.includes('class="dg-pen"'));
    assert.ok(!b.includes('data-study-window-look'));
    assert.ok(b.includes('data-study-brush-rest'));
  }
}
assert.ok(src.includes('studyBayState=state;'));
assert.ok(src.includes('p.studyWindowLook=p.studyBrushRest?'));
assert.ok(src.includes('studyWindowLook?.(story,p,quietSecond,studyBayState)'));
assert.ok(src.includes(":p.hearthLook?facing*10:p.studyWindowLook?0:"));
assert.ok(src.includes("p.studyWindowLook&&!speaker?'window':"));
assert.ok(src.includes('(p.hearthCatSide||p.studyWindowLook||p.peerLook)!==p.toward'));
console.log('study window glance passed');
