'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js');
const base=Date.parse('2027-06-22T00:00:00+09:00')/900000;
const now=base+48;
function row(ago,fact='listen',from='尊氏',to='直义',offset=40){
  const slot=base-ago*96+offset;
  return {id:fact+'-together',fact,source:'simulation',slot,date:new Date((slot+36)*900000).toISOString().slice(0,10),participants:[from,to]};
}
const get=(rows,who='直义',slot=now)=>Depth.borrowedHabits({milestones:rows},who,slot);
assert.deepEqual(get([]),{});
assert.deepEqual(Depth.borrowedHabits({},'直义',now),{});
assert.deepEqual(get([row(1)]),{});
assert.deepEqual(get([row(1),row(1,'listen','尊氏','直义',41)]),{});
assert.deepEqual(get([row(1),row(2)]),{listen:.08});
assert.deepEqual(get([row(1),row(2),row(3)]),{listen:.12});
assert.deepEqual(get([row(1),row(2),row(3),row(4)]),{listen:.12});
assert.deepEqual(get([row(1),row(21)]),{listen:.08});
assert.deepEqual(get([row(1),row(22)]),{});
assert.deepEqual(get([row(0),row(1)]),{});
assert.deepEqual(get([row(-1),row(1)]),{});
assert.deepEqual(get([row(1),row(2)],'尊氏'),{});
assert.deepEqual(get([row(1,'look','直义','尊氏'),row(2,'look','直义','尊氏')],'尊氏'),{look:.08});
assert.deepEqual(get([row(1,'look'),row(2,'look'),row(2,'pine-watch'),row(3,'pine-watch')]),{look:.08,'pine-watch':.08});
for(const patch of [{source:'generated'},{id:'decline'},{id:'path-meeting'},{participants:['直义','尊氏']},{participants:['尊氏']},{participants:['尊氏','直义','猫']},{date:'2027-01-01'},{slot:NaN},{slot:1.5},{fact:'__proto__'},{fact:'constructor'}]){
  assert.deepEqual(get([row(1),{...row(2),...patch}]),{});
}
for(const id of ['tea','incense','hearth','rest','reading']){
  assert.deepEqual(get([row(1,id),row(2,id)]),{});
}
assert.deepEqual(get([null,row(1),row(2)]),{listen:.08});
assert.deepEqual(get([row(1),row(2)],'猫'),{});
assert.deepEqual(get([row(1),row(2)],'直义',NaN),{});
assert.deepEqual(Depth.borrowedHabits({milestones:{}},'直义',now),{});
const history={milestones:[row(1),row(2),row(3)]};
const before=JSON.stringify(history);
assert.deepEqual(Depth.borrowedHabits(history,'直义',now),{listen:.12});
assert.equal(JSON.stringify(history),before);
assert.deepEqual(Depth.borrowedHabits(JSON.parse(before),'直义',now),{listen:.12});
assert.deepEqual(Depth.borrowedHabits(history,'直义',now+21*96),{});
console.log('borrowed habits: distinct days, direction, provenance, expiry and old saves passed');
