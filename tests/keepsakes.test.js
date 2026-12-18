const assert=require('node:assert/strict');
const L=require('../life'),D=require('../daybook'),E=require('../env'),K=require('../keepsakes');
const t=Date.parse('2027-01-01T00:00:00+09:00'),day=86400000;
function run(interval,away){
  let s={away:{cat:away}};
  D.enable(s,t,E.at);
  for(let i=0;i<90;i+=interval){
    L.advance(s,t+i*day,t+(i+interval)*day,E.at);
    s=JSON.parse(JSON.stringify(s));
  }
  return s;
}
const s=run(90,false),h=s.livingHistory,stone=h.depth.items.stone,k=h.keepsakes;
assert.ok(stone.date<stone.fell&&stone.fell<stone.found&&stone.found<stone.returned&&stone.returned<k.memory);
assert.ok(stone.firstUse>stone.slot&&k.brow<k.finished);
assert.equal(stone.position,'paper');
const pages=Object.values(s.daybook.pages);
assert.deepEqual(pages.filter(p=>p.home.sketch).map(p=>p.home.sketch).sort(),['brow','cat']);
assert.deepEqual(pages.filter(p=>p.home.inquiry!=null).map(p=>p.home.inquiry),[0,1,2]);
assert.ok(s.daybook.pages[stone.fell].cat.some(t=>t.includes('圆石')));
assert.deepEqual(s.daybook.pages[k.memory].notes.map(n=>n.title),['长卷','慢些']);
assert.ok(k.slide> Date.parse(stone.returned)/900000+96);
assert.deepEqual(s.daybook,run(3,false).daybook);
const gone=run(90,true).livingHistory;
assert.ok(!gone.keepsakes.cat&&!gone.depth.items.stone.fell);
const stale=structuredClone(h);
delete stale.keepsakes;
stale.actors={};
K.settle(stale,E.at(t),0,()=>assert.fail(),false);
assert.equal(stale.depth.items.stone.position,'paper');
console.log('PASS 90 days, dated handoff, memory, sketches, absent cat, split replay');
const nap={actors:{直义:{scene:'study',status:'active',id:'reading'}},garden:{cat:{changed:1,scene:'study',action:'sleep'}},household:{}};
const weather={date:'2027-03-06',weather:{kind:'clear'},season:{name:'春'}};
const cat={visible:true,action:'sleep'};
for(const [n,season,expected] of [[1,'春',157],[1,'夏',157],[2,'夏',289]]){
  nap.garden.cat.changed=n;
  weather.season.name=season;
  K.settle(nap,weather,n,()=>{},false);
  K.seat(nap,cat);
  assert.equal(cat.x,expected);
}
