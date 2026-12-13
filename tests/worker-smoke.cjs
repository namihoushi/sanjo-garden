// Run with NODE_PATH pointing at Wrangler 4's node_modules after dry-run.
const {Miniflare,convertV4MiniflareOptions=opts=>opts}=require('miniflare');
const assert=require('node:assert/strict');
const token=crypto.randomUUID();
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:require('node:fs').readFileSync(process.argv[2],'utf8'),compatibilityDate:'2026-01-01',
 durableObjects:{LEDGER:{className:'Ledger',useSQLite:true}},
 bindings:{ACCESS_TOKEN:token,MODE:'mock',DAILY_CALLS:'2'}}));
async function send(id,auth=token){
 const response=await mf.dispatchFetch('https://example.org/letters',{method:'POST',
   headers:{Authorization:'Bearer '+auth},
   body:JSON.stringify({id:Math.floor(Date.now()/86400000)+'-'+String(id).padStart(32,'0'),
    consent:true,body:'白梅',actor:'tadayoshi'})});
 if(response.ok)assert.match((await response.json()).reply,/花期/);
 return response.status;
}
(async()=>{
 assert.equal(await send(1,'wrong'),401);
 assert.deepEqual((await Promise.all([send(1),send(1)])).sort(),[200,409]);
 assert.deepEqual((await Promise.all([send(2),send(3)])).sort(),[200,429]);
 console.log('Durable Object concurrency passed');
})().finally(()=>mf.dispose());
