// Regression (Claude): offline correspondence must answer greetings, thanks and birthday wishes
// instead of falling back to 「此事且容我再想一想」 (director's iPhone report, 2026-12-13).
const assert=require('node:assert/strict');
const fs=require('node:fs');
const c=require('../cognition/core.js');
const FALLBACK=/再想一想|替我看一幅画/;
async function reply(actor,body,world={day:3,rain:false}){
  const s=c.send(c.create(),actor,'x',body,world);
  const t=await c.think(s,actor,'x');
  return t.results[0].reply;
}
(async()=>{
  let n=0;
  for(const body of ['直义，生日快乐！','祝直義生辰快乐','生日快樂','お誕生日おめでとうございます','Happy birthday, Tadayoshi!']){
    const r=await reply('tadayoshi',body);
    assert.match(r,/生辰/,body);assert.doesNotMatch(r,FALLBACK,body);n++;
  }
  assert.doesNotMatch(await reply('takauji','生日快乐'),FALLBACK);n++;
  // Rain does not hide a birthday wish.
  assert.match(await reply('tadayoshi','生日快乐',{day:3,rain:true}),/生辰/);n++;
  for(const body of ['谢谢','多谢直义','ありがとう','Thank you!']){
    for(const actor of ['takauji','tadayoshi']){assert.match(await reply(actor,body),/客气/,body);n++;}
  }
  for(const body of ['你好','直义，你好','直義さま、こんにちは','尊氏，早安！','おはようございます','晚安～','hi']){
    for(const actor of ['takauji','tadayoshi']){assert.match(await reply(actor,body),/安好/,actor+' '+body);n++;}
  }
  // A thank-you that names a topic keeps the topic answer; a long letter is not a bare greeting.
  assert.match(await reply('tadayoshi','谢谢你说的白梅'),/花期/);n++;
  assert.match(await reply('tadayoshi','你好，今天山里冷吗'),FALLBACK);n++;
  // df1ccc1 (GPT): when several topics appear, 白梅/落花/溪水 win over 画/茶, and 画/茶/溪水 have their own answers.
  assert.match(await reply('tadayoshi','谢谢你画的白梅'),/花期|浓墨/);n++;
  assert.match(await reply('takauji','画的白梅'),/花期|浓墨/);n++;
  for(const [body,re] of [['画一张山','少画一笔|留白'],['喝茶','茶'],['溪水','溪水|云']]){
    for(const actor of ['takauji','tadayoshi']){const r=await reply(actor,body);assert.match(r,new RegExp(re),actor+' '+body);assert.doesNotMatch(r,FALLBACK);n++;}
  }
  {const s=c.send(c.create(),'tadayoshi','y','画边的落花',{day:3,rain:false});const t=await c.think(s,'tadayoshi','y');
   assert.equal(t.memories.tadayoshi.find(m=>m.kind==='received-letter').topic,'落花');n++;}
  // The formal page must load this core and the service worker must cache the same URL.
  const idx=fs.readFileSync(require.resolve('../index.html'),'utf8'),sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
  for(const f of ['core','local','letters']){
    const src=idx.match(new RegExp('src="(cognition/'+f+'\\.js[^"]*)"'))?.[1];
    assert.ok(src,f);assert.ok(sw.includes("'"+src+"'"),src+' in sw CORE');n++;
  }
  assert.ok(idx.indexOf('cognition/core.js')<idx.indexOf('cognition/letters.js'));n++;
  console.log('letters greeting: '+n+' checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
