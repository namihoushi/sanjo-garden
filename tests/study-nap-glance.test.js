'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js'),K=require('../keepsakes.js');
const source=fs.readFileSync(path.join(__dirname,'../presentation.js'),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
const render=new Function('studyNapSeated','calm','voice','browsing','reduced','s','SanjoLife','window','story','p','cat','quietSecond','observer','sleepyLook','curiousLook','artwork','sharedCat','vacantSeatLook','studyVisitLook','hearthCuff','stretchSmile','teaSleeve','help',
 'const isBrowsing=()=>browsing;\n'+part('    const studyCatLook=','    const greeting=')+
 part('      const studyLook=','      if(soloCat?.observer')+
 '\nreturn p.catWatch;');
const slot=2000000;
function fixture(id){
 const h={cursor:slot,actors:{
 '尊氏':{status:'active',id:'jizo',intent:'project',scene:'study',since:slot-1,until:slot+1},
 '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:slot-1,until:slot+1}},
 garden:{cat:{scene:'study',action:'sleep',changed:slot-1}},
 keepsakes:{nap:{since:slot-1,spot:id==='bro'?'painter':'reader'}}};
 const s={livingHistory:h,away:{}},cast=M.layout('study',s);
 assert.equal(K.seat(h,cast.cat),true);
 return {h,s,p:cast.people.find(p=>p.id===id),peer:cast.people.find(p=>p.id!==id),cat:cast.cat};
}
function call(f,second,options={}){
 const {seated=true,calm=true,voice=null,manual=false,reduced=false,visible=true,festival=false,historical=false,artwork={}}=options;
 return render(seated,calm,voice,manual,{matches:reduced},f.s,{visible:()=>visible},
 {SanjoQuiet:Q,SanjoFestivalPlaying:()=>festival,SanjoHistoricalPlaying:()=>historical},f.h,f.p,f.cat,second,null,false,false,artwork,undefined,false,false,null,null,false,null);
}
for(const id of ['bro','tada']){
 const f=fixture(id),before=JSON.stringify({h:f.h,cat:f.cat}),start=slot*900;
 let hits=0,hit;
 for(let sec=start;sec<start+83;sec++){
  const expected=Q.studyNapObserver(f.h,f.p,f.cat,sec);
  assert.equal(call(f,sec),expected);
  assert.equal(Q.studyNapObserver(f.h,f.peer,f.cat,sec),false);
  if(expected){hits++;hit=sec;}
 }
 assert.equal(hits,10);
 assert.equal(JSON.stringify({h:f.h,cat:f.cat}),before);
 for(const opts of [{seated:false},{calm:false},{voice:'bro'},{manual:true},{reduced:true},{visible:false},{festival:true},{historical:true},{artwork:{[id]:{[f.p.pose]:{expression:true}}}}]){
  assert.equal(call(f,hit,opts),false);
 }
 for(const change of [
  f=>f.h.keepsakes.nap.since--,f=>f.h.garden.cat.action='near',
  f=>f.h.cursor++,f=>f.h.invitation={},f=>f.p.visible=false,
  f=>f.p.company='lean',f=>f.p.token--,f=>f.p.pose='sit',
  f=>f.cat.visible=false,f=>f.cat.x+=200,f=>f.cat.y+=200,
  f=>f.h.actors[id==='bro'?'尊氏':'直义'].until=slot,
  f=>f.h.actors[id==='bro'?'尊氏':'直义'].intent='rest',
  f=>f.s.story={},f=>f.s.storyCaption='story',f=>f.s.away.cat=true]){
  const bad=fixture(id);change(bad);assert.equal(call(bad,hit),false);
 }
 console.log(id,hits,'seconds per cycle');
}
console.log('study nap glance: integration gates and real anchor passed');
