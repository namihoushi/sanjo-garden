// Daily save archive (Claude).
// Keeps one snapshot per real day (JST) of the exact saved JSON in IndexedDB, last 30 days,
// and asks the browser to keep this site's storage persistent. It never writes the live save:
// restoring means downloading a snapshot and using the existing 导入存档 (which asks first).
(() => {
  if (!window.indexedDB) return;
  const DB = 'sanjo-archive', STORE = 'daily', KEEP = 30, SAVE_KEY = 'sanjo-life-v2';
  let dbp = null, lastWrite = 0;
  function db() {
    if (!dbp) dbp = new Promise((ok, no) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((ok, no) => {
      const t = d.transaction(STORE, mode), st = t.objectStore(STORE), out = fn(st);
      t.oncomplete = () => ok(out && out.result); t.onerror = () => no(t.error);
    }));
  }
  function today() { try { return garden().date; } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function archive(force) {
    try { if (typeof isLeader !== 'undefined' && (!isLeader || readOnly)) return; } catch (e) { return; }
    const now = Date.now();
    if (!force && now - lastWrite < 60e3) return;
    lastWrite = now;
    let raw; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return; }
    if (!raw) return;
    const key = today();
    tx('readwrite', st => { st.put({ at: now, raw }, key); return st.getAllKeys(); })
      .then(keys => { keys = (keys || []).sort(); if (keys.length > KEEP) return tx('readwrite', st => { for (const k of keys.slice(0, keys.length - KEEP)) st.delete(k); }); })
      .then(refreshList).catch(() => {});
  }
  const prevSave = save;
  save = function () { const r = prevSave.apply(this, arguments); archive(false); return r; };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // UI inside the 存档备份与搬家 panel
  const panel = document.getElementById('exportSave') && document.getElementById('exportSave').parentNode;
  const p = document.createElement('p'), sel = document.createElement('select'), btn = document.createElement('button');
  sel.id = 'archiveDay'; sel.style.cssText = 'font:inherit;padding:8px;margin-right:6px';
  btn.id = 'archiveDownload'; btn.textContent = '下载这一天的自动存档';
  p.append('每日自动存档（本机，保留 30 天）：', document.createElement('br'), sel, btn);
  if (panel) panel.append(p);
  function refreshList() {
    return tx('readonly', st => st.getAllKeys()).then(keys => {
      keys = (keys || []).sort().reverse();
      sel.replaceChildren(...keys.map(k => { const o = document.createElement('option'); o.value = o.textContent = k; return o; }));
      btn.disabled = !keys.length;
    }).catch(() => {});
  }
  btn.onclick = () => {
    const k = sel.value; if (!k) return;
    tx('readonly', st => st.get(k)).then(v => {
      if (!v) return;
      const blob = new Blob([JSON.stringify({ format: 'sanjo-life-v2', state: JSON.parse(v.raw) }, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'sanjo-archive-' + k + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
      const st = document.getElementById('saveStatus'); if (st) st.textContent = '已下载 ' + k + ' 的存档；需要恢复时用「导入存档」。';
    }).catch(() => {});
  };
  refreshList();
  setTimeout(() => archive(true), 3000);
  window.SanjoArchive = { archive, refreshList, keys: () => tx('readonly', st => st.getAllKeys()) };
})();
