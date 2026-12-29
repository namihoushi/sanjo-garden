// 运行：node tests/mado-hi.test.js
// 連子窓の朝日（Claude，2026-12-26）：小佛堂近景的连子窗在南墙，晴天阳光穿过格子落在地板上。
// 只测 map-light.js 的纯函数 madoHi；画面另用 Playwright 截图（tests/shrine-asahi.py）看过。
const assert = require('node:assert/strict');
const Env = require('../env.js');
const { madoHi, MADO_HI, MADO_HI_ROBATA } = require('../map-light.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const sky = (ms, kind = 'clear') => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };
const cx = c => c.reduce((a, p) => a + p[0], 0) / 4, cy = c => c.reduce((a, p) => a + p[1], 0) / 4;
const mean = (cs, f) => cs.reduce((a, c) => a + f(c), 0) / cs.length;

const w830 = madoHi(sky(JST(2026, 12, 18, 8, 30))), w1030 = madoHi(sky(JST(2026, 12, 18, 10, 30)));
const w1200 = madoHi(sky(JST(2026, 12, 18, 12))), w1430 = madoHi(sky(JST(2026, 12, 18, 14, 30)));
ok(w830.k > .5 && w830.cells.length >= 5, '冬至前后 8:30 晴：格子光落在地板上（k ' + w830.k + '，' + w830.cells.length + ' 格；上排远过 3 m 出画）');
ok(w1200.cells.length === 20, '冬至正午：四排二十格都落在地板上（簾の下から）');
// 簾脚の実寸（Claude，2026-12-29）：簾下沿在 art y 102（#roomPrint 已经上移 10），最上一排格子（72–108）只露出簾下 6 px，
// 所以最远一排是很薄的一条（不到 8 px 深），下面三排是整格。
ok(MADO_HI.sudare === 102 && MADO_HI_ROBATA.sudare === 108, '簾下沿：小佛堂 art 102、炉端 art 108（room-scroll.js blind 的 66+36 / 66+42）');
ok(w1200.cells.slice(0, 5).every(c => c[3][1] - c[0][1] < 8) && w1200.cells.slice(5).every(c => c[3][1] - c[0][1] > 20), '冬至正午：最远一排是簾下露出的薄条，其余三排是整格');
ok(w1200.cells.every(c => c[3][1] <= MADO_HI.floor + (MADO_HI.floor - MADO_HI.sudare) / MADO_HI.px / Math.tan(31 * Math.PI / 180) * MADO_HI.fy + 2), '冬至正午：最远的光不超过簾下沿投到的地方');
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

// 灯台の影（Claude，2026-12-26）：两根灯台竿从脚（y 384）沿着和格子光相同的方向投出细影；没有格子光时也没有影。
ok(w830.kage.length === 2 && w830.kage.every(([x0, y0]) => y0 === MADO_HI.pole.y && MADO_HI.pole.x.includes(x0)), '晴天早晨：两根灯台各有一条影，从竿脚出发');
ok(w830.kage.every(([x0, , x1]) => x1 > x0), '早晨东南的太阳：影子背着太阳，和格子光一样投向右前方');
ok(w1430.kage.every(([x0, , x1]) => x1 < x0), '午后西南的太阳：影子投向左前方');
const len = r => Math.hypot(r.kage[0][2] - r.kage[0][0], r.kage[0][3] - r.kage[0][1]);
ok(len(w1200) < len(w830), '太阳越高影越短（8:30 ' + len(w830).toFixed(0) + ' px → 12:00 ' + len(w1200).toFixed(0) + ' px）');
const dir = r => (r.kage[0][2] - r.kage[0][0]) / (r.kage[0][3] - r.kage[0][1]), cdir = c => (c[3][0] - c[0][0]) / (c[3][1] - c[0][1]);
ok(Math.abs(dir(w830) - cdir(w830.cells[0])) < 1e-2, '影的方向和格子光平行四边形的斜边一致（同一束光）');
for (const r of [s1200, madoHi(sky(JST(2026, 12, 18, 9), 'cloudy')), madoHi(null)]) ok(r.kage.length === 0, '没有格子光时没有灯台影');

// 炉端の連子（Claude，2026-12-26）：炉端的连子窗也在南墙，只有竖棂；光是一条条竖的光柱，每个空隙一条，上端被簾或檐影切掉。
const R = (ms, kind) => madoHi(sky(ms, kind), 'robata');
const r830 = R(JST(2026, 12, 18, 8, 30)), r1200 = R(JST(2026, 12, 18, 12)), r1430 = R(JST(2026, 12, 18, 14, 30));
ok(r1200.k > .5 && r1200.cells.length === MADO_HI_ROBATA.x.length, '炉端·冬至正午：九条光柱（每个竖棂空隙一条）');
ok(r1200.kage.length === 0, '炉端没有灯台，没有灯台影');
ok(r1200.cells.every(c => c[0][1] < c[3][1] && c.every(([, y]) => y >= MADO_HI_ROBATA.floor && y <= MADO_HI_ROBATA.floor + MADO_HI_ROBATA.depth * MADO_HI_ROBATA.fy + .1)), '炉端：光柱只在地板上，近边在上');
const wid = c => c[1][0] - c[0][0];
ok(r1200.cells.every((c, i) => Math.abs(wid(c) - (MADO_HI_ROBATA.x[i][1] - MADO_HI_ROBATA.x[i][0])) < .2), '炉端：光柱宽度等于竖棂空隙宽度（8–14 px）');
ok(mean(r830.cells, cx) > mean(r1200.cells, cx) + 100 && mean(r1430.cells, cx) < mean(r1200.cells, cx) - 100, '炉端：早晨光柱投向右边（炉边），午后投向左边（' + [r830, r1200, r1430].map(r => mean(r.cells, cx).toFixed(0)).join(' → ') + '）');
const rSun = madoHi(sky(JST(2027, 6, 18, 12)), 'robata'), rCloud = R(JST(2026, 12, 18, 12), 'cloudy');
ok(rSun.k === 0 && rCloud.k === 0 && R(JST(2026, 12, 18, 21)).k === 0, '炉端：夏至正午（檐挡）、阴天、夜里都没有光柱');
ok(r1200.cells.every(c => c[3][1] < MADO_HI_ROBATA.floor + MADO_HI_ROBATA.depth * MADO_HI_ROBATA.fy), '炉端·冬至正午：光柱的远端在 3 m 以内（被簾下沿切掉，不是被画面切掉）');
ok(madoHi(sky(JST(2026, 12, 18, 12)), 'veranda').k === 0, '没有连子窗的房间不报错，也没有光');
console.log(`mado-hi: ${checks} checks ok`);
