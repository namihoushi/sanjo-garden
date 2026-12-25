'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../mountain-model.js');
const base={pose:'hug',away:{},livingHistory:{seed:'hearth-ambient',actors:{}}};
const winter={date:'2026-12-24',period:'night',minutes:19*60+30,season:{name:'冬',sekki:'冬至'},weather:{kind:'rain'}};
let count=0;
const eq=(a,b)=>{assert.deepEqual(a,b);count++};
for(const pose of ['hug','pat','tea','walk','rest','sleep','study']){
 for(const kind of ['rain','snow','clear','cloudy']){
  for(const minutes of [17*60,19*60+30,20*60+59,21*60]){
   const s={...base,pose},g={...winter,minutes,weather:{kind}},before=JSON.stringify(s);
   const expected=minutes<1260&&(['rest','sleep'].includes(pose)||(['hug','pat','tea','walk'].includes(pose)&&['rain','snow'].includes(kind)));
   eq(M.winterEvening(s,g),expected);
   if(expected)eq(M.cast(s,g).map(p=>[p.zone,p.pose]),[['robata','sit'],['robata','sit']]);
   if(minutes===1260)eq(M.cast(s,g).every(p=>p.zone==='bedroom'),true);
   eq(JSON.stringify(s),before);
  }
 }
}
for(const s of [{...base,story:true},{...base,storyCaption:'story'},{...base,away:{bro:true}},{...base,away:{tada:true}}])eq(M.winterEvening(s,winter),false);
const rows=[
 ['「手をお貸しください」','直义把哥哥的手拢在袖中，两个人一起看山茶。'],
 ['「雨が止むまで」','哥哥和直义坐在廊下听雨，猫缩在两人之间。'],
 ['「兄上、雪ですよ」','直义伸手接住一片雪，哥哥把他的手拉回袖中。']
];
for(const row of rows){
 const before=JSON.stringify(row),out=M.hearthAmbientRow(row,base,winter);
 eq(out[0],row[0]);eq(out.length,2);eq(out===row,false);eq(JSON.stringify(row),before);
 eq(/山茶|廊下|猫|接住/.test(out[1]),false);
 for(const g of [{...winter,minutes:1260},{...winter,period:'afternoon'},{...winter,weather:{kind:'clear'}},{...winter,season:{name:'夏'}}])eq(M.hearthAmbientRow(row,base,g),row);
 eq(M.hearthAmbientRow(row,{...base,story:true},winter),row);
}
const unrelated=['「お揃いですね」','兄弟用收藏的茶碗一起喝茶。','茶碗','🍵'];
eq(M.hearthAmbientRow(unrelated,base,winter),unrelated);
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
eq(html.includes("record(window.SanjoMountainModel?.hearthAmbientRow(row,s,garden())||row,'rest')"),true);
const modelVersion=html.match(/mountain-model\.js\?v=\d+/)?.[0];
eq(!!modelVersion&&sw.includes("'"+modelVersion+"'"),true);
// Worker URL and cache namespace are separate version counters; neither belongs to this feature.
eq(/serviceWorker\.register\('sw\.js\?v=\d+'\)/.test(html),true);
eq(/const CACHE = 'sanjo-v\d+-[^']+';/.test(sw),true);
console.log(count+' hearth ambient assertions passed');
