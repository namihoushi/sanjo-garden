'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
const h={cursor:110,actors:{'尊氏':{status:'active',scene:'study',intent:'project',id:'jizo',since:107,until:120},'直义':{status:'active',scene:'study',intent:'project',id:'sutra',since:109,until:120}}};
const bro={id:'bro',visible:true,pose:'paint',token:107,x:437,y:348,toward:-1};
const tada={id:'tada',visible:true,pose:'write',token:109,x:281,y:353,toward:1};
const before=JSON.stringify({h,bro,tada});
for(const [p,peer,side,other] of [[bro,tada,-1,'直义'],[tada,bro,1,'尊氏']]){
  const times=Array.from({length:113},(_,i)=>99000+i);
  const selected=times.filter(t=>Q.studyPeerGlance(h,p,peer,t)===side);
  assert.equal(selected.length,3);
  assert.equal(selected[2]-selected[0],2);
  const t=selected[0];
  assert.equal(Q.studyPeerGlance(h,p,peer,t-1),0);
  assert.equal(Q.studyPeerGlance(h,p,peer,t+3),0);
  for(const n of times)if(Q.studyPeerGlance(h,p,peer,n))assert.ok(Q.studyBrushRest(h,p,n));
  for(const patch of [{studyWindowLook:-1},{catWatch:true},{studyPaintShow:'show'},{peerLook:1},{visible:false},{token:p.token+1}])
    assert.equal(Q.studyPeerGlance(h,{...p,...patch},peer,t),0);
  for(const patch of [{visible:false},{company:'tea'},{pose:'sit'},{outdoor:true},{token:peer.token-1},{x:p.x},{y:p.y+46},{x:p.x-side*156}])
    assert.equal(Q.studyPeerGlance(h,p,{...peer,...patch},t),0);
  for(const patch of [{scene:'veranda'},{until:110},{status:'done'},{intent:'rest'}])
    assert.equal(Q.studyPeerGlance({...h,actors:{...h.actors,[other]:{...h.actors[other],...patch}}},p,peer,t),0);
  assert.equal(Q.studyPeerGlance({...h,invitation:{}},p,peer,t),0);
  assert.equal(Q.studyPeerGlance({},p,peer,t),0);
  const render=(peerLook,rest,win=0)=>w.SanjoDango.person(p.id,p.pose,look,p.toward,'',false,false,false,'','',0,false,peerLook,false,'',false,false,rest,win);
  const svg=render(side,true);
  assert.ok(svg.includes('data-peer-look=""'));
  assert.ok(svg.includes('class="dg-breath"><g data-peer-look=""'));
  assert.ok(svg.includes('data-study-brush-rest=""'));
  assert.ok(!svg.includes('data-study-paint-inspect'));
  assert.ok(!svg.includes('class="dg-pen"'));
  assert.ok(!render(0,true).includes('data-peer-look'));
  assert.ok(render(0,false).includes('class="dg-pen"'));
}
const reader={...tada,pose:'read'};
const reading={...h,actors:{...h.actors,'直义':{...h.actors['直义'],id:'reading'}}};
assert.equal(Array.from({length:113},(_,i)=>99000+i).filter(t=>Q.studyPeerGlance(reading,bro,reader,t)).length,3);
assert.equal(JSON.stringify({h,bro,tada}),before);
const src=read('presentation.js');
assert.ok(src.includes("if(p.studyBrushRest&&!p.studyWindowLook&&!p.peerLook)"));
assert.ok(src.includes("p.peerLook=window.SanjoQuiet?.studyPeerGlance?."));
assert.ok(src.includes("p.studyWindowLook&&!speaker?'window':p.peerLook&&!speaker?'peer':"));
const tiltSource=require('./source-shape').statement(src,'const tilt=p.hearthCatSide');
const tiltOf=new Function('p','facing',tiltSource+'return tilt;');
for(const f of [-1,1]){
  assert.equal(tiltOf({hearthLook:true,studyWindowLook:-1},f),f*10);
  assert.equal(tiltOf({studyWindowLook:-1,peerLook:1},f),0);
  assert.equal(tiltOf({peerLook:1},f),f*4);
  assert.equal(tiltOf({pathLook:14},f),f*14);
  assert.equal(tiltOf({pathLook:-10},f),f*-10);
}
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('study peer glance passed');
