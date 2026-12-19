const assert=require('node:assert/strict')
const Life=require('../life'),Env=require('../env'),Book=require('../daybook')
const {choose}=require('../theater')
const start=Date.parse('2026-01-01T00:00Z'),day=86400000
const fresh=()=>({livingHistory:{seed:'袖'}})
const state=fresh(),batch=fresh()
let last,events=0
const types=new Set()
for(let i=0;i<365;i++){
  const t=start+i*day
  Life.advance(state,t,t+day,Env.at)
  for(const row of state.livingHistory.recent){
    if(!row.id.startsWith('sleeve-')||row.slot<=last?.slot)continue
    const act=Number(row.id.slice(7))
    if(act>=9&&act<=12){
      assert([6,7,13,14].includes(last.act))
      assert(row.slot-last.slot>=3&&row.slot-last.slot<=192)
    }else if(last)assert(row.slot-last.slot>=288)
    types.add(act)
    last={act,slot:row.slot}
    events++
  }
}
Life.advance(batch,start,start+365*day,Env.at)
assert.deepEqual(batch,state)
assert(types.size>=8)
for(let act=6;act<=16;act++){
  const date='2027-01-01',slot=100
  const a={scene:'veranda',status:'active',id:'rest',since:slot}
  const h={cursor:slot,actors:{尊氏:a,直义:a},garden:{cat:{scene:'veranda',action:'near'}},banter:{act,date,slot},
    recent:[{date,slot,id:'sleeve-'+act,participants:['尊氏','直义']}]}
  const g={date,weather:{kind:act===11?'rain':'clear'},period:'morning',minutes:1260}
  assert.equal(choose(h,g),act)
  const s={daybook:{start:date,last:'',pages:{}}}
  Book.observe(s,h,g,slot)
  const [x,y]=s.daybook.pages[date].notes
  assert.notEqual(x.body,y.body)
  assert(x.topics.includes('sleeve-'+act)&&y.topics.includes('sleeve-'+act))
}
console.log(events, types)
