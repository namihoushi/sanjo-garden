'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const window={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango;
const src=read('presentation.js');
const start=src.indexOf('  function move(r,p,scene){'),end=src.indexOf('  function talker(){',start);
assert.ok(start>=0&&end>start);
const moveSource=src.slice(start,end);
function node(){
 return {style:{},dataset:{},attrs:{},innerHTML:'',setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},toggleAttribute(){},append(){},querySelector(sel){this.found=this.found||{};if(sel==='[data-cat-eyes]')return this.eyes||(this.eyes={style:{}});return this.found[sel]||(this.found[sel]=node());},querySelectorAll(){return [];}};
}
for(const mode of [false,true]){
 const actor=node();actor.id='cat';
 const r={actor,ground:node(),body:node(),native:node(),added:node(),last:null};
 const move=new Function('D','SanjoWardrobe','s','garden','artwork','make','reduced',moveSource+';return move;')({on:mode,cat:D.cat},{current:()=>({key:'test'})},{},()=>({}),{},node,{matches:true});
 const p={visible:true,x:340,y:390,scale:1,toward:1,token:4};
 for(const pose of ['sleep','stretch','watch','paw','stretch','pounce','sleep']){
  const frame={...p,pose},before=JSON.stringify(frame);
  move(r,frame,'veranda');
  assert.equal(JSON.stringify(frame),before);
  assert.equal(r.actor.dataset.action,pose);
  assert.equal(r.ground.attrs.transform,'translate(340 390) scale(1)');
  assert.equal(r.added.innerHTML.includes('data-cat-stretch'),pose==='stretch');
  assert.equal(r.added.innerHTML.includes('data-cat-paw'),pose==='paw');
  assert.equal(r.body.attrs.transform,pose==='stretch'?'scale(1.10 .86)':pose==='pounce'?'rotate(-7)':'');
  assert.equal(r.native.eyes.style.display,['paw','watch','pounce'].includes(pose)?'none':'');
  assert.equal(r.added.innerHTML.includes('data-cat-awake-eyes'),['watch','pounce'].includes(pose));
  assert.equal(r.doll.innerHTML.includes('data-cat-stretch'),mode&&pose==='stretch');
  assert.equal(r.doll.innerHTML.includes('data-cat-paw'),mode&&pose==='paw');
  assert.equal(r.body.style.display,mode?'none':'');
  assert.equal(D.cat(pose).includes('data-cat-stretch'),pose==='stretch');
  assert.equal(D.cat(pose).includes('data-cat-paw'),pose==='paw');
 }
 assert.equal(r.added.innerHTML,'');
}
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
assert.ok(/sw\.js\?v=\d+/.test(html));
console.log('cat stretch: distinct forepaws, both modes, no anchor/state changes, pose restoration');
