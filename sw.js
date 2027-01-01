// Offline support (Claude). Network first, so updates always arrive when online;
// the cached copy is used only when there is no connection. Never touches localStorage or saves.
const CACHE = 'sanjo-v572-stream-independent-glance';
const CORE = ['shuseki.js?v=7','shuseki.css?v=7','inner-pages.css?v=1','hanagoyomi.css?v=1','hanagoyomi.js?v=1',
  ...Array.from({length:60},(_,i)=>'assets/hanagoyomi/'+String(1+Math.floor(i/5)).padStart(2,'0')+'-'+(1+i%5)+'.svg'),
  'theater.html?v=4','theater.js?v=4','room-scroll.js?v=13','blue-hills.js?v=1','inner-life.js?v=2','keepsakes.js?v=12','dango.js?v=37','wardrobe.js?v=2','wardrobe.html?v=4','cognition/core.js?v=3', 'cognition/local.js', 'cognition/device.js', 'cognition/letters.js', './', 'companionship.js?v=63', 'mountain-model.js?v=41', 'mountain.js?v=43', 'map-light.js?v=66', 'hotaru.js?v=2', 'map-scenery.js?v=2', 'sougyoku.js?v=2', 'tenni-ume.js?v=1', 'assets/mountain-print.svg?v=27', 'stage-model.js?v=68', 'study-bay.js?v=6', 'presentation.js?v=182', 'index.html', 'content/ijikou-ge.js?v=7', 'ijikou-ge.js?v=3', 'content/seishin-zou.js?v=1', 'seishin-zou.js?v=1', 'sougyoku-shiki.js?v=1', 'env.js', 'quiet-life.js?v=52', 'everyday.js?v=4', 'daybook.js?v=12', 'daybook-view.js?v=7', 'life.js?v=72', 'culture.js?v=30', 'culture-scene.js?v=20', 'life-depth.js?v=52', 'meta-engine.js?v=18', 'meta-scene.js?v=20', 'content/meta-events.js?v=18', 'life-scene.js?v=26', 'scene-live.js?v=30', 'ambient.js?v=16', 'archive.js',
  'content/scene-dialogues.js?v=5', 'content/story-seed.js', 'content/festivals.js?v=2', 'festival-live.js', 'tdyv.js', 'almanac.js', 'memory.js', 'content/chat-topics.js?v=130', 'content/chat-topics-claude.js?v=4', 'chat-engine.js?v=83', 'ui.css?v=30', 'ui.js?v=3', 'polish.js?v=2', 'figures.js?v=27', 'emaki.js?v=21', 'emaki.css?v=2', 'manifest.webmanifest',
  'assets/veranda.svg', 'assets/study.svg', 'assets/stream.svg', 'assets/pines.svg', 'assets/bedroom.svg?stage=21', 'assets/robata.svg', 'assets/shrine.svg', 'assets/kakei.svg', 'assets/gofuman.svg', 'assets/ko-suzuri.svg', 'assets/neko-bunchin.svg', 'assets/buji-no-ken.svg', 'assets/shirotsubaki.svg', 'assets/daisan-chawan.svg', 'assets/sougyoku-shiki.svg',
  'assets/icon-192.png', 'assets/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async cache => {
    await cache.addAll(CORE.map(url => new Request(new URL(url, self.registration.scope), { cache: 'reload' })));
    await cache.add(new URL('assets/bgm.mp3', self.registration.scope)).catch(() => {});
    await self.skipWaiting();
  }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sanjo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.headers.has('range')) return; // audio range requests: let the browser handle them
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Revalidate with the server (ETag/304) instead of trusting the browser's HTTP cache:
      // GitHub Pages sends max-age=600, so a returning phone could otherwise pair a fresh
      // index.html with a ten-minute-old env.js (or the reverse) and stop at the first paint.
      const response = await fetch(req, { cache: 'no-cache' });
      if (response.ok && response.status === 200) await cache.put(req, response.clone()).catch(() => {});
      return response;
    } catch {
      return await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' && await cache.match(new URL('index.html', self.registration.scope))) ||
        Response.error();
    }
  })());
});
