'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../companionship.js'),M=require('../stage-model.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const counts={eligible:0,bro:0,tada:0,follow:0,solo:0};
let sample;
for(let i=0;i<1000;i++){
  const slot=2000000+i,ms=slot*900000;
  const actors=Object.fromEntries(['尊氏','直义'].map((w,j)=>[w,{id:(i+j)%2?'rest':'birds',status:'active',scene:'veranda',intent:'rest',since:slot,until:slot+1}]));
  const s={livingHistory:{cursor:slot,seed:'shared-cat',actors,garden:{cat:{scene:'veranda',action:'watch',changed:slot}}}};
  const g={period:'noon',minutes:727},cast=M.layout('veranda',s),{people,cat}=cast;
  const at=n=>C.sharedCatAttention(s,g,people,cat,ms+n);
  const before=JSON.stringify([s,cast]),early=at(420000);
  assert.equal(at(419999),null);assert.equal(at(438000),null);
  if(!early){assert.equal(at(425000),null);continue;}
  counts.eligible++;counts[early.first]++;
  assert.deepEqual(early.observers,[early.first]);
  const mid=at(425000),late=at(431000),other=early.first==='bro'?'tada':'bro';
  assert.equal(mid.first,early.first);assert.equal(late.first,early.first);
  assert.deepEqual(mid.observers,late.observers.length?[early.first,other]:[early.first]);
  assert.deepEqual(late.observers,late.observers.length?[other]:[]);
  assert.deepEqual(at(437999),late);
  counts[late.observers.length?'follow':'solo']++;
  assert.equal(JSON.stringify([s,cast]),before);
  sample={s,g,people,cat,ms};
}
assert.ok(counts.bro>0&&counts.tada>0&&counts.follow>0&&counts.solo>0);
const {s,g,people,cat,ms}=sample;
const at=(state=s,clock=g,p=people,c=cat)=>C.sharedCatAttention(state,clock,p,c,ms+425000);
for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}},{away:{cat:true}}])assert.equal(at({...s,...patch}),null);
for(const patch of [{invitation:{}},{cursor:s.livingHistory.cursor-1},{garden:{cat:{...s.livingHistory.garden.cat,action:'sleep'}}},{garden:{cat:{...s.livingHistory.garden.cat,changed:s.livingHistory.cursor+1}}}])assert.equal(at({livingHistory:{...s.livingHistory,...patch}}),null);
for(const patch of [{period:'night'},{minutes:728}])assert.equal(at(s,{...g,...patch}),null);
for(const patch of [{visible:false},{action:'sleep'},{x:600},{y:450}])assert.equal(at(s,g,people,{...cat,...patch}),null);
for(const id of ['bro','tada'])for(const patch of [{visible:false},{company:'lean'},{amused:true},{outdoor:true},{pose:'tea'},{token:-1},{toward:0},{x:NaN}])assert.equal(at(s,g,people.map(p=>p.id===id?{...p,...patch}:p)),null);
for(const name of ['尊氏','直义'])for(const patch of [{status:'idle'},{scene:'study'},{id:'tea'},{intent:'join'},{until:s.livingHistory.cursor}])assert.equal(at({livingHistory:{...s.livingHistory,actors:{...s.livingHistory.actors,[name]:{...s.livingHistory.actors[name],...patch}}}}),null);
const src=read('presentation.js');
const gate=require('./source-shape').statement(src,'    const sharedCat=');
const call=new Function('quietCatLook','browsing','window','cast','artwork','s','light','cat','simMs','const isBrowsing=()=>browsing;\n'+gate+'\nreturn sharedCat;');
for(const block of ['none','manual','quiet','festival','historical','art']){
 const win={SanjoCompanionship:C,SanjoFestivalPlaying:()=>block==='festival',SanjoHistoricalPlaying:()=>block==='historical'};
 const art=block==='art'?{bro:{[people.find(p=>p.id==='bro').pose]:{expression:'custom'}}}:{};
 assert.equal(!!call(block!=='quiet',block==='manual',win,{people},art,s,g,cat,()=>ms+425000),block==='none');
}
assert.ok(src.includes('!sharedCat&&quietCatLook'));
assert.ok(src.includes('sharedCat?.observers?.includes(p.id)'));
assert.ok(/!voice && !sharedCat && [^;]*SanjoLife\.visible\(s\)/.test(src),'shared cat attention still suppresses companionship gestures');
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('Shared attention:',counts);