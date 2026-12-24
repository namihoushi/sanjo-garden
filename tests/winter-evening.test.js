'use strict';
const assert=require('node:assert/strict');
const M=require('../mountain-model.js');
const fs=require('node:fs');
const winter={date:'2026-12-24',period:'night',minutes:19*60,season:{name:'冬',sekki:'冬至'},weather:{kind:'rain'}};
const base={pose:'rest',away:{},livingHistory:{seed:'winter-evening',actors:{}}};
let count=0;
const eq=(a,b)=>{assert.deepEqual(a,b);count++};
const cast=(s,g)=>M.cast(s,g).map(p=>[p.zone,p.pose]);
for(const pose of ['rest','sleep']){
  for(const minutes of [17*60,18*60+30,20*60+59]){
    const s={...base,pose},g={...winter,minutes};
    const before=JSON.stringify(s);
    eq(M.winterEvening(s,g),true);
    eq(cast(s,g),[['robata','sit'],['robata','sit']]);
    eq(JSON.stringify(s),before);
  }
}
for(const [s,g] of [
  [base,{...winter,minutes:0}],[base,{...winter,minutes:5*60}],
  [base,{...winter,minutes:21*60}],[base,{...winter,minutes:23*60}],
  [base,{...winter,period:'afternoon'}],[base,{...winter,period:'dusk'}],
  [base,{...winter,minutes:NaN}],[base,{...winter,season:{name:'夏'}}],
  [{...base,story:true},winter],[{...base,storyCaption:'story'},winter],
  [{...base,away:{bro:true}},winter],[{...base,away:{tada:true}},winter],
  [{...base,pose:'study'},winter]
]) eq(M.winterEvening(s,g),false);
for(const sekki of ['立春','雨水','啓蟄'])
  eq(cast(base,{...winter,season:{name:'春',sekki}}),[['robata','sit'],['robata','sit']]);
eq(cast({...base,away:{cat:true}},winter),[['robata','sit'],['robata','sit']]);
eq(cast({...base,story:true},winter),[['veranda','sit'],['veranda','sit']]);
eq(M.cast({...base,away:{bro:true}},winter)[0].zone,'road');
eq(cast(base,{...winter,minutes:21*60}),[['bedroom','sit'],['bedroom','sit']]);
eq(M.cast({...base,pose:'sleep'},{...winter,minutes:23*60}).every(p=>p.zone==='bedroom'),true);
eq(cast({...base,pose:'sleep'},{...winter,season:{name:'夏'}}),[['bedroom','sleep'],['bedroom','sleep']]);
eq(cast({...base,pose:'study'},winter),[['study','paint'],['study','read']]);
const scene=fs.readFileSync(require('node:path').join(__dirname,'../scene-live.js'),'utf8');
const pres=fs.readFileSync(require('node:path').join(__dirname,'../presentation.js'),'utf8');
eq(scene.includes("winterEvening(s,garden())?'robata':null"),true);
eq(pres.includes("if(winterEvening && person.visible && scene==='robata')person.pose='sit'"),true);
console.log(count+' winter evening assertions passed');
