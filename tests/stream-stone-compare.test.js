'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const slot=100,ms=slot*900000,g={period:'morning',weather:{kind:'clear'}};
function fixture(){
 const h={cursor:slot,actors:{'尊氏':{id:'stones',scene:'stream',status:'active',intent:'project',since:slot-1,until:slot+1},
 '直义':{id:'stream',scene:'stream',status:'active',intent:'project',since:slot-1,until:slot+1}}};
 const people=M.layout('stream',{livingHistory:h}).people;
 return {h,people,p:people[0]};
}
const x=fixture(),before=JSON.stringify(x);
for(const elapsed of [0,419999,428000,899999])assert.equal(M.streamStoneCompare('stream',x.h,g,ms+elapsed,x.p),null);
for(const elapsed of [420000,424000,427999]){
 const cue=M.streamStoneCompare('stream',x.h,g,ms+elapsed,x.p);
 assert.deepEqual(cue,{pathLook:24});
 const rendered={...x.p,...cue};
 assert.equal(rendered.x,x.p.x);assert.equal(rendered.y,x.p.y);assert.equal(rendered.pose,'gather');
 assert.equal(M.streamSecondLook('stream',x.h,g,ms+elapsed,x.people[1]),null);
}
assert.deepEqual(M.streamSecondLook('stream',x.h,g,ms+354000,x.people[1]),{pathLook:12});
assert.equal(M.streamStoneCompare('stream',x.h,g,ms+354000,x.p),null);
assert.equal(JSON.stringify(x),before);
assert.deepEqual(M.streamStoneCompare('stream',x.h,{...g,weather:{kind:'cloudy'}},ms+424000,x.p),{pathLook:24});
for(const weather of ['rain','snow'])assert.equal(M.streamStoneCompare('stream',x.h,{...g,weather:{kind:weather}},ms+424000,x.p),null);
for(const period of ['dusk','night'])assert.equal(M.streamStoneCompare('stream',x.h,{...g,period},ms+424000,x.p),null);
assert.equal(M.streamStoneCompare('study',x.h,g,ms+424000,x.p),null);
for(const patch of [{id:'listen'},{status:'interrupted'},{intent:'join'},{since:slot},{since:slot-2},{until:slot},{scene:'study'}]){
 const y=fixture();Object.assign(y.h.actors['尊氏'],patch);assert.equal(M.streamStoneCompare('stream',y.h,g,ms+424000,y.p),null);
}
for(const patch of [{visible:false},{outdoor:false},{company:true},{amused:true},{pose:'watch'},{token:slot},{toward:1},{pathLook:4},{catWatch:true},{peerLook:true},{peek:true},{bow:true},{gassho:true},{gardenNod:true},{x:NaN}]){
 assert.equal(M.streamStoneCompare('stream',x.h,g,ms+424000,{...x.p,...patch}),null);
}
for(const h of [{...x.h,cursor:slot-1},{...x.h,invitation:{}},{}])assert.equal(M.streamStoneCompare('stream',h,g,ms+424000,x.p),null);
assert.equal(M.streamStoneCompare('stream',x.h,g,ms+424000,x.people[1]),null);
const y=fixture();y.h.actors['直义'].scene='study';
const solo=M.layout('stream',{livingHistory:y.h}).people;
assert.equal(solo[1].visible,false);assert.deepEqual(M.streamStoneCompare('stream',y.h,g,ms+424000,solo[0]),{pathLook:24});
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const args=['bro','gather',{palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'},-1,'',true,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
const normal=w.SanjoDango.person(...args),look=w.SanjoDango.person(...args,24);
assert.ok(look.includes('data-path-look=""'));assert.ok(look.includes('rotate(24) scale('));assert.ok(!normal.includes('data-path-look=""'));
assert.equal(w.SanjoDango.person(...args),normal);
const src=read('presentation.js'),html=read('index.html'),sw=read('sw.js');
assert.ok(src.includes('M.streamSecondLook(scene,story,light,simMs(),p)||M.streamStoneCompare(scene,story,light,simMs(),p)'));
assert.ok(src.includes('p.pathLook?facing*p.pathLook'));assert.ok(src.includes("scene==='shrine'&&p.pose==='watch',p.pathLook"));
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('stream stone compare: live project, independent gaze, cache integration');
