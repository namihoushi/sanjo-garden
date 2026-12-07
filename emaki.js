// 絵巻 (Claude): すやり霞 in gold framing the picture top and bottom, like a scene in a 14th-century
// handscroll (慕帰絵詞, 1351). Pure decoration: no pointer events, ids untouched.
(() => {
  const ns = 'http://www.w3.org/2000/svg', stage = document.querySelector('main > svg');
  if (!stage) return;
  let defs = stage.querySelector('defs');
  if (!defs) { defs = document.createElementNS(ns, 'defs'); stage.prepend(defs); }
  defs.insertAdjacentHTML('beforeend',
    '<linearGradient id="kinGrad" x2="0" y2="1"><stop stop-color="#e6cf8e"/><stop offset=".5" stop-color="#d2b46a"/><stop offset="1" stop-color="#c3a257"/></linearGradient>' +
    '<filter id="kinGrain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="7"/>' +
    '<feColorMatrix values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .18  0 0 0 .5 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
  // seeded 砂子 (gold dust) so it is the same every visit
  let seed = 19;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function sunago(y0, y1, n) {
    let d = '';
    for (let i = 0; i < n; i++) { const x = rnd() * 800, y = y0 + rnd() * (y1 - y0), r = .6 + rnd() * 1.6; d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`; }
    return d;
  }
  // long flat bands with rounded, stepped ends — the すやり霞 shape
  const TOP = 'M-10 -10H810V22Q806 34 788 34H606Q590 34 584 44Q577 54 560 54H372Q352 54 346 44Q340 34 322 34H120Q98 34 92 26Q86 18 66 18H-10Z';
  const TOP2 = 'M470 62Q470 70 480 70H650Q662 70 662 62Q662 56 652 56H480Q470 56 470 62Z';
  const BOT = 'M-10 440H810V384Q806 376 790 376H640Q624 376 618 386Q612 396 596 396H200Q182 396 176 404Q170 412 154 412H-10Z'; // stays below the brothers
  const BOT2 = 'M640 362Q640 356 650 356H760Q770 356 770 362Q770 368 760 368H650Q640 368 640 362Z';
  const g = document.createElementNS(ns, 'g');
  g.id = 'kasumi'; g.setAttribute('pointer-events', 'none');
  g.innerHTML =
    `<g fill="url(#kinGrad)"><path d="${TOP}"/><path d="${TOP2}" opacity=".9"/><path d="${BOT}"/><path d="${BOT2}" opacity=".9"/></g>` +
    `<g filter="url(#kinGrain)" opacity=".55"><path d="${TOP}" fill="#000"/><path d="${BOT}" fill="#000"/></g>` +
    `<g fill="#f3e2a6" opacity=".7">${sunago(-5, 30, 40)}${sunago(395, 432, 40)}</g>` +
    `<g fill="#b8954a" opacity=".55">${sunago(8, 40, 26)}${sunago(380, 425, 26)}</g>` +
    `<g fill="none" stroke="#a8873f" stroke-width=".8" opacity=".6"><path d="${TOP}"/><path d="${BOT}"/></g>`;
  stage.append(g);

  if (typeof paint === 'function') {
    const prev = paint;
    paint = function () {
      prev();
      let dark = 0;
      try { dark = Math.max(0, Math.min(1, (-garden().sun.alt - 2) / 8)); } catch (e) {}
      g.setAttribute('opacity', (1 - dark * .3).toFixed(3)); // gold dims a little at night, never disappears
    };
  }
})();
