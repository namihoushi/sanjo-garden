'use strict';
// 懸樋の光・懸樋の冬（Claude，2026-12-31）：map-light.js 的纯函数和懸樋素材的对位。
// 浏览器里的实拍和截图在 tests/kakei-fuyu.py。
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const Env = require('../env'), L = require('../map-light.js');
const { YAMA_ART, MIZUWA, TSUKI, YUKI_AKARI, YAMA_NO_HA, AKEBONO, KAKEI, koori, tsurara, suigetsu, frost, frostSeason } = L;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'kakei.svg'), 'utf8');
const J = (d, h) => Date.parse(d + 'T00:00:00+09:00') + h * 3600e3;
const prevOf = t => Env._internal.weather(Date.parse(Env.at(t).date + 'T12:00:00+09:00') - 864e5).kind;
const fake = (date, minutes, alt, kind, moon = { alt: -30, az: 180, illum: 0 }) => ({ date, minutes, sun: { alt }, moon, weather: { kind } });

// 户外近景的光影都包括懸樋
ok(YAMA_ART.kakei && TSUKI.outdoor.includes('kakei') && YUKI_AKARI.outdoor.includes('kakei'), '懸樋加入户外近景：远山、地面、月白、雪光');
ok(YAMA_NO_HA.ridges.kakei === YAMA_ART.kakei.far && svg.includes(`<path id="kkFar" d="${YAMA_ART.kakei.far}"`), '日月从懸樋的远山（kkFar）后升起');
ok(AKEBONO.bands.kakei.every(([x, y]) => y < 110), '曙の雲在远山之上的天空里');
ok(YAMA_ART.kakei.matsu.length === 0, '懸樋没有松：不挖松影，不加松雪');
const mizu = /<ellipse id="kkMizu" cx="(\d+)" cy="(\d+)" rx="(\d+)" ry="([\d.]+)"/.exec(svg).slice(1).map(Number);
ok(YAMA_ART.kakei.water === `M${mizu[0] - mizu[2]} ${mizu[1]}a${mizu[2]} ${mizu[3]} 0 1 0 ${2 * mizu[2]} 0a${mizu[2]} ${mizu[3]} 0 1 0 ${-2 * mizu[2]} 0Z`, '水面遮罩就是 kakei.svg 的 kkMizu');
const basin = /<path d="(M364 338[^"]+)" fill="url\(#ishi\)"/.exec(svg)[1];
ok(YAMA_ART.kakei.keep.includes(basin), '水鉢的石身不积雪（keep 用素材同一条路径），只有钵沿积雪');
const ring = /<ellipse class="kk-ring" cx="(\d+)" cy="(\d+)" rx="(\d+)"/.exec(svg).slice(1).map(Number);
ok(KAKEI.hole[0] === ring[0] && KAKEI.hole[1] === ring[1] && KAKEI.hole[2] > ring[2], '薄氷在滴水处留一个洞，比滴水的水轮大');
ok(MIZUWA.kakei.rings.every(([x, y, r]) => Math.abs(x - mizu[0]) + r < mizu[2] && Math.abs(x - ring[0]) > 8), '雨的水轮都在水面内，避开滴水的水轮');

// 薄氷：只在严冬晴朝，比霜留得久，正午前化开；雨天、下午没有
const g7 = fake('2027-01-15', 420, 2, 'clear'), g10 = fake('2027-01-15', 600, 22, 'clear');
ok(koori(g7, 'clear') === 1 && koori(g7, 'cloudy') === .5, '一月晴朝结满冰，前一天阴则一半');
ok(koori(g10, 'clear') > 0 && frost(g10, 'clear') === 0, '日高 22° 霜已化，冰还剩一些（' + koori(g10, 'clear') + '）');
ok(koori(fake('2027-01-15', 690, 31, 'clear'), 'clear') < .1, '冬至前后正午（日高约 31°）冰差不多化完');
ok(koori(fake('2027-01-15', 760, 30, 'clear'), 'clear') === 0 && koori(fake('2027-01-15', 60, -60, 'clear'), 'clear') === 0, '下午和半夜两点前没有');
ok(koori(fake('2027-01-15', 420, 2, 'rain'), 'clear') === 0, '雨天没有');
ok(koori(fake('2026-11-25', 420, 2, 'clear'), 'clear') === 0 && frostSeason('2026-11-25') > 0, '十一月下旬已有霜，还不结冰');
ok(koori(fake('2027-06-15', 300, 2, 'clear'), 'clear') === 0, '夏天没有');
ok(koori(fake('2027-01-15', 420, 2, 'snow'), 'snow') === .6 && koori(fake('2027-01-15', 420, 2, 'cloudy'), 'clear') === .25, '雪天、阴天的早晨结得薄');
// 冰柱：只有一部分严寒的早晨，冰化过半就没有
let ice = 0, icicles = 0, winter = 0;
for (let t = J('2026-12-21', 7); t < J('2027-02-15', 7); t += 864e5) {
  const g = Env.at(t), p = prevOf(t); winter++;
  if (koori(g, p) > .5) ice++;
  if (tsurara(g, p) > 0) { icicles++; ok(koori(g, p) > .5, g.date + ' 有冰柱时冰也结着'); }
}
ok(ice > 5 && ice < winter * .8, `严冬 ${winter} 天里 ${ice} 个早晨结冰`);
ok(icicles > 0 && icicles < ice * .5, `其中 ${icicles} 个早晨有冰柱（不到一半）`);
ok(tsurara(fake('2027-01-15', 600, 22, 'clear'), 'clear') === 0, '日高 22° 冰柱已化');

// 水鉢の月：晴夜、月在适当的高度、不太细、没结冰
const night = (alt, illum, az = 180) => fake('2027-05-20', 1260, -30, 'clear', { alt, az, illum });
ok(suigetsu(night(40, 1), 'clear', 1).op === KAKEI.tsukiOp, '满月高 40°：水鉢映月');
ok(suigetsu(night(5, 1), 'clear', 1).op === 0 && suigetsu(night(80, 1), 'clear', 1).op === 0, '月太低或在头顶，看不到');
ok(suigetsu(night(40, .1), 'clear', 1).op === 0, '细月不映');
ok(suigetsu({ ...night(40, 1), weather: { kind: 'cloudy' } }, 'clear', 1).op === 0, '阴天不映');
ok(suigetsu(night(40, 1), 'clear', 0).op === 0, '白天的月不映');
ok(suigetsu(fake('2027-01-15', 300, -20, 'clear', { alt: 40, az: 240, illum: 1 }), 'clear', 1).op === 0, '结冰的冬晨不映');
const w = suigetsu(night(40, 1, 100), 'clear', 1), e = suigetsu(night(40, 1, 260), 'clear', 1);
ok(w.dx < e.dx && mizu[0] + w.dx - w.rx * 2 > mizu[0] - mizu[2] && mizu[0] + e.dx + e.rx * 2 < mizu[0] + mizu[2], '月的位置随方位左右移动，倒影和光晕都在水面里');
ok(mizu[0] + w.dx - w.rx > 424, '避开素材左边固定的天光高光（x 402–424）');
// 真实一年：晴夜里大约多少晚能看到
let seen = 0;
for (let t = J('2027-01-01', 21); t < J('2028-01-01', 21); t += 864e5) { const g = Env.at(t); if (suigetsu(g, prevOf(t), 1).op > .3) seen++; }
ok(seen > 30 && seen < 200, `2027 年 21 点水鉢映月的晚上：${seen}`);

// 页面里的层
const src = fs.readFileSync(path.join(__dirname, '..', 'map-light.js'), 'utf8');
ok(/cs-koori-kakei/.test(src) && /cs-tsurara-kakei/.test(src) && /cs-mizuwa-kakei/.test(src) && /id: 'closeSuigetsu'/.test(src), '薄氷、冰柱、雨的水轮、水中月各有一层');
ok(/closeSuigetsu\.innerHTML = '<g mask="url\(#ctHito\)">/.test(src), '水中月不叠在人物身上（ctHito）');
ok(/prefers-reduced-motion:reduce\)\{\.kk-suigetsu\{animation:none\}/.test(src), '减弱动态时水中月不晃');
ok(/drawCloseSuigetsu\(art \? stage\.dataset\.scene : '', g, prevKind, dark\)/.test(src), '每次 paint 都更新水中月');
console.log('kakei-light', n, 'assertions; 2027 年水鉢映月', seen, '晚；严冬结冰', ice, '个早晨、冰柱', icicles);
