'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {finish,advance,');
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const who='直义',date='2027-04-15',g={date,season:{name:'春'}},slot=1000;
const obs=(fact,date,slot)=>({entity:'water',place:'stream',episode:'2027',fact,date,slot});
const latest=obs('low',date,999),prior=obs('high','2027-04-13',800);
const actor={id:'stream',scene:'stream',since:998};
function run(note,opts={}){
 const name=opts.who||who,n=opts.n??2;
 const h={active:{[name]:{id:'stream',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:[],depth:{notes:{[name]:{water:structuredClone(note)}}}};
 const before=JSON.stringify(h.depth);
 root.SanjoLife.finish(h,name,{...actor,...opts.actor},g,slot);
 assert.equal(JSON.stringify(h.depth),before);
 const row=h.recent[0];
 assert.deepEqual([...row.participants],[name]);
 assert.equal(row.done,n===2);
 assert.equal(h.counts.stream,1);
 if(n===2){assert.equal(h.traces.stream,1);assert.equal(h.active[name],undefined);assert.equal(h.objects.stream.author,name);}
 else assert.equal(h.active[name].n,n+1);
 return row.text;
}
const note={latest,previous:[prior]};
assert.ok(run(note).includes('两次所见的差别'));
assert.ok(run({latest,previous:[{...prior,fact:'low'}]}).includes('中间的变化仍不知'));
assert.ok(run({latest,question:{samples:{high:prior}}}).includes('两次所见的差别'));
assert.ok(run({latest,previous:[prior,{...prior,fact:'low',slot:900,date:'2027-04-14'}]}).includes('中间的变化仍不知'));
for(const bad of [undefined,{}, {latest}, {latest:{...latest,date:'2027-04-14'},previous:[prior]},
 {latest:{...latest,slot:997},previous:[prior]}, {latest:{...latest,slot:1000},previous:[prior]},
 ...[{date},{date:'2027-03-01'},{slot:1001},{place:'study'},{episode:'2026'},{fact:'unknown'},{entity:'plant'},{slot:-1}].map(p=>({latest,previous:[{...prior,...p}]}))]){
 assert.equal(run(bad),'直义 · 记录观察结果');
}
assert.equal(run(note,{actor:{scene:'study'}}),'直义 · 记录观察结果');
assert.equal(run(note,{who:'尊氏'}),'尊氏 · 记录观察结果');
assert.equal(run(note,{n:0}),'直义 · 观察岸边水流');
assert.equal(run(note,{n:1}),'直义 · 比较两处水流');
console.log('stream notebook: private observed states, provenance, old saves and unchanged progress');
