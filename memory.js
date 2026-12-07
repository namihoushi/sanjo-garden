// 回忆 (Claude): a dated, append-only record of what actually happened in the garden,
// so lines can recall real past events ("去年の今日も、雨でございましたね").
// Stored in s.chronicle (capped; s.memories is GPT's per-item record); nothing is ever invented. API for content: window.SanjoMemory.
(() => {
  if (typeof garden !== 'function' || !window.Env) return;
  const CAP = 1500;
  const mem = () => (s.chronicle = s.chronicle || []);

  function stamp() {
    const g = garden(), l = g.lunar || {};
    return { date: g.date, lm: l.month, ld: l.day, leap: !!l.leap, ly: l.year, day: s.day, weather: g.weather.kind, sekki: g.season.sekki };
  }
  function record(kind, text, extra) {
    if (!text) return;
    const m = Object.assign(stamp(), { kind, text }, extra || {});
    const M = mem(), last = M[M.length - 1];
    if (last && last.kind === kind && last.text === text && last.date === m.date) return; // no duplicates within a day
    M.push(m);
    if (M.length > CAP) M.splice(0, M.length - CAP);
  }

  // what gets remembered: lines that reach the life log, diaries, first-time treasures, weather of each day
  if (typeof say === 'function') { const prevSay = say; say = function (j, c) { record('say', c, { ja: j }); return prevSay.apply(this, arguments); }; }
  if (typeof diaryEntry === 'function') { const prevDiary = diaryEntry; diaryEntry = function (author, body, title) { record('diary', body, { author, title }); return prevDiary.apply(this, arguments); }; }
  const prevPaint = paint;
  paint = function () {
    prevPaint();
    const g = garden();
    for (const [k, v] of Object.entries(s.items)) {
      if (!mem().some(m => m.kind === 'item' && m.item === k)) record('item', k + 'が小院に来た', { item: k, icon: v.icon });
    }
    if (!mem().some(m => m.kind === 'weather' && m.date === g.date)) record('weather', g.weather.kind);
  };

  const api = {
    record,
    all: () => mem().slice(),
    // events on the same 旧暦 month/day in earlier lunar years (e.g. last year's 十五夜)
    sameLunarDay(month, day) {
      const l = garden().lunar || {}; month = month || l.month; day = day || l.day;
      return mem().filter(m => m.lm === month && m.ld === day && !m.leap && m.ly !== l.year);
    },
    yearAgo(kind) {
      const l = garden().lunar || {};
      return mem().filter(m => m.lm === l.month && m.ld === l.day && !m.leap && m.ly === l.year - 1 && (!kind || m.kind === kind));
    },
    firstTime(item) { const m = mem().find(x => x.kind === 'item' && x.item === item); return m ? m.date : null; },
    daysSince(date) { return Math.round((Date.parse(garden().date) - Date.parse(date)) / 864e5); },
    on(date) { return mem().filter(m => m.date === date); },
  };
  window.SanjoMemory = api;
})();
