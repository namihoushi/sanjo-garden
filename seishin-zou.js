// 书匣《生辰之贈》（Claude，2026-12-13）：把 content/seishin-zou.js 的四件赠礼排成色紙，放进书匣；
// 溪边近看「漱玉」时，说明下面多一个「漱玉 · 山中赠答」按钮，打开书匣并翻到这里（总监 00:53「接入漱玉赠答入口」）。
// 只读：没有状态、不写存档、不解锁、无奖励，日常生活不受影响。
(() => {
  const Z = window.SanjoSeishinZou, box = document.getElementById('gardenCollection');
  if (!Z || !box) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const vol = el('details', 'seishin-zou'); vol.id = 'seishinZou';
  vol.append(el('summary', null, '漱玉赠答　' + Z.title));
  vol.append(el('p', 'sz-intro', Z.intro));
  const grid = el('div', 'sz-grid');
  for (const it of Z.items) {
    const f = el('figure', 'sz-item'); f.dataset.id = it.id;
    const img = el('img'); img.src = it.img; img.alt = it.title; img.width = 120; img.height = 135;
    img.loading = 'lazy'; img.decoding = 'async'; f.append(img);
    const cap = el('figcaption');
    const name = el('b', null, it.title);
    if (it.ja && it.ja !== it.title) name.append(el('span', 'sz-ja', '（' + it.ja + '）'));
    cap.append(name, el('span', 'sz-from', it.from), el('q', null, it.note), el('small', null, it.about));
    f.append(cap); grid.append(f);
  }
  vol.append(grid);
  document.head.insertAdjacentHTML('beforeend', '<style id="seishinZouStyle">' +
    '#seishinZou{margin:14px 0 4px;padding:10px 14px;background:#f6efdc;border:1px solid #c9b384;border-radius:3px}' +
    '#seishinZou>summary{font-weight:600;letter-spacing:.2em;color:#4a3a2a}' +
    '#seishinZou .sz-intro{margin:8px 0 4px;color:#7a6b56;font-size:13px}' +
    '#seishinZou .sz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px 18px;margin-top:8px}' +
    '#seishinZou .sz-item{display:flex;gap:12px;align-items:flex-start;margin:0}' +
    '#seishinZou .sz-item img{width:120px;height:auto;flex:0 0 auto;box-shadow:0 4px 12px -6px #3d3831}' +
    '#seishinZou figcaption{display:flex;flex-direction:column;gap:4px;font-size:14px;line-height:1.6;color:#3a2f24}' +
    '#seishinZou .sz-ja,#seishinZou .sz-from{color:#9a8a6c;font-size:12px;font-weight:400}' +
    '#seishinZou figcaption q{font-size:15px}#seishinZou small{color:#7a6b56}' +
    '</style>');
  box.append(vol);
  const open = () => { box.open = true; vol.open = true; vol.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  // 漱玉的入口：和「漱玉 · 书信（实验）」并列，书信那边不动
  addEventListener('sanjo-inspect', e => {
    if (e.detail?.name !== 'sougyoku') return;
    const note = document.getElementById('inspectionNote');
    if (!note || note.querySelector('.sg-zou')) return;
    const b = el('button', 'sg-zou', '漱玉 · 山中赠答'); b.type = 'button';
    b.style.cssText = 'display:block;margin:6px auto 0;font-size:13px;padding:4px 10px';
    b.addEventListener('click', ev => { ev.stopPropagation(); open(); });
    note.append(b);
  });
  window.SanjoSeishinZouView = { open };
})();
