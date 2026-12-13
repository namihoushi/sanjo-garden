// 书匣《漱玉四季》（Claude，2026-12-13）：溪边漱玉的一年，画成一张横长的四季绘（assets/sougyoku-shiki.svg）。
// 绘卷从右往左看：春（山桜落花）、夏（杜若、青苔、水光）、秋（红叶、猫卧石上）、冬（积雪）。各段之间用金色すやり霞隔开。
// 石上的东西和 sougyoku.js 按日期叠加在石头上的一致（苔色、落花、红叶、雪）。
// 只读：没有状态、不写存档、不解锁、无奖励；说明只写画里画了什么，没有人物台词。
(() => {
  const box = typeof document !== 'undefined' && document.getElementById('gardenCollection');
  const S = {
    title: '漱玉四季',
    img: 'assets/sougyoku-shiki.svg',
    intro: '溪边漱玉的一年。画卷从右往左看：春、夏、秋、冬。',
    seasons: [
      { id: 'haru', name: '春 · 山桜', about: '山桜落花，花瓣停在石上，也顺水漂走。石上的苔是嫩绿。' },
      { id: 'natsu', name: '夏 · 杜若', about: '水边开杜若。苔最青的时候，石面湿着，映出水光。' },
      { id: 'aki', name: '秋 · 紅葉', about: '红叶落在石上，也落进水里。猫在石顶睡着。' },
      { id: 'fuyu', name: '冬 · 雪', about: '石上积了雪，溪水颜色变深，枯枝上也挂着雪。' }
    ]
  };
  window.SanjoSougyokuShiki = S;
  if (!box) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const vol = el('details', 'sougyoku-shiki'); vol.id = 'sougyokuShiki';
  vol.append(el('summary', null, '漱玉四季'));
  vol.append(el('p', 'sk-intro', S.intro));
  const scroll = el('div', 'sk-scroll');
  const img = el('img'); img.src = S.img; img.alt = S.title + '：' + S.seasons.map(s => s.name).join('、');
  img.width = 960; img.height = 300; img.loading = 'lazy'; img.decoding = 'async';
  scroll.append(img); vol.append(scroll);
  const list = el('dl', 'sk-list');
  for (const s of S.seasons) { const d = el('div'); d.dataset.id = s.id; d.append(el('dt', null, s.name), el('dd', null, s.about)); list.append(d); }
  vol.append(list);
  document.head.insertAdjacentHTML('beforeend', '<style id="sougyokuShikiStyle">' +
    '#sougyokuShiki{margin:14px 0 4px;padding:10px 14px;background:#f6efdc;border:1px solid #c9b384;border-radius:3px}' +
    '#sougyokuShiki>summary{font-weight:600;letter-spacing:.2em;color:#4a3a2a}' +
    '#sougyokuShiki .sk-intro{margin:8px 0 6px;color:#7a6b56;font-size:13px}' +
    // a handscroll: on a narrow screen it scrolls sideways, starting from the right (春) as an emaki is read
    '#sougyokuShiki .sk-scroll{overflow-x:auto;direction:rtl;box-shadow:0 4px 12px -6px #3d3831}' +
    '#sougyokuShiki .sk-scroll img{display:block;width:100%;min-width:640px;height:auto}' +
    '#sougyokuShiki .sk-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px 16px;margin:10px 0 0;direction:rtl}' +
    '#sougyokuShiki .sk-list>div{direction:ltr}#sougyokuShiki dt{font-weight:600;color:#3a2f24;font-size:14px}' +
    '#sougyokuShiki dd{margin:2px 0 0;color:#7a6b56;font-size:13px;line-height:1.6}' +
    '</style>');
  // right after 《生辰之贈》 if it is there (both are the 漱玉 books), else at the end of the 书匣
  const after = document.getElementById('seishinZou');
  if (after && after.parentNode === box) after.after(vol); else box.append(vol);
  const open = () => { box.open = true; vol.open = true; vol.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  S.open = open;
})();
