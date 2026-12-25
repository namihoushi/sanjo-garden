// 画面と文字の整理 (Claude): remove leftover duplicates from the old drawing, calmer night light,
// fewer lines of small text, and a 日本語 / 中文 / 両方 switch. Ids and game logic unchanged.
(() => {
  const ns = 'http://www.w3.org/2000/svg', stage = document.querySelector('main > svg');
  if (!stage || typeof paint !== 'function') return;

  // ---- 2. duplicates from the old drawing ----
  const oldCups = stage.querySelector('g[fill="#71836d"]'); // the scene art has its own tea things
  const flowers = document.getElementById('flowers');          // old dot-flowers: keep tappable, invisible
  const jizo = document.getElementById('jizo'), bell = document.getElementById('bellShape');
  function tidy() {
    const art = !!stage.dataset.scene, scene = stage.dataset.scene;
    // a hanging scroll belongs on a wall, not on a paper shoji: show the 地蔵画 in the study only
    if (jizo && art) {
      const study = scene === 'study' && !s.livingHistory?.traces?.jizo;
      jizo.style.display = study ? '' : 'none';
      jizo.style.visibility = study ? 'visible' : '';
      jizo.setAttribute('transform', study ? 'translate(400 -40)' : '');
    }
    // 風鈴: summer and residual heat, using the same boundary as the ambient row.
    if (bell && art) {
      let summer = false; try { const info = garden().season; summer = typeof windChimeSeason === 'function' ? windChimeSeason(info) : info.name === '夏'; } catch (e) {}
      bell.style.display = scene === 'veranda' && summer ? '' : 'none';
    }
    if (oldCups) oldCups.style.display = art ? 'none' : '';
    if (flowers) flowers.style.opacity = art ? '0' : '';
  }

  // ---- 5. night: a graded, multiplied dusk instead of one flat navy sheet; warm spill from the shoji ----
  let defs = stage.querySelector('defs');
  if (!defs) { defs = document.createElementNS(ns, 'defs'); stage.prepend(defs); }
  defs.insertAdjacentHTML('beforeend',
    '<linearGradient id="nightGrad" x2="0" y2="1"><stop stop-color="#141d33"/><stop offset=".55" stop-color="#2b3550"/><stop offset="1" stop-color="#4b4a5a"/></linearGradient>' +
    '<radialGradient id="spillGrad"><stop stop-color="#ffcf86" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf86" stop-opacity="0"/></radialGradient>');
  const shade = document.getElementById('shade');
  if (shade) { shade.setAttribute('fill', 'url(#nightGrad)'); shade.style.mixBlendMode = 'multiply'; }
  const spill = document.createElementNS(ns, 'ellipse');
  Object.entries({ cx: 300, cy: 380, rx: 300, ry: 130, fill: 'url(#spillGrad)', 'pointer-events': 'none', opacity: 0 }).forEach(([k, v]) => spill.setAttribute(k, v));
  spill.style.mixBlendMode = 'screen';
  if (shade) shade.after(spill);

  // ---- 4. language ----
  const LKEY = 'sanjo-lang', LABEL = { both: '日本語＋中文', ja: '日本語', zh: '中文' };
  let lang = 'both'; try { lang = localStorage.getItem(LKEY) || 'both'; } catch (e) {}
  function applyLang() { document.body.classList.remove('lang-ja', 'lang-zh'); if (lang !== 'both') document.body.classList.add('lang-' + lang); }
  const lbtn = document.createElement('button'); lbtn.id = 'langToggle';
  function lLabel() { lbtn.textContent = '文 ' + LABEL[lang]; }
  lbtn.onclick = e => { e.stopPropagation(); lang = lang === 'both' ? 'ja' : lang === 'ja' ? 'zh' : 'both'; try { localStorage.setItem(LKEY, lang); } catch (err) {} applyLang(); lLabel(); };
  applyLang(); lLabel();

  // ---- 3. fewer lines: one toolbar row at the bottom; hint only for the first few visits ----
  const bar = document.createElement('div'); bar.id = 'toolbar'; bar.append(lbtn);
  function assemble() { // after every script has run (ambient.js adds its button later)
    const amb = document.getElementById('ambientToggle'), sm = document.querySelector('main > small:last-of-type');
    if (amb && amb.parentNode && amb.parentNode !== bar) { amb.parentNode.replaceWith(bar); bar.append(amb); }
    else if (!bar.isConnected && sm) sm.after(bar);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', assemble) : setTimeout(assemble, 0);
  const foot = document.querySelector('main > small:last-of-type');
  if (foot && foot.id !== 'time') foot.textContent = '无任务 · 无惩罚 · 不在时，他们也照常过日子';
  let visits = 0; try { visits = +localStorage.getItem('sanjo-visits') || 0; localStorage.setItem('sanjo-visits', visits + 1); } catch (e) {}
  const HINT = /^轻触小院里的物件/;

  const prev = paint;
  paint = function () {
    prev();
    tidy();
    const g = typeof garden === 'function' ? garden() : null;
    if (g) {
      // top line: date · 旧暦 · 節気 · period · weather (· festival). The season name is implied by the 節気.
      const t = document.getElementById('time');
      if (t) t.textContent = t.textContent.replace(' · ' + g.season.name + ' · ', ' · ');
      // under the picture: 山居 day · 七十二候 · 月齢
      const ls = document.getElementById('lifeStatus');
      const age = '月齢 ' + Math.round(g.moon.age);
      if (ls && !ls.textContent.includes('月齢')) ls.textContent += ' · ' + age;
      const n = document.getElementById('gardenNote');
      if (n && HINT.test(n.textContent)) n.textContent = visits < 3 ? '轻触院子里的东西，看看它们的故事。' : '';
      const dark = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8)), scene = stage.dataset.scene;
      spill.setAttribute('opacity', (scene === 'veranda' ? dark * .9 : 0).toFixed(3));
    }
  };
})();
