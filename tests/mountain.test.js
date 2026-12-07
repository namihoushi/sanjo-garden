const assert=require('node:assert/strict');
const M=require('../mountain-model.js');
const clock={period:'afternoon'};
const state={pose:'rest',away:{},livingHistory:{actors:{
  尊氏:{status:'active',scene:'pines',id:'birds'},
  直义:{status:'active',scene:'study',id:'reading'}
}}};
const before=JSON.stringify(state);
let [bro,tada]=M.cast(state,clock);
assert.equal(bro.zone,'pines');
assert.equal(tada.zone,'study');
assert.equal(tada.pose,'read');
assert.equal(JSON.stringify(state),before);
state.away.bro=true;
[bro]=M.cast(state,clock);
assert.equal(bro.zone,'road');
assert.equal(bro.pose,'walk');
assert.equal(M.cast({pose:'sleep',away:{}},{period:'night'})[0].zone,'bedroom');
for(const [name,site] of Object.entries(M.sites)){
  assert.deepEqual(M.routes[name].at(-1),site.at);
  for(const other of Object.keys(M.sites)){
    if(other===name)continue;
    const path=M.route(name,other);
    assert.deepEqual(path[0],site.at);
    assert.deepEqual(path.at(-1),M.sites[other].at);
  }
}
assert.deepEqual(M.camera(-400,1000,700,430),{x:0,y:430,w:700,h:430});
assert.deepEqual(M.camera(10,10,2000,1000),{x:0,y:0,w:1400,h:860});
const segments=M.travel('study','stream',[530,416],[1003,563]);
assert.ok(segments.some(segment=>segment.to.join(',')==='922,510'),'crosses the bridge');
assert.deepEqual(M.sample(segments,0).point,[530,416]);
assert.deepEqual(M.sample(segments,segments.at(-1).end).point,[1003,563]);
assert.ok(segments.every((segment,i)=>i===0||segment.start===segments[i-1].end));
assert.equal(M.sample(M.travel('stream','stream',[1003,563],[990,570]),4).facing,-1);
console.log('Continuous location graph, shared live state, outgoings, and camera bounds passed.');
