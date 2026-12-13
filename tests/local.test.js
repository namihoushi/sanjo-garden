const assert=require('node:assert/strict');
const c=require('../cognition/core.js');
const l=require('../cognition/local.js');
(async()=>{
 const a='takauji',b='tadayoshi',w={day:1,rain:true};
 const now=86400000*20+4000000;
 const own={actor:a,body:'墨色',reply:'淡墨。',world:w,at:now-1};
 const rows=[own,{...own,actor:b,reply:'私人'}];
 const ctx=c.context(c.send(c.create(),a,'x','墨色如何？',w),a,'x');
 assert(!JSON.stringify(l.prompt(ctx,rows)).includes('私人'));
 assert.equal(l.relevant(rows,a,'墨色').length,1);
 assert.deepEqual(l.relevant(rows,b,'白梅'),[]);
 assert.match(l.check(rows,a,' 墨色 ',now),/重复/);
 assert.match(l.check(rows,a,'纸',now),/一分钟/);
 assert.equal(l.check([own],b,'墨色',now),'');
 const six=Array(6).fill(own);
 assert.match(l.check(six,a,'画',now),/明日/);
 assert.equal(l.check(six,a,'画',now+86400000),'');
 assert.equal(l.stone({ochiba:'hana'}),'山樱花瓣');
 assert.equal(l.stone({ochiba:'momiji',yuki:1}),'积雪');
 assert.match(l.research(a,{...w,stone:'红叶'},[]).body,/红叶/);
 const notes=[];
 for(let day=1;day<=16;day++){
   const world={day,rain:true};
   const task=l.research(a,world,notes.slice(-12));
   assert.equal(task.stage,(day-1)%3);
   notes.push({...task,world,actor:a,reply:'墨色'});
   assert.equal(l.research(a,world,notes),null);
   assert.equal(l.research(b,world,notes).stage,0);
 }
 const note={...w,actor:b,intent:'observe',text:'一滴水。',commands:['pay']};
 assert.throws(()=>l.imported(JSON.stringify(note),a,w));
 assert.throws(()=>l.imported(JSON.stringify(note),b,{...w,day:2}));
 assert.throws(()=>l.imported(JSON.stringify({...note,intent:'pay'}),b,w));
 assert(!('commands' in l.imported(JSON.stringify(note),b,w)));
 const fake=text=>({available:()=>true,generate:async()=>text});
 for(const text of ['','我是一个AI助手。','只有半句','<script>。','https://example.org。']){
   await assert.rejects(l.generate(fake(text),ctx,rows));
 }
 const deferred=await l.generate(fake('我的想法是，我需要一些时间来思考这个问题。'),ctx,rows,true);
 assert.equal(deferred.intent,'defer');
 assert.equal(l.research(a,{day:2,rain:false},[{...own,stage:0,intent:'defer'}]).stage,0);
 const result=await l.generate(fake('天意殿，我会用淡墨画雨。未完'),ctx,rows);
 assert.equal(result.reply,'天意殿，我会用淡墨画雨。');
 console.log('device privacy, staging, quotas and validation passed');
})().catch(e=>{console.error(e);process.exitCode=1});
