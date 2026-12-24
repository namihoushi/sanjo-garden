'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js');
const slot=2000002, token=slot-1;
function fixture(peerScene='veranda'){
 const h={cursor:slot,actors:{
 '尊氏':{status:'active',id:'rest',intent:'rest',scene:peerScene,since:token,until:slot+1},
 '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:token,until:slot+1}},
 garden:{cat:{scene:'study',action:'near',changed:token}},
 quiet:{cat:{id:'tada',scene:'study',changed:token}}};
 const cast=M.layout('study',{livingHistory:h,away:{}});
 const p=cast.people.find(p=>p.id==='tada'),peer=cast.people.find(p=>p.id==='bro'),cat=cast.cat;
 // Same actual near placement and floor clearance as presentation.js.
 cat.x=p.x+56;cat.y=409;
 return {h,p,peer,cat};
}
const check=(f,t)=>Q.studyVisitObserver(f.h,f.p,f.cat,t);
let hit;
for(const room of ['study','veranda','stream']){
 const f=fixture(room), before=JSON.stringify(f);let count=0;
 assert.equal(f.peer.visible,room==='study');
 for(let t=slot*900;t<slot*900+67;t++){
   const yes=check(f,t);
   assert.equal(Q.studyReadingPause(f.h,f.p,f.cat,t),yes);
   assert.equal(Q.studyVisitObserver(f.h,f.peer,f.cat,t),false);
   if(yes){hit=t;count++;}
 }
 assert.equal(count,8);assert.equal(JSON.stringify(f),before);
}
for(const change of [
 f=>delete f.h.quiet,f=>f.h.quiet.cat.id='bro',f=>f.h.quiet.cat.scene='veranda',
 f=>f.h.quiet.cat.changed--,f=>f.h.garden.cat.changed=slot+1,
 f=>f.h.garden.cat.action='sleep',f=>f.cat.action='watch',f=>f.cat.visible=false,
 f=>f.cat.x=195,f=>f.cat.x=f.p.x-56,f=>f.cat.y=f.p.y+86,
 f=>f.p.visible=false,f=>f.p.company='lean',f=>f.p.amused=true,
 f=>f.p.pose='write',f=>f.p.token--,f=>f.h.actors['直义'].id='sutra',
 f=>f.h.actors['直义'].status='interrupted',f=>f.h.actors['直义'].until=slot,
 f=>f.h.cursor++,f=>f.h.invitation={},f=>f.h.garden.cat.scene='veranda'
]){const f=fixture();change(f);assert.equal(check(f,hit),false);assert.equal(Q.studyReadingPause(f.h,f.p,f.cat,hit),false);}
const f=fixture();assert.equal(check(f,NaN),false);
const src=fs.readFileSync(path.join(__dirname,'..','presentation.js'),'utf8');
assert.ok(src.indexOf('const studyVisitLook=')>src.indexOf('if(daily&&!studyNapSeated'));
assert.ok(src.includes('const studyCatLook=(studyNapSeated||studyVisitLook)&&calm&&!voice&&!isBrowsing()&&!reduced.matches'));
assert.ok(src.includes('studyVisitObserver?.(story,p,cat,quietSecond)'));
assert.ok(src.includes('studyLook&&p.catWatch&&!document.hidden'));
assert.ok(src.includes('!p.studyBookShow&&!p.studyPaintShow'));
console.log('awake cat: confirmed visitor, solo reader, clearance, interruption and no mutation passed');
