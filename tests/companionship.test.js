const assert=require('node:assert/strict');
const C=require('../companionship.js');
const M=require('../mountain-model.js');
const samples={both:0,three:0,separate:0};
let example;
for(let i=0;i<360;i++){
  const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  const g={date,period:'dawn',minutes:390};
  const s={away:{},livingHistory:{seed:'winter'}};
  const c=C.current(s,g);
  if(c?.sleep?.bro&&c.sleep.tada)samples.both++;
  if(c?.sleep?.near&&c.sleep.cat){samples.three++;example=g;}
  else samples.separate++;
  assert.deepEqual(C.current(s,g),c);
}
assert.ok(samples.three>=12&&samples.three<100);
assert.ok(samples.separate>240);
for(const [period,minutes] of [['night',1330],['morning',480]]){
  const other={...example,period,minutes};
  assert.ok(!C.current({},other)?.sleep?.near);
}
const s={away:{},livingHistory:{seed:'winter'}};
assert.ok(M.cast(s,example).every(p=>p.zone==='bedroom' && p.pose==='sleep'));
assert.ok(!C.current({...s,away:{cat:true}},example)?.sleep?.cat);
assert.equal(C.current({...s,away:{bro:true}},example),null);
assert.equal(C.current({...s,story:true},example),null);
const actors={'尊氏':{id:'tea',status:'active',scene:'veranda'},'直义':{id:'rest',status:'active',scene:'veranda'}};
const day={...example,period:'noon',minutes:720};
const types=new Set(), initiators=new Set();
for(let i=0;i<360;i++){
  const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  const p=C.current({livingHistory:{actors}},{...day,date});
  if(p?.kind){types.add(p.kind);initiators.add(p.by);}
}
assert.equal(types.size,3);
assert.equal(initiators.size,2);
actors['直义'].id='reading';
const reading={livingHistory:{actors,garden:{cat:{scene:'veranda',action:'near'}}}};
assert.equal(C.current(reading,day).kind,'page');
actors['直义'].scene='study';
assert.equal(C.current(reading,day),null);
console.log('Independent rest, rare shared dawn, cat choices, quiet gestures and their limits passed.');

{
  // A playful tug lasts one minute; a reply is optional and has its own initiator.
  // Exercise actual dates rather than inventing random results.
  const actors={'尊氏':{id:'look',status:'active',scene:'veranda'},
    '直义':{id:'rest',status:'active',scene:'veranda'}};
  const s={livingHistory:{seed:'sleeve-play',actors}};
  const before=JSON.stringify(s), firstBy=new Set(), repliedBy=new Set();
  let replies=0, quietEnds=0, plays=0, lean=0, sleeve=0;
  for(let i=0;i<720;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const g={date,period:'noon',minutes:720};
    const first=C.current(s,g);
    const at=n=>C.current(s,{...g,minutes:g.minutes+n});
    if(first?.kind==='lean'){
      lean++;
      assert.deepEqual(at(5),first);
      assert.equal(at(6),null);
    }
    if(first?.kind==='sleeve'){
      sleeve++;
      assert.deepEqual(at(0),first);
      for(let n=1;n<15;n++)assert.equal(at(n),null);
      const catState={livingHistory:{...s.livingHistory,garden:{cat:{scene:'veranda',action:'near'}}}};
      for(let n=1;n<15;n++)assert.deepEqual(C.current(catState,{...g,minutes:720+n}),{room:'veranda',kind:'nearby',cat:true});
      assert.equal(C.current({livingHistory:{...s.livingHistory,invitation:{}}},g),null);
      assert.equal(C.current({...s,away:{bro:true}},g),null);
      assert.equal(C.current({...s,story:true},g),null);
      const busy={livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],id:'reading'}}}};
      assert.equal(C.current(busy,g),null);
      // The overview follows the same short contact and returns to normal anchors.
      const held=M.cast(s,g),released=M.cast(s,{...g,minutes:721});
      assert.ok(held.every(p=>p.zone==='veranda'));
      assert.notDeepEqual(held.map(p=>p.foot),released.map(p=>p.foot));
    }
    if(first?.kind!=='play')continue;
    plays++; firstBy.add(first.by);
    assert.deepEqual(at(0),first);
    const reply=at(1);
    if(reply){
      replies++;repliedBy.add(reply.by);
      assert.equal(reply.kind,'play');
      assert.equal(reply.by,first.by==='bro'?'tada':'bro');
      assert.deepEqual(at(1),reply);
    }else quietEnds++;
    for(let n=2;n<15;n++)assert.equal(at(n),null);
    const catState={livingHistory:{...s.livingHistory,garden:{cat:{scene:'veranda',action:'near'}}}};
    assert.deepEqual(C.current(catState,{...g,minutes:722}),{room:'veranda',kind:'nearby',cat:true});
    assert.equal(C.current({...s,away:{tada:true}},g),null);
    assert.equal(C.current({...s,storyCaption:'story'},g),null);
    const occupied={livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],id:'reading'}}}};
    assert.equal(C.current(occupied,g),null);
    const gone={livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],scene:'study'}}}};
    assert.equal(C.current(gone,g),null);
  }
  assert.ok(plays>0&&replies>0&&quietEnds>0&&lean>0&&sleeve>0);
  assert.equal(firstBy.size,2);assert.equal(repliedBy.size,2);
  assert.equal(JSON.stringify(s),before);
  console.log('Play samples:',{plays,replies,quietEnds,lean,sleeve});
}

{
  const actors={'尊氏':{id:'look',status:'active',scene:'veranda'},
    '直义':{id:'rest',status:'active',scene:'veranda'}};
  const s={livingHistory:{seed:'sleeve-play',actors}};
  let smiled=0,unanswered=0;
  for(let i=0;i<720;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const g={date,period:'noon',minutes:720};
    const first=C.current(s,g),reply=C.current(s,{...g,minutes:721});
    const yes=first?.kind==='play'&&reply?.kind==='play';
    assert.equal(C.afterPlay(s,g),false);
    assert.equal(C.afterPlay(s,{...g,minutes:721}),yes);
    assert.equal(C.afterPlay(s,{...g,minutes:722}),yes);
    assert.equal(C.afterPlay(s,{...g,minutes:723}),false);
    if(first?.kind==='play'&&!yes)unanswered++;
    if(!yes)continue;
    smiled++;
    const at={...g,minutes:722};
    assert.equal(C.current(s,at),null);
    assert.equal(C.afterPlay({...s,story:true},at),false);
    assert.equal(C.afterPlay({...s,away:{bro:true}},at),false);
    assert.equal(C.afterPlay({...s,livingHistory:{...s.livingHistory,invitation:{}}},at),false);
    assert.equal(C.afterPlay({...s,livingHistory:{...s.livingHistory,actors:{...actors,'直义':{...actors['直义'],id:'reading'}}}},at),false);
  }
  assert.ok(smiled>0&&unanswered>0);
  console.log('Smile beats:',{smiled,unanswered});
}

{
  const actors={'尊氏':{id:'look',status:'active',scene:'veranda'},
    '直义':{id:'rest',status:'active',scene:'veranda'}};
  const s={livingHistory:{seed:'sleeve-play',actors,garden:{cat:{scene:'veranda',action:'near'}}}};
  const before=JSON.stringify(s);
  let paws=0,quiet=0;
  for(let i=0;i<720;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const g={date,period:'noon',minutes:720};
    const at=n=>({...g,minutes:g.minutes+n});
    const paw=C.catPaw(s,at(3));
    for(const n of [0,1,2,4,5,14])assert.equal(C.catPaw(s,at(n)),false);
    if(C.current(s,g)?.kind!=='play'){assert.equal(paw,false);continue;}
    if(!paw){quiet++;continue;}
    paws++;
    assert.equal(C.catPaw(s,at(3)),true);
    assert.equal(C.current(s,at(3)).kind,'nearby');
    assert.equal(C.catPaw({...s,away:{cat:true}},at(3)),false);
    assert.equal(C.catPaw({...s,away:{bro:true}},at(3)),false);
    assert.equal(C.catPaw({...s,story:true},at(3)),false);
    assert.equal(C.catPaw({...s,storyCaption:'story'},at(3)),false);
    assert.equal(C.catPaw({...s,livingHistory:{...s.livingHistory,invitation:{}}},at(3)),false);
    for(const cat of [{scene:'veranda',action:'sleep'},{scene:'study',action:'near'},undefined]){
      assert.equal(C.catPaw({...s,livingHistory:{...s.livingHistory,garden:{cat}}},at(3)),false);
    }
  }
  assert.ok(paws>0&&quiet>0);
  assert.equal(JSON.stringify(s),before);
  console.log('Independent cat paw samples:',{paws,quiet});
}

{
  const actors={'尊氏':{id:'rest',status:'active',scene:'veranda'},'直义':{id:'rest',status:'active',scene:'veranda'}};
  const s={livingHistory:{seed:'sleeve-play',actors,garden:{cat:{scene:'veranda',action:'near'}}}};
  const bro={id:'bro',visible:true,pose:'sit',x:438,y:376},tada={id:'tada',visible:true,pose:'sit',x:353,y:375};
  const people=[bro,tada],cat={visible:true,action:'near',x:494,y:390},before=JSON.stringify({s,people,cat});
  let b=0,t=0,ignored=0;
  for(let i=0;i<720;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const g={date,period:'noon',minutes:723},otherCat={...cat,x:409};
    const a=C.catObserver(s,g,people,cat),other=C.catObserver(s,g,people,otherCat);
    assert.ok(a===null||a==='bro');assert.ok(other===null||other==='tada');
    if(!C.catPaw(s,g)){assert.equal(a,null);assert.equal(other,null);continue;}
    if(a)b++;else ignored++;if(other)t++;
    assert.equal(C.catObserver(s,g,people,cat),a);
    assert.equal(C.catObserver(s,g,[...people].reverse(),cat),a);
    assert.equal(C.catObserver(s,{...g,minutes:724},people,cat),null);
    for(const c of [{visible:false},{action:'sleep'},{x:600},{y:450}])assert.equal(C.catObserver(s,g,people,{...cat,...c}),null);
    for(const p of [{visible:false},{outdoor:true},{company:'lean'},{pose:'read'},{pose:'doze'}])assert.equal(C.catObserver(s,g,[{...bro,...p},tada],cat),null);
    assert.equal(C.catObserver({...s,story:true},g,people,cat),null);
    assert.equal(C.catObserver({...s,away:{cat:true}},g,people,cat),null);
  }
  assert.ok(b>0&&t>0&&ignored>0);assert.equal(JSON.stringify({s,people,cat}),before);
  console.log('Cat observer samples:',{bro:b,tada:t,ignored});
}

{
  // A late quiet shoulder exchange only when both are independently resting.
  const actors={'尊氏':{id:'rest',status:'active',scene:'veranda'},
    '直义':{id:'rest',status:'active',scene:'veranda'}};
  const s={livingHistory:{seed:'quiet-shoulder',actors,garden:{cat:{scene:'veranda',action:'near'}}}};
  const before=JSON.stringify(s);
  let first=0,reply=0,alone=0;
  for(let i=0;i<720;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const g={date,period:'noon',minutes:720},at=n=>({...g,minutes:720+n});
    const a=C.current(s,at(8)),b=C.current(s,at(9));
    if(a?.kind!=='lean'){assert.equal(b.kind,'nearby');continue;}
    first++;
    assert.deepEqual(a,{room:'veranda',kind:'lean',by:'tada',cat:true});
    assert.deepEqual(C.current(s,at(8)),a);
    assert.equal(C.current(s,g).kind,'nearby');
    for(const n of [6,7,10,11,12,13,14])assert.equal(C.current(s,at(n)).kind,'nearby');
    if(b.kind==='lean'){reply++;assert.equal(b.by,'bro');}else {alone++;assert.equal(b.kind,'nearby');}
    for(const who of ['尊氏','直义']){
      for(const patch of [{id:'reading'},{id:'tea'},{scene:'study'},{status:'away'}]){
        const changed={livingHistory:{...s.livingHistory,actors:{...actors,[who]:{...actors[who],...patch}}}};
        assert.ok(C.current(changed,at(8))?.kind!=='lean');
        assert.ok(C.current(changed,at(9))?.kind!=='lean');
      }
    }
    for(const changed of [{...s,story:true},{...s,storyCaption:'story'},{...s,away:{bro:true}},{...s,away:{tada:true}},{livingHistory:{...s.livingHistory,invitation:{}}}]){
      assert.ok(C.current(changed,at(8))?.kind!=='lean');
      assert.ok(C.current(changed,at(9))?.kind!=='lean');
    }
    assert.ok(C.current(s,{...at(8),period:'night'})?.kind!=='lean');
    assert.equal(C.afterPlay(s,at(8)),false);
    assert.equal(C.catPaw(s,at(8)),false);
    const noCat={livingHistory:{...s.livingHistory,garden:{}}};
    assert.deepEqual(C.current(noCat,at(8)),{room:'veranda',kind:'lean',by:'tada',cat:false});
    assert.equal(C.current(noCat,at(10)),null);
  }
  assert.ok(first>0&&reply>0&&alone>0);
  assert.equal(JSON.stringify(s),before);
  console.log('Quiet shoulder samples:',{first,reply,alone});
}
