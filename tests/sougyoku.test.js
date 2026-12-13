// 运行：node tests/sougyoku.test.js
// 漱玉（天意石，Claude，2026-12-13）：石头上随季节和天气变化的东西都是纯函数，这里按镰仓一带的物候检查；
// 也检查近景石头的轮廓和 assets/stream.svg 里画的是同一条，点击区域和锚点落在石头上，石头不挡人物站位。
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('../sougyoku.js');
const Light = require('../map-light.js');
const Env = require('../env.js');
const M = require('../stage-model.js');
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };
const g = (iso, h = 10) => Env.at(Date.parse(iso + 'T' + String(h).padStart(2, '0') + ':00:00+09:00'));

console.log('苔');
ok(S.koke('2027-04-10') === 'haru' && S.koke('2027-06-20') === 'ao' && S.koke('2027-08-31') === 'ao', '春天新绿，梅雨到夏末最青');
ok(S.koke('2026-10-20') === 'aki' && S.koke('2026-12-13') === 'fuyu' && S.koke('2027-02-20') === 'fuyu', '秋天转褐，十二月到二月是暗橄榄色');
console.log('落叶・花びら');
ok(S.ochiba('2026-12-13') === 'momiji', '十二月中旬枫叶正落（散り紅葉），石上满是红叶');
ok(S.ochiba('2026-11-28') === 'momiji-sukoshi' && S.ochiba('2026-11-15') === '', '十一月下旬落几片；中旬还在树上');
ok(S.ochiba('2027-01-10') === '' && S.ochiba('2027-07-01') === '', '冬天和夏天石上没有落叶');
ok(S.ochiba('2027-04-05') === 'hana' && S.ochiba('2027-03-28') === '', '山桜快谢的四月上旬有花瓣，刚开时没有');
console.log('水光');
ok(S.nure('rain', 'clear', 600) === 1, '下雨的日子整天湿');
ok(S.nure('clear', 'rain', 360) === 1 && S.nure('clear', 'rain', 9 * 60) > 0 && S.nure('clear', 'rain', 9 * 60) < 1 && S.nure('clear', 'rain', 12 * 60) === 0, '雨后早上七点还湿，中午以前干');
ok(S.nure('clear', 'clear', 300) === 0 && S.nure('snow', 'rain', 300) === 0, '晴天不湿；下雪时盖雪不发亮');
console.log('雪・霜（和 map-light.js 的地面一致）');
const snowDay = g('2027-02-02', 8);
const st = S.state(snowDay, 'snow', Light);
ok(st.yuki === Light.yuki(snowDay, 'snow').lying && st.yuki > 0, '积雪量就是地面的积雪量（' + st.yuki + '）');
ok(S.state({ ...g('2026-12-13'), date: '2026-12-13' }, 'snow', { yuki: () => ({ lying: 1 }), frost: () => 0 }).ochiba === '', '积雪盖住时不画落叶');
const frosty = { date: '2027-01-15', minutes: 6 * 60 + 30, weather: { kind: 'clear' }, sun: { alt: 0 } };
ok(S.state(frosty, 'clear', Light).shimo === Light.frost(frosty, 'clear') && S.state(frosty, 'clear', Light).shimo > 0, '晴朗的冬天早晨石上结霜，和地面同一个 frost()');
console.log('画面');
const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'stream.svg'), 'utf8');
ok(svg.includes('id="sougyoku"') && svg.includes('d="' + S.SOUGYOKU + '"'), 'stream.svg 里的漱玉和 sougyoku.js 的叠加层是同一条轮廓');
const xs = S.SOUGYOKU.match(/-?\d+(\.\d+)?/g).map(Number), X = xs.filter((_, i) => i % 2 === 0), Y = xs.filter((_, i) => i % 2 === 1);
const box = [Math.min(...X), Math.min(...Y) - 10, Math.max(...X), Math.max(...Y) - 10]; // art is drawn at stage y -10
const [hx, hy, hw, hh] = M.objectSites.stream.sougyoku;
ok(hx <= box[0] && hy <= box[1] && hx + hw >= box[2] && hy + hh >= box[3], '点击区域盖住整块石头（舞台坐标）');
ok(M.labels.sougyoku === '漱玉', '近看标签是「漱玉」');
const [sx, sy] = M.spaces.stream.stone;
ok(sx > box[0] + 20 && sx < box[2] - 20 && sy >= box[1] - 4 && sy < box[1] + 20, '锚点 stone 在石头顶上');
for (const who of ['bro', 'tada', 'cat']) ok(M.spaces.stream[who][0] < box[0] - 40, who + ' 的站位不和石头重叠');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const ver = /sougyoku\.js\?v=\d+/.exec(html)[0];
ok(html.indexOf(ver) > html.indexOf('map-scenery.js') && html.indexOf(ver) > html.indexOf('map-light.js'), 'sougyoku.js 在 map-light.js、map-scenery.js 之后载入');
ok(sw.includes("'" + ver + "'"), 'sw.js 缓存了同一个版本 ' + ver);
console.log(`\n${n} 项通过`);
