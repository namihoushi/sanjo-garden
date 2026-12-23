'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const dango=read('dango.js'),source=read('presentation.js');
const win={};
new Function('window','document','localStorage',dango)(win,{createElement:()=>({}),head:{append(){}}},{getItem:()=>null});
const look={palette:['#a98','#876'],v:[0,null,5,0,0],trim:'#fff'};
const render=(id,pose,dir,watch,side)=>win.SanjoDango.person(id,pose,look,dir,'',false,false,watch,'','',side);
for(const id of ['bro','tada'])for(const pose of ['read','write','paint'])for(const dir of [-1,1])for(const side of [-1,1]){
 const normal=render(id,pose,dir,false,0),gaze=render(id,pose,dir,true,side),after=render(id,pose,dir,false,0);
 const face=gaze.match(/data-cat-watch="" transform="translate\(0 -80\) rotate\((-?\d+)\) scale\((-?\d+) 1\)"/);
 assert.ok(face);
 assert.equal(Number(face[1])*dir,10*side);
 assert.equal(Number(face[2])*dir,(id==='bro'?-1:1)*side);
 assert.ok(gaze.includes('class="dango" transform="scale('+dir+' 1)"'));
 assert.ok(!gaze.includes('class="dg-nod"'));
 assert.equal(gaze.includes('data-desk-pen-paused=""'),pose!=='read');
 assert.equal(gaze.includes('class="dg-pen"'),false);
 assert.equal(normal.includes('class="dg-pen"'),pose!=='read');
 assert.equal(normal,after);
}
const start=source.indexOf('    const deskSide='),end=source.indexOf('    ink.style.display=',start);
assert.ok(start>=0&&end>start);
const rotate=new Function('p','look','side','up','busy','plant','inspect','down','neck',source.slice(start,end)+'return neck.style.rotate;');
for(const side of [-1,1])for(const dir of [-1,1])for(const target of [-1,1]){
 const flip=dir===side?1:-1;
 const p={toward:dir,studyCatSide:target};
 assert.equal(parseFloat(rotate(p,'cat',side,false,true,false,false,true,{style:{}}))*flip,target*8);
 assert.equal(rotate(p,'still',side,false,true,false,false,false,{style:{}}),'');
 assert.equal(rotate({...p,studyCatSide:0},'cat',side,false,true,false,false,true,{style:{}}),side*5+'deg');
}
assert.ok(source.includes('p.catWatch,p.studyCatSide,p.shootWatch'));
{
 const Shape=require('./source-shape'),args=Shape.callArgs(source,'D.person(');
 const params=Shape.callArgs(fs.readFileSync(path.join(__dirname,'..','dango.js'),'utf8'),'function person(').map(x=>x.split('=')[0]);
 for(const n of ['sketchSubject','studyCatSide','gardenNod','peerLook','studyBookShow','studyPaintShow','studyReadingPause'])
  assert.equal(args.indexOf('p.'+n),params.indexOf(n),n+' reaches the dango renderer');
}
assert.ok(source.includes('p.studyCatSide=studyLook&&p.catWatch?Math.sign(cat.x-p.x):0;'));
console.log('study cat direction: 24 dango combinations, 8 scroll combinations');
