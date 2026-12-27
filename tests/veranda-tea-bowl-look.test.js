'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const slot=102,ms=slot*900000,g={period:'afternoon',weather:{kind:'clear'}};
for(const peerScene of ['veranda','study']){
 const h={cursor:slot,actors:{'直义':{id:'tea',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1},
 '尊氏':{id:'tea',scene:peerScene,status:'active',intent:'rest',since:slot,until:slot+1}}};
 const people=M.layout('veranda',{livingHistory:h}).people,p=people.find(p=>p.id==='tada'),before=JSON.stringify({h,people});
 for(const t of [0,89999,98000,899999])assert.equal(M.teaBowlLook('veranda',h,g,ms+t,p),null);
 for(const t of [90000,94000,97999]){
  assert.deepEqual(M.teaBowlLook('veranda',h,g,ms+t,p),{pathLook:8});
  assert.equal(M.teaBowlLook('veranda',h,g,ms+t,people[0]),null);
 }
 for(const period of ['morning','noon'])assert.ok(M.teaBowlLook('veranda',h,{...g,period},ms+94000,p));
 for(const period of ['dusk','night'])assert.equal(M.teaBowlLook('veranda',h,{...g,period},ms+94000,p),null);
 assert.equal(M.teaBowlLook('study',h,g,ms+94000,p),null);
 for(const patch of [{id:'rest'},{intent:'join'},{status:'interrupted'},{since:slot-1},{until:slot},{scene:'study'}]){
  const a=h.actors['直义'];h.actors['直义']={...a,...patch};
  assert.equal(M.teaBowlLook('veranda',h,g,ms+94000,p),null);h.actors['直义']=a;
 }
 for(const patch of [{visible:false},{outdoor:true},{company:'lean'},{amused:true},{pose:'sit'},{token:slot-1},{toward:-1},{catWatch:true},{peerLook:1},{sleeveCare:true},{peek:true},{bow:true},{gassho:true},{pathLook:12}]){
  assert.equal(M.teaBowlLook('veranda',h,g,ms+94000,{...p,...patch}),null);
 }
 h.invitation={};assert.equal(M.teaBowlLook('veranda',h,g,ms+94000,p),null);delete h.invitation;
 h.cursor--;assert.equal(M.teaBowlLook('veranda',h,g,ms+94000,p),null);h.cursor++;
 assert.equal(JSON.stringify({h,people}),before);
}
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const D=w.SanjoDango,look={palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'};
const args=['tada','tea',look,1,'',false,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
const normal=D.person(...args),gaze=D.person(...args,8);
assert.ok(gaze.includes('data-path-look=""'));
assert.ok(gaze.includes('rotate(8) scale('));
assert.ok(!normal.includes('data-path-look=""'));
assert.equal(D.person(...args),normal);
const p=read('presentation.js');
assert.ok(p.includes('M.teaBowlLook(scene,story,light,simMs(),p)'));
assert.ok(p.includes('p.pathLook?facing*p.pathLook'));
assert.ok(p.includes('!isBrowsing()&&!document.hidden&&!reduced.matches'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('tea bowl look: ordinary tea, no peer or save changes, both render paths');
