// 运行：node tests/aki-no-mushi.test.js
// 秋の虫（Claude，2027-01-01）：秋夜的虫声原来只有一种（铃虫样，8–10 月一个音量）。现在按时节分成三层：
// 鈴虫（insects 层，8 月中旬–10 月中旬）、松虫（matsumushi，8 月下旬–10 月下旬）、蟋蟀（korogi，8 月下旬–11 月下旬，
// 越冷叫得越慢）。都只在黄昏和夜里，雨天、积雪时没有，屋里隔墙。只是环境音层，不记录、不解锁、不碰存档。
const assert = require('node:assert/strict');
const A = require('../ambient.js');
const Env = require('../env.js');
const { mix, MUSHI, mushiSeason, korogiCold } = A;
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };
const near = (a, b) => Math.abs(a - b) < 1e-4;
const at = (date, extra = {}) => mix({ period: 'night', month: +date.slice(5, 7), date, weather: 'clear', room: 'veranda', ...extra });
const S = (k, d) => mushiSeason(k, d);

console.log('1. 时节：鈴虫最早，松虫居中，蟋蟀最晚');
ok(S('suzu', '2027-08-05') === 0 && S('matsu', '2027-08-05') === 0 && S('koro', '2027-08-05') === 0, '八月上旬还没有秋虫');
ok(S('suzu', '2027-08-20') > 0 && S('matsu', '2027-08-20') === 0 && S('koro', '2027-08-20') === 0, '八月二十日：只有鈴虫渐起');
ok(S('suzu', '2027-09-10') === 1 && S('matsu', '2027-09-10') === 1 && S('koro', '2027-09-10') > 0, '九月上中旬：鈴虫、松虫最盛，蟋蟀渐起');
ok(S('suzu', '2027-10-05') < S('matsu', '2027-10-05') && S('matsu', '2027-10-05') < S('koro', '2027-10-05'), '十月上旬：鈴虫 < 松虫 < 蟋蟀');
ok(S('suzu', '2027-10-20') === 0 && S('matsu', '2027-10-20') > 0 && S('koro', '2027-10-20') === 1, '十月二十日：鈴虫已止，松虫将尽，蟋蟀最盛');
ok(S('matsu', '2027-11-05') === 0 && S('koro', '2027-11-05') > 0 && S('koro', '2027-11-05') < 1, '十一月上旬：只剩蟋蟀');
ok(S('koro', '2027-11-25') === 0 && S('koro', '2027-12-10') === 0 && S('koro', '2027-03-01') === 0, '十一月下旬以后、冬天、春天都没有');
ok(mushiSeason('suzu', null, 9) === 1 && mushiSeason('suzu', undefined, 9) === 1, '没有日期时按月份中旬（旧调用方只给 month）');

console.log('2. 音量、时段、天气、位置');
ok(near(at('2027-09-10').insects, 0.06) && near(at('2027-09-10').matsumushi, MUSHI.matsu.vol), '九月夜里廊下：鈴虫仍是原来的 0.06，松虫 ' + MUSHI.matsu.vol);
const sep = at('2027-09-10'), sum = sep.insects + sep.matsumushi + sep.korogi;
ok(sum < 0.16, '最热闹的时候三层加起来 ' + sum.toFixed(3) + '（不到原来单层的 2.7 倍）');
ok(at('2027-09-10', { period: 'dusk' }).matsumushi > 0, '黄昏也有');
ok(['dawn', 'morning', 'noon', 'afternoon'].every(p => { const v = at('2027-09-10', { period: p }); return !v.insects && !v.matsumushi && !v.korogi; }), '黎明和白天没有');
ok(['rain'].every(w => { const v = at('2027-09-10', { weather: w }); return !v.insects && !v.matsumushi && !v.korogi; }), '雨天没有');
ok(at('2027-09-10', { weather: 'cloudy' }).matsumushi > 0, '阴天照鸣');
ok(!at('2027-11-10', { snow: 0.3 }).korogi && at('2027-11-10').korogi > 0, '地上有雪时蟋蟀也不叫');
ok(near(at('2027-10-20', { room: 'bedroom' }).korogi, at('2027-10-20').korogi * 0.4), '寝所里隔着墙（0.4）');
ok(at('2027-09-10', { room: null, view: [0, 0, 1400, 860] }).matsumushi > 0, '山居图上也听得见');

console.log('3. 蟋蟀越冷越慢');
ok(korogiCold('2027-09-15') === 0 && korogiCold('2027-09-30') === 0, '九月还暖：不放慢');
ok(korogiCold('2027-10-25') > 0 && korogiCold('2027-10-25') < korogiCold('2027-11-10'), '十月下旬起渐慢');
ok(korogiCold('2027-11-20') === 1 && korogiCold('2027-12-31') === 1, '十一月二十日以后最慢');

console.log('4. 真实的 Env：2027 年每天日落后一小时（京都时间）');
const days = { insects: [], matsumushi: [], korogi: [] };
for (let d = 0; d < 365; d++) {
  const noon = Env.at(Date.parse('2027-01-01T12:00:00+09:00') + d * 864e5);
  const g = Env.at(noon.sun.set + 60 * 60e3);
  const v = mix({ period: g.period, month: +g.date.slice(5, 7), date: g.date, weather: g.weather.kind, room: 'veranda' });
  for (const k in days) {
    assert.ok(Number.isFinite(v[k]) && v[k] >= 0 && v[k] <= 0.06 + 1e-9);
    if (v[k] > 0) { days[k].push(g.date); assert.ok(g.weather.kind !== 'rain' && g.weather.kind !== 'snow'); }
  }
}
const span = k => days[k].length + ' 天（' + days[k][0] + ' 到 ' + days[k].at(-1) + '）';
ok(days.insects.length > 30 && days.insects[0] >= '2027-08-10' && days.insects.at(-1) <= '2027-10-15', '鈴虫 ' + span('insects'));
ok(days.matsumushi.length > 30 && days.matsumushi[0] >= '2027-08-25' && days.matsumushi.at(-1) <= '2027-10-25', '松虫 ' + span('matsumushi'));
ok(days.korogi.length > 50 && days.korogi[0] >= '2027-08-25' && days.korogi.at(-1) <= '2027-11-25', '蟋蟀 ' + span('korogi'));
ok(days.korogi.at(-1) > days.matsumushi.at(-1) && days.matsumushi.at(-1) > days.insects.at(-1), '最后一声的次序：鈴虫 → 松虫 → 蟋蟀');

console.log('aki-no-mushi: ' + checks + ' checks ok');
