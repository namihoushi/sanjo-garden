'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life.js'),M=require('../stage-model.js'),I=require('../inner-life.js');
const src=fs.readFileSync(path.join(__dirname,'..','presentation.js'),'utf8');
const start=src.indexOf('    const studyVisitClear='),end=src.indexOf('    const voice=',start);
assert.ok(start>=0&&end>start);
const clearance=new Function('scene','paperProps','routineProps','daily','SanjoLife','s','cat','cast','window','story','simMs','studyNapSeated','verandaPaperClear','sharedCatPaperClear',src.slice(start,end)+'return studyVisitClear;');
const slot=2000002;
function fixture(token=slot-1,stage='mark',peerScene='veranda'){
 const story={cursor:slot,actors:{
  '尊氏':{status:'active',id:'rest',intent:'rest',scene:peerScene,since:token,until:slot+1},
  '直义':{status:'active',id:'reading',intent:'project',scene:'study',since:token,until:slot+1}},
  garden:{cat:{scene:'study',action:'near',changed:token}},quiet:{cat:{id:'tada',scene:'study',changed:token}},inner:{paper:{scene:'study',stage}}};
 const s={livingHistory:story,away:{}},cast=M.layout('study',s);
 const p=cast.people.find(p=>p.id==='tada'),cat=cast.cat;
 cat.x=p.x+56;cat.y=409;
 return {story,s,cast,p,cat,scene:'study',visible:true,routine:''};
}
function run(f,second=slot*900){
 const paper=I.props(f.story,f.scene);
 return clearance(f.scene,paper,f.routine,paper+f.routine,{visible:()=>f.visible},f.s,f.cat,f.cast,{SanjoQuiet:Q},f.story,()=>second*1000,false,false,false);
}
for(const token of [slot-1,slot-2])for(const stage of ['mark','ink','blank'])for(const room of ['study','veranda','stream']){
 const f=fixture(token,stage,room),before=JSON.stringify(f),x=f.cat.x,y=f.cat.y;let glances=0;
 for(let i=0;i<67;i++){
  const t=slot*900+i;
  assert.equal(Q.studyVisitAnchor(f.story,f.p,f.cat,slot),true);
  assert.equal(run(f,t),stage!=='blank');
  assert.equal(f.cat.x,x);assert.equal(f.cat.y,y);
  if(Q.studyVisitObserver(f.story,f.p,f.cat,t))glances++;
 }
 assert.equal(glances,token%3===0?8:0);
 assert.equal(JSON.stringify(f),before);
}
for(const change of [
 f=>delete f.story.quiet,f=>f.story.quiet.cat.id='bro',f=>f.story.quiet.cat.changed--,
 f=>f.story.garden.cat.changed=-1,f=>f.story.garden.cat.action='sleep',
 f=>f.story.actors['直义'].until=slot,f=>f.story.invitation={},f=>f.p.company='lean',
 f=>f.p.pose='write',f=>f.cat.y=400,f=>f.cat.x=450,f=>f.visible=false,
 f=>f.routine='tray',f=>f.story.cursor--
]){
 const f=fixture();change(f);assert.equal(run(f),false);
 if(f.cat.visible&&f.cat.x>223&&f.cat.x<510)throw Error('clearance failed to move unconfirmed cat');
 assert.equal(f.cat.x,195);
}
const absent=fixture();absent.cat.visible=false;const old=absent.cat.x;
assert.equal(run(absent),false);assert.equal(absent.cat.x,old);
console.log('study paper clearance: whole visit, both tokens, real paper markup and legacy avoidance passed');
