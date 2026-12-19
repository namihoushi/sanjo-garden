'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const win = {};
const s = {chatSeen:{}};
const context = {window:win,s,garden(){},setInterval(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../content/chat-topics.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(require.resolve('../chat-engine.js'),'utf8'),context);
const all=win.SanjoChatTopics;
assert.equal(new Set(all.map(t=>t.id)).size,all.length);
const fits=win.SanjoChat.fits;
const date='2026-12-18';
const ctx=(scene,weather='clear',period='noon',cat=false)=>({scene,g:{date,weather:{kind:weather},period,season:{name:'冬'}},life:{garden:{cat:cat?{scene,action:cat==='sleep'?'sleep':'near'}:null}}});
const cases=[
 ['gpt-cat-curled-tail','直義',ctx('veranda','clear','noon','sleep'),[ctx('veranda'),ctx('veranda','clear','noon',true),ctx('veranda','clear','night','sleep'),ctx('stream','clear','noon','sleep')]],
 ['gpt-cat-sleeping-quiet','尊氏',ctx('study','clear','noon','sleep'),[ctx('study'),ctx('study','clear','noon',true),ctx('robata','clear','night','sleep'),ctx('stream','clear','noon','sleep')]],
 ['gpt-ink-cap-study','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-portrait-no-sitting','尊氏',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-bird-in-flight','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-picture-back','直義',ctx('study'),[ctx('veranda'),ctx('study','clear','night')]],
 ['gpt-cat-name-play','直義',ctx('veranda','clear','noon',true),[ctx('veranda'),ctx('study','clear','noon',true)]],
 ['gpt-study-not-now','尊氏',ctx('study'),[ctx('veranda')]],
 ['gpt-rain-counting','直義',ctx('veranda','rain'),[ctx('veranda'),ctx('veranda','rain','night'),ctx('study','rain')]],
 ['gpt-cap-mischief','直義',ctx('veranda'),[ctx('veranda','clear','night'),ctx('study')]],
 ['gpt-cat-dream-guess','尊氏',ctx('robata','clear','noon','sleep'),[ctx('robata'),ctx('robata','clear','noon',true),ctx('study','clear','noon','sleep')]]
];
for(const [id,opener,yes,no] of cases){
 const t=all.find(x=>x.id===id);
 assert.ok(t,id);
 assert.equal(t.opener,opener);
 assert.ok(t.beats.every(b=>b.ja&&b.zh&&['A','B'].includes(b.who)));
 assert.ok(fits(t,yes));
 for(const c of no)assert.equal(fits(t,c),false);
 s.chatSeen[id]=date;
 assert.equal(fits(t,yes),false);
 assert.ok(fits(t,yes,true));
 s.chatSeen[id]=new Date(Date.parse(date)-t.cooldownDays*864e5).toISOString().slice(0,10);
 assert.ok(fits(t,yes));
 delete s.chatSeen[id];
}
assert.ok(fits(all.find(t=>t.id==='gpt-cat-dream-guess'),ctx('veranda','clear','noon','sleep')));
assert.ok(fits(all.find(t=>t.id==='gpt-cat-curled-tail'),ctx('robata','clear','noon','sleep')));
assert.ok(fits(all.find(t=>t.id==='gpt-cat-sleeping-quiet'),ctx('robata','clear','noon','sleep')));
console.log('small talk ok');
