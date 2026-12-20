const assert=require('node:assert/strict');
const Q=require('../quiet-life'), M=require('../stage-model');
const cast=(bt=16,tt=13,bs='veranda',ts='veranda')=>M.layout('veranda',{livingHistory:{
  actors:{尊氏:{status:'active',scene:bs,id:'rest',since:bt},
    直义:{status:'active',scene:ts,id:'birds',since:tt}},
  garden:{cat:{scene:'veranda',action:'watch'}}}});
for(const i of [0,1]){
  const c=cast(), p=c.people[i], before=JSON.stringify(c);
  const start=(i===0?18:24)-p.token%23, duration=i===0?4:8;
  for(const offset of [0,83,166]){
    for(let s=-1;s<=duration;s++)
      assert.equal(Q.watchingCatObserver(p,c.cat,start+s+offset),s>=0&&s<duration);
  }
  for(const change of [{visible:false},{company:'lean'},{amused:true},{outdoor:true},
    {pose:'read'},{pose:'tea'},{pose:'doze'},{token:0},{token:p.token+1},{token:undefined},
    {x:NaN},{y:500},{x:c.cat.x},{x:i===0?280:450},{id:'other'}])
    assert.equal(Q.watchingCatObserver({...p,...change},c.cat,start),false);
  for(const change of [{visible:false},{action:'sleep'},{action:'stretch'},{action:'pounce'},
    {action:'near'},{x:NaN},{y:500},{x:i===0?p.x+50:p.x-50},
    {x:i===0?p.x-111:p.x+111}])
    assert.equal(Q.watchingCatObserver(p,{...c.cat,...change},start),false);
  for(const s of [NaN,-1,0.5,undefined])assert.equal(Q.watchingCatObserver(p,c.cat,s),false);
  const solo=i===0?cast(16,13,'veranda','study'):cast(16,13,'study','veranda');
  assert.equal(solo.people[1-i].visible,false);
  assert.equal(Q.watchingCatObserver(solo.people[i],solo.cat,start),true);
  assert.equal(JSON.stringify(c),before);
}
const c=cast();
assert.equal(Q.watchingCatObserver(c.people[0],c.cat,2),true);
assert.equal(Q.watchingCatObserver(c.people[1],c.cat,2),false);
assert.equal(Q.watchingCatObserver(c.people[0],c.cat,12),false);
assert.equal(Q.watchingCatObserver(c.people[1],c.cat,12),true);
assert.equal(Q.watchingCatObserver(null,null,0),false);
console.log('cat watching: distinct quiet beats, real stage anchors, solo and spatial guards passed');
