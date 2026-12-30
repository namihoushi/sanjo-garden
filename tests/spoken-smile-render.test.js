'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../stage-model.js');
const source=fs.readFileSync(path.join(__dirname,'../presentation.js'),'utf8');
// Execute the actual presentation gate against real stage layouts, not a copied predicate.
// This catches the talk pose regression from #526/#527; DOM rendering remains a browser test.
const start=source.indexOf('if(spokenSmile===p.id&&voice===p.id');
const end=source.indexOf('p.amused=true;',start);
assert.ok(start>=0&&end>start,'production render gate exists');
const apply=new Function('p','spokenSmile','voice','artwork','rigs','scene',source.slice(start,end)+'p.amused=true;');
let n=0;
function eq(a,b,m){assert.equal(a,b,m);n++;}
for(const activity of ['rest','tea']){
 for(const speaker of ['bro','tada']){
  const state={away:{},livingHistory:{actors:{'尊氏':{id:activity,scene:'veranda',status:'active'},'直义':{id:activity,scene:'veranda',status:'active'}}}};
  const before=JSON.stringify(state);
  const cast=M.layout('veranda',state,{speaker});
  const p=cast.people.find(p=>p.id===speaker),peer=cast.people.find(p=>p.id!==speaker);
  eq(p.pose,activity==='rest'?'talk':'tea','actual speaker pose');
  eq(peer.pose,activity==='rest'?'turn':'tea','actual listener pose');
  const rigs=Object.fromEntries(cast.people.map(q=>[q.id,{last:{scene:'veranda',visible:true,x:q.x,y:q.y}}]));
  const run=(q=p,cue=speaker,voice=speaker,art={},rs=rigs,scene='veranda')=>{
   const copy={...q};delete copy.amused;apply(copy,cue,voice,art,rs,scene);
   const {amused,...unchanged}=copy;eq(JSON.stringify(unchanged),JSON.stringify(q),'only expression may change');return !!amused;
  };
  eq(run(),true,'explicit speaking smile');
  eq(run(peer),false,'listener never inherits cue');
  eq(run(p,null),false,'ordinary speech is not a smile');
  eq(run(p,speaker,peer.id),false,'wrong actual speaker');
  for(const pose of ['turn','read','write','recline','offer','walk'])eq(run({...p,pose}),false,pose);
  eq(run({...p,pose:'sit'}),true,'existing sit behavior');
  for(const prop of ['outdoor','company','catWatch','peerLook','pathLook','sleeveCare','peek','bow','gassho'])eq(run({...p,[prop]:true}),false,prop);
  eq(run({...p,visible:false}),false);
  for(const layer of ['body','expression'])eq(run(p,speaker,speaker,{[speaker]:{[p.pose]:{[layer]:true}}}),false,'custom '+layer);
  eq(run(p,speaker,speaker,{},{}),false,'missing rig');
  eq(run(p,speaker,speaker,{},{...rigs,[speaker]:{...rigs[speaker],animation:{playState:'running'}}}),false,'moving');
  eq(run(p,speaker,speaker,{},{...rigs,[speaker]:{last:{...rigs[speaker].last,x:p.x+1}}}),false,'changed anchor');
  eq(run(p,speaker,speaker,{},rigs,'study'),false,'scene changed');
  eq(JSON.stringify(state),before,'no save mutation');
 }
}
console.log('spoken smile render gate: '+n+' assertions passed');
