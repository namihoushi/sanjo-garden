'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const g={period:'morning',weather:{kind:'clear'}},slot=100,ms=slot*900000;
function fixture(){
 const h={cursor:slot,actors:{'直义':{id:'stream',scene:'stream',status:'active',intent:'project',since:slot-1,until:slot+1},
 '尊氏':{id:'stones',scene:'stream',status:'active',intent:'project',since:slot-1,until:slot+1}}};
 const people=M.layout('stream',{livingHistory:h}).people,p=people.find(p=>p.id==='tada');
 return {h,people,p};
}
const x=fixture(),before=JSON.stringify(x);
for(const t of [0,349999,358000,899999])assert.equal(M.streamSecondLook('stream',x.h,g,ms+t,x.p),null);
for(const t of [350000,354000,357999]){
 const cue=M.streamSecondLook('stream',x.h,g,ms+t,x.p);
 assert.deepEqual(cue,{pathLook:12});
 const rendered=x.people.map(p=>p.id==='tada'?{...p,...cue}:p);
 assert.equal(rendered[1].x,x.p.x);assert.equal(rendered[1].y,x.p.y);
 assert.equal(rendered[1].pose,'watch');assert.deepEqual(rendered[0],x.people[0]);
}
assert.equal(JSON.stringify(x),before);
assert.equal(M.streamSecondLook('stream',x.h,{...g,weather:{kind:'cloudy'}},ms+354000,x.p).pathLook,12);
for(const weather of ['rain','snow'])assert.equal(M.streamSecondLook('stream',x.h,{...g,weather:{kind:weather}},ms+354000,x.p),null);
for(const period of ['dusk','night'])assert.equal(M.streamSecondLook('stream',x.h,{...g,period},ms+354000,x.p),null);
assert.equal(M.streamSecondLook('study',x.h,g,ms+354000,x.p),null);
for(const patch of [{id:'listen'},{status:'interrupted'},{intent:'join'},{since:slot},{until:slot},{scene:'study'}]){
 const y=fixture();Object.assign(y.h.actors['直义'],patch);assert.equal(M.streamSecondLook('stream',y.h,g,ms+354000,y.p),null);
}
for(const patch of [{visible:false},{outdoor:false},{company:true},{amused:true},{pose:'talk'},{token:slot},{toward:-1},{pathLook:4},{catWatch:true},{peerLook:true},{peek:true},{bow:true},{gassho:true},{gardenNod:true},{x:NaN}]){
 assert.equal(M.streamSecondLook('stream',x.h,g,ms+354000,{...x.p,...patch}),null);
}
for(const h of [{...x.h,cursor:slot-1},{...x.h,invitation:{}},{}])assert.equal(M.streamSecondLook('stream',h,g,ms+354000,x.p),null);
assert.equal(M.streamSecondLook('stream',x.h,g,ms+354000,x.people[0]),null);
const y=fixture();y.h.actors['尊氏'].scene='study';
const solo=M.layout('stream',{livingHistory:y.h}).people;
assert.equal(solo[0].visible,false);assert.deepEqual(M.streamSecondLook('stream',y.h,g,ms+354000,solo[1]),{pathLook:12});
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const w={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(w,document,{getItem:()=>null});
const args=['tada','watch',{palette:['#777','#555'],v:[0,0,5,0,0],trim:'#555'},1,'',true,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false];
const normal=w.SanjoDango.person(...args),look=w.SanjoDango.person(...args,12);
assert.ok(look.includes('data-path-look=""'));assert.ok(look.includes('rotate(12) scale('));assert.ok(!normal.includes('data-path-look=""'));
assert.equal(w.SanjoDango.person(...args),normal);
const src=read('presentation.js'),html=read('index.html'),sw=read('sw.js');
assert.ok(src.includes('M.streamSecondLook(scene,story,light,simMs(),p)'));
assert.ok(src.includes('p.pathLook?facing*p.pathLook'));assert.ok(src.includes("scene==='shrine'&&p.pose==='watch',p.pathLook"));
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('stream second look: live project, head-only cue and cache integration');
