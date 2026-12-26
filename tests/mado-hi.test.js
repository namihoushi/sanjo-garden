// 运行：node tests/mado-hi.test.js
// 連子窓の朝日（Claude，2026-12-26）：小佛堂近景的连子窗在南墙，晴天阳光穿过格子落在地板上。
// 只测 map-light.js 的纯函数 madoHi；画面另用 Playwright 截图（tests/shrine-asahi.py）看过。
const assert = require('node:assert/strict');
const Env = require('../env.js');
const { madoHi, MADO_HI } = require('../map-light.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const sky = (ms, kind = 'clear') => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };
const cx = c => c.reduce((a, p) => a + p[0], 0) / 4, cy = c => c.reduce((a, p) => a + p[1], 0) / 4;
const mean = (cs, f) => cs.reduce((a, c) => a + f(c), 0) / cs.length;

const w830 = madoHi(sky(JST(2026, 12, 18, 8, 30))), w1030 = madoHi(sky(JST(2026, 12, 18, 10, 30)));
const w1200 = madoHi(sky(JST(2026, 12, 18, 12))), w1430 = madoHi(sky(JST(2026, 12, 18, 14, 30)));
ok(w830.k > .5 && w830.cells.length >= 5, '冬至前后 8:30 晴：格子光落在地板上（k ' + w830.k + '，' + w830.cells.length + ' 格；上排远过 3 m 出画）');
ok(w1200.cells.length === 20, '冬至正午：四排二十格都落在地板上');
ok(mean(w830.cells, cx) > 280, '早晨东南的太阳把格子光投向右边、地藏前（中心 x ' + mean(w830.cells, cx).toFixed(0) + '）');
ok(mean(w1030.cells, cx) < mean(w830.cells, cx) && mean(w1430.cells, cx) < 155, '太阳西移，格子光往左移：10:30 ' + mean(w1030.cells, cx).toFixed(0) + '，14:30 ' + mean(w1430.cells, cx).toFixed(0));
ok(mean(w1200.cells, cy) < mean(w830.cells, cy), '太阳升高，光落得离墙更近（8:30 y ' + mean(w830.cells, cy).toFixed(0) + ' → 12:00 ' + mean(w1200.cells, cy).toFixed(0) + '）');
ok(w830.cells.every(c => c.every(([, y]) => y >= MADO_HI.floor && y <= MADO_HI.floor + MADO_HI.depth * MADO_HI.fy + .1)), '格子光只在地板上（墙脚线以下、最深 3 m）');
ok(w1200.cells.every(c => c[0][1] < c[3][1] && c[1][0] > c[0][0]), '每格是近边在上、远边在下的平行四边形');

const s1200 = madoHi(sky(JST(2027, 6, 18, 12)));
ok(s1200.k === 0 && s1200.cells.length === 0, '夏至正午：高日被屋檐挡住，没有格子光');
const s0530 = madoHi(sky(JST(2027, 6, 18, 5, 30)));
ok(s0530.k === 0, '夏至清晨太阳在东北偏东，绕在屋侧，照不进南窗');
const e1000 = madoHi(sky(JST(2027, 3, 23, 10)));
ok(e1000.k > 0 && e1000.cells.length === 10, '春分 10:00：檐影切掉上两排，只剩下两排格子光（' + e1000.cells.length + ' 格）');
for (const kind of ['cloudy', 'rain', 'snow']) ok(madoHi(sky(JST(2026, 12, 18, 9), kind)).k === 0, kind + '：没有格子光');
ok(madoHi(sky(JST(2026, 12, 18, 6, 50))).k === 0, '日出前没有格子光');
ok(madoHi(null).k === 0, '没有时刻也不报错');
console.log(`mado-hi: ${checks} checks ok`);
