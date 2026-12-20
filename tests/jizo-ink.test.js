'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {finish,advance,');
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{}}};
vm.runInNewContext(source,root);
const L=root.SanjoLife,who='尊氏',date='2027-10-15',g={date,season:{name:'秋'}};
const painting={id:'painting',author:who,source:'study',place:'study',date:'2027-10-14',slot:1,uses:{}};
const row={id:'jizo',done:true,source:'simulation',participants:[who],date:painting.date,slot:painting.slot};
function run(slot,n=0,p=painting,rows=[row],scene='study',name=who,recent=[]){
  const h={active:{[name]:{id:'jizo',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:structuredClone(recent),milestones:structuredClone(rows),depth:{items:{painting:structuredClone(p)}}};
  L.finish(h,name,{id:'jizo',scene},g,slot);
  return h;
}
const last=h=>h.recent.at(-1),look=h=>last(h).text.includes('先端详');
let reviews=0,normal=0,pale=0,white=0,plain=0;
for(let slot=2;slot<=240;slot++){
  const h=run(slot);
  if(look(h)) reviews++; else normal++;
  assert.equal(last(h).participants.length,1);
  assert.equal(last(h).participants[0],who);
  assert.equal(last(h).done,false);
  assert.equal(h.active[who].n,1);
  assert.equal(h.counts.jizo,1);
  assert.deepEqual(h.depth.items.painting,painting);
  assert.equal(JSON.stringify(h),JSON.stringify(run(slot)));
  assert.equal(look(run(slot,0,painting,[],'study',who,[row])),look(h));
  const detail=run(slot,2,null,[]);
  const t=last(detail).text;
  if(t.includes('较淡'))pale++;else if(t.includes('纸白'))white++;else plain++;
  assert.equal(detail.active[who].n,3);
  assert.equal(last(detail).done,false);
}
assert.ok(reviews&&normal&&pale&&white&&plain);
for(const p of [null,{...painting,author:'直义'},{...painting,place:'shrine'},{...painting,source:'veranda'},{...painting,slot:500},{...painting,slot:undefined},{...painting,date},{...painting,date:'2027-09-14'}]){
  for(let slot=2;slot<=60;slot++)assert.equal(look(run(slot,0,p)),false);
}
for(const variant of [{source:'import'},{done:false},{participants:['尊氏','直义']},{participants:['直义']},{slot:3},{date:'2027-10-13'},{id:'sutra'}]){
  for(let slot=2;slot<=60;slot++)assert.equal(look(run(slot,0,painting,[{...row,...variant}])),false);
}
for(let slot=2;slot<=60;slot++){
  assert.equal(look(run(slot,0,painting,[])),false);
  assert.equal(look(run(slot,0,painting,[row],'veranda')),false);
  assert.equal(look(run(slot,0,painting,[row],'study','直义')),false);
  assert.ok(last(run(slot,1)).text.endsWith('画出轮廓'));
  const final=run(slot,3);
  assert.equal(last(final).done,true);
  assert.equal(final.traces.jizo,1);
  assert.equal(final.active[who],undefined);
  assert.equal(final.objects.jizo.author,who);
}
console.log('jizo review '+reviews+'/'+239+'; ink detail '+pale+' pale / '+white+' white / '+plain+' ordinary; provenance, privacy, progress and replay OK');
