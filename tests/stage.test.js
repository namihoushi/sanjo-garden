const assert=require('node:assert/strict');
const stage=require('../stage-model.js');
const state={pose:'rest',away:{},livingHistory:{actors:{
  '尊氏':{id:'jizo',scene:'study',status:'active',since:1},
  '直义':{id:'reading',scene:'study',status:'active',since:1}},garden:{cat:{scene:'veranda',action:'sleep'}}}};
const before=JSON.stringify(state);
const study=stage.layout('study',state);
assert.deepEqual(study.people.map(p=>p.pose),['paint','read']);
assert.ok(study.people.every(p=>p.visible));
assert.ok(!study.cat.visible);
assert.deepEqual(stage.layout('veranda',state,{browse:true}).people.map(p=>p.visible),[false,false]);
assert.equal(stage.layout('veranda',state,{browse:true}).cat.visible,true);
assert.equal(stage.layout('study',state,{speaker:'bro'}).people[0].pose,'paint');
assert.equal(JSON.stringify(state),before,'camera and gestures do not change life state');
const rest={pose:'sleep',away:{}};
assert.ok(stage.layout('bedroom',rest).people.every(p=>p.pose==='recline'));
assert.ok(stage.layout('bedroom',rest,{browse:true}).people.every(p=>!p.visible));
for(const sites of Object.values(stage.objectSites)){
  for(const [name,rect] of Object.entries(sites)){
    assert.ok(stage.labels[name]);
    const [x,y,w,h]=stage.crop(rect);
    assert.ok(x>=0 && y>=0 && x+w<=800 && y+h<=450);
    assert.ok(Math.abs(w/h-16/9)<.02);
  }
}
const teaAndFlowers={livingHistory:{actors:{
  '尊氏':{id:'tea',scene:'veranda',status:'active'},
  '直义':{id:'flowers',scene:'veranda',status:'active'}},garden:{}}};
const view=stage.layout('veranda',teaAndFlowers,{speaker:'tada'});
assert.deepEqual(view.people.map(p=>p.pose),['tea','flowers']);
assert.ok(Math.abs(view.people[0].x-view.people[1].x)>=120);
teaAndFlowers.livingHistory.actors['尊氏'].id='look';
const pair=stage.layout('veranda',teaAndFlowers);
assert.ok(Math.abs(pair.people[0].x-pair.people[1].x)>=120);
assert.equal(Object.keys(stage.spaces).length,7);
// 炉端 (Claude): both sit either side of the hearth, never on top of it (hearth x 278–522 in assets/robata.svg)
const fireside={livingHistory:{actors:{
  '尊氏':{id:'hearth',scene:'robata',status:'active'},
  '直义':{id:'hearth',scene:'robata',status:'active'}},garden:{cat:{scene:'robata',action:'sleep'}}}};
const warm=stage.layout('robata',fireside);
assert.deepEqual(warm.people.map(p=>[p.visible,p.pose]),[[true,'sit'],[true,'sit']]);
assert.ok(warm.people.every(p=>p.x<278-40||p.x>522+40),'nobody sits in the hearth');
assert.ok(warm.cat.visible && (warm.cat.x<278||warm.cat.x>522));
assert.ok(stage.objectSites.robata.irori && stage.labels.irori && stage.labels.pot && stage.labels.lattice);
// 小佛堂 (Claude): both kneel on the 円座, never in front of the 厨子 and incense table (x 322–478 in assets/shrine.svg)
const prayer={livingHistory:{actors:{
  '尊氏':{id:'incense',scene:'shrine',status:'active'},
  '直义':{id:'incense',scene:'shrine',status:'active'}},garden:{cat:{scene:'veranda',action:'sleep'}}}};
const still=stage.layout('shrine',prayer);
assert.deepEqual(still.people.map(p=>[p.visible,p.pose]),[[true,'sit'],[true,'sit']]);
assert.ok(still.people.every(p=>p.x<322-40||p.x>478+40),'nobody kneels on the altar');
assert.ok(!still.cat.visible);
assert.ok(['zushi','tomyo','koro','kyozukue'].every(k=>stage.objectSites.shrine[k]&&stage.labels[k]));
console.log('Seven scenes, independent actor visibility, pose mapping, crop bounds and unchanged life state passed.');
