'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {recordGardenParallel,advance,');
const root={SanjoEveryday:{activities:{}},SanjoDepth:{memorial(){}}};
vm.runInNewContext(source,root);
const f=root.SanjoLife.recordGardenParallel,slot=2000000,g={date:'2027-04-12',period:'noon',season:{name:'春'}};
const actor=id=>({id,scene:'veranda',status:'active',intent:'project',since:slot-1,until:slot+1});
const fixture=()=>({actors:{'尊氏':actor('birds'),'直义':actor('flowers')},recent:[],milestones:[],years:{}});
let h=fixture(),actors=JSON.stringify(h.actors);
assert.equal(f(h,g,slot),true);
assert.equal(h.recent.length,1);assert.equal(h.milestones.length,1);
assert.equal(JSON.stringify(h.actors),actors);
assert.equal(h.recent[0].fact,'garden-parallel');assert.equal(h.recent[0].source,'simulation');
assert.equal(h.recent[0].done,false);assert.deepEqual([...h.recent[0].participants],['尊氏','直义']);
assert.equal(f(h,g,slot),false);
for(const who of ['尊氏','直义'])for(const patch of [{id:'rest'},{scene:'study'},{status:'ended'},{intent:'join'},{since:slot+1},{until:slot},{since:null},{until:Infinity}]){
 h=fixture();Object.assign(h.actors[who],patch);const before=JSON.stringify(h);
 assert.equal(f(h,g,slot),false);assert.equal(JSON.stringify(h),before);
}
for(const period of ['night','dawn','dusk'])assert.equal(f(fixture(),{...g,period},slot),false);
h=fixture();h.invitation={};assert.equal(f(h,g,slot),false);
for(const delta of [1,287,288,400]){
 h=fixture();h.milestones=[{id:'garden-parallel',date:'2027-04-09',slot:slot-delta}];
 assert.equal(f(h,g,slot),delta>=288);
}
h=fixture();h.milestones=[{id:'garden-parallel',date:g.date}];assert.equal(f(h,g,slot),false);
assert.equal(f(fixture(),g,NaN),false);
// Exercise the real advance loop, not only the recorder, across natural schedules.
const Life=require('../life.js'),Env=require('../env.js');
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+120*86400000;
const state={};let last=-Infinity,records=0;
for(let t=start;t<end;t+=Life.SLOT){
 const now=t+Life.SLOT,n=now/Life.SLOT;
 Life.advance(state,t,now,Env.at);
 const hist=state.livingHistory;
 for(const row of hist.recent.filter(e=>e.id==='garden-parallel'&&e.slot===n)){
   assert.ok(n-last>=288);last=n;records++;
   assert.equal(row.scene,'veranda');assert.deepEqual(row.participants,['尊氏','直义']);
   for(const [who,id] of [['尊氏','birds'],['直义','flowers']]){
     const a=hist.actors[who];assert.equal(a.id,id);assert.equal(a.intent,'project');
     assert.equal(a.scene,'veranda');assert.equal(a.status,'active');assert.ok(a.since<=n&&n<a.until);
   }
 }
}
assert.ok(records>0,'natural simulation reaches garden overlap');
const batch={};Life.advance(batch,start,end,Env.at);
assert.equal(JSON.stringify(batch),JSON.stringify(state));
console.log('120-day garden:',records,'independent co-presence memories');
