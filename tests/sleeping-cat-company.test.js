const assert=require('node:assert/strict');
const C=require('../companionship.js');
const actors={'尊氏':{id:'rest',status:'active',scene:'veranda'},'直义':{id:'rest',status:'active',scene:'veranda'}};
const s={livingHistory:{seed:'sleeping-cat-company',actors,garden:{cat:{scene:'veranda',action:'sleep'}}}};
const before=JSON.stringify(s);
let first=0,replies=0,declines=0,plain=0;
const initiators=new Set();
for(let i=0;i<720;i++){
  const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
  const g={date,period:'noon',minutes:720};
  const at=n=>({...g,minutes:g.minutes+n});
  const a=C.current(s,at(11)), b=C.current(s,at(12));
  assert.equal(C.current(s,at(10)),null);
  assert.equal(C.current(s,at(13)),null);
  if(!a){plain++;assert.equal(b,null);continue;}
  first++;initiators.add(a.by);
  assert.deepEqual(a,{room:'veranda',kind:'lean',by:a.by,cat:false});
  assert.deepEqual(C.current(s,at(11)),a);
  assert.equal(C.current(s,at(0)),null);
  assert.equal(C.current(s,at(8)),null);
  if(b){replies++;assert.equal(b.kind,'lean');assert.notEqual(b.by,a.by);}else declines++;
  for(const changed of [
    {...s,away:{cat:true}},{...s,away:{bro:true}},{...s,story:true},{...s,storyCaption:'story'},
    {livingHistory:{...s.livingHistory,invitation:{}}},
    {livingHistory:{...s.livingHistory,garden:{cat:{scene:'veranda',action:'watch'}}}},
    {livingHistory:{...s.livingHistory,garden:{cat:{scene:'study',action:'sleep'}}}},
    {livingHistory:{...s.livingHistory,garden:{}}},
    {livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],id:'reading'}}}},
    {livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],scene:'study'}}}}
  ])assert.equal(C.current(changed,at(11)),null);
  assert.equal(C.current(s,{...at(11),period:'night'}),null);
}
assert.ok(first>0&&replies>0&&declines>0&&plain>0);
assert.equal(initiators.size,2);
assert.equal(JSON.stringify(s),before);
console.log('Sleeping cat company:',{first,replies,declines,plain});
