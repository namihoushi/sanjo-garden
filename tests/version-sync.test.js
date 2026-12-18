// 版本同步（Claude，2026-12-18）：index.html 引用的每个本地脚本和样式表，
//   1. 文件存在；
//   2. 在 sw.js 的离线核心清单 CORE 里，而且 ?v= 与 index.html 完全一致（同一文件只出现一次）；
// 这样第三批之类同时改 index/sw 的发布，只提了一边的版本号时会在这里报出来。
// 不检查「内容改了却没提版本」——那需要人在发布时判断。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"#]+?\.(?:js|css)(?:\?v=\d+)?)"/g)]
  .map(m => m[1]).filter(r => !/^[a-z]+:/i.test(r));
assert.ok(refs.length >= 40, `index.html 里只找到 ${refs.length} 个脚本/样式引用`);

const coreText = sw.match(/const CORE\s*=\s*\[([\s\S]*?)\];/);
assert.ok(coreText, 'sw.js 里找不到 CORE 清单');
const core = [...coreText[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const base = u => u.split('?')[0];

const problems = [];
for (const ref of refs) {
  if (!fs.existsSync(path.join(root, base(ref)))) problems.push(`${ref}：文件不存在`);
  const inCore = core.filter(c => base(c) === base(ref));
  if (!inCore.length) problems.push(`${ref}：不在 sw.js CORE 里`);
  else if (inCore.length > 1) problems.push(`${base(ref)}：CORE 里出现 ${inCore.length} 次（${inCore.join(', ')}）`);
  else if (inCore[0] !== ref) problems.push(`${base(ref)}：index.html 是 ${ref}，sw.js 是 ${inCore[0]}`);
}
const dup = refs.filter((r, i) => refs.findIndex(x => base(x) === base(r)) !== i);
if (dup.length) problems.push(`index.html 重复引用：${dup.join(', ')}`);
assert.deepEqual(problems, [], '\n' + problems.join('\n'));

// 注册 SW 时的 ?v= 与缓存名都要有（提版本时两者一起变，旧缓存才会被 activate 清掉）
assert.match(html, /serviceWorker\.register\('sw\.js\?v=\d+'\)/);
assert.match(sw, /const CACHE = 'sanjo-v\d+[-\w]*'/);
console.log(`version sync: ${refs.length} 个脚本/样式与 sw.js CORE 一致`);
