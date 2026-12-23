'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../companionship.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const count={play:0,contact:0,smile:0,rest:0}, seen=new Set();
for(let i=0;i<5000;i++){
  const date=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
  const ms=Date.parse(date)+720*60000,slot=ms/900000;
  const actors=Object.fromEntries(['尊氏','直义'].map(w=>[w,{id:'rest',status:'active',scene:'veranda',since:slot-1,until:slot+1}]));
  const s={livingHistory:{seed:'quiet-play-smile',cursor:slot,actors}};
  const g={date,period:'noon',minutes:721};
  const before=JSON.stringify(s),first=C.current(s,{...g,minutes:720}),reply=C.current(s,g);
  const who=C.quietPlaySmile(s,g,ms+65000);
  if(first?.kind!=='play'){assert.equal(who,null);continue;}
  count.play++;
  if(reply?.kind==='play'){count.contact++;assert.equal(who,null);continue;}
  if(who){count.smile++;seen.add(who);assert.equal(who,first.by==='bro'?'tada':'bro');}
  else count.rest++;
  assert.equal(C.quietPlaySmile(s,g,ms+82999),who);
  assert.equal(C.quietPlaySmile(s,g,ms+64999),null);
  assert.equal(C.quietPlaySmile(s,g,ms+83000),null);
  assert.equal(C.quietPlaySmile(s,{...g,minutes:722},ms+65000),null);
  assert.equal(C.quietPlaySmile(s,{...g,period:'night'},ms+65000),null);
  assert.equal(C.afterPlay(s,g),false);
  assert.equal(reply,null);
  for(const patch of [{story:true},{storyCaption:'story'},{away:{bro:true}},{away:{tada:true}}])
    assert.equal(C.quietPlaySmile({...s,...patch},g,ms+65000),null);
  for(const patch of [{invitation:{}},{cursor:slot-1}])
    assert.equal(C.quietPlaySmile({livingHistory:{...s.livingHistory,...patch}},g,ms+65000),null);
  for(const w of ['尊氏','直义'])for(const patch of [{id:'tea'},{id:'reading'},{status:'idle'},{scene:'study'},{since:slot+1},{until:slot}]){
    const changed={livingHistory:{...s.livingHistory,actors:{...actors,[w]:{...actors[w],...patch}}}};
    assert.equal(C.quietPlaySmile(changed,g,ms+65000),null);
  }
  assert.equal(JSON.stringify(s),before);
}
assert.ok(count.smile>0&&count.rest>0&&count.contact>0);assert.equal(seen.size,2);
const source=read('presentation.js');
const snippet=source.slice(source.indexOf('    const sharedSmile='),source.indexOf("    if(scene==='veranda'&&s.livingHistory?.practice?.clothDay"));
const run=new Function('scene','winterReading','SanjoLife','s','cast','talker','window','garden','calm','browsing','simMs','const isBrowsing=()=>browsing;\n'+snippet+'\nreturn smileBeat;');
for(const recipient of ['bro','tada'])for(const block of ['none','manual','voice','festival','historical','hidden','busy','company','winter','outdoor','not-calm','not-live']){
  const people=['bro','tada'].map(id=>({id,visible:true,pose:'sit'})),cast={people};
  if(block==='hidden')people[0].visible=false;
  if(block==='busy')people[0].pose='read';
  if(block==='company')people[0].company='lean';
  if(block==='outdoor')people[0].outdoor=true;
  const win={SanjoCompanionship:{afterPlay:()=>false,quietPlaySmile:()=>recipient},SanjoFestivalPlaying:()=>block==='festival',SanjoHistoricalPlaying:()=>block==='historical'};
  const shown=run('veranda',block==='winter',{visible:()=>block!=='not-live'},{},cast,()=>block==='voice'?'bro':null,win,()=>({}),block!=='not-calm',block==='manual',()=>0);
  assert.equal(shown,block==='none');assert.deepEqual(people.filter(p=>p.amused).map(p=>p.id),block==='none'?[recipient]:[]);
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('Quiet playful reply samples:',count);
