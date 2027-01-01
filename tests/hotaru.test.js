// 运行：node tests/hotaru.test.js
// 蛍（Claude，2026-12-31）：初夏夜里廊下庭中、溪边水上的源氏蛍。季节、时刻、天气都是纯函数，按镰仓一带源氏蛍的物候检查；
// 2027-01-01 懸樋の蛍：懸樋近景坡上和棚前草上也有几只，不碰水鉢。
// 也检查飞的范围只在廊下檐柱以外的庭中和溪边水面（不进屋、不压兄弟和猫的座位、不压漱玉石），以及正式页和 SW 都载入了这个文件。
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const H = require('../hotaru.js');
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };
const G = (date, alt, o = {}) => ({ date, minutes: o.minutes ?? 1230, period: o.period ?? (alt < -6 ? 'night' : alt < 6 ? 'dusk' : 'afternoon'),
  sun: { alt }, weather: { kind: o.w ?? 'cloudy' }, moon: { alt: o.moonAlt ?? -10, illum: o.illum ?? .5 } });

console.log('季节（镰仓的源氏蛍）');
ok(H.season('2027-05-19') === 0 && H.season('2027-07-05') === 0 && H.season('2027-12-31') === 0 && H.season('2027-04-10') === 0, '5/20 以前、7/5 以后和其他季节都没有');
ok(H.season('2027-05-24') > 0 && H.season('2027-05-24') < 1, '五月下旬渐渐多起来');
ok(H.season('2027-05-28') === 1 && H.season('2027-06-07') === 1 && H.season('2027-06-15') === 1, '五月底到六月中旬最多');
ok(H.season('2027-06-25') > 0 && H.season('2027-06-25') < 1 && H.season('2027-06-25') > H.season('2027-07-01'), '六月下旬到七月初渐渐少了');
console.log('时刻');
ok(H.evening(G('2027-06-07', 3, { period: 'dusk' })) === 0 && H.evening(G('2027-06-07', -2)) === 0, '日落后不久（太阳还在 −3° 以上）还没出来');
ok(H.evening(G('2027-06-07', -5)) > 0 && H.evening(G('2027-06-07', -5)) < 1, '暮色里一只两只亮起来');
ok(H.evening(G('2027-06-07', -7)) === 1 && H.evening(G('2027-06-07', -15)) === 1, '太阳 −7° 到 −15°（六月初约 19:30–21:00）最多');
ok(H.evening(G('2027-06-07', -25)) === .3, '再晚还剩三成');
ok(H.evening(G('2027-06-07', -20, { minutes: 90, period: 'night' })) === .15, '过了半夜只剩一两只');
ok(H.evening(G('2027-06-07', -3, { minutes: 270, period: 'dawn' })) === 0 && H.evening(G('2027-06-07', 50, { period: 'noon', minutes: 720 })) === 0, '黎明和白天没有');
console.log('天气与月');
ok(H.sky(G('2027-06-07', -10, { w: 'rain' })) === 0 && H.sky(G('2027-06-07', -10, { w: 'snow' })) === 0, '雨夜不飞');
ok(H.sky(G('2027-06-07', -10, { w: 'cloudy' })) === 1 && H.sky(G('2027-06-07', -10, { w: 'clear' })) === .8, '闷热的阴天最多，晴夜少一些');
ok(H.sky(G('2027-06-07', -10, { w: 'cloudy', moonAlt: 30, illum: 1 })) === .6 && H.sky(G('2027-06-07', -10, { w: 'cloudy', moonAlt: 2, illum: 1 })) === 1, '满月高挂时少些，月未升起不受影响');
console.log('数量与场景');
const peak = G('2027-06-07', -10);
ok(H.count('veranda', peak) === H.MAX.veranda && H.count('stream', peak) === H.MAX.stream && H.count('kakei', peak) === H.MAX.kakei, '盛期的阴天夜里，廊下 8 只、溪边 12 只、懸樋 6 只');
ok(H.MAX.kakei < H.MAX.veranda && H.MAX.kakei < H.MAX.stream, '懸樋（只有一缕泉水）比溪边、廊下少');
ok(H.count('kakei', G('2027-06-07', -10, { w: 'rain' })) === 0 && H.count('kakei', G('2027-12-07', -10)) === 0 && H.count('kakei', G('2027-06-07', 50, { period: 'noon', minutes: 720 })) === 0, '懸樋：雨夜、冬夜、白天都没有');
ok(['study', 'bedroom', 'robata', 'shrine', 'pines', ''].every(s => H.count(s, peak) === 0), '屋里（书斋、寝所、炉端、小佛堂）和松径都没有');
ok(H.count('veranda', G('2027-06-07', -10, { w: 'rain' })) === 0 && H.count('veranda', G('2027-12-07', -10)) === 0, '雨夜、冬夜都没有');
ok(H.count('stream', G('2027-06-07', -5)) < H.count('stream', peak), '暮色里比入夜后少');
console.log('位置');
const same = JSON.stringify(H.flies('veranda', '2027-06-07')) === JSON.stringify(H.flies('veranda', '2027-06-07'));
ok(same && JSON.stringify(H.flies('veranda', '2027-06-07')) !== JSON.stringify(H.flies('veranda', '2027-06-08')), '同一晚位置不变，换一晚换一组');
const inZone = (s, f) => H.ZONES[s].some(([x, y, w, h]) => f.x >= x && f.x <= x + w && f.y >= y && f.y <= y + h);
let all = true, far = true, stone = true, basin = true;
for (let t = Date.parse('2027-05-20'); t < Date.parse('2027-07-06'); t += 864e5) {
  const d = new Date(t).toISOString().slice(0, 10);
  for (const s of ['veranda', 'stream', 'kakei']) {
    const fs_ = H.flies(s, d); if (fs_.length !== H.MAX[s] || !fs_.every(f => inZone(s, f))) all = false;
    // 漂移最多 ±14、±8，再加光晕半径 12
    for (const f of fs_) {
      if (s === 'veranda' && f.x - 26 < 450) far = false;                          // 檐柱（x 431–449）以外
      if (s === 'veranda' && f.y > 312 && f.x - 26 < 562) far = false;              // 廊下地板斜边（472,312)→(562,450) 以外
      if (s === 'stream' && f.y < 418 && f.x - 26 < 544) stone = false;             // 漱玉石 x 396–544 以右
      if (s === 'kakei' && f.x + 26 > 350 && f.x - 26 < 510 && f.y + 20 > 290 && f.y - 20 < 385) basin = false;   // 水鉢和滴水口（x 360–500, y 300–378）
      if (s === 'kakei' && (f.y + 20 > 423 || f.y - 20 < 225)) basin = false;          // 不进下缘的金霞，也不飞上天
    }
  }
}
ok(all, '整个季节每一晚，每只萤都落在本场景的飞行范围里');
ok(far, '廊下：都在檐柱以外的庭中，不进廊下地板（兄弟座位 x 291 / 440、猫 x 366 都在地板上）');
ok(stone, '溪边：水上的萤都在漱玉石右边；只有贴着画面下缘水边的几只在左边（兄弟和猫站在 y 369–402 的岸上）');
ok(basin, '懸樋：都在水鉢和滴水口以外（坡上和棚前的草上），连漂移和光晕也不碰水鉢，不进下缘金霞');
const sm = fs.readFileSync(path.join(__dirname, '..', 'stage-model.js'), 'utf8');
ok(/stream:\{name:'溪边',bro:\[266,369,[^\]]*\],tada:\[147,374,/.test(sm) && /stream:\{sougyoku:\[396,318,148,72\]\}/.test(sm), '溪边的人物锚点和漱玉石位置还是这里假定的（改了请一起看 ZONES）');
ok(/kakei:\{name:'懸樋',bro:\[566,384,[^\]]*\],tada:\[330,388,[^\]]*\],cat:\[470,414,/.test(sm), '懸樋的人物锚点还是这里假定的（改了请一起看 ZONES.kakei）');
console.log('山居图（远景）');
ok(H.mapCount(peak) === H.MAP_MAX && H.mapCount(G('2027-06-07', -10, { w: 'rain' })) === 0 && H.mapCount(G('2027-12-07', -10)) === 0 &&
  H.mapCount(G('2027-06-07', 50, { period: 'noon', minutes: 720 })) === 0 && H.mapCount(G('2027-06-07', -5)) < H.MAP_MAX, '远景同样的季节、时刻、天气：盛期阴夜 7 只，雨夜、冬夜、白天没有，暮色里少');
ok(H.mapCount(G('2027-06-25', -10)) < H.MAP_MAX && H.mapCount(G('2027-06-25', -10)) > 0, '六月下旬远景也渐渐少了');
ok(JSON.stringify(H.mapFlies('2027-06-07')) === JSON.stringify(H.mapFlies('2027-06-07')) && JSON.stringify(H.mapFlies('2027-06-07')) !== JSON.stringify(H.mapFlies('2027-06-08')), '远景：同一晚位置不变，换一晚换一组');
// distance from a point to the stream's centre line
const segD = (x, y) => Math.min(...H.MAP_LINE.slice(1).map((b, i) => { const a = H.MAP_LINE[i], dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));
let mAll = true, mNear = true, mAvoid = true, mEdge = true, mSpread = true;
for (let t = Date.parse('2027-05-20'); t < Date.parse('2027-07-06'); t += 864e5) {
  const d = new Date(t).toISOString().slice(0, 10), fs_ = H.mapFlies(d);
  if (fs_.length !== H.MAP_MAX) mAll = false;
  for (const f of fs_) {
    if (segD(f.x, f.y) > 57) mNear = false;                                              // 水上和两岸（河宽约 95）
    if (H.MAP_AVOID.some(([ax, ay, r]) => Math.hypot(f.x - ax, f.y - ay) <= r)) mAvoid = false;
    if (f.x < 350 || f.x > 1380 || f.y < 270 || f.y > 840) mEdge = false;
  }
  for (let i = 0; i < fs_.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(fs_[i].x - fs_[j].x, fs_[i].y - fs_[j].y) <= 34) mSpread = false;
}
ok(mAll, '远景：整个季节每一晚都排得下 7 只');
ok(mNear, '远景：都贴着溪流（中线两侧 57 以内）');
ok(mAvoid, '远景：避开土桥（922,515）和兄弟在溪边站的地方（989,555）');
ok(mEdge && mSpread, '远景：都在山居图画框里，彼此不挤在一起');
const mm = fs.readFileSync(path.join(__dirname, '..', 'mountain-model.js'), 'utf8'), ml = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
ok(mm.includes("stream:{label:'溪边',at:[989,555]") && ml.includes(H.MAP_LINE.slice(0, 10).map(p => p.join(' ')).join('L')), '山居图溪边位置和溪流中线还是这里假定的（改了请一起看 MAP_LINE / MAP_AVOID）');
console.log('载入');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const v = (/hotaru\.js\?v=(\d+)/.exec(html) || [])[1];
ok(v && sw.includes("'hotaru.js?v=" + v + "'"), '正式页和 SW 载入同一版 hotaru.js');
ok(html.indexOf('map-light.js') < html.indexOf('hotaru.js') && html.indexOf('hotaru.js') < html.indexOf('emaki.js'), '在 map-light.js 之后载入（夜色先画好），emaki.js 之前');
console.log(`hotaru: ${n} assertions passed`);
