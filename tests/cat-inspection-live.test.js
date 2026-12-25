'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../stage-model.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const cat=Object.freeze({visible:true,scene:'robata',pose:'sleep',x:632,y:412});
assert.match(M.catInspectionNote(cat),/炉旁/);
assert.match(M.catInspectionNote({...cat,catNapShape:'scale(.92 1)'}),/蜷成一团/);
assert.match(M.catInspectionNote({...cat,catNapShape:'scale(1.04 .91)'}),/舒展/);
assert.match(M.catInspectionNote({...cat,pose:'watch',catWatchEar:true}),/耳朵/);
// A study visitor can now turn an ear without changing its near pose.
for(const catWatchEar of [-1,1]){
  assert.match(M.catInspectionNote({...cat,scene:'study',pose:'near',catWatchEar}),/耳朵/);
  assert.match(M.catInspectionNote({...cat,scene:'study',pose:'watch',catWatchEar}),/耳朵/);
  assert.match(M.catInspectionNote({...cat,scene:'study',pose:'near',catWatchEar,visible:false}),/不在眼前/);
  assert.ok(!/耳朵/.test(M.catInspectionNote({...cat,pose:'sleep',catWatchEar})));
}
for(const catWatchEar of [0,false,undefined])
  assert.ok(!/耳朵/.test(M.catInspectionNote({...cat,scene:'study',pose:'near',catWatchEar})));
for(const scene of Object.keys(M.spaces)){
  for(const pose of ['sleep','watch','stretch','pounce','near','paw','unknown']){
    const p=Object.freeze({...cat,scene,pose});
    const before=JSON.stringify(p),note=M.catInspectionNote(p);
    assert.ok(note.length>0);
    assert.ok(!/廊外|落叶|挨着人/.test(note));
    assert.equal(JSON.stringify(p),before);
    assert.match(M.catInspectionNote({...p,visible:false}),/不在眼前/);
  }
}
assert.match(M.catInspectionNote(),/不在眼前/);
// Exercise the actual inspection synchronization with a small DOM adapter.
const src=read('presentation.js');
const start=src.indexOf('  function catNote(){'),end=src.indexOf('  const companyLayer=',start);
assert.ok(start>=0&&end>start);
const factory=new Function('M', 'rigs', 'label', 'camera', 'hit', 'target',
  "let inspected='cat',lastHit='';function clearInspection(){inspected=null;label.hidden=true;camera(null);}\n"+
  src.slice(start,end)+"\nreturn {syncTargets,catNote,inspected:()=>inspected};");
let writes=0,content=M.catInspectionNote(cat),cameraCalls=[];
const label={hidden:false,get textContent(){return content},set textContent(v){writes++;content=v}};
const rigs={cat:{last:cat}},hit={children:[]};
const view=factory(M,rigs,label,r=>cameraCalls.push(r),hit,()=>{});
const render=c=>{rigs.cat.last=c;view.syncTargets(c.scene,{}, {cat:c});};
render(cat);assert.equal(writes,0);assert.deepEqual(cameraCalls.at(-1),[595,378,74,51]);
render({...cat,pose:'stretch'});assert.equal(writes,1);assert.match(content,/前爪/);
render({...cat,pose:'stretch'});assert.equal(writes,1);
render({...cat,pose:'paw',x:602});assert.equal(writes,2);assert.match(content,/拨了拨/);
assert.deepEqual(cameraCalls.at(-1),[565,378,74,51]);
const visitor={...cat,scene:'study',pose:'near',x:530,y:381};
render(visitor);assert.equal(writes,3);assert.match(content,/尚未起身/);
render({...visitor,catWatchEar:-1});assert.equal(writes,4);assert.match(content,/耳朵/);
render({...visitor,catWatchEar:-1});assert.equal(writes,4);
render({...visitor,catWatchEar:1});assert.equal(writes,4);
render({...visitor,catWatchEar:0});assert.equal(writes,5);assert.match(content,/尚未起身/);
assert.deepEqual(cameraCalls.at(-1),[493,347,74,51]);
render({...visitor,visible:false});assert.equal(view.inspected(),null);assert.equal(label.hidden,true);assert.equal(cameraCalls.at(-1),null);
render(visitor);assert.equal(writes,5);assert.equal(label.hidden,true);
for(const p of ['stage-model.js','presentation.js']){
  const version=read('index.html').match(new RegExp(p.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&read('sw.js').includes(version));
}
console.log('live cat inspection: grounded notes, change-only updates, moving target and dismissal passed');
