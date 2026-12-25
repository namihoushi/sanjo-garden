'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../companionship.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const counts={touch:0,smile:0,silent:0,cat:0},seen=new Set();
for(let i=0;i<1800;i++){
  const date=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
  const ms=Date.parse(date)+720*60000,slot=ms/900000;
  const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',status:'active',scene:'veranda',since:slot-1,until:slot+1}]));
  const s={livingHistory:{seed:'quiet-sleeve-smile',cursor:slot,actors}};
  const g={date,period:'noon',minutes:721},before=JSON.stringify(s);
  const first=C.current(s,{...g,minutes:720}),who=C.quietSleeveSmile(s,g,ms+65000);
  if(first?.kind!=='sleeve'){assert.equal(who,null);continue;}
  counts.touch++;
  assert.equal(C.current(s,g),null);
  if(who){counts.smile++;seen.add(who);assert.equal(who,first.by==='bro'?'tada':'bro');}
  else counts.silent++;
  assert.equal(C.quietSleeveSmile(s,g,ms+82999),who);
  for(const offset of [0,64999,83000,120000])assert.equal(C.quietSleeveSmile(s,g,ms+offset),null);
  assert.equal(C.quietSleeveSmile(s,{...g,minutes:722},ms+65000),null);
  assert.equal(C.quietSleeveSmile(s,{...g,period:'night'},ms+65000),null);
  for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}}])
    assert.equal(C.quietSleeveSmile({...s,...patch},g,ms+65000),null);
  for(const patch of [{invitation:{}},{cursor:slot-1}])
    assert.equal(C.quietSleeveSmile({livingHistory:{...s.livingHistory,...patch}},g,ms+65000),null);
  for(const w of ['尊氏','直义'])for(const patch of [{id:'tea'},{id:'reading'},{status:'idle'},{scene:'study'},{since:slot+1},{until:slot},{until:Infinity}]){
    const changed={livingHistory:{...s.livingHistory,actors:{...actors,[w]:{...actors[w],...patch}}}};
    assert.equal(C.quietSleeveSmile(changed,g,ms+65000),null);
  }
  const catState={livingHistory:{...s.livingHistory,garden:{cat:{scene:'veranda',action:'near'}}}};
  assert.deepEqual(C.current(catState,g),{room:'veranda',kind:'nearby',cat:true});
  assert.equal(C.quietSleeveSmile(catState,g,ms+65000),who);
  if(who)counts.cat++;
  assert.equal(JSON.stringify(s),before);
}
assert.ok(counts.smile>0&&counts.silent>0&&counts.cat>0);assert.equal(seen.size,2);
const source=read('presentation.js');
const snippet=source.slice(source.indexOf('    const sharedSmile='),source.indexOf("    if(scene==='veranda'&&s.livingHistory?.practice?.clothDay"));
const run=new Function('scene','winterReading','SanjoLife','s','cast','talker','window','garden','calm','browsing','simMs','const isBrowsing=()=>browsing;\n'+snippet+'\nreturn smileBeat;');
for(const recipient of ['bro','tada'])for(const block of ['none','manual','voice','festival','historical','hidden','busy','company','winter','outdoor','not-calm','not-live','old-cache']){
  const people=['bro','tada'].map((id,n)=>({id,visible:true,pose:'sit',x:310+120*n,y:376})),cast={people,cat:{visible:true,x:480,y:390,action:'sleep'}};
  if(block==='hidden')people[0].visible=false;
  if(block==='busy')people[0].pose='read';
  if(block==='company')people[0].company='lean';
  if(block==='outdoor')people[0].outdoor=true;
  const before=JSON.stringify(cast);
  const win={SanjoCompanionship:{afterPlay:()=>false,quietPlaySmile:()=>null,...(block==='old-cache'?{}:{quietSleeveSmile:()=>recipient})},SanjoFestivalPlaying:()=>block==='festival',SanjoHistoricalPlaying:()=>block==='historical'};
  const shown=run('veranda',block==='winter',{visible:()=>block!=='not-live'},{},cast,()=>block==='voice'?'bro':null,win,()=>({}),block!=='not-calm',block==='manual',()=>0);
  assert.equal(shown,block==='none');assert.deepEqual(people.filter(p=>p.amused).map(p=>p.id),block==='none'?[recipient]:[]);
  for(const p of people)delete p.amused;
  assert.equal(JSON.stringify(cast),before);
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('Quiet sleeve reply samples:',counts);
