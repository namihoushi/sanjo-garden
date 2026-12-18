// 漱玉 (そうぎょく), the 天意石 (Claude, 2026-12-13; design by the director and GPT in Issue #1, the stone's look is Claude's).
// A round blue-grey stone at the edge of the stream with faint white veins of jade, big enough for the cat to lie on.
// 尊氏 named it 漱玉 (after 漱石枕流, and as a pair to the 国師's name 疎石). This file only draws it: the stone itself is
// in assets/stream.svg (the 溪边 close-up) and here on the mountain print; over both it lays what the days leave on a
// stone by water — moss that greens in the rainy season and dulls in winter, maple leaves while they fall and 山桜 petals
// at the end of the blossom, a wet sheen on a rainy day and the morning after, hoar frost, and lying snow (the same snow
// as map-light.js). Everything that changes is a pure function of the date and the weather (tests/sougyoku.test.js).
// The books and letters the stone opens, and who sits by it, are GPT's: clicking it in the close-up sends `sanjo-inspect`
// ({name:'sougyoku'}) from presentation.js, and stage-model.js gives the stone's top as an anchor (spaces.stream.stone).
(function (root) {
  'use strict';
  const md = date => { const [m, d] = date.slice(5, 10).split('-').map(Number); return m * 100 + d; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const scenery = () => (typeof module !== 'undefined' && module.exports) ? require('./map-scenery.js') : root.SanjoMapScenery;
  // the stone's outline in the 溪边 art (assets/stream.svg, art coordinates; the art is drawn at stage y -10)
  const SOUGYOKU = 'M404 388Q398 360 428 344Q462 328 500 336Q534 344 540 372Q543 388 528 392Q470 400 414 395Q404 394 404 388Z';
  // 苔: bright in the rainy season and summer, fresh in spring, browning in autumn, dull olive through the winter
  function koke(date) {
    const t = md(date);
    if (t >= 301 && t < 601) return 'haru';
    if (t >= 601 && t < 1001) return 'ao';
    if (t >= 1001 && t < 1201) return 'aki';
    return 'fuyu';
  }
  // what lies on the stone: maple leaves while the maples by the stream let go (many once they fall in earnest), and
  // 山桜 petals in the last days of the blossom
  function ochiba(date) {
    const S = scenery(), t = md(date), m = S.momiji(date);
    if (m === 'chiri') return 'momiji';
    if (m === 'koyo' && t >= 1125) return 'momiji-sukoshi';
    if (S.sakura(date) === 'hana' && t >= 402) return 'hana';
    return '';
  }
  // 水光: a stone by water darkens and shines when wet — all day in rain, and on the morning after rain: still wet at
  // seven, dry by noon. Snow covers it instead.
  function nure(kind, prev, minutes) {
    if (kind === 'rain') return 1;
    if (kind === 'snow') return 0;
    if (prev === 'rain') return +clamp(1 - (minutes / 60 - 7) / 5).toFixed(3);
    return 0;
  }
  // everything for one garden() snapshot; the snow and frost come from map-light.js so the stone matches the ground
  function state(g, prev, light) {
    const yuki = light ? light.yuki(g, prev).lying : 0;
    const shimo = light && !yuki ? light.frost(g, prev) : 0;
    return { koke: koke(g.date), ochiba: yuki > .5 ? '' : ochiba(g.date), nure: nure(g.weather.kind, prev, g.minutes), yuki, shimo: +(+shimo).toFixed(3) };
  }
  const calc = { SOUGYOKU, koke, ochiba, nure, state };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

  const map = document.getElementById('mountainView');
  const stage = document.querySelector('main > svg');
  if (!map || !stage || typeof paint !== 'function' || typeof garden !== 'function') { root.SanjoSougyoku = calc; return; }
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const momijiLeaf = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(.8)" d="M0-4l1.2 2.6 2.8-.8-1.4 2.4 2.4 1.6-2.8.4.2 2.6L0 2.6-2.4 4.4l.2-2.6-2.8-.4 2.4-1.6-1.4-2.4 2.8.8Z"/>`;
  const LEAVES = [[446, 347, 10], [478, 341, 70], [514, 356, -20], [462, 360, 40], [497, 348, 120], [528, 370, -60], [432, 364, 15]];
  const style = '<style>' +
    '.sg-koke{fill:#5d7f4c}.sg-koke.haru{fill:#8fae5a}.sg-koke.ao{fill:#4f8a4a}.sg-koke.aki{fill:#7d7a48}.sg-koke.fuyu{fill:#5f6a48}' +
    '.sg-leaf{display:none;fill:#c4472f;stroke:#7d2a1c;stroke-width:.5}.sg-leaf.momiji,.sg-leaf.momiji-sukoshi{display:inline}' +
    '.sg-leaf.momiji-sukoshi .sg-more{display:none}' +
    '.sg-hana{display:none;fill:#f4e2e0;stroke:#d9b6b3;stroke-width:.4}.sg-hana.on{display:inline}' +
    '#closeSougyoku,#mapSougyoku .sg-yuki,#mapSougyoku .sg-nure{transition:opacity 2s}' +
    '</style>';
  document.head.insertAdjacentHTML('beforeend', style);

  // ---- the 溪边 close-up: over the art, under the people (after map-light.js's close-up layers) ----
  (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend', `<clipPath id="sgStone"><path d="${SOUGYOKU}"/></clipPath>` +
    '<pattern id="sgShimo" width="9" height="7" patternUnits="userSpaceOnUse"><g fill="#fbfcfb"><circle cx="2" cy="2" r=".8"/><circle cx="6.5" cy="5" r=".7"/></g></pattern>');
  const close = el('g', { id: 'closeSougyoku', transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0 });
  let koke1 = '';
  // moss on the shaded, water-side flank and a little on the top, in やまと絵 dots
  for (const [cx, cy, n, r] of [[414, 378, 9, 9], [426, 386, 8, 8], [440, 352, 6, 7], [530, 382, 6, 7], [470, 392, 7, 10]]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, d = r * Math.sqrt((i + .5) / n);
      koke1 += `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d * .6).toFixed(1)}" r="${(1.3 + (i % 3) * .45).toFixed(2)}"/>`;
    }
  }
  close.innerHTML =
    `<g class="sg-nure" clip-path="url(#sgStone)"><rect x="396" y="326" width="150" height="76" fill="#33414c" opacity=".32"/>` +
    '<path d="M438 350Q470 338 506 344" fill="none" stroke="#f6f8f6" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>' +
    '<path d="M512 350q10 3 16 10M420 374q4-4 10-6" fill="none" stroke="#f6f8f6" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></g>' +
    `<g class="sg-koke" clip-path="url(#sgStone)">${koke1}</g>` +
    `<rect class="sg-shimo" x="396" y="326" width="150" height="40" fill="url(#sgShimo)" clip-path="url(#sgStone)"/>` +
    '<g class="sg-leaf">' + LEAVES.map(([x, y, r], i) => i < 3 ? momijiLeaf(x, y, r) : `<g class="sg-more">${momijiLeaf(x, y, r)}</g>`).join('') + '</g>' +
    '<g class="sg-hana">' + LEAVES.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.5" transform="rotate(${r} ${x} ${y})"/>`).join('') + '</g>' +
    '<path class="sg-yuki" d="M408 368Q410 348 432 341Q464 330 500 336Q530 342 539 366Q526 357 512 361Q494 353 478 359Q458 351 440 359Q424 357 408 368Z" fill="#f6f7f8" stroke="#aebccb" stroke-width="1.2"/>';
  function place() {
    const anchor = document.getElementById('closeShrine') || [...stage.querySelectorAll(':scope > image')].find(i => (i.getAttribute('href') || '').startsWith('assets/'));
    if (anchor && anchor.nextSibling !== close) anchor.after(close);
    return !!anchor;
  }

  // ---- the mountain print: at the water's edge below the 溪边 spot (mountain-model.js sites.stream), in #mapScenery ----
  const ground = map.querySelector('#mapScenery');
  const mapStone = el('g', { id: 'mapSougyoku', transform: 'translate(963 565) scale(1.15)', 'pointer-events': 'none' });
  mapStone.innerHTML = '<ellipse cx="0" cy="3" rx="12" ry="3" fill="#1d3654" opacity=".5"/>' +
    '<path d="M-11 2q-1-8 6-10q7-3 13 0q5 3 3 9q-11 4-22 1Z" fill="#8797a0" stroke="#2f3a3d" stroke-width="1"/>' +
    '<path class="sg-nure" d="M-11 2q-1-8 6-10q7-3 13 0q5 3 3 9q-11 4-22 1Z" fill="#33414c" opacity="0"/>' +
    '<path d="M-6-2q5-2 9 0m2-4q-2 3 0 5" fill="none" stroke="#f4f5ef" stroke-width=".7" opacity=".6"/>' +
    '<g class="sg-koke"><circle cx="-8" cy="0" r="1.1"/><circle cx="-6" cy="2" r=".9"/><circle cx="8" cy="1" r=".9"/></g>' +
    '<g class="sg-leaf"><path transform="translate(-2 -6) scale(.38)" d="M0-4l1.2 2.6 2.8-.8-1.4 2.4 2.4 1.6-2.8.4.2 2.6L0 2.6-2.4 4.4l.2-2.6-2.8-.4 2.4-1.6-1.4-2.4 2.8.8Z"/>' +
    '<path class="sg-more" transform="translate(5 -4) scale(.38) rotate(50)" d="M0-4l1.2 2.6 2.8-.8-1.4 2.4 2.4 1.6-2.8.4.2 2.6L0 2.6-2.4 4.4l.2-2.6-2.8-.4 2.4-1.6-1.4-2.4 2.8.8Z"/></g>' +
    '<path class="sg-yuki" d="M-10-1q1-6 7-7q7-3 13 0q3 2 3 5q-6-2-11 0q-6-1-12 2Z" fill="#f6f7f8" stroke="#aebccb" stroke-width=".5" opacity="0"/>';
  if (ground) ground.append(mapStone);

  const nodes = root => ({ koke: root.querySelector('.sg-koke'), leaf: root.querySelector('.sg-leaf'), hana: root.querySelector('.sg-hana'),
    nure: root.querySelector('.sg-nure'), yuki: root.querySelector('.sg-yuki'), shimo: root.querySelector('.sg-shimo') });
  const C = nodes(close), Mp = nodes(mapStone);
  function draw(n, st, wetMax) {
    n.koke.setAttribute('class', 'sg-koke ' + st.koke);
    n.leaf.setAttribute('class', 'sg-leaf ' + (st.ochiba.startsWith('momiji') ? st.ochiba : ''));
    if (n.hana) n.hana.setAttribute('class', 'sg-hana' + (st.ochiba === 'hana' ? ' on' : ''));
    n.nure.setAttribute('opacity', (st.nure * wetMax).toFixed(3));
    n.yuki.setAttribute('opacity', st.yuki.toFixed(3));
    if (n.shimo) n.shimo.setAttribute('opacity', st.shimo.toFixed(3));
  }
  let last = null;
  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    let prevKind = null;
    try { prevKind = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind; } catch (e) {}
    const st = state(g, prevKind, window.SanjoMapLight);
    last = st;
    draw(C, st, 1);
    draw(Mp, st, .45);
    // 溪の石 (presentation.js #streamStone, only on the day of the stream-stone scene): the same rain, frost and snow
    const hs = stage.querySelector('#streamStone [data-hiraishi]');
    if (hs) for (const [k, v] of [['nure', st.nure], ['shimo', st.shimo], ['yuki', st.yuki]]) hs.querySelector('.hs-' + k)?.setAttribute('opacity', v.toFixed(3));
    const on = place() && stage.dataset.scene === 'stream';
    close.setAttribute('opacity', on ? 1 : 0);
  };
  // the stone's own way into GPT's 漱玉 · 书信 (cognition/letters.js): a button under the close-up note, only when that
  // mailbox is loaded; the mailbox itself, and what it keeps, are GPT's
  addEventListener('sanjo-inspect', e => {
    if (e.detail?.name !== 'sougyoku' || typeof window.SanjoLetters?.open !== 'function') return;
    const note = document.getElementById('inspectionNote');
    if (!note || note.querySelector('.sg-letters')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sg-letters'; b.textContent = '漱玉 · 书信（实验）';
    b.style.cssText = 'display:block;margin:6px auto 0;font-size:13px;padding:4px 10px';
    b.addEventListener('click', ev => { ev.stopPropagation(); window.SanjoLetters.open(); });
    note.append(b);
  });
  root.SanjoSougyoku = { ...calc, now: () => last };
})(globalThis);
