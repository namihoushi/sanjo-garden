// Formats speech lines ("尊氏 · ja / zh" and "尊氏 · ja\nzh") into styled spans without changing
// textContent, so the scripts that compare text (chat-engine) still work. (Claude)
(() => {
  const NAMES = { '尊氏': 'taka', '直義': 'tada', '直义': 'tada' };
  const RE = /^(尊氏|直義|直义) · ([\s\S]*?)( \/ |\n)([\s\S]*)$/;
  function fmt(el) {
    if (!el || el.querySelector('.sp') || el.querySelector('.nar') || el.querySelector('button')) return;
    if (el.id === 'dialog' && /^\s+\S/.test(el.textContent)) { el.textContent = el.textContent.trim(); return; } // narration with an empty first line
    const t = el.textContent, m = t.match(RE);
    if (!m) {
      const k = t.indexOf('\n');
      if (el.id === 'dialog' && k > 0 && !el.querySelector('.nar')) { // narration: ja line, then zh line
        const w = document.createElement('span'); w.className = 'nar';
        const a = document.createElement('span'); a.className = 'nar-ja'; a.textContent = t.slice(0, k);
        const b = document.createElement('span'); b.className = 'nar-zh'; b.textContent = t.slice(k);
        w.append(a, b); el.replaceChildren(w);
      }
      return;
    }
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
    // A presentation-only mirror: never writes to the dialogue box or save.
    const source = d && d.nextElementSibling;
    if (!source) return;
    const subtitle = document.createElement('div');
    subtitle.id = 'sanjoLiveSubtitle';
    subtitle.setAttribute('role', 'status');
    subtitle.style.cssText = 'position:fixed;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:min(88vw,640px);box-sizing:border-box;padding:9px 15px;background:rgba(35,30,25,.88);color:#fff8e8;border-radius:6px;z-index:1000;text-align:center;font-size:15px;line-height:1.55;white-space:pre-line;pointer-events:none;box-shadow:0 2px 12px #0003';
    document.body.append(subtitle);
    function mirror() {
      const m = source.textContent.match(RE);
      let value = m && !source.querySelector('button') ? m[1] + ' · ' + m[2] + '\n' + m[4] : '', shown = source;
      // 长剧情（Claude）：剧情写在 #dialog 里，纯观赏时 #dialog 是隐藏的。兄弟没在闲聊时，把剧情标题和这一段也放进字幕。
      const caption = typeof s !== 'undefined' && s.storyCaption;
      if (!value && !source.textContent.trim() && caption && d.textContent.trim()) { value = '【' + caption + '】\n' + d.textContent.trim(); shown = d; }
      if (subtitle.textContent !== value) subtitle.textContent = value;
      const rect = shown.getBoundingClientRect();
      const watching = document.body.classList.contains('map-watch') || document.body.classList.contains('watching-garden');
      const visible = rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight && getComputedStyle(shown).visibility !== 'hidden';
      subtitle.hidden = !value || (!watching && visible);
    }
    new MutationObserver(mirror).observe(source,{childList:true,characterData:true,subtree:true});
    new MutationObserver(mirror).observe(d,{childList:true,characterData:true,subtree:true});
    new MutationObserver(mirror).observe(document.body,{attributes:true,attributeFilter:['class']});
    window.addEventListener('scroll',mirror,{passive:true});
    window.addEventListener('resize',mirror);
    if (window.IntersectionObserver) new IntersectionObserver(mirror,{threshold:[0,1]}).observe(source);
    mirror();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : setTimeout(init, 0);
})();
