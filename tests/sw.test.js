const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const scope = 'https://example.test/sanjo-garden/';
const handlers = {};
const stores = new Map([['sanjo-v14-living-history',new Map()],['unrelated',new Map()]]);
let failInstall = true;
let skipped = false;
const key = req => String(req.url || req);
const cacheOf = name => {
  if (!stores.has(name)) stores.set(name,new Map());
  const cache = stores.get(name);
  return {
    addAll: async reqs => {
      const entries = reqs.map(r => r.url.slice(scope.length));
      if (failInstall) throw Error('missing script');
      for (const entry of entries) {
        const file = entry.split('?')[0] || 'index.html';
        assert.ok(fs.existsSync(require('node:path').join(__dirname,'..',file)),file);
        cache.set(scope+entry,new Response(file));
      }
    },
    add: async () => {},
    put: async (req,res) => cache.set(key(req),res),
    match: async req => (cache.get(key(req)) || [...cache].find(([url])=>url.split('?')[0]===key(req).split('?')[0])?.[1])?.clone()
  };
};
vm.runInNewContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),{
  self:{registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{skipped=true},
    addEventListener:(name,handler)=>{handlers[name]=handler}},
  caches:{open:async name=>cacheOf(name),keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name)},
  location:new URL(scope),Request,Response,URL,fetch:async()=>{throw Error('offline')}
});
function event(name,data = {}) {
  let result;
  handlers[name]({...data,waitUntil:p=>{result=p},respondWith:p=>{result=p}});
  return result;
}
(async()=>{
  await assert.rejects(event('install'));
  assert.ok(!skipped);
  failInstall = false;
  await event('install');
  assert.ok(skipped);
  await event('activate');
  assert.ok(!stores.has('sanjo-v14-living-history') && stores.has('unrelated'));
  for (const file of ['life.js','life-depth.js','life-scene.js','meta-engine.js','meta-scene.js','content/meta-events.js','assets/veranda.svg','assets/pines.svg']) {
    assert.equal(await (await event('fetch',{request:new Request(scope+file)})).text(),file);
  }
  assert.equal((await event('fetch',{request:new Request(scope+'missing.js')})).type,'error');
  assert.equal(await (await event('fetch',{request:{url:scope+'offline',method:'GET',mode:'navigate',headers:new Headers()}})).text(),'index.html');
  console.log('Service worker: failed installation, activation cleanup, offline core, and navigation fallback passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
