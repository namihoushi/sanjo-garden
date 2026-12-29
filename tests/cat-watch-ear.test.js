'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const w={},doc={createElement:()=>({}),head:{append(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
const D=w.SanjoDango;
for(const scene of ['veranda','study','robata']){
  for(let token=100;token<=123;token++){
    const h={cursor:124,garden:{cat:{scene,action:'watch',changed:token}}};
    const cat={visible:true,action:'watch'};
    const before=JSON.stringify({h,cat});
    let n=0;
    for(let second=0;second<79;second++){
      const ear=Q.catWatchEar(h,cat,scene,124,second);
      assert.equal(ear,Q.catWatchEar(h,cat,scene,124,second+79));
      const phase=(second+token%79)%79;
      const side=token%2===0?-1:1;
      const expected=token%3===0?0:phase>=26&&phase<30?side:token%4===1&&phase>=36&&phase<39?-side:0;
      assert.equal(ear,expected);
      if(ear)n++;
      assert.equal(Q.catWatchEar(h,{...cat,action:'sleep'},scene,124,second),0);
      const svg=D.cat('watch',false,ear);
      assert.equal(svg.includes('L-47 -42'),ear===-1);
      assert.equal(svg.includes('L8 -42'),ear===1);
    }
    assert.equal(n,token%3===0?0:token%4===1?7:4);
    assert.equal(JSON.stringify({h,cat}),before);
    const second=(105-token%79)%79;
    for(const change of [
      (h,c)=>h.cursor=123,(h,c)=>delete h.garden.cat.changed,
      (h,c)=>h.garden.cat.changed=125,(h,c)=>h.garden.cat.action='near',
      (h,c)=>h.garden.cat.scene='bedroom',(h,c)=>c.visible=false,
      (h,c)=>c.action='paw'
    ]){
      const v=JSON.parse(before);change(v.h,v.cat);
      assert.equal(Q.catWatchEar(v.h,v.cat,scene,124,second),0);
    }
    assert.equal(Q.catWatchEar(h,cat,'bedroom',124,second),0);
    assert.equal(Q.catWatchEar(h,cat,scene,124,-1),0);
  }
}
for(const pose of ['sleep','stretch','paw','pounce'])for(const ear of [-1,1])
  assert.equal(D.cat(pose,false,ear),D.cat(pose));
assert.equal(D.cat('sleep',true,-1),D.cat('sleep',true));
// Independent awake study and veranda visits: no human attention or new state required.
for(const scene of ['study','veranda','robata'])for(let token=100;token<=123;token++){
  const h={cursor:124,garden:{cat:{scene,action:'near',changed:token}},
    quiet:{cat:{id:token%2?'bro':'tada',scene,changed:token}}};
  const cat={visible:true,action:'near'},before=JSON.stringify({h,cat});
  let count=0;
  for(let second=0;second<67;second++){
    const phase=(second+token%23+13)%67;
    const start=scene==='veranda'?54:46;
    const side=token%2===0?-1:1;
    const eligible=token%3!==0;
    const expected=!eligible?0:phase>=start&&phase<start+3?side:
      token%4===1&&((scene==='veranda'&&phase>=60&&phase<63)||
      (scene==='study'&&phase>=56&&phase<59))?-side:0;
    const ear=Q.catWatchEar(h,cat,scene,124,second);
    assert.equal(ear,expected);
    assert.equal(Q.catWatchEar(h,cat,scene,124,second+67),ear);
    assert.equal(Q.catWatchEar({...h,invitation:{}},cat,scene,124,second),0);
    const svg=D.cat('near',false,ear);
    assert.equal(svg.includes('L-47 -42'),ear===-1);
    assert.equal(svg.includes('L8 -42'),ear===1);
    if(ear){count++;assert.ok(phase<21||phase>=29);}
  }
  assert.equal(count,token%3!==0?
    scene!=='robata'&&token%4===1?6:3:0);
  assert.equal(JSON.stringify({h,cat}),before);
  // The return turn obeys the same stale/offstage/changed-activity guards.
  for(const phase of [46,54,56,60]){
  const sec=(phase-token%23-13+67)%67;
  for(const change of [(h,c)=>h.cursor=123,(h,c)=>delete h.garden.cat.changed,(h,c)=>h.garden.cat.changed=125,(h,c)=>h.garden.cat.scene='study-other',(h,c)=>c.visible=false,(h,c)=>c.action='paw',(h,c)=>h.garden.cat.action='stretch']){
    const v=JSON.parse(before);change(v.h,v.cat);
    assert.equal(Q.catWatchEar(v.h,v.cat,scene,124,sec),0);
  }
  }
}
// A stale or absent desk visit cannot generate the second ear turn.
for(const id of ['bro','tada']){
  const token=109,slot=124,scene='study',cat={visible:true,action:'near'};
  const h={cursor:slot,garden:{cat:{scene,action:'near',changed:token}},
    quiet:{cat:{id,scene,changed:token}}};
  const at=phase=>(phase-token%23-13+67)%67;
  for(const phase of [53,55,59,60])assert.equal(Q.catWatchEar(h,cat,scene,slot,at(phase)),0);
  for(const phase of [56,57,58])assert.equal(Q.catWatchEar(h,cat,scene,slot,at(phase)),-1);
  for(const quiet of [undefined,{}, {cat:{id:'cat',scene,changed:token}},
    {cat:{id,scene:'veranda',changed:token}},{cat:{id,scene,changed:token-1}}]){
    assert.equal(Q.catWatchEar({...h,quiet},cat,scene,slot,at(57)),0);
    assert.equal(Q.catWatchEar({...h,quiet},cat,scene,slot,at(47)),1);
  }
}
// A real hearth visitor can turn an ear without implying contact or movement.
for(const id of ['bro','tada']){
  const token=109,slot=124,scene='robata',cat={visible:true,action:'near',x:632,y:412};
  const h={cursor:slot,garden:{cat:{scene,action:'near',changed:token}},
    quiet:{cat:{id,scene,changed:token}}};
  const at=phase=>(phase-token%23-13+67)%67;
  for(const phase of [45,49,50,56,58,60])assert.equal(Q.catWatchEar(h,cat,scene,slot,at(phase)),0);
  for(const phase of [46,47,48])assert.equal(Q.catWatchEar(h,cat,scene,slot,at(phase)),1);
  for(const quiet of [undefined,{}, {cat:{id:'cat',scene,changed:token}},
    {cat:{id,scene:'study',changed:token}},{cat:{id,scene,changed:token-1}}])
    assert.equal(Q.catWatchEar({...h,quiet},cat,scene,slot,at(47)),0);
}
const p=read('presentation.js'),fig=read('figures.js');
assert.ok(fig.includes('M291 360Q286 346 296 340L294 328L304 336'));
assert.ok(p.includes("(p.pose==='watch'||p.pose==='near')?p.catWatchEar:0"));
assert.ok(p.includes("p.studyBrushRest,p.catWatchEar,p.studyWindowLook"));
assert.ok(p.includes('catWatchEar=calm&&!isBrowsing()&&!reduced.matches&&!document.hidden&&!catPawBeat'));
assert.ok(p.includes('L289 331L304 336')&&p.includes('L329 331L324 342'));
assert.ok(p.includes('data-cat-ear-patch')&&p.includes('data-cat-head-outline'));
for(const name of ['quiet-life.js','presentation.js','dango.js']){
  const html=read('index.html'),sw=read('sw.js');
  const version=html.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&sw.includes(version));
}
console.log('watch ear turns passed');
