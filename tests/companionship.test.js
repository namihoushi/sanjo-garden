const assert=require('node:assert/strict');
const C=require('../companionship.js');
const M=require('../mountain-model.js');
const samples={both:0,three:0,separate:0};
let example;
for(let i=0;i<360;i++){
  const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  const g={date,period:'dawn',minutes:390};
  const s={away:{},livingHistory:{seed:'winter'}};
  const c=C.current(s,g);
  if(c?.sleep?.bro&&c.sleep.tada)samples.both++;
  if(c?.sleep?.near&&c.sleep.cat){samples.three++;example=g;}
  else samples.separate++;
  assert.deepEqual(C.current(s,g),c);
}
assert.ok(samples.three>=12&&samples.three<100);
assert.ok(samples.separate>240);
for(const [period,minutes] of [['night',1330],['morning',480]]){
  const other={...example,period,minutes};
  assert.ok(!C.current({},other)?.sleep?.near);
}
const s={away:{},livingHistory:{seed:'winter'}};
assert.ok(M.cast(s,example).every(p=>p.zone==='bedroom' && p.pose==='sleep'));
assert.ok(!C.current({...s,away:{cat:true}},example)?.sleep?.cat);
assert.equal(C.current({...s,away:{bro:true}},example),null);
assert.equal(C.current({...s,story:true},example),null);
const actors={'尊氏':{id:'tea',status:'active',scene:'veranda'},'直义':{id:'rest',status:'active',scene:'veranda'}};
const day={...example,period:'noon',minutes:720};
const types=new Set(), initiators=new Set();
for(let i=0;i<360;i++){
  const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  const p=C.current({livingHistory:{actors}},{...day,date});
  if(p?.kind){types.add(p.kind);initiators.add(p.by);}
}
assert.equal(types.size,3);
assert.equal(initiators.size,2);
actors['直义'].id='reading';
const reading={livingHistory:{actors,garden:{cat:{scene:'veranda',action:'near'}}}};
assert.equal(C.current(reading,day).kind,'page');
actors['直义'].scene='study';
assert.equal(C.current(reading,day),null);
console.log('Independent rest, rare shared dawn, cat choices, quiet gestures and their limits passed.');
