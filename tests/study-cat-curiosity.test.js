'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const slot=2000002, token=slot-1;
function fixture(visit=slot-1){
  const h={cursor:slot,actors:{
    '尊氏':{status:'active',id:'rest',intent:'rest',scene:'veranda',since:token,until:slot+1},
    '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:token,until:slot+1}},
    garden:{cat:{scene:'study',action:'near',changed:visit}},quiet:{cat:{id:'tada',scene:'study',changed:visit}}};
  const cast=M.layout('study',{livingHistory:h,away:{}}),p=cast.people.find(p=>p.id==='tada'),cat=cast.cat;
  cat.x=p.x+56;cat.y=409;
  return {h,p,cat};
}
let hit;
for(const visit of [slot,slot-1,slot-2]){
  const {h,p,cat}=fixture(visit);let offers=0,replies=0;
  for(let t=slot*900;t<slot*900+67;t++){
    p.studyCatOffer=Q.studyCatOffer(h,p,cat,t);
    const before=JSON.stringify({h,p,cat}),reply=Q.studyCatCuriosity(h,p,cat,t);
    if(p.studyCatOffer)offers++;
    if(reply){replies++;assert.ok(p.studyCatOffer);if(visit===slot-1)hit=t;}
    assert.equal(JSON.stringify({h,p,cat}),before);
  }
  assert.equal(offers,3);
  assert.equal(replies,visit%3===1?0:2);
}
assert.ok(Number.isSafeInteger(hit));
for(const change of [
  f=>f.p.studyCatOffer=false,f=>f.cat.visible=false,f=>f.cat.action='sleep',f=>f.cat.x-=20,
  f=>f.cat.y--,f=>f.h.quiet.cat.id='bro',f=>f.h.invitation={},f=>f.h.cursor++,
  f=>f.h.actors['直义'].until=slot,f=>f.p.toward=-1
]){
  const f=fixture();f.p.studyCatOffer=true;change(f);
  assert.equal(Q.studyCatCuriosity(f.h,f.p,f.cat,hit),false);
}
const src=read('presentation.js'),start=src.indexOf('  function move(r,p,scene){'),end=src.indexOf('  function talker(){',start);
assert.ok(start>=0&&end>start);
const win={},doc={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(win,doc,{getItem:()=>null});
function node(id){return {id,style:{},attrs:{},dataset:{},setAttribute(k,v){this.attrs[k]=v;},
  removeAttribute(k){delete this.attrs[k];},toggleAttribute(k,on){if(on)this.attrs[k]='';else delete this.attrs[k];},
  querySelector(){return null;},querySelectorAll(){return [];},append(){}};}
for(const mode of [false,true]){
  const D={on:mode,cat:win.SanjoDango.cat},r={actor:node('cat'),body:node(),native:node(),added:node(),ground:node(),doll:node()};
  const move=new Function('D','SanjoWardrobe','s','garden','artwork','make','reduced',src.slice(start,end)+'return move;')(
    D,{current:()=>({key:'test'})},{},()=>({}),{},()=>node(),{matches:true});
  const p={visible:true,x:337,y:409,scale:.62,toward:1,pose:'near'};
  move(r,{...p,studyCatCurious:true},'study');
  assert.equal(r.body.attrs.transform,'skewX(12)');
  assert.equal(r.doll.attrs.transform,'skewX(12)');
  assert.equal(r.ground.attrs.transform,'translate(337 409) scale(0.62)');
  assert.equal(r.actor.dataset.action,'near');
  assert.ok(Object.hasOwn(r.actor.attrs,'data-study-cat-curious'));
  move(r,{...p,studyCatCurious:false},'study');
  assert.equal(r.body.attrs.transform,'');
  assert.equal(r.doll.attrs.transform,'');
  assert.ok(!Object.hasOwn(r.actor.attrs,'data-study-cat-curious'));
  for(const [pose,shape] of [['sleep',''],['stretch','scale(1.10 .86)'],['pounce','rotate(-7)'],['paw','']]){
    move(r,{...p,pose,studyCatCurious:true},'study');
    assert.equal(r.body.attrs.transform,shape);
    assert.ok(!Object.hasOwn(r.actor.attrs,'data-study-cat-curious'));
  }
}
assert.ok(src.includes("scene==='study'&&!catPawBeat&&!isBrowsing()&&SanjoLife.visible(s)&&cast.people.some"));
const args=require('./source-shape').callArgs(src,'studyCatCuriosity?.(');
assert.deepEqual(args.slice(0,4),['story','p','cat','quietSecond']);
assert.ok(args.includes('selfCatCuriosity'));
{
  // Use the real stage layout and the same floor anchor as presentation.
  const now=100,visit=97;
  const h={cursor:now,actors:{
    '尊氏':{status:'active',id:'jizo',intent:'project',scene:'study',since:99,until:102},
    '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:99,until:102}},
    garden:{cat:{scene:'study',action:'near',changed:visit}},
    quiet:{cat:{id:'bro',scene:'study',changed:visit}}};
  const cast=M.layout('study',{livingHistory:h,away:{}}),p=cast.people.find(p=>p.id==='bro'),cat=cast.cat;
  cat.x=p.x+56;cat.y=409;
  const at=phase=>Array.from({length:67},(_,i)=>now*900+i).find(t=>(t%67+visit%23+13)%67===phase);
  const before=JSON.stringify({h,p,cat});
  for(const phase of [50,51,52])assert.equal(Q.studyCatCuriosity(h,p,cat,at(phase),true),true);
  for(const phase of [46,49,53,60])assert.equal(Q.studyCatCuriosity(h,p,cat,at(phase),true),false);
  assert.equal(Q.studyCatCuriosity(h,p,cat,at(51)),false);
  assert.equal(JSON.stringify({h,p,cat}),before);
  for(const change of [{visible:false},{pose:'read'},{toward:1},{company:'lean'},{token:98},{x:p.x-10}])
    assert.equal(Q.studyCatCuriosity(h,{...p,...change},cat,at(51),true),false);
  for(const change of [{visible:false},{action:'sleep'},{y:408},{x:cat.x-10}])
    assert.equal(Q.studyCatCuriosity(h,p,{...cat,...change},at(51),true),false);
  for(const change of [{cursor:99},{invitation:{}},{quiet:{cat:{id:'tada',scene:'study',changed:visit}}},
    {garden:{cat:{scene:'study',action:'near',changed:96}}},{actors:{...h.actors,'尊氏':{...h.actors['尊氏'],until:now}}}])
    assert.equal(Q.studyCatCuriosity({...h,...change},p,cat,at(51),true),false);
}
console.log('study cat curiosity: optional independent response, fixed floor, both rigs and restoration passed');
