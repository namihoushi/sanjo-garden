'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const slot=102,ms=slot*900000,g={period:'afternoon',weather:{kind:'rain'}};
for(const peerScene of ['veranda','study']){
 const h={cursor:slot,actors:{'尊氏':{id:'tea',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1},
 '直义':{id:'tea',scene:peerScene,status:'active',intent:'rest',since:slot,until:slot+1}}};
 const people=M.layout('veranda',{livingHistory:h}).people,bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada'),before=JSON.stringify({h,people});
 for(const t of [0,90000,179999,188000,899999])assert.equal(M.teaBowlLook('veranda',h,g,ms+t,bro),null);
 for(const t of [180000,184000,187999]){
  assert.deepEqual(M.teaBowlLook('veranda',h,g,ms+t,bro),{pathLook:-6});
  assert.equal(M.teaBowlLook('veranda',h,g,ms+t,tada),null);
 }
 assert.deepEqual(M.teaBowlLook('veranda',h,g,ms+94000,tada),peerScene==='veranda'?{pathLook:8}:null);
 for(const period of ['morning','noon'])assert.ok(M.teaBowlLook('veranda',h,{...g,period},ms+184000,bro));
 for(const period of ['dusk','night'])assert.equal(M.teaBowlLook('veranda',h,{...g,period},ms+184000,bro),null);
 assert.equal(M.teaBowlLook('study',h,g,ms+184000,bro),null);
 assert.equal(M.teaBowlLook('veranda',h,g,ms+184000,null),null);
 for(const patch of [{id:'rest'},{intent:'join'},{status:'interrupted'},{since:slot-1},{until:slot},{scene:'study'}]){
  const a=h.actors['尊氏'];h.actors['尊氏']={...a,...patch};
  assert.equal(M.teaBowlLook('veranda',h,g,ms+184000,bro),null);h.actors['尊氏']=a;
 }
 for(const patch of [{visible:false},{outdoor:true},{company:'lean'},{amused:true},{pose:'sit'},{token:slot-1},{toward:1},{catWatch:true},{peerLook:1},{sleeveCare:true},{peek:true},{bow:true},{gassho:true},{pathLook:12}]){
  assert.equal(M.teaBowlLook('veranda',h,g,ms+184000,{...bro,...patch}),null);
 }
 h.invitation={};assert.equal(M.teaBowlLook('veranda',h,g,ms+184000,bro),null);delete h.invitation;
 h.cursor--;assert.equal(M.teaBowlLook('veranda',h,g,ms+184000,bro),null);h.cursor++;
 assert.equal(JSON.stringify({h,people}),before);
}
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const D=w.SanjoDango,look={palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'};
const args=['bro','tea',look,-1,'',false,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
const normal=D.person(...args),gaze=D.person(...args,-6);
assert.ok(gaze.includes('data-path-look=""'));
assert.ok(gaze.includes('rotate(-6) scale('));
assert.ok(gaze.includes('scale(-1 1)'));
assert.ok(!normal.includes('data-path-look=""'));
assert.equal(D.person(...args),normal);
const p=read('presentation.js');
assert.ok(p.includes('M.teaBowlLook(scene,story,light,simMs(),p)'));
assert.ok(p.includes('p.pathLook?facing*p.pathLook'));
assert.ok(p.includes('!isBrowsing()&&!document.hidden&&!reduced.matches'));
console.log('tea bro gaze: independent timing, pure projection, both render paths');
