// 运行：node tests/semi.test.js
// 蝉時雨とひぐらし（Claude，2027-01-01）：夏天白天山上的蝉声，和早晚的ひぐらし。都是环境音层，
// 跟 mix() 的其他层一样只看日期、时段、天气和听者的位置，不记录、不解锁、不碰存档。
const assert = require('node:assert/strict');
const A = require('../ambient.js');
const Env = require('../env.js');
const { mix, semiSeason, higurashiSeason, SEMI_VOL, SEMI_CLOUDY, SEMI_OPEN, SEMI_MAP, SEMI_DAY, HIGURASHI_VOL } = A;
let checks = 0;
const ok = (cond, label) => { checks++; assert.ok(cond, label); console.log('  ok ' + label); };
const near = (a, b) => Math.abs(a - b) < 1e-4;
const at = (date, extra = {}) => mix({ period: 'noon', month: +date.slice(5, 7), date, weather: 'clear', room: 'kakei', ...extra });

console.log('1. 季节（京都：七月中旬初鸣，八月下旬起变稀，九月中旬止）');
ok(semiSeason('2027-07-01') === 0 && semiSeason('2027-07-08') === 0, '七月上旬还没有蝉时雨');
ok(semiSeason('2027-07-16') > 0 && semiSeason('2027-07-16') < 1, '七月中旬渐起：' + semiSeason('2027-07-16').toFixed(2));
ok(semiSeason('2027-07-25') === 1 && semiSeason('2027-08-10') === 1 && semiSeason('2027-08-20') === 1, '七月下旬到八月二十日最盛');
ok(semiSeason('2027-09-01') > 0 && semiSeason('2027-09-01') < semiSeason('2027-08-25'), '九月初变稀');
ok(semiSeason('2027-09-15') === 0 && semiSeason('2027-12-01') === 0 && semiSeason('2027-05-20') === 0, '九月中旬以后、冬天、春天都没有');
ok(higurashiSeason('2027-06-20') === 0 && higurashiSeason('2027-07-01') > 0, 'ひぐらし比蝉时雨早：六月底渐起');
ok(higurashiSeason('2027-09-10') > 0 && semiSeason('2027-09-10') < higurashiSeason('2027-09-10'), '九月上旬ひぐらし还在，比蝉时雨多');
ok(higurashiSeason('2027-09-20') === 0, '九月二十日以后没有ひぐらし');
ok(semiSeason(null, 8) === 1 && semiSeason(undefined, 1) === 0, '没有日期时按月份中旬（旧调用方只给 month）');

console.log('2. 时段和天气');
ok(near(at('2027-08-05').semi, SEMI_VOL), '八月正午、晴、懸樋：最响 ' + at('2027-08-05').semi);
ok(near(at('2027-08-05', { period: 'morning' }).semi, SEMI_VOL * SEMI_DAY.morning), '上午稍轻');
ok(at('2027-08-05', { period: 'dusk' }).semi === 0 && at('2027-08-05', { period: 'night' }).semi === 0 && at('2027-08-05', { period: 'dawn' }).semi === 0, '黄昏、夜里、黎明没有蝉时雨');
ok(at('2027-08-05', { weather: 'rain' }).semi === 0, '雨天没有蝉声');
ok(near(at('2027-08-05', { weather: 'cloudy' }).semi, SEMI_VOL * SEMI_CLOUDY), '阴天减半');
ok(near(at('2027-08-05', { period: 'dusk' }).higurashi, HIGURASHI_VOL), '八月黄昏：ひぐらし');
ok(at('2027-08-05', { period: 'dawn' }).higurashi > 0, '八月黎明：也有ひぐらし');
ok(at('2027-08-05').higurashi === 0 && at('2027-08-05', { period: 'night' }).higurashi === 0, '正午和夜里没有ひぐらし');
ok(at('2027-08-05', { period: 'dusk', weather: 'rain' }).higurashi === 0, '雨天黄昏没有ひぐらし');
ok(at('2027-08-05', { period: 'dusk', weather: 'cloudy' }).higurashi > 0, '阴天黄昏ひぐらし照鸣');

console.log('3. 听者的位置');
const kakei = at('2027-08-05').semi, pines = at('2027-08-05', { room: 'pines' }).semi;
const veranda = at('2027-08-05', { room: 'veranda' }).semi, study = at('2027-08-05', { room: 'study' }).semi;
const map = mix({ period: 'noon', month: 8, date: '2027-08-05', weather: 'clear', view: [0, 0, 1400, 860] }).semi;
ok(kakei === pines, '懸樋和松径都在树下，一样响');
ok(near(veranda, SEMI_VOL * SEMI_OPEN) && veranda < kakei, '廊下、溪边稍远');
ok(near(study, SEMI_VOL * SEMI_OPEN * 0.4), '书斋里隔着障子（0.4）');
ok(near(map, SEMI_VOL * SEMI_MAP) && map > 0, '山居图上也听得见（四面是山林）');
ok(mix({ period: 'noon', month: 8, weather: 'clear', legacyScene: 'veranda' }).semi > 0, '旧舞台（无 date）按月份也有');

console.log('4. 不压过懸樋的雫和溪声');
const k = at('2027-08-05');
ok(k.semi < A.KAKEHI_VOL * 1.5, '懸樋近景：蝉声层 ' + k.semi + '，雫 ' + A.KAKEHI_VOL + '（同一量级，不盖住）');
ok(at('2027-08-05', { room: 'stream' }).semi < at('2027-08-05', { room: 'stream' }).water, '溪边：溪声比蝉声大');

console.log('5. 真实的 Env：2027 年每天正午和日落后（京都时间）');
let semiDays = 0, higuDays = 0, first = null, last = null;
for (let d = 0; d < 365; d++) {
  const noon = Env.at(Date.parse('2027-01-01T12:30:00+09:00') + d * 864e5);
  const o = { period: noon.period, month: +noon.date.slice(5, 7), date: noon.date, weather: noon.weather.kind, room: 'kakei' };
  const v = mix(o);
  assert.ok(Number.isFinite(v.semi) && v.semi >= 0 && v.semi <= SEMI_VOL + 1e-9);
  if (v.semi > 0) { semiDays++; first = first || noon.date; last = noon.date; assert.ok(noon.weather.kind !== 'rain' && noon.weather.kind !== 'snow'); }
  const dusk = Env.at(noon.sun.set + 10 * 60e3);
  const h = mix({ period: dusk.period, month: +dusk.date.slice(5, 7), date: dusk.date, weather: dusk.weather.kind, room: 'kakei' });
  if (h.higurashi > 0) higuDays++;
}
ok(semiDays > 30 && semiDays < 70, '一年里正午听得到蝉时雨的天数 ' + semiDays + '（' + first + ' 到 ' + last + '）');
ok(first >= '2027-07-09' && last <= '2027-09-14', '只在七月中旬到九月中旬');
ok(higuDays > 40 && higuDays < 90, '日落后十分钟听得到ひぐらし的天数 ' + higuDays);

console.log('semi: ' + checks + ' checks ok');
