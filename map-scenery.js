// 山居图の景物 (Claude, 2026-12-12; the user asked for a less empty mountain print and gave Claude leave to draw).
// Small things a hermitage in the hills would have around it, drawn over GPT's assets/mountain-print.svg without
// changing it: a vegetable plot with a brushwood fence where the path from the house ends, a bamboo grove by the
// stream, a persimmon behind the 炉端, maples by the stream and wild cherries on the far bank, a stone 地蔵 by the road down the hill, clumps of 薄 by the paths, a woodpile,
// a far temple roof on the ridge (where the 入相の鐘 comes from), smoke from the 炉端 while its fire is tended, and
// geese crossing in the cold months. Everything that changes with the season is a pure function of the date below
// (tests/scenery.test.js). Ground things sit right on the print, under map-light.js's frost and snow bloom, the
// houses and the people; the smoke and the geese sit over the roofs but still under the night (#mountainLight).
(function (root) {
  'use strict';
  const md = date => { const [m, d] = date.slice(5, 10).split('-').map(Number); return m * 100 + d; };
  // 柿: new leaves in April, green fruit through summer, orange fruit and turning leaves from October; once the leaves
  // are down the last fruit is left on the tree (木守り) into January; bare until the buds open.
  function kaki(date) {
    const t = md(date);
    if (t >= 410 && t < 520) return 'wakaba';
    if (t >= 520 && t < 1001) return 'leaf';
    if (t >= 1001 && t < 1121) return 'fruit';
    if (t >= 1121 || t < 120) return 'kimori';
    return 'bare';
  }
  // 薄: green blades in spring and summer, silver plumes (尾花) from 白露 to the end of November, dry and pale
  // (枯れ尾花) through the winter, cut back in early spring.
  function susuki(date) {
    const t = md(date);
    if (t >= 905 && t < 1201) return 'ho';
    if (t >= 1201 || t < 310) return 'kare';
    if (t < 420) return 'mebae';
    return 'ao';
  }
  // 楓 (Kamakura's maples turn late: red from mid-November, falling in early December) and 山桜 (blossom at the end of
  // March, then leaves; a little colour in autumn). Both stand bare through the winter.
  function momiji(date) {
    const t = md(date);
    if (t >= 405 && t < 425) return 'mebuki';
    if (t >= 425 && t < 520) return 'wakaba';
    if (t >= 520 && t < 1110) return 'ao';
    if (t >= 1110 && t < 1205) return 'koyo';
    if (t >= 1205 && t < 1220) return 'chiri';
    return 'bare';
  }
  function sakura(date) {
    const t = md(date);
    if (t >= 325 && t < 410) return 'hana';
    if (t >= 410 && t < 425) return 'hazakura';
    if (t >= 425 && t < 1015) return 'ao';
    if (t >= 1015 && t < 1201) return 'koyo';
    return 'bare';
  }
  // 畑: a few rows of greens all year; thin, dark winter greens (菜・大根) from December to February.
  const hatake = date => { const t = md(date); return t >= 1201 || t < 301 ? 'fuyu' : 'ao'; };
  // 雁: from 寒露 (they arrive, 鴻雁来) to 清明 (they leave, 鴻雁北), by day and at dusk, not in rain or snow.
  const KARI = ['寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '啓蟄', '春分'];
  const kari = g => !!g && KARI.includes(g.season.sekki) && ['morning', 'noon', 'afternoon', 'dusk'].includes(g.period) &&
    !['rain', 'snow'].includes(g.weather.kind);
  const calc = { kaki, susuki, hatake, kari, KARI, momiji, sakura };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

  const map = document.getElementById('mountainView');
  if (!map || typeof paint !== 'function' || typeof garden !== 'function') return;
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const print = map.querySelector('image');
  const r1 = v => Math.round(v * 10) / 10;
  // 点叶: やまと絵 trees are drawn as clusters of small leaf dots over ink branches, not as solid masses
  function tenyo(clumps, per, seed) {
    let h = seed >>> 0;
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296);
    let out = '';
    for (const [cx, cy, cr] of clumps) for (let i = 0; i < per; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * cr;
      out += `<circle cx="${r1(cx + Math.cos(a) * d)}" cy="${r1(cy + Math.sin(a) * d * .8)}" r="${r1(1.5 + rnd() * 1.4)}" fill-opacity="${r1(.7 + rnd() * .3)}"/>`;
    }
    return out;
  }

  // ---- ground layer: right on the print (map-light.js put its sky tint, frost and snow right after the print; we
  // go before them, so they lie over these things too) ----
  const ground = el('g', { id: 'mapScenery', 'pointer-events': 'none' });
  print.after(ground);
  const P = (x, y) => r1(x) + ' ' + r1(y);
  // iso helpers for the plot: u along the house's long side (1, -.53), v across it (1, .52)
  const O = [232, 600], U = [140, -74.2], V = [70, 36.4];
  const at = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
  let html = '';
  // 畑
  html += `<path d="M${P(...at(0, 0))}L${P(...at(1, 0))}L${P(...at(1, 1))}L${P(...at(0, 1))}Z" fill="#a68f66" stroke="#7d6a4b" stroke-width="1.4"/>`;
  for (let k = 1; k < 7; k++) {
    const [a, b] = [at(0, k / 7), at(1, k / 7)];
    html += `<path d="M${P(...a)}L${P(...b)}" stroke="#8a7553" stroke-width="2.2"/><path d="M${P(a[0], a[1] - 2)}L${P(b[0], b[1] - 2)}" stroke="#b9a37a" stroke-width="1"/>`;
  }
  let tufts = '';
  for (let k = 1; k < 7; k++) for (let j = 1; j < 10; j++) {
    const [x, y] = at(j / 10, k / 7 - .02);
    tufts += `<path class="${(j + k) % 2 ? 'sc-tuft' : 'sc-tuft sc-tuft-b'}" d="M${P(x, y)}q-4-5-7-5q3 3 4 5m3 0q0-6 3-8q0 5-1 8m1 0q3-4 7-4q-3 2-5 4" fill="none" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  html += `<g class="sc-hatake">${tufts}</g>`;
  // 柴垣 along the two near sides of the plot
  let fence = '';
  const edge = (a, b, n) => { for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; fence += `M${P(x, y)}v-11`; } };
  edge(at(0, 0), at(0, 1), 9); edge(at(0, 1), at(1, 1), 18);
  const tie = d => `M${P(...at(0, 0).map((c, i) => c + (i ? -d : 0)))}L${P(...at(0, 1).map((c, i) => c + (i ? -d : 0)))}L${P(...at(1, 1).map((c, i) => c + (i ? -d : 0)))}`;
  html += `<path d="${fence}" stroke="#6e5a3f" stroke-width="1.6"/><path d="${tie(4)}${tie(8)}" fill="none" stroke="#8b7452" stroke-width="1.3"/>`;
  // 薪の山 where the path from the house ends, by the plot
  html += '<g transform="translate(380 515)" stroke="#5e4a35" stroke-width="1"><path d="M-16 0l26-13l10 5l-26 13Z" fill="#8a6c4c"/>' +
    '<path d="M-16 0v-8l26-13v8Z" fill="#9a7d5a"/><path d="M-16-8l26-13l10 5l-26 13Z" fill="#a68a63"/>' +
    '<g fill="#d2bb93"><ellipse cx="-12" cy="-4" rx="2.6" ry="3.4"/><ellipse cx="-5" cy="-8" rx="2.6" ry="3.4"/><ellipse cx="2" cy="-11" rx="2.6" ry="3.4"/></g></g>';
  // 竹林 on the near bank of the stream
  const BAMBOO = [[372, 716, 96, 3], [386, 728, 112, -2], [401, 712, 88, 4], [414, 731, 118, 1], [428, 718, 100, -3],
    [441, 735, 108, 2], [455, 722, 92, -1], [468, 738, 102, 3], [397, 740, 84, -4], [452, 744, 80, 2]];
  let culms = '', leaves = '';
  for (const [x, y, h, lean] of BAMBOO) {
    culms += `<path d="M${x} ${y}L${x + lean} ${y - h}" stroke="#7c955a" stroke-width="3.2" stroke-linecap="round"/>`;
    for (let k = 14; k < h - 8; k += 15) culms += `<path d="M${r1(x + lean * k / h - 2)} ${y - k}h4" stroke="#56703f" stroke-width="1.3"/>`;
    for (let k = 0; k < 5; k++) {
      const lx = x + lean + (k % 2 ? 6 : -6) * (1 + k * .25), ly = y - h + 6 + k * 9, rot = (k % 2 ? 1 : -1) * (12 + k * 6);
      leaves += `<path transform="translate(${r1(lx)} ${ly}) rotate(${rot})" d="M-12 0q12-4 24 0q-12 4-24 0Z"/>`;
    }
  }
  html += `<g class="sc-take">${culms}<g fill="#4f6b45" stroke="#3f5838" stroke-width=".6">${leaves}</g></g>`;
  // 柿 behind the 炉端 (its leaves, fruit and the one left for the tree change with the season, see kaki())
  html += '<g class="sc-kaki" transform="translate(384 304) scale(1.35)"><path d="M0 0q-2-22 2-44M1-30q-10-8-22-18M2-40q10-10 20-12M1-44q-2-10 4-18M-12-37q-6-2-10-10M12-48q6-4 10-2" ' +
    'fill="none" stroke="#5d4a3a" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0q-2-22 2-44" stroke="#5d4a3a" stroke-width="4.5" stroke-linecap="round"/>' +
    '<g class="sc-kaki-ha">' + tenyo([[-18, -52, 13], [0, -66, 15], [16, -56, 13], [-6, -48, 11], [10, -42, 10], [-22, -40, 9]], 16, 384) + '</g>' +
    '<g class="sc-kaki-mi" fill="#e07a2e" stroke="#9a4a1e" stroke-width=".7">' + [[-14, -46], [6, -58], [17, -48], [-4, -62], [-20, -36], [10, -38]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('') + '</g>' +
    '<circle class="sc-kimori" cx="12" cy="-50" r="3.4" fill="#e07a2e" stroke="#9a4a1e" stroke-width=".7"/></g>';
  // 楓 by the stream below the bridge and on the far bank, 山桜 above the road down the hill
  const tree = (kind, x, y, k) => `<g class="sc-${kind}" transform="translate(${x} ${y}) scale(${k})">` +
    '<path d="M0 0q-1-18 1-34M1-22q-9-6-18-16M1-30q8-8 17-10M1-34q-1-9 3-16M-10-31q-7-3-12-9M10-38q7-3 12-1M3-46q5-4 9-3" fill="none" stroke="#3e2f24" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M0 0q-1-18 1-34" stroke="#3e2f24" stroke-width="3.6" stroke-linecap="round"/>' +
    '<g class="sc-crown">' + tenyo([[-16, -40, 12], [0, -52, 15], [15, -44, 13], [-6, -34, 10], [9, -32, 9], [-22, -30, 8], [22, -34, 8]], 15, x * 7 + y) + '</g>' +
    '<g class="sc-fallen">' + [[-14, 2], [-6, 4], [4, 3], [12, 1], [18, 4], [-20, 0], [8, 6]].map(([fx, fy]) => `<ellipse cx="${fx}" cy="${fy}" rx="2.2" ry="1.2"/>`).join('') + '</g></g>';
  html += [['momiji', 892, 712, 1.25], ['momiji', 962, 768, 1.05], ['momiji', 712, 824, 1.1], ['sakura', 1288, 670, 1.15], ['sakura', 1372, 704, .95]]
    .map(t => tree(...t)).join('');
  // 流れ紅葉: while the maples turn and fall, red leaves ride the stream below them (as on the pond of the 絵巻)
  const RIVER = [[860, 625], [740, 690], [600, 730], [500, 777], [420, 826]];
  let ukiba = '';
  for (let i = 0; i < 22; i++) {
    const seg = i % 4, t = ((i * 37) % 100) / 100, [ax, ay] = RIVER[seg], [bx, by] = RIVER[seg + 1];
    const off = (((i * 53) % 41) - 20) * .9, nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny);
    const x = ax + (bx - ax) * t + nx / nl * off, y = ay + (by - ay) * t + ny / nl * off;
    ukiba += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="2.6" ry="1.5" transform="rotate(${(i * 47) % 180} ${r1(x)} ${r1(y)})" style="animation-delay:-${(i * 2.7) % 24}s"/>`;
  }
  html += `<g class="sc-ukiba" fill="#c8452e" stroke="#7d2a1c" stroke-width=".5">${ukiba}</g>`;
  // 地蔵 by the road down the hill (尊氏 draws 地蔵 in the study; this is the one travellers pass)
  html += '<g transform="translate(1116 714)"><ellipse cx="0" cy="1" rx="12" ry="4" fill="#5f6458" opacity=".35"/>' +
    '<path d="M-9 0q-1-14 2-20q7-4 14 0q3 6 2 20Z" fill="#9aa094" stroke="#5f6458" stroke-width="1.3"/>' +
    '<circle cx="0" cy="-24" r="6" fill="#a5ab9f" stroke="#5f6458" stroke-width="1.3"/><path d="M-3-9q3 3 6 0" fill="none" stroke="#6e7468"/>' +
    '<path d="M-13 1h26" stroke="#7d8276" stroke-width="2.5"/><path d="M8-1q3-4 6 0Z" fill="#c9c2a8"/></g>';
  // 薄 by the paths
  const SUSUKI = [[640, 610], [1000, 612], [520, 624], [1385, 452], [858, 440], [1040, 700]];
  html += '<g class="sc-susuki">' + SUSUKI.map(([x, y]) => `<g transform="translate(${x} ${y})">` +
    '<path class="sc-blade" d="M0 0q-3-16-14-24M0 0q-1-18 2-30M0 0q4-14 15-22M0 0q-6-10-18-12M0 0q6-9 17-10" fill="none" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path class="sc-ho" d="M-14-24q-3-6-1-12M2-30q2-7 6-11M15-22q4-5 4-11" fill="none" stroke="#eee6d2" stroke-width="3.2" stroke-linecap="round"/></g>').join('') + '</g>';
  // a far temple roof on the ridge, in the haze
  html += '<g transform="translate(318 140) scale(1.6)" fill="#6d827d" opacity=".55"><path d="M-15-4h30v6h-30Z"/><path d="M-22-4q22-4 44 0l-8-8q-14-2-28 0Z"/><path d="M-9-12h18l-3-3h-12Z"/>' +
    // a small 三重塔 beside the hall: three roofs, each a little narrower, and the 相輪 on top
    '<path d="M25.5 2h5v-17h-5Z"/><path d="M19-2q9-3 18 0l-4-3h-10Z"/><path d="M21-7q7-3 14 0l-3-3h-8Z"/><path d="M23-12q5-2 10 0l-3-3h-4Z"/><path d="M27.6-15v-9h.8v9Z"/></g>';
  ground.innerHTML = html;

  // ---- sky layer: over the roofs, under the night ----
  const sky = el('g', { id: 'mapScenerySky', 'pointer-events': 'none' });
  const night = map.querySelector('#mountainLight');
  map.insertBefore(sky, night);
  // 炉端の煙: rises from the gable of the 炉端 roof (mountain.js room('robata', 440, 318, 96, 58): ridge middle ≈ 502,214)
  sky.innerHTML = '<g class="sc-kemuri"><path d="M506 206q-8-14 2-26q10-12 0-26q-9-12 4-26" fill="none" stroke="#e9e4d8" stroke-width="5" stroke-linecap="round" opacity=".5"/>' +
    '<path d="M512 196q8-12 0-24q-6-10 6-20" fill="none" stroke="#f3efe6" stroke-width="3" stroke-linecap="round" opacity=".45"/></g>' +
    '<g class="sc-kari" fill="none" stroke="#3f4440" stroke-width="1.6" stroke-linecap="round">' +
    [[0, 0], [-14, 8], [-28, 16], [14, 9], [28, 18], [-42, 24]].map(([x, y]) => `<path d="M${x - 5} ${y - 2}q3-2 5 2q2-4 5-2"/>`).join('') + '</g>';
  document.head.insertAdjacentHTML('beforeend', '<style>' +
    '#mapScenery .sc-tuft{stroke:#5f8048}#mapScenery .sc-tuft-b{stroke:#6f9152}#mapScenery .sc-hatake.fuyu .sc-tuft{stroke:#4c6a3e}#mapScenery .sc-hatake.fuyu .sc-tuft-b{display:none}' +
    '#mapScenery .sc-kaki-ha{fill:#6f8a4e}#mapScenery .sc-kaki.wakaba .sc-kaki-ha{fill:#a7c36d}#mapScenery .sc-kaki.fruit .sc-kaki-ha{fill:#c38a45}' +
    '#mapScenery .sc-kaki:not(.fruit) .sc-kaki-mi{display:none}#mapScenery .sc-kaki:not(.kimori) .sc-kimori{display:none}' +
    '#mapScenery .sc-kaki.kimori .sc-kaki-ha,#mapScenery .sc-kaki.bare .sc-kaki-ha{display:none}' +
    '#mapScenery .sc-crown{opacity:.95}#mapScenery .sc-fallen{display:none}' +
    '#mapScenery .sc-momiji .sc-crown{fill:#6f8a4e}#mapScenery .sc-momiji.mebuki .sc-crown{fill:#b77a5c;opacity:.6}#mapScenery .sc-momiji.wakaba .sc-crown{fill:#a3c06a}' +
    '#mapScenery .sc-momiji.koyo .sc-crown{fill:#c4472f}#mapScenery .sc-momiji.chiri .sc-crown{fill:#b5442e;opacity:.45}#mapScenery .sc-momiji.chiri .sc-fallen{display:inline;fill:#b5442e}' +
    '#mapScenery .sc-sakura .sc-crown{fill:#738c50}#mapScenery .sc-sakura.hana .sc-crown{fill:#f1d9d8}#mapScenery .sc-sakura.hazakura .sc-crown{fill:#b9c98c}' +
    '#mapScenery .sc-sakura.koyo .sc-crown{fill:#c98a45}#mapScenery .sc-sakura.hana .sc-fallen{display:inline;fill:#f4e2e0}' +
    '#mapScenery .sc-momiji.bare .sc-crown,#mapScenery .sc-sakura.bare .sc-crown{display:none}' +
    '#mapScenery .sc-blade{stroke:#6f8f52}#mapScenery .sc-susuki.kare .sc-blade{stroke:#c2ab7c}#mapScenery .sc-susuki.mebae .sc-blade{stroke:#93b062}' +
    '#mapScenery .sc-susuki:not(.ho) .sc-ho{display:none}#mapScenery .sc-susuki.kare .sc-ho{display:inline;stroke:#d8c9a6}#mapScenery .sc-susuki.mebae .sc-blade{stroke-dasharray:9 40}' +
    '#mapScenery .sc-ukiba{display:none}#mapScenery .sc-ukiba.on{display:inline}#mapScenery .sc-ukiba ellipse{animation:scUkiba 24s linear infinite}' +
    '@keyframes scUkiba{0%{transform:translate(0,0);opacity:0}10%{opacity:1}85%{opacity:1}100%{transform:translate(-46px,20px);opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){#mapScenery .sc-ukiba ellipse{animation:none}}' +
    '#mapScenerySky .sc-kemuri{transform-box:fill-box;transform-origin:50% 100%;animation:scKemuri 6s ease-in-out infinite}' +
    '@keyframes scKemuri{0%,100%{transform:translate(0,0) scale(1,1);opacity:.9}50%{transform:translate(4px,-3px) scale(1.05,1.04);opacity:.7}}' +
    '#mapScenerySky .sc-kari{animation:scKari 240s linear infinite}' +
    '@keyframes scKari{0%{transform:translate(1500px,96px);opacity:0}4%{opacity:.75}46%{opacity:.75}50%{transform:translate(-120px,60px);opacity:0}100%{transform:translate(-120px,60px);opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){#mapScenerySky .sc-kemuri{animation:none}#mapScenerySky .sc-kari{animation:none;transform:translate(980px,80px);opacity:.7}}' +
    '</style>');

  const hata = ground.querySelector('.sc-hatake'), kakiG = ground.querySelector('.sc-kaki'), susukiG = ground.querySelector('.sc-susuki');
  const trees = [...ground.querySelectorAll('.sc-momiji, .sc-sakura')], ukibaG = ground.querySelector('.sc-ukiba');
  const smoke = sky.querySelector('.sc-kemuri'), geese = sky.querySelector('.sc-kari');
  let lastDate = '';
  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    if (g.date !== lastDate) {
      lastDate = g.date;
      hata.setAttribute('class', 'sc-hatake ' + hatake(g.date));
      kakiG.setAttribute('class', 'sc-kaki ' + kaki(g.date));
      susukiG.setAttribute('class', 'sc-susuki ' + susuki(g.date));
      ukibaG.setAttribute('class', 'sc-ukiba' + (['koyo', 'chiri'].includes(momiji(g.date)) ? ' on' : ''));
      for (const t of trees) { const kind = t.classList.contains('sc-momiji') ? 'momiji' : 'sakura'; t.setAttribute('class', 'sc-' + kind + ' ' + calc[kind](g.date)); }
    }
    // the same fire the 炉端 close-up shows (map-light.js rohi): smoke only while someone tends it
    let fire = 0;
    try { fire = window.SanjoMapLight.rohi(g, window.SanjoMountainModel.cast(s, g)).fire; } catch (e) {}
    smoke.style.display = fire ? '' : 'none';
    geese.style.display = kari(g) ? '' : 'none';
  };
  window.SanjoMapScenery = { ...calc };
})(globalThis);
