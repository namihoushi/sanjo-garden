'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {shareBirdObservation,advance,');
const root={SanjoEveryday:{activities:{}},SanjoDepth:{memorial(){}}};
vm.runInNewContext(source,root);
const f=root.SanjoLife.shareBirdObservation,slot=2000000,g={date:'2027-05-12',period:'noon',season:{name:'春'},weather:{kind:'clear'}};
const actor=()=>({id:'rest',scene:'veranda',status:'active',intent:'rest',since:slot-1,until:slot+1});
const fixture=(seed='')=>({seed,actors:{'尊氏':actor(),'直义':actor()},recent:[{id:'birds',source:'simulation',done:true,participants:['尊氏'],fact:'building',date:g.date,slot:slot-2}],milestones:[],years:{}});
let accepted=0,declined=0,silent=0,eligible;
for(let n=0;n<400;n++){
 const h=fixture(String(n)),before=JSON.stringify(h.actors);
 if(!f(h,g,slot)){silent++;assert.equal(h.recent.length,1);continue;}
 eligible=String(n);const row=h.recent.at(-1);
 assert.equal(JSON.stringify(h.actors),before);assert.equal(h.milestones.length,1);
 assert.deepEqual([...row.participants],['尊氏','直义']);
 assert.equal(f(h,g,slot),false);
 if(row.id==='bird-observation-shared'){accepted++;assert.equal(row.fact,'bird-report-building');assert.ok(row.text.includes('先前'));}
 else{declined++;assert.equal(row.id,'bird-observation-declined');assert.equal(row.fact,null);}
}
assert.ok(accepted>0&&declined>0&&silent>0);
for(const patch of [{done:false},{source:'legacy'},{fact:'away'},{slot:slot},{slot:slot-97},{participants:['直义']},{participants:['尊氏','直义']},{date:'2027-05-09'}]){
 const h=fixture(eligible);Object.assign(h.recent[0],patch);assert.equal(f(h,g,slot),false);
}
for(const who of ['尊氏','直义'])for(const patch of [{id:'flowers'},{scene:'study'},{intent:'invite'},{status:'ended'},{since:null},{until:slot}]){
 const h=fixture(eligible);Object.assign(h.actors[who],patch);assert.equal(f(h,g,slot),false);
}
for(const period of ['night','dawn','dusk'])assert.equal(f(fixture(eligible),{...g,period},slot),false);
assert.equal(f(fixture(eligible),{...g,weather:{kind:'rain'}},slot),false);
let h=fixture(eligible);h.invitation={};assert.equal(f(h,g,slot),false);
for(const id of ['bird-observation-shared','bird-observation-declined']){
 h=fixture(eligible);h.milestones=[{id,source:'simulation',scene:'veranda',participants:['尊氏','直义'],slot:slot-287}];assert.equal(f(h,g,slot),false);
}
h=fixture(eligible);h.recent.push({slot});assert.equal(f(h,g,slot),false);
console.log('bird observation:',accepted,declined,silent);
