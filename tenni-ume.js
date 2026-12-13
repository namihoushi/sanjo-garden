// 天意所贈之梅 (Claude, 2026-12-13; the gift is the director's and GPT's — content/festivals.js 直義生辰, Issue #1 00:54 —
// the tree's look is Claude's). A young white plum given to 直義 on his birthday (12-12) and planted outside the study
// window: 「書斎の外には、白梅の苗もあるぞ。」. It is a different tree from the 白梅 直義 plants himself by the veranda
// (culture.js), so it keeps its own place and its own look: a slim sapling tied to a bamboo stake, straw spread round its
// foot in its first winter, the long straight shoots (楚) a plum sends up.
// Where it shows:
//   · on the mountain print, on the grass just west of the study (in #mapScenery, under the houses and the people);
//     clicking it gives its name and the director's line 『不求岁岁花开，但愿岁岁有人赏花。』 (mountain.js hotspot);
//   · in the study close-up the shoji is paper, so the tree is seen the way one sees a tree from inside a 書院: as its
//     shadow on the sunlit shoji (梅が影). The shadow falls where the sun puts it — lower as the sun climbs, drawn only
//     on the paper map-light.js lights below the eave's shadow — so it is long and full on winter mornings and gone under
//     the deep eave at a summer noon, and not there at all on a dull day.
// Its year (buds, blossom, falling petals, young leaves, green then ripening fruit, yellow leaves, bare twigs) and its slow
// growth are pure functions of the date (tests/tenni-ume.test.js). It bears no fruit until its third summer. The tree
// is the same skeleton (in metres) in both pictures. Tending it, sitting under it, the cat at its foot are GPT's: the
// map anchor is SanjoTenniUme.MAP (and .foot, just in front of it).
(function (root) {
  'use strict';
  const md = date => { const [m, d] = date.slice(5, 10).split('-').map(Number); return m * 100 + d; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const PLANTED = '2026-12-12';
  // 白梅 near Kamakura: buds through the cold, blossom in February, young leaves in spring, 青梅 from May (picked or
  // dropping by early July), leaves yellowing late in October and down by mid-December
  function phase(date) {
    const t = md(date);
    if (t >= 115 && t < 201) return 'tsubomi';
    if (t >= 201 && t < 301) return 'hana';
    if (t >= 301 && t < 312) return 'chiri';
    if (t >= 312 && t < 420) return 'wakaba';
    if (t >= 420 && t < 510) return 'ao';
    if (t >= 510 && t < 705) return 'mi';
    if (t >= 705 && t < 1020) return 'ao';
    if (t >= 1020 && t < 1125) return 'kiba';
    if (t >= 1125 && t < 1215) return 'ochiba';
    return 'fuyume';
  }
  // years since it was planted (0 before then too: it is a permanent thing of the hermitage, not something that appears)
  const years = date => Math.max(0, (Date.parse(date.slice(0, 10)) - Date.parse(PLANTED)) / 31556952000);
  // it fills out over its first eight years; straw round its foot in the first winter only; fruit from its third summer
  function state(date) {
    const y = years(date), p = phase(date);
    return { phase: p === 'mi' && y < 2.4 ? 'ao' : p, mi: p === 'mi' && y >= 2.4 ? (md(date) >= 620 ? 'ki' : 'ao') : '',
      grow: +(.82 + .18 * clamp(y / 8)).toFixed(3), wara: y < .3, years: +y.toFixed(2) };
  }
  // the tree, in metres from the foot of the trunk (x across, y up); a plum's shoots run long and straight
  const TRUNK = [[0, 0], [-.05, .5], [.03, 1.0], [-.02, 1.45]];
  const BRANCHES = [
    [[.03, 1.0], [.35, 1.35], [.5, 1.7]], [[0, 1.15], [-.3, 1.45], [-.42, 1.85]], [[-.02, 1.45], [.05, 1.9], [.02, 2.25]],
    [[-.05, .8], [-.25, 1.0], [-.3, 1.2]]
  ];
  const SHOOTS = [[[.35, 1.35], [.38, 1.78]], [[.5, 1.7], [.62, 2.02]], [[-.3, 1.45], [-.22, 1.82]], [[-.42, 1.85], [-.5, 2.12]],
    [[.05, 1.9], [.18, 2.16]], [[-.3, 1.2], [-.36, 1.5]], [[.2, 1.18], [.24, 1.5]]];
  const STAKE = [[.12, 0], [.12, 1.6]];
  // where flowers, leaves and fruit sit: every so far along the branches and shoots, alternately either side
  function along(lines, step, off) {
    const out = [];
    lines.forEach((l, li) => {
      for (let i = 1; i < l.length; i++) {
        const [x0, y0] = l[i - 1], [x1, y1] = l[i], len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / step));
        for (let k = 1; k <= n; k++) {
          const t = k / n, s = (k + li + i) % 2 ? 1 : -1;
          out.push([+(x0 + (x1 - x0) * t + s * off * (y1 - y0) / len).toFixed(3), +(y0 + (y1 - y0) * t - s * off * (x1 - x0) / len).toFixed(3)]);
        }
      }
    });
    return out;
  }
  const TWIGS = [...BRANCHES, ...SHOOTS];
  const FLOWERS = along(TWIGS, .13, .035), LEAVES = along(TWIGS, .11, .06), FRUIT = LEAVES.filter((_, i) => i % 4 === 1);
  const MAP = [440, 410], FOOT = [446, 420], MAP_PX = 24; // the foot of the trunk on the print, a place to stand by it, px per metre
  const calc = { PLANTED, phase, years, state, TRUNK, BRANCHES, SHOOTS, STAKE, FLOWERS, LEAVES, FRUIT, MAP, FOOT, MAP_PX };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

  const map = document.getElementById('mountainView');
  const stage = document.querySelector('main > svg');
  if (!map || !stage || typeof paint !== 'function' || typeof garden !== 'function') { root.SanjoTenniUme = calc; return; }
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const P = (pts, s, ox, oy) => 'M' + pts.map(([x, y]) => (ox + x * s).toFixed(1) + ' ' + (oy - y * s).toFixed(1)).join('L');
  const dots = (pts, s, ox, oy, r, cls, every = 1) => pts.filter((_, i) => i % every === 0).map(([x, y], i) =>
    `<circle class="${cls}${i % 3 === 2 ? ' tu-more' : ''}" cx="${(ox + x * s).toFixed(1)}" cy="${(oy - y * s).toFixed(1)}" r="${r}"/>`).join('');
  const leaves = (pts, s, ox, oy, rx, ry) => pts.map(([x, y], i) =>
    `<ellipse class="tu-ha${i % 3 === 2 ? ' tu-more' : ''}" cx="${(ox + x * s).toFixed(1)}" cy="${(oy - y * s).toFixed(1)}" rx="${rx}" ry="${ry}" transform="rotate(${(i * 47) % 120 - 60} ${(ox + x * s).toFixed(1)} ${(oy - y * s).toFixed(1)})"/>`).join('');
  // the seasons are classes on the tree's group, the same on the print and on the shoji
  const style = '<style>' +
    '.tu .tu-hana,.tu .tu-me,.tu .tu-ha,.tu .tu-mi{display:none}' +
    '.tu.fuyume .tu-me,.tu.tsubomi .tu-me{display:inline}.tu.tsubomi .tu-me{fill:#f3efe4}' +
    '.tu.hana .tu-hana,.tu.chiri .tu-hana{display:inline}.tu.chiri .tu-hana.tu-more,.tu.chiri .tu-hana:nth-of-type(2n){display:none}' +
    '.tu.young .tu-more{display:none}' +
    '.tu.wakaba .tu-ha,.tu.ao .tu-ha,.tu.mi .tu-ha,.tu.kiba .tu-ha{display:inline}.tu.wakaba .tu-ha.tu-more{display:none}' +
    '.tu.ochiba .tu-ha:nth-of-type(3n){display:inline}' +
    '.tu.mi-ao .tu-mi,.tu.mi-ki .tu-mi{display:inline}' +
    '#mapTenniUme .tu-ha{fill:#5f8a4c}#mapTenniUme.wakaba .tu-ha{fill:#a5c46e}#mapTenniUme.kiba .tu-ha,#mapTenniUme.ochiba .tu-ha{fill:#c9a94e}' +
    '#mapTenniUme .tu-hana{fill:#fbfaf3;stroke:#b8b0a0;stroke-width:.35}#mapTenniUme .tu-me{fill:#7d3f33}' +
    '#mapTenniUme .tu-mi{fill:#9cba5c}#mapTenniUme.mi-ki .tu-mi{fill:#e2bf4c}' +
    '#mapTenniUme .tu-wara{display:none}#mapTenniUme.wara .tu-wara{display:inline}' +
    '#closeTenniUme{transition:opacity 2s}' +
    '</style>';
  document.head.insertAdjacentHTML('beforeend', style);

  // ---- the mountain print ----
  const ground = map.querySelector('#mapScenery');
  const [mx, my] = MAP, s = MAP_PX;
  const mapTree = el('g', { id: 'mapTenniUme', class: 'tu', 'pointer-events': 'none' });
  const wood = (cls, w, c) => `<path class="${cls}" d="${[TRUNK, ...BRANCHES].map(l => P(l, s, 0, 0)).join('')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path class="${cls}" d="${SHOOTS.map(l => P(l, s, 0, 0)).join('')}" fill="none" stroke="${c}" stroke-width="${w * .55}" stroke-linecap="round"/>`;
  const mapInner = el('g', { transform: `translate(${mx} ${my})` });
  mapInner.innerHTML = '<ellipse cx="2" cy="2" rx="16" ry="4" fill="#3f5a3a" opacity=".28"/>' +
    '<ellipse class="tu-wara" cx="1" cy="1" rx="10" ry="3" fill="#c9b27a" stroke="#8f7a4c" stroke-width=".6"/>' +
    `<path d="${P(STAKE, s, 0, 0)}" stroke="#a6995a" stroke-width="1.5"/><path d="M${.12 * s - 2} ${-.6 * s}h4M${.12 * s - 2} ${-1.25 * s}h4" stroke="#6d5a3a" stroke-width="1"/>` +
    wood('tu-kage', 3.2, '#2f2721') + wood('tu-eda', 1.8, '#6b4b3a') +
    `<g>${leaves(LEAVES, s, 0, 0, 2.2, 1.1)}</g>` +
    `<g>${dots(FLOWERS, s, 0, 0, 1.6, 'tu-hana')}${dots(FLOWERS, s, 0, 0, .9, 'tu-me', 2)}</g>` +
    `<g>${dots(FRUIT, s, 0, 0, 1.4, 'tu-mi')}</g>` +
    `<path class="tu-yuki" d="${BRANCHES.map(l => P(l, s, 0, -1.2)).join('')}" fill="none" stroke="#f6f7f8" stroke-width="1.6" stroke-linecap="round" opacity="0"/>`;
  mapTree.append(mapInner);
  if (ground) ground.append(mapTree);

  // ---- the study close-up: the tree's shadow on the shoji (art coordinates of assets/study.svg are map-light.js's WIN.study) ----
  const W = { x0: 50, x1: 310, top: 25, bottom: 255, floor: 290 }, SX = 165, D = .5; // trunk's place across the shoji; metres out from the wall
  const px = (W.floor - W.bottom) / .32;
  (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
    '<clipPath id="tuPaper"><rect class="tu-paper" x="50" y="25" width="260" height="230"/></clipPath>' +
    '<filter id="tuSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.3"/></filter>');
  const close = el('g', { id: 'closeTenniUme', 'pointer-events': 'none', opacity: 0, 'clip-path': 'url(#tuPaper)' });
  const kage = el('g', { class: 'tu', filter: 'url(#tuSoft)', fill: '#4f4536' });
  kage.innerHTML = `<path d="${[TRUNK, ...BRANCHES].map(l => P(l, px, 0, 0)).join('')}" fill="none" stroke="#4f4536" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${SHOOTS.map(l => P(l, px, 0, 0)).join('')}" fill="none" stroke="#4f4536" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="${P(STAKE, px, 0, 0)}" stroke="#4f4536" stroke-width="5"/>` +
    leaves(LEAVES, px, 0, 0, 8, 3.6) + dots(FLOWERS, px, 0, 0, 4.6, 'tu-hana') + dots(FLOWERS, px, 0, 0, 3, 'tu-me', 2) + dots(FRUIT, px, 0, 0, 5.5, 'tu-mi');
  close.append(kage);
  close.style.mixBlendMode = 'multiply';
  const paperRect = () => stage.querySelector('#tuPaper .tu-paper');
  function place() {
    const sun = document.getElementById('closeSun');
    if (sun && sun.parentNode === stage && sun.nextSibling !== close) sun.after(close);
    return !!sun && sun.parentNode === stage;
  }
  // where the shadow falls: a point h metres up the tree, D metres out, lands D·tanP lower on the wall, and is thrown
  // away from the sun across it (the same slant map-light.js gives the light on the tatami)
  function shadow(g, sh) {
    const tanP = Math.tan(g.sun.alt * Math.PI / 180) / Math.cos((g.sun.az - 180) * Math.PI / 180);
    return { dy: D * tanP * px, dx: -D * sh.slant * px };
  }

  let last = null;
  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    const st = state(g.date);
    const cls = ['tu', st.phase, st.mi ? 'mi-' + st.mi : '', st.years < 1 ? 'young' : '', st.wara ? 'wara' : ''].filter(Boolean).join(' ');
    mapTree.setAttribute('class', cls);
    kage.setAttribute('class', cls);
    mapInner.setAttribute('transform', `translate(${mx} ${my}) scale(${st.grow})`);
    let yk = 0;
    try {
      const L = window.SanjoMapLight, pk = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind;
      yk = L ? L.yuki(g, pk).lying : 0;
    } catch (e) {}
    mapTree.querySelector('.tu-yuki').setAttribute('opacity', (.9 * yk).toFixed(3));
    const L = window.SanjoMapLight, sh = L && L.shojiSun ? L.shojiSun(g) : { k: 0 };
    const on = place() && stage.dataset.scene === 'study' && sh.k > 0;
    let k = 0;
    if (on) {
      const { dx, dy } = shadow(g, sh), yLine = Math.max(W.top, W.floor - sh.line * px);
      kage.setAttribute('transform', `translate(${(SX + dx).toFixed(1)} ${(W.floor + dy).toFixed(1)}) scale(${st.grow})`);
      const r = paperRect(); r.setAttribute('y', yLine.toFixed(1)); r.setAttribute('height', Math.max(0, W.bottom - yLine).toFixed(1));
      k = +(.42 * sh.k).toFixed(3);
    }
    close.setAttribute('opacity', k);
    last = { ...st, kage: k };
  };
  root.SanjoTenniUme = { ...calc, now: () => last };
})(globalThis);
