// 运行：node tests/snow-climate.test.js
// 降雪按月份分配（镰仓一带）：12 月少，1、2 月多，3 月上旬还有なごり雪；
// 降水日本身不变；回忆里显示的天气始终是当天记录下来的天气，不随规则重算。
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const Env = require('../env.js');
const JST = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h - 9);
let checks = 0, fails = 0;
function check(ok, label) { checks++; if (!ok) fails++; console.log((ok ? '  ok ' : '  NG ') + label); }

console.log('1. 2026–2035 十年统计');
const snow = {}, wet = {}, earlyMarchSnow = [], lateMarchSnow = [];
let outside = 0;
for (let t = JST(2026, 1, 1, 12); t < JST(2036, 1, 1, 12); t += 864e5) {
  const p = Env._internal.localParts(t), k = Env._internal.weather(t).kind;
  if (k === 'snow' || k === 'rain') wet[p.m] = (wet[p.m] || 0) + 1;
  if (k !== 'snow') continue;
  snow[p.m] = (snow[p.m] || 0) + 1;
  if (p.m === 3) (p.d <= 10 ? earlyMarchSnow : lateMarchSnow).push(Env._internal.dateKey(t));
  if (p.m >= 4 && p.m <= 11) outside++;
}
const per = m => ((snow[m] || 0) / 10).toFixed(1);
console.log('  雪日／年：12月', per(12), ' 1月', per(1), ' 2月', per(2), ' 3月', per(3));
check(outside === 0, '4–11 月没有雪');
check(lateMarchSnow.length === 0, '3 月 11 日以后没有雪');
check(earlyMarchSnow.length > 0, '3 月上旬十年里有なごり雪（' + earlyMarchSnow.length + ' 天）');
check((snow[12] || 0) < (snow[1] || 0) && (snow[1] || 0) <= (snow[2] || 0), '雪日：12 月 < 1 月 ≤ 2 月');

console.log('2. 降水日不变（雨雪合计和旧规则一致）');
// 旧规则：a < RAIN[m] 即降水；这里只改了「雨还是雪」，所以每月降水日数应与重放旧规则相同
{
  const RAIN = [.12, .15, .25, .28, .28, .50, .35, .25, .38, .30, .22, .12];
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let same = true, changedKinds = 0;
  for (let t = JST(2026, 1, 1, 12); t < JST(2036, 1, 1, 12); t += 864e5) {
    const p = Env._internal.localParts(t), key = Env._internal.dateKey(t), r = rng(hash('sanjo-weather:' + key));
    const a = r(), b = r(), oldWet = a < RAIN[p.m - 1];
    const oldKind = oldWet ? ((p.m === 12 || p.m <= 2) && b < .45 ? 'snow' : 'rain') : null;
    const k = Env._internal.weather(t).kind, nowWet = k === 'rain' || k === 'snow';
    if (oldWet !== nowWet) same = false;
    if (oldWet && oldKind !== k) changedKinds++;
    if (!oldWet && Env._internal.weather(t).kind !== (a < RAIN[p.m - 1] + [.20, .22, .28, .28, .28, .25, .25, .22, .25, .25, .22, .20][p.m - 1] ? 'cloudy' : 'clear')) same = false;
  }
  check(same, '晴／阴／降水的日子与旧规则逐日一致');
  console.log('  十年里雨雪互换的天数：' + changedKinds);
}

console.log('3. 回忆用的是记录下来的天气');
{
  // 用桩函数加载 memory.js：先在「旧天气」下记一笔雪，再换成雨，回忆仍是雪
  let today = { date: '2026-12-20', lunar: { month: 11, day: 12, year: 2026 }, weather: { kind: 'snow' }, season: { sekki: '大雪' } };
  const ctx = { s: { items: {}, day: 3 }, Env, window: { Env }, console };
  ctx.garden = () => today; ctx.paint = () => {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'memory.js'), 'utf8') + '\n;this.__paint = paint;', ctx);
  ctx.__paint();
  const rec = ctx.s.chronicle.find(m => m.kind === 'weather' && m.date === '2026-12-20');
  check(rec && rec.text === 'snow', '当天记录为雪');
  // 一年后同一旧历日，规则变了、Env 现在会说那天是雨；回忆不重算
  today = { date: '2027-12-09', lunar: { month: 11, day: 12, year: 2027 }, weather: { kind: 'rain' }, season: { sekki: '大雪' } };
  const api = ctx.window.SanjoMemory;
  const ago = api && api.yearAgo ? api.yearAgo('weather') : [];
  check(ago.length === 1 && ago[0].text === 'snow', '一年后 yearAgo 仍返回记录的雪');
}

console.log(`\n${checks - fails}/${checks} 通过`);
process.exit(fails ? 1 : 0);
