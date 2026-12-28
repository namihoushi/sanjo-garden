const assert=require('node:assert/strict');
const Q=require('../quiet-life'), M=require('../stage-model');
const cast=(bro,tada,token)=>M.layout('veranda',{livingHistory:{actors:{
  尊氏:{status:'active',scene:'veranda',id:bro,since:token},
  直义:{status:'active',scene:'veranda',id:tada,since:token-1}},
  garden:{cat:{scene:'veranda',action:'away'}}}});
const cat={visible:false,x:0};
const check=(c,sec)=>c.people.map((p,i)=>Q.teaCompanionObserver(p,c.people[1-i],sec));
for(const token of [12,16]){
  const c=cast('tea','tea',token), start=62-token%31, first=token%8===0?0:1;
  const before=JSON.stringify(c);
  for(let i=-1;i<=8;i++){
    const expected=[0,1].map(j=>i>=(j===first?0:3)&&i<(j===first?5:8));
    assert.deepEqual(check(c,start+i),expected);
    assert.deepEqual(check(c,start+i+97),expected);
    c.people.forEach((p,j)=>{
      if(expected[j])assert.equal(Q.attention(p,c.people[1-j],cat,start+i),'glance');
    });
  }
  assert.equal(JSON.stringify(c),before);
  for(const pair of [['tea','rest'],['rest','tea'],['tea','birds'],['birds','tea']]){
    const a=cast(...pair,token), expected=pair.map((x,i)=>x!=='tea'&&pair[1-i]==='tea');
    assert.deepEqual(check(a,start+1),expected);
    assert.deepEqual(check(a,start+6),[false,false]);
  }
  for(const change of [
    a=>a.people[0].visible=false,a=>a.people[1].company='lean',
    a=>a.people[1].amused=true,a=>a.people[0].outdoor=true,
    a=>a.people[0].token=0,a=>delete a.people[1].token,
    a=>a.people[0].x=600,a=>a.people[0].y=500,a=>a.people[0].x=a.people[1].x,
    a=>a.people[0].id='tada']){
    const a=cast('tea','tea',token);change(a);assert.deepEqual(check(a,start+4),[false,false]);
  }
  assert.deepEqual(check(cast('tea','tea',token+1),start+4),[false,false]);
  for(const s of [NaN,-1,1.5,undefined])assert.deepEqual(check(c,s),[false,false]);
  const p=c.people[first],peer=c.people[1-first];
  assert.equal(Q.attention(p,peer,cat,start+1,peer.id),'listen');
  const overlap=Array.from({length:97*19},(_,i)=>i).find(i=>Q.teaCompanionObserver(p,peer,i)&&i%(p.id==='bro'?13:19)<(p.id==='bro'?4:3));
  assert.equal(Q.attention(p,peer,{visible:true,x:p.x+40,action:'pounce'},overlap),'cat');
}
assert.equal(Q.teaCompanionObserver(null,null,0),false);
console.log('tea companionship: actual stage anchors, quiet look, staggered mutual tea, guards and cat priority passed');

 // A delayed or absent return belongs only to two drinkers; a single
 // drinker's resting companion still gets the original five-second look.
for(const token of [4,8,20,24,36,40]){
  const c=cast('tea','tea',token), start=62-token%31, first=token%8===0?0:1;
  const before=JSON.stringify(c), delayed=token%16===4;
  for(let i=-1;i<=13;i++){
    const expected=[0,1].map(j=>j===first?i>=0&&i<5:delayed&&i>=7&&i<12);
    assert.deepEqual(check(c,start+i),expected);
    assert.deepEqual(check(c,start+i+97),expected);
    c.people.forEach((p,j)=>{
      if(expected[j])assert.equal(Q.attention(p,c.people[1-j],cat,start+i),'glance');
    });
  }
  assert.equal(JSON.stringify(c),before);
  for(const pair of [['tea','rest'],['rest','tea'],['tea','birds'],['birds','tea']]){
    const a=cast(...pair,token), expected=pair.map((x,i)=>x!=='tea'&&pair[1-i]==='tea');
    assert.deepEqual(check(a,start+1),expected);
    assert.deepEqual(check(a,start+8),[false,false]);
  }
  const a=cast('tea','tea',token);a.people[0].visible=false;
  assert.deepEqual(check(a,start+8),[false,false]);
}
