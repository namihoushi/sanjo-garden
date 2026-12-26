'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const corpusWindow={};
new Function('window',read('content/chat-topics.js'))(corpusWindow);
new Function('window',read('content/chat-topics-claude.js'))(corpusWindow);
const quiet=corpusWindow.SanjoChatTopics.find(t=>t.id==='gpt-tea-quiet-choice');
const talk=corpusWindow.SanjoChatTopics.find(t=>t.id==='gpt-tea-talk-choice');
const other={id:'test-followup',opener:'尊氏',when:{scenes:['veranda']},beats:[{who:'A',ja:'別の話',zh:'别的话'}]};
function fixture(topic,withSince=true){
 const actors=Object.fromEntries(['尊氏','直义'].map((who,i)=>[who,{id:'tea',scene:'veranda',status:'active',...(withSince?{since:100+i}:{})}]));
 const s={livingHistory:{actors},away:{},chatSeen:{}}, before=JSON.stringify(s.livingHistory);
 const g={date:'1353-04-01',period:'afternoon',season:{name:'春'},weather:{kind:'clear'},moon:{alt:0}};
 const box={textContent:'',querySelector:()=>null},view={dataset:{scene:'veranda'}},feedback=[];
 const document={getElementById:id=>id==='dialog'?{nextElementSibling:box}:null,querySelector:()=>view,
 createElement:()=>({setAttribute(){},style:{},remove(){}}),body:{append(el){feedback.push(el.textContent);}}};
 const timers=new Map();let next=0;
 const pool=[topic],w={SanjoChatTopics:pool};
 const rng=Object.create(Math);rng.random=()=>.5;
 new Function('window','garden','s','document','SanjoLife','SanjoChatTopics','manual','isLeader','readOnly','ownLease','setTimeout','clearTimeout','setInterval','Math',read('chat-engine.js'))(w,()=>g,s,document,{visible:()=>true},pool,0,true,false,()=>true,(f,ms)=>{timers.set(++next,{f,ms});return next;},id=>timers.delete(id),()=>{},rng);
 const api=w.SanjoChat;
 function advance(){const e=[...timers].find(([,v])=>v.ms>=4200&&v.ms<7001);assert.ok(e);timers.delete(e[0]);e[1].f();}
 function finish(){for(let i=0;i<topic.beats.length;i++)advance();advance();assert.equal(box.textContent,'');pool.splice(0,1,other);}
 return {s,g,actors,box,view,feedback,api,advance,finish,pool,before};
}
{
 const f=fixture(quiet);assert.equal(f.api.poke('尊氏'),true);f.finish();
 assert.equal(JSON.stringify(f.s.livingHistory),f.before);
 assert.deepEqual(Object.keys(f.s.chatSeen),[quiet.id]);
 f.api.force();assert.equal(f.box.textContent,''); // even generic scene talk is blocked
 assert.equal(f.api.poke('尊氏'),false);assert.match(f.feedback.at(-1),/静静喝完/);
 f.view.dataset.scene='study';f.api.force();f.view.dataset.scene='veranda';
 f.api.force();assert.equal(f.box.textContent,''); // merely browsing away is not ending tea
 f.actors['直义'].since++;f.api.force();assert.match(f.box.textContent,/別の話/);
}
for(const topic of [talk,quiet]){
 const f=fixture(topic,topic!==quiet);assert.equal(f.api.poke('尊氏'),true);f.finish();
 f.api.force();assert.match(f.box.textContent,/別の話/); // talk choice or missing legacy slot
}
{
 const f=fixture(quiet);assert.equal(f.api.poke('尊氏'),true);f.advance(); // request heard, assent not spoken
 f.view.dataset.scene='study';f.advance();f.advance();f.view.dataset.scene='veranda';
 f.pool.splice(0,1,other);f.api.force();assert.match(f.box.textContent,/別の話/);
}
for(const change of [f=>f.actors['尊氏'].id='rest',f=>f.actors['直义'].status='idle',f=>f.g.date='1353-04-02']){
 const f=fixture(quiet);assert.equal(f.api.poke('尊氏'),true);f.finish();change(f);
 f.api.force();assert.match(f.box.textContent,/別の話/);
}
const html=read('index.html'),sw=read('sw.js');
assert.ok(sw.includes(html.match(/chat-engine\.js\?v=\d+/)[0]));
console.log('tea quiet session: actual assent, automatic/manual silence, activity expiry, interruption, legacy slots');
