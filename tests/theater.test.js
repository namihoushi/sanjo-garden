const assert=require('node:assert/strict')
const {choose}=require('../theater')
function act(season,since=4,kind='clear',stage='',override={},period='afternoon',invitation=null){
  const a={id:'rest',status:'active',scene:'veranda',since}
  return choose({actors:{尊氏:a,直义:{...a,...override}},culture:{plum:{stage}},invitation},
    {period,season:{name:season},weather:{kind}})
}
assert.equal(act('春'),0)
assert.equal(act('春',15),1)
assert.equal(act('春',4,'clear','bloom'),2)
assert.equal(act('夏'),3)
assert.equal(act('秋'),4)
assert.equal(act('冬'),5)
assert.equal(act('夏',4,'rain'),0)
for(const change of [{scene:'study'},{id:'tea'},{status:'walking'}]){
  assert.equal(act('冬',4,'snow','',change),-1)
}
assert.equal(act('冬',4,'snow','',{},'night'),-1)
assert.equal(act('冬',4,'snow','',{},'morning',{}),-1)

 // Recorded scenes must still match the actors and the physical setting.
 const date='2027-01-01',slot=100
 function recorded(act, actor={}, cat={scene:'veranda',action:'near'}, weather='clear', period='morning'){
   const a={id:'rest',status:'active',scene:'veranda',since:slot}
   const h={cursor:slot,actors:{尊氏:a,直义:{...a,...actor}},garden:{cat},banter:{act,date,slot}}
   const g={date,period,weather:{kind:weather},season:{name:'冬'}}
   const before=JSON.stringify(h)
   const result=choose(h,g)
   assert.equal(JSON.stringify(h),before)
   return result
 }
 assert.equal(recorded(8),8)
 assert.equal(recorded(8,{id:'tea'}),8)
 assert.equal(recorded(8,{id:'reading'}),-1)
 assert.equal(recorded(8,{scene:'study'}),-1)
 assert.equal(recorded(8,{status:'walking'}),-1)
 for(const act of [10,16]){
   assert.equal(recorded(act),act)
   assert.equal(recorded(act,{},null),-1)
   assert.equal(recorded(act,{},{scene:'study',action:'near'}),-1)
   assert.equal(recorded(act,{},{scene:'veranda',action:'sleep'}),-1)
 }
 assert.equal(recorded(11,{},null,'rain'),11)
 assert.equal(recorded(11),-1)
 assert.equal(recorded(12),12)
 assert.equal(recorded(12,{},null,'clear','afternoon'),-1)
 for(const act of [null,0,17,'8'])assert.equal(recorded(act),-1)
 