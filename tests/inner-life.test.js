const assert=require('node:assert/strict');
const I=require('../inner-life'),D=require('../daybook'),L=require('../life'),E=require('../env');
const t=Date.parse('2027-01-01T00:00:00+09:00'),day=86400000;
function run(step,away=false){
  let s={away:{cat:away}};
  D.enable(s,t,E.at);
  for(let i=0;i<90;i+=step){
    L.advance(s,t+i*day,t+(i+step)*day,E.at);
    s=JSON.parse(JSON.stringify(s));
  }
  return s;
}
const s=run(90),split=run(3),w=s.livingHistory.inner;
assert.deepEqual(w,split.livingHistory.inner);
assert.deepEqual(s.daybook,split.daybook);
const pages=Object.values(s.daybook.pages);
const art=pages.filter(p=>p.home.landscape),water=pages.filter(p=>p.home.banks);
assert.ok(art.length>1&&water.length>1);
assert.ok(new Set(art.map(p=>I.painting(p.home.landscape))).size>1);
assert.ok(art.some(p=>p.home.landscape.cat));
assert.ok(!Object.values(run(90,true).daybook.pages).some(p=>p.home.landscape?.cat));
for(const page of water){
  const [a,b]=page.home.banks;
  assert.ok(a.date<b.date&&b.date<page.date&&a.high!==b.high);
}
for(const p of Object.values(w.people)){
  assert.ok(p.company>=0&&p.company<=1&&p.memories.length<=18);
  assert.ok(p.memories.every(m=>m.together||w.people[m.who]===p));
}
assert.ok(w.people['直义'].memories.some(m=>m.title==='夹卷'));
console.log(art.length,'sketches',water.length,'comparisons, split simulation and cat absence OK');

 // An observed light survives a different painting day and JSON round-trip.
 function rememberedLight(kind,period,scene='stream',old=false){
   const h={seed:'light',household:{day:1,persons:{'尊氏':{effort:0},'直义':{effort:0}}},actors:{'尊氏':{id:'look',scene,status:'active',intent:'rest',since:1},'直义':{id:'nap',scene:'bedroom',status:'active'}},garden:{cat:{scene:'study'}}};
   const roll=()=>.3, g={date:'2027-01-01',period,weather:{kind}};
   I.begin(h,g,1,roll); I.settle(h,g,1,roll,true);
   if(old)delete h.inner.people['尊氏'].sight.light;
   const stored=JSON.parse(JSON.stringify(h));
   stored.actors['尊氏']={id:'jizo',scene:'study',status:'active',intent:'project',since:2};
   const later={date:'2027-01-02',period:'noon',weather:{kind:'clear'}};
   I.begin(stored,later,2,roll); I.settle(stored,later,2,roll,true);
   assert.equal(stored.inner.people['尊氏'].sight,undefined);
   assert.equal(stored.inner.people['直义'].memories.length,0);
   return {art:stored.household.landscape,note:stored.inner.notes['尊氏'].body};
 }
 for(const [kind,period,key,color,phrase] of [
   ['clear','morning','morning','#dfae7e','早晨的光'],
   ['clear','afternoon','afternoon','#c98b61','午后的光'],
   ['cloudy','noon','overcast','#e8e8dc','云多']
 ]){
   for(const scene of ['stream','pines']){
     const {art,note}=rememberedLight(kind,period,scene);
     assert.equal(art.light,key); assert.equal(art.scene,scene); assert.equal(art.date,'2027-01-01');
     assert.ok(note.includes(phrase)); assert.ok(I.painting(art).includes(color));
     assert.equal(I.painting(art).includes('<circle'),key!=='overcast');
     assert.equal(art.cat,false);
   }
 }
 for(const [kind,period,old] of [['clear','noon',false],['rain','morning',false],['clear','morning',true]]){
   const {art,note}=rememberedLight(kind,period,'pines',old);
   assert.equal(art.light,undefined); assert.ok(!note.includes('早晨的光'));
   assert.equal(I.painting(art),I.painting({...art,light:undefined}));
   assert.ok(I.painting(art).includes('#c77352'));
 }
 assert.ok(art.some(p=>['morning','afternoon','overcast'].includes(p.home.landscape.light)));
 console.log('observed light, old save, private memory and album rendering OK');
