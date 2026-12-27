'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const Life=require('../life');
const slot=2000000,t=slot*Life.SLOT;
const actor=Object.freeze({id:'incense',scene:'shrine',status:'active',rite:'beads',riteSlot:slot});
const src=read('presentation.js'),w={};
new Function('window','document','localStorage',read('dango.js'))(w,{createElement:()=>({}),head:{append:()=>{}}},{getItem:()=>null});
const look={palette:['#a00','#800'],trim:'#fff',v:[0,0,0,0,0]};
const setFlag=src.match(/p\.beads=p\.id==='tada'&&rite\.action==='持珠默念';/)[0];
const flag=new Function('p','rite',setFlag+'return p.beads;');
const render=(id,pose,dir,beads)=>w.SanjoDango.person(id,pose,look,dir,'',false,false,false,'','',0,false,0,false,'',false,false,false,0,false,false,0,false,0,beads);
for(const age of [0,89999,90000,300000,689999,690000,719999,720000,779999,780000,869999,870000,899999]){
 const rite=Life.observance(actor,t+age),expected=age>=90000&&age<780000&&!(age>=690000&&age<720000);
 assert.equal(flag({id:'tada'},rite),expected);
 assert.equal(flag({id:'bro'},rite),false);
 for(const dir of [-1,1]){
  const svg=render('tada',rite.pose==='sit'?'pray':rite.pose,dir,expected);
  assert.equal(svg.includes('data-shrine-beads'),expected);
  if(expected)assert.equal((svg.match(/fill="#be9059"/g)||[]).length,12);
  for(const cls of ['sanjo-bead-pinch','sanjo-bead-loop'])assert.equal(svg.includes('class="'+cls+'"'),expected);
 }
 for(const kind of ['still','sutra','road','lamp','bloom'])
  assert.equal(flag({id:'tada'},Life.observance({...actor,rite:kind},t+age)),false);
}
assert.ok(!render('bro','pray',1,true).includes('data-shrine-beads'));
assert.ok(!render('tada','watch',1,true).includes('data-shrine-beads'));
assert.ok(src.includes('else if(p.beads&&p.gassho)'));
assert.ok(src.includes('p.gassho,p.beads,p.bow'));
assert.ok(src.includes('p.pathLook,!!p.beads&&!!p.gassho'));
for(const name of ['presentation.js','dango.js']){
 const version=read('index.html').match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))[0];
 assert.ok(read('sw.js').includes(version));
}
const motion=src.match(/@media\(prefers-reduced-motion:no-preference\)\{[\s\S]*?@keyframes sanjo-bead-loop[^\n]*\n\s*\}/)[0];
for(const cls of ['sanjo-bead-pinch','sanjo-bead-loop']){
 assert.ok(motion.includes('[data-shrine-beads] .'+cls+'{animation:'));
 assert.ok(src.includes('class="'+cls+'"'));
}
assert.ok(motion.includes('translate:0 1.4px')&&motion.includes('translate:0 .7px'));
console.log('bead recitation hand pose, quiet motion and phase boundaries OK');
