const assert=require('node:assert/strict')
const Life=require('../life'),Env=require('../env')
const start=Date.parse('2027-01-01T00:00:00+09:00'),end=start+90*86400000
function initial(){
  const s={}
  Life.advance(s,start,start,Env.at)
  s.livingHistory.stoneInbox={'直义':{text:'我今天好累',slot:start/Life.SLOT}}
  return s
}
const online=initial(),offline=initial(),seen=new Set(),messages=[]
for(let t=start+Life.SLOT;t<=end;t+=Life.SLOT){
  Life.advance(online,t-Life.SLOT,t,Env.at)
  const h=online.livingHistory
  for(const [who,a] of Object.entries(h.actors)){
    if(a.riteSlot!==t/Life.SLOT)continue
    assert.equal(a.scene,'shrine')
    assert(!['rain','snow'].includes(Env.at(t).weather.kind))
    assert((who==='尊氏'?['bloom','lamp','road']:['still','sutra','beads']).includes(a.rite))
    seen.add(a.rite)
    assert.equal(Life.observance(a,t).action,'焚香合掌')
    assert.equal(Life.observance(a,t+300000).action,Life.rites[a.rite][0])
    assert(Life.observance(a,t+800000).bow)
    assert.equal(Life.observance(a,t+900000),undefined)
  }
  const row=h.stoneWords?.at(-1)
  if(row?.slot===h.cursor&&(row.letter||row.id.endsWith('Recall')))messages.push(row)
  assert(!h.recent.some(e=>e.text.includes('我今天好累')))
}
assert.equal(seen.size,6)
assert.deepEqual(messages.map(r=>r.id),['tadaNote','tadaRecall'])
assert.notEqual(messages[0].date,messages[1].date)
Life.advance(offline,start,end,Env.at)
assert.deepEqual(offline.livingHistory.hallLeaves,online.livingHistory.hallLeaves)
assert.deepEqual(offline.livingHistory.stoneWords,online.livingHistory.stoneWords)
assert.equal(offline.livingHistory.hallLeaves.length,12)
console.log('90 days, six rites, private delivery and later recall OK')

{
  // The reciter may rest after reading without changing the chosen rite, section or slot.
  const slot=2000000,t=slot*Life.SLOT;
  for(const section of [undefined,1,8]){
    const a={id:'incense',scene:'shrine',status:'active',rite:'sutra',riteSlot:slot,section};
    const before=JSON.stringify(a);
    assert.equal(Life.observance(a,t+89999).action,'焚香合掌');
    assert.equal(Life.observance(a,t+90000).pose,'read');
    assert.equal(Life.observance(a,t+749999).pose,'read');
    for(const age of [750000,755000,779999]){
      const o=Life.observance(a,t+age);
      assert.deepEqual(o,{action:'掩卷静坐',line:'暂且掩卷，静坐片刻。',pose:'sit'});
      assert.equal(o.bow,undefined);
    }
    assert.equal(Life.observance(a,t+780000).bow,true);
    assert.equal(Life.observance(a,t+869999).bow,true);
    assert.equal(Life.observance(a,t+899999).pose,'watch');
    assert.equal(Life.observance(a,t+900000),undefined);
    assert.equal(JSON.stringify(a),before);
    for(const invalid of [{status:'idle'},{scene:'study'},{id:'reading'},{riteSlot:slot-1}]){
      assert.equal(Life.observance({...a,...invalid},t+755000),undefined);
    }
    for(const rite of ['still','beads','bloom','lamp','road']){
      const b={...a,rite};
      assert.equal(Life.observance(b,t+755000).action,Life.rites[rite][0]);
    }
  }
}

{
  // A lamp observance has its own quiet looking phase, not a new daily activity.
  const slot=2000000,t=slot*Life.SLOT;
  const a={id:'incense',scene:'shrine',status:'active',rite:'lamp',riteSlot:slot};
  const before=JSON.stringify(a);
  for(const age of [90000,539999,660000,779999]){
    const o=Life.observance(a,t+age);
    assert.equal(o.action,Life.rites.lamp[0]);
    assert.equal(o.pose,'sit');
  }
  for(const age of [540000,600000,659999]){
    assert.deepEqual(Life.observance(a,t+age),{action:'静观灯火',line:'放下合掌的双手，静静看着灯火。',pose:'watch'});
    for(const rite of ['bloom','road','sutra','still','beads']){
      assert.equal(Life.observance({...a,rite},t+age).action,Life.rites[rite][0]);
    }
  }
  assert.equal(Life.observance(a,t+780000).bow,true);
  assert.equal(Life.observance(a,t+900000),undefined);
  for(const invalid of [{status:'idle'},{scene:'study'},{id:'reading'},{riteSlot:slot-1}]){
    assert.equal(Life.observance({...a,...invalid},t+600000),undefined);
  }
  assert.equal(JSON.stringify(a),before);
}

{
  // All six rites end with a short quiet interval after the bow, even when alone.
  const slot=2000000,t=slot*Life.SLOT;
  for(const rite of Object.keys(Life.rites)){
    const a=Object.freeze({id:'incense',scene:'shrine',status:'active',rite,riteSlot:slot,section:3});
    for(const age of [780000,800000,869999])assert.equal(Life.observance(a,t+age).bow,true);
    for(const age of [870000,885000,899999]){
      assert.deepEqual(Life.observance(a,t+age),{action:'礼毕稍坐',line:'礼毕，放下双手，静坐片刻。',pose:'watch'});
      for(const invalid of [{status:'idle'},{scene:'study'},{id:'reading'},{riteSlot:slot-1},{rite:'unknown'}])
        assert.equal(Life.observance({...a,...invalid},t+age),undefined);
    }
    assert.equal(Life.observance(a,t+900000),undefined);
    assert.equal(a.section,3);
  }
}

{
  // A brief pause in bead recitation is a presentation phase, not progress or a new rite.
  const slot=2000000,t=slot*Life.SLOT;
  const a=Object.freeze({id:'incense',scene:'shrine',status:'active',rite:'beads',riteSlot:slot});
  for(const age of [90000,689999,720000,779999]){
    const o=Life.observance(a,t+age);
    assert.equal(o.action,Life.rites.beads[0]);
    assert.equal(o.pose,'sit');
  }
  for(const age of [690000,705000,719999]){
    assert.deepEqual(Life.observance(a,t+age),{action:'持珠稍歇',line:'指间稍歇，仍默然端坐。',pose:'watch'});
    for(const rite of ['still','sutra','lamp','bloom','road'])
      assert.equal(Life.observance({...a,rite},t+age).action,Life.rites[rite][0]);
    for(const invalid of [{status:'idle'},{scene:'study'},{id:'reading'},{riteSlot:slot-1}])
      assert.equal(Life.observance({...a,...invalid},t+age),undefined);
  }
  assert.equal(Life.observance(a,t+780000).bow,true);
  assert.equal(Life.observance(a,t+870000).action,'礼毕稍坐');
  assert.equal(Life.observance(a,t+900000),undefined);
}
