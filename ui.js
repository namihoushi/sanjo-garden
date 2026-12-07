// Formats speech lines ("尊氏 · ja / zh" and "尊氏 · ja\nzh") into styled spans without changing
// textContent, so the scripts that compare text (chat-engine) still work. (Claude)
(() => {
  const NAMES = { '尊氏': 'taka', '直義': 'tada', '直义': 'tada' };
  const RE = /^(尊氏|直義|直义) · ([\s\S]*?)( \/ |\n)([\s\S]*)$/;
  function fmt(el) {
    if (!el || el.querySelector('.sp') || el.querySelector('button')) return;
    if (el.id === 'dialog' && /^\s+\S/.test(el.textContent)) { el.textContent = el.textContent.trim(); return; } // narration with an empty first line
    const t = el.textContent, m = t.match(RE);
    if (!m) return;
    const sp = document.createElement('span'); sp.className = 'sp';
    const mk = (cls, txt) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; return e; };
    sp.append(mk('sp-who ' + NAMES[m[1]], m[1]), mk('sp-sep', ' · '), mk('sp-ja', m[2]), mk('sp-sep', m[3]), mk('sp-zh', m[4]));
    el.replaceChildren(sp);
  }
  function watch(el) {
    if (!el) return;
    new MutationObserver(() => fmt(el)).observe(el, { childList: true, characterData: true, subtree: true });
    fmt(el);
  }
  function init() {
    const d = document.getElementById('dialog');
    watch(d); watch(d && d.nextElementSibling);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : setTimeout(init, 0);
})();
