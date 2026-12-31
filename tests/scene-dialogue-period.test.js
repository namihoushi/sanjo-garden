'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const src=read('scene-live.js'),w={};
new Function('window',read('content/scene-dialogues.js'))(w);
const daylight=w.SanjoDialogue.find(d=>d.lines[0][1]==='そろそろ戻るか。');
const night=w.SanjoDialogue.find(d=>d.place==='veranda'&&d.periods?.includes('night'));
function fixture(period,topics,place='veranda'){
 const win={SanjoDialogue:topics,SanjoPresentation:{scene:()=>place,browsing:()=>false}};
 const g={period};let pending=null,box;
 const el=()=>({style:{},dataset:{},children:[],setAttribute(){},append(x){this.children.push(x)},replaceChildren(){this.children=[];this.textContent=''},insertBefore(x){return x},querySelector(){return null},removeAttribute(){}});
 const stage=el(),anchor=el(),dialog=el();dialog.after=x=>box=x;
 const doc={querySelector:()=>stage,createElementNS:el,createElement:el,getElementById:id=>id==='dialog'?dialog:anchor};
 const random=Object.create(Math);random.random=()=>0;
 const refresh=new Function('window','document','garden','s','paint','setTimeout','clearTimeout','Math',src+';return paint;')(win,doc,()=>g,{away:{}},()=>{},f=>{pending=f;return 1},()=>{pending=null},random);
 return {box,refresh,g,tick(){const f=pending;pending=null;f?.()}};
}
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++};
for(const p of ['morning','noon','afternoon']){
 const x=fixture(p,[daylight]);eq(x.box.textContent,'尊氏 · そろそろ戻るか。 / 差不多该回去了吧。');x.tick();eq(x.box.textContent.includes('まだ日'),true);
}
for(const p of ['dawn','dusk','night','unknown'])eq(fixture(p,[daylight]).box.textContent,'');
for(const p of ['dusk','night']){
 const x=fixture(p,[night]);for(const l of night.lines){eq(x.box.textContent,l.join(' · ').replace(' · '+l[2],' / '+l[2]));x.tick()}eq(x.box.textContent,'');
}
for(const p of ['dawn','morning','noon','afternoon'])eq(fixture(p,[night]).box.textContent,'');
let x=fixture('afternoon',[daylight]);x.g.period='night';x.tick();eq(x.box.textContent,'');
x=fixture('afternoon',[daylight]);x.g.period='dusk';x.refresh();eq(x.box.textContent,'');
x=fixture('afternoon',[daylight]);for(let i=0;i<4;i++)x.tick();const button=x.box.children[0];eq(button.textContent,'再添一杯茶');x.g.period='night';button.onclick();eq(x.box.textContent,'');eq(x.box.children.length,0);
x=fixture('afternoon',[daylight]);for(let i=0;i<4;i++)x.tick();x.box.children[0].onclick();eq(x.box.textContent.includes('今日は'),true);x.g.period='night';x.tick();eq(x.box.textContent,'');
const untagged=w.SanjoDialogue.find(d=>d.place==='veranda'&&!d.periods);
eq(fixture('night',[untagged]).box.textContent.includes(untagged.lines[0][1]),true);
eq(fixture('night',[daylight,night]).box.textContent.includes(night.lines[0][1]),true);
eq(fixture('afternoon',[night,daylight]).box.textContent.includes(daylight.lines[0][1]),true);
eq(fixture('night',[]).box.textContent,'');
const plan=w.SanjoDialogue.find(d=>d.lines[0][1]==='今日は何をなさいますか。');
const camp=w.SanjoDialogue.find(d=>d.lines[0][1].startsWith('昔、陣中で'));
const dawn=w.SanjoDialogue.find(d=>d.place==='veranda'&&d.periods?.length===1&&d.periods[0]==='dawn');
for(const [topic,allowed] of [[plan,['dawn','morning','noon']],[camp,['dawn','morning']],[dawn,['dawn']]]){
 eq(Boolean(topic),true);
 for(const p of ['dawn','morning','noon','afternoon','dusk','night','unknown']){
  const y=fixture(p,[topic],topic.place);
  if(allowed.includes(p)){
   for(const l of topic.lines){eq(y.box.textContent,l[0]+' · '+l[1]+' / '+l[2]);y.tick()}
   eq(y.box.textContent,'');
  }else eq(y.box.textContent,'');
 }
}
x=fixture('dawn',[dawn]);x.g.period='morning';x.tick();eq(x.box.textContent,'');
x=fixture('dawn',[daylight,night,dawn]);eq(x.box.textContent.includes(dawn.lines[0][1]),true);
x=fixture('night',[plan,night]);eq(x.box.textContent.includes(night.lines[0][1]),true);
const stone=w.SanjoDialogue.find(d=>d.place==='stream'&&!d.periods);
x=fixture('night',[camp,stone],'stream');eq(x.box.textContent.includes(stone.lines[0][1]),true);
console.log(n+' scene dialogue assertions passed');
