'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Q=require('../quiet-life');
const w={},doc={createElement:()=>({}),head:{append(){},appendChild(){}}};
vm.runInNewContext(read('dango.js'),{window:w,document:doc,localStorage:{getItem:()=>null}});
const D=w.SanjoDango;
const ordinary='M18 -9Q58 -5 42 -39Q37 -45 34 -38Q41 -20 20 -23';
const tucked='M18 -9Q45 0 46 -19Q45 -28 29 -23';
for(const pose of ['sleep','stretch','watch','near','paw','pounce']){
  assert.ok(D.cat(pose).includes(ordinary));
  assert.equal(D.cat(pose,true).includes(tucked),pose==='sleep');
  if(pose!=='sleep')assert.equal(D.cat(pose,true),D.cat(pose));
}
const h={cursor:110,garden:{cat:{scene:'study',action:'sleep',changed:105}}};
const cat={visible:true,action:'sleep'};
const before=JSON.stringify({h,cat});
for(let second=0;second<101;second++){
  const shape=Q.catNapShape(h,cat,'study',110,second);
  assert.equal(D.cat('sleep',shape==='scale(.92 1)').includes(tucked),!!shape);
}
assert.equal(JSON.stringify({h,cat}),before);
const p=read('presentation.js'),fig=read('figures.js');
const native='M352 372Q392 380 388 356Q384 342 370 348';
assert.equal(fig.split(native).length-1,2);
assert.ok(p.includes('path[d="'+native+'"]'));
assert.ok(p.includes("tucked?'M352 372Q372 379 373 368Q373 359 362 359':'"+native+"'"));
assert.ok(p.includes("p.pose==='sleep'&&p.catNapShape==='scale(.92 1)'"));
assert.ok(p.includes("D.cat(pose,p.catNapShape==='scale(.92 1)',p.catWatchEar)"));
const Shape=require('./source-shape');
Shape.includesAll(Shape.arrayItems(p,'const key=['),['p.catNapShape'],'render key');
for(const name of ['dango.js','presentation.js'])Shape.versionInSync(read('index.html'),read('sw.js'),name);
console.log('nap tail tuck passed');
