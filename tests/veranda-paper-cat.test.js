'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const C=require('../companionship.js'), M=require('../stage-model.js'), Inner=require('../inner-life.js'), Everyday=require('../everyday.js');
const source=fs.readFileSync(path.join(__dirname,'../presentation.js'),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
const render=new Function('scene','s','story','cast','cat','light','simMs','garden','SanjoInner','SanjoEveryday','SanjoLife','window','browsing','reduced','winterReading','smileBeat','calm','talker','studyNapSeated','water',
 'const isBrowsing=()=>browsing;\n'+part('    const paperProps=','    if(dailyProps.lastMarkup')+
 part('    const friend=story?.quiet?.cat;','    const observer=soloCat')+
 '\nreturn {soloCat,verandaPaperClear,cat};');
const g={period:'morning',minutes:481,date:'2026-12-21',weather:{kind:'clear'},season:{name:'冬'}};
function fixture(slot,id,paper){
 const who=id==='bro'?'尊氏':'直义',other=who==='尊氏'?'直义':'尊氏';
 const h={cursor:slot,seed:'test-cat',actors:{
 [who]:{status:'active',id:'rest',scene:'veranda',since:slot,until:slot+1},
 [other]:{status:'active',id:'reading',scene:'study',since:slot,until:slot+1}},
 garden:{cat:{scene:'veranda',action:'near',changed:slot}},quiet:{cat:{id,scene:'veranda',changed:slot}},
 inner:{paper:{scene:'veranda',stage:paper?'dry':'blank'}}};
 const s={livingHistory:h,away:{}},cast=M.layout('veranda',s),p=cast.people.find(p=>p.id===id);
 Object.assign(cast.cat,{x:p.x+56,y:p.y+14});
 return {s,h,cast,slot};
}
const call=(f,{manual=false,reduced=false,voice=null,festival=false,visible=true,calm=true,scene='veranda',routine=false}={})=>render(scene,f.s,f.h,f.cast,f.cast.cat,g,()=>f.slot*900000+79000,()=>g,Inner,
 routine?{veranda:()=>'<g data-airing=""/>'}:Everyday,{visible:()=>visible},{SanjoCompanionship:C,SanjoFestivalPlaying:()=>festival},manual,{matches:reduced},false,false,calm,()=>voice,false);
for(const id of ['bro','tada']){
 let hits=0;
 for(let slot=2000000;slot<2000200;slot++){
  const plain=fixture(slot,id,false),paper=fixture(slot,id,true),before=JSON.stringify(paper.h);
  const a=call(plain),b=call(paper);
  assert.equal(b.verandaPaperClear,true);
  assert.deepEqual(b.soloCat,a.soloCat);
  assert.deepEqual(b.cat,a.cat);
  assert.equal(JSON.stringify(paper.h),before);
  if(a.soloCat)hits++;
  for(const opts of [{manual:true},{reduced:true},{voice:'bro'},{festival:true},{visible:false},{calm:false},{routine:true}]){
   const blocked=call(fixture(slot,id,true),opts);assert.ok(!blocked.soloCat);
   if(opts.routine||opts.visible===false)assert.equal(blocked.verandaPaperClear,false);
  }
  const stale=fixture(slot,id,true);stale.h.quiet.cat.changed--;assert.equal(call(stale).verandaPaperClear,false);
  const sleep=fixture(slot,id,true);sleep.cast.cat.action='sleep';assert.equal(call(sleep).verandaPaperClear,false);
  const two=fixture(slot,id,true);two.cast.people.find(p=>p.id!==id).visible=true;assert.equal(call(two).verandaPaperClear,false);
 }
 assert.ok(hits>0);console.log(id,hits);
}
console.log('paper-only veranda solo cat rendering passed');
