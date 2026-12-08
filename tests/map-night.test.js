// 运行：node tests/map-night.test.js
// 山居图的夜：月明かり、灯的作息（常灯明）、星。只测 map-light.js 的纯函数；画面另用 Playwright 截图看过。
const assert = require('node:assert/strict');
const Env = require('../env.js');
const { moonlight, lampPlan, starAlpha } = require('../map-light.js');
const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const clear = ms => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind: 'clear' } }; };
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };

console.log('1. 月明かり（真实月相与月高）');
const full = clear(JST(2026, 12, 24, 23));   // 2026-12-24 望前后，月高约 70°
const dark = clear(JST(2026, 12, 7, 22));    // 朔前两日，月在地平线下
const half = clear(JST(2026, 12, 17, 19));   // 上弦附近，傍晚月在南天
ok(full.moon.illum > .98 && moonlight(full) > .9, '望夜月高：' + moonlight(full));
ok(moonlight(dark) === 0, '朔前月在地平线下：0');
ok(moonlight(half) > 0 && moonlight(half) < moonlight(full) * .4, '上弦月光远不到满月的一半：' + moonlight(half));
ok(moonlight({ ...full, weather: { kind: 'rain' } }) === 0, '雨夜没有月光');
ok(moonlight({ ...full, weather: { kind: 'cloudy' } }) < moonlight(full) * .4, '阴天月光被云遮住大半');
const low = clear(JST(2026, 12, 24, 17, 30));
ok(low.moon.alt < 15 && moonlight(low) < moonlight(full) * .6, '刚升起的满月更暗：月高 ' + low.moon.alt + '°');

console.log('2. 灯的作息');
const at = (zone, extra = {}) => ({ zone, pose: 'sit', ...extra });
let p = lampPlan(1, [at('study'), at('study')], false);
ok(p.study > .8 && p.veranda === 0 && p.bedroom === 0, '两人在书斋：只点书斋');
p = lampPlan(1, [at('veranda'), at('veranda')], false);
ok(p.veranda > .8 && p.study > 0 && p.study < .3, '在廊下：廊下亮，身后书斋透一点');
p = lampPlan(1, [at('bedroom', { pose: 'sleep' }), at('bedroom', { pose: 'sleep' })], true);
ok(p.veranda === 0 && p.study === 0 && p.bedroom === 0, '睡下后屋里的灯全灭');
ok(p.shrine > .4, '小佛堂的常灯明整夜不灭');
p = lampPlan(1, [at('bedroom', { pose: 'sleep' }), at('veranda')], false);
ok(p.veranda > .8 && p.bedroom === 0, '一人先睡下、一人还在廊下：廊下点灯，寝所不点');
{
  // 与正式的作息（companionship.js 随机就寝时刻）一起：找一个「一人已睡、一人未睡」的夜
  const M = require('../mountain-model.js');
  let found = 0;
  for (let i = 0; i < 120 && !found; i++) {
    const date = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
    for (const minutes of [1300, 1310, 1320, 1330]) {
      const s = { pose: 'sleep', away: {}, livingHistory: { seed: 'winter' } };
      const cast = M.cast(s, { date, period: 'night', minutes });
      const up = cast.filter(c => c.pose !== 'sleep');
      if (up.length !== 1) continue;
      const sleeping = cast.every(c => c.away || c.pose === 'sleep');
      const plan = lampPlan(1, cast, sleeping);
      ok(plan[up[0].zone] > 0 && plan.bedroom === 0, '正式作息：还醒着的人所在（' + up[0].zone + '）有灯，寝所无灯');
      found = 1; break;
    }
  }
  ok(found, '120 夜里能找到一人先睡的情形');
}
p = lampPlan(1, [at('road', { away: true }), at('study')], false);
ok(p.study > .8 && p.veranda === 0, '出门的人不点灯，留家的人照常');
p = lampPlan(0, [at('study')], false);
ok(Object.values(p).every(v => v === 0), '白天不点灯');

console.log('3. 星');
ok(starAlpha(dark, 1, moonlight(dark)) > .9, '无月晴夜满天星');
ok(starAlpha(full, 1, moonlight(full)) < .25, '满月夜星被月光冲淡');
ok(starAlpha({ ...dark, weather: { kind: 'cloudy' } }, 1, 0) === 0, '阴天没有星');
ok(starAlpha(dark, 0, 0) === 0, '白天没有星');

console.log(`map-night: ${checks} 项全部通过`);
