const assert=require('node:assert/strict'),D=require('../everyday');
let h={actors:{}};
function day(n,kind){
  const g={date:'2027-09-0'+n,weather:{kind},season:{name:'秋'},minutes:0};
  D.begin(h,g,n,n*96,(_,k)=>k.startsWith('直义')?.9:0,false);
  return g;
}
day(1,'rain');
day(2,'rain');
h.household.persons.尊氏.late=true;
h=JSON.parse(JSON.stringify(h));
const g=day(3,'clear');
const due=(who,minutes)=>D.next(h,who,{...g,minutes});
assert.equal(due('尊氏',465),null);
assert.equal(due('尊氏',480),'breakfast');
assert.equal(due('直义',480),null);
for(const w of ['尊氏','直义'])D.start(h,w,'breakfast',g,322);
assert.equal(due('直义',600),'airing');
assert.equal(due('尊氏',600),null);
h.household.persons.尊氏.effort=10;
assert.equal(due('尊氏',750),'nap');
assert.equal(D.start(h,'尊氏','nap',g,338).until,340);
assert.equal(due('尊氏',795),null);
const logs=[];
for(const n of [4,5]){
  const today=day(n,'clear');
  assert.equal(h.household.air,false);
  for(const w of ['尊氏','直义'])h.actors[w]=D.start(h,w,'supper',today,n*96+64);
  D.record(h,today,n*96+64,(_,g,s,e)=>logs.push(e.id),false);
}
assert.deepEqual(logs,['mountain-chestnuts']);
assert.equal(new Set(D.notes.map(n=>n[1])).size,D.notes.length);
