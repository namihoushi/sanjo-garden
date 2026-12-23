'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
for(const scene of ['veranda','study','robata']){
  for(let token=100;token<=107;token++){
    const h={cursor:110,garden:{cat:{scene,action:'sleep',changed:token}}};
    const cat={visible:true,action:'sleep',x:291,y:381};
    const before=JSON.stringify({h,cat});
    const normal=[],cushion=[];
    for(let second=0;second<101;second++){
      const shape=Q.catNapShape(h,cat,scene,110,second);
      const seat=Q.catNapShape(h,cat,scene,110,second,true);
      assert.equal(shape,Q.catNapShape(h,cat,scene,110,second+101));
      assert.equal(seat,Q.catNapShape(h,cat,scene,110,second+101,true));
      assert.ok(['','scale(.92 1)','scale(1.04 .91)'].includes(shape));
      assert.ok(['','scale(.92 1)'].includes(seat));
      if(shape)normal.push(shape);
      if(seat)cushion.push(seat);
    }
    assert.equal(normal.length,token%4===0?0:40);
    assert.equal(cushion.length,normal.length);
    assert.ok(normal.every(x=>x===(token%4===2&&scene!=='robata'?'scale(1.04 .91)':'scale(.92 1)')));
    assert.equal(JSON.stringify({h,cat}),before);
    const sec=(132-token)%101;
    for(const change of [
      (h,c)=>h.cursor=109,(h,c)=>delete h.garden.cat.changed,
      (h,c)=>h.garden.cat.changed=111,(h,c)=>h.garden.cat.action='near',
      (h,c)=>h.garden.cat.scene='bedroom',(h,c)=>c.visible=false,
      (h,c)=>c.action='stretch',(h,c)=>c.action='paw'
    ]){
      const v=JSON.parse(before);change(v.h,v.cat);
      assert.equal(Q.catNapShape(v.h,v.cat,scene,110,sec),'');
    }
    assert.equal(Q.catNapShape(h,cat,'bedroom',110,sec),'');
    assert.equal(Q.catNapShape(h,cat,scene,110,-1),'');
    assert.equal(Q.catNapShape(h,cat,scene,110,NaN),'');
  }
}
const p=read('presentation.js');
const Shape=require('./source-shape');
Shape.includesAll(Shape.arrayItems(p,'const key=['),['p.catNapShape'],'render key');
assert.ok(p.includes("p.pose==='sleep'?(p.catNapShape||''):''"));
assert.ok(p.includes("if(id==='cat')r.doll.setAttribute('transform',catShape)"));
assert.ok(p.includes("r.body.setAttribute('transform',catShape)"));
assert.ok(p.includes('const catNapShape=calm&&!isBrowsing()&&!reduced.matches&&!document.hidden&&!catPawBeat'));
assert.ok(p.includes('studyCatCurious,catNapShape},scene)'));
const html=read('index.html'),sw=read('sw.js');
for(const name of ['quiet-life.js','presentation.js']){
  const version=html.match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];
  assert.ok(version&&sw.includes(version));
}
console.log('cat nap silhouette passed');
