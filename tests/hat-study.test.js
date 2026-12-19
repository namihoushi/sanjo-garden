'use strict';
const assert=require('node:assert/strict'),K=require('../keepsakes');
const g={date:'2027-03-06',period:'morning',weather:{kind:'clear'},season:{name:'春'}};
function make(){return {actors:{尊氏:{id:'jizo',status:'active',scene:'study'},直义:{id:'reading',status:'active',scene:'study',since:99}},garden:{cat:{scene:'veranda',action:'sleep'}},household:{},recent:[],keepsakes:{brow:'2027-03-01',finished:'2027-03-02',memory:'2027-03-03',study:3,portraitOffer:{date:'2027-03-04',reply:'portrait-decline'}}};}
function tick(h,s=100,e=g){K.settle(h,e,s,(_h,_g,slot,row)=>h.recent.push({...row,slot,date:e.date,source:'simulation'}),false);}
const h=make(),before=JSON.stringify(h.actors);
tick(h);
assert.equal(h.keepsakes.hatSketch,g.date);
assert.deepEqual(h.recent.map(e=>e.id),['hat-study']);
assert.deepEqual(h.recent[0].participants,['直义']);
assert.equal(JSON.stringify(h.actors),before);
assert.equal(K.essays['hat-study'][0],null);
assert.ok(K.essays['hat-study'][1].includes('有意画歪'));
assert.ok(K.sketch('hat').includes('两顶乌帽子'));
tick(h,196,{...g,date:'2027-03-07'});
assert.equal(h.recent.length,1);
for(const change of [
 h=>delete h.keepsakes.finished,
 h=>h.keepsakes.finished=g.date,
 h=>h.invitation={from:'直义'},
 h=>h.actors.尊氏.scene='veranda',
 h=>h.actors.直义.status='interrupted',
 h=>h.actors.直义.since=100,
 h=>h.recent.push({id:'other',slot:100}),
 h=>h.keepsakes.portraitOffer.date=g.date,
 h=>h.keepsakes.memory=g.date,
]){const s=make();change(s);tick(s);assert.equal(s.keepsakes.hatSketch,undefined);}
const night=make();tick(night,100,{...g,period:'night'});assert.equal(night.keepsakes.hatSketch,undefined);
// Existing sketches remain private until a later, eligible moment. Sample all
// deterministic branches, including a silent choice and the brother's refusal.
const shareDay={...g,date:'2027-03-09'};
const share=()=>{const s=make();s.keepsakes.hatSketch=g.date;s.actors.尊氏.since=98;return s;};
const outcomes=new Set();
for(let seed=0;seed<128;seed++){
 const s=share();s.seed='hat-'+seed;const actors=JSON.stringify(s.actors);
 tick(s,100,shareDay);const id=s.keepsakes.hatOffer?.reply;outcomes.add(id);
 assert.ok(['hat-private','hat-seen','hat-joke','hat-decline'].includes(id));
 assert.equal(JSON.stringify(s.actors),actors);
 if(id==='hat-private'){assert.equal(s.recent.length,0);assert.equal(K.essays[id],undefined);}
 else{
  assert.deepEqual(s.recent.map(e=>e.id),[id]);
  assert.deepEqual(s.recent[0].participants,['尊氏','直义']);
  assert.ok(K.essays[id].every(Boolean));
  if(id==='hat-decline'){assert.ok(!/乌帽子|一正一斜/.test(s.recent[0].text));assert.ok(!/乌帽子|一正一斜/.test(K.essays[id].join('')));}
 }
 const once=JSON.stringify(s.keepsakes.hatOffer),count=s.recent.length;
 tick(s,196,{...shareDay,date:'2027-03-10'});
 assert.equal(JSON.stringify(s.keepsakes.hatOffer),once);assert.equal(s.recent.length,count);
}
assert.equal(outcomes.size,4);
for(const change of [
 s=>delete s.keepsakes.hatSketch,
 s=>s.keepsakes.hatSketch='2027-03-08',
 s=>s.keepsakes.hatSketch='invalid',
 s=>s.invitation={from:'尊氏'},
 s=>s.actors.尊氏.scene='veranda',
 s=>s.actors.尊氏.since=100,
 s=>s.actors.直义.since=100,
 s=>s.actors.直义.status='interrupted',
 s=>s.recent.push({id:'other',slot:100})
]){
 const s=share();change(s);tick(s,100,shareDay);assert.equal(s.keepsakes.hatOffer,undefined);
}
const late=share();tick(late,100,{...shareDay,period:'night'});assert.equal(late.keepsakes.hatOffer,undefined);
const L=require('../life'),D=require('../daybook'),E=require('../env');
const t=Date.parse('2027-01-01T00:00:00+09:00'),day=864e5;
function run(step){let s={};D.enable(s,t,E.at);for(let i=0;i<90;i+=step){L.advance(s,t+i*day,t+(i+step)*day,E.at);s=JSON.parse(JSON.stringify(s));}return s;}
const a=run(90),b=run(3),date=a.livingHistory.keepsakes.hatSketch;
assert.ok(date);assert.equal(a.daybook.pages[date].home.hatSketch,'hat');
assert.deepEqual(a.daybook,b.daybook);
assert.equal(Object.values(a.daybook.pages).filter(p=>p.home.hatSketch).length,1);
console.log('PASS hat sketch, privacy, independent activity, no repeat, gating and 90-day split replay');
