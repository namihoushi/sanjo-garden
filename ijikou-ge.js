// 『山居異事考』下巻 in the 书匣 (Claude, 2026-12-12). Reads content/ijikou-ge.js and lays it out as a small bound
// volume: the preface, three sections of tales (each a <details> to open and read), and the 蔵品 with its portrait.
// Read-only: no state, no save, no unlocking, nothing in daily life changes.
(() => {
  const B = window.SanjoIjikouGe, box = document.getElementById('gardenCollection');
  if (!B || !box) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const vol = el('details', 'ijikou-ge'); vol.id = 'ijikouGe';
  vol.append(el('summary', null, '山居異事考　下巻・人工知能篇'));
  const pre = el('div', 'ig-preface');
  for (const line of B.preface) pre.append(el('p', null, line));
  vol.append(pre);
  for (const sec of B.sections) {
    vol.append(el('h4', 'ig-section', sec.title));
    for (const t of sec.tales) {
      const d = el('details', 'ig-tale'); d.dataset.id = t.id;
      d.append(el('summary', null, t.title));
      for (const [who, a, b] of t.lines) {
        if (!who) { d.append(el('p', 'ig-narr', a)); continue; }
        const p = el('p', 'ig-line');
        p.append(el('span', 'ig-who', who), el('span', 'ig-ja', a), el('span', 'ig-zh', b));
        d.append(p);
      }
      d.append(el('p', 'ig-fact', '对照：' + t.fact));
      vol.append(d);
    }
  }
  vol.append(el('h4', 'ig-section', '蔵品'));
  for (const tr of B.treasures) {
    const f = el('figure', 'ig-treasure'); f.dataset.id = tr.id;
    // each piece names its own painting (tr.img, Claude's art). gofuman.svg is the rejected 慧源 of 2026-12-12 (7e618f0)
    // mounted as a 掛幅 (300×540); the others are 色紙 (240×270). figures.js, the formal figures, are not touched.
    const src = tr.img || 'assets/gofuman.svg', tall = /gofuman/.test(src);
    const img = el('img'); img.src = src; img.alt = tr.title; img.width = 120; img.height = tall ? 216 : 135;
    img.loading = 'lazy'; img.decoding = 'async'; f.append(img);
    const cap = el('figcaption');
    cap.append(el('b', null, tr.title), el('span', 'ig-from', tr.from), el('q', null, tr.note), el('span', 'ig-signed', '——' + tr.signed), el('small', null, tr.about));
    f.append(cap);
    vol.append(f);
  }
  document.head.insertAdjacentHTML('beforeend', '<style id="ijikouGeStyle">' +
    '#ijikouGe{margin:14px 0 4px;padding:10px 14px;background:#f6efdc;border:1px solid #c9b384;border-radius:3px}' +
    '#ijikouGe>summary{font-weight:600;letter-spacing:.2em;color:#4a3a2a}' +
    '#ijikouGe .ig-preface{margin:10px 0 6px;padding:8px 12px;border-left:3px solid #b0432c;color:#4a3a2a;font-size:14px;line-height:1.8}' +
    '#ijikouGe .ig-preface p{margin:0}' +
    '#ijikouGe .ig-section{margin:16px 0 6px;font-size:14px;letter-spacing:.3em;color:#7a5a32;border-bottom:1px solid #d9c9a0;padding-bottom:3px}' +
    '#ijikouGe .ig-tale{margin:2px 0;padding:4px 0}#ijikouGe .ig-tale>summary{font-size:14px;color:#3a2f24}' +
    '#ijikouGe .ig-tale p{margin:6px 0 6px 1.2em;font-size:14px;line-height:1.75}' +
    '#ijikouGe .ig-line{display:grid;grid-template-columns:3.2em 1fr;column-gap:8px}' +
    '#ijikouGe .ig-who{grid-row:1/3;color:#7a5a32;letter-spacing:.1em}#ijikouGe .ig-ja{color:#2a211a}#ijikouGe .ig-zh{color:#7a6b56;font-size:13px}' +
    '#ijikouGe .ig-narr{color:#4a3a2a}#ijikouGe .ig-fact{color:#9a8a6c;font-size:12px!important}' +
    '#ijikouGe .ig-treasure{display:flex;gap:14px;align-items:flex-start;margin:8px 0 4px}' +
    '#ijikouGe .ig-treasure img{width:120px;height:auto;flex:0 0 auto;box-shadow:0 4px 12px -6px #3d3831}' +
    '#ijikouGe figcaption{display:flex;flex-direction:column;gap:4px;font-size:14px;line-height:1.6;color:#3a2f24}' +
    '#ijikouGe figcaption q{font-size:16px}#ijikouGe .ig-from,#ijikouGe .ig-signed{color:#9a8a6c;font-size:12px}#ijikouGe small{color:#7a6b56}' +
    '</style>');
  box.append(vol);
})();
