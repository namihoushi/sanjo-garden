'use strict';
// The astronomical dusk boundary is not necessarily a life-slot boundary.
const assert=require('node:assert/strict');
const M=require('../mountain-model.js'), Stage=require('../stage-model.js');
const Env=require('../env.js'), {rohi,lampPlan}=require('../map-light.js');
let n=0;
const ok=(v,m)=>{assert.ok(v,m);n++;};
const start=Date.parse('2026-12-12T15:00:00+09:00');
let dusk;
for(let t=start;t<start+4*3600000;t+=60000){
  const g=Env.at(t), previous=Env.at(Math.floor(t/900000)*900000);
  if(g.period==='dusk'&&previous.period==='afternoon'){dusk=g;break;}
}
ok(dusk,'real dusk begins within a life slot');
const make=(a='hearth',b='hearth')=>({pose:'rest',away:{},livingHistory:{actors:{
  尊氏:{id:a,scene:a==='hearth'?'robata':'study',status:'active'},
  直义:{id:b,scene:b==='hearth'?'robata':'veranda',status:'active'}
}}});
for(const [a,b] of [['hearth','hearth'],['hearth','tea'],['jizo','hearth'],['jizo','tea']]){
  const s=make(a,b), saved=JSON.stringify(s), cast=M.cast(s,dusk);
  for(const room of ['robata','study','veranda']){
    const close=Stage.layout(room,s,{browse:true}).people.filter(p=>p.visible).map(p=>p.id);
    ok(JSON.stringify(close)===JSON.stringify(cast.filter(p=>p.zone===room&&!p.away).map(p=>p.id)),'map/close agree '+a+' '+b+' '+room);
  }
  const tending=a==='hearth'||b==='hearth';
  ok(rohi(dusk,cast).fire===Number(tending),'fire follows actual people');
  ok((lampPlan(.5,cast,false).robata>0)===tending,'map lamp follows actual people');
  ok(JSON.stringify(s)===saved,'pure presentation');
}
const interrupted=make();
for(const a of Object.values(interrupted.livingHistory.actors))a.status='interrupted';
ok(rohi(dusk,M.cast(interrupted,dusk)).fire===0,'after dusk tick, no stale hearth fire');
const away=make();away.away.bro=true;
ok(M.cast(away,dusk)[0].zone==='road','departure has priority');
ok(rohi(dusk,M.cast(away,dusk)).fire===0,'no stale pair when away');
const story=make();story.story=true;
ok(rohi(dusk,M.cast(story,dusk)).fire===0,'story has priority');
const caption=make();caption.storyCaption='story';
ok(rohi(dusk,M.cast(caption,dusk)).fire===0,'caption blocks dusk carry-over');
const night={...dusk,period:'night',minutes:19*60};
ok(M.winterEvening(make(),night)&&rohi(night,M.cast(make(),night)).fire===1,'ordinary winter evening retained');
const bedtime={...night,minutes:21*60};
ok(M.cast(make(),bedtime).every(p=>p.zone==='bedroom'),'21:00 bedroom retained');
const summer={...dusk,season:{name:'夏',sekki:'夏至'}};
ok(rohi(summer,M.cast(make(),summer)).ash===1,'out of season remains ash');
console.log('dusk-cast: '+n+' assertions passed');
