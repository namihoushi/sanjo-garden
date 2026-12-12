// 运行：node tests/scenery.test.js
// 山居图の景物（Claude，2026-12-12）：随季节变化的部分都是日期的纯函数，这里按镰仓一带的物候检查。
const assert = require('node:assert/strict');
const { kaki, susuki, hatake, kari, momiji, sakura } = require('../map-scenery.js');
const Env = require('../env.js');
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };
const g = (iso, h = 13) => Env.at(Date.parse(iso + 'T' + String(h).padStart(2, '0') + ':00:00+09:00'));

console.log('柿');
ok(kaki('2027-04-20') === 'wakaba' && kaki('2027-07-01') === 'leaf', '四月新叶，夏天绿叶');
ok(kaki('2026-10-20') === 'fruit' && kaki('2026-11-15') === 'fruit', '十月到十一月中旬结果');
ok(kaki('2026-12-12') === 'kimori' && kaki('2027-01-10') === 'kimori', '叶落后留一个果给树（木守り），到一月中旬');
ok(kaki('2027-02-15') === 'bare' && kaki('2027-04-01') === 'bare', '二三月光秃');
console.log('薄');
ok(susuki('2026-09-20') === 'ho' && susuki('2026-11-20') === 'ho', '白露以后抽穗（尾花），到十一月底');
ok(susuki('2026-12-12') === 'kare' && susuki('2027-02-20') === 'kare', '冬天是枯れ尾花');
ok(susuki('2027-04-01') === 'mebae' && susuki('2027-06-01') === 'ao', '春天割过后发新芽，夏天青叶');
console.log('楓・山桜');
ok(momiji('2026-11-25') === 'koyo' && momiji('2026-12-01') === 'koyo', '镰仓的红叶在十一月下旬到十二月初');
ok(momiji('2026-12-12') === 'chiri', '十二月中旬散り紅葉');
ok(momiji('2027-01-15') === 'bare' && momiji('2027-04-10') === 'mebuki' && momiji('2027-07-01') === 'ao', '冬天光秃，四月芽吹，夏天青叶');
ok(sakura('2027-03-30') === 'hana' && sakura('2027-04-15') === 'hazakura', '三月底到四月初开花，之后叶桜');
ok(sakura('2026-12-12') === 'bare' && sakura('2026-11-01') === 'koyo', '秋天叶子转黄，冬天光秃');
console.log('畑');
ok(hatake('2026-12-12') === 'fuyu' && hatake('2027-02-28') === 'fuyu' && hatake('2027-03-15') === 'ao', '十二月到二月是稀疏的冬菜');
console.log('雁');
ok(kari(g('2026-12-12')) === (g('2026-12-12').weather.kind !== 'rain' && g('2026-12-12').weather.kind !== 'snow'), '十二月白天：除非雨雪，有雁');
ok(!kari(g('2026-12-12', 23)), '夜里没有雁');
ok(!kari(g('2027-07-10')), '夏天没有雁');
let seen = 0;
for (let d = 0; d < 365; d++) {
  const t = Date.parse('2026-06-01T13:00:00+09:00') + d * 864e5, x = Env.at(t);
  if (kari(x)) { seen++; assert.ok(!['rain', 'snow'].includes(x.weather.kind)); }
}
ok(seen > 120 && seen < 190, '一年里大约寒露到清明之间的晴阴日有雁（' + seen + ' 天）');
console.log(`scenery: ${n} 项全部通过`);
