'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life'),M=require('../stage-model');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
for(const id of ['bro','tada']){
  const who=id==='bro'?'尊氏':'直义',other=id==='bro'?'直义':'尊氏';
  const actor=(scene,id,since)=>({status:'active',scene,id,intent:'rest',since,until:120});
  const h={cursor:110,actors:{[who]:actor('veranda','rest',102),[other]:actor('study','reading',100)},
    garden:{cat:{scene:'veranda',action:'sleep',changed:105}}};
  const cast=M.layout('veranda',{livingHistory:h});
  const p=cast.people.find(x=>x.id===id),peer=cast.people.find(x=>x.id!==id);
  const before=JSON.stringify({h,cast});
  const seat={x:id==='bro'?291:440,y:id==='bro'?381:382};
  assert.equal(JSON.stringify(Q.verandaNapSeat(h,cast,110)),JSON.stringify(seat));
  assert.equal(JSON.stringify({h,cast}),before);
  assert.equal(p.visible,true);assert.equal(peer.visible,false);
  for(const slot of [110,111,112]){
    assert.equal(JSON.stringify(Q.verandaNapSeat({...h,cursor:slot},cast,slot)),JSON.stringify(seat));
  }
  const reject=change=>{const copy=JSON.parse(before);change(copy.h,copy.cast);
    assert.equal(Q.verandaNapSeat(copy.h,copy.cast,110),null);};
  for(const change of [
    h=>h.cursor=109,h=>h.invitation={},h=>h.garden.cat.changed=106,
    h=>h.garden.cat.changed=111,h=>delete h.garden.cat.changed,
    h=>h.garden.cat.action='near',h=>h.garden.cat.scene='study',
    h=>h.actors[who].since=108,h=>h.actors[who].until=110,
    h=>h.actors[who].id='tea',h=>h.actors[other].scene='veranda',
    h=>h.actors[other].until=110,h=>h.actors[other].status='interrupted',
    (h,c)=>c.cat.visible=false,(h,c)=>c.cat.action='near',
    (h,c)=>c.people.find(p=>p.id!==id).visible=true,
    (h,c)=>c.people.find(p=>p.id===id).company='lean',
    (h,c)=>c.people.find(p=>p.id===id).outdoor=true,
    (h,c)=>c.people.find(p=>p.id===id).x=seat.x+20,
    (h,c)=>c.people.find(p=>p.id===id).token=101
  ])reject(change);
  const cat={...cast.cat,...seat};
  const times=Array.from({length:89},(_,i)=>99000+i).filter(t=>Q.verandaNapObserver(p,cat,t));
  assert.equal(times.length,6);
  for(const t of times){
    assert.equal(Q.verandaNapObserver(p,{...cat,visible:false},t),false);
    assert.equal(Q.verandaNapObserver(p,{...cat,action:'near'},t),false);
    assert.equal(Q.verandaNapObserver(p,{...cat,x:366},t),false);
    assert.equal(Q.verandaNapObserver({...p,token:103},cat,t),false);
    assert.equal(Q.verandaNapObserver({...p,amused:true},cat,t),false);
    assert.equal(Q.verandaNapObserver({...p,peerLook:1},cat,t),false);
  }
  assert.equal(JSON.stringify({h,cast}),before);
}
const source=read('presentation.js');
assert.ok(source.includes("const napSeat=scene==='veranda'&&calm&&!daily&&!water&&!winterReading"));
assert.ok(source.includes('if(napSeat)Object.assign(cat,napSeat);'));
assert.ok(source.indexOf('if(napSeat)Object.assign(cat,napSeat);')<source.indexOf('const pawBeat='));
assert.ok(source.includes('vacantSeatLook=napSeat&&quietCatLook&&!isBrowsing()&&!document.hidden'));
assert.ok(source.includes('sleepyLook||vacantSeatLook||curiousLook'));
assert.ok(/move\(rigs\.cat,\{\.\.\.cat,[^}]*\bpose:/.test(source));
const html=read('index.html'),sw=read('sw.js');
for(const name of ['quiet-life.js','presentation.js']){
  const version=html.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&sw.includes(version));
}
console.log('vacant veranda cushion passed');
