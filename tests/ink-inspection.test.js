const assert=require('node:assert/strict');
const Q=require('../quiet-life');
const hidden={visible:false,x:0};
for(const id of ['bro','tada']){
  const p={id,visible:true,pose:id==='bro'?'paint':'read',token:7,x:340,y:350};
  const peer={id:id==='bro'?'tada':'bro',visible:false};
  const start=62-p.token%31-(id==='bro'?0:17);
  const before=JSON.stringify(p);
  for(let sec=start;sec<start+7;sec++){
    assert.equal(Q.attention(p,peer,hidden,sec),'inspect');
    assert.equal(Q.attention(p,peer,hidden,sec+101),'inspect');
  }
  for(const sec of [start-1,start+7])assert.notEqual(Q.attention(p,peer,hidden,sec),'inspect');
  for(const change of [{token:8},{token:undefined},{token:0},{pose:'sit'},{pose:'walk'},{visible:false},{company:'lean'}]){
    assert.notEqual(Q.attention({...p,...change},peer,hidden,start),'inspect');
  }
  assert.notEqual(Q.attention(p,peer,hidden,start,id),'inspect');
  assert.equal(Q.attention(p,{...peer,visible:true},hidden,start,peer.id),'listen');
  const overlap=Array.from({length:101*19},(_,i)=>i).find(i=>(i+p.token%31+(id==='bro'?0:17))%101>=62&&(i+p.token%31+(id==='bro'?0:17))%101<69&&i%(id==='bro'?13:19)<(id==='bro'?4:3));
  assert.equal(Q.attention(p,peer,{visible:true,x:350,action:'pounce'},overlap),'cat');
  assert.equal(Q.attention({...p,pose:'write'},peer,hidden,start),'inspect');
  assert.equal(JSON.stringify(p),before);
}
console.log('ink inspection: both people, deterministic visual pause, priority and old tokens passed');
