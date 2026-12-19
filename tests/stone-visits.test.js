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

 // Exercise the private selector with actual shared portrait events, including refusal.
 // Instrument a test-only module copy; production API and save shape stay unchanged.
 const fs=require('node:fs'),path=require('node:path')
 const source=fs.readFileSync(path.join(__dirname,'../life.js'),'utf8')
 const marker='const api = {advance,'
 assert(source.includes(marker))
 const fixture={exports:{}}
 new Function('module','exports','require',source.replace(marker,'const api = {visitStone,advance,'))(fixture,fixture.exports,p=>require('../'+p.replace(/^\.\//,'')))
 const visit=fixture.exports.visitStone
 for(const id of ['portrait-seen','portrait-question','portrait-decline']){
   let n=0
   for(let slot=200000;slot<200120;slot++){
     const h={actors:{尊氏:{id:'jizo',scene:'study',status:'active'},直义:{id:'listen',scene:'stream',status:'active'}},recent:[{id,slot:slot-1,participants:['尊氏','直义']}]}
     visit({livingHistory:h},h,{date:'2027-01-04',weather:{kind:'clear'}},slot)
     const row=h.stoneWords?.[0]
     if(row?.id!=='portraitGlad')continue
     n++
     assert(id!=='portrait-decline')
     assert.equal(row.who,'直义')
     assert.equal(row.sourceSlot,slot-1)
     assert.equal(h.recent.length,1)
     assert.equal(h.actors.直义.stoneVisit,slot)
   }
   assert(id==='portrait-decline'?n===0:n>0)
 }
 const S=require('../shuseki')
 assert(S.answer({who:'直义',id:'portraitGlad'},'明日也读书').includes('落笔'))
 assert(S.answer({who:'直义',id:'portraitGlad'},'不想说了').includes('点了点头'))
