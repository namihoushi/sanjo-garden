'use strict';
const assert=require('node:assert/strict');
const C=require('../companionship.js'),M=require('../stage-model.js');
const counts={watch:0,near:0,project:0,follow:0,solo:0};
for(let i=0;i<1000;i++){
  const slot=2000000+i,ms=slot*900000,g={period:'noon',minutes:727};
  const actors={'尊氏':{id:'birds',status:'active',scene:'veranda',intent:'project',since:slot-1,until:slot+1},
    '直义':{id:'rest',status:'active',scene:'veranda',intent:'rest',since:slot,until:slot+1}};
  for(const action of ['watch','near']){
    const s={livingHistory:{cursor:slot,seed:'near-cat',actors,garden:{cat:{scene:'veranda',action,changed:slot-1}},
      quiet:{cat:{id:'tada',scene:'veranda',changed:slot-1}}}};
    const {people,cat}=M.layout('veranda',s);
    if(action==='near'){
      const p=people.find(p=>p.id==='tada');cat.x=p.x+56;cat.y=p.y+14;
    }
    const at=(n=420000,state=s,cast=people,animal=cat)=>C.sharedCatAttention(state,g,cast,animal,ms+n);
    const before=JSON.stringify([s,people,cat]),cue=at();
    assert.equal(at(419999),null);assert.equal(at(438000),null);
    if(!cue)continue;
    counts[action]++;counts.project++;
    assert.deepEqual(cue.observers,[cue.first]);
    const late=at(431000);counts[late.observers.length?'follow':'solo']++;
    assert.equal(at(425000).observers.length,late.observers.length+1);
    assert.equal(JSON.stringify([s,people,cat]),before);
    for(const patch of [{id:'tea'},{intent:'routine'},{intent:'join'},{until:slot},{since:slot+1}]){
      const altered={livingHistory:{...s.livingHistory,actors:{...actors,'尊氏':{...actors['尊氏'],...patch}}}};
      assert.equal(at(420000,altered),null);
    }
    if(action==='near'){
      for(const patch of [{id:'bro'},{changed:slot},{scene:'study'}]){
        const altered={livingHistory:{...s.livingHistory,quiet:{cat:{...s.livingHistory.quiet.cat,...patch}}}};
        assert.equal(at(420000,altered),null);
      }
      assert.equal(at(420000,s,people,{...cat,x:cat.x+1}),null);
      assert.equal(at(420000,s,people,{...cat,y:cat.y+1}),null);
      assert.equal(at(420000,s,people,{...cat,action:'watch'}),null);
    }
  }
}
assert.ok(counts.watch>0&&counts.near>0&&counts.project>0&&counts.follow>0&&counts.solo>0);
console.log('Near-cat and bird-project cue:',counts);
