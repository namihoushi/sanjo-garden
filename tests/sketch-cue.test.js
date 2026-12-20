const assert=require('node:assert/strict');
const M=require('../stage-model');
const slot=2000000, ms=slot*900000, date='2026-12-20';
const g={date,period:'noon',weather:{kind:'clear'}};
function fixture(){
  const h={cursor:slot,actors:{尊氏:{status:'active',scene:'veranda',id:'birds',since:slot-2},
    直义:{status:'active',scene:'veranda',id:'rest',since:slot-1}},
    recent:[{id:'plant-sketch-seen',fact:'plant-sketch-view',source:'simulation',scene:'veranda',slot,date,participants:['尊氏','直义']}]};
  return {h,g:JSON.parse(JSON.stringify(g)),cast:M.layout('veranda',{livingHistory:h})};
}
function cue(f,t=ms,scene='veranda'){return M.sketchCue(scene,f.h,f.g,t,f.cast.people)}
let f=fixture(), before=JSON.stringify(f);
assert.equal(cue(f),true);assert.equal(cue(f,ms+44999),true);assert.equal(cue(f,ms+45000),false);
assert.equal(cue(f,ms-1),false);assert.equal(cue(f,ms+900000),false);
assert.equal(cue(f,ms,'study'),false);assert.equal(JSON.stringify(f),before);
for(const change of [
 f=>f.h.recent[0].id='plant-sketch-decline',f=>f.h.recent[0].source='import',
 f=>f.h.recent[0].fact='private',f=>f.h.recent[0].slot--,f=>f.h.recent[0].date='2026-12-19',
 f=>f.h.recent[0].participants=['直义'],f=>f.h.recent[0].scene='study',f=>f.h.cursor--,
 f=>f.h.actors.直义.id='flowers',f=>f.h.actors.尊氏.id='look',f=>f.h.actors.直义.status='paused',
 f=>f.h.actors.直义.intent='routine',f=>f.h.actors.尊氏.scene='study',
 f=>f.g.weather.kind='rain',f=>f.g.period='night',f=>f.cast.people[0].visible=false,
 f=>f.cast.people[1].company='lean',f=>f.cast.people[1].pose='tea',f=>f.cast.people[1].outdoor=true,
 f=>f.cast.people[0].amused=true,f=>f.cast.people[0].x=900,f=>f.cast.people[0].y=500,
 f=>f.cast.people[0].id='tada',f=>f.h.recent=[]]){
  f=fixture();change(f);assert.equal(cue(f),false);
}
f=fixture();f.h.actors.尊氏.id='rest';assert.equal(cue(f),true);
// Subject is bound to the actual current accepted event; old saves stay generic.
const subject=f=>M.sketchSubject('veranda',f.h,f.g,ms,f.cast.people);
const generic=M.sketchInk('');
const motifs=new Set([generic]);
for(const stage of ['shoot','leaf','flower','fruit','dormant']){
  f=fixture();f.h.recent[0].sketchSubject=stage;f.h.garden={plant:{stage:'other'}};
  assert.equal(subject(f),stage);assert.equal(cue(f),true);
  const ink=M.sketchInk(stage);assert.ok(ink.startsWith('M'));assert.ok(!motifs.has(ink));motifs.add(ink);
  f.h.recent[0].source='import';assert.equal(subject(f),'');
}
for(const invalid of [undefined,null,'unknown','constructor','<svg>',{},['leaf']]){
  f=fixture();f.h.recent[0].sketchSubject=invalid;
  assert.equal(cue(f),true);assert.equal(subject(f),'');assert.equal(M.sketchInk(invalid),generic);
}
f=fixture();f.h.recent[0].sketchSubject='fruit';assert.equal(M.sketchSubject('veranda',f.h,f.g,ms+45000,f.cast.people),'');
console.log('sketch cue: actual accepted current-slot event, seated geometry, no mutation and expiry passed');
