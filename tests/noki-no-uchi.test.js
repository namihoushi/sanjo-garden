'use strict';
// 軒の内 (Claude, 2027-01-02): in rain or snow a garden look (look / flowers) on the veranda is drawn seated on one's
// own 円座 facing out (watch, toward 1), not standing down in the wet garden. Clear / cloudy and other scenes unchanged.
const assert=require('node:assert/strict');
const M=require('../stage-model.js');
const slot=500,act=(id,scene='veranda')=>({id,scene,status:'active',intent:id==='flowers'?'project':'rest',since:slot,until:slot+2});
const lay=(b,t,kind,scene='veranda',opts={})=>M.layout(scene,{livingHistory:{cursor:slot,actors:{尊氏:act(b,scene),直义:act(t,scene)}}},
  {...opts,g:kind?{period:'noon',weather:{kind}}:null}).people;
const seat={bro:[440,376],tada:[291,375]};
for(const kind of ['rain','snow'])for(const [b,t] of [['look','look'],['look','flowers'],['look','rest'],['rain-listen','look']]){
  const people=lay(b,t,kind),before=JSON.stringify(people);
  for(const p of people){
    const id=p.id==='bro'?b:t;
    if(['look','flowers'].includes(id)){
      assert.deepEqual([p.pose,p.outdoor,p.toward,p.x,p.y],['watch',false,1,...seat[p.id]],kind+' '+b+'/'+t+' '+p.id);
    }
    assert.equal(p.outdoor,false);
  }
  assert.equal(JSON.stringify(people),before);
}
// Speaking while looking out in the rain turns to the brother like any seated watcher.
const talk=lay('look','look','rain','veranda',{speaker:'bro'});
assert.deepEqual([talk[0].pose,talk[0].toward],['talk',-1]);
assert.deepEqual([talk[1].pose,talk[1].toward],['turn',1]);
// Clear and cloudy days, and no weather at all (older callers), keep stepping down into the garden.
for(const kind of ['clear','cloudy',null]){
  const [bro,tada]=lay('look','look',kind);
  assert.deepEqual([bro.pose,bro.outdoor,bro.x,bro.y],['flowers',true,684,384]);
  assert.deepEqual([tada.pose,tada.outdoor,tada.x,tada.y],['flowers',true,562,392]);
}
// Only the veranda changes: the study keeps its own poses in the rain.
assert.deepEqual(lay('jizo','sutra','rain','study').map(p=>p.pose),['paint','write']);
console.log('Noki no uchi: wet-weather garden looks stay under the eaves; clear days unchanged');
