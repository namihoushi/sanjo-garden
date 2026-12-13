const assert=require('node:assert/strict');
const core=require('../cognition/core.js');
(async()=>{
 const {default:worker,model,Ledger,decodeFixture}=await import('../cloud/worker.mjs');
 const make=()=>new Request('https://example.org/letters',{method:'POST'});
 assert.equal((await worker.fetch(make(),{})).status,503);
 const state=core.send(core.create(),'tadayoshi','id','落花',{day:5,rain:true,log:['private']});
 const ctx=core.context(state,'tadayoshi','id');
 assert.deepEqual(ctx.letter.observed,{day:5,rain:true});
 const elder=core.context(core.send(state,'takauji','b','落花'),'takauji','b');
 assert.notEqual(ctx.persona,elder.persona);
 assert.match((await core.mock(ctx)).reply,/结实/);
 assert.match((await core.mock(elder)).reply,/游/);
 const env={MODE:'openai',MODEL:'stub',API_KEY:crypto.randomUUID(),DAILY_CALLS:'1'};
 assert.equal((await worker.fetch(make(),{...env,ACCESS_TOKEN:crypto.randomUUID()})).status,503);
 let calls=0;
 await assert.rejects(model(ctx,env,()=>calls++),/zero cost/);
 assert.equal(calls,0);
 const fake=async(url,opts)=>{
   const data=JSON.parse(opts.body);
   assert.equal(data.store,false);
   assert.equal(data.max_completion_tokens,384);
   assert.equal(opts.redirect,'error');
   assert.equal(data.messages.length,2);
   assert.deepEqual(JSON.parse(data.messages[1].content),{letter:'落花'});
   return Response.json({choices:[{finish_reason:'stop',message:{
     content:JSON.stringify({reply:'答',reflection:'想',commands:['spend']})}}]});
 };
 const result=await core.think(state,'tadayoshi','id',c=>decodeFixture(c,env,fake));
 assert.deepEqual(result.results,[{id:'id',actor:'tadayoshi',reply:'答'}]);
 await assert.rejects(decodeFixture(ctx,env,async()=>new Response('x'.repeat(17000))));
 await assert.rejects(decodeFixture(ctx,env,async()=>Response.json({choices:[]})));
 const store=new Map();
 const ledger=new Ledger({storage:{transaction:fn=>fn({
   get:key=>store.get(key),put:(key,val)=>store.set(key,val),setAlarm:()=>{}
 })}},env);
 const req=()=>new Request('https://example.org/',{method:'POST',body:JSON.stringify({
   id:Math.floor(Date.now()/86400000)+'-'+'0'.repeat(32),actor:'takauji',body:'落花'})});
 const original=global.fetch;
 try{
   global.fetch=async()=>{throw Error('offline')};
   assert.equal((await ledger.fetch(req())).status,502);
   assert.equal((await ledger.fetch(req())).status,409);
   assert(!JSON.stringify([...store]).includes('落花'));
 }finally{global.fetch=original;}
 console.log('cloud boundaries passed');
})().catch(e=>{console.error(e);process.exitCode=1});
