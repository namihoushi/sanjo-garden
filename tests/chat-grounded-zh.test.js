// 回归：grounded() 里按说话人分支的日语台词，中文字幕也要跟着分支（650766f water-revisit）。
// 同时检查 chat-engine.js 的 ?v= 在 index.html 和 sw.js 里一致，避免改了脚本、离线缓存还是旧的。
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'chat-engine.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.error('✗ ' + m); } };

// 1. water-revisit：两种说话人各有自己的中文
const line = src.split('\n').find(l => l.includes("'water-revisit'"));
ok(!!line, '找到 water-revisit 那一行');
ok(/beat\(opener==='B'\?'明日も見てみるか。石は逃げぬからな。':'また明日、見に参りましょう。',opener==='B'\?'明日再看一眼？石头又不会跑。':'明日再去看看吧。'/.test(line),
  'water-revisit：尊氏「石头又不会跑」，直义「明日再去看看吧」');

// 2. 一般规则：日语按 opener 分支、且两句语气明显不同（「〜ぬ」「〜か」对「〜ませぬ」「〜しょう」）的 beat，
//    中文不应写成「不会跑」这类只属于一方的口吻……这里只能做弱检查：列出日语分支但中文是单一字面量的 beat，
//    人工确认过的放进白名单（两人都能说的中性句子）。
const neutral = new Set([
  '记得听过这事，什么时辰倒是忘了。', '是啊。不过还不知道今年来的是不是同一只。', '去年松树上来过一只鸟。',
  '我记得去年听你说过，松树上来过鸟。', '雨后和晴日，露在水面的石头果然不一样。', '去年留在根旁的籽发芽了。', '那走路可得留意脚下了。'
]);
const re = /beat\(opener==='[AB]'\?'[^']*':'[^']*','([^']*)'/g;
const single = [...src.matchAll(re)].map(m => m[1]);
const unchecked = single.filter(z => !neutral.has(z));
ok(unchecked.length === 0, '日语分支、中文单一的 beat 都确认过是中性句：' + unchecked.join(' / '));

// 3. 版本号一致
const vHtml = (html.match(/chat-engine\.js\?v=(\d+)/) || [])[1];
const vSw = (sw.match(/chat-engine\.js\?v=(\d+)/) || [])[1];
ok(vHtml && vHtml === vSw, `chat-engine.js 版本 index.html=${vHtml} sw.js=${vSw}`);
ok(Number(vHtml) >= 32, 'chat-engine.js 版本已在 650766f 之后提升');
const swv = (html.match(/sw\.js\?v=(\d+)/) || [])[1];
ok(Number(swv) >= 67 && Number((sw.match(/const CACHE = 'sanjo-v(\d+)-/) || [])[1]) >= 94, 'SW 缓存名和注册版本已提升');

console.log(`chat-grounded-zh: ${n - fail}/${n} 通过`);
if (fail) process.exit(1);
