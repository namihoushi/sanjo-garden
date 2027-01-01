// 运行：node tests/map-night.test.js
// 山居图的夜：月明かり、灯的作息（常灯明）、星。只测 map-light.js 的纯函数；画面另用 Playwright 截图看过。
const assert = require('node:assert/strict');
const Env = require('../env.js');
const { NIWA_WATER, hiIro, irihi, hidamariIro, soraIro, yamagiwa, tooyama, YAMA_ART, frost, frostSeason, tsukishiro, moonlight, lampPlan, starAlpha, roomLamp, shojiSun, SHOJI, SUKIMA, sukima, engawaSun, ENGAWA, teriKaeshi, kumori, AMAOCHI, amaochi, madoKumori, kumoriNiwa, KUMORI_WATER, kumoriShoji, yuki, yane, matsu, MATSU_YUKI, PINES, PINE_TOP } = require('../map-light.js');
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
      // 2026-12-13 起（《存在しない夜》修复）：21:00 后醒着的人也在寝所，灯台点到最后一人躺下
      ok(up[0].zone === 'bedroom' && plan.bedroom > 0, '正式作息：一人已睡、一人还醒着坐在寝所：寝所灯台亮着');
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

console.log('4. 寝所近景的灯台（与山居图同一份灯的作息）');
ok(roomLamp(lampPlan(0, [at('bedroom')], false), 'bedroom') === 0, '白天灯台不点');
ok(roomLamp(lampPlan(1, [at('bedroom', { pose: 'sleep' }), at('bedroom', { pose: 'sleep' })], true), 'bedroom') === 0, '两人睡下后灯台熄灭');
ok(roomLamp(lampPlan(1, [at('bedroom', { pose: 'sleep' }), at('veranda')], false), 'bedroom') === 0, '一人睡下、一人在廊下：寝所灯台不点');
ok(roomLamp(lampPlan(1, [at('bedroom'), at('study')], false), 'bedroom') === 1, '有人醒着待在寝所：灯台全亮');
ok(roomLamp(lampPlan(.5, [at('bedroom')], false), 'bedroom') === .5, '薄暮：灯随天色渐亮');
{
  // 拂晓 6:30（12 月，日出前）：按正式作息，灯台不该亮
  const g = clear(JST(2026, 12, 10, 6, 30));
  const M = require('../mountain-model.js');
  const cast = M.cast({ pose: 'sleep', away: {}, livingHistory: { seed: 'winter' } }, { date: '2026-12-10', period: g.period, minutes: 390 });
  const darkness = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
  ok(roomLamp(lampPlan(darkness, cast, cast.every(c => c.away || c.pose === 'sleep')), 'bedroom') === 0, '12-10 拂晓 6:30（太阳高度 ' + g.sun.alt + '°）灯台不亮');
}

console.log('5. 障子上的日光（深檐：冬天照进屋里深处，夏天照不进来）');
{
  const w = shojiSun(clear(JST(2026, 12, 21, 12))), e = shojiSun(clear(JST(2026, 3, 21, 12))), su = shojiSun(clear(JST(2026, 6, 21, 12)));
  ok(w.k > .5 && w.lit > .8, '冬至正午：障子几乎整面受光（lit ' + w.lit + '）');
  ok(w.far >= 2.5, '冬至正午：榻榻米上的光照到 ' + w.far + ' m 深');
  ok(e.lit > .2 && e.lit < .7 && e.line < SHOJI.top, '春分正午：上部是檐影，只有下半部受光（影线 ' + e.line + ' m）');
  ok(e.far < w.far, '春分的光比冬至浅');
  ok(su.k === 0 && su.lit === 0, '夏至正午：被屋檐挡住，障子上没有直射光');
  const am = shojiSun(clear(JST(2026, 12, 21, 10))), pm = shojiSun(clear(JST(2026, 12, 21, 14, 30)));
  ok(am.slant < 0 && pm.slant > 0, '上午光斑偏右，下午偏左（slant ' + am.slant + ' / ' + pm.slant + '）');
  ok(shojiSun({ ...clear(JST(2026, 12, 21, 12)), weather: { kind: 'cloudy' } }).k === 0, '阴天没有直射光');
  ok(shojiSun(clear(JST(2026, 12, 21, 22))).k === 0, '夜里没有');
  ok(shojiSun(clear(JST(2026, 6, 21, 6))).k === 0, '夏天的朝阳从房子侧面来：照不到朝南的障子');
  // 全年：照进屋里的日光集中在冬半年
  let winter = 0, summer = 0;
  for (let d = 0; d < 365; d++) {
    const t = JST(2026, 1, 1, 12) + d * 864e5, m = new Date(t + 9 * 3600e3).getUTCMonth() + 1;
    const r = shojiSun(clear(t));
    if ([11, 12, 1].includes(m)) winter += r.far; if ([5, 6, 7].includes(m)) summer += r.far;
    assert.ok(r.near <= r.far && r.far <= SHOJI.depth && r.k >= 0 && r.k <= 1);
  }
  ok(winter > 5 * summer, '全年正午：11–1 月的光斑深度合计是 5–7 月的 5 倍以上（' + winter.toFixed(0) + ' / ' + summer.toFixed(0) + '）');
}

console.log('5b. 障子を開けて：书斋拉开的那一扇，日光直接照进来（study-bay.js 的缺口与簾）');
{
  const bay = require('../study-bay.js');
  ok(SUKIMA.gap === bay.GAP, '缺口宽度与 study-bay.js 一致（' + SUKIMA.gap + '）');
  const w = clear(JST(2026, 12, 21, 12)), sh = shojiSun(w);
  ok(sukima(w, { open: false, drop: 19 }).k === 0 && sukima(w, null).k === 0, '关着的障子：没有直射');
  const hi = sukima(w, { open: true, drop: 19 }), mid = sukima(w, { open: true, drop: 66 }), lo = sukima(w, { open: true, drop: 135 });
  ok(hi.k === sh.k && hi.near === sh.near && hi.far === sh.far, '直射光斑与纸上光同一个剖面角（近 ' + hi.near + ' / 远 ' + hi.far + ' m）');
  ok(hi.hem > mid.hem && mid.hem > lo.hem && lo.hem > SHOJI.sill, '簾放得越低，簾脚越低（' + [hi.hem, mid.hem, lo.hem].join(' / ') + ' m）');
  ok(lo.clear < mid.clear && mid.clear <= hi.clear && lo.near < lo.clear, '簾放低：清亮的直射光斑变浅（' + [hi.clear, mid.clear, lo.clear].join(' / ') + ' m）');
  ok(lo.far === sh.far, '簾后的光（簾の影）仍落到原来的最深处');
  ok(sukima(clear(JST(2026, 6, 21, 12)), { open: true, drop: 19 }).k === 0, '夏至正午：开着也照不进来（深檐）');
  ok(sukima({ ...w, weather: { kind: 'cloudy' } }, { open: true, drop: 19 }).k === 0, '阴天：没有直射');
  for (let d = 0; d < 365; d += 7) for (const h of [9, 12, 15]) for (const drop of [19, 66, 135]) {
    const g = clear(JST(2026, 1, 1, h) + d * 864e5), r = sukima(g, { open: true, drop });
    assert.ok(r.near <= r.clear && r.clear <= r.far && r.far <= SHOJI.depth);
  }
}

console.log('6. 月白（つきしろ）：十九夜，月出之前东边的天先亮起来');
{
  const darkOf = g => Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
  const ts = g => tsukishiro(g, darkOf(g));
  const evs = Env.fixedEvents(JST(2026, 1, 1), JST(2027, 12, 31)).filter(e => e.moonrise);
  ok(evs.length >= 20, '两年里有 ' + evs.length + ' 个有月出时刻的十九夜');
  let before = 0, peak = 0, after = 0, early = 0;
  for (const e of evs) {
    const at = m => clear(e.moonrise + m * 60e3);
    const b = at(-25), r = at(0), h = at(-120), a = at(90);
    if (ts(b) > .2) before++;            // 月出前 25 分钟已经泛白
    if (ts(r) >= ts(b)) peak++;           // 越接近月出越亮
    if (ts(a) === 0) after++;             // 月亮升高以后交给月亮本身
    if (ts(h) === 0) early++;             // 两小时前还什么都没有
    assert.ok(r.moon.alt < 1.5, '月出时刻月高接近 0：' + r.moon.alt);
  }
  ok(before === evs.length, '每个十九夜：月出前 25 分钟东边已经泛白（' + before + '/' + evs.length + '）');
  ok(peak === evs.length, '越接近月出越亮');
  ok(after === evs.length && early === evs.length, '月出前两小时、月出后一个半小时都没有');
  const e = evs[0], r = clear(e.moonrise - 10 * 60e3);
  ok(r.moon.az > 45 && r.moon.az < 135, '泛白的位置在东边（方位 ' + r.moon.az + '°）');
  ok(tsukishiro({ ...r, weather: { kind: 'rain' } }, 1) === 0 && tsukishiro({ ...r, weather: { kind: 'snow' } }, 1) === 0, '雨雪夜没有');
  ok(tsukishiro({ ...r, weather: { kind: 'cloudy' } }, 1) < tsukishiro(r, 1) * .4, '阴天只有一点点');
  ok(tsukishiro(r, 0) === 0, '白天（太阳没落下）没有');
  ok(tsukishiro({ ...r, moon: { ...r.moon, illum: .3 } }, 1) === 0, '细月不会让天泛白');
}

console.log('霜の朝');
{
  const w = Env._internal.weather;
  const morning = (y, m, d, h, mi = 0) => clear(JST(y, m, d, h, mi));
  ok(frostSeason('2026-11-10') === 0 && frostSeason('2026-04-05') === 0 && frostSeason('2027-07-01') === 0, '十一月上旬以前、四月以后没有霜');
  ok(frostSeason('2026-12-25') === 1 && frostSeason('2027-01-20') === 1 && frostSeason('2027-02-15') === 1, '十二月下旬到二月中旬最重');
  ok(frostSeason('2026-11-30') > 0 && frostSeason('2026-11-30') < 1 && frostSeason('2027-03-10') > 0 && frostSeason('2027-03-10') < 1, '初霜、晚霜前后渐变');
  const dawn = morning(2027, 1, 15, 6, 30), nine = morning(2027, 1, 15, 9, 30), noon = morning(2027, 1, 15, 12), eve = morning(2027, 1, 15, 22);
  ok(frost(dawn, 'clear') === 1, '一月晴朗的拂晓满地霜（日高 ' + dawn.sun.alt + '°）');
  ok(frost(nine, 'clear') === 0, '太阳升到 20° 以上就化了（9:30 日高 ' + nine.sun.alt + '°）');
  ok(frost(noon, 'clear') === 0 && frost(eve, 'clear') === 0, '正午、夜里十点没有');
  const eight = morning(2027, 1, 15, 8, 15);
  ok(frost(eight, 'clear') > 0 && frost(eight, 'clear') < 1, '日出后渐渐化开（8:15 ' + frost(eight, 'clear') + '）');
  ok(frost({ ...dawn, weather: { kind: 'cloudy' } }, 'clear') === 0, '当天阴天没有');
  ok(frost(dawn, 'rain') === 0 && frost(dawn, 'snow') === 0, '前一天下雨、下雪没有');
  ok(frost(dawn, 'cloudy') === .5, '前一天阴，夜里半遮：减半');
  ok(frost(morning(2027, 6, 15, 4, 30), 'clear') === 0, '夏天的清晨没有');
  // 日陰の霜：日陰里化得晚（太阳升到 SHIMO_KAGE° 才化尽），但不会比向阳处更早出现、更浓
  const { SHIMO_KAGE } = require('../map-light.js');
  ok(SHIMO_KAGE > 20 && frost(nine, 'clear', SHIMO_KAGE) > 0 && frost(nine, 'clear', SHIMO_KAGE) < 1, '9:30 向阳处化尽，日陰还剩 ' + frost(nine, 'clear', SHIMO_KAGE));
  ok(frost(dawn, 'clear', SHIMO_KAGE) === 1 && frost(eight, 'clear', SHIMO_KAGE) > frost(eight, 'clear'), '拂晓一样满，8:15 日陰更浓');
  ok(frost(noon, 'clear', SHIMO_KAGE) === 0 && frost(dawn, 'rain', SHIMO_KAGE) === 0 && frost({ ...dawn, weather: { kind: 'cloudy' } }, 'clear', SHIMO_KAGE) === 0, '日陰的霜：正午、雨后、阴天同样没有');
  // 一个冬天（2026-12 ～ 2027-02）按真实天气：07:00 有霜的早晨
  let n = 0, total = 0;
  for (let t = JST(2026, 12, 1, 7); t < JST(2027, 3, 1, 7); t += 864e5) { total++; if (frost(Env.at(t), w(t - 864e5).kind) > .5) n++; }
  ok(n >= 25 && n <= 60, '一个冬天大约每两三天一次霜（' + n + '/' + total + ' 个早晨）');
}

console.log('縁側の日だまり（廊下近景：冬天整条晒到，夏天在檐影里）');
{
  const at = (m, d, h, mi = 0) => engawaSun(clear(JST(2026, m, d, h, mi)));
  const ws = at(12, 21, 12), eq = at(3, 21, 12), may = at(5, 10, 12), su = at(6, 21, 12);
  ok(ws.k > .5 && ws.lit === 1 && ws.edge > 3, '冬至正午：整条廊下都晒到，光一直照进屋里（檐影在 ' + ws.edge + ' m）');
  ok(eq.lit === 1 && eq.edge > ENGAWA.depth && eq.edge < 1.5, '春分正午：刚好晒满（檐影在 ' + eq.edge + ' m）');
  ok(may.lit > 0 && may.lit < .4, '五月正午：只有外侧一小条（' + may.lit + '）');
  ok(su.k === 0 && su.lit === 0, '夏至正午：整条在檐影里');
  ok([9, 12, 15].every(h => at(6, 21, h).k === 0) && [9, 12, 15].every(h => at(12, 21, h).lit === 1), '夏至全天阴凉，冬至 9/12/15 时都晒满');
  const am = at(12, 21, 10), pm = at(12, 21, 14, 30);
  ok(am.slant < 0 && pm.slant > 0, '上午柱影偏右，下午偏左（slant ' + am.slant + ' / ' + pm.slant + '）');
  ok(engawaSun({ ...clear(JST(2026, 12, 21, 12)), weather: { kind: 'cloudy' } }).k === 0 && at(12, 21, 22).k === 0, '阴天、夜里没有');
  // 全年正午：晒到的天数集中在秋分到春分
  let winterDays = 0, summerDays = 0;
  for (let d = 0; d < 365; d++) {
    const t = JST(2026, 1, 1, 12) + d * 864e5, m = new Date(t + 9 * 3600e3).getUTCMonth() + 1, r = engawaSun(clear(t));
    assert.ok(r.lit >= 0 && r.lit <= 1 && r.k >= 0 && r.k <= 1);
    if ([11, 12, 1].includes(m) && r.lit === 1) winterDays++;
    if (m === 6 && r.lit > 0) summerDays++;
  }
  ok(winterDays >= 90 && summerDays === 0, '11–1 月正午每天都晒满（' + winterDays + ' 天），六月正午一天也晒不到');
}

console.log('夏の照り返し（廊下近景：夏天院子耀眼、廊下阴凉，冬天院子只是柔和地亮）');
{
  const at = (m, d, h, mi = 0) => teriKaeshi(clear(JST(2026, m, d, h, mi)));
  const su = at(6, 21, 12), eq = at(3, 21, 12), ws = at(12, 21, 12);
  ok(su.glare > .9 && eq.glare > .6 && eq.glare < .75 && ws.glare > .2 && ws.glare < .35,
    '正午的照り返し：夏至 ' + su.glare + ' > 春分 ' + eq.glare + ' > 冬至 ' + ws.glare);
  ok(su.shade === su.glare && ws.shade === 0, '夏至正午整条廊下在檐下阴凉里（' + su.shade + '），冬至正午廊下晒满、没有阴凉层');
  const may = at(5, 10, 12);
  ok(may.shade > 0 && may.shade < may.glare, '五月正午：外侧晒到，里侧阴凉（' + may.shade + ' / ' + may.glare + '）');
  ok(at(6, 21, 5, 30).glare < .1 && at(6, 21, 18, 30).glare < .1, '夏至清晨、傍晚太阳在屋后，院子不刺眼');
  ok(teriKaeshi({ ...clear(JST(2026, 6, 21, 12)), weather: { kind: 'cloudy' } }).glare === 0 && at(6, 21, 22).glare === 0, '阴天、夜里没有');
  for (let d = 0; d < 365; d += 3) for (const h of [6, 9, 12, 15, 18]) {
    const r = teriKaeshi(clear(JST(2026, 1, 1, h) + d * 864e5));
    assert.ok(r.glare >= 0 && r.glare <= 1 && r.shade >= 0 && r.shade <= r.glare);
  }
}

console.log('曇り・雨の廊下（廊下近景：阴天、雨天的院子灰一些，雨天廊下外缘被打湿）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const noon = JST(2026, 6, 21, 12), night = JST(2026, 6, 21, 23), dawn = JST(2026, 12, 21, 6, 55);
  const cl = kumori(w(noon, 'cloudy')), rn = kumori(w(noon, 'rain'));
  ok(cl.dull === .6 && rn.dull === 1, '白天：阴天灰 ' + cl.dull + '，雨天灰 ' + rn.dull);
  ok(cl.wet === 0 && rn.wet === 1 && kumori(w(night, 'rain')).wet === 1, '只有下雨时廊下外缘湿，夜里也湿');
  ok(kumori(w(night, 'cloudy')).dull === 0 && kumori(w(night, 'rain')).dull === 0, '夜里不加灰（暗处已经够暗）');
  const d = kumori(w(dawn, 'cloudy')).dull;
  ok(d > 0 && d < .6, '冬至日出后不久：随天色渐渐加上（' + d + '）');
  // 太阳 4° 以上保持全量，4°→−2° 淡出（旧的 10°→−2° 比天光退得快，雨天日落前廊下反而先亮）
  const alt = (kind, a) => kumori({ weather: { kind }, sun: { alt: a } }).dull;
  ok(alt('rain', 4) === 1 && alt('rain', 9) === 1 && alt('cloudy', 5) === .6 && alt('rain', -2) === 0 && alt('rain', 1) === .5,
    '雨天灰幕：4° 以上全量，1° 一半，−2° 为 0');
  ok(['clear', 'snow'].every(k => { const r = kumori(w(noon, k)); return r.dull === 0 && r.wet === 0; }), '晴天、雪天不动（雪的白不压灰）');
  // 和晴天的光影互斥：灰幕出现时，日だまり、照り返し都没有
  for (let d = 0; d < 365; d += 5) for (const h of [7, 12, 17]) for (const k of ['clear', 'cloudy', 'rain', 'snow']) {
    const g = w(JST(2026, 1, 1, h) + d * 864e5, k), r = kumori(g);
    assert.ok(r.dull >= 0 && r.dull <= 1 && (r.wet === 0 || r.wet === 1));
    if (r.dull || r.wet) assert.ok(engawaSun(g).k === 0 && teriKaeshi(g).glare === 0);
  }
  ok(true, '全年 × 7／12／17 时 × 四种天气：取值在范围内，灰幕和晴天光影不同时出现');
}

console.log('曇り・雨の窓景（炉端、小佛堂连子窗里的山：和廊下院子同样的灰幕）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const noon = JST(2027, 1, 12, 10, 30), night = JST(2027, 1, 12, 22);
  ok(madoKumori(w(noon, 'rain')) === .4 && madoKumori(w(noon, 'cloudy')) === .24, '白天：雨 .4，阴 .24（= .4 × kumori().dull，和廊下 .cs-dull 一样）');
  ok(['clear', 'snow'].every(k => madoKumori(w(noon, k)) === 0) && madoKumori(w(night, 'rain')) === 0, '晴天、雪天、夜里为 0');
  ok(madoKumori(w(noon, 'cloudy'), { lying: 1 }) === 0 && madoKumori(w(noon, 'rain'), { lying: .5 }) === .2, '积雪的白不压灰（× (1 − lying)）');
  for (let d = 0; d < 365; d += 5) for (const h of [7, 12, 17]) for (const k of ['clear', 'cloudy', 'rain', 'snow']) {
    const g = w(JST(2026, 1, 1, h) + d * 864e5, k);
    assert.equal(madoKumori(g), +(.4 * kumori(g).dull).toFixed(3));
  }
  ok(true, '全年 × 7／12／17 时 × 四种天气：和廊下灰幕同步');
}

console.log('曇り・雨の水辺・松径（溪边、松径近景：阴雨天白天地面、松、水压同一层灰）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const noon = JST(2027, 1, 12, 10, 30), night = JST(2027, 1, 12, 22);
  ok(kumoriNiwa(w(noon, 'rain')) === .4 && kumoriNiwa(w(noon, 'cloudy')) === .24, '白天：雨 .4，阴 .24（和廊下院子、窗景同强度）');
  ok(['clear', 'snow', 'yukiake'].every(k => kumoriNiwa(w(noon, k)) === 0) && kumoriNiwa(w(night, 'rain')) === 0, '晴天、雪天、夜里为 0');
  ok(kumoriNiwa(w(noon, 'rain'), { lying: 1 }) === 0, '积雪的白不压灰');
  ok(KUMORI_WATER > NIWA_WATER && KUMORI_WATER <= 1, `水面压灰比入り日多（${KUMORI_WATER} > ${NIWA_WATER}）：灰天下的水本就是灰的`);
}

console.log('曇り・雨の障子（书斋、寝所近景：阴雨雪天白天障子发灰、房间略暗）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const noon = JST(2027, 1, 12, 10, 30), night = JST(2027, 1, 12, 22), dawn = JST(2026, 12, 21, 6, 55);
  const rn = kumoriShoji(w(noon, 'rain')), cl = kumoriShoji(w(noon, 'cloudy')), sn = kumoriShoji(w(noon, 'snow'));
  ok(rn === 1 && cl === .6 && sn === .5, '白天：雨 ' + rn + '，阴 ' + cl + '，雪 ' + sn);
  ok(kumoriShoji(w(noon, 'clear')) === 0, '晴天不动（障子の日差し照旧）');
  ok(['rain', 'cloudy', 'snow'].every(k => kumoriShoji(w(night, k)) === 0), '夜里不加（暗处已经够暗）');
  const d = kumoriShoji(w(dawn, 'rain'));
  ok(d > 0 && d < 1, '冬至日出后不久：随天色渐渐加上（' + d + '）');
  {
    const at = (alt, kind) => kumoriShoji({ sun: { alt }, weather: { kind } });
    ok(at(4, 'rain') === 1 && at(8, 'cloudy') === .6 && at(-2, 'rain') === 0 && at(1, 'rain') === .5,
      '太阳 4° 以上保持全量，4°→−2° 淡出，−2° 以下（点灯的时刻）为 0');
    for (let a = 30; a > -10; a -= .5) assert.ok(at(a - .5, 'rain') <= at(a, 'rain'));
  }
  for (let d = 0; d < 365; d += 5) for (const h of [7, 12, 17]) for (const k of ['clear', 'cloudy', 'rain', 'snow']) {
    const g = w(JST(2026, 1, 1, h) + d * 864e5, k), r = kumoriShoji(g);
    assert.ok(r >= 0 && r <= 1);
    if (r) assert.ok(shojiSun(g).k === 0);
  }
  ok(true, '全年 × 7／12／17 时 × 四种天气：取值在范围内，和障子の日差し不同时出现');
}

console.log('雪明かり（雪天和雪后：院子积雪、白天反光到廊下，夜里雪自己发亮）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const D = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  ok(['clear', 'cloudy', 'rain'].every(k => yuki(w(D(9), k), 'clear').lying === 0) && yuki(w(D(9), 'clear'), null).lying === 0, '没下雪、前一天也没下雪：没有积雪');
  ok(yuki(w(D(9), 'rain'), 'snow').lying === 0, '雪后下雨：雪被冲掉');
  const s1 = yuki(w(D(1), 'snow'), 'clear'), s12 = yuki(w(D(12), 'snow'), 'clear');
  ok(s1.lying > .4 && s1.lying < .6 && s12.lying === 1 && yuki(w(D(12), 'snow'), 'snow').lying === 1, '下雪当天：半夜开始积，上午就白了（' + s1.lying + ' → ' + s12.lying + '）');
  const a9 = yuki(w(D(9), 'clear'), 'snow'), a16 = yuki(w(D(16), 'clear'), 'snow'), a23 = yuki(w(D(23), 'clear'), 'snow');
  ok(a9.lying === 1 && a16.lying > .4 && a16.lying < .6 && a23.lying === 0, '雪后放晴：上午还白，午后化开，夜里化尽（' + a9.lying + ' / ' + a16.lying + ' / ' + a23.lying + '）');
  ok(yuki(w(D(23), 'cloudy'), 'snow').lying > 0 && yuki(w(D(23), 'cloudy'), 'snow').lying < .2, '雪后阴天化得慢些');
  ok(a9.boards > .8 && a9.garden > .8 && s12.boards < a9.boards, '雪后晴朝：院子最白、廊下的反光最强，比下雪当天亮');
  const n = yuki(w(D(22), 'snow'), 'clear');
  ok(n.boards === 0 && n.garden > .3 && n.garden < .4, '雪夜：没有反光，雪自己微微发亮（' + n.garden + '）');
  const full = JST(2026, 12, 25, 3), nf = yuki(w(full, 'clear'), 'snow'), nc = yuki(w(full, 'cloudy'), 'snow');
  ok(nf.lying > 0 && nf.garden / nf.lying > .8, '雪后放晴的后半夜、满月当空：雪明かり更亮（' + nf.garden + '）');
  ok(nc.garden < nf.garden, '同一夜阴天：比满月下暗');
  for (let d = 0; d < 120; d += 2) for (const h of [0, 6, 9, 12, 15, 18, 21]) for (const k of ['clear', 'cloudy', 'snow']) for (const pv of ['clear', 'snow']) {
    const r = yuki(w(JST(2026, 12, 1, h) + d * 864e5, k), pv);
    assert.ok(r.lying >= 0 && r.lying <= 1 && r.garden >= 0 && r.garden <= r.lying && r.boards >= 0 && r.boards <= r.lying);
  }
  ok(true, '冬天 × 一天七个时刻 × 天气 × 前一天：取值都在范围内，亮度不超过积雪');
}

console.log('雪の屋根（屋顶的雪：比地面先白，晴天先化，阴天和地面一起留着）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const D = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  ok(['clear', 'cloudy', 'rain'].every(k => yane(w(D(12), k), 'clear') === 0) && yane(w(D(9), 'rain'), 'snow') === 0, '没有积雪就没有屋顶的雪；雪后下雨冲掉');
  const s1 = yane(w(D(1), 'snow'), 'clear');
  ok(s1 > yuki(w(D(1), 'snow'), 'clear').lying && yane(w(D(12), 'snow'), 'clear') === 1, '下雪当天：屋顶比地面先白，正午全白（' + s1 + '）');
  const a9 = yane(w(D(9), 'clear'), 'snow'), a16 = yane(w(D(16), 'clear'), 'snow'), a23 = yane(w(D(23), 'clear'), 'snow');
  ok(a9 === 1 && a16 > 0 && a16 < yuki(w(D(16), 'clear'), 'snow').lying && a23 === 0, '雪后放晴：上午全白，午后比地面化得快，夜里没了（' + a9 + ' / ' + a16 + '）');
  const c23 = yane(w(D(23), 'cloudy'), 'snow');
  ok(c23 > 0 && c23 >= yuki(w(D(23), 'cloudy'), 'snow').lying, '雪后阴天：屋顶的雪和地面一起留到夜里');
  for (let d = 0; d < 120; d += 2) for (const h of [0, 6, 9, 12, 15, 18, 21]) for (const k of ['clear', 'cloudy', 'rain', 'snow']) for (const pv of ['clear', 'snow', null]) {
    const g = w(JST(2026, 12, 1, h) + d * 864e5, k), r = yane(g, pv);
    assert.ok(r >= 0 && r <= 1 && (yuki(g, pv).lying > 0 || r === 0));
  }
  ok(true, '冬天 × 七个时刻 × 四种天气 × 前一天：取值在 0–1，没有积雪时一定是 0');
}

console.log('松の雪（松上的雪：比地面晚白，晴天比屋顶先落，阴天和夜里留着；松的位置和素材一致）');
{
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const D = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  ok(['clear', 'cloudy', 'rain'].every(k => matsu(w(D(12), k), 'clear') === 0) && matsu(w(D(9), 'rain'), 'snow') === 0, '没有积雪就没有松上的雪；雪后下雨冲掉');
  const s1 = matsu(w(D(1), 'snow'), 'clear'), s5 = matsu(w(D(5), 'snow'), 'clear');
  ok(s1 < yuki(w(D(1), 'snow'), 'clear').lying && s5 < yuki(w(D(5), 'snow'), 'clear').lying && matsu(w(D(12), 'snow'), 'clear') === 1 && matsu(w(D(3), 'snow'), 'snow') === 1,
    '下雪当天：松比地面晚白，正午全白；连日下雪一直白（' + s1 + ' / ' + s5 + '）');
  const a9 = matsu(w(D(9), 'clear'), 'snow'), a14 = matsu(w(D(14), 'clear'), 'snow'), a16 = matsu(w(D(16), 'clear'), 'snow');
  ok(a9 === 1 && a14 > 0 && a14 < yane(w(D(14), 'clear'), 'snow') && a16 < yane(w(D(16), 'clear'), 'snow') && matsu(w(D(23), 'clear'), 'snow') === 0,
    '雪后放晴：上午还白，午后比屋顶先落，夜里没了（' + a9 + ' / ' + a14 + ' / ' + a16 + '）');
  const c20 = w(D(20), 'cloudy');
  ok(matsu(c20, 'snow') > 0 && matsu(c20, 'snow') === yuki(c20, 'snow').lying, '雪后阴天：松上的雪和地面一起留到夜里');
  ok(['clear', 'cloudy'].every(k => matsu(w(JST(2027, 1, 20, 7), k), 'clear') === 0), '霜の朝不会出现松の雪');
  for (let d = 0; d < 120; d += 2) for (const h of [0, 6, 9, 12, 15, 18, 21]) for (const k of ['clear', 'cloudy', 'rain', 'snow']) for (const pv of ['clear', 'snow', null]) {
    const g = w(JST(2026, 12, 1, h) + d * 864e5, k), r = matsu(g, pv);
    assert.ok(r >= 0 && r <= 1 && (yuki(g, pv).lying > 0 || r === 0) && (g.weather.kind === 'snow' || r <= Math.max(yane(g, pv), yuki(g, pv).lying)));
  }
  ok(true, '冬天 × 七个时刻 × 四种天气 × 前一天：取值在 0–1，没有积雪时一定是 0，不下雪时不比屋顶或地面更白');
  // 素材一致性：GPT 以后改 mountain-print.svg 的松时，这里提醒同步 map-light.js 的 PINES / PINE_TOP
  const svg = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/mountain-print.svg'), 'utf8');
  const uses = [...svg.matchAll(/<use href="#pine" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"\/>/g)].map(m => m.slice(1).map(Number));
  assert.deepEqual(uses, PINES, 'mountain-print.svg 的 <use href="#pine"> 和 map-light.js 的 PINES 不一致');
  ok(uses.length === 22, '松的位置和缩放与 mountain-print.svg 一致（' + uses.length + ' 棵）');
  const sym = svg.match(/<g id="pine"[\s\S]*?<\/g>/)[0];
  ok(sym.includes('<path d="' + PINE_TOP + '" stroke="#829171"'), '树冠上沿的高光线与 #pine 素材一致');
}

console.log('入り日の色：日越低越暖，冬天下午早早就变红');
{
  const lum = c => parseInt(c.slice(5, 7), 16); // blue channel: lower = warmer
  ok(hiIro(40)[0] === '#fff1c0' && hiIro(12)[0] === '#fff1c0', '12° 以上仍是原来的淡黄：' + hiIro(40)[0]);
  ok(lum(hiIro(2)[0]) < lum(hiIro(6)[0]) && lum(hiIro(6)[0]) < lum(hiIro(11)[0]), '越接近山脊越红：' + hiIro(11)[0] + ' → ' + hiIro(6)[0] + ' → ' + hiIro(2)[0]);
  ok(hiIro(-1)[0] === hiIro(2)[0] || lum(hiIro(-1)[0]) <= lum(hiIro(2)[0]), '地平线下不会超出范围');
  const noonW = Env.at(JST(2026, 12, 22, 11, 40)), pmW = Env.at(JST(2026, 12, 22, 15, 40)), pmS = Env.at(JST(2027, 6, 21, 15, 40));
  ok(hiIro(noonW.sun.alt)[0] === '#fff1c0', '冬至正午（日高 ' + noonW.sun.alt.toFixed(1) + '°）不变色');
  ok(lum(hiIro(pmW.sun.alt)[0]) < 170 && hiIro(pmS.sun.alt)[0] === '#fff1c0',
    '同是 15:40：冬至日高 ' + pmW.sun.alt.toFixed(1) + '° 已经发红，夏至日高 ' + pmS.sun.alt.toFixed(1) + '° 还是白日');
}

console.log('入り日の照り：日低时整张图泛一层暖色，晚比早浓，阴雨没有');
{
  const G = (alt, minutes, kind = 'clear') => ({ sun: { alt }, minutes, weather: { kind } });
  ok(irihi(G(12, 900)).op === 0 && irihi(G(40, 720)).op === 0, '日高 12° 以上没有（与日轮变色的起点相同）');
  ok(irihi(G(-2, 1000)).op === 0 && irihi(G(-20, 0)).op === 0, '日落 2° 以下、夜里没有');
  ok(irihi(G(2, 1000)).op > irihi(G(6, 1000)).op && irihi(G(6, 1000)).op > irihi(G(9, 1000)).op && irihi(G(2, 1000)).op <= .22, '越接近山脊越浓：' + [9, 6, 2].map(a => irihi(G(a, 1000)).op).join(' → '));
  ok(irihi(G(3, 1000)).op > irihi(G(3, 400)).op && irihi(G(3, 1000)).color !== irihi(G(3, 400)).color, '入り日比朝日浓、颜色不同');
  ok(['cloudy', 'rain', 'snow'].every(k => irihi(G(3, 1000, k)).op === 0), '阴、雨、雪天没有');
  let worst = 0;
  for (const m of [400, 1000]) { let prev = irihi(G(-3, m)).op; for (let a = -2.9; a <= 11; a += .1) { const c = irihi(G(+a.toFixed(1), m)).op; worst = Math.max(worst, Math.abs(c - prev)); prev = c; } }
  ok(worst <= .012, '日高每变 0.1°，浓度最多变 ' + worst.toFixed(3) + '（不跳）');
  const pmW = clear(JST(2026, 12, 22, 15, 40)), pmS = clear(JST(2027, 6, 21, 15, 40)), noonW = clear(JST(2026, 12, 22, 12));
  ok(irihi(pmW).op > .07 && irihi(pmS).op === 0 && irihi(noonW).op === 0, '同是 15:40：冬至（日高 ' + pmW.sun.alt.toFixed(1) + '°）已经泛暖 ' + irihi(pmW).op + '，夏至还没有；冬至正午也没有');
}

console.log('入り日の日だまり：近景里的日だまり、障子和榻榻米上的光也随日低变暖');
{
  const G = (alt, minutes, kind = 'clear') => ({ sun: { alt }, minutes, weather: { kind } });
  const blue = c => parseInt(c.slice(5, 7), 16);
  const hi = hidamariIro(G(30, 720));
  ok(hi.t === 0 && hi.band === '#ffe3a3' && hi.paper === '#fff1c9' && hi.floor === '#ffe7ad', '日高 12° 以上仍是原来的颜色');
  ok(hidamariIro(G(12, 900)).band === '#ffe3a3', '12° 正好不变');
  ok(blue(hidamariIro(G(3, 900)).band) < blue(hidamariIro(G(7, 900)).band) && blue(hidamariIro(G(7, 900)).band) < blue(hidamariIro(G(11, 900)).band),
    '越接近山脊越暖：' + [11, 7, 3].map(a => hidamariIro(G(a, 900)).band).join(' → '));
  ok(hidamariIro(G(4, 900)).t > hidamariIro(G(4, 480)).t && hidamariIro(G(4, 480)).t > 0, '早晨也有一点，但只有傍晚的一半');
  ok(['cloudy', 'rain', 'snow'].every(k => hidamariIro(G(4, 900, k)).t === 0), '阴、雨、雪天不变（本来也没有日だまり）');
  let worst = 0, prev = hidamariIro(G(2, 900)).t;
  for (let a = 2.1; a <= 14; a += .1) { const c = hidamariIro(G(+a.toFixed(1), 900)).t; worst = Math.max(worst, Math.abs(c - prev)); prev = c; }
  ok(worst <= .03, '日高每变 0.1°，暖度最多变 ' + worst.toFixed(3) + '（不跳）');
  const pmW = clear(JST(2026, 12, 22, 15, 45));
  ok(engawaSun(pmW).k > .4 && hidamariIro(pmW).t > .2, '冬至 15:45（日高 ' + pmW.sun.alt.toFixed(1) + '°）廊下还有日だまり，已经带暖色 ' + hidamariIro(pmW).t);
}

console.log('空のうつろい：天色随日高渐变，不再在 ±6° 一下子跳');
{
  const G = (alt, minutes, kind = 'clear', period) => ({ sun: { alt }, minutes, weather: { kind },
    period: period || (alt < -6 ? 'night' : alt < 6 ? (minutes < 720 ? 'dawn' : 'dusk') : minutes < 660 ? 'morning' : minutes < 780 ? 'noon' : 'afternoon') });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dist = (a, b) => Math.max(...rgb(a).map((v, i) => Math.abs(v - rgb(b)[i])));
  ok(soraIro(G(30, 600))[0] === '#7f9db3' && soraIro(G(30, 720))[0] === '#6f93b0' && soraIro(G(30, 900))[0] === '#7f9db3', '日高 10° 以上与原来的朝・昼・午後色相同');
  ok(soraIro(G(0, 400))[0] === '#c98f74' && soraIro(G(0, 1000))[0] === '#b66a4e', '地平线附近仍是原来的 dawn／dusk 色');
  ok(soraIro(G(-20, 0))[0] === '#1d2a48' && soraIro(G(-20, 0))[1] === .8 && soraIro(G(20, 600))[1] === .55, '深夜与白天的颜色、浓度不变');
  ok(soraIro(G(5, 400, 'rain'))[0] === '#8d939a' && soraIro(G(5, 400, 'cloudy'))[0] === '#8d939a' && soraIro(G(5, 400, 'snow'))[0] === '#8d939a', '雨・雪・曇仍是灰色');
  let worst = 0, worstOp = 0;
  for (const am of [400, 1000]) {
    let prev = soraIro(G(-14, am));
    for (let a = -13.9; a <= 14; a += .1) {
      const cur = soraIro(G(+a.toFixed(1), am));
      worst = Math.max(worst, dist(prev[0], cur[0])); worstOp = Math.max(worstOp, Math.abs(prev[1] - cur[1])); prev = cur;
    }
  }
  ok(worst <= 5 && worstOp <= .021, '日高每变 0.1°，天色最多变 ' + worst + '／255，浓度最多变 ' + worstOp.toFixed(2) + '（原来在 ±6° 一下子跳）');
  const m = soraIro(G(6.5, 430))[0], d = rgb('#c98f74'), b = rgb('#7f9db3'), c = rgb(m);
  ok(c.every((v, i) => v >= Math.min(d[i], b[i]) && v <= Math.max(d[i], b[i])) && dist(m, '#c98f74') > 20 && dist(m, '#7f9db3') > 20, '日高 6.5° 时是朝焼けと青の中間：' + m);
  const sr = Env.at(JST(2026, 12, 22, 7, 30));
  ok(sr.period === 'morning' && dist(soraIro(sr)[0], '#7f9db3') > 10, '冬至 7:30（日高 ' + sr.sun.alt.toFixed(1) + '°）东天还留着一点朝焼け：' + soraIro(sr)[0]);
}

console.log('遠山の暮色：近景天空的山際渐变，廊下远山随日落染暖、转紫');
{
  const G = (alt, minutes, kind = 'clear') => ({ sun: { alt }, minutes, weather: { kind } });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dist = (a, b) => Math.max(...rgb(a).map((v, i) => Math.abs(v - rgb(b)[i])));
  ok(yamagiwa(G(30, 720)) === '#f2dfb6' && yamagiwa(G(-20, 0)) === '#3a4360', '白天、深夜的山際与原来的 #f2dfb6／#3a4360 相同');
  ok(yamagiwa(G(0, 1000)) === '#efbf98' && yamagiwa(G(0, 400)) === '#f1d1ba', '日没、日出前后的山際是暖色（傍晚更浓）');
  ok(yamagiwa(G(0, 1000, 'cloudy')) === '#f2dfb6' && yamagiwa(G(0, 1000, 'rain')) === '#f2dfb6', '阴、雨天没有暖色山際');
  let worst = 0;
  for (const kind of ['clear', 'snow']) for (const m of [400, 1000]) {
    let prev = yamagiwa(G(-14, m, kind));
    for (let a = -13.9; a <= 14; a += .1) { const cur = yamagiwa(G(+a.toFixed(1), m, kind)); worst = Math.max(worst, dist(prev, cur)); prev = cur; }
  }
  ok(worst <= 8, '日高每变 0.1°，山際最多变 ' + worst + '／255（原来在 −6° 一下子从奶色跳到夜色）');
  ok(tooyama(G(15, 900)).op === 0 && tooyama(G(-12, 1000)).op === 0 && tooyama(G(-1, 1000, 'cloudy')).op === 0, '日高 10° 以上、深夜、阴天远山不染色');
  const warm = tooyama(G(5, 1000)), kure = tooyama(G(-4, 1000)), am = tooyama(G(-4, 400));
  ok(warm.op > .2 && rgb(warm.color)[0] - rgb(warm.color)[2] > 40, '日低时远山染暖：' + warm.color + ' ' + warm.op);
  ok(kure.op === .5 && rgb(kure.color)[2] > rgb(kure.color)[1], '日落后转为暮山的紫：' + kure.color);
  ok(Math.abs(am.op - .3) < .001, '早上只有傍晚的六成：' + am.op);
  let jump = 0;
  for (const m of [400, 1000]) { let prev = tooyama(G(14, m)).op; for (let a = 13.9; a >= -14; a -= .1) { const cur = tooyama(G(+a.toFixed(1), m)).op; jump = Math.max(jump, Math.abs(cur - prev)); prev = cur; } }
  ok(jump <= .02, '日高每变 0.1°，远山浓度最多变 ' + jump.toFixed(3));
  const dusk = Env.at(JST(2026, 12, 22, 16, 50));
  ok(dusk.sun.alt < 0 && tooyama(dusk).op > 0 === (dusk.weather.kind === 'clear'), '冬至 16:50（日高 ' + dusk.sun.alt.toFixed(1) + '°，' + dusk.weather.kind + '）');
}

console.log('遠山の暮色：溪边、松径近景');
{
  const fs = require('node:fs'), path = require('node:path');
  for (const [room, a] of Object.entries(YAMA_ART)) {
    const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', room + '.svg'), 'utf8');
    // 懸樋 (2026-12-31): its ground is two shapes of the art (kkGround, kkSlope), joined with a space in one mask path
    const ranges = [a.far, a.mid, ...a.ground.split(' M').map((d, i) => i ? 'M' + d : d)].filter(Boolean);
    ok(ranges.every(d => svg.includes(`<path d="${d}"`) || svg.includes(`d="${d}"`)), room + '.svg 里的山和地面路径与遮罩一致（' + ranges.length + ' 层）');
    ok(svg.includes(`<path d="${a.kasumi}"`), room + '.svg 里的金霞与遮罩一致');
    const uses = [...svg.matchAll(/<use href="#matsu" transform="([^"]+)"/g)].map(m => m[1]);
    ok(uses.length === a.matsu.length && a.matsu.every(t => uses.includes(t)), room + '.svg 的 ' + uses.length + ' 棵松都遮住，不染色');
  }
  ok(!YAMA_ART.stream.mid && YAMA_ART.pines.mid, '溪边只有一重远山；松径的林岭（中景）半浓');
}

console.log('入り日の水辺・松径');
{
  const fs = require('node:fs'), path = require('node:path');
  const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'stream.svg'), 'utf8');
  ok(svg.includes(`<path d="${YAMA_ART.stream.water}" fill="#326977"`), 'stream.svg 的溪水路径与遮罩一致');
  ok(!YAMA_ART.pines.water, '松径没有水面');
  ok(NIWA_WATER > 0 && NIWA_WATER <= .4, '溪水只染三成左右，群青不被染浑（' + NIWA_WATER + '）');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/cs-akane-\$\{room\}/.test(src) && /csNiwa-\$\{room\}/.test(src), '溪边、松径各有一个入り日层和地面遮罩');
  ok(/const ir = irihi\(g\), akEl/.test(src), '近景地面的入り日与山居图、廊下院子同用 irihi()');
}

console.log('山の端：近景的日月从远山后升起');
{
  const fs = require('node:fs'), path = require('node:path');
  const { YAMA_NO_HA, RIDGE, yamaNoHa } = require('../map-light.js');
  for (const [room, d] of Object.entries(YAMA_NO_HA.ridges)) {
    const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', room + '.svg'), 'utf8');
    ok(svg.includes(`<path d="${d}`), room + '.svg 里有这条山脊（远山路径）');
  }
  // 山脊取样：端点和控制点算出的 y 与路径一致（画在 y −10）
  ok(Math.abs(RIDGE.veranda(0) - 180) < .5 && Math.abs(RIDGE.veranda(800) - 70) < .5 && Math.abs(RIDGE.veranda(400) - 100) < .5, '廊下山脊端点：' + [0, 400, 800].map(x => RIDGE.veranda(x).toFixed(1)).join(' / '));
  ok(Math.abs(RIDGE.stream(400) - 160) < .5 && Math.abs(RIDGE.pines(331) - 156) < .5, '溪边、松径山脊的节点');
  const v = 270, r = 37, ridge = RIDGE.veranda(v), old = a => Math.max(-40, 110 - a * 3); // index.html 的廊下 skyPos
  ok(yamaNoHa('veranda', v, 0, r, old(0)) - r >= ridge, '冬至日出（0°）时日轮还整个藏在廊下的山脊后（顶 ' + (yamaNoHa('veranda', v, 0, r, old(0)) - r).toFixed(0) + ' ≥ 山脊 ' + ridge.toFixed(0) + '）');
  ok(Math.abs(yamaNoHa('veranda', v, YAMA_NO_HA.a0, r, old(YAMA_NO_HA.a0)) - r - ridge) < .01, '日高 ' + YAMA_NO_HA.a0 + '°（山居图开始见日）时日轮刚露顶');
  ok(yamaNoHa('veranda', v, YAMA_NO_HA.a1, r, old(YAMA_NO_HA.a1)) + r <= ridge + .01, '日高 ' + YAMA_NO_HA.a1 + '° 时日轮整个离开山脊');
  ok(yamaNoHa('veranda', v, 12, r, old(12)) === old(12) && yamaNoHa('veranda', v, 30, 30, old(30)) === old(30), '高处仍走原来的轨迹');
  let jump = 0, prev = yamaNoHa('veranda', v, -3, r, old(-3));
  for (let a = -2.9; a <= 15; a += .1) { const y = yamaNoHa('veranda', v, a, r, old(a)); jump = Math.max(jump, Math.abs(y - prev)); prev = y; }
  ok(jump < 2.5, '日高每变 0.1°，日轮最多移动 ' + jump.toFixed(2) + 'px（没有跳变）');
  ok(yamaNoHa('study', 300, 0, r, 120) === 120 && yamaNoHa(undefined, 300, 0, r, 120) === 120, '书斋等没有登记山脊的近景不变');
  const hi = RIDGE.stream(300); // 溪边的山比原来的地平线高：原轨迹已经藏在山后，不改
  ok(yamaNoHa('stream', 300, 3, r, 200 - 3 * 3.6) === 200 - 3 * 3.6 && 200 - 3 * 3.6 - r > hi, '溪边山高过地平线（山脊 ' + hi.toFixed(0) + '），原轨迹不改');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/stageSun\.setAttribute\('cy', yamaNoHa\(/.test(src) && /stageMoon\.setAttribute\('transform'/.test(src), '近景的日、月都接上山の端');
}

console.log('窓の山の端：炉端、小佛堂的窗里，日月从远山后升起');
{
  const fs = require('node:fs'), path = require('node:path');
  const { YAMA_NO_HA, MADO, madoY, madoNoYama, madoSky } = require('../map-light.js');
  for (const room of MADO.rooms) {
    const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', room + '.svg'), 'utf8');
    ok(svg.includes(`<path d="${MADO.ridge}`), room + '.svg 窗里有这条远山');
  }
  ok(Math.abs(madoY(60) - 172) < .5 && Math.abs(madoY(160) - 162) < .5 && Math.abs(madoY(250) - 152) < .5 && madoY(900) === madoY(250), '窗里山脊取样（窗外按窗边算）');
  const old = a => Math.max(-40, 212 - a * 3.6), r = 30, x = 110, ridge = madoY(x); // index.html 的炉端 skyPos；山脊已按画面 y −10 换算
  const y = a => madoNoYama('robata', x, a, r, old(a));
  ok(old(12) - r < ridge && old(12) + r > ridge, '原轨迹：月高 12° 还压在窗里的山上（所以要改）');
  ok(y(1) - r >= ridge, '月高 1° 整个在山后');
  ok(Math.abs(y(YAMA_NO_HA.a0) - r - ridge) < .01 && Math.abs(y(YAMA_NO_HA.a1) + r - ridge) < .01, '与廊下同：' + YAMA_NO_HA.a0 + '° 露顶，' + YAMA_NO_HA.a1 + '° 离开山脊');
  ok(Math.abs((y(12) - y(20)) - 8 * MADO.k) < .01, '离开山脊后每度仍走 ' + MADO.k + 'px');
  let jump = 0, prev = y(-3);
  for (let a = -2.9; a <= 25; a += .1) { const v = y(a); jump = Math.max(jump, Math.abs(v - prev)); prev = v; }
  ok(jump < 2.5, '日月高度每变 0.1°，最多移动 ' + jump.toFixed(2) + 'px（没有跳变）');
  ok(madoNoYama('veranda', x, 3, r, 99) === 99 && madoNoYama('study', x, 3, r, 99) === 99, '廊下、书斋等不走这条');
  ok(madoNoYama('shrine', x, 8, r, 0) === madoNoYama('robata', x, 8, r, 0), '小佛堂与炉端同一扇窗、同一条山');
  ok(/^M0\.0 172\.0L60\.0 172\.0Q110\.0 150\.0 160\.0 162\.0T250\.0 152\.0L800\.0 152\.0/.test(madoSky()), '剪裁区是山脊以上的天空：' + madoSky().slice(0, 40));
  ok(madoSky(-100, 20).startsWith('M-100.0 192.0'), '月的剪裁区随月的平移反向移动');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/stageSun\.setAttribute\('clip-path', 'url\(#madoSkySun\)'\)/.test(src) && /stageMoon\.setAttribute\('clip-path', 'url\(#madoSkyMoon\)'\)/.test(src), '近景的日、月都剪在窗里山脊上方');
  ok(/removeAttribute\('clip-path'\)/.test(src), '离开炉端、小佛堂时取消剪裁');
}

console.log('窓の方角：炉端、小佛堂的南窗只看见东南偏东到西南偏南');
{
  const fs = require('node:fs'), path = require('node:path'), Env = require('../env.js');
  const { MADO, madoX, madoNoYama } = require('../map-light.js');
  const JST = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
  ok(madoX(MADO.az[0]) === MADO.x0 && madoX(MADO.az[1]) === MADO.x1, '窗的左右边 = 方位 ' + MADO.az.join('°–') + '°');
  ok(madoX(155) > 150 && madoX(155) < 160, '东南偏南（155°）在窗正中');
  ok(madoX(60) + 37 < MADO.x0 && madoX(260) - 37 > MADO.x1, '东北偏东、西南偏西的日轮整个在墙后');
  // 日轮（r 37）露在窗里：横向和窗有重叠，纵向在簾下沿（舞台 y 108）以下露出一部分，并在山脊以上（剪裁）
  const inWin = (b, r = 37) => { if (b.alt < 2) return false; const x = madoX(b.az), y = madoNoYama('robata', x, b.alt, r, 0); return x + r > MADO.x0 && x - r < MADO.x1 && y + r > 108; };
  const minutes = (m, d, pick) => { let n = 0; for (let t = 4 * 60; t < 20 * 60; t += 10) if (inWin(pick(Env.at(JST(2027, m, d, 0, t))))) n += 10; return n; };
  const sun = g => g.sun;
  ok(minutes(12, 21, sun) >= 60, '冬至的朝日在窗里升起（' + minutes(12, 21, sun) + ' 分钟）');
  ok(minutes(6, 21, sun) === 0 && minutes(8, 7, sun) === 0, '夏至、立秋的太阳从不在南窗里（从东北偏东升起，之后已很高）');
  const old = az => Math.max(70, Math.min(760, 400 + (az - 180) * 2.6)); // 原来按全天铺满舞台
  ok(old(Env.at(JST(2027, 6, 21, 5, 30)).sun.az) + 37 > MADO.x0 && old(Env.at(JST(2027, 6, 21, 5, 30)).sun.az) - 37 < MADO.x1, '对照：原来的换算把夏至 5:30 东北偏东的太阳画在窗里（所以要改）');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ok(/mado\?SanjoMapLight\.madoX\(az\)/.test(html) && /SanjoMapLight\.MADO\.rooms\.includes\(scene\)/.test(html), 'index.html 的近景 skyPos 在炉端、小佛堂改用 madoX（日、月、月白都跟着）');
}

console.log('障子越しの日月：书斋、寝所的障子上，日月是晕开的一团光');
{
  const fs = require('node:fs'), path = require('node:path');
  const { OBORO, oboro, MADO, RIDGE } = require('../map-light.js');
  ok(OBORO.rooms.join() === 'study,bedroom', '只在书斋、寝所两处');
  ok(oboro('study') === 'url(#shojiOboro)' && oboro('bedroom') === 'url(#shojiOboro)', '书斋、寝所的日月加柔化');
  ok(['veranda', 'stream', 'pines', 'robata', 'shrine', undefined, ''].every(s => oboro(s) === null), '廊下、溪边、松径、炉端、小佛堂和山居图不柔化');
  ok(OBORO.rooms.every(r => !MADO.rooms.includes(r) && !RIDGE[r]), '与山の端、窓の山の端不重叠（那几处看得见窗外的山）');
  ok(OBORO.blur >= 4 && OBORO.blur <= 12, '柔化半径 ' + OBORO.blur + 'px：晕开但仍看得出是日月');
  for (const room of OBORO.rooms) ok(fs.existsSync(path.join(__dirname, '..', 'assets', room + '.svg')), room + '.svg 存在');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/<filter id="\$\{OBORO\.id\}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur/.test(src), '滤镜区域够大，晕开的边不会被方框切掉');
  ok(/for \(const d of \[stageSun, stageMoon\]\)/.test(src) && /d\.removeAttribute\('filter'\)/.test(src), '日、月都接上；离开书斋、寝所时取消柔化');
}

console.log('近景の月明かり（晴夜按月光减轻近景夜色，户外加一层月白）');
{
  const { tsukiakari, TSUKI } = require('../map-light.js');
  const ml = moonlight(full);
  let t = tsukiakari(full, 'veranda', 1);
  ok(t.lift > .08 && t.lift <= TSUKI.out && t.wash > .45, '望夜月高，廊下：夜色减 ' + t.lift + '，月白 ' + t.wash);
  for (const sc of ['stream', 'pines']) ok(tsukiakari(full, sc, 1).wash > 0, sc + ' 也是户外，有月白');
  for (const sc of ['study', 'bedroom', 'robata', 'shrine']) {
    t = tsukiakari(full, sc, 1);
    ok(t.wash === 0 && t.lift > 0 && t.lift <= TSUKI.room, sc + ' 在屋里：只减一点夜色（' + t.lift + '），没有月白');
  }
  ok(tsukiakari(dark, 'veranda', 1).lift === 0 && tsukiakari(dark, 'veranda', 1).wash === 0, '朔前月在地平线下：不变');
  const half_ = tsukiakari(half, 'veranda', 1).lift;
  ok(half_ < tsukiakari(full, 'veranda', 1).lift * .4, '上弦的月光远弱于望：' + half_);
  for (const kind of ['cloudy', 'rain', 'snow']) {
    t = tsukiakari({ ...full, weather: { kind } }, 'veranda', 1);
    ok(t.lift === 0 && t.wash === 0, kind + ' 夜：保持原来的夜色');
  }
  ok(tsukiakari(full, 'veranda', 0).lift === 0, '白天（dark 0）不起作用');
  ok(tsukiakari(full, '', 1).lift === 0, '没有打开近景（山居图）时不起作用');
  ok(Math.abs(tsukiakari(full, 'veranda', 1).lift - TSUKI.out * ml) < .002, '按 moonlight() 成比例');
  ok(.48 - TSUKI.out >= .35, '最亮的月夜夜色仍有 ' + (.48 - TSUKI.out).toFixed(2) + '：仍是夜');
}

console.log('雪の水辺・松径と雪明かり（溪边、松径地面积雪；户外近景夜里积雪叠一层雪光）');
{
  const { yukiakari, YUKI_AKARI } = require('../map-light.js');
  const fs = require('node:fs'), path = require('node:path');
  const day = { ...full, minutes: 9 * 60, sun: { alt: 20 }, moon: { ...full.moon, alt: -10 } };
  const night = { ...full, minutes: 5 * 60 }, dark_ = { ...dark, minutes: 5 * 60 }; // 望夜月高／月在地平线下；雪后的夜里（翌日 10 时前积雪未化）
  let y = yukiakari(day, 'snow', 'stream', 0);
  ok(y.ground > .5 && y.glow === 0, '雪后晴朝，溪边地面积雪 ' + y.ground + '，白天没有雪光');
  ok(yukiakari(day, 'snow', 'pines', 0).ground === y.ground, '松径同样');
  ok(yukiakari(day, 'snow', 'veranda', 0).ground === 0, '廊下的积雪仍由 cs-yuki 负责（不重复）');
  ok(yukiakari(day, 'clear', 'stream', 0).ground === 0 && yukiakari(day, 'clear', 'stream', 0).glow === 0, '没下过雪：没有积雪');
  const moonlit = yukiakari(night, 'snow', 'veranda', 1).glow, kurai = yukiakari(dark_, 'snow', 'veranda', 1).glow;
  ok(moonlit > kurai && kurai > 0, '雪夜：月下雪光 ' + moonlit + ' 比无月 ' + kurai + ' 亮，无月也有一点');
  ok(moonlit <= YUKI_AKARI.glow, '雪光不超过 ' + YUKI_AKARI.glow);
  const falling = yukiakari({ ...dark_, weather: { kind: 'snow' } }, 'snow', 'pines', 1).glow;
  ok(falling > 0 && falling <= kurai + .001, '下雪的夜里也有淡淡雪明かり：' + falling);
  ok(yukiakari({ ...night, weather: { kind: 'rain' } }, 'snow', 'stream', 1).glow === 0, '雨夜：雪化了，没有雪光');
  for (const sc of ['study', 'bedroom', 'robata', 'shrine', '']) {
    const r = yukiakari(night, 'snow', sc, 1);
    ok(r.ground === 0 && r.glow === 0, (sc || '山居图') + '：没有');
  }
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/csYukiNiwa-\$\{room\}[\s\S]{0,260}a\.water \? `<path fill="#000"/.test(src), '溪边积雪的遮罩把水面挖掉');
  ok(/shade\.after\(closeYukiPool\)/.test(src) && /closeYukiPool\.style\.mixBlendMode = 'screen'/.test(src), '雪光叠在夜色之上（screen）');
}

console.log('雪の夜の地面（近景积雪的白不随天色再暗一次，夜色交给 #shade）');
{
  const { yuki, yukiakari } = require('../map-light.js');
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const S = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  // 下雪当天：14 时、日落前后（太阳约 −2°）、22 时，地面的白一样，夜色由近景的 #shade 负责
  const noon = yuki(w(S(14), 'snow'), 'snow'), night = yuki(w(S(22), 'snow'), 'snow');
  ok(noon.shiro === .7 && night.shiro === noon.shiro, '下雪的日子：地面的白（shiro）白天、夜里都是 ' + noon.shiro);
  let lo = 1, at = '';
  for (let mi = 16 * 60; mi <= 19 * 60; mi += 5) { const y = yuki(w(S(0, mi), 'snow'), 'snow'); if (y.shiro < lo) { lo = y.shiro; at = mi; } }
  ok(lo === .7, '黄昏前后（16–19 时，每 5 分钟）积雪的白不会中途消失（最低 ' + lo + (at ? ' @' + at : '') + '）');
  ok(yukiakari(w(S(22), 'snow'), 'snow', 'stream', 1).ground === yukiakari(w(S(14), 'snow'), 'snow', 'stream', 0).ground, '溪边、松径的积雪层夜里与白天相同（以前夜里只剩 .35 倍）');
  ok(yuki(w(S(9), 'clear'), 'snow').shiro === 1 && yuki(w(S(23), 'clear'), 'snow').shiro === 0, '雪后放晴：上午全白，夜里化完');
  ok(yuki(w(S(22), 'rain'), 'snow').shiro === 0, '雨：没有');
  for (let d = 0; d < 120; d += 3) for (const h of [0, 6, 12, 17, 18, 21]) for (const k of ['clear', 'cloudy', 'snow']) for (const pv of ['clear', 'snow']) {
    const r = yuki(w(JST(2026, 12, 1, h) + d * 864e5, k), pv);
    assert.ok(r.shiro >= 0 && r.shiro <= r.lying && (r.lying > 0 || r.shiro === 0));
  }
  ok(true, '冬天各时刻：shiro 不超过积雪，没有积雪就为 0');
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/\.cs-yuki'\)\.setAttribute\('opacity', \(\.55 \* yk\.shiro\)/.test(src), '廊下的庭雪也用 shiro');
}

console.log('近景の霜（溪边、松径的地面和山居图一样在晴冬清晨结霜）');
{
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  const { SHIMO } = require('../map-light.js');
  ok(SHIMO > 0 && SHIMO <= 1, '近景霜的强度 ' + SHIMO);
  ok(/cs-shimo-\$\{room\}" mask="url\(#csYukiNiwa-\$\{room\}\)"/.test(src), '霜只铺在地面（和雪同一个 mask：流水、前景松除外）');
  ok(/SHIMO \* frost\(g, prev\) \* \(1 - yuki\(g, prev\)\.lying\)/.test(src), '近景和山居图共用 frost()，地上有雪时不画');
  ok(/ty\.op \|\| ir\.op \|\| yk \|\| sm \|\|/.test(src), '只有霜的早上近景光影层也要打开');
  // 日陰の霜・近景（2026-12-30）：前景松下的树影里霜留到 SHIMO_KAGE°，仍只在地面上，和向阳层合起来不超过 SHIMO
  ok(/cs-shimokage-\$\{room\}" mask="url\(#csYukiNiwa-\$\{room\}\)" opacity="0"><g mask="url\(#csShimoKage-\$\{room\}\)">/.test(src), '近景日陰霜：地面 mask 里再套松影 mask');
  ok(/smk = \+\(SHIMO \* frost\(g, prev, SHIMO_KAGE\)/.test(src) && /smk > sm \? \+\(1 - \(1 - smk\) \/ \(1 - sm\)\)/.test(src), '近景日陰霜：和廊下同一算法，只补向阳处已化掉的部分');
  ok(/yk \|\| sm \|\| smk \|\|/.test(src), '只剩日陰霜的上午近景光影层也要打开');
}
console.log('近景の松の雪（溪边、松径前景的松和山居图的松一样积雪）');
{
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/cs-matsuyuki-\$\{room\}[\s\S]{0,260}a\.matsu\.map\(t => `<path transform="\$\{t\} translate\(0 -2\.2\)" d="\$\{PINE_TOP\}"/.test(src), '每棵前景松都用山居图同一条树冠上沿（PINE_TOP），按素材的 transform 摆放');
  ok(/MATSU_YUKI \* matsu\(g, prev\)/.test(src) && /pineSnow\.setAttribute\('opacity', \(MATSU_YUKI \* mk\)/.test(src), '近景和山居图共用 matsu() 和同一强度 ' + MATSU_YUKI);
  for (const room of Object.keys(YAMA_ART).filter(r => YAMA_ART[r].matsu.length)) {   // 懸樋 has no pines
    const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', room + '.svg'), 'utf8');
    ok(svg.includes(`<path d="${PINE_TOP}"`), room + '.svg 的松冠高光线和 PINE_TOP 一致（雪盖在它上面）');
  }
}

console.log('小佛堂の軒の雪（懸樋近景：地面雪层够不到的屋檐，跟山居图屋顶一样白）');
{
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'kakei.svg'), 'utf8');
  ok(svg.includes('<path d="M0 92L118 132L106 146L0 116Z"'), 'kakei.svg 小佛堂的檐还是 0,92 → 118,132（雪盖在它的上沿）');
  const d = YAMA_ART.kakei.yane, nums = d.match(/-?\d+(\.\d+)?/g).map(Number), ys = nums.filter((_, i) => i % 2), xs = nums.filter((_, i) => !(i % 2));
  ok(Math.max(...ys) < 140 && Math.min(...ys) > 80 && Math.min(...xs) <= 0 && Math.max(...xs) <= 124, '檐雪在檐上沿附近（y 80–140，x 不超过檐角 ' + Math.max(...xs) + '）');
  ok(Math.max(...ys) - 10 < 150, '檐雪（已上移 10）高于地面雪层的 y 150，所以需要自己这一层');
  ok(Object.keys(YAMA_ART).filter(r => YAMA_ART[r].yane).join() === 'kakei', '只有懸樋近景有檐雪层');
  ok(/cs-yane-\$\{room\}" opacity="0" transform="translate\(0 -10\)"/.test(src), '檐雪和松雪一样按素材坐标画（translate 0 -10）');
  ok(/yn\.setAttribute\('opacity', yane\(g, prev\)\)/.test(src), '檐雪用山居图屋顶同一个 yane()');
}

console.log('小佛堂の軒の雫（懸樋近景：雪后晴天，檐雪化开从檐下缘滴水；时段和廊下的雪の玉水同一个条件）');
{
  const { NOKI, nokiShizuku } = require('../map-light.js'), A = require('../ambient.js');
  const fs = require('node:fs'), path = require('node:path'), src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const D = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  const n7 = nokiShizuku(w(D(7, 30), 'clear'), 'snow'), n8 = nokiShizuku(w(D(8), 'clear'), 'snow'), n11 = nokiShizuku(w(D(11), 'clear'), 'snow');
  ok(n7 === 0 && n8 > 0 && n8 < n11 && n11 === 1, '雪后晴天：日出不久太阳还低不滴（7:30 ' + n7 + '），8:00 稀疏（' + n8 + '），近午最密（11:00 ' + n11 + '）');
  ok(nokiShizuku(w(D(12), 'snow'), 'snow') === 0 && nokiShizuku(w(D(12), 'cloudy'), 'snow') === 0 && nokiShizuku(w(D(12), 'clear'), 'clear') === 0 && nokiShizuku(w(D(22), 'clear'), 'snow') === 0,
    '下雪时、阴天、没有雪、夜里都不滴');
  let same = 0, n = 0;
  for (let d = 0; d < 90; d++) for (const h of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) for (const [k, pv] of [['clear', 'snow'], ['cloudy', 'snow'], ['snow', 'snow'], ['clear', 'clear']]) {
    const g = w(JST(2026, 12, 1, h) + d * 864e5, k), v = nokiShizuku(g, pv);
    const r = A.shizukuRate({ room: 'veranda', yane: yane(g, pv), sunny: g.weather.kind === 'clear' && g.sun.alt > 2, sunAlt: g.sun.alt });
    n++; if ((v > 0) === (r > 0)) same++;
    assert.ok(v >= 0 && v <= 1 && (v === 0 || yane(g, pv) > 0));
  }
  ok(same === n, '冬天 90 天 × 11 个时刻 × 天气：看得见的軒の雫和廊下听得见的雪の玉水同时有、同时无（' + same + '/' + n + '）');
  const xs = NOKI.map(p => p[0]), onEdge = NOKI.every(([x, y]) => Math.abs(y - (116 + x * 30 / 106)) < 1.2);
  ok(onEdge && Math.max(...xs) < 106 && NOKI.every(([, y, gy]) => gy - y > 150), '滴水点在檐的下缘（0,116 → 106,146）上，落到下面的黄土坡');
  ok(new Set(NOKI.map(p => p[3])).size === NOKI.length, '三处滴水的间隔各不相同（たえだえ，不齐）');
  ok(/closeSun\.querySelector\('\.cs-noki-kakei'\)\.setAttribute\('opacity', ns\)/.test(src) && /\|\| tr \|\| ns( \|\| \w+)* \? 1 : 0/.test(src), '画面用 nokiShizuku 开关 cs-noki-kakei，也算进 closeSun 的显示');
  ok(/prefers-reduced-motion:reduce\)\{\.cs-noki-drop,\.cs-noki-splash\{animation:none/.test(src), '减少动态时水滴不动');
}

console.log('懸樋の朝の湯気（严寒晴朝，泉水比空气暖，水鉢和落水上升起薄薄的水汽；只画，不加声音）');
{
  const { YUGE, yuge, koori, KAKEI } = require('../map-light.js');
  const fs = require('node:fs'), path = require('node:path'), src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  const w = (ms, kind) => { const g = Env.at(ms); return { ...g, weather: { ...g.weather, kind } }; };
  const D = (h, mi = 0) => JST(2027, 1, 20, h, mi);
  const y5 = yuge(w(D(5), 'clear'), 'clear'), y7 = yuge(w(D(7), 'clear'), 'clear'), y8 = yuge(w(D(8), 'clear'), 'clear'), y10 = yuge(w(D(10), 'clear'), 'clear');
  ok(y5 === 0 && y7 === 1 && y8 > 0 && y8 < y7 && y10 === 0, '大寒前后晴朝：天还黑看不见（5:00 ' + y5 + '），日出最浓（7:00 ' + y7 + '），8:00 渐散（' + y8 + '），10:00 散尽');
  ok(yuge(w(D(7), 'clear'), 'cloudy') === .5 && yuge(w(D(7), 'cloudy'), 'clear') < .4, '阴夜之后减半，阴天再淡');
  ok(['rain', 'snow'].every(k => yuge(w(D(7), k), 'clear') === 0 && yuge(w(D(7), 'clear'), k) === 0), '下雨、下雪，或雨后、雪后的早晨都没有');
  ok(yuge(w(JST(2027, 5, 10, 6), 'clear'), 'clear') === 0 && yuge(w(JST(2026, 11, 5, 6, 30), 'clear'), 'clear') === 0, '初夏、十一月上旬都没有');
  ok(yuge(w(D(16), 'clear'), 'clear') === 0 && yuge(w(D(3), 'clear'), 'clear') === 0, '午后、夜里都没有');
  let days = 0, iceFree = 0;
  for (let d = 0; d < 365; d++) {
    const ms = JST(2027, 1, 1, 7) + d * 864e5, g = Env.at(ms), pv = Env._internal.weather(ms - 864e5).kind, v = yuge(g, pv);
    assert.ok(v >= 0 && v <= 1);
    if (v > .3) { days++; if (!koori(g, pv)) iceFree++; }
  }
  ok(days > 30 && days < 100, '一年里 7:00 看得清（> .3）的早晨：' + days + ' 天（其中不结冰的 ' + iceFree + ' 天）');
  ok([...YUGE.hole, ...YUGE.basin].every(([x, y]) => x > 390 && x < 475 && Math.abs(y - KAKEI.hole[1]) < 8) && YUGE.hole.every(([x]) => Math.abs(x - KAKEI.hole[0]) < 10),
    '水汽从水鉢水面升起，其中两处在滴水口（冰盖不住的地方）');
  ok(/const yu = closeSun\.querySelector\('\.cs-yuge-kakei'\); yu\.setAttribute\('opacity', yg\); yu\.querySelector\('\.cs-yuge-basin'\)\.setAttribute\('opacity', \(1 - \.75 \* clamp\(ko\)\)/.test(src) && /\|\| ns \|\| yg \? 1 : 0/.test(src),
    '画面用 yuge 开关 cs-yuge-kakei，薄氷压低水鉢那两缕，也算进 closeSun 的显示');
  ok(/prefers-reduced-motion:reduce\)\{\.cs-yuge-wisp\{animation:none!important/.test(src), '减少动态时水汽不动');
}

console.log('月白・雪明かりは人に被らない（月白、雪光不叠在人物和前景松上）');
{
  const fs = require('node:fs'), path = require('node:path');
  const { TSUKI } = require('../map-light.js');
  const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(JSON.stringify(TSUKI.hito) === JSON.stringify(['tada', 'bro', 'cat']), '挖掉的人物：尊氏、直义、猫');
  ok(/<mask id="ctHito"[^']*<rect width="800" height="450" fill="#fff"\/>'/.test(src) && /'<g filter="url\(#ctKuro\)">' \+ TSUKI\.hito\.map\(id => `<use href="#\$\{id\}"\/>`\)/.test(src),
    'ctHito：整幅白，减去人物本身的剪影（实时 <use>，ctKuro 涂黑）');
  ok(/<filter id="ctKuro"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"\/>/.test(src), 'ctKuro：颜色变黑，只留透明度（不在场的人透明度 0，不挖洞）');
  ok(/closeMoonPool\.innerHTML = '<g mask="url\(#ctHito\)"><rect [^']*fill="url\(#ctWash\)"\/><\/g>'/.test(src), '月白层套 ctHito');
  ok(/closeYukiPool\.innerHTML = '<g mask="url\(#ctHito\)"><rect [^']*fill="url\(#cyWash\)"\/><\/g>'/.test(src), '雪光层套 ctHito');
  ok(/<mask id="csTsukiNiwa-\$\{room\}"[\s\S]{0,200}a\.matsu\.map\(t => `<use href="#csMatsuK" transform="\$\{t\}"\/>`\)/.test(src), '溪边、松径的月白遮罩挖掉前景松（csMatsuK）');
  ok(/else if \(YAMA_ART\[scene\]\) closeMoonPool\.setAttribute\('mask', `url\(#csTsukiNiwa-\$\{scene\}\)`\)/.test(src), '溪边、松径用 csTsukiNiwa，廊下仍是 csGarden');
}

{ // 雨落ち (Claude, 2026-12-28): the drip line lies on the garden ground past the boards, never on them
  const a = amaochi(), boards = (x, y) => y >= 310 && x <= 470 + (y - 310) * 70 / 130;
  ok(a.pits.length > 20 && a.pits.every(([x, y]) => !boards(x, y)), '雨落ち的落水小坑都在地板之外');
  ok(a.pits.every(([x, y]) => x >= AMAOCHI.front[0] && y <= 450), '雨落ち不进障子（x < 194）、不出画面');
  const front = a.pits.filter(([, y]) => y === AMAOCHI.front[1]), side = a.pits.filter(([, y]) => y > AMAOCHI.front[1]);
  ok(front.length && side.length && side.at(-1)[2] > front[0][2] * 2, '雨落ち斜边那一段离人近，小坑更大');
  ok(/^M196 [\d.]+H[\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+H196Z$/.test(a.strip), '雨落ち湿土带是一条闭合的折线带');
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'map-light.js'), 'utf8');
  ok(/'<g class="cs-engawa cs-amaochi" mask="url\(#csGarden\)"/.test(src) && /\.cs-amaochi'\)\.setAttribute\('opacity', \(\.35 \* ochi\)/.test(src), '雨落ち用 csGarden 蒙版，跟下雨（kumori().wet）和雨后（amaato().ochi）');
}

console.log(`map-night: ${checks} 项全部通过`);

{ // 雨の水輪・濡れ道 (Claude, 2026-12-28): rings on the stream clear of its stones and wider toward the viewer; puddles flat
  const { MIZUWA } = require('../map-light.js');
  const rings = MIZUWA.stream.rings, stones = [[250, 384, 88, 31], [690, 304, 45, 19], [471, 366, 75, 38]];
  ok(rings.length === 12 && MIZUWA.pines.puddles.length === 3, '水輪 12、水洼 3');
  ok(rings.every(([x, y, r]) => stones.every(([cx, cy, rx, ry]) => ((x - cx) / (rx + r)) ** 2 + ((y - cy) / (ry + r * .3)) ** 2 > 1)), '水輪不碰石头');
  const near = rings.filter(r => r[1] > 400), far = rings.filter(r => r[1] < 310);
  ok(Math.min(...near.map(r => r[2])) > Math.max(...far.map(r => r[2])), '近处的水轮比远处的大');
  ok(MIZUWA.pines.puddles.every(([, , rx, ry]) => ry / rx <= .25) && MIZUWA.pines.puddles[0][2] > MIZUWA.pines.puddles[2][2], '水洼扁平，近大远小');
  ok(/kumori\(g\)\.wet \* \(1 - yuki\(g, prev\)\.lying\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'map-light.js'), 'utf8')), '只在下雨、且地上没有积雪时');
}

{ // 雨上がりの水溜まり (Claude, 2026-12-28): the day after rain the path and puddles dry through the day, no rings
  const { amaato } = require('../map-light.js');
  const G = (kind, h) => ({ weather: { kind }, minutes: h * 60, sun: { alt: 20 } });
  ok(amaato(G('clear', 3), 'rain').mizu === 1 && amaato(G('clear', 3), 'rain').path === 1, '雨后凌晨：路湿、水洼还在');
  ok(amaato(G('clear', 10), 'rain').path === .5 && amaato(G('clear', 10), 'rain').mizu > .5, '晴天：土路先干，水洼后干');
  ok(amaato(G('clear', 14), 'rain').mizu === 0 && amaato(G('clear', 12), 'rain').path === 0, '晴天 12 时路干、14 时水洼干');
  ok(amaato(G('cloudy', 14), 'rain').mizu > 0 && amaato(G('cloudy', 18), 'rain').mizu === 0, '阴天晚 4 小时才干');
  for (const [k, p] of [['clear', 'clear'], ['cloudy', 'snow'], ['rain', 'rain'], ['snow', 'rain']])
    ok(amaato(G(k, 6), p).mizu === 0 && amaato(G(k, 6), p).path === 0, `前日${p}、今日${k}：不算雨后`);
  ok(amaato(G('clear', 6), 'rain').en === 1 && amaato(G('clear', 10), 'rain').en === 0 && amaato(G('clear', 12), 'rain').ochi > 0 &&
    amaato(G('clear', 13), 'rain').ochi === 0, '雨后廊下：濡れ縁 10 时干，雨落ち 13 时干');
  ok(amaato(G('clear', 9), 'rain').en < amaato(G('clear', 9), 'rain').ochi, '木板比雨落ち的土先干');
  ok(amaato(G('cloudy', 13), 'rain').en > 0 && amaato(G('cloudy', 17), 'rain').ochi === 0, '阴天廊下也晚 4 小时');
  ok(/wet = Math\.max\(km\.wet, at\.en\), ochi = Math\.max\(km\.wet, at\.ochi\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'map-light.js'), 'utf8')), '廊下的湿边和雨落ち取雨天与雨后的较大者');
  ok(/Math\.max\(nure, at\.mizu\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'map-light.js'), 'utf8')), '雨后只开水洼层，水轮层仍只看下雨');
}
