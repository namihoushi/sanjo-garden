'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Env=require('../env.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
const polish=fs.readFileSync(path.join(__dirname,'../polish.js'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)}
const make=new Function('s','garden','record','Math','window','DAY','chains',
 section('function season(){','function startOuting(){')+
 section('function ordinaryDayOnly(','function advance(seconds)')+
 section('const seasonalExtra=','let noteUntil=')+
 ';return {choose,ambientRows,seasonalAmbientRow}');
let count=0;
function eq(a,b){assert.deepEqual(a,b);count++}
const dates=[['2026-03-20',0,false],['2026-06-20',1,true],['2026-08-08',2,true],['2026-08-24',2,true],['2026-09-20',2,true],['2026-09-24',2,false],['2026-10-10',2,false],['2026-11-01',2,false],['2026-12-24',3,false]];
// Drive the real visual guard with a minimal stage/DOM fixture, not a browser.
const start=polish.indexOf('  function tidy()'),end=polish.indexOf('  // ---- 5.',start);
assert.ok(start>=0&&end>start);
const visual=new Function('stage','jizo','bell','oldCups','flowers','s','garden','windChimeSeason',polish.slice(start,end)+';tidy();');
for(const [date,k,hasBell] of dates){
 for(const hour of [13,19.5]){
  const h=hour===13?'13:00':'19:30';
  const g=Env.at(Date.parse(date+'T'+h+':00+09:00'));
  eq(g.season.name,['春','夏','秋','冬'][k]);
  const bell={style:{}};
  const predicate=new Function(section('function windChimeSeason(','function seasonalAmbientRow(')+';return windChimeSeason;')();
  for(const scene of ['veranda','study','robata']){visual({dataset:{scene}},null,bell,null,null,{},()=>g,predicate);eq(bell.style.display,scene==='veranda'&&hasBell?'':'none');}
  for(const weather of ['晴れ','曇り','雨','雪'])for(const bowl of [false,true]){
   const s={t:hour*3600,day:1,away:{},chain:{},deck:[4,2],weather,items:bowl?{'茶碗':{n:1}}:{}};
   const before=JSON.stringify(s),calls=[],rolls=[.85,0];
   const m=Object.create(Math);m.random=()=>rolls.shift();
   const model=make(s,()=>({...g,lunar:{...g.lunar,day:12}}),(row,pose)=>calls.push({row,pose}),m,{},86400,[]);
   const rows=model.ambientRows(hour);
   const expected=3+Number(['雨','雪'].includes(weather))+Number(hour>=18&&weather==='晴れ')+Number(bowl);
   eq(rows.length,expected);
   eq(rows.filter(r=>r[1].includes('风铃')).length,hasBell?1:0);
   eq(rows[2],model.seasonalAmbientRow(k));
   eq(rows[1][0],'「兄上、猫がまた」');
   if(k===0)eq(rows[2][0],'「風が変わったかの」');
   if(k===3)eq(rows[2][0],'「兄上、袖が」');
   if(k===2&&!hasBell)eq(rows[2][0],'「兄上、こちらにも」');
   if(weather==='雨')eq(rows[3][0],'「雨が止むまで」');
   if(weather==='雪')eq(rows[3][0],'「兄上、雪ですよ」');
   if(bowl)eq(rows.at(-1)[0],'「お揃いですね」');
   // Drive the real choose() ambient branch to its unchanged third slot.
   rolls[1]=2.5/rows.length;model.choose();
   eq(calls,[{row:rows[2],pose:'rest'}]);eq(JSON.stringify(s),before);
  }
 }
}
eq(/serviceWorker\.register\('sw\.js\?v=\d+'\)/.test(html),true);
eq(/const CACHE = 'sanjo-v\d+-[^']+';/.test(sw),true);
const polishUrl=html.match(/src="(polish\.js\?v=\d+)"/)?.[1];
eq(Boolean(polishUrl),true);
eq(sw.includes("'"+polishUrl+"'"),true);
console.log(count+' seasonal ambient assertions passed');
