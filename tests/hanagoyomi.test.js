const assert=require('node:assert/strict')
const fs=require('node:fs')
const {collect,cards}=require('../hanagoyomi')
assert.equal(cards.length,60)
assert.equal(new Set(cards.map(c=>c.src)).size,60)
for(const c of cards)assert(fs.existsSync(c.src))
assert.equal(cards.filter(c=>c.light).length,5)
const pages={}
for(const year of [2026,2027])for(let m=1;m<=12;m++)for(let d=1;d<=7;d++){
  const date=year+'-'+String(m).padStart(2,'0')+'-0'+d
  pages[date]={date,weather:'snow',notes:[{body:'甲'},{body:'乙'}],annals:['两人听雪'],cat:['猫']}
}
const copy=structuredClone(pages)
const rows=collect(pages)
assert(rows.every(r=>r.length===2&&r[0].date<r[1].date&&r[0].sky==='雪'))
assert.deepEqual(rows,collect(Object.fromEntries(Object.entries(pages).reverse())))
assert.deepEqual(pages,copy)
assert.equal(collect({'2026-02-12':{notes:[{body:'猫在看雪'}]}})[9][0].text,'猫在看雪')
assert.equal(collect({}).flat().length,0)
