// 运行：node tests/tenni-ume.test.js
// 天意所贈之梅（Claude，2026-12-13）：书斋窗外的白梅苗。一年里的样子和长大都是日期的纯函数，这里按镰仓一带白梅的物候检查；
// 也检查树的骨架在障子上投影时落在障子里、山居图上的位置不压书斋和炉端、点击区域罩住树、正式页和 SW 都载入了这个文件。
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const U = require('../tenni-ume.js');
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };

console.log('一年');
ok(U.phase('2026-12-20') === 'fuyume' && U.phase('2027-01-10') === 'fuyume', '十二月下旬到一月中旬：落尽叶子，只有冬芽');
ok(U.phase('2027-01-20') === 'tsubomi' && U.phase('2027-02-10') === 'hana' && U.phase('2027-02-28') === 'hana', '一月下旬花苞鼓起，二月整月开花');
ok(U.phase('2027-03-05') === 'chiri' && U.phase('2027-03-20') === 'wakaba', '三月上旬落花，中旬起长嫩叶');
ok(U.phase('2027-05-20') === 'mi' && U.phase('2027-08-01') === 'ao', '五月中旬到七月初是结梅子的时候，盛夏只有青叶');
ok(U.phase('2027-11-01') === 'kiba' && U.phase('2026-12-13') === 'ochiba', '十月下旬叶子转黄，十一月下旬到十二月中旬落叶');
const all = new Set(); for (let t = Date.parse('2027-01-01'); t < Date.parse('2028-01-01'); t += 864e5) all.add(U.phase(new Date(t).toISOString().slice(0, 10)));
ok(['fuyume', 'tsubomi', 'hana', 'chiri', 'wakaba', 'ao', 'mi', 'kiba', 'ochiba'].every(p => all.has(p)) && all.size === 9, '一年里九个样子都出现，没有别的');
console.log('长大');
ok(U.years('2026-12-12') === 0 && U.years('2025-01-01') === 0, '种下当天是第 0 年；之前的日期也不会是负数（树是常设的）');
const s0 = U.state('2026-12-13'), s1 = U.state('2028-02-10'), s9 = U.state('2035-02-10');
ok(s0.wara && !U.state('2027-05-01').wara, '头一个冬天根边铺稻草，春天以后不铺');
ok(s0.grow < s1.grow && s1.grow < s9.grow && s9.grow === 1 && U.state('2045-01-01').grow === 1, '慢慢长大，八年后长成（' + s0.grow + ' → ' + s1.grow + ' → ' + s9.grow + '）');
ok(U.state('2027-06-01').phase === 'ao' && U.state('2027-06-01').mi === '' && U.state('2028-06-01').mi === '', '头两个夏天不结果');
ok(U.state('2029-06-01').phase === 'mi' && U.state('2029-06-01').mi === 'ao' && U.state('2029-06-25').mi === 'ki', '第三个夏天起结青梅，六月下旬转黄');
console.log('骨架');
const pts = [...U.TRUNK, ...U.BRANCHES.flat(), ...U.SHOOTS.flat(), ...U.FLOWERS, ...U.LEAVES];
const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
ok(Math.min(...ys) >= 0 && Math.max(...ys) <= 2.3 && Math.max(...xs) - Math.min(...xs) <= 1.3, '苗高不过 2.3 米、宽不过 1.3 米');
ok(U.FLOWERS.length >= 30 && U.LEAVES.length > U.FLOWERS.length && U.FRUIT.length >= 8 && U.FRUIT.length < U.LEAVES.length / 3, '花、叶、果的数量（' + U.FLOWERS.length + '/' + U.LEAVES.length + '/' + U.FRUIT.length + '）');
// 障子上的影子：近景的障子（map-light.js WIN.study）x 50–310，每米 109 像素；树干在 x 165，冬天上午光往右偏一些，也还在障子里
const px = 35 / .32, X = x => 165 + x * px;
ok(Math.min(...xs.map(X)) > 50 && Math.max(...xs.map(X)) + .5 * .7 * px < 310, '影子左右都落在障子里（含午前斜射的偏移）');
console.log('山居图');
const [mx, my] = U.MAP, top = my - 2.3 * U.MAP_PX;
ok(mx + 1.3 * U.MAP_PX / 2 < 481 && my > 368, '在书斋（地板从 x 481 起）西边的草地上，在炉端的台基（到 y 368）之下');
const mt = fs.readFileSync(path.join(__dirname, '..', 'mountain.js'), 'utf8');
const hs = mt.match(/\['tenni-ume','天意所贈之梅',(\d+),(\d+),'([^']+)'\]/);
ok(hs && Math.abs(+hs[1] - mx) < 8 && +hs[2] < my && +hs[2] > top, '点击区域罩住树（' + (hs && hs[1] + ',' + hs[2]) + '）');
ok(hs && hs[3].includes('不求岁岁花开，但愿岁岁有人赏花。'), '说明里有总监给的短评');
ok(Math.hypot(+hs[1] - 542, +hs[2] - 407) > 24 + 36 + 20, '和书斋的点击区域不重叠');
console.log('载入');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const src = html.match(/<script src="(tenni-ume\.js[^"]*)"/), mts = html.match(/<script src="(mountain\.js[^"]*)"/);
ok(src && sw.includes("'" + src[1] + "'") && mts && sw.includes("'" + mts[1] + "'"), 'index 载入的 tenni-ume.js、mountain.js 和 sw.js 的缓存清单一致');
ok(html.indexOf('map-light.js') < html.indexOf('tenni-ume.js') && html.indexOf('map-scenery.js') < html.indexOf('tenni-ume.js'), '在 map-light.js、map-scenery.js 之后载入（用到它们的图层和日照）');
console.log(`全部通过（${n} 项）`);
