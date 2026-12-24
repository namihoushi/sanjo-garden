'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js'),K=require('../keepsakes.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const slot=2000002;
function fixture(token=slot-1){
 const h={cursor:slot,actors:{
 '尊氏':{status:'active',id:'jizo',intent:'project',scene:'study',since:token,until:slot+1},
 '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:token,until:slot+1}},
 garden:{cat:{scene:'study',action:'sleep',changed:slot-1}},
 keepsakes:{nap:{since:slot-1,spot:'reader'}}};
 const cast=M.layout('study',{livingHistory:h,away:{}});
 assert.equal(K.seat(h,cast.cat),true);
 return {h,p:cast.people.find(p=>p.id==='tada'),peer:cast.people.find(p=>p.id==='bro'),cat:cast.cat};
}
const f=fixture(), before=JSON.stringify(f);
let hit,count=0;
for(let t=slot*900;t<slot*900+83;t++){
 const expected=Q.studyNapObserver(f.h,f.p,f.cat,t);
 assert.equal(Q.studyReadingPause(f.h,f.p,f.cat,t),expected);
 assert.equal(Q.studyReadingPause(f.h,f.peer,f.cat,t),false);
 if(expected){hit=t;count++;}
}
assert.equal(count,10);
assert.equal(JSON.stringify(f),before);
for(const change of [
 x=>x.h.actors['直义'].id='sutra',x=>x.h.invitation={},x=>x.cat.visible=false,
 x=>x.cat.action='near',x=>x.cat.x+=200,x=>x.p.company='lean',
 x=>x.h.cursor++,x=>x.h.keepsakes.nap.spot='painter',
 x=>x.h.actors['直义'].until=slot,x=>x.p.pose='write'
]){const x=fixture();change(x);assert.equal(Q.studyReadingPause(x.h,x.p,x.cat,hit),false);}
const other=fixture(slot-2);
assert.equal(Q.studyReadingPause(other.h,other.p,other.cat,hit),false);
const win={},doc={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(win,doc,{getItem:()=>null});
const look={palette:['#789','#456'],v:[0,0,5,0,0],trim:'#abc'};
for(const id of ['bro','tada'])for(const pose of ['read','paint','write'])for(const dir of [-1,1]){
 const args=[id,pose,look,dir,'',false,false,true,'','',1,false,0,false,''];
 const plain=win.SanjoDango.person(...args),paused=win.SanjoDango.person(...args,true);
 assert.equal(paused.includes('data-study-reading-pause'),id==='tada'&&pose==='read');
 if(id==='tada'&&pose==='read')assert.ok(paused.includes('transform="translate(0 9)"'));else assert.equal(paused,plain);
 assert.equal(win.SanjoDango.person(...args,false),plain);
}
const src=read('presentation.js');
const start=src.indexOf("    else if(p.pose==='read'){"),end=src.indexOf("    else if(p.pose==='paint'",start);
assert.ok(start>=0&&end>start);
const scroll=new Function('p','r','near','arm','prop','hand','if(false){}\n'+src.slice(start,end)+'return r.added.innerHTML;');
const render=p=>scroll(p,{added:{}},23,(x,y)=>'arm '+x+' '+y,(n,x,y)=>n+' '+x+' '+y,(x,y)=>'hand '+x+' '+y);
assert.ok(render({pose:'read',studyReadingPause:true}).includes('book 23 -36'));
assert.ok(render({pose:'read',studyReadingPause:true}).includes('data-study-reading-pause'));
assert.ok(!render({pose:'read'}).includes('data-study-reading-pause'));
assert.ok(!render({pose:'read',studyReadingPause:true,studyBookShow:true}).includes('data-study-reading-pause'));
for(const s of ['studyLook&&p.catWatch&&!document.hidden','!p.studyBookShow&&!p.studyPaintShow','studyReadingPause?.(story,p,cat,quietSecond)','p.studyPaintShow,p.studyCatCurious,p.studyReadingPause,p.studyCatOffer,p.studyBrushRest','p.studyPaintShow,p.studyReadingPause,p.studyCatOffer,p.studyBrushRest,p.studyWindowLook,p.studyReadingAdjust,p.hearthLook,p.hearthCatSide);'])assert.ok(src.includes(s),s);
for(const [,url] of read('index.html').matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(read('sw.js').includes("'"+url+"'"),url);
console.log('reader pause: live anchor, independent choice, both renderers and restoration passed');
