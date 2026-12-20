const assert=require('node:assert/strict');
const Q=require('../quiet-life'), M=require('../stage-model');
const cast=(token)=>M.layout('veranda',{livingHistory:{actors:{
  尊氏:{status:'active',scene:'veranda',id:'rest',since:token},
  直义:{status:'active',scene:'veranda',id:'birds',since:token-1}},
  garden:{cat:{scene:'veranda',action:'sleep'}}}});
const check=(c,sec)=>c.people.map((p,i)=>Q.sleepingCatObserver(p,c.people[1-i],c.cat,sec));
for(const token of [12,15]){
  const c=cast(token),before=JSON.stringify(c),start=40-token%23;
  const first=token%2===0?[true,false]:[false,true],second=first.slice().reverse();
  for(const offset of [0,109,218]){
    assert.deepEqual(check(c,start-1+offset),[false,false]);
    for(let i=0;i<3;i++)assert.deepEqual(check(c,start+i+offset),first);
    for(let i=3;i<6;i++)assert.deepEqual(check(c,start+i+offset),[true,true]);
    for(let i=6;i<9;i++)assert.deepEqual(check(c,start+i+offset),second);
    assert.deepEqual(check(c,start+9+offset),[false,false]);
  }
  assert.equal(JSON.stringify(c),before);
  Q.seats(c,'veranda',{weather:{kind:'clear'},period:'noon'},{seats:{}});
  assert.deepEqual(check(c,start+4),[true,true]);
  for(const change of [
    c=>c.cat.visible=false,c=>c.cat.action='near',c=>c.cat.x=500,c=>c.cat.y=440,c=>delete c.cat.y,
    c=>c.people[0].visible=false,c=>c.people[1].company='lean',c=>c.people[1].pose='read',
    c=>c.people[1].pose='tea',c=>c.people[0].amused=true,c=>c.people[0].outdoor=true,
    c=>delete c.people[0].token,c=>c.people[1].token=0,c=>c.people[1].x=120,
    c=>c.people[1].y=420,c=>c.people[0].id='tada',c=>c.people[0].token=token+1]){
    const c=cast(token);change(c);assert.deepEqual(check(c,start+4),[false,false]);
  }
}
for(const second of [NaN,-1,0.1,undefined])assert.deepEqual(check(cast(12),second),[false,false]);
assert.equal(Q.sleepingCatObserver(null,null,null,0),false);
console.log('sleeping cat look: real stage anchors, alternating onset, overlap, no mutation, invalid state guards passed');
