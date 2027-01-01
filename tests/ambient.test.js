// 运行：node tests/ambient.test.js
// 环境音跟随「玩家的视点」：山居全图上以镜头中心为听者，近景房间内以房间为听者。
const assert = require('node:assert/strict');
const { mix, ZOUSUI, NAGI, KOGARASHI, zousuiOf, streamDist, dawnBellDue, farVoices, farVoiceDue, VOICES, FAR_GAP, shizuriRate, shizuriDue, SHIZURI_GAP, SHIZURI_VOL, SHIZURI_ENGAWA, shizukuRate, shizukuPlan, SHIZUKU_VOL, SHIZUKU_WAIT, hazePlan, HAZE_VOL, HAZE_WAIT, HAZE_RATE, KAMA_VOL, amadarePlan, AMADARE_VOL, AMADARE_WAIT, AMADARE_RATE } = require('../ambient.js');
const Env = require('../env.js');
const base = { period: 'afternoon', month: 6, weather: 'clear' };
const FULL = [0, 0, 1400, 860];
const zoomAt = (x, y, w = 326) => [x - w / 2, y - w * 860 / 1400 / 2, w, w * 860 / 1400];
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };

console.log('1. 溪流折线');
ok(streamDist([922, 510]) < 12, '桥（mountain-model 的 bridge）在溪上');
ok(streamDist([989, 555]) < 80, '「溪边」站点在岸边（离河心约一个河宽）');
ok(streamDist([574, 497]) > 150, '廊下离水较远');

console.log('2. 山居全图');
const full = mix({ ...base, view: FULL });
ok(full.water > 0.02 && full.water < 0.05, '全景时溪声很轻但一直在：' + full.water.toFixed(3));
const nearStream = mix({ ...base, view: zoomAt(922, 510) });
ok(nearStream.water > 0.11, '放大到桥边，溪声接近旧「溪边」场景的 0.12：' + nearStream.water.toFixed(3));
const nearHouse = mix({ ...base, view: zoomAt(574, 470) });
ok(nearHouse.water < 0.05, '放大到廊下，溪声不变大：' + nearHouse.water.toFixed(3));
const pines = mix({ ...base, month: 12, view: zoomAt(902, 366) });
ok(pines.wind > mix({ ...base, month: 12, view: FULL }).wind * 1.5, '放大到松径，松风变厚');
ok(full.rain === 0 && full.insects === 0, '晴天白天没有雨声和虫声');

console.log('3. 近景房间');
const study = mix({ ...base, weather: 'rain', room: 'study', view: FULL });
const veranda = mix({ ...base, weather: 'rain', room: 'veranda', view: FULL });
ok(Math.abs(study.rain - 0.18 * 0.4) < 1e-9, '书斋里雨声被隔住（0.4）');
ok(veranda.rain === 0.18, '廊下是敞开的，雨声不减');
ok(study.water < veranda.water, '屋里溪声比廊下更轻');
const kawa = mix({ ...base, weather: 'rain', room: 'stream', view: FULL });
ok(kawa.indoor === false && kawa.rain === 0.18 && kawa.water > veranda.water * 3, '溪边近景（漱玉）在屋外，溪声就在眼前');

// 松径 (Claude 2026-12-27): 松径近景是松下露天，不是屋里
{
  const matsu = mix({ ...base, weather: 'rain', room: 'pines', view: FULL });
  ok(matsu.indoor === false && matsu.rain === 0.18, '松径近景在屋外：雨声不隔（0.18）');
  ok(matsu.pine === 1, '松径近景：人就在松下，松风最厚（pine=1，同山居图放大到底）');
  const zoomed = mix({ ...base, month: 12, view: zoomAt(902, 366) }), room = mix({ ...base, month: 12, room: 'pines' });
  ok(room.wind >= zoomed.wind - 1e-9, '松径近景的松风不比山居图放大到松径时弱：' + room.wind.toFixed(4) + ' ≥ ' + zoomed.wind.toFixed(4));
  ok(mix({ ...base, month: 12, room: 'pines', weather: 'snow' }).wind > mix({ ...base, month: 12, room: 'veranda', weather: 'snow' }).wind, '雪天松径的风声比廊下厚');
  const shrine = mix({ ...base, weather: 'rain', room: 'shrine' });
  ok(shrine.indoor === true && Math.abs(shrine.rain - 0.18 * 0.4) < 1e-9, '小佛堂近景是堂内：雨声仍隔住');
  ok(mix({ ...base, room: 'study' }).pine === 0 && mix({ ...base, room: 'veranda' }).pine === 0, '其他近景不加松风');
}

console.log('4. 季节');
ok(mix({ ...base, view: zoomAt(922, 510) }).kajika > 0.04, '六月放大到溪边能听到河鹿');
ok(mix({ ...base, month: 9, view: zoomAt(922, 510) }).kajika === 0, '九月没有河鹿');
ok(mix({ ...base, view: FULL }).kajika < 0.02, '全景时河鹿很远');
ok(mix({ ...base, month: 9, period: 'night', view: FULL }).insects === 0.06, '九月夜里有铃虫');
ok(mix({ ...base, month: 9, period: 'night', room: 'bedroom' }).insects === 0.06 * 0.4, '寝所里铃虫隔着墙');

console.log('5. 没有山居图时退回旧舞台');
ok(mix({ ...base, legacyScene: 'stream' }).water === 0.12, '旧「溪边」场景 0.12');
ok(mix({ ...base, legacyScene: 'veranda' }).water === 0, '旧「廊下」场景无溪声');

console.log('6. 明け六つの鐘');
{
  // 一年里每天：从 0 点起每 5 分钟取一次 Env.at，模拟 update()，看钟响几次、在什么高度
  const start = Date.UTC(2026, 11, 9, -9), DAY = 864e5; let days = 0, once = 0, before = 0, inWindow = 0;
  for (let d = 0; d < 365; d += 7) {
    let rung = '', count = 0, firstAlt = null, rise = null;
    for (let t = start + d * DAY; t < start + (d + 1) * DAY; t += 5 * 60e3) {
      const g = Env.at(t);
      if (dawnBellDue(g, rung)) { rung = g.date; count++; firstAlt = g.sun.alt; rise = g.sun.rise; if (t < rise) before++; }
    }
    days++; if (count === 1) once++;
    if (firstAlt !== null && firstAlt >= -7.4 && firstAlt < -3) inWindow++;
  }
  ok(once === days, `每个早晨只响一次（${once}/${days} 天）`);
  ok(before === days, '总在日出之前');
  ok(inWindow === days, '响的时候太阳高度在 −7.4° 到 −3° 之间');
  const g = Env.at(Date.UTC(2026, 11, 9, -9) + 5 * 3600e3);
  ok(!dawnBellDue({ ...g, minutes: 17 * 60, sun: { ...g.sun, alt: -5 } }, ''), '黄昏同样的太阳高度不响（那是入相の鐘的事）');
  ok(!dawnBellDue({ ...g, sun: { ...g.sun, alt: -5 } }, g.date), '同一天响过就不再响');
}

console.log('7. 四季の遠音');
{
  ok(farVoices('2027-03-20', 'morning', 'clear').includes('uguisu'), '三月的早晨有鶯');
  ok(!farVoices('2027-02-20', 'morning', 'clear').includes('uguisu'), '二月还没有鶯的初音');
  ok(farVoices('2027-06-01', 'night', 'clear').join() === 'hototogisu', '六月的夜里只有時鳥');
  ok(farVoices('2027-05-01', 'night', 'clear').length === 0, '五月初時鳥还没来');
  ok(farVoices('2026-10-15', 'dusk', 'cloudy').join() === 'shika', '十月黄昏只有鹿');
  ok(farVoices('2026-10-15', 'noon', 'clear').length === 0, '鹿不在白天叫');
  ok(farVoices('2027-01-10', 'night', 'clear').join() === 'chidori,fukurou', '一月夜里有千鳥和梟');
  ok(farVoices('2027-01-10', 'dusk', 'clear').join() === 'chidori', '梟不在黄昏叫，黄昏只有千鳥');
  ok(farVoices('2026-11-15', 'night', 'clear').join() === 'shika,fukurou' && farVoices('2026-10-31', 'night', 'clear').join() === 'shika', '十一月夜里鹿和梟，十月还没有梟');
  ok(farVoices('2027-03-01', 'night', 'clear').length === 0, '三月夜里梟已经不叫');
  ok(farVoices('2026-08-10', 'noon', 'clear').length === 0 && farVoices('2026-08-10', 'night', 'clear').length === 0, '八月没有遠音（夜里交给虫声）');
  ok(farVoices('2026-10-15', 'night', 'rain').length === 0 && farVoices('2027-01-10', 'night', 'snow').length === 0, '雨雪时不叫');

  // 一年里每 10 分钟取一次 Env.at：每种声音只在自己的季节和时段出现
  const start = Date.UTC(2026, 11, 11, -9); const seen = {}, months = {};
  for (let t = start; t < start + 365 * 864e5; t += 10 * 60e3) {
    const g = Env.at(t);
    for (const v of farVoices(g.date, g.period, g.weather.kind)) {
      seen[v] = (seen[v] || 0) + 1; (months[v] ||= new Set()).add(+g.date.slice(5, 7));
      if (!VOICES[v].periods.includes(g.period)) throw new Error(v + ' 出现在 ' + g.period);
    }
  }
  const m = k => [...months[k]].sort((a, b) => a - b).join(',');
  ok(m('uguisu') === '3,4,5,6', '鶯：3–6 月 ' + m('uguisu'));
  ok(m('hototogisu') === '5,6,7', '時鳥：5–7 月 ' + m('hototogisu'));
  ok(m('shika') === '9,10,11', '鹿：9–11 月 ' + m('shika'));
  ok(m('chidori') === '1,2,12', '千鳥：12–2 月 ' + m('chidori'));
  ok(m('fukurou') === '1,2,11,12', '梟：11–2 月 ' + m('fukurou'));
  ok(m('sasanaki') === '1,2,12', '笹鳴：12–2 月 ' + m('sasanaki'));
  ok(farVoices('2027-01-10', 'morning', 'clear').join() === 'sasanaki' && farVoices('2027-01-10', 'afternoon', 'cloudy').join() === 'sasanaki', '冬天白天只有笹鳴（鶯的地鳴き）');
  ok(!farVoices('2027-01-10', 'night', 'clear').includes('sasanaki') && !farVoices('2027-01-10', 'dawn', 'clear').includes('sasanaki'), '笹鳴不在夜里和黎明');
  ok(farVoices('2027-02-28', 'noon', 'clear').join() === 'sasanaki' && farVoices('2027-03-01', 'noon', 'clear').join() === 'uguisu', '2/28 还是笹鳴，3/1 换成鶯的初音（同一只鸟）');
  ok(farVoices('2027-01-10', 'noon', 'snow').length === 0, '下雪时笹鳴也不出声');

  // 频率：在季节里，按 5 秒一次的 update() 模拟 6 小时，平均约 20 分钟一声，任何两声间隔 ≥ 8 分钟
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const o = { on: true, date: '2026-10-15', period: 'night', weather: 'clear', indoor: false };
  let total = 0, minGap = Infinity, runs = 20;
  for (let k = 0; k < runs; k++) {
    let last = 0, prev = null;
    for (let now = FAR_GAP; now < FAR_GAP + 6 * 3600e3; now += 5000) {
      const due = farVoiceDue(o, last, now, rnd());
      if (due) { total++; if (prev !== null) minGap = Math.min(minGap, now - prev); prev = last = now; }
    }
  }
  const perHour = total / runs / 6;
  ok(perHour > 1.5 && perHour < 3.5, `平均每小时 ${perHour.toFixed(2)} 声（平均约半小时一声，低频）`);
  ok(minGap >= FAR_GAP, `两声最短间隔 ${(minGap / 60e3).toFixed(1)} 分钟（≥ 8 分钟）`);
  ok(farVoiceDue({ ...o, on: false }, 0, FAR_GAP * 2, 0) === null, '环境音关掉时不出声');
  ok(farVoiceDue(o, 1000, 1000 + FAR_GAP - 1, 0) === null, '开声音后 8 分钟内不叫（不跟着点击出现）');
  const outside = farVoiceDue(o, 0, FAR_GAP, 0), inside = farVoiceDue({ ...o, indoor: true }, 0, FAR_GAP, 0);
  ok(outside.name === 'shika' && inside.vol === outside.vol / 2, '屋里听远声减半');
  ok(Object.values(VOICES).every(v => v.vol <= 0.06), '音量不超过 0.06（比入相の鐘 0.22 轻得多）');
}

{
  console.log('雪の静けさ・垂り雪（しずり）');
  const ML = require('../map-light.js');
  const z = zoomAt(922, 510);
  const bare = mix({ ...base, month: 2, view: z }), white = mix({ ...base, month: 2, view: z, snow: 1 });
  ok(white.water < bare.water && white.wind < bare.wind, `积雪时溪声、风声变轻（溪 ${bare.water.toFixed(3)}→${white.water.toFixed(3)}）`);
  ok(Math.abs(white.water / bare.water - 0.65) < 1e-9, '最多轻 35%，不会完全没声音');
  ok(mix({ ...base, month: 2, view: z, snow: 0 }).water === bare.water, '没有积雪时和原来完全一样');
  ok(mix({ ...base, month: 9, period: 'night', view: FULL, snow: 0.5 }).insects === 0, '地上有雪时没有虫声');
  ok(mix({ ...base, view: zoomAt(902, 366) }).pine > 0.9 && mix({ ...base, view: FULL }).pine === 0, 'mix 给出「离松径多近」');

  // 和山居图上的松雪是同一个条件：map-light.js matsu()
  const D = (date, h, kind, alt) => ({ date, minutes: h * 60, weather: { kind }, sun: { alt }, moon: { alt: -10, illum: 0 } });
  const after = D('2027-02-02', 9, 'clear', 25);
  ok(ML.matsu(after, 'snow') > 0 && shizuriRate({ matsu: ML.matsu(after, 'snow'), sunny: true }) === 4, '雪后晴天上午：松上有雪，落雪最多（每小时约 4 次）');
  ok(shizuriRate({ matsu: ML.matsu(D('2027-02-01', 14, 'snow', 20), 'clear'), snowing: true }) === 2, '正在下雪：每小时约 2 次');
  ok(shizuriRate({ matsu: ML.matsu(D('2027-02-02', 22, 'cloudy', -40), 'snow') }) === 1, '阴天夜里雪还在：偶尔');
  ok(shizuriRate({ matsu: ML.matsu(D('2026-12-12', 7, 'clear', 4), 'clear') }) === 0, '霜の朝（没有积雪）：不响');
  ok(shizuriRate({ matsu: ML.matsu(D('2027-02-12', 10, 'rain', 10), 'snow') }) === 0, '雪后下雨冲掉了：不响');

  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const o = { on: true, matsu: 1, sunny: true, indoor: false, pine: 0 };
  let total = 0, minGap = Infinity; const runs = 20;
  for (let k = 0; k < runs; k++) {
    let last = 0, prev = null;
    for (let now = SHIZURI_GAP; now < SHIZURI_GAP + 4 * 3600e3; now += 5000) {
      const due = shizuriDue(o, last, now, rnd());
      if (due) { total++; if (prev !== null) minGap = Math.min(minGap, now - prev); prev = last = now; }
    }
  }
  const perHour = total / runs / 4;
  ok(perHour > 2.5 && perHour < 5, `雪后晴天平均每小时 ${perHour.toFixed(2)} 次（低频）`);
  ok(minGap >= SHIZURI_GAP, `两次最短间隔 ${(minGap / 60e3).toFixed(1)} 分钟（≥ 4 分钟）`);
  ok(shizuriDue({ ...o, on: false }, 0, SHIZURI_GAP * 2, 0) === null, '环境音关掉时不响');
  ok(shizuriDue({ ...o, matsu: 0 }, 0, SHIZURI_GAP * 2, 0) === null, '松上没有雪时不响');
  ok(shizuriDue(o, 1000, 1000 + SHIZURI_GAP - 1, 0) === null, '开声音后 4 分钟内不响（不跟着点击出现）');
  const out = shizuriDue(o, 0, SHIZURI_GAP, 0), inn = shizuriDue({ ...o, indoor: true }, 0, SHIZURI_GAP, 0), near = shizuriDue({ ...o, pine: 1 }, 0, SHIZURI_GAP, 0);
  ok(Math.abs(inn.vol - out.vol / 2) < 1e-4 && near.vol > out.vol, '屋里减半，放大到松径稍近');
  ok(near.vol <= 0.07 && SHIZURI_VOL < 0.22, `最大音量 ${near.vol}（比入相の鐘 0.22 轻得多）`);
  // 廊下近景：庭里的松就在檐下，和放大到松径差不多近；别的近景房间仍然隔着障子减半，不因此变近
  const eng = shizuriDue({ ...o, room: 'veranda' }, 0, SHIZURI_GAP, 0), study = shizuriDue({ ...o, room: 'study', indoor: true }, 0, SHIZURI_GAP, 0);
  ok(eng.vol > out.vol && eng.vol <= near.vol && SHIZURI_ENGAWA > 0 && SHIZURI_ENGAWA <= 1, `廊下近景 ${eng.vol}：比山居图全景 ${out.vol} 近，不超过松径 ${near.vol}`);
  ok(Math.abs(study.vol - inn.vol) < 1e-4, `书斋近景 ${study.vol} 仍是屋里的音量`);
  ok(shizuriDue({ ...o, room: 'veranda', matsu: 0 }, 0, SHIZURI_GAP * 2, 0) === null && shizuriDue({ ...o, room: 'veranda', on: false }, 0, SHIZURI_GAP * 2, 0) === null, '廊下近景：松上没雪、环境音关掉时都不响');
}

// 雪の玉水（軒の雫）
{
  const ML = require('../map-light.js');
  const D = (date, h, kind, alt) => ({ date, minutes: h * 60, weather: { kind }, sun: { alt }, moon: { alt: -10, illum: 0 } });
  const R = (g, prev, room) => shizukuRate({ room, yane: ML.yane(g, prev), sunny: g.weather.kind === 'clear' && g.sun.alt > 2, sunAlt: g.sun.alt });
  const noon = D('2027-02-02', 12, 'clear', 38);
  ok(ML.yane(noon, 'snow') > 0 && R(noon, 'snow', 'veranda') > 0.2, `雪后晴天正午，廊下：屋檐滴水（每秒约 ${R(noon, 'snow', 'veranda')} 滴）`);
  ok(R(noon, 'snow', null) === 0 && R(noon, 'snow', '') === 0, '山居图上（没有进近景）听不到');
  ok(R(noon, 'snow', 'stream') === 0 && R(noon, 'snow', 'pines') === 0, '溪边、松径没有屋檐：听不到');
  ok(R(noon, 'snow', 'study') > 0 && R(noon, 'snow', 'shrine') > 0, '书斋、小佛堂在檐下：听得到');
  ok(R(D('2027-02-02', 7.5, 'clear', 5), 'snow', 'veranda') === 0, '太阳还低（7:30，高度 5°）：还没开始化');
  ok(R(D('2027-02-02', 9.5, 'clear', 22), 'snow', 'veranda') < R(noon, 'snow', 'veranda'), '上午比正午少');
  ok(R(D('2027-02-01', 12, 'snow', 35), 'clear', 'veranda') === 0, '正在下雪：不滴');
  ok(R(D('2027-02-02', 12, 'cloudy', 35), 'snow', 'veranda') === 0, '雪后阴天：不滴（屋顶的雪不化）');
  ok(R(D('2027-02-02', 22, 'clear', -40), 'snow', 'veranda') === 0, '夜里：不滴');
  ok(R(D('2026-12-12', 12, 'clear', 31), 'clear', 'veranda') === 0, '没有积雪的晴天：不滴');
  ok(R(D('2027-02-12', 12, 'rain', 30), 'snow', 'veranda') === 0, '雪后下雨冲掉了：不滴');
  ok(ML.yane(D('2027-02-02', 23.5, 'clear', -40), 'snow') === 0, '屋顶的雪到深夜化完');

  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const o = { on: true, room: 'veranda', yane: ML.yane(noon, 'snow'), sunny: true, sunAlt: 38 };
  let bad = 0, n = 0, maxTick = 0, quiet = 0, vmax = 0, vmin = 1; const ticks = 720;   // one hour
  for (let k = 0; k < ticks; k++) {
    const plan = shizukuPlan(o, 0, SHIZUKU_WAIT + k * 5000, rnd);
    n += plan.length; maxTick = Math.max(maxTick, plan.length); if (!plan.length) quiet++;
    for (const d of plan) { vmax = Math.max(vmax, d.vol); vmin = Math.min(vmin, d.vol); if (!(d.at >= 0 && d.at < 5 && d.f >= 1300 && d.f <= 2200)) bad++; }
  }
  ok(!bad && n > 0, `${n} 滴都排在这 5 秒内，音高 1300–2200 Hz`);
  const perSec = n / ticks / 5;
  ok(perSec > 0.08 && perSec < 0.35, `正午平均每秒 ${perSec.toFixed(2)} 滴（稀疏）`);
  ok(quiet > ticks * 0.1, `有 ${(quiet / ticks * 100).toFixed(0)}% 的 5 秒是安静的（たえだえ，不是连续的雨声）`);
  ok(maxTick <= 6, `5 秒内最多 ${maxTick} 滴`);
  ok(vmax <= SHIZUKU_VOL && SHIZUKU_VOL <= 0.025, `最大音量 ${vmax}（比垂り雪 ${SHIZURI_VOL} 还轻）`);
  ok(shizukuPlan({ ...o, on: false }, 0, SHIZUKU_WAIT * 2, () => 0).length === 0, '环境音关掉时不滴');
  ok(shizukuPlan(o, 1000, 1000 + SHIZUKU_WAIT - 1, () => 0).length === 0, '开声音后 30 秒内不滴（不跟着点击出现）');
  const zero = () => 0, vv = shizukuPlan(o, 0, SHIZUKU_WAIT, zero)[0].vol, vs = shizukuPlan({ ...o, room: 'study' }, 0, SHIZUKU_WAIT, zero)[0].vol;
  ok(Math.abs(vs - vv / 2) < 1e-4, '书斋等屋里：隔着障子减半');
}

console.log('炉端：炭のはぜる音与锅的微响（Claude）');
{
  const o = { on: true, room: 'robata', fire: 1 };
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let pops = 0, max = 0;
  for (let i = 0; i < 720; i++) { const p = hazePlan(o, 0, HAZE_WAIT + i * 5000, rnd); pops += p.length; for (const x of p) max = Math.max(max, x.vol); }
  const perMin = pops / 60;
  ok(perMin > 2 && perMin < 8, '有人看火时，平均每分钟几声（' + perMin.toFixed(1) + '）');
  ok(max <= HAZE_VOL, '音量不超过 HAZE_VOL');
  ok(hazePlan(o, 1000, 1000 + HAZE_WAIT - 1, () => 0).length === 0, '开声音后 20 秒内不响');
  for (const [k, v] of [['fire', 0], ['room', 'study'], ['room', null], ['on', false]])
    ok(hazePlan({ ...o, [k]: v }, 0, HAZE_WAIT, () => 0).length === 0, '不响：' + k + '=' + v);
  ok(mix({ ...base, month: 12, room: 'robata', fire: 1 }).kama === KAMA_VOL, '炉端有火：锅在微微响');
  ok(mix({ ...base, month: 12, room: 'robata', fire: 0 }).kama === 0 && mix({ ...base, month: 12, room: 'study', fire: 1 }).kama === 0 &&
     mix({ ...base, month: 12, view: FULL, fire: 1 }).kama === 0, '埋み火、别的房间、山居图上都没有锅声');
  ok(mix({ ...base, month: 12, room: 'robata' }).indoor === true, '炉端算屋里（溪声、风声减弱）');
}
console.log('軒の雨垂れ：雨天近景里檐下的单滴（Claude）');
{
  const o = { on: true, room: 'veranda', weather: 'rain' };
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const per = room => { let n = 0, max = 0, lo = 1e9, hi = 0;
    for (let i = 0; i < 720; i++) for (const d of amadarePlan({ ...o, room }, 0, AMADARE_WAIT + i * 5000, rnd)) {
      n++; max = Math.max(max, d.vol); lo = Math.min(lo, d.f); hi = Math.max(hi, d.f);
      if (!(d.at >= 0 && d.at < 5)) throw new Error('drop outside the 5 s tick'); }
    return { perSec: n / 3600, max, lo, hi }; };
  const v = per('veranda'), r = per('robata');
  ok(v.perSec > 0.35 && v.perSec < 0.65, '廊下（檐下）平均每秒约半滴（' + v.perSec.toFixed(2) + '），不是连成一片');
  ok(r.perSec > 0.2 && r.perSec < v.perSec, '屋里（炉端）稀一些（' + r.perSec.toFixed(2) + '）');
  ok(v.max <= AMADARE_VOL && r.max <= AMADARE_VOL / 2 + 1e-9, '音量不超过 AMADARE_VOL，屋里减半');
  ok(v.lo >= 700 && v.hi <= 1300, '比雪の玉水（1300–2200）低、圆一些');
  ok(amadarePlan(o, 1000, 1000 + AMADARE_WAIT - 1, () => 0).length === 0, '开声音后 30 秒内不滴（不跟着点击出现）');
  for (const [k, val] of [['weather', 'snow'], ['weather', 'clear'], ['weather', 'cloudy'], ['room', 'stream'], ['room', 'pines'], ['room', null], ['on', false]])
    ok(amadarePlan({ ...o, [k]: val }, 0, AMADARE_WAIT, () => 0).length === 0, '不滴：' + k + '=' + val);
  for (const room of ['study', 'bedroom', 'robata', 'shrine'])
    ok(amadarePlan({ ...o, room }, 0, AMADARE_WAIT, () => 0).length === 10, room + '：下雨时也听得见');
  ok(mix({ ...base, weather: 'rain', room: 'robata' }).rain > 0, '雨声层照旧（雨垂れ只是叠在上面）');
}

// 雨後の増水 (Claude 2026-12-29): 下雨和雨后第二天，溪声跟溪边近景的「濁り川」一起变大、一起变回
{
  console.log('雨後の増水');
  const ML = require('../map-light.js');
  const G = (kind, h, month = 6) => ({ weather: { kind }, minutes: h * 60, sun: { alt: 20 }, date: '2026-0' + month + '-10', period: 'afternoon' });
  ok(zousuiOf(ML, G('rain', 14), 'clear') === 1, '下雨时满涨（1）');
  ok(zousuiOf(ML, G('clear', 8), 'rain') === 1 && zousuiOf(ML, G('clear', 17), 'rain') === 0, '雨后晴天：早上还涨，17 时退回（同 amaato().nigori）');
  ok(zousuiOf(ML, G('clear', 13), 'rain') === ML.amaato(G('clear', 13), 'rain').nigori, '雨后中午：和画面的濁り同一个钟');
  ok(zousuiOf(ML, G('cloudy', 17), 'rain') > 0 && zousuiOf(ML, G('cloudy', 21), 'rain') === 0, '雨后阴天晚 4 小时');
  ok(zousuiOf(ML, G('clear', 8), 'clear') === 0 && zousuiOf(ML, G('cloudy', 8), 'cloudy') === 0, '平常晴天、阴天不涨');
  const kawa = mix({ ...base, room: 'stream' }), high = mix({ ...base, room: 'stream', zousui: 1 }), half = mix({ ...base, room: 'stream', zousui: .5 });
  ok(Math.abs(high.water - kawa.water * (1 + ZOUSUI)) < 1e-9 && ZOUSUI <= 0.5, '溪边近景：满涨时溪声大 ' + ZOUSUI * 100 + '%（' + high.water.toFixed(3) + '）');
  ok(half.water > kawa.water && half.water < high.water, '退水途中介于两者之间');
  ok(mix({ ...base, room: 'study', zousui: 1 }).water < high.water / 3, '书斋里仍然隔着纸门，远远一点');
  const far = mix({ ...base, view: FULL }), farHigh = mix({ ...base, view: FULL, zousui: 1 });
  ok(farHigh.water > far.water && farHigh.water < 0.06, '山居全图：也略涨，仍很轻');
  ok(high.kajika === kawa.kajika, '河鹿的叫声不跟着变大');
  ok(mix({ ...base, room: 'stream', zousui: 1, snow: 1 }).water < high.water, '积雪的静けさ照样压低');
  ok(mix({ ...base, room: 'stream', zousui: 3 }).water === high.water && mix({ ...base, room: 'stream', zousui: -1 }).water === kawa.water, '超出 0–1 的值被夹住');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'ambient.js'), 'utf8');
  ok(/zousui: zousuiNow\(g\)/.test(src) && /return zousuiOf\(ML, g, prev\)/.test(src), '正式页面用同一函数、同一 map-light 计算');
}
{
  console.log('冬の風：有霜的早晨无风（霜の朝凪），晴天午后略起北风（木枯らし）');
  const W = (o = {}) => mix({ period: 'morning', month: 12, weather: 'clear', room: 'veranda', ...o }).wind;
  ok(Math.abs(W() - 0.05) < 1e-9, '冬季晴天、没有霜的早上：和以前一样 0.05');
  ok(Math.abs(W({ frost: 1 }) - 0.05 * (1 - NAGI)) < 1e-9 && NAGI >= 0.5 && NAGI < 1, '满地白霜的早上风停（' + W({ frost: 1 }).toFixed(3) + '），但不是完全无声');
  ok(W({ frost: .5 }) < W() && W({ frost: .5 }) > W({ frost: 1 }), '霜一点点化去，风也慢慢回来');
  ok(Math.abs(W({ period: 'afternoon' }) - 0.05 * KOGARASHI) < 1e-9 && KOGARASHI <= 1.5, '冬季晴天午后风略大（木枯らし ×' + KOGARASHI + '）');
  ok(W({ period: 'noon' }) === W() && W({ period: 'night' }) === W(), '中午、夜里不变');
  ok(W({ weather: 'cloudy', period: 'afternoon', frost: 1 }) === 0.05 && Math.abs(W({ weather: 'snow', period: 'afternoon' }) - 0.03) < 1e-9, '阴天、雪天不变');
  ok(W({ month: 6, period: 'afternoon', frost: 1 }) === 0.025 && W({ month: 3, period: 'afternoon' }) === 0.025, '冬季以外不变（3 月有霜时风也不变）');
  ok(Math.abs(mix({ ...base, month: 1, room: 'study', frost: 1, period: 'morning' }).wind - W({ month: 1, frost: 1 }) * 0.4) < 1e-9, '书斋隔着障子，按同样比例更轻');
  ok(W({ room: 'pines', period: 'afternoon' }) > W({ period: 'afternoon' }) * 1.5, '午后松径的松风仍然最厚');
  ok(W({ frost: 3 }) === W({ frost: 1 }) && W({ frost: -1 }) === W(), '超出 0–1 的值被夹住');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'ambient.js'), 'utf8');
  ok(/frost: frostNow\(g\)/.test(src) && /return ML\.frost\(g, prev\)/.test(src), '正式页面用 map-light 的同一个 frost()（画面上的霜）');
}
console.log(`ambient: ${checks} 项全部通过`);
