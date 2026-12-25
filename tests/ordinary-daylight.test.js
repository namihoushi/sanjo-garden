'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const playful=html.slice(html.indexOf('const playful=['),html.indexOf('];let playfulDeck=')+2);
const quiet=html.slice(html.indexOf('const quiet=['),html.indexOf('function record(row'));
const choose=html.slice(html.indexOf('function ordinaryDayOnly('),html.indexOf('function advance(seconds)'));
const run=new Function('s','garden','record','Math','window','lunarDay','season','chains','DAY',playful+quiet+choose+';return {choose,playful,quiet,ordinaryDayOnly}');
const clear={period:'afternoon',sun:{alt:35},weather:{kind:'clear'}};
const night={period:'night',sun:{alt:-12},weather:{kind:'rain'}};
let count=0;
function eq(a,b){assert.deepEqual(a,b);count++}
function execute(hour,g,card,rolls=[.7]){
 const s={t:hour*3600,day:1,away:{},deck:[0,card],chain:{},weather:g.weather.kind==='clear'?'晴れ':'雨'};
 const calls=[],m=Object.create(Math);m.random=()=>rolls.length?rolls.shift():.9;
 const f=run(s,()=>g,(row,pose)=>calls.push({row,pose}),m,{},()=>12,()=>3,[],86400);
 f.choose();eq(calls.length,1);return {s,call:calls[0],f};
}
for(const card of [10,16,39,68,18,36,47]){
 const n=execute(19.5,night,card);
 eq(n.s.deck,[card,0]);eq(n.call.pose,'rest');eq(/晒太阳|阳光下|午睡|两处都有太阳/.test(n.call.row[1]),false);
 const d=execute(13,clear,card);
 eq(d.s.deck,[0]);eq(d.call.row,d.f.playful[card]);
}
for(const card of [10,16,39,68])for(const g of [{...clear,weather:{kind:'rain'}},{...clear,weather:{kind:'cloudy'}},{...clear,sun:{alt:0}},{...clear,period:'dusk'}]){
 const n=execute(13,g,card);eq(n.s.deck,[card,0]);eq(n.call.pose,'rest');
}
for(const hour of [9,17])for(const card of [18,36,47]){
 const n=execute(hour,clear,card);eq(n.s.deck,[card,0]);
}
const q=execute(19.5,night,10,[.35,.8,.8]);
eq(q.call.row[1],'直义放下书，主动拉哥哥到身边坐下。');eq(q.s.deck,[0,10]);
const day=execute(13,clear,10,[.35,.8,.8]);
eq(day.call.row,day.f.quiet[3]);eq(day.s.deck,[0,10]);
const study=execute(19.5,night,10,[.35,.2,.2]);
eq(study.call.row[1],'哥哥画地藏，直义在一旁读书。');
const past=execute(19.5,night,21);eq(past.call.row,past.f.playful[21]);eq(past.s.deck,[0]);
const gift=execute(19.5,night,11);eq(gift.call.row,gift.f.playful[11]);eq(gift.s.deck,[0]);
const bed=execute(21,night,10);eq(bed.call.row,bed.f.quiet[2]);eq(bed.s.deck,[0,10]);
console.log(count+' ordinary daylight assertions passed');
