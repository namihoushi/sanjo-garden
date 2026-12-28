'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const C=require('../companionship.js'),M=require('../stage-model.js');
const window={}, document={createElement:()=>({}),head:{append(){}}};
new Function('window','document','localStorage',read('dango.js'))(window,document,{getItem:()=>null});
const D=window.SanjoDango, look={palette:['#789','#456'],v:[0,0,0,0,0],trim:'#abc'};
let count=0,who=new Set();
for(let i=0;i<400;i++){
  const slot=2000000+i,ms=slot*900000,g={minutes:731,period:'noon',weather:{kind:'clear'}};
  const a=id=>({id,scene:'veranda',status:'active',intent:'rest',since:slot,until:slot+1});
  const s={livingHistory:{seed:'tea-rest-sleeve-test',cursor:slot,actors:{'尊氏':a(i%2?'rest':'tea'),'直义':a(i%2?'tea':'rest')}}};
  const p=M.layout('veranda',s).people,before=JSON.stringify([s,p]);
  const call=(age,state=s,people=p,light=g)=>C.teaRestSleeve(state,light,people,ms+age);
  const first=call(660000);
  assert.equal(call(659999),null);assert.equal(call(666000),null);assert.equal(call(665999),first);
  if(first){count++;who.add(first);assert.equal(first,i%2?'bro':'tada');}
  for(const patch of [{visible:false},{outdoor:true},{company:'lean'},{amused:true},{token:slot-1},{x:900},{pose:'watch'},{toward:1}]){
    assert.equal(call(660000,s,[{...p[0],...patch},p[1]]),null);
  }
  for(const patch of [{id:'birds'},{scene:'study'},{until:slot},{status:'done'}]){
    const h=s.livingHistory;assert.equal(call(660000,{...s,livingHistory:{...h,actors:{...h.actors,'尊氏':{...h.actors['尊氏'],...patch}}}}),null);
  }
  assert.equal(call(660000,{...s,storyCaption:'story'}),null);
  assert.equal(call(660000,{...s,away:{tada:true}}),null);
  assert.equal(call(660000,{...s,livingHistory:{...s.livingHistory,invitation:{}}}),null);
  assert.equal(call(660000,s,p,{...g,minutes:730}),null);
  assert.equal(call(660000,s,p,{...g,period:'night'}),null);
  assert.equal(JSON.stringify([s,p]),before);
  for(const id of ['rest','tea']){
    const both={livingHistory:{...s.livingHistory,actors:{'尊氏':a(id),'直义':a(id)}}};
    assert.equal(call(660000,both,M.layout('veranda',both).people),null);
  }
}
assert.ok(count>60&&count<170);assert.equal(who.size,2);
for(const id of ['bro','tada']){
  const facing=id==='bro'?-1:1;
  const cue=D.person(id,'adjust-sleeve',look,facing,'',false);
  assert.ok(cue.includes('data-sleeve-care=""'));assert.ok(!cue.includes('class="dg-tea"'));
  assert.ok(D.person(id,'tea',look,facing,'',false).includes('class="dg-tea"'));
}
const src=read('presentation.js');
assert.ok(src.includes('const sleeveCare=teaSleeve||'));
assert.ok(src.includes('window.SanjoCompanionship.teaRestSleeve(s,light,cast.people,simMs())'));
assert.ok(src.includes('if(teaSleeve===p.id&&(help||p.catWatch'));
assert.ok(src.includes("p.sleeveCare?'adjust-sleeve'"));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('tea rest sleeve:',count,'of 400 eligible slots; both actors represented');
