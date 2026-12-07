// 运行：node tests/save-safety.test.js
// 在 Node 里加载 index.html 的脚本（DOM 用桩函数），检查存档保护、十九夜和夜间去重。
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>')).split('// ---- end Claude patch ----')[0];
let checks = 0, fails = 0;
const ok = (cond, label) => { checks++; if (!cond) fails++; console.log((cond ? '  ok ' : '  NG ') + label); };

function boot({ store = {}, failBackup = false } = {}) {
  const attrs = {};
  const el = id => new Proxy({ id, style: {}, classList: { add() {}, remove() {} }, children: [], setAttribute(k, v) { attrs[id + '.' + k] = v }, getAttribute(k) { return attrs[id + '.' + k] ?? '1' }, replaceChildren() {}, append() {}, addEventListener() {}, getBoundingClientRect() { return {} } }, { get: (t, k) => k in t ? t[k] : '', set: (t, k, v) => (t[k] = v, true) });
  const ctx = {
    document: { getElementById: el, createElement: () => el('x'), addEventListener() {} },
    window: { addEventListener() {} },
    navigator: {},
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { if (failBackup && k.startsWith('sanjo-life-backup')) throw Error('quota'); store[k] = v }, removeItem: k => { delete store[k] } },
    confirm: () => true, setTimeout, setInterval: () => 0, clearInterval() {}
  };
  const fn = new Function(...Object.keys(ctx), script + '\n;return {get s(){return s}, advance, lunarDay, DAY, get isLeader(){return isLeader}, get readOnly(){return readOnly}, save};');
  const api = fn(...Object.values(ctx));
  api.attrs = attrs; api.store = store;
  return api;
}
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  console.log('1. 旧存档：取得主标签页之后才备份、加版本、补算、保存');
  {
    const old = JSON.stringify({ day: 7, t: 100, items: { 河石: { icon: '🪨', n: 2 } }, log: ['旧记录'], away: {}, last: Date.now() - 3600e3 });
    const g = boot({ store: { 'sanjo-life-v2': old } });
    ok(!g.isLeader && g.store['sanjo-life-v2'] === old, '取得锁之前：存档原封不动');
    await wait(400);
    ok(g.isLeader, '300ms 确认之后成为主标签页');
    ok(g.store['sanjo-life-backup-v1'] === old, '原始存档被完整备份到 sanjo-life-backup-v1');
    const saved = JSON.parse(g.store['sanjo-life-v2']);
    ok(saved.version === 2, '保存的存档带 version: 2');
    ok(saved.items['河石'] && saved.items['河石'].n >= 2, '旧物件还在（河石 ×' + (saved.items['河石'] || {}).n + '）');
    // 注：旧记录会被原有的 100 条上限挤掉，这是 v2.1 原有的行为，留给 v3 的永久档案解决
    ok(saved.day > 7 && saved.log[0] === '离线期间的小院生活已补记。', '离线一小时被补算（第 7 日 → 第 ' + saved.day + ' 日）');
  }
  console.log('2. 已有备份时不覆盖');
  {
    const g = boot({ store: { 'sanjo-life-v2': JSON.stringify({ day: 3, t: 0, items: {}, log: [], away: {} }), 'sanjo-life-backup-v1': 'EARLIER' } });
    await wait(400);
    ok(g.store['sanjo-life-backup-v1'] === 'EARLIER', '更早的备份保持原样');
  }
  console.log('3. 备份写入失败 → 只读，不改动原存档');
  {
    const old = JSON.stringify({ day: 9, t: 0, items: {}, log: [], away: {}, last: Date.now() - 7200e3 });
    const g = boot({ store: { 'sanjo-life-v2': old }, failBackup: true });
    await wait(400);
    g.save();
    ok(g.readOnly && g.store['sanjo-life-v2'] === old && !g.store['sanjo-life-backup-v1'], '进入只读，原存档一字未改');
  }
  console.log('4. 租约被别人拿走之后，旧的主标签页不再写入');
  {
    const g = boot({ store: {} });
    await wait(400);
    g.store['sanjo-garden-leader'] = JSON.stringify({ id: 'other', ts: Date.now() });
    const before = g.store['sanjo-life-v2'];
    g.s.day = 999; g.save();
    ok(!g.isLeader && g.store['sanjo-life-v2'] === before, '写入前发现租约不是自己的 → 放弃写入，降级为只读');
  }
  console.log('5. 十九夜：每个月必定发生；被其他长剧情占住时排在后面');
  {
    const g = boot({ store: {} }); await wait(400);
    let started = 0, later = 0;
    for (let i = 0; i < g.DAY * 3000; i += 12) {
      const h = g.s.t / g.DAY * 24;
      // 每个十九日 16:48 左右，人为塞进一个别的长剧情，模拟窗口被占
      if (g.lunarDay() === 19 && h > 16.5 && h < 17 && !g.s.story) g.s.story = { title: '哥哥的字', index: 0 };
      const had = g.s.storySeen['十九夜'];
      g.advance(12);
      if (g.s.storySeen['十九夜'] !== had) { started++; if (g.s.t / g.DAY * 24 > 18.1) later++; }
    }
    ok(started === 100, `3000 天 = 100 个月相周期，十九夜发生 ${started} 次`);
    ok(later === 100, `每次都被前面的剧情占住，全部在它结束之后才开始（${later} 次），没有漏掉`);
  }
  console.log('6. 离线 30 天的一次性补算：十九夜恰好一次');
  {
    const g = boot({ store: {} }); await wait(400);
    let starts = 0;
    for (let k = 0; k < 30 * g.DAY; k += 12) { const had = g.s.storySeen['十九夜']; g.advance(12); if (g.s.storySeen['十九夜'] !== had) starts++; }
    ok(starts === 1, '30 天里十九夜开始了 ' + starts + ' 次');
  }
  console.log('7. 「盖好被子」每晚只记一次');
  {
    const g = boot({ store: {} }); await wait(400);
    g.advance(g.DAY * 40);
    const lines = g.s.log.filter(l => l.includes('盖好被子'));
    const nights = lines.map(l => +l.match(/第(\d+)日/)[1] - (l.match(/ · 0[0-4]:/) ? 1 : 0));
    ok(lines.length > 0 && new Set(nights).size === nights.length, `最近 100 条记录里有 ${lines.length} 条盖被子，没有同一晚重复的`);
  }
  console.log(`\n${checks - fails}/${checks} 通过`);
  process.exit(fails ? 1 : 0);
})();
