const assert=require('node:assert/strict')
const Life=require('../life'),Env=require('../env')
const start=Date.parse('2027-01-01T00:00:00+09:00'),end=start+365*86400000
const s={},offline={},found={}
for(let t=start;t<end;t+=Life.SLOT){
  Life.advance(s,t,t+Life.SLOT,Env.at)
  const h=s.livingHistory,r=h.practice?.notes.at(-1)
  if(!r||r.slot!==h.cursor)continue
  if(!found[r.id])found[r.id]=r.slot
  if(['lap','solo','sleeve'].includes(r.id)){
    assert.equal(h.actors['直义'].rite,'still')
    if(!r.solo)assert.equal(h.actors['尊氏'].scene,'shrine')
    const ms=r.slot*Life.SLOT+300000
    assert.equal(Life.moment(s,ms).id,r.id)
    assert.equal(Life.moment(s,ms+Life.SLOT),undefined)
    assert.equal(Life.moment({...s,away:{cat:true}},ms),undefined)
    assert(!r.lines.join('').includes('慧源'))
  }
}
console.log(found)
for(const id of ['lap','sleeve','solo','cake','wrap','wear','calendar','wait','leave','praise','quilt','wash','talk'])assert(found[id],id)
Life.advance(offline,start,end,Env.at)
assert.deepEqual(offline.livingHistory.practice,s.livingHistory.practice)
