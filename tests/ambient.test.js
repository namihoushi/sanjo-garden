// 运行：node tests/ambient.test.js
// 环境音跟随「玩家的视点」：山居全图上以镜头中心为听者，近景房间内以房间为听者。
const assert = require('node:assert/strict');
const { mix, streamDist } = require('../ambient.js');
const base = { period: 'afternoon', month: 6, weather: 'clear' };
const FULL = [0, 0, 1400, 860];
const zoomAt = (x, y, w = 326) => [x - w / 2, y - w * 860 / 1400 / 2, w, w * 860 / 1400];
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };

console.log('1. 溪流折线');
ok(streamDist([922, 510]) < 12, '桥（mountain-model 的 bridge）在溪上');
ok(streamDist([989, 555]) < 80, '「溪边」站点在岸边（离河心约一个河宽）');
ok(streamDist([574, 497]) > 150, '廊下离水较远');

console.log('2. 山居全图');
const full = mix({ ...base, view: FULL });
ok(full.water > 0.02 && full.water < 0.05, '全景时溪声很轻但一直在：' + full.water.toFixed(3));
const nearStream = mix({ ...base, view: zoomAt(922, 510) });
ok(nearStream.water > 0.11, '放大到桥边，溪声接近旧「溪边」场景的 0.12：' + nearStream.water.toFixed(3));
const nearHouse = mix({ ...base, view: zoomAt(574, 470) });
ok(nearHouse.water < 0.05, '放大到廊下，溪声不变大：' + nearHouse.water.toFixed(3));
const pines = mix({ ...base, month: 12, view: zoomAt(902, 366) });
ok(pines.wind > mix({ ...base, month: 12, view: FULL }).wind * 1.5, '放大到松径，松风变厚');
ok(full.rain === 0 && full.insects === 0, '晴天白天没有雨声和虫声');

console.log('3. 近景房间');
const study = mix({ ...base, weather: 'rain', room: 'study', view: FULL });
const veranda = mix({ ...base, weather: 'rain', room: 'veranda', view: FULL });
ok(Math.abs(study.rain - 0.18 * 0.4) < 1e-9, '书斋里雨声被隔住（0.4）');
ok(veranda.rain === 0.18, '廊下是敞开的，雨声不减');
ok(study.water < veranda.water, '屋里溪声比廊下更轻');

console.log('4. 季节');
ok(mix({ ...base, view: zoomAt(922, 510) }).kajika > 0.04, '六月放大到溪边能听到河鹿');
ok(mix({ ...base, month: 9, view: zoomAt(922, 510) }).kajika === 0, '九月没有河鹿');
ok(mix({ ...base, view: FULL }).kajika < 0.02, '全景时河鹿很远');
ok(mix({ ...base, month: 9, period: 'night', view: FULL }).insects === 0.06, '九月夜里有铃虫');
ok(mix({ ...base, month: 9, period: 'night', room: 'bedroom' }).insects === 0.06 * 0.4, '寝所里铃虫隔着墙');

console.log('5. 没有山居图时退回旧舞台');
ok(mix({ ...base, legacyScene: 'stream' }).water === 0.12, '旧「溪边」场景 0.12');
ok(mix({ ...base, legacyScene: 'veranda' }).water === 0, '旧「廊下」场景无溪声');

console.log(`ambient: ${checks} 项全部通过`);
