'use strict';
const assert=require('node:assert/strict');
const Life=require('../life.js'), Env=require('../env.js'), Stage=require('../stage-model.js');
const slot=2000000, g={date:'2027-01-01',period:'noon',weather:{kind:'clear'}};
const walk={id:'pine-watch',scene:'pines',status:'active',intent:'rest',since:slot,until:slot+1};
const fixture=()=>({cursor:slot,actors:{'尊氏':{...walk},'直义':{...walk}}});
let h=fixture(), before=JSON.stringify(h);
assert.equal(Life.pathEncounter(h,g,slot),true);
assert.equal(JSON.stringify(h),before);
for(const who of ['尊氏','直义'])for(const patch of [{since:slot-1},{since:slot+1},{until:slot},{status:'ended'},{intent:'invite'},{intent:'share'},{intent:'join'},{id:'birds'},{scene:'veranda'}]){
  h=fixture();Object.assign(h.actors[who],patch);assert.equal(Life.pathEncounter(h,g,slot),false);
}
h=fixture();h.invitation={from:'尊氏'};assert.equal(Life.pathEncounter(h,g,slot),false);
h=fixture();h.pathMeeting=g.date;assert.equal(Life.pathEncounter(h,g,slot),false);
for(const kind of ['rain','snow'])assert.equal(Life.pathEncounter(fixture(),{...g,weather:{kind}},slot),false);
for(const period of ['night','dawn','evening'])assert.equal(Life.pathEncounter(fixture(),{...g,period},slot),false);
assert.equal(Life.pathEncounter(fixture(),{...g,weather:{kind:'cloudy'}},slot),true);
assert.equal(Life.pathEncounter({},g,slot),false);
assert.equal(Life.pathEncounter(fixture(),g,NaN),false);
const start=Date.parse('2026-06-20T00:00:00+09:00'), end=start+90*86400000;
const s={},days=new Set();let encounters=0,greetings=0,overlaps=0;
for(let t=start;t<end;t+=Life.SLOT){
  const now=t+Life.SLOT,n=now/Life.SLOT,env=Env.at(now);
  Life.advance(s,t,now,Env.at);
  const hist=s.livingHistory;
  const eligible=Life.pathEncounter({...hist,pathMeeting:null},env,n);
  if(eligible)overlaps++;
  const rows=hist.recent.filter(e=>e.id==='path-meeting'&&e.slot===n);
  if(!rows.length)continue;
  assert.equal(rows.length,1);
  const row=rows[0];assert.ok(eligible);
  assert.equal(row.source,'simulation');assert.equal(row.scene,'pines');assert.equal(row.fact,'path-encounter');
  assert.equal(row.participants.join(','),'尊氏,直义');assert.ok(!days.has(row.date));
  assert.ok(hist.milestones.some(e=>e.id===row.id&&e.slot===n));
  days.add(row.date);encounters++;
  if(Stage.pathGreeting('pines',hist,env,now+11000,Stage.layout('pines',s).people))greetings++;
}
assert.ok(encounters>0,'natural simulation must reach the event');
assert.ok(greetings>0,'natural simulation must reach the visual greeting');
const batch={};Life.advance(batch,start,end,Env.at);
assert.equal(JSON.stringify(s),JSON.stringify(batch),'batch and incremental settlement agree');
const reload=JSON.parse(JSON.stringify(s));Life.advance(reload,start,end,Env.at);
assert.equal(JSON.stringify(reload),JSON.stringify(s));
console.log('90-day pine encounters: '+encounters+' recorded, '+overlaps+' eligible slots, '+greetings+' greeting-compatible recorded slots');
