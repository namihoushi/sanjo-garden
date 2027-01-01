// 蛍 (Claude, 2026-12-31). Early-summer nights by the hermitage: 源氏蛍 rise from the stream and drift over the garden.
// 『枕草子』「夏は夜。…闇もなほ、蛍の多く飛びちがひたる。また、ただ一つ二つなど、ほのかにうち光りて行くもをかし。」
// Where and when (all pure functions of garden(), tests/hotaru.test.js):
//   · the season round 鎌倉 (env.js observes from the hills near Kamakura): the first few after 5/20, most from late May
//     to mid-June, thinning out by early July (源氏蛍; the smaller 平家蛍 that follow are left out);
//   · from about half an hour after sunset (sun 3° down) they come out, most between sun −7° and −15° (roughly 19:30–21:00
//     in early June), and a few stay on later; after midnight only one or two, none from dawn;
//   · not in rain or snow; humid overcast nights are the best, clear ones a little fewer, a high bright moon fewer still;
//   · only in the close-ups that look out on open ground at night: the veranda (the garden past the eave post), the
//     streamside (over the water, away from where the brothers stand or sit and from the 漱玉 stone) and, since
//     2027-01-01 (懸樋の蛍), the 懸樋: a few over the wet slope the bamboo pipe runs down and over the grass in front,
//     kept off the 水鉢 and its drip (the spring water is what draws them; fewer than by the stream).
// The flash keeps the 東日本型 rhythm (about one flash every four seconds); each one drifts slowly on its own path.
// Reduced motion stops both, leaving soft steady points. The layer sits above the night shade (so they glow) but each
// firefly that would fall on one of the brothers or the cat is hidden, so nothing glows on a face or a sleeve.
// On the mountain print (2026-12-31 遠目の蛍) the same evenings show as a few far points along the stream.
// Nothing here touches the save, the schedule or the sound.
(function (root) {
  'use strict';
  const md = date => { const [m, d] = date.slice(5, 10).split('-').map(Number); return m * 100 + d; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const doy = date => { const [y, m, d] = date.slice(0, 10).split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5; };
  // how many of the season's fireflies are about, 0–1, by the date alone
  function season(date) {
    const t = md(date), y = date.slice(0, 4), x = doy(date);
    if (t < 520 || t >= 705) return 0;
    const at = k => doy(y + '-' + k);
    if (x < at('05-28')) return +((x - at('05-20')) / (at('05-28') - at('05-20'))).toFixed(3);
    if (x <= at('06-15')) return 1;
    return +(1 - (x - at('06-15')) / (at('07-05') - at('06-15'))).toFixed(3);
  }
  // by the evening: sun height after sunset; after midnight only a straggler or two; none at dawn or by day
  function evening(g) {
    if (g.period !== 'dusk' && g.period !== 'night') return 0;
    if (g.minutes < 720) return g.period === 'night' ? .15 : 0;
    const a = g.sun.alt;
    if (a > -3) return 0;
    if (a > -7) return +((-3 - a) / 4).toFixed(3);
    if (a >= -15) return 1;
    return +Math.max(.3, 1 - (-15 - a) / 10 * .7).toFixed(3);
  }
  function sky(g) {
    const w = g.weather && g.weather.kind;
    if (w === 'rain' || w === 'snow') return 0;
    const moon = g.moon && g.moon.alt > 5 ? 1 - .4 * clamp(g.moon.illum) : 1;
    return +((w === 'cloudy' ? 1 : .8) * moon).toFixed(3);
  }
  // where they may fly in each close-up (stage coordinates, 800×450): open ground and water only
  const ZONES = {
    // past the eave post (art x 431–449) and right of where the brothers sit; the strip below the deck edge on the right
    veranda: [[580, 168, 210, 120], [640, 330, 150, 90]],
    // over the water and its near bank, right of the 漱玉 stone (stage-model objectSites stream.sougyoku x 396–544)
    stream: [[566, 250, 224, 160], [250, 420, 280, 18]],
    // 懸樋 (assets/kakei.svg): the grassy slope under the pipe, right of where 尊氏 stands (stage-model kakei bro x 566),
    // and the low grass in front of the 棚, below its legs; both clear of the 水鉢 (x ≈ 360–460, y ≈ 300–375)
    kakei: [[650, 250, 130, 100], [40, 366, 180, 34]]
  };
  const MAX = { veranda: 8, stream: 12, kakei: 6 };
  function count(scene, g) {
    if (!MAX[scene] || !g || !g.date) return 0;
    return Math.round(MAX[scene] * season(g.date) * evening(g) * sky(g));
  }
  // the same evening keeps the same fireflies (seeded by date and scene); more of the same list light as it grows darker
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function flies(scene, date) {
    const zs = ZONES[scene]; if (!zs) return [];
    let h = 2166136261; for (const c of scene + date) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const r = rng(h), out = [];
    const area = zs.map(z => z[2] * z[3]), total = area.reduce((a, b) => a + b, 0);
    for (let i = 0; i < MAX[scene]; i++) {
      let k = r() * total, z = 0; while (k > area[z] && z < zs.length - 1) k -= area[z++];
      const [x, y, w, hh] = zs[z];
      out.push({
        x: +(x + 8 + r() * (w - 16)).toFixed(1), y: +(y + 4 + r() * (hh - 8)).toFixed(1),
        dx: +((r() - .5) * 28).toFixed(1), dy: +((r() - .5) * 16).toFixed(1),
        drift: +(9 + r() * 7).toFixed(2), phase: +(r() * 4).toFixed(2), size: +(.85 + r() * .35).toFixed(2)
      });
    }
    return out;
  }
  const FLASH = 4; // seconds between flashes (源氏蛍 東日本型)
  // 山居図 (Claude, 2026-12-31 遠目の蛍): the same evenings, seen from afar — a few points along the stream on the mountain
  // print (map coordinates, 1400×860). They keep to the stream's line (map-light.js's frost mask / 月影 glints use the
  // same one) a little over the water and its two banks, away from the bridge and from where the brothers stand at the
  // stream (mountain-model.js stream.at 989,555), and inside the print's edges.
  const MAP_LINE = [[1420, 260], [1280, 345], [1120, 415], [990, 478], [922, 515], [860, 625], [740, 690], [600, 730], [500, 777], [400, 837], [330, 900]];
  const MAP_AVOID = [[922, 515, 55], [989, 555, 70]];
  const MAP_MAX = 7;
  function mapCount(g) {
    if (!g || !g.date) return 0;
    return Math.round(MAP_MAX * season(g.date) * evening(g) * sky(g));
  }
  function mapFlies(date) {
    let h = 2166136261; for (const c of 'map' + date) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const r = rng(h), out = [];
    const seg = MAP_LINE.slice(1).map((b, i) => { const a = MAP_LINE[i]; return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
    const total = seg.reduce((t, q) => t + q.len, 0);
    const okAt = (x, y) => x > 350 && x < 1380 && y > 270 && y < 840 && MAP_AVOID.every(([ax, ay, rr]) => Math.hypot(x - ax, y - ay) > rr) &&
      out.every(f => Math.hypot(f.x - x, f.y - y) > 34);
    for (let i = 0; i < MAP_MAX; i++) {
      let f = null;
      for (let tries = 0; tries < 60 && !f; tries++) {
        let k = r() * total, z = 0; while (k > seg[z].len && z < seg.length - 1) k -= seg[z++].len;
        const { a, b, len } = seg[z], t = Math.min(1, k / len), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
        const off = (r() - .5) * 2 * 56, x = +(a[0] + (b[0] - a[0]) * t + nx * off).toFixed(1), y = +(a[1] + (b[1] - a[1]) * t + ny * off).toFixed(1);
        const rest = [r(), r(), r(), r(), r()];
        if (okAt(x, y)) f = { x, y, dx: +((rest[0] - .5) * 12).toFixed(1), dy: +((rest[1] - .5) * 7).toFixed(1),
          drift: +(10 + rest[2] * 8).toFixed(2), phase: +(rest[3] * 4).toFixed(2), size: +(.85 + rest[4] * .3).toFixed(2) };
      }
      if (f) out.push(f);
    }
    return out;
  }
  const calc = { season, evening, sky, count, flies, ZONES, MAX, FLASH, MAP_LINE, MAP_AVOID, MAP_MAX, mapCount, mapFlies };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

  const stage = document.querySelector('main > svg');
  if (!stage || typeof paint !== 'function' || typeof garden !== 'function') { root.SanjoHotaru = calc; return; }
  const ns = 'http://www.w3.org/2000/svg';
  const defs = stage.querySelector('defs') || stage.insertBefore(document.createElementNS(ns, 'defs'), stage.firstChild);
  defs.insertAdjacentHTML('beforeend',
    '<radialGradient id="hotaruGlow"><stop stop-color="#f2ffa6"/><stop offset=".22" stop-color="#d8f070" stop-opacity=".6"/><stop offset=".55" stop-color="#c2e25e" stop-opacity=".18"/>' +
    '<stop offset="1" stop-color="#b8dc58" stop-opacity="0"/></radialGradient>');
  const layer = document.createElementNS(ns, 'g');
  layer.id = 'hotaru'; layer.setAttribute('pointer-events', 'none'); layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<style>#hotaru .hf{opacity:.7}#hotaru .hf-b{animation:hfBlink ' + FLASH + 's ease-in-out infinite}' +
    '#hotaru .hf-d{animation:hfDrift var(--d) ease-in-out infinite alternate}' +
    '@keyframes hfBlink{0%,100%{opacity:.22}16%{opacity:1}40%{opacity:.26}}' +
    '@keyframes hfDrift{to{transform:translate(var(--dx),var(--dy))}}</style><g class="hf-all"></g>';
  const all = layer.lastChild;
  let key = '', last = { scene: '', n: 0 };
  // stage coordinates of what the brothers and the cat cover now (the layer is above them)
  function covers() {
    const r = stage.getBoundingClientRect(), vb = stage.viewBox.baseVal, k = r.width / vb.width;
    if (!k) return [];
    return ['bro', 'tada', 'cat'].map(id => document.getElementById(id)).filter(e => e && getComputedStyle(e).opacity !== '0' && getComputedStyle(e).display !== 'none')
      .map(e => e.getBoundingClientRect()).filter(b => b.width > 0)
      .map(b => [(b.left - r.left) / k + vb.x - 10, (b.top - r.top) / k + vb.y - 10, (b.right - r.left) / k + vb.x + 10, (b.bottom - r.top) / k + vb.y + 10]);
  }
  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    const scene = stage.dataset.scene || '', art = [...stage.querySelectorAll(':scope > image')].some(i => (i.getAttribute('href') || '').startsWith('assets/'));
    const n = art ? count(scene, g) : 0;
    last = { scene, n };
    if (!n) { if (layer.isConnected) layer.remove(); key = ''; return; }
    const rain = document.getElementById('rain');
    if (rain && rain.parentNode === stage) { if (layer.nextSibling !== rain) rain.before(layer); } else if (layer.parentNode !== stage) stage.append(layer);
    const k = scene + '/' + g.date;
    if (k !== key) {
      key = k;
      all.innerHTML = flies(scene, g.date).map((f, i) =>
        '<g class="hf" data-i="' + i + '" transform="translate(' + f.x + ' ' + f.y + ')"><g class="hf-d" style="--d:' + f.drift + 's;--dx:' + f.dx + 'px;--dy:' + f.dy + 'px">' +
        '<g class="hf-b" style="animation-delay:-' + f.phase + 's"><circle r="' + (12 * f.size).toFixed(1) + '" fill="url(#hotaruGlow)"/>' +
        '<circle r="' + (2.2 * f.size).toFixed(2) + '" fill="#f6ffd0"/></g></g></g>').join('');
    }
    const hide = covers();
    for (const el of all.children) {
      const t = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(el.getAttribute('transform')), x = +t[1], y = +t[2], i = +el.dataset.i;
      const under = hide.some(([l, tp, rr, b]) => x + 18 > l && x - 18 < rr && y + 12 > tp && y - 12 < b);
      el.style.display = i < n && !under ? '' : 'none';
    }
  };
  // 山居図: right above the night (#mountainLight, multiplied) so they glow, under the sun/moon/lamps/weather/霞 layer;
  // one that would fall on a figure (#mountainCast) is hidden, as in the close-ups.
  const map = document.getElementById('mountainView'), mapNight = map && map.querySelector('#mountainLight');
  let mapLast = 0;
  if (map && mapNight) {
    const ml = document.createElementNS(ns, 'g');
    ml.id = 'hotaruMap'; ml.setAttribute('pointer-events', 'none'); ml.setAttribute('aria-hidden', 'true');
    // its own keyframes: the close-up layer (and its <style>) is off the page whenever the map is shown
    ml.innerHTML = '<style>#hotaruMap .hf{opacity:.85}#hotaruMap .hf-b{animation:hfmBlink ' + FLASH + 's ease-in-out infinite}#hotaruMap .hf-d{animation:hfmDrift var(--d) ease-in-out infinite alternate}' +
      '@keyframes hfmBlink{0%,100%{opacity:.2}16%{opacity:1}40%{opacity:.24}}@keyframes hfmDrift{to{transform:translate(var(--dx),var(--dy))}}</style><g class="hf-all"></g>';
    const mall = ml.lastChild, cast = map.querySelector('#mountainCast');
    let mkey = '';
    const mapCovers = () => {
      const m = map.getScreenCTM(); if (!m || !cast) return [];
      const inv = m.inverse(), pt = (x, y) => new DOMPoint(x, y).matrixTransform(inv);
      return [...cast.children].filter(e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).opacity !== '0').map(e => e.getBoundingClientRect()).filter(b => b.width > 0)
        .map(b => { const p = pt(b.left, b.top), q = pt(b.right, b.bottom); return [p.x - 6, p.y - 6, q.x + 6, q.y + 6]; });
    };
    const prev2 = paint;
    paint = function () {
      prev2();
      let g; try { g = garden(); } catch (e) { return; }
      const n = mapCount(g);
      mapLast = n;
      if (!n) { if (ml.isConnected) ml.remove(); mkey = ''; return; }
      if (ml.previousSibling !== mapNight) mapNight.after(ml);
      if (mkey !== g.date) {
        mkey = g.date;
        mall.innerHTML = mapFlies(g.date).map((f, i) =>
          '<g class="hf" data-i="' + i + '" transform="translate(' + f.x + ' ' + f.y + ')"><g class="hf-d" style="--d:' + f.drift + 's;--dx:' + f.dx + 'px;--dy:' + f.dy + 'px">' +
          '<g class="hf-b" style="animation-delay:-' + f.phase + 's"><circle r="' + (11 * f.size).toFixed(1) + '" fill="url(#hotaruMapGlow)"/>' +
          '<circle r="' + (2.3 * f.size).toFixed(2) + '" fill="#f6ffd0"/></g></g></g>').join('');
      }
      const hide = mapCovers();
      for (const e of mall.children) {
        const t = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(e.getAttribute('transform')), x = +t[1], y = +t[2], i = +e.dataset.i;
        const under = hide.some(([l, tp, rr, b]) => x + 14 > l && x - 14 < rr && y + 10 > tp && y - 10 < b);
        e.style.display = i < n && !under ? '' : 'none';
      }
    };
    const mdefs = map.querySelector('defs') || map.insertBefore(document.createElementNS(ns, 'defs'), map.firstChild);
    mdefs.insertAdjacentHTML('beforeend', '<radialGradient id="hotaruMapGlow"><stop stop-color="#f2ffa6"/><stop offset=".25" stop-color="#d8f070" stop-opacity=".55"/>' +
      '<stop offset="1" stop-color="#b8dc58" stop-opacity="0"/></radialGradient>');
  }
  root.SanjoHotaru = { ...calc, now: () => last, map: () => mapLast };
})(globalThis);
