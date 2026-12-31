// 运行：node tests/akebono.test.js
// 曙の雲（Claude，2026-12-31）：晴天黎明，廊下、溪边、松径近景的天空低处有几道细细的紫云，下缘被山際照暖。
// 只测 map-light.js 的纯函数；画面另用 tests/akebono.py（Playwright）和截图看过。
const assert = require('node:assert/strict');
const Env = require('../env.js');
const { AKEBONO, akebono, akebonoBand, yamagiwa } = require('../map-light.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const as = (g, kind, alt) => ({ ...g, weather: { ...g.weather, kind }, sun: { ...g.sun, alt: alt ?? g.sun.alt } });
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };

console.log('1. 只在晴天的黎明');
// 找一个「有云的早晨」和一个「没有云的早晨」（按日期决定，约五分之三）
let on = null, off = null, days = 0, lit = 0;
for (let d = 0; d < 365; d++) {
  const g = Env.at(JST(2027, 1, 1, 6) + d * 864e5), a = akebono(as(g, 'clear', -3));
  days++; if (a.op > 0) { lit++; on ??= g; } else off ??= g;
}
ok(lit / days > .5 && lit / days < .7, `一年里约五分之三的晴天黎明有曙云（${lit}/${days}）`);
ok(on && off, '既有有云的早晨，也有没有的');
const at = (alt, kind = 'clear', g = on) => akebono(as(g, kind, alt));
ok(at(-12).op === 0, '日高 −12°：还是夜，没有');
ok(at(-8).op > 0 && at(-8).op < at(-4).op, '日高 −8°：开始浮现，比 −4° 淡');
ok(at(-4).op === AKEBONO.op && at(0).op === AKEBONO.op, '日高 −4° 到 0°：最浓');
ok(at(3).op > 0 && at(3).op < AKEBONO.op, '日高 3°：日出后渐淡');
ok(at(7).op === 0, '日高 7°：已经散了');
ok(akebono(as(off, 'clear', -3)).op === 0, '没有曙云的日子，黎明也没有');
for (const kind of ['cloudy', 'rain', 'snow']) ok(at(-3, kind).op === 0, `${kind}：没有`);
const dusk = Env.at(JST(2027, 3, 17, 18, 10));
ok(akebono(as({ ...dusk, date: on.date }, 'clear', -3)).op === 0, '黄昏（下午）同样的日高：没有（暮色另有遠山の暮色）');
ok(akebono(null).op === 0, '没有时刻：没有');

console.log('2. 颜色：上紫下暖，随天亮变淡');
const lo = at(-6), hi = at(2);
const lum = c => [1, 3, 5].reduce((s, i) => s + parseInt(c.slice(i, i + 2), 16), 0);
const violet = c => parseInt(c.slice(5, 7), 16) > parseInt(c.slice(3, 5), 16);
ok(violet(lo.top) && violet(hi.top), `云顶是紫（${lo.top} → ${hi.top}）`);
ok(lum(lo.under) > lum(lo.top) && lum(hi.under) > lum(hi.top), '下缘比云顶亮（被山際照着）');
ok(lum(hi.top) > lum(lo.top) && lum(hi.under) > lum(lo.under), '天亮时整体变淡');
ok(parseInt(hi.under.slice(1, 3), 16) > parseInt(hi.under.slice(5, 7), 16), `下缘是暖色（${hi.under}，与山際 ${yamagiwa(as(on, 'clear', 2))} 同调）`);

console.log('3. 位置：每天略有不同，只在三个有天空的近景');
const dxs = new Set();
for (let d = 0; d < 60; d++) { const a = akebono(as(Env.at(JST(2027, 4, 1, 6) + d * 864e5), 'clear', -3)); if (a.op) { dxs.add(a.dx); ok(Number.isInteger(a.dx) && Math.abs(a.dx) <= 20, `dx ${a.dx} 在 ±20 内`); } }
ok(dxs.size > 5, `位置每天不同（${dxs.size} 种）`);
ok(JSON.stringify(Object.keys(AKEBONO.bands).sort()) === '["pines","stream","veranda"]', '只给廊下、溪边、松径');
for (const [room, bands] of Object.entries(AKEBONO.bands)) for (const b of bands) {
  const [x, y, len, th] = b, d = akebonoBand(b);
  ok(/^<path d="M[-\d. QHAZ]+"\/>$/.test(d) && !/NaN|undefined/.test(d), `${room} [${b}] 路径有效`);
  ok(x >= 150 && x + len <= 820 && y > 45 && y < 110 && th >= 6 && th <= 16, `${room} [${b}] 在天空低处，细长`);
}
console.log(`akebono: ${checks} checks passed`);
