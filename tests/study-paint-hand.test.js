'use strict';
// Claude 2026-12-31: the sheet Takauji raises can show what the topic talks about.
// "sheet":"hand" (gpt-study-jizo-hand-now) draws Jizo's hand holding the 宝珠; every other
// paint-show topic still shows the face study (studyPaintShow() === true), and 'look' for Tadayoshi.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let n=0;const eq=(a,b,m)=>{assert.equal(a,b,m);n++;};
const window={};vm.runInNewContext(read('content/chat-topics.js'),{window});
const all=window.SanjoChatTopics;
// only the accepted "now" branch names a sheet, and only 'hand'
const named=all.filter(t=>'sheet' in t);
eq(named.map(t=>t.id).join(),'gpt-study-jizo-hand-now');
eq(named[0].sheet,'hand');
eq(named[0].beats[2].gesture,'show-study-paint');
eq(all.find(t=>t.id==='gpt-study-jizo-hand-later').sheet,undefined);

function play(topic){
 const scene={dataset:{scene:'study'}},box={textContent:'',querySelector:()=>null};
 const g={date:'2026-12-30',period:'morning',season:{name:'冬'},weather:{kind:'clear'},moon:{alt:0}};
 const s={away:{},chatSeen:{},livingHistory:{actors:{'尊氏':{id:'jizo',scene:'study',status:'active'},'直义':{id:'reading',scene:'study',status:'active'}}}};
 const w={SanjoPresentation:{browsing:()=>false},SanjoChatTopics:[topic]};let now=100000,next;
 const sb={window:w,s,garden:()=>g,SanjoLife:{visible:()=>true},SanjoChatTopics:w.SanjoChatTopics,document:{getElementById:()=>({nextElementSibling:box,remove(){}}),querySelector:()=>scene,createElement:()=>({style:{},setAttribute(){},remove(){}}),body:{append(){}}},Date:class extends Date{static now(){return now;}},manual:0,isLeader:true,readOnly:false,ownLease:()=>true,setInterval:()=>0,setTimeout:f=>{next=f;return 1;},clearTimeout:()=>{}};
 vm.runInNewContext(read('chat-engine.js'),sb);
 const C=w.SanjoChat,seen=[];eq(C.poke('尊氏'),true,topic.id+' starts');
 for(let i=0;i<topic.beats.length;i++){seen.push(C.studyPaintShow());if(i<topic.beats.length-1)next();}
 return seen;
}
const hand=all.find(t=>t.id==='gpt-study-jizo-hand-now'),face=all.find(t=>t.id==='gpt-study-paint-question-now');
eq(JSON.stringify(play(hand)),JSON.stringify([false,false,'hand',false]));
eq(JSON.stringify(play(face).slice(0,4)),JSON.stringify([false,false,true,false]));
// an unknown sheet name is ignored: the face study, as before
eq(JSON.stringify(play({...hand,sheet:'feet'})),JSON.stringify([false,false,true,false]));

// presentation maps the cue for each brother; both rigs draw the same shared hand drawing
const M=require('../stage-model.js');
eq(typeof M.studySheets.hand,'string');
assert.match(M.studySheets.hand,/^M[-\d .MLQZqlz]+$/);n++;
const P=read('presentation.js'),D=read('dango.js');
assert.ok(P.includes("p.studyPaintShow=studyPaintShow?(p.id==='bro'?(['portrait','hand'].includes(studyPaintShow)?studyPaintShow:'show'):'look'):'';"));n++;
assert.ok(P.includes("['show','portrait','hand'].includes(p.studyPaintShow)")&&P.includes("p.studyPaintShow==='hand'?SanjoStudySheets.hand"));n++;
assert.ok(D.includes("['show','portrait','hand'].includes(studyPaintShow)")&&D.includes("studyPaintShow==='hand'?group('transform=\"translate(40 -49)\"',path(SanjoStudySheets.hand"));n++;
// the mapping itself, as presentation writes it
const map=(v,id)=>v?(id==='bro'?(['portrait','hand'].includes(v)?v:'show'):'look'):'';
for(const [v,b,t] of [[true,'show','look'],['hand','hand','look'],['portrait','portrait','look'],[false,'','']]){eq(map(v,'bro'),b);eq(map(v,'tada'),t);}
console.log('study paint hand sheet: '+n+' assertions passed');
