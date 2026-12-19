const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const {quiet,report}=require('../shuseki')
const cast=[{id:'bro',pose:'sit'},{id:'tada',pose:'read'}]
const g={period:'dusk',date:'2027-01-10'}
assert(quiet(g,{},cast))
for(const state of [{away:{bro:true}},{story:true},{storyCaption:'x'},{livingHistory:{invitation:{}}}]){
  assert(!quiet(g,state,cast))
}
assert(!quiet({...g,period:'night'},{},cast))
assert(!quiet(g,{},cast.slice(1)))
assert(!quiet(g,{},[cast[0],{id:'tada',pose:'sleep'}]))
assert.deepEqual(report(),{leaves:0,cats:0})
assert.deepEqual(report({day:{notes:[{},{}],cat:['a']}}),{leaves:1,cats:1})
const win={},s={chatSeen:{}}
const context=vm.createContext({window:win,s,garden(){},setInterval(){}})
for(const f of ['content/chat-topics.js','chat-engine.js'])vm.runInContext(fs.readFileSync(f,'utf8'),context)
const group=win.SanjoChatTopics.filter(t=>t.id.startsWith('shuseki-'))
assert.equal(group.length,4)
for(const t of group){
  const ctx={scene:t.when.scenes[0],g:{...g,period:'morning'}}
  assert(t.beats.every(b=>b.zh&&b.ja&&['A','B'].includes(b.who)))
  assert(win.SanjoChat.fits(t,ctx))
  assert(!win.SanjoChat.fits(t,{...ctx,scene:'bedroom'}))
  assert(!win.SanjoChat.fits(t,{...ctx,g}))
  s.chatSeen[t.id]=g.date
  assert(!win.SanjoChat.fits(t,ctx))
}
