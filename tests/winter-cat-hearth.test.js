'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Life=require('../life.js'),Env=require('../env.js'),Mountain=require('../mountain-model.js'),Stage=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=read('presentation.js');
const begin=source.indexOf('    const cast=M.layout(scene,s,');
const end=source.indexOf('    // Match the live shared-life caption;',begin);
assert.ok(begin>=0&&end>begin);
const project=new Function('M','s','scene','manualScene','liveRoom','garden','window','SanjoLife','isBrowsing','talker','cue',
 source.slice(begin,end)+'return cast;');
const gateStart=source.indexOf('  const hearthStamp=');
const gateEnd=source.indexOf("  document.addEventListener('visibilitychange'",gateStart);
assert.ok(gateStart>=0&&gateEnd>gateStart);
const eligible=new Function('garden','document','stage','window','manualScene','liveRoom','s','hearthSeatStamp','rigs',
 source.slice(gateStart,gateEnd)+'return hearthNeighborCat();');
const jst=(day,h,m=0)=>Date.UTC(2026,11,day,h-9,m);
const weather=(ms,kind,season)=>{const g=Env.at(ms);return {...g,weather:{...g.weather,kind},...(season?{season}: {})};};
function settle(day,kind,{away={},blocked=false,season}={}){
 const s={pose:'rest',away,items:{},log:['old'],diaries:[{body:'old'}]};
 const at=jst(day,19,30),env=ms=>weather(ms,kind,season);
 Life.advance(s,at-Life.SLOT,at,env,()=>blocked);
 return {s,at,env,g:env(at)};
}
function cast(f,scene='robata',liveRoom=true){
 const before=JSON.stringify(f.s);
 const w={SanjoMountainModel:Mountain,SanjoMountain:{indoor:()=>liveRoom}};
 const c=project(Stage,f.s,scene,scene,liveRoom,()=>f.g,w,Life,()=>true,()=>null,null);
 assert.equal(JSON.stringify(f.s),before);
 return c;
}
let warm=0,cold=0,naturalWet=0,naturalWarm=0,example;
for(let day=1;day<=100;day++){
 for(const kind of ['rain','snow','clear','cloudy']){
  const f=settle(day,kind),a=f.s.livingHistory.garden.cat;
  const winter=Mountain.winterEvening(f.s,f.g);
  assert.equal(a.action,'sleep');
  if(!winter||!['rain','snow'].includes(kind))assert.equal(a.scene,'veranda');
  if(!winter)continue;
  const c=cast(f),v=cast(f,'veranda');
  assert.equal(c.cat.visible,a.scene==='robata');
  assert.equal(v.cat.visible,a.scene==='veranda');
  assert.ok(!cast(f,'robata',false).cat.visible);
  const seats=Stage.hearthSideSeats(f.g,c);
  if(!['rain','snow'].includes(kind)){assert.equal(seats,null);continue;}
  assert.ok(seats);
  const actual={...c.cat,scene:'robata',pose:c.cat.action};
  const w={SanjoMountain:{indoor:()=>true}};
  const check=()=>eligible(()=>f.g,{hidden:false},{dataset:{scene:'robata'}},w,'robata',true,f.s,
    [f.g.date,f.g.minutes,f.g.weather.kind].join('/'),{tada:{},cat:{last:actual}});
  assert.equal(check(),a.scene==='robata');
  if(a.scene==='robata'){
   warm++;example=f;
   assert.deepEqual([actual.x,actual.y],[632,412]);
  }else cold++;
  const expectedScene=a.scene,old=JSON.stringify(f.s);
  Life.advance(f.s,f.at-Life.SLOT,f.at,f.env);
  assert.equal(JSON.stringify(f.s),old);
  Life.advance(f.s,f.at,f.at+Life.SLOT,f.env);
  assert.equal(f.s.livingHistory.garden.cat.scene,expectedScene);
 }
 const at=jst(day,19,30),g=Env.at(at);
 if(Mountain.winterEvening({pose:'rest',away:{}},g)&&['rain','snow'].includes(g.weather.kind)){
  naturalWet++;
  const s={pose:'rest',away:{}};
  Life.advance(s,at-Life.SLOT,at,Env.at);
  if(s.livingHistory.garden.cat.scene==='robata')naturalWarm++;
 }
}
assert.ok(warm>0&&cold>0&&naturalWet>0&&naturalWarm>0);
for(const options of [{away:{cat:true}},{blocked:true},{season:{name:'夏',sekki:'夏至'}}]){
 const f=settle(1+Math.floor((example.at-jst(1,19,30))/86400000),'snow',options);
 assert.equal(f.s.livingHistory.garden.cat.scene,'veranda');
}
const f=example;
Life.advance(f.s,f.at,f.at+90*60000,f.env);
assert.equal(f.s.livingHistory.garden.cat.scene,'veranda');
assert.equal(f.s.log[0],'old');
assert.equal(f.s.diaries[0].body,'old');
for(const name of ['life.js','presentation.js']){
 const v=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))[0];
 assert.ok(read('sw.js').includes(v));
}
console.log('winter cat hearth: forced-wet warm='+warm+', veranda='+cold+', real weather warm='+naturalWarm+'/'+naturalWet);
