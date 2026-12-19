const assert=require('node:assert/strict')
const Life=require('../life'),Env=require('../env')
const start=Date.parse('2027-01-01T00:00:00+09:00'),end=start+90*86400000
const online={},offline={},seen=new Set()
for(let t=start;t<end;t+=Life.SLOT){
  Life.advance(online,t,t+Life.SLOT,Env.at)
  const h=online.livingHistory,r=h.stoneWords?.at(-1)
  if(!r||r.slot!==h.cursor)continue
  seen.add(r.who)
  assert.equal(h.actors[r.who].stoneVisit,r.slot)
  assert.equal(Object.values(h.actors).filter(a=>a.scene==='stream').length,1)
  assert(!['rain','snow'].includes(Env.at(t+Life.SLOT).weather.kind))
  assert(![...h.recent,...(h.milestones||[])].some(e=>e===r||e.stoneVisit||e.sourceSlot===r.slot))
  if(r.sourceSlot){
    const source=h.recent.find(e=>e.slot===r.sourceSlot&&e.participants.length===2)
    assert(source)
    if(r.id==='later'){
      assert(h.recent.some(e=>e.slot===r.sourceSlot&&e.id==='decline'&&e.participants[0]==='尊氏'))
      seen.add('告状')
    }
  }
}
assert.deepEqual(seen,new Set(['尊氏','直义','告状']))
Life.advance(offline,start,end,Env.at)
assert.equal(offline.livingHistory.stoneWords.length,12)
assert.deepEqual(online.livingHistory.stoneWords,offline.livingHistory.stoneWords)
const away={away:{bro:true}}
Life.advance(away,start,end,Env.at)
assert(!away.livingHistory.stoneWords)
console.log('90 days OK')
