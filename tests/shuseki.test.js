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

const {answer}=require('../shuseki')
const pat={who:'尊氏',id:'pat'},read={who:'直义',id:'read'}
assert.match(answer(pat,'你明明就很想再来一次🤣'),/别笑.*伸手/)
assert.match(answer(read,'你觉得他会在哪个字上笑呢'),/末一个字/)
assert.match(answer(read,'放心，我绝对不会告诉哥哥'),/到这里/)
assert.match(answer(pat,'我今天好累'),/听你说/)
assert.match(answer(read,'我今天好累'),/我陪您/)
assert.notEqual(answer(pat,'抱抱'),answer(read,'抱抱'))
assert.doesNotMatch(answer(pat,'不想再被摸了吗？'),/伸手/)
assert.match(answer(read,'<svg onload=alert(1)>'),/颔首/)
