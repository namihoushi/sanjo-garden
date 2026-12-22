'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const C=require('../companionship.js'),M=require('../stage-model.js');
const window={},document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango,look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
let starts=0,echoes=0;const who=new Set();
for(let i=0;i<1000;i++){
  const slot=2000000+i,ms=slot*900000,g={minutes:732,period:'noon',weather:{kind:'clear'}};
  const a={id:'look',scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1};
  const s={livingHistory:{seed:'garden-sleeve-test',cursor:slot,actors:{'尊氏':{...a},'直义':{...a}}}};
  const p=M.layout('veranda',s).people,before=JSON.stringify([s,p]);
  const call=(age,state=s,people=p,light=g)=>C.gardenSleeve(state,light,people,ms+age);
  const first=call(720000),reply=call(732000);
  assert.equal(call(719999),null);assert.equal(call(728000),null);assert.equal(call(731999),null);assert.equal(call(740000),null);
  assert.equal(call(727999),first);assert.equal(call(739999),reply);
  assert.equal(C.gardenNod(s,g,p,ms+720000),null);assert.equal(C.gardenPeerLook(s,g,p,ms+720000),null);
  if(first){starts++;who.add(first);if(reply){echoes++;assert.notEqual(first,reply);}}else assert.equal(reply,null);
  assert.equal(call(720000,{...s,storyCaption:'story'}),null);
  assert.equal(call(720000,{...s,away:{bro:true}}),null);
  assert.equal(call(720000,{...s,livingHistory:{...s.livingHistory,invitation:{}}}),null);
  assert.equal(call(720000,s,p,{...g,weather:{kind:'rain'}}),null);
  for(const patch of [{visible:false},{outdoor:false},{pose:'sit'},{company:'lean'},{token:slot-1},{x:900}]){
    assert.equal(call(720000,s,[{...p[0],...patch},p[1]]),null);
  }
  for(const patch of [{id:'flowers'},{scene:'study'},{until:slot},{status:'done'}]){
    const h=s.livingHistory;assert.equal(call(720000,{...s,livingHistory:{...h,actors:{...h.actors,'尊氏':{...a,...patch}}}}),null);
  }
  assert.equal(JSON.stringify([s,p]),before);
}
assert.ok(starts>100&&starts<350);assert.ok(echoes>30&&echoes<starts);assert.equal(who.size,2);
for(const id of ['bro','tada']){
  const plain=D.person(id,'flowers',look,1,'',true),cue=D.person(id,'adjust-sleeve',look,1,'',true);
  assert.ok(cue.includes('data-sleeve-care=""'));assert.ok(!cue.includes('class="dg-paw"'));
  assert.equal(cue.slice(0,cue.indexOf('data-sleeve-care')),plain.slice(0,plain.indexOf('class="dg-paw"')));
  assert.equal(D.person(id,'flowers',look,1,'',true),plain);
}
const src=read('presentation.js');
assert.ok(src.includes('p.sleeveCare=p.id===sleeveCare'));
assert.ok(src.includes("p.sleeveCare?'adjust-sleeve'"));
assert.ok(src.includes('data-sleeve-care=""'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('garden sleeve:',starts,'echoes:',echoes);
