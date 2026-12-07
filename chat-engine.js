// 兄弟の会話エンジン (Claude runtime; GPT owns characters and corpus in content/chat-topics.js).
// Local only: no network, no API keys, nothing uploaded.
//
// Corpus format (window.SanjoChatTopics = [...]):
//   { id, weight?: 1, cooldownDays?: 3,
//     when?: { scenes?: ['veranda'], periods?: ['night'], weather?: ['rain'], seasons?: ['冬'],
//              needs?: 'yearAgo' | 'moonUp' | 'item:河石' },
//     opener?: '尊氏' | '直義' | 'any',          // who starts; 'any' = picked by initiative
//     beats: [ { who: 'A'|'B', 尊氏?: [ja, zh], 直義?: [ja, zh], ja?, zh?, alt?: [[ja, zh], ...], end?: 0.3 } ] }
//   Each brother's own voice goes under 尊氏 / 直義; ja/zh is the fallback for lines either could say.
//   'A' is the opener, 'B' the other brother. A beat with `end` lets the talk stop there with that
//   probability (natural endings). `next: 'topic-id'` on a topic (or on the beat where it ended)
//   moves on to that topic after a short pause, if it fits; the brother who answered opens it. `alt` gives variants. Placeholders in ja/zh:
//   {moon} {sekki} {ko} {weatherJa} {lastYear} {item} {days}
// Priority: long stories, 年中行事, 尊直史料線 and scene-live's own dialogue all go first;
// the engine only talks into an empty dialogue box, and pauses 2–6 minutes between talks.
(() => {
  if (typeof garden !== 'function') return;
  const INIT = { '尊氏': 0.5, '直義': 0.5 }; // either may open (Character Protocol: no fixed initiative)
  const W = { clear: '晴れ', cloudy: '曇り', rain: '雨', snow: '雪' };
  let talking = false, nextAt = Date.now() + 90e3, timer = 0, mine = '';

  function box() { const d = document.getElementById('dialog'); return d && d.nextElementSibling; }
  function idle() {
    const b = box();
    if (!b || b.textContent.trim() || b.querySelector('button')) return false;
    if (s.story || (s.away && Object.keys(s.away).length)) return false;
    if (s.pose === 'sleep' && garden().period === 'night') return false;
    return true;
  }
  function ctx() {
    const g = garden(), l = g.lunar || {}, st = document.querySelector('main > svg');
    const A = window.SanjoAlmanac, M = window.SanjoMemory;
    const ya = M ? M.yearAgo().filter(m => m.kind === 'say' || m.kind === 'diary') : [];
    const items = Object.keys(s.items || {});
    return {
      g, scene: (st && st.dataset.scene) || 'veranda',
      moon: A ? A.moonName(l.day || 1) : '', ko: A ? A.ko(Date.now()) : '',
      sekki: g.season.sekki, weatherJa: W[g.weather.kind] || '',
      lastYear: ya.length ? ya[0].text : '', yearAgo: ya, items,
      item: items.length ? items[Math.floor(Math.random() * items.length)] : '',
      moonUp: g.moon.alt > 5 && g.weather.kind === 'clear' && (g.period === 'night' || g.period === 'dusk'),
    };
  }
  function fits(t, c) {
    const w = t.when || {};
    if (w.scenes && !w.scenes.includes(c.scene)) return false;
    if (w.periods && !w.periods.includes(c.g.period)) return false;
    if (w.weather && !w.weather.includes(c.g.weather.kind)) return false;
    if (w.seasons && !w.seasons.includes(c.g.season.name)) return false;
    if (w.needs === 'yearAgo' && !c.lastYear) return false;
    if (w.needs === 'moonUp' && !c.moonUp) return false;
    if (w.needs && w.needs.startsWith('item:') && !c.items.includes(w.needs.slice(5))) return false;
    const seen = (s.chatSeen || {})[t.id];
    if (seen && (Date.parse(c.g.date) - Date.parse(seen)) / 864e5 < (t.cooldownDays ?? 3)) return false;
    return true;
  }
  function pick(list) {
    const tot = list.reduce((a, t) => a + (t.weight || 1), 0);
    let r = Math.random() * tot;
    for (const t of list) { r -= t.weight || 1; if (r <= 0) return t; }
    return list[list.length - 1];
  }
  function fill(str, c) { return str.replace(/\{(\w+)\}/g, (_, k) => (c[k] ?? '')); }

  function talk(t, c, starter) {
    talking = true; mine = '';
    let A = t.opener && t.opener !== 'any' ? t.opener : starter || (Math.random() < INIT['尊氏'] ? '尊氏' : '直義');
    const B = A === '尊氏' ? '直義' : '尊氏';
    s.chatSeen = s.chatSeen || {}; s.chatSeen[t.id] = c.g.date;
    if (window.SanjoMemory) SanjoMemory.record('chat', t.id);
    let i = 0, endedAt = null;
    (function step() {
      const b = box();
      if (i >= t.beats.length || !b || s.story || (mine && b.textContent !== mine)) return finish(); // someone else took the box
      const beat = t.beats[i++], who = beat.who === 'A' ? A : B;
      let v = beat[who] || [beat.ja, beat.zh];
      if (beat.alt && Math.random() < 0.5) v = beat.alt[Math.floor(Math.random() * beat.alt.length)];
      b.textContent = mine = who + ' · ' + fill(v[0], c) + ' / ' + fill(v[1], c);
      if (beat.end && Math.random() < beat.end) { i = t.beats.length; endedAt = beat; }
      timer = setTimeout(step, 4200 + Math.random() * 2800);
    })();
    function finish() {
      talking = false; clearTimeout(timer);
      const last = mine; mine = '';
      setTimeout(() => { const b = box(); if (b && b.textContent === last) b.textContent = ''; }, 5000);
      nextAt = Date.now() + (120 + Math.random() * 240) * 1000;
      // 転題: a topic (or a beat that ended it) may name what comes next
      const nx = (endedAt && endedAt.next) || t.next, nt = nx && SanjoChatTopics.find(x => x.id === nx);
      if (nt) setTimeout(() => { if (!talking && idle()) { const c2 = ctx(); if (fits(nt, c2)) talk(nt, c2, B); } }, 6000);
    }
  }
  function tick() {
    if (talking || Date.now() < nextAt || !window.SanjoChatTopics || !idle()) return;
    const c = ctx(), ok = SanjoChatTopics.filter(t => fits(t, c));
    if (Math.random() < 0.15 || !ok.length) { nextAt = Date.now() + 60e3; return; } // sometimes they just sit
    talk(pick(ok), c);
  }
  setInterval(tick, 5000);
  window.SanjoChat = { tick, force: () => { nextAt = 0; talking = false; tick(); }, ctx, fits };
})();
