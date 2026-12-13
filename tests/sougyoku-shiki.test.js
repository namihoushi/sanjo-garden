// 运行：node tests/sougyoku-shiki.test.js
// 书匣《漱玉四季》（Claude，2026-12-13）：横长四季绘 SVG 自洽、四季顺序（绘卷从右往左：春在最右）、
// 石头轮廓与 sougyoku.js 一致、离线缓存、index 载入顺序、只读。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

const svg = R('assets/sougyoku-shiki.svg'), sw = R('sw.js'), html = R('index.html'), view = R('sougyoku-shiki.js');
const stack = [];
for (const m of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
  const [, close, name, self] = m;
  if (self) continue;
  if (close) assert.equal(stack.pop(), name, 'unbalanced </' + name + '>');
  else stack.push(name);
}
ok(stack.length === 0, '标签闭合');
ok(/viewBox="0 0 960 300"/.test(svg), '横长 960×300');
ok(/<title id="skTitle">漱玉四季<\/title>/.test(svg) && /<desc id="skDesc">/.test(svg), 'title/desc');
ok(!/(href|src)\s*=\s*"(https?:|\/\/)/.test(svg) && !/<script|<image|<foreignObject/i.test(svg), '纯矢量、无外部引用');
const ids = [...svg.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
ok(new Set(ids).size === ids.length, 'SVG 内 id 不重复');
for (const id of ids) if (!/^sk/.test(id)) assert.fail('id 前缀 sk：' + id);
ok(ids.every(id => /^sk/.test(id)), 'id 都以 sk 开头');
// every url(#x) points at a defined id
for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), 'url(#' + m[1] + ')');
ok(true, 'url(#…) 引用都有定义');
// 四段：从左到右 冬 秋 夏 春（绘卷从右往左读，春在最右）
const order = ['skFuyu', 'skAki', 'skNatsu', 'skHaru'].map(id => svg.indexOf('id="' + id + '"'));
ok(order.every(i => i > 0) && order.every((v, i) => !i || v > order[i - 1]), '四段按 冬秋夏春 自左向右排');
const cart = ['春', '夏', '秋', '冬'].map(c => { const m = svg.match(new RegExp('translate\\((\\d+) 50\\)"><rect[^>]*/><text[^>]*>' + c + '<')); return m && +m[1]; });
ok(cart.every(x => x != null) && cart[0] > cart[1] && cart[1] > cart[2] && cart[2] > cart[3], '色紙形：春最右，冬最左');
// 石头和溪边近景、sougyoku.js 同一个轮廓
global.window = {};
const calc = require('../sougyoku.js');
ok((svg.match(new RegExp(calc.SOUGYOKU.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length === 8, '四块石头都用 sougyoku.js 的轮廓（填色和描线各一次）');
ok(R('assets/stream.svg').includes(calc.SOUGYOKU), '轮廓和 assets/stream.svg 一致');
// 冬段有雪、秋段有猫、夏段有杜若、春段有花
const seg = id => { const a = svg.indexOf('id="' + id + '"'); const next = ['skFuyu', 'skAki', 'skNatsu', 'skHaru'].map(x => svg.indexOf('id="' + x + '"')).filter(i => i > a); return svg.slice(a, next.length ? Math.min(...next) : svg.length); };
ok(seg('skAki').includes('id="skNeko"'), '秋：猫卧石上');
ok(seg('skFuyu').includes('#fbfaf4'), '冬：雪');
ok(seg('skNatsu').includes('#4d3f92'), '夏：杜若');
ok(seg('skHaru').includes('#f6e8e6'), '春：山桜');
// 内容
require('../sougyoku-shiki.js');
const S = window.SanjoSougyokuShiki;
ok(S && S.img === 'assets/sougyoku-shiki.svg' && S.seasons.map(s => s.id).join() === 'haru,natsu,aki,fuyu', '四季说明');
ok(S.seasons.every(s => !/[「『]/.test(s.about)), '说明里没有人物台词');
// 缓存与载入
ok(sw.includes("'assets/sougyoku-shiki.svg'") && sw.includes("'sougyoku-shiki.js?v=1'"), '进离线缓存');
ok(Number((sw.match(/const CACHE = 'sanjo-v(\d+)-/)||[])[1]) >= 93 && Number((html.match(/sw\.js\?v=(\d+)/)||[])[1]) >= 66, '缓存名与 sw 版本（不低于 v93／66）');
const pos = s => html.indexOf(s);
ok(pos('presentation.js') < pos('sougyoku-shiki.js?v=1') && pos('seishin-zou.js?v=1"') < pos('sougyoku-shiki.js?v=1'), 'index 载入顺序（书匣和《生辰之贈》之后）');
ok(!/localStorage|indexedDB|save\(|garden\(\)/.test(view), '只读，不碰存档');
console.log(`sougyoku-shiki: ${n} 项全部通过`);
