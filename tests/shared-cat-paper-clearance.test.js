'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const M=require('../stage-model.js'),C=require('../companionship.js');
const src=read('presentation.js');
// The gate itself plus the daily-props relocation it protects (the study visitor
// clearance added later is a separate scene and is false on the veranda).
const relocate=src.match(/\n    if\(daily&&!studyNapSeated&&[^\n]*\n/)?.[0];
assert.ok(relocate&&relocate.includes('!sharedCatPaperClear')&&relocate.includes('cat.x=195'));
const gate=require('./source-shape').statement(src,'    const sharedCatPaperClear=')+'\nconst studyVisitClear=false;'+relocate;
const clear=new Function('scene','paperProps','routineProps','SanjoLife','s','cat','story','cast','daily','studyNapSeated','verandaPaperClear',gate+'\nreturn sharedCatPaperClear;');
let n=0;
for(let i=0;i<1000;i++){
 const slot=2000000+i,ms=slot*900000,g={period:'noon',minutes:727};
 const actors={'尊氏':{id:'birds',status:'active',scene:'veranda',intent:'project',since:slot-1,until:slot+1},'直义':{id:'rest',status:'active',scene:'veranda',intent:'rest',since:slot,until:slot+1}};
 for(const action of ['watch','near']){
  const story={cursor:slot,seed:'paper-cat',actors,garden:{cat:{scene:'veranda',action,changed:slot}},quiet:{cat:{id:'tada',scene:'veranda',changed:slot}}};
  const s={livingHistory:story},cast=M.layout('veranda',s);
  if(action==='near'){const tada=cast.people.find(p=>p.id==='tada');cast.cat.x=tada.x+56;cast.cat.y=tada.y+14;}
  const before=JSON.stringify(cast);
  const call=(c,props='paper',routine='',visible=true,scene='veranda')=>clear(scene,props,routine,{visible:()=>visible},s,c.cat,story,c,props+routine,false,false);
  assert.equal(call(cast),true);assert.equal(JSON.stringify(cast),before);
  if(C.sharedCatAttention(s,g,cast.people,cast.cat,ms+420000))n++;
  for(const [paper,routine,visible] of [['paper','tray',true],['paper','',false]]){
    const copy=JSON.parse(before);assert.equal(call(copy,paper,routine,visible),false);assert.equal(copy.cat.x,195);
  }
  for(const patch of [{visible:false},{pose:'tea'},{company:'lean'},{outdoor:true}]){
    const copy=JSON.parse(before);Object.assign(copy.people[0],patch);assert.equal(call(copy),false);assert.equal(copy.cat.x,195);
  }
  const shifted=JSON.parse(before);shifted.cat.x=225;assert.equal(call(shifted),false);assert.equal(shifted.cat.x,195);
 }
}
assert.ok(n>0);
assert.ok(src.includes('calm&&(!daily||sharedCatPaperClear)&&!winterReading'));
const html=read('index.html'),sw=read('sw.js');for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('Paper-only shared cat clearance:',n);
