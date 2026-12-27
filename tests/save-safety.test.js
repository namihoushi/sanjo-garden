// 运行：node tests/save-safety.test.js
// 在 Node 里加载 index.html 的脚本（DOM 用桩函数），检查存档保护、十九夜和夜间去重。
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>')).split('// ---- end A+ ----')[0];
const Env = require('../env.js');
let checks = 0, fails = 0;
const ok = (cond, label) => { checks++; if (!cond) fails++; console.log((cond ? '  ok ' : '  NG ') + label); };

function boot({ store = {}, failBackup = false, realLife = false } = {}) {
  const attrs = {};
  const el = id => new Proxy({ id, style: {}, classList: { add() {}, remove() {} }, children: [], setAttribute(k, v) { attrs[id + '.' + k] = v }, getAttribute(k) { return attrs[id + '.' + k] ?? '1' }, replaceChildren() {}, append() {}, addEventListener() {}, getBoundingClientRect() { return {} } }, { get: (t, k) => k in t ? t[k] : '', set: (t, k, v) => (t[k] = v, true) });
  const ctx = {
    document: { getElementById: el, createElement: () => el('x'), addEventListener() {}, querySelectorAll: () => [], querySelector: () => null },
    window: { addEventListener() {} },
    navigator: {},
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { if (failBackup && k.startsWith('sanjo-life-backup')) throw Error('quota'); store[k] = v }, removeItem: k => { delete store[k] } },
    confirm: () => true, setTimeout, setInterval: () => 0, clearInterval() {}, Env, ...(realLife ? {SanjoLife:require('../life.js')} : {})
  };
  const fn = new Function(...Object.keys(ctx), script + '\n;startLeadership();return {get s(){return s}, advance, settleTime, loadSnapshot, lunarDay, garden, simMs, DAY, get isLeader(){return isLeader}, get readOnly(){return readOnly}, save};');
  const api = fn(...Object.values(ctx));
  api.attrs = attrs; api.store = store;
  return api;
}
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  console.log('1. 旧存档：取得主标签页之后才备份，然后迁移到现实时间');
  {
    const old = JSON.stringify({ day: 7, t: 100, items: { 河石: { icon: '🪨', n: 2 } }, log: ['旧记录'], away: {}, diaries: [{ day: 6, author: '直义', title: '山居杂记', body: '旧日记' }], last: Date.now() - 3600e3 });
    const g = boot({ store: { 'sanjo-life-v2': old } });
    ok(!g.isLeader && g.store['sanjo-life-v2'] === old, '取得锁之前：存档原封不动');
    await wait(400);
    ok(g.isLeader, '300ms 确认之后成为主标签页');
    ok(g.store['sanjo-life-backup-v1'] === old, '原始存档被完整备份到 sanjo-life-backup-v1');
    const saved = JSON.parse(g.store['sanjo-life-v2']);
    ok(saved.version === 3, '保存的存档带 version: 3');
    ok(saved.items['河石'] && saved.items['河石'].n === 2, '旧物件原样保留（河石 ×2）');
    ok(saved.diaries.some(d => d.body === '旧日记' && d.legacy), '旧日记原样保留，并标记为「旧日」');
    ok(saved.legacy && saved.legacy.day === 7, '旧的游戏日历冻结在 legacy 里（第 7 日）');
    const now = Date.now(), sim = saved.epoch + (saved.day - 1) * 864e5 + saved.t * 1000;
    ok(saved.day === 1 && Math.abs(sim - now) < 5000, '新日历从今天开始，与现实时间对齐（误差 ' + Math.abs(sim - now) + 'ms）');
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
  console.log('4b. 真实离线写入、恢复与租约交接');
  {
    const now = Date.now();
    const prior = now - 41*86400000;
    const epoch = Math.floor((prior+9*3600000)/86400000)*86400000-9*3600000;
    const old = {version:3,day:1,t:Math.floor((prior-epoch)/1000),epoch,last:prior,items:{河石:{icon:'x',n:2}},
      log:['旧记录'], away:{}, diaries:[{day:1,author:'直义',title:'旧日',body:'旧日记'}],
      memories:{河石:{first:null}},chronicle:[{text:'旧回忆',kind:'say'}]};
    const store = {'sanjo-life-v2':JSON.stringify(old),'sanjo-life-backup-v1':'OLDER BACKUP'};
    const a = boot({store,realLife:true});
    const b = boot({store,realLife:true});
    await wait(800);
    const saved = JSON.parse(store['sanjo-life-v2']);
    ok(a.isLeader && !b.isLeader,'两个标签页只有已确认租约可补算');
    ok(Math.abs(a.simMs()-Date.now())<5000 && saved.day===42,'41 天后的返回仍与现实同步');
    ok(saved.livingHistory.cursor>=Math.floor(now/900000) && saved.livingHistory.milestones.length>0,'存档含实际推进的时段与事件');
    ok(saved.items.河石.n===2 && saved.chronicle[0].text==='旧回忆' && saved.diaries[0].body==='旧日记' &&
       saved.memories.河石.first===null && store['sanjo-life-backup-v1']==='OLDER BACKUP','物品、旧回忆、日记与备份保留');
    const history = JSON.stringify(saved.livingHistory);
    ok(!a.settleTime(prior) && JSON.stringify(a.s.livingHistory)===history,'系统时间回退不会重复结算');
    delete store['sanjo-garden-leader'];
    const c = boot({store,realLife:true});
    await wait(400);
    a.s.items.河石.n=1;a.save();
    ok(c.isLeader && !a.isLeader && JSON.parse(store['sanjo-life-v2']).items.河石.n===2,'leader 交接后旧页无法覆盖存档');
    ok(JSON.stringify(JSON.parse(store['sanjo-life-v2']).livingHistory)===history,'接手重载没有重复推进');
  }
  console.log('4c. 导入的快照整体替换跟随页内存');
  {
    const a = boot();
    a.s.livingHistory={cursor:1234};
    a.s.chronicle=[{text:'另一份存档的回忆'}];
    a.loadSnapshot(JSON.stringify({version:3,day:2,t:0,items:{},away:{},log:['导入存档']}));
    ok(!a.s.livingHistory && !a.s.chronicle && a.s.log[0]==='导入存档','旧页字段不会混入导入存档');
  }
  console.log('5. 十九夜：每个旧历十九日必定发生；被其他长剧情占住时排在后面；月亮真的升起才说「出ましたよ」');
  {
    const g = boot({ store: {} }); await wait(400);
    const days = 1000, start = g.simMs();
    let expected = 0;
    for (let d = 0; d <= days; d++) { const l = Env.lunarDate(start + d * 864e5); if (l && l.day === 19) expected++; }
    let started = 0, later = 0, early = 0;
    for (let i = 0; i < g.DAY * days; i += 900) {
      const h = g.s.t / g.DAY * 24;
      if (g.lunarDay() === 19 && h > 16.5 && h < 17 && !g.s.story) g.s.story = { title: '哥哥的字', index: 0 };
      const had = g.s.storySeen['十九夜'], wasPart = g.s.story && g.s.story.title === '十九夜' ? g.s.story.index : -1;
      g.advance(900);
      if (g.s.storySeen['十九夜'] !== had) { started++; if (g.s.t / g.DAY * 24 >= 18 ) later++; }
      if (wasPart === 2 && !g.s.story) { const gg = g.garden(); if (gg.weather.kind === 'clear' && gg.moon.alt <= 0) early++; }
    }
    ok(Math.abs(started - expected) <= 1, `约 ${days} 天里旧历十九日有 ${expected} 个，十九夜发生 ${started} 次`);
    ok(later === started, `每次都在 18 点之后开始（${later}/${started}），没有漏掉`);
    ok(early === 0, `晴天时「出ましたよ」都发生在月出之后（提前 ${early} 次）`);
  }
  console.log('6. 离线 25 天的一次性补算：十九夜恰好一次');
  // 起点固定在两个不是旧历十九日的白天（Claude，2026-12-27）。原来用现实时刻作起点，
  // 若恰好是旧历十九日的深夜（例如 JST 23:50），当晚的十九夜已赶不上，却仍被数进「应有」里，测试随现实时刻偶发失败。
  for (const start of ['2027-01-05T10:00:00+09:00', '2027-03-02T15:00:00+09:00']) {
    const RealDate = Date, off = RealDate.parse(start) - RealDate.now();
    global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [RealDate.now() + off])) } static now() { return RealDate.now() + off } };
    try {
    const g = boot({ store: {} }); await wait(400);
    let starts = 0;
    g.advance(25 * g.DAY);
    let expected = 0; const t0 = g.simMs() - 25 * 864e5;
    for (let d = 0; d <= 25; d++) { const l = Env.lunarDate(t0 + d * 864e5); if (l && l.day === 19) expected++; }
    const diaries = g.s.diaries.filter(d => d.title === '十九夜').length / 2;
    ok(Env.lunarDate(t0).day !== 19 && expected >= 1 && diaries === expected, `${start.slice(0, 10)} 起 25 天里旧历十九日 ${expected} 个，十九夜日记 ${diaries} 组`);
    } finally { global.Date = RealDate; }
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
