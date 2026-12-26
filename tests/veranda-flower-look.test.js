'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const g={period:'afternoon',weather:{kind:'clear'}};
const slot=101,ms=slot*900000;
function fixture(peerScene='veranda'){
 const h={cursor:slot,actors:{
  '直义':{id:'flowers',scene:'veranda',status:'active',intent:'project',since:slot-1,until:slot+1},
  '尊氏':{id:'tea',scene:peerScene,status:'active',intent:'rest',since:slot,until:slot+1}
 }};
 return {h,people:M.layout('veranda',{livingHistory:h}).people};
}
for(const peerScene of ['veranda','study']){
 const {h,people}=fixture(peerScene),before=JSON.stringify({h,people});
 for(const t of [0,329999,338000,899999])assert.equal(M.flowerLook('veranda',h,g,ms+t,people),null);
 for(const t of [330000,334000,337999]){
  const cue=M.flowerLook('veranda',h,g,ms+t,people);
  assert.deepEqual(cue,{tada:{pathLook:12}});
  const rendered=people.map(p=>({...p,...cue[p.id]}));
  assert.deepEqual(rendered[0],people[0]);
  assert.deepEqual(rendered[1],{...people[1],pathLook:12});
 }
 assert.equal(JSON.stringify({h,people}),before);
 for(const period of ['morning','noon'])assert.ok(M.flowerLook('veranda',h,{...g,period},ms+334000,people));
 for(const weather of ['rain','snow'])assert.equal(M.flowerLook('veranda',h,{...g,weather:{kind:weather}},ms+334000,people),null);
 assert.ok(M.flowerLook('veranda',h,{...g,weather:{kind:'cloudy'}},ms+334000,people));
 assert.equal(M.flowerLook('veranda',h,{...g,period:'night'},ms+334000,people),null);
 assert.equal(M.flowerLook('study',h,g,ms+334000,people),null);
 for(const patch of [{id:'look'},{intent:'join'},{status:'interrupted'},{since:slot},{until:slot},{scene:'study'}]){
  const a=h.actors['直义'];h.actors['直义']={...a,...patch};
  assert.equal(M.flowerLook('veranda',h,g,ms+334000,people),null);h.actors['直义']=a;
 }
 for(const patch of [{visible:false},{company:'lean'},{amused:true},{pose:'sit'},{token:slot},{toward:-1}]){
  const altered=people.map(p=>p.id==='tada'?{...p,...patch}:p);
  assert.equal(M.flowerLook('veranda',h,g,ms+334000,altered),null);
 }
 h.invitation={};assert.equal(M.flowerLook('veranda',h,g,ms+334000,people),null);delete h.invitation;
 h.cursor--;assert.equal(M.flowerLook('veranda',h,g,ms+334000,people),null);
}
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const D=w.SanjoDango,look={palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'};
const args=['tada','flowers',look,1,'',true,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
const normal=D.person(...args),gaze=D.person(...args,12);
assert.ok(gaze.includes('data-path-look=""'));
assert.ok(gaze.includes('rotate(12) scale('));
assert.ok(!normal.includes('data-path-look=""'));
assert.equal(D.person(...args),normal);
const p=read('presentation.js');
assert.ok(p.includes('M.flowerLook(scene,story,light,simMs(),cast.people)'));
assert.ok(p.includes('p.pathLook?facing*p.pathLook'));
assert.ok(p.includes('!shootWatch&&!sketchView&&!pawBeat&&!soloCat&&!smileBeat'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('flower look: independent second-slot gaze, unchanged peer and save, both render paths');
