'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const g={period:'morning',weather:{kind:'clear'}};
function fixture(slot){
 const h={cursor:slot,actors:{}};
 for(const who of ['尊氏','直义'])h.actors[who]={id:'pine-watch',scene:'pines',status:'active',intent:'rest',since:slot,until:slot+1};
 const people=M.layout('pines',{livingHistory:h}).people;
 return {h,people,ms:slot*900000};
}
for(const slot of [100,101]){
 const {h,people,ms}=fixture(slot),id=slot%2===0?'tada':'bro',who=id==='tada'?'直义':'尊氏';
 const before=JSON.stringify({h,people});
 for(const elapsed of [0,23999,269999,282000,895999])assert.equal(M.pathPause('pines',h,g,ms+elapsed,people),null);
 for(const elapsed of [270000,272999,273000,275000,279999,280000,281999]){
  const cue=M.pathPause('pines',h,g,ms+elapsed,people);
  const angle=elapsed>=273000&&elapsed<280000?(id==='tada'?14:-10):0;
  assert.deepEqual(cue,{[id]:{pose:'stand',...(angle?{pathLook:angle}:{})}});
  const rendered=people.map(p=>({...p,...cue[p.id]}));
  assert.equal(rendered.find(p=>p.id!==id).pose,'walk');
  assert.equal(rendered.find(p=>p.id===id).x,people.find(p=>p.id===id).x);
 }
 assert.equal(JSON.stringify({h,people}),before);
 for(const weather of ['rain','snow'])assert.equal(M.pathPause('pines',h,{...g,weather:{kind:weather}},ms+275000,people),null);
 assert.equal(M.pathPause('stream',h,g,ms+275000,people),null);
 assert.equal(M.pathPause('pines',h,{...g,period:'night'},ms+275000,people),null);
 for(const patch of [{intent:'join'},{status:'interrupted'},{since:slot-1},{until:slot},{scene:'study'}]){
  const a=h.actors[who];h.actors[who]={...a,...patch};
  assert.equal(M.pathPause('pines',h,g,ms+275000,people),null);h.actors[who]=a;
 }
 h.invitation={};assert.equal(M.pathPause('pines',h,g,ms+275000,people),null);delete h.invitation;
 const solo=people.map(p=>p.id===id?p:{...p,visible:false});
 assert.deepEqual(M.pathPause('pines',h,g,ms+275000,solo),{[id]:{pose:'stand',pathLook:id==='tada'?14:-10}});
 const invisible=people.map(p=>p.id===id?{...p,visible:false}:p);
 assert.equal(M.pathPause('pines',h,g,ms+275000,invisible),null);
}
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
assert.ok(read('presentation.js').includes('M.pathPause(scene,story,light,simMs(),cast.people)'));
// Execute the actual alternate SVG renderer with a minimal document adapter.
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const D=w.SanjoDango,look={palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'};
for(const id of ['bro','tada'])for(const dir of [-1,1]){
 const args=[id,'stand',look,dir,'',true,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
 const normal=D.person(...args),angle=id==='tada'?14:-10;
 const gaze=D.person(...args,angle);
 assert.ok(gaze.includes('data-path-look=""'));
 // The head's mirror (scale) sits inside the rotate, so the signed angle is already on-screen:
 // Tadayoshi's top leans toward his face (looking down), Takauji's away from it (looking up), as in the emaki figure.
 assert.ok(gaze.includes('rotate('+angle+') scale('));
 assert.ok(!normal.includes('data-path-look=""'));
 assert.ok(!gaze.includes('dg-step'));
 assert.equal(D.person(...args),normal);
}
assert.ok(read('presentation.js').includes('p.pathLook?facing*p.pathLook'));
assert.ok(read('presentation.js').includes("scene==='shrine'&&p.pose==='watch',p.pathLook"));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('pine pause: independent stops, untouched peer and state, cache integration');
