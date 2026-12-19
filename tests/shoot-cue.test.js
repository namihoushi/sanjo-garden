'use strict';
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const caption='新芽を見た。';
const g={date:'2027-03-10',period:'noon',weather:{kind:'clear'}};
const h={garden:{plant:{stage:'shoot'}},actors:{'尊氏':{status:'active',scene:'veranda',id:'rest'},'直义':{status:'active',scene:'veranda',id:'flowers'}},recent:[{id:'shoot-guess',date:g.date,text:caption}]};
const cast=M.layout('veranda',{livingHistory:h});
const cue=(scene='veranda',life=h,light=g,text=caption,people=cast.people)=>M.shootCue(scene,life,light,text,people);
const before=JSON.stringify({h,g,cast});
assert.equal(cue(),true);
assert.equal(cue('study'),false);
assert.equal(cue('veranda',h,g,''),false);
assert.equal(cue('veranda',h,g,'other dialogue'),false);
assert.equal(cue('veranda',h,{...g,date:'2027-03-11'}),false);
assert.equal(cue('veranda',h,{...g,period:'night'}),false);
assert.equal(cue('veranda',h,{...g,weather:{kind:'rain'}}),false);
assert.equal(cue('veranda',{...h,recent:[]}),false);
assert.equal(cue('veranda',{...h,garden:{plant:{stage:'leaf'}}}),false);
for(const who of ['尊氏','直义']){
  for(const patch of [{scene:'study'},{status:'ended'},{id:'reading'}]){
    assert.equal(cue('veranda',{...h,actors:{...h.actors,[who]:{...h.actors[who],...patch}}}),false);
  }
}
for(const patch of [{visible:false},{company:'lean'},{pose:'read'}]){
  assert.equal(cue('veranda',h,g,caption,[{...cast.people[0],...patch},cast.people[1]]),false);
}
assert.equal(cue('veranda',h,{...g,weather:{kind:'cloudy'}}),true);
assert.equal(JSON.stringify({h,g,cast}),before);
console.log('shoot cue ok');
