// 运行：node tests/env.test.js
// 对照数据：国立天文台暦計算室（東京, 2026 年）
const assert = require('assert');
const Env = require('../env.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const fmt = ms => ms == null ? '--:--' : new Date(ms + 9 * 3600e3).toISOString().slice(11, 16);
let fails = 0, checks = 0;
function near(label, got, want, tolMin) {
  checks++;
  const diff = Math.abs(got - want) / 60e3;
  const ok = diff <= tolMin;
  if (!ok) fails++;
  console.log((ok ? '  ok ' : '  NG ') + label + ' 计算 ' + fmt(got) + ' 天文台 ' + fmt(want) + ' 差 ' + diff.toFixed(1) + ' 分');
}

console.log('1. Meeus 例题 47.a（1992-04-12 0h TT）月亮黄经');
{
  const ms = Date.UTC(1992, 3, 12) - 69e3;
  const m = Env._internal.moonEcliptic(ms);
  checks++; const d = Math.abs(m.lambda - 133.167265);
  if (d > 0.02) fails++;
  console.log((d <= 0.02 ? '  ok ' : '  NG ') + 'λ=' + m.lambda.toFixed(4) + '（标准 133.1673，差 ' + d.toFixed(4) + '°）');
}

console.log('2. 2026 年的朔（天文台：日本时）');
const NEW_MOONS = [[1,19,4,52],[2,17,21,1],[3,19,10,23],[4,17,20,52],[5,17,5,1],[6,15,11,54],[7,14,18,44],[8,13,2,37],[9,11,12,27],[10,11,0,50],[11,9,16,2],[12,9,9,52]];
const nms = Env.newMoonsOfYear(2026);
for (const [m, d, h, mi] of NEW_MOONS) {
  const want = JST(2026, m, d, h, mi);
  const got = nms.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a);
  near(`朔 ${m}/${d}`, got, want, 5);
}

console.log('3. 2026 年的中气（天文台）');
const CHUKI = [['大寒',1,20,10,45],['雨水',2,19,0,52],['春分',3,20,23,46],['穀雨',4,20,10,39],['小満',5,21,9,37],['夏至',6,21,17,25],['大暑',7,23,4,13],['処暑',8,23,11,19],['秋分',9,23,9,5],['霜降',10,23,18,38],['小雪',11,22,16,23],['冬至',12,22,5,50]];
const terms = Env.solarTermsOfYear(2026);
for (const [n, m, d, h, mi] of CHUKI) {
  const want = JST(2026, m, d, h, mi);
  const got = terms.reduce((a, b) => Math.abs(b.t - want) < Math.abs(a.t - want) ? b : a).t;
  near(n, got, want, 12); // 太阳用的是低精度级数，误差约 10 分钟；见 PR 说明
}

console.log('4. 东京 2026 年 12 月 日出日落（天文台）');
Env._setObserver(35.6581, 139.7414);
const SUN = [[1,'6:32','16:28'],[4,'6:34','16:28'],[6,'6:36','16:28'],[10,'6:39','16:28']];
const hm = (d, s) => { const [h, m] = s.split(':').map(Number); return JST(2026, 12, d, h, m); };
for (const [d, r, s] of SUN) {
  const rs = Env.riseSet('sun', JST(2026, 12, d, 12));
  near(`12/${d} 日出`, rs.rise, hm(d, r), 2); near(`12/${d} 日落`, rs.set, hm(d, s), 2);
}

console.log('5. 东京 2026 年 12 月 月出月落（天文台）');
const MOON = [[1,'23:45','11:56'],[6,'3:54','14:12'],[9,'6:54','16:15'],[13,'9:47','20:02'],[17,'11:32','23:59'],[22,'14:24','4:33'],[24,'16:34','6:56'],[27,'20:23','9:23'],[30,'23:43','10:51']];
for (const [d, r, s] of MOON) {
  const rs = Env.riseSet('moon', JST(2026, 12, d, 12));
  near(`12/${d} 月出`, rs.rise, hm(d, r), 5); near(`12/${d} 月落`, rs.set, hm(d, s), 5);
}

console.log('6. 旧历');
Env._setObserver(35.32, 139.55);
function lunar(label, ms, want) {
  checks++; const l = Env.lunarDate(ms);
  const got = `${l.year}-${l.leap ? '閏' : ''}${l.month}-${l.day}`;
  const ok = got === want; if (!ok) fails++;
  console.log((ok ? '  ok ' : '  NG ') + label + ' → ' + got + '（应为 ' + want + '）');
}
lunar('2026-02-17 旧正月', JST(2026, 2, 17, 12), '2026-1-1');
lunar('2026-12-09 朔', JST(2026, 12, 9, 12), '2026-11-1');
lunar('2026-12-27', JST(2026, 12, 27, 12), '2026-11-19');
lunar('2026-12-06 今天（十月朔为 11/9）', JST(2026, 12, 6, 12), '2026-10-28');
lunar('2025-08-22（2025 年有閏六月）', JST(2025, 8, 22, 12), '2025-閏6-29');
lunar('2027-02-07 旧正月', JST(2027, 2, 7, 12), '2027-1-1');

console.log('7. 十九夜事件');
{
  const ev = Env.fixedEvents(JST(2026, 12, 1), JST(2027, 1, 31));
  checks++;
  const ok = ev.length === 2 && ev[0].id === 'jukuya:2026-11' && new Set(ev.map(e => e.id)).size === ev.length;
  if (!ok) fails++;
  for (const e of ev) console.log('  ' + e.id + ' 日落 ' + new Date(e.start + 9 * 3600e3).toISOString().slice(0, 16) + ' 月出 ' + fmt(e.moonrise) + ' 可见 ' + e.visible);
  console.log((ok ? '  ok ' : '  NG ') + '区间内恰好两次，id 不重复');
  // 幂等：重叠区间得到同一 id
  const a = Env.fixedEvents(JST(2026, 12, 20), JST(2026, 12, 31)).map(e => e.id).join();
  const b = Env.fixedEvents(JST(2026, 12, 27, 16), JST(2026, 12, 28)).map(e => e.id).join();
  checks++; if (a !== 'jukuya:2026-11' || b !== 'jukuya:2026-11') fails++;
  console.log((a === b ? '  ok ' : '  NG ') + '不同区间查询得到同一事件 id：' + a + ' / ' + b);
}

console.log('8. 纯函数与天气');
{
  const t = JST(2026, 12, 6, 15, 30);
  checks++; const same = JSON.stringify(Env.at(t)) === JSON.stringify(Env.at(t));
  if (!same) fails++; console.log((same ? '  ok ' : '  NG ') + '同一时刻两次调用结果完全相同');
  const counts = {};
  for (let d = 0; d < 365; d++) { const k = Env._internal.weather(JST(2026, 1, 1, 12) + d * 864e5).kind; counts[k] = (counts[k] || 0) + 1; }
  console.log('  2026 年天气分布', JSON.stringify(counts));
  const s = Env.at(t);
  console.log('  示例 Env.at(2026-12-06 15:30 JST) =', JSON.stringify({ date: s.date, period: s.period, season: s.season, lunar: s.lunar, sunAlt: s.sun.alt, moon: { age: s.moon.age, illum: s.moon.illum, waxing: s.moon.waxing }, weather: s.weather.kind, light: s.light }));
}

console.log(`\n${checks - fails}/${checks} 通过`);
process.exit(fails ? 1 : 0);
