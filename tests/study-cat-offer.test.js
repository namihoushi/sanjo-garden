'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const slot=2000002;
function fixture(token=slot-1,room='veranda'){
 const h={cursor:slot,actors:{
 '尊氏':{status:'active',id:'rest',intent:'rest',scene:room,since:token,until:slot+1},
 '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:token,until:slot+1}},
 garden:{cat:{scene:'study',action:'near',changed:token}},
 quiet:{cat:{id:'tada',scene:'study',changed:token}}};
 const cast=M.layout('study',{livingHistory:h,away:{}}),p=cast.people.find(p=>p.id==='tada'),cat=cast.cat;
 cat.x=p.x+56;cat.y=409;
 return {h,p,cat};
}
let hit;
for(const token of [slot-1,slot-4,slot-2])for(const room of ['study','veranda','stream']){
 const f=fixture(token,room),before=JSON.stringify(f);let count=0;
 for(let t=slot*900;t<slot*900+67;t++){
   const yes=Q.studyCatOffer(f.h,f.p,f.cat,t);
   if(yes){count++;hit=t;assert.ok(Q.studyReadingPause(f.h,f.p,f.cat,t));}
 }
 assert.equal(count,token%6===3?3:0);assert.equal(JSON.stringify(f),before);
}
for(const change of [
 f=>f.cat.visible=false,f=>f.cat.x-=20,f=>f.cat.y--,f=>f.cat.action='sleep',
 f=>f.p.toward=-1,f=>f.p.company='lean',f=>f.h.quiet.cat.id='bro',
 f=>f.h.invitation={},f=>f.h.actors['直义'].until=slot,f=>f.h.cursor++
]){const f=fixture();change(f);assert.equal(Q.studyCatOffer(f.h,f.p,f.cat,hit),false);}
const win={},doc={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(win,doc,{getItem:()=>null});
const look={palette:['#789','#456'],v:[0,0,5,0,0],trim:'#abc'};
const render=(id,dir,pause,offer)=>win.SanjoDango.person(id,'read',look,dir,'',false,false,true,'','',1,false,0,false,'',pause,offer);
for(const id of ['tada','bro'])for(const dir of [-1,1])for(const pause of [false,true]){
 const plain=render(id,dir,pause,false),offered=render(id,dir,pause,true);
 assert.equal(offered.includes('data-study-cat-offer'),id==='tada'&&dir===1&&pause);
 if(id==='tada'&&dir===1&&pause){assert.ok(offered.includes('translate(-24 9)'));assert.ok(offered.includes('cx="56" cy="-10"'));}
 else assert.equal(offered,plain);
}
const src=read('presentation.js'),start=src.indexOf("    else if(p.pose==='read'){"),end=src.indexOf("    else if(p.pose==='paint'",start);
assert.ok(start>=0&&end>start);
const scroll=new Function('p','r','near','arm','prop','hand','if(false){}\n'+src.slice(start,end)+'return r.added.innerHTML;');
const draw=p=>scroll(p,{added:{}},23,(x,y)=>'arm '+x+' '+y,(n,x,y)=>n+' '+x+' '+y,(x,y)=>'hand '+x+' '+y);
assert.ok(draw({pose:'read',studyReadingPause:true,studyCatOffer:true}).includes('arm 48 -9book -12 -36hand -14 -31'));
assert.ok(!draw({pose:'read',studyCatOffer:true}).includes('data-study-cat-offer'));
assert.ok(!draw({pose:'read',studyReadingPause:true,studyCatOffer:true,studyBookShow:true}).includes('data-study-cat-offer'));
assert.ok(src.includes('p.studyCatOffer=!!(p.studyReadingPause&&'));
assert.ok(src.includes('p.studyReadingPause,p.studyCatOffer,p.studyBrushRest'));
assert.ok(src.includes('p.studyReadingPause,p.studyCatOffer,p.studyBrushRest,p.studyWindowLook,p.studyReadingAdjust,p.hearthLook,p.hearthCatSide);'));
console.log('study cat offer: live visitor, rare short beat, no mutation, both rigs, restoration passed');
