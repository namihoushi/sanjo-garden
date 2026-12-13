// 运行：node tests/daisan-chawan.test.js
// 蔵品《第三只茶碗》（Claude，2026-12-13）：短评照录总监原文、图是自足的矢量色紙、离线缓存、两件蔵品各用自己的图。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let n = 0; const ok = (c, l) => { assert.ok(c, l); n++; console.log('  ok ' + l); };
global.window = {};
require('../content/ijikou-ge.js');
const T = window.SanjoIjikouGe.treasures;
const bowl = T.find(t => t.id === 'daisan-no-chawan');
ok(bowl && bowl.title === '第三只茶碗', '蔵品里有《第三只茶碗》');
ok(bowl.note === '院中仅有二人，此碗来历不明。', '短评逐字照录（Issue #1 2026-12-12 22:35）');
ok(['尊氏', '直義', '建设部', '无名编目者'].includes(bowl.signed) && bowl.about, '有署名和说明');
ok(T.every(t => t.img && fs.existsSync(path.join(__dirname, '..', t.img))), '每件蔵品都指向存在的图');
ok(T.find(t => t.id === 'gofuman-no-zou').img === 'assets/gofuman.svg', '御不満之像仍用原图');
const svg = R('assets/daisan-chawan.svg');
const stack = [];
for (const m of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
  const [, close, name, self] = m; if (self) continue;
  if (close) assert.equal(stack.pop(), name, 'unbalanced </' + name + '>'); else stack.push(name);
}
ok(stack.length === 0, 'SVG 标签配平');
ok(/viewBox="0 0 240 270"/.test(svg) && /<title id="dcTitle">第三只茶碗<\/title>/.test(svg), '色紙尺寸与标题');
ok(!/(href|src)\s*=\s*"(https?:|\/\/)/.test(svg) && !/<script|<image|<foreignObject/i.test(svg), '纯矢量，无外部引用');
ok(['dcWan', 'dcDai', 'dcCha', 'dcYuge'].every(id => svg.includes('id="' + id + '"')), '碗、天目台、茶、湯気都在');
const sw = R('sw.js'), html = R('index.html');
ok(sw.includes("'assets/daisan-chawan.svg'"), 'sw.js 离线缓存这张图');
const v = (src, re) => (src.match(re) || [])[1];
ok(v(sw, /'content\/ijikou-ge\.js\?v=(\d+)'/) === v(html, /content\/ijikou-ge\.js\?v=(\d+)/) &&
   v(sw, /'ijikou-ge\.js\?v=(\d+)'/) === v(html, /"ijikou-ge\.js\?v=(\d+)"/), 'index 与 sw 的版本号一致');
ok(R('ijikou-ge.js').includes('tr.img'), '书匣按各件的 img 显示');
console.log(`daisan-chawan: ${n} 项全部通过`);
