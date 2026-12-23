'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
for(const dir of [-1,1]){
  const draw=(id,pose,rest,windowLook=0,show='')=>w.SanjoDango.person(id,pose,look,dir,'',false,false,false,'','',0,false,0,false,show,false,false,rest,windowLook);
  const inspect=draw('bro','paint',true);
  assert.ok(inspect.includes('data-study-paint-inspect=""'));
  assert.ok(inspect.includes('class="dg-breath"><g data-study-paint-inspect=""'));
  assert.ok(inspect.includes('rotate(12)'));
  assert.ok(inspect.includes('data-study-brush-rest'));
  assert.ok(!inspect.includes('class="dg-pen"'));
  for(const svg of [draw('bro','paint',false),draw('bro','paint',true,-1),draw('tada','write',true),draw('bro','paint',true,0,'show')])assert.ok(!svg.includes('data-study-paint-inspect'));
  assert.ok(draw('bro','paint',false).includes('class="dg-pen"'));
  assert.ok(draw('bro','paint',true,-1).includes('data-study-window-look'));
}
const p=read('presentation.js');
assert.ok(p.includes("p.studyWindowLook&&!speaker?'window':p.peerLook&&!speaker?'peer':p.id==='bro'&&p.pose==='paint'&&p.studyBrushRest&&!speaker?'inspect'"));
assert.ok(p.includes("p.studyWindowLook?0:p.peerLook?facing*4:p.id==='bro'&&p.pose==='paint'&&p.studyBrushRest?facing*18:"));
assert.ok(p.includes("p.studyBrushRest,p.catWatchEar,p.studyWindowLook"));
for(const n of ['dango.js','presentation.js']){
  const v=read('index.html').match(new RegExp(n.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent painting inspection passed');
