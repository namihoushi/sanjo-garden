// 运行：node tests/seishin-zou.test.js
// 书匣《生辰之贈》（Claude，2026-12-13）：四张色紙 SVG 自洽、短评照录总监原文、离线缓存、index 载入顺序。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

global.window = {};
require('../content/seishin-zou.js');
const Z = window.SanjoSeishinZou;
ok(Z && Z.items.length === 4, '四件');
const notes = {
  'ko-suzuri': '愿此后落笔，皆为己所欲书。',
  'neko-bunchin': '三条殿读书时，终于有一只不会压住书页的猫。',
  'buji-no-ken': '愿君此后所行之事，皆出于己心。',
  'shirotsubaki': '山外有人，因七百余年前一人之诞生，而于今日心生欢喜。'
};
const sw = R('sw.js'), html = R('index.html');
for (const it of Z.items) {
  ok(notes[it.id] === it.note, it.id + ' 短评照录原文');
  ok(it.img === 'assets/' + it.id + '.svg', it.id + ' 图路径');
  const svg = R(it.img);
  const stack = [];
  for (const m of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
    const [, close, name, self] = m;
    if (self) continue;
    if (close) assert.equal(stack.pop(), name, it.id + ' unbalanced </' + name + '>');
    else stack.push(name);
  }
  ok(stack.length === 0, it.id + ' 标签闭合');
  ok(/viewBox="0 0 240 270"/.test(svg), it.id + ' 色紙 240×270');
  ok(/<title id="\w+Title">[^<]+<\/title>/.test(svg) && /<desc id="\w+Desc">/.test(svg), it.id + ' title/desc');
  ok(!/(href|src)\s*=\s*"(https?:|\/\/)/.test(svg) && !/<script|<image|<foreignObject/i.test(svg), it.id + ' 纯矢量、无外部引用');
  ok(sw.includes("'" + it.img + "'"), it.id + ' 进离线缓存');
}
// ids inside the four files must not collide (each is an <img>, but keep them distinct anyway)
const ids = Z.items.flatMap(it => [...R(it.img).matchAll(/id="([^"]+)"/g)].map(m => m[1]));
ok(new Set(ids).size === ids.length, 'SVG 内 id 不重复');
ok(/<title id="bkTitle">無事之券<\/title>/.test(R('assets/buji-no-ken.svg')) && R('assets/buji-no-ken.svg').includes('>漱玉</text>'), '無事之券有朱印漱玉');
// load order: after the 书匣 exists (presentation.js), content before view; both cached with the same version
const pos = s => html.indexOf(s);
ok(pos('presentation.js') < pos('content/seishin-zou.js?v=1') && pos('content/seishin-zou.js?v=1') < pos('seishin-zou.js?v=1"></script><script src="mountain-model'), 'index 载入顺序');
ok(sw.includes("'content/seishin-zou.js?v=1'") && sw.includes("'seishin-zou.js?v=1'"), '脚本进离线缓存');
// read-only: no storage, no save
const view = R('seishin-zou.js');
ok(!/localStorage|indexedDB|save\(|garden\(\)/.test(view), '只读，不碰存档');
console.log(`seishin-zou: ${n} 项全部通过`);
