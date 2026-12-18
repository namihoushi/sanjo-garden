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
