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
const recall=h=>last(h).text.includes('想起不久前收笔'),wall=h=>last(h).text.includes('墙上那幅旧地藏画');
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

const oldPainting={...painting,date:'2026-10-14',placed:'2026-10-15',slot:0};
let remembered=0,hung=0,withRecentWall=0;
for(let slot=2;slot<=240;slot++){
  const base=look(run(slot));
  const h=run(slot,0,oldPainting,[row]);
  assert.equal(recall(h)||wall(h),base);
  assert.equal(recall(h)&&wall(h),false);
  assert.equal(h.active[who].n,1);
  assert.deepEqual([...last(h).participants],[who]); // vm 上下文里的数组与本 realm 原型不同，先展开再比较
  assert.equal(JSON.stringify(h),JSON.stringify(run(slot,0,oldPainting,[row])));
  if(wall(h))withRecentWall++;
  // A valid recent memory cannot make an absent or invalid hanging object real.
  for(const p of [null,{...oldPainting,placed:undefined},{...oldPainting,placed:date},
    {...oldPainting,placed:'2026-10-13'},{...oldPainting,place:'shrine'},
    {...oldPainting,author:'直义'},{...oldPainting,source:'veranda'},
    {...oldPainting,slot:slot}]){
    const invalid=run(slot,0,p,[row]);
    assert.equal(wall(invalid),false);
    assert.equal(recall(invalid),base);
  }
  assert.equal(wall(run(slot,0,oldPainting,[row],'veranda')),false);
  assert.equal(wall(run(slot,0,oldPainting,[row],'study','直义')),false);
  assert.deepEqual(h.depth.items.painting,oldPainting);
  assert.equal(recall(run(slot,0,null,[row])),base);
  assert.equal(recall(run(slot,0,null,[],'study',who,[row])),base);
  assert.equal(wall(run(slot,0,oldPainting,[])),base);
  assert.equal(wall(run(slot,0,{...oldPainting,placed:undefined},[])),false);
  assert.equal(wall(run(slot,0,{...oldPainting,placed:date},[])),false);
  assert.equal(wall(run(slot,0,{...oldPainting,placed:'2026-10-13'},[])),false);
  assert.equal(wall(run(slot,0,{...oldPainting,place:'shrine'},[])),false);
  assert.equal(wall(run(slot,0,{...oldPainting,author:'直义'},[])),false);
  assert.equal(recall(run(slot,0,null,[{...row,date:'2027-09-14'}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,date}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,slot}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,slot:-1}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,source:'import'}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,done:false}])),false);
  assert.equal(recall(run(slot,0,null,[{...row,participants:[who,'直义']} ])),false);
  assert.equal(recall(run(slot,0,null,[row],'veranda')),false);
  assert.equal(recall(run(slot,0,null,[row],'study','直义')),false);
  assert.equal(recall(run(slot,0,painting,[row,{...row,slot:slot-1,date:'2027-10-14'}])),slot>2&&base);
  if(recall(h))remembered++;
  if(wall(run(slot,0,oldPainting,[])))hung++;
}
assert.ok(remembered&&hung&&withRecentWall);
assert.equal(remembered+withRecentWall,hung);
console.log('recent memory '+remembered+'/239; wall with recent memory '+withRecentWall+'/239; wall without recent memory '+hung+'/239');

 
// The final aesthetic decision is private, deterministic, and still exactly one completion.
const finishKinds={ordinary:0,restraint:0,expression:0};
for(let slot=2;slot<=240;slot++){
  const h=run(slot,3), row=last(h), t=row.text;
  const kind=t.includes('再添反倒多了')?'restraint':t.includes('端详地藏的神情')?'expression':'ordinary';
  finishKinds[kind]++;
  assert.ok(t.endsWith('收笔'));
  assert.equal(row.done,true);
  assert.deepEqual([...row.participants],[who]);
  assert.equal(h.active[who],undefined);
  assert.equal(h.counts.jizo,1);
  assert.equal(h.traces.jizo,1);
  assert.equal(h.objects.jizo.author,who);
  assert.deepEqual(h.depth.items.painting,painting);
  assert.equal(h.milestones.filter(e=>e.slot===slot).length,1);
  assert.equal(JSON.stringify(h),JSON.stringify(run(slot,3)));
  assert.equal(last(run(slot,3,painting,[row],'veranda')).text,'尊氏 · 收笔');
  assert.equal(last(run(slot,3,painting,[row],'study','直义')).text,'直义 · 收笔');
  const snapshot=JSON.stringify(h);
  L.finish(h,who,{id:'jizo',scene:'study'},g,slot+1);
  assert.equal(JSON.stringify(h),snapshot);
}
assert.ok(finishKinds.ordinary&&finishKinds.restraint&&finishKinds.expression);
console.log('jizo finishing choices',finishKinds);

 
// Independent outline choices do not finish, share or replace a painting.
const outlines={ordinary:0,pale:0,turn:0};
for(let slot=2;slot<=240;slot++){
  const h=run(slot,1), t=last(h).text;
  const kind=t==='尊氏 · 先以淡墨定下身形，再画出轮廓'?'pale':
    t==='尊氏 · 将画纸略转半面，顺着手腕自然的方向画出轮廓'?'turn':'ordinary';
  outlines[kind]++;
  if(kind==='ordinary')assert.equal(t,'尊氏 · 画出轮廓');
  assert.equal(last(h).done,false);
  assert.deepEqual([...last(h).participants],[who]);
  assert.equal(h.active[who].n,2);
  assert.equal(h.counts.jizo,1);
  assert.equal(h.traces.jizo,undefined);
  assert.equal(h.objects.jizo,undefined);
  assert.equal(h.milestones.length,1);
  assert.deepEqual(h.depth.items.painting,painting);
  assert.equal(JSON.stringify(h),JSON.stringify(run(slot,1)));
  assert.equal(last(run(slot,1,null,[])).text,t);
  assert.equal(last(run(slot,1,painting,[row],'veranda')).text,'尊氏 · 画出轮廓');
  assert.equal(last(run(slot,1,painting,[row],'study','直义')).text,'直义 · 画出轮廓');
  const snapshot=JSON.stringify(h);
  L.finish(h,who,{id:'jizo',scene:'study'},g,slot+1);
  assert.equal(JSON.stringify(h),snapshot);
}
assert.ok(outlines.ordinary&&outlines.pale&&outlines.turn);
console.log('jizo outline choices',outlines);
