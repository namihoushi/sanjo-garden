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
assert.ok(src.includes('!manualScene&&!document.hidden&&!reduced.matches&&!voice&&!greeting&&!help'));
assert.ok(src.includes("p.studyCatOffer,p.studyBrushRest].join(':')"));
assert.ok(src.includes('p.studyReadingPause,p.studyCatOffer,p.studyBrushRest);'));
assert.ok(src.includes("prop('paper',near,-10)+'<g data-study-brush-rest"));
const html=read('index.html'),sw=read('sw.js');
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const version=html.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&sw.includes(version));
}
console.log('study brush rest passed');
