// 懸樋と閼伽棚（Claude，2026-12-31）：小佛堂后面的新近景。这里只查接口和纯函数：
//   1. stage-model 的 spaces.kakei：三个锚点都在舞台里，站着（户外），两人不挤在一起；
//   2. 山居图：sites.kakei 和路线接得上（从小佛堂再走一小段），mountain.js 有热点、能「到懸樋近看」；
//   3. 閼伽棚の花：按日期四季（椿、山吹、桔梗，秋天是『徒然草』的菊・紅葉），paint('kakei') 画出来；
//   4. 懸樋の雫：只在这个近景、开了声音、5 秒以后才有；间隔大致均匀，雨天更密；户外、无檐（没有雨垂れ）；
//   3b. 水鉢の花びら・木の葉（2027-01-01）：konoha 按日期（山桜花瓣 3/25–4/24，红叶 11/5–12/5，朽叶 12/6–2/28），漂的都在水面椭圆里、
//       不压滴水点，减少动态时不动；地上的 [data-konoha-ground] 由 map-light.js 在积雪下调淡；换季会重画；
//   5. 画（assets/kakei.svg）存在，800 × 450，樋口和水钵的锚点与说明一致；离线清单和天空地平线都有它。
// 作息接入（兄弟俩自己去汲閼伽水）由 GPT 做，这里不测。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1. stage anchors
const S = require('../stage-model.js');
const k = S.spaces.kakei;
ok(k && k.name === '懸樋', 'spaces.kakei');
for (const id of ['bro', 'tada', 'cat']) {
  const [x, y, s] = k[id];
  ok(x > 60 && x < 740 && y > 300 && y < 440 && s > .4 && s < 1, id + ' anchor on the ground of the close-up');
}
ok(k.bro[0] - k.tada[0] >= 150, 'the two stand either side of the 水鉢');
const there = { livingHistory: { cursor: 10, actors: {
  '尊氏': { id: 'rest', scene: 'kakei', status: 'active', since: 10 },
  '直义': { id: 'rest', scene: 'kakei', status: 'active', since: 10 } }, garden: {} } };
const view = S.layout('kakei', there);
ok(view.people.every(p => p.visible && p.outdoor), 'both visible and out of doors');
ok(view.people.every(p => !['sit', 'talk', 'turn', 'watch'].includes(p.pose)), 'standing, not seated on the ground: ' + view.people.map(p => p.pose));
const away = S.layout('kakei', { livingHistory: { cursor: 10, actors: {
  '尊氏': { id: 'reading', scene: 'study', status: 'active', since: 10 },
  '直义': { id: 'sutra', scene: 'study', status: 'active', since: 10 } }, garden: {} } });
ok(away.people.every(p => !p.visible), 'nobody there unless the schedule puts them there');

// 2. the map
const M = require('../mountain-model.js');
ok(M.sites.kakei?.label === '懸樋', 'sites.kakei');
ok(JSON.stringify(M.routes.kakei.at(-1)) === JSON.stringify(M.sites.kakei.at), 'route ends at the site');
const fromShrine = M.route('shrine', 'kakei');
ok(JSON.stringify(fromShrine) === JSON.stringify([M.sites.shrine.at, M.sites.kakei.via, M.sites.kakei.at]), 'a short walk on from the 小佛堂');
const mt = read('mountain.js');
ok(/\['kakei','懸樋',\d+,\d+,'[^']+'\]/.test(mt), 'map hotspot');
ok(/roomsWithCloseups=new Set\(\[[^\]]*'kakei'/.test(mt), 'has a close-up');
ok(/id==='kakei'\?'到'/.test(mt), 'outdoor wording: 到懸樋近看');
ok(mt.includes('id="mapKakei"'), 'drawn on the map');

// 3. flowers on the 閼伽棚
require('../room-scroll.js');
const R = globalThis.SanjoRooms;
const season = { '2027-01-10': 'tsubaki', '2027-03-10': 'tsubaki', '2027-03-11': 'yamabuki', '2027-05-31': 'yamabuki',
  '2027-06-01': 'kikyo', '2027-09-08': 'kikyo', '2027-09-09': 'kiku', '2027-11-30': 'kiku', '2027-12-01': 'tsubaki' };
for (const [d, want] of Object.entries(season)) ok(R.akadana(d) === want, d + ' → ' + want + ' (' + R.akadana(d) + ')');
ok(R.akadana('') === '' && R.akadana(undefined) === '', 'no date, no flowers');
for (const [d, want] of Object.entries(season)) {
  const art = R.paint('kakei', { date: d, period: 'noon', weather: { kind: 'clear' } });
  ok(art.includes('data-akadana="' + want + '"'), 'painted ' + want);
}
ok(/#b9452c/.test(R.paint('kakei', { date: '2027-11-03', period: 'noon', weather: { kind: 'clear' } })), 'autumn has 紅葉 with the 菊');
ok(/scene==='kakei'\?\(SanjoRooms\.akadana/.test(read('presentation.js')), 'repaints when the season changes');
// 棚の閼伽桶 (Claude, 2027-01-01): one pail. It is a stage layer (room-scroll.js AKA_OKE), not part of the art, and it
// leaves the shelf while someone holds it (p.akaBucket); the hand-held pail is the same 手桶 ×1.5 about its grip.
const kk = R.paint('kakei', { date: '2027-04-12', period: 'noon', weather: { kind: 'clear' } });
ok((kk.match(/data-akadana-oke/g) || []).length === 1 && kk.includes('M174 246L177 222H205L208 246Z'), 'the pail stands on the shelf (stage layer)');
ok(!read('assets/kakei.svg').includes('M174 246L177 222H205L208 246Z'), 'and is no longer painted into the art');
ok(R.paint('veranda', { date: '2027-04-12', period: 'noon', weather: { kind: 'clear' } }).indexOf('data-akadana-oke') < 0, 'only at the 懸樋');
const pres = read('presentation.js');
ok(/querySelector\('\[data-akadana-oke\]'\)[\s\S]{0,200}scene==='kakei'&&cast\.people\.some\(p=>p\.visible&&p\.akaBucket\)\?'none':''/.test(pres), 'hidden while a visible figure holds the pail');
ok(/M-17 40L-14 16H14L17 40Z/.test(pres) && /K=1\.5/.test(pres), 'the hand-held pail is the shelf pail ×1.5 about the grip');

// 3b. 水鉢の花びら・木の葉 (Claude, 2027-01-01): 山桜 petals in spring, 紅葉 then 朽葉 through the winter
const kon = { '2027-03-24': '', '2027-03-25': 'hana', '2027-04-24': 'hana', '2027-04-25': '', '2027-07-20': '', '2027-11-04': '',
  '2027-11-05': 'momiji', '2027-12-05': 'momiji', '2027-12-06': 'kuchiba', '2028-01-10': 'kuchiba', '2028-02-28': 'kuchiba', '2028-02-29': 'kuchiba', '2028-03-01': '' };
for (const [d, want] of Object.entries(kon)) ok(R.konoha(d) === want, 'konoha ' + d + ' → ' + (want || 'none') + ' (' + R.konoha(d) + ')');
ok(R.konoha('') === '' && R.konoha(undefined) === '', 'no date, no leaves');
for (const [d, k, nf] of [['2027-04-02', 'hana', 8], ['2027-11-20', 'momiji', 5], ['2027-12-20', 'kuchiba', 3]]) {
  const art = R.paint('kakei', { date: d, period: 'noon', weather: { kind: 'clear' } });
  ok(art.includes('data-konoha="' + k + '"') && art.includes('data-konoha-ground=""'), 'painted ' + k);
  const fl = art.slice(art.indexOf('data-konoha-float'));
  const at = [...fl.matchAll(/<g transform="translate\(([\d.]+) ([\d.]+)\)"><g class="rs-uki"/g)].map(m => [+m[1], +m[2]]);
  ok(at.length === nf, k + ': ' + nf + ' afloat (' + at.length + ')');
  ok(at.every(([x, y]) => ((x - 430) / 40) ** 2 + ((y - 329) / 6.5) ** 2 <= 1), k + ': all within the water of the 水鉢');
  ok(at.every(([x]) => Math.abs(x - 435) >= 6), k + ': none where the drip falls (x 435)');
  ok(art.indexOf('data-konoha=') < art.indexOf('data-akadana-oke'), k + ': under the shelf pail and flowers');
}
ok(R.paint('kakei', { date: '2027-07-20', period: 'noon', weather: { kind: 'clear' } }).indexOf('data-konoha') < 0, 'nothing in summer');
ok(R.paint('veranda', { date: '2027-11-20', period: 'noon', weather: { kind: 'clear' } }).indexOf('data-konoha') < 0, 'only at the 懸樋');
ok(/#f6e4e2/.test(R.paint('kakei', { date: '2027-04-02', period: 'noon', weather: { kind: 'clear' } })), 'spring: pale 山桜 petals');
ok(/@media \(prefers-reduced-motion:reduce\)\{\.rs-uki\{animation:none\}\}/.test(read('room-scroll.js')), 'the drift stops for reduced motion');
ok(/scene==='kakei'\?\(SanjoRooms\.akadana\?\.\(light\.date\)\|\|''\)\+'-'\+\(SanjoRooms\.konoha\?\.\(light\.date\)\|\|''\)/.test(read('presentation.js')), 'repaints when the leaves change');
ok(/#roomPrint \[data-konoha-ground\]'\)\?\.setAttribute\('opacity', \(1 - clamp\(yuki\(g, prev\)\.lying/.test(read('map-light.js')), 'lying snow covers the leaves on the ground');

// 4. the drip
const A = require('../ambient.js');
const t0 = 1e6, rnd = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
ok(A.kakehiPlan({ on: true, room: 'kakei', weather: 'clear' }, t0, t0 + 4e3, rnd).length === 0, 'not in the first seconds');
ok(A.kakehiPlan({ on: false, room: 'kakei', weather: 'clear' }, t0, t0 + 6e4, rnd).length === 0, 'silent when off');
for (const room of [null, 'shrine', 'stream', 'veranda']) ok(A.kakehiPlan({ on: true, room, weather: 'clear' }, t0, t0 + 6e4, rnd).length === 0, 'only at the 懸樋, not ' + room);
let dry = 0, wet = 0;
for (let i = 0; i < 200; i++) {
  const p = A.kakehiPlan({ on: true, room: 'kakei', weather: 'clear' }, t0, t0 + 6e4, rnd);
  dry += p.length;
  for (let j = 0; j < p.length; j++) {
    assert.ok(p[j].at >= 0 && p[j].at < 5 && p[j].vol > 0 && p[j].vol <= A.KAKEHI_VOL && p[j].f >= 560 && p[j].f <= 780);
    if (j) assert.ok(p[j].at - p[j - 1].at >= A.KAKEHI_GAP * .85 - 1e-9 && p[j].at - p[j - 1].at <= A.KAKEHI_GAP * 1.15 + 1e-9, 'nearly in time');
  }
  wet += A.kakehiPlan({ on: true, room: 'kakei', weather: 'rain' }, t0, t0 + 6e4, rnd).length;
}
ok(dry / 200 > 3 && dry / 200 < 4.5, 'about one drop each 1.35 s: ' + dry / 200 + ' per 5 s');
ok(wet > dry * 1.4, 'the pipe runs fuller in rain: ' + wet + ' vs ' + dry);
ok(A.OPEN_AIR.has('kakei') && !A.underEave('kakei'), 'open air, no eave (no 雨垂れ, no 雪の玉水)');
ok(A.mix({ room: 'kakei', period: 'noon', month: 5, weather: 'rain' }).rain > 0.17, 'full rain out there');
ok(A.amadarePlan({ on: true, room: 'kakei', weather: 'rain' }, t0, t0 + 6e4, rnd).length === 0, 'no eave drops');

// 5. the art and its plumbing
const svg = read('assets/kakei.svg');
ok(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 800 450">/.test(svg), '800 × 450');
ok(svg.includes('id="kakehi"') && svg.includes('id="mizubachi"') && svg.includes('id="akadana"'), 'pipe, basin and shelf');
ok(/<ellipse id="kkMizu" cx="430" cy="329"/.test(svg), 'water of the 水鉢 where the drip lands');
ok(/prefers-reduced-motion:reduce/.test(svg), 'the drip stops for reduced motion');
ok(!/<image|href="http/.test(svg), 'self-contained');
const sw = read('sw.js');
ok(sw.includes("'assets/kakei.svg'"), 'offline cache has the art');
ok(/kakei:\[\d+,[\d.]+,\d+\]/.test(read('index.html')), 'sky horizon for the close-up');
console.log('kakei: ' + n + ' checks passed');
