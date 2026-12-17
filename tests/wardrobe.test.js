const assert=require('node:assert/strict'),L=require('../life'),W=require('../wardrobe'),E=require('../env');
const t=Date.parse('2027-01-01T12:00:00+09:00'),end=t+90*86400000;
let s={},bulk={};
const colors=new Set(),moods=new Set();
for(let time=t;time<end;time+=86400000){
  L.advance(s,time,time+86400000,E.at);
  const h=s.livingHistory,look=W.current(h,E.at(time+86400000));
  colors.add(look.color);moods.add(look.mood);
  assert.match(look.key,/^[0-5][0-2][0-5][0-2][0-2]$/);
  s=JSON.parse(JSON.stringify(s));
}
L.advance(bulk,t,end,E.at);
assert.deepEqual(s.livingHistory.outfit,bulk.livingHistory.outfit);
assert.equal(colors.size,6);
const h=s.livingHistory;
h.actors.尊氏={scene:'veranda',status:'active'};
const saved=structuredClone(h.outfit);
assert.equal(W.current(h,{minutes:1210}).v[1],2);
assert.equal(W.current(h,{minutes:180}).v[0],saved.beforeDawn.v[0]);
h.actors.尊氏.scene='shrine';
assert.equal(W.current(h,{minutes:500}).v[4],1);
assert.deepEqual(saved,h.outfit);
console.log([...colors],[...moods]);
