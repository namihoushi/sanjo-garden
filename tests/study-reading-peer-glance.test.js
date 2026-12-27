'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=new Function('module',read('quiet-life.js')+';return module.exports;')({exports:{}});
const h={cursor:110,actors:{'直义':{status:'active',scene:'study',intent:'project',id:'reading',since:106,until:120},'尊氏':{status:'active',scene:'study',intent:'project',id:'jizo',since:102,until:120}}};
const p={id:'tada',visible:true,pose:'read',token:106,x:300,y:390};
const peer={id:'bro',visible:true,pose:'paint',token:102,x:460,y:390};
const before=JSON.stringify({h,p,peer}),times=Array.from({length:127},(_,i)=>99000+i);
const hits=times.filter(t=>Q.studyReadingPeerGlance(h,p,peer,t)===1);
assert.equal(hits.length,2);
for(const t of times){
 const phase=(t+p.token%31)%127,gaze=Q.studyReadingPeerGlance(h,p,peer,t);
 assert.equal(gaze,phase>=88&&phase<90?1:0);
 if(gaze){assert.ok(Q.studyReadingRest(h,p,t));assert.equal(Q.studyReadingAdjust(h,p,t),false);assert.equal(Q.studyReadingWindowLook(h,p,t,{open:true}),0);}
}
const t=hits[0];
for(const patch of [{visible:false},{company:'tea'},{amused:true},{outdoor:true},{catWatch:true},{peerLook:1},{studyCatOffer:true},{studyWindowLook:-1},{studyBookShow:true},{studyPaintShow:'look'},{sleeveCare:true},{token:101},{pose:'write'}])
 assert.equal(Q.studyReadingPeerGlance(h,{...p,...patch},peer,t),0);
for(const patch of [{visible:false},{id:'tada'},{pose:'read'},{token:103},{company:'tea'},{amused:true},{outdoor:true},{x:NaN},{x:200},{x:389},{x:536},{y:436}])
 assert.equal(Q.studyReadingPeerGlance(h,p,{...peer,...patch},t),0);
for(const patch of [{status:'done'},{scene:'veranda'},{intent:'rest'},{id:'sutra'},{since:103},{until:110}])
 assert.equal(Q.studyReadingPeerGlance({...h,actors:{...h.actors,'尊氏':{...h.actors['尊氏'],...patch}}},p,peer,t),0);
for(const state of [{...h,cursor:109},{...h,invitation:{}},{...h,actors:{'直义':h.actors['直义']}},{}])
 assert.equal(Q.studyReadingPeerGlance(state,p,peer,t),0);
assert.equal(Q.studyReadingPeerGlance(h,p,null,t),0);
assert.equal(Q.studyReadingPeerGlance(h,p,peer,NaN),0);
assert.equal(JSON.stringify({h,p,peer}),before);
const w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
for(const dir of [-1,1]){
 const svg=w.SanjoDango.person('tada','read',look,dir,'',false,false,false,'','',0,false,1,false,'',true,false,false,0,false);
 assert.ok(svg.includes('data-peer-look=""'));
 assert.ok(svg.includes('data-study-reading-pause=""'));
 assert.ok(svg.includes('class="dg-breath"><g data-peer-look'));
 assert.ok(!svg.includes('data-study-cat-offer'));
}
const src=read('presentation.js');
assert.ok(src.includes('studyReadingPeerGlance?.(story,p,cast.people.find(q=>q.id!==p.id),quietSecond)'));
assert.ok(src.includes('if(p.studyReadingPause&&!p.studyReadingAdjust&&!p.studyWindowLook&&!p.peerLook)'));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
 const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
 assert.ok(v&&read('sw.js').includes(v));
}
console.log('independent reader peer glance passed');
