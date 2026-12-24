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
// 廊下の円座 (Claude): seated on the veranda both stay on the boards and on their 円座 in assets/veranda.svg;
// looking at the camellia they stand in the garden, beyond the boards' edge (x 470→540 over art y 320→450, art at stage y −10)
{
  const fs=require('fs'),path=require('path');
  const art=fs.readFileSync(path.join(__dirname,'..','assets','veranda.svg'),'utf8');
  const seats=[...art.matchAll(/<ellipse cx="(\d+)" cy="(\d+)" rx="44" ry="12" fill="#c9b27c"/g)].map(m=>[+m[1],+m[2]]);
  assert.equal(seats.length,2,'two 円座 on the veranda');
  const edge=y=>470+70*(y+10-320)/130;
  const sitting={livingHistory:{actors:{
    '尊氏':{id:'birds',scene:'veranda',status:'active'},
    '直义':{id:'rest',scene:'veranda',status:'active'}},garden:{}}};
  const sat=stage.layout('veranda',sitting);
  for(const p of sat.people){
    assert.ok(!p.outdoor,'seated on the boards');
    assert.ok(p.x+73*p.scale<=edge(p.y),p.id+' robe stays on the boards');
    assert.ok(seats.some(([cx,cy])=>Math.abs(cx-p.x)<=4&&cy-10-p.y>=3&&cy-10-p.y<=12),p.id+' sits on a 円座');
  }
  for(const both of [false,true]){
    const looking={livingHistory:{actors:{
      '尊氏':{id:both?'look':'birds',scene:'veranda',status:'active'},
      '直义':{id:'flowers',scene:'veranda',status:'active'}},garden:{}}};
    for(const p of stage.layout('veranda',looking).people.filter(p=>p.pose==='flowers')){
      assert.ok(p.outdoor,'stands in the garden to look at the flowers');
      assert.ok(p.x-55*p.scale>=edge(p.y),p.id+' stands clear of the boards');
    }
  }
}
// 炉端 (Claude): both sit either side of the hearth, never on top of it (hearth x 278–522 in assets/robata.svg)
const fireside={livingHistory:{actors:{
  '尊氏':{id:'hearth',scene:'robata',status:'active'},
  '直义':{id:'hearth',scene:'robata',status:'active'}},garden:{cat:{scene:'robata',action:'sleep'}}}};
const warm=stage.layout('robata',fireside);
assert.deepEqual(warm.people.map(p=>[p.visible,p.pose]),[[true,'sit'],[true,'sit']]);
assert.ok(warm.people.every(p=>p.x<278-40||p.x>522+40),'nobody sits in the hearth');
assert.ok(warm.cat.visible && (warm.cat.x<278||warm.cat.x>522));
assert.ok(stage.objectSites.robata.irori && stage.labels.irori && stage.labels.pot && stage.labels.lattice);
// 炉端の円座 (Claude, 2026-12-20): by the hearth too, each robe rests on the back half of a 円座 clear of the hearth frame
{
  const art=require('fs').readFileSync(require('path').join(__dirname,'..','assets','robata.svg'),'utf8');
  const seats=[...art.matchAll(/<ellipse cx="(\d+)" cy="(\d+)" rx="44" ry="11" fill="#b49a62"/g)].map(m=>[+m[1],+m[2]]);
  assert.equal(seats.length,3,'two 円座 by the hearth, plus the outer 隣座 (#309)');
  assert.ok(seats.every(([cx])=>cx+44<278||cx-44>522),'no 円座 on the hearth frame');
  for(const p of warm.people)
    assert.ok(seats.some(([cx,cy])=>Math.abs(cx-p.x)<=4&&cy-10-p.y>=3&&cy-10-p.y<=12),p.id+' sits on a 円座');
  // 第三の円座 (Claude, 2026-12-24): #309's outer seat is painted in the art too
  const [ox,oy]=stage.hearthOuterSeat;
  assert.ok(seats.some(([cx,cy])=>Math.abs(cx-ox)<=4&&cy-10-oy>=3&&cy-10-oy<=12),'the outer 隣座 sits on a 円座');
}
// 小佛堂 (Claude): both kneel on the 円座, never in front of the 厨子 and incense table (x 322–478 in assets/shrine.svg)
const prayer={livingHistory:{actors:{
  '尊氏':{id:'incense',scene:'shrine',status:'active'},
  '直义':{id:'incense',scene:'shrine',status:'active'}},garden:{cat:{scene:'veranda',action:'sleep'}}}};
const still=stage.layout('shrine',prayer);
assert.deepEqual(still.people.map(p=>[p.visible,p.pose]),[[true,'sit'],[true,'sit']]);
assert.ok(still.people.every(p=>p.x<322-40||p.x>478+40),'nobody kneels on the altar');
assert.ok(!still.cat.visible);
// 小佛堂の円座 (Claude, 2026-12-20): kneeling, each robe rests on the back half of its 円座, as on the veranda
{
  const art=require('fs').readFileSync(require('path').join(__dirname,'..','assets','shrine.svg'),'utf8');
  const seats=[...art.matchAll(/<ellipse cx="(\d+)" cy="(\d+)" rx="44" ry="11" fill="#b49a62"/g)].map(m=>[+m[1],+m[2]]);
  assert.equal(seats.length,2,'two 円座 in the shrine');
  for(const p of still.people)
    assert.ok(seats.some(([cx,cy])=>Math.abs(cx-p.x)<=4&&cy-10-p.y>=3&&cy-10-p.y<=12),p.id+' kneels on a 円座');
}
assert.ok(['zushi','tomyo','koro','kyozukue'].every(k=>stage.objectSites.shrine[k]&&stage.labels[k]));
console.log('Seven scenes, independent actor visibility, pose mapping, crop bounds and unchanged life state passed.');
