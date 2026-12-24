'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../mountain-model.js');
const base={pose:'walk',away:{},livingHistory:{seed:'wet-walk',actors:{}}};
const winter={date:'2026-12-24',period:'night',minutes:19*60,season:{name:'冬',sekki:'冬至'},weather:{kind:'rain'}};
const cast=(s,g)=>M.cast(s,g).map(p=>[p.zone,p.pose]);
let count=0;
const eq=(a,b)=>{assert.deepEqual(a,b);count++};
for(const kind of ['rain','snow','clear','cloudy'])for(const minutes of [17*60,19*60+15,20*60+59]){
  const g={...winter,minutes,weather:{kind}},wet=['rain','snow'].includes(kind),before=JSON.stringify(base);
  eq(M.winterWalkShelter(base,g),wet);
  eq(M.winterEvening(base,g),wet);
  eq(cast(base,g),wet?[['robata','sit'],['robata','sit']]:[['stream','walk'],['stream','walk']]);
  eq(JSON.stringify(base),before);
}
for(const g of [{...winter,minutes:21*60},{...winter,minutes:60},{...winter,period:'afternoon'},
  {...winter,season:{name:'夏'}},{...winter,weather:undefined},{...winter,minutes:NaN}])
  eq(M.winterWalkShelter(base,g),false);
for(const s of [{...base,story:true},{...base,storyCaption:'story'},
  {...base,away:{bro:true}},{...base,away:{tada:true}}])eq(M.winterWalkShelter(s,winter),false);
eq(cast({...base,pose:'study'},winter),[['study','paint'],['study','read']]);
eq(cast(base,{...winter,minutes:21*60}),[['bedroom','sit'],['bedroom','sit']]);
eq(M.winterWalkShelter(base,{...winter,season:{name:'春',sekki:'立春'}}),true);
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const body=html.slice(html.indexOf('function recordChoice('),html.indexOf('function choose(){let hour='));
const run=new Function('window','s','garden','record',body+';return recordChoice');
const original=['out','walk','spring flower','🌸'];
for(const [g,pose,expected] of [[winter,'walk','rest'],[winter,'hug','hug'],
  [{...winter,weather:{kind:'clear'}},'walk','walk'],[{...winter,minutes:21*60},'walk','walk']]){
  let calls=[];
  run({SanjoMountainModel:M},base,()=>g,(...args)=>calls.push(args))(original,pose);
  eq(calls.length,1);eq(calls[0][1],expected);
  if(expected==='rest'){eq(calls[0][0].length,2);eq(calls[0][0][1],'外头寒冷，两人留在炉边闲坐。');}
  else eq(calls[0][0],original);
}
eq(html.includes("recordChoice(seasonal[season()],season()===3?'hug':'walk')"),true);
eq(html.includes("recordChoice(row,/摸头|脑袋|撫で/"),true);
eq(html.includes("recordChoice(['「兄上、沓はもう用意してございます」"),true);
console.log(count+' winter walk shelter assertions passed');
