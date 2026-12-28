// 运行：node tests/mado-kure.test.js
// 窓景の暮色（Claude，2026-12-28）：炉端、小佛堂连子窗里的山在黄昏跟着变色。只测 map-light.js 的纯函数和路径；
// 画面另用 tests/mado-kure.py（Playwright 像素）和截图看过。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Env = require('../env.js');
const { MADO_YAMA, madoKure, tooyama, irihi } = require('../map-light.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const as = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };

console.log('1. 路径与窗画一致');
for (const room of ['robata', 'shrine']) {
  const svg = fs.readFileSync(require.resolve(`../assets/${room}.svg`), 'utf8');
  ok(svg.includes(`<path d="${MADO_YAMA.far}" fill="url(#madoToyama)"`), `${room}.svg 的远山与遮罩一致`);
  ok(svg.includes(`<path d="${MADO_YAMA.near}" fill="#a9bd86"`), `${room}.svg 的近坡与遮罩一致`);
  ok(svg.includes(`<path d="${MADO_YAMA.kasumi}" fill="url(#kinK)"`), `${room}.svg 的金霞与遮罩一致（霞不染）`);
}

console.log('2. 与廊下远山、户外地面同一套颜色和时机');
const noon = as(JST(2027, 1, 12, 12), 'clear'), low = as(JST(2027, 1, 12, 16, 40), 'clear'), after = as(JST(2027, 1, 12, 17, 5), 'clear');
const night = as(JST(2027, 1, 12, 19), 'clear'), am = as(JST(2027, 1, 12, 7, 20), 'clear');
for (const g of [noon, low, after, night, am]) {
  const k = madoKure(g);
  ok(JSON.stringify(k.yama) === JSON.stringify(tooyama(g)) && JSON.stringify(k.niwa) === JSON.stringify(irihi(g)), `日高 ${g.sun.alt}°：远山=tooyama，近坡=irihi`);
}
ok(madoKure(noon).yama.op === 0 && madoKure(noon).niwa.op === 0, '晴天正午窗景不变');
ok(madoKure(low).yama.op > .3 && madoKure(low).niwa.op > .1, `日落前（${low.sun.alt}°）远山与近坡都染上暮色`);
ok(madoKure(after).yama.op > .3 && madoKure(after).niwa.op === 0, `日没后（${after.sun.alt}°）远山转暮紫，近坡不再有日色`);
ok(madoKure(after).yama.color !== madoKure(low).yama.color, '日落前后远山颜色从暖转紫');
ok(madoKure(night).yama.op === 0, '入夜（−10° 以下）交给夜色');
ok(madoKure(am).yama.op < madoKure(low).yama.op, '早晨的暮色较淡（60%）');
for (const kind of ['cloudy', 'rain', 'snow']) {
  const g = as(JST(2027, 1, 12, 16, 40), kind);
  ok(madoKure(g).yama.op === 0 && madoKure(g).niwa.op === 0, `${kind}：没有暮色（阴雨另有灰幕）`);
}
console.log(`mado-kure: ${checks} checks passed`);
