// Plays the day's 年中行事 once (Claude). Needs Env, garden(), SanjoFestivalOn.
// Shows the festival name in the date line; on the festival day (night-only ones after dusk)
// the brothers speak its lines once, and one line goes into the life log. Only the main tab writes.
(() => {
  if (!window.SanjoFestivalOn || typeof garden !== 'function') return;
  let cacheDate = '', cacheFest = null, playing = false, current = '';
  function today() {
    const g = garden();
    if (g.date !== cacheDate) { cacheDate = g.date; cacheFest = SanjoFestivalOn(Date.parse(g.date + 'T12:00:00+09:00')); }
    return cacheFest;
  }
  function play(f, kind) {
    const lines = window.SanjoFestivalLines ? SanjoFestivalLines(f, kind) : f.lines;
    playing = true;
    const box = document.getElementById('dialog');
    let i = 0;
    (function step() {
      if (i >= lines.length) { playing = false; current = ''; return; }
      const l = lines[i++];
      current = l[0] + ' · ' + l[1] + '\n' + l[2]; box.textContent = current;
      setTimeout(step, 5000);
    })();
  }
  function check() {
    const f = today();
    if (!f || playing) return;
    const g = garden();
    s.festivalsSeen = s.festivalsSeen || {};
    if (s.festivalsSeen[f.id] === g.date) return;
    if (f.night && !(g.period === 'night' || g.period === 'dusk')) return;
    if (s.story || (s.away && Object.keys(s.away).length)) return; // let longer stories finish first
    try { if (typeof isLeader !== 'undefined' && (!isLeader || readOnly || !ownLease())) return; } catch (e) { return; }
    s.festivalsSeen[f.id] = g.date;
    s.log.unshift('第' + s.day + '日 · ' + f.name);
    s.log = s.log.slice(0, 60);
    save();
    play(f, g.weather && g.weather.kind);
  }
  const prev = paint;
  paint = function () {
    prev();
    const f = today(), t = document.getElementById('time');
    if (f && t && !t.textContent.endsWith(' · ' + f.name)) t.textContent += ' · ' + f.name;
    if (playing && current) document.getElementById('dialog').textContent = current;
    check();
  };
  window.SanjoFestivalPlaying = () => playing;
  window.SanjoFestivalToday = today;
})();
