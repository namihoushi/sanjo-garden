'use strict';
const assert=require('node:assert/strict');
const Depth=require('../life-depth.js'),Quiet=require('../quiet-life.js');
const slot=101,day=1,g={date:'2026-12-31',period:'noon',weather:{kind:'clear'}};
function run(w,opts={}){
  const other=w==='尊氏'?'直义':'尊氏';
  const h={seed:'test',garden:{cat:{scene:'study',action:'watch',changed:100,...opts.cat}},
    actors:{[w]:{status:'active',scene:'study',id:w==='尊氏'?'jizo':'reading',intent:'project',since:100,until:103,...opts.actor},
      [other]:{status:'active',scene:'veranda',id:'rest',intent:'rest',since:100,until:103,...opts.peer}},recent:[],...opts.history};
  const before=JSON.stringify(h.actors),rows=[];
  const roll=(n,s)=>s.endsWith(':cat-study-approach')?(opts.roll??0):.99;
  Depth.daylight(h,g,slot,day,!!opts.wet,roll,(...a)=>rows.push(a),!!opts.away);
  Quiet.settle(h,g,slot,roll,(...a)=>rows.push(a),!!opts.away);
  assert.equal(JSON.stringify(h.actors),before);
  assert.equal(rows.length,0);
  return h;
}
for(const w of ['尊氏','直义']){
  for(const wet of [false,true]){
    const h=run(w,{wet});
    assert.equal(h.garden.cat.action,'near');
    assert.equal(h.garden.cat.scene,'study');
    assert.equal(h.garden.cat.changed,slot);
    assert.equal(h.quiet.cat.id,w==='尊氏'?'bro':'tada');
    assert.equal(h.quiet.cat.changed,slot);
  }
  for(const opts of [{roll:.25},{away:true},{history:{invitation:{}}},{actor:{until:slot}},
    {actor:{intent:'rest'}},{peer:{scene:'study'}},{peer:{until:slot}},{cat:{changed:slot}}]){
    const h=run(w,opts);
    assert.equal(h.garden.cat.action,'watch');
    assert.equal(h.quiet.cat,undefined);
  }
}
console.log('solo study cat: pass');
