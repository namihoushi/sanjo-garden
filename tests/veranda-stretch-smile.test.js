'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../companionship.js'),M=require('../stage-model.js');
const g={period:'noon',minutes:727};
const counts={bro:0,tada:0,quiet:0};
for(let i=0;i<400;i++){
  const slot=2000000+i,ms=slot*900000;
  const actor={id:'rest',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1};
  const s={livingHistory:{cursor:slot,seed:'stretch-smile',actors:{'尊氏':{...actor},'直义':{...actor}},garden:{cat:{scene:'veranda',action:'stretch',changed:slot}}}};
  const cast=M.layout('veranda',s),before=JSON.stringify([s,cast]);
  const at=age=>C.sharedCatAttention(s,g,cast.people,cast.cat,ms+age);
  const smile=age=>C.stretchSmile(s,at(age),ms+age);
  assert.equal(smile(426999),null);
  assert.equal(smile(431000),null);
  assert.equal(smile(427000),smile(430999));
  const who=smile(427000),cue=at(427000);
  if(who){
    assert.equal(who,cue.first);
    counts[who]++;
    assert.equal(C.stretchSmile(s,{first:who,observers:['bro','tada']},ms+427000),null);
    s.livingHistory.garden.cat.action='watch';assert.equal(C.stretchSmile(s,cue,ms+427000),null);
    s.livingHistory.garden.cat.action='stretch';
    s.livingHistory.invitation={};assert.equal(C.stretchSmile(s,cue,ms+427000),null);delete s.livingHistory.invitation;
    s.away={cat:true};assert.equal(C.stretchSmile(s,cue,ms+427000),null);delete s.away;
    s.livingHistory.garden.cat.changed--;assert.equal(C.stretchSmile(s,cue,ms+427000),null);s.livingHistory.garden.cat.changed++;
  }else if(cue)counts.quiet++;
  assert.equal(JSON.stringify([s,cast]),before);
}
assert.ok(counts.bro>0&&counts.tada>0&&counts.quiet>0);
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const src=read('presentation.js'),gate=require('./source-shape').statement(src,'    const stretchSmile=');
const call=new Function('sharedCat','document','window','s','simMs',gate+'\nreturn stretchSmile;');
assert.equal(call({first:'bro'},{hidden:true},{SanjoCompanionship:C},{},()=>0),false);
assert.equal(call(null,{hidden:false},{SanjoCompanionship:C},{},()=>0),null);
const beat=src.match(/if\(p\.id===stretchSmile\)\{[^}]+\}/)?.[0];
assert.ok(beat);
const apply=new Function('p','stretchSmile',beat+';return p;');
assert.deepEqual(apply({id:'bro',catWatch:true},'bro'),{id:'bro',catWatch:false,amused:true});
assert.deepEqual(apply({id:'tada',catWatch:false},'bro'),{id:'tada',catWatch:false});
for(const name of ['presentation','companionship']){
 const version=read('index.html').match(new RegExp(name+'\\.js\\?v=\\d+'))?.[0];
 assert.ok(version&&read('sw.js').includes(version));
}
console.log('stretch smile',counts);
