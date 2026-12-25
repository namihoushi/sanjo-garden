'use strict';
const assert=require('node:assert/strict');
const Life=require('../life.js'), Env=require('../env.js');
const slot=2000000,g={date:'2027-01-01',period:'noon',weather:{kind:'clear'}};
const actor=id=>({id,scene:'stream',status:'active',intent:'project',since:slot-1,until:slot+1});
const fixture=()=>({actors:{'尊氏':actor('stones'),'直义':actor('stream')}});
let h=fixture(), before=JSON.stringify(h);
assert.equal(Life.streamParallel(h,g,slot),true);
assert.equal(JSON.stringify(h),before);
for(const who of ['尊氏','直义'])for(const patch of [{id:'listen'},{scene:'veranda'},{status:'ended'},{intent:'join'},{since:slot+1},{until:slot}]){
 h=fixture();Object.assign(h.actors[who],patch);assert.equal(Life.streamParallel(h,g,slot),false);
}
h=fixture();h.milestones=[{id:'stream-parallel',date:g.date}];assert.equal(Life.streamParallel(h,g,slot),false);
h.milestones[0].date='2026-12-31';assert.equal(Life.streamParallel(h,g,slot),true);
for(const kind of ['rain','snow'])assert.equal(Life.streamParallel(fixture(),{...g,weather:{kind}},slot),false);
for(const period of ['dusk','night','dawn'])assert.equal(Life.streamParallel(fixture(),{...g,period},slot),false);
assert.equal(Life.streamParallel({},g,slot),false);
assert.equal(Life.streamParallel(fixture(),g,NaN),false);
const start=Date.parse('2026-06-20T00:00:00+09:00'),end=start+120*86400000;
const s={},days=new Set();let overlaps=0,records=0;
for(let t=start;t<end;t+=Life.SLOT){
 const now=t+Life.SLOT,n=now/Life.SLOT,env=Env.at(now);
 Life.advance(s,t,now,Env.at);
 const hist=s.livingHistory;
 const eligible=Life.streamParallel({...hist,milestones:[]},env,n);
 if(eligible)overlaps++;
 const rows=hist.recent.filter(e=>e.id==='stream-parallel'&&e.slot===n);
 if(!rows.length)continue;
 assert.equal(rows.length,1);assert.ok(eligible);
 const row=rows[0];assert.equal(row.source,'simulation');assert.equal(row.scene,'stream');
 assert.deepEqual(row.participants,['尊氏','直义']);assert.ok(!days.has(row.date));
 assert.ok(hist.milestones.some(e=>e.id===row.id&&e.slot===n));
 days.add(row.date);records++;
}
assert.ok(records>0,'natural simulation must reach independent stream overlap');
const batch={};Life.advance(batch,start,end,Env.at);
assert.equal(JSON.stringify(s),JSON.stringify(batch));
const reload=JSON.parse(JSON.stringify(s));Life.advance(reload,start,end,Env.at);
assert.equal(JSON.stringify(reload),JSON.stringify(s));
console.log('120-day stream: '+overlaps+' eligible slots, '+records+' independent co-presence memories');
