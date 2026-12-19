const assert=require('node:assert/strict');
const Q=require('../quiet-life');
const make=(id,token=10)=>({id,token,visible:true,pose:'sit',x:id==='bro'?440:290,y:340});
const cat={visible:false,x:0};
for(const id of ['bro','tada']){
  const p=make(id),peer={...make(id==='bro'?'tada':'bro',11),pose:id==='bro'?'read':'paint'};
  const start=51-p.token%23-(id==='bro'?0:13);
  const before=JSON.stringify({p,peer,cat});
  for(let sec=start;sec<start+6;sec++){
    assert.equal(Q.attention(p,peer,cat,sec),'glance');
    assert.equal(Q.attention(p,peer,cat,sec+83),'glance');
  }
  // The extra window is optional, and does not require the worker to look back.
  assert.notEqual(Q.attention(peer,p,cat,start+2),'glance');
  for(const change of [{visible:false},{company:'lean'},{pose:'walk'},{pose:'tea'},{token:11},{token:undefined},{y:500},{x:peer.x}]){
    const baseline=Q.attention({...p,...change},peer,cat,start+2);
    assert.notEqual(baseline,'glance');
  }
  for(const change of [{visible:false},{company:'lean'},{pose:'sit'},{token:undefined},{y:500},{x:p.x},{x:id==='bro'?600:100}]){
    assert.notEqual(Q.attention(p,{...peer,...change},cat,start+2),'glance');
  }
  assert.notEqual(Q.attention(p,peer,cat,start+2,p.id),'glance');
  assert.equal(Q.attention(p,peer,cat,start+2,peer.id),'listen');
  const activeCat={visible:true,x:p.x+40,action:'pounce'};
  // Where a cat's ordinary attention beat overlaps, it wins.
  const overlap=Array.from({length:83*19},(_,i)=>i).find(i=>
    (i+p.token%23+(id==='bro'?0:13))%83>=51&&
    (i+p.token%23+(id==='bro'?0:13))%83<57&&i%(id==='bro'?13:19)<(id==='bro'?4:3));
  assert.equal(Q.attention(p,peer,activeCat,overlap),'cat');
  assert.equal(JSON.stringify({p,peer,cat}),before);
}
console.log('quiet watching: both observers, no forced response, spatial and priority guards passed');
