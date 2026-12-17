// 小佛堂 (Claude, 2026-12-13): the little 持仏堂 at the end of the path joins the daily life as a short, occasional visit.
// Runs a whole year of the real simulation slot by slot and checks
//   1. burning incense before the 地蔵 is an ordinary choice all year, but a small share of the day, likelier in the morning;
//   2. they never set out for it on a wet day (the path runs by the pines), and it crowds out none of the old places;
//   3. going together is logged as incense-together;
//   4. map and close-up know the room (route, map action, stage space, the 常灯明 and incense smoke plan).
const assert = require('node:assert/strict');
const Life = require('../life.js');
const Env = require('../env.js');
const M = require('../mountain-model.js');
const Stage = require('../stage-model.js');
const { jibutsu, lampPlan } = require('../map-light.js');
const SLOT = Life.SLOT;
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };

const start = Date.parse('2026-06-20T00:00:00+09:00'), end = Date.parse('2027-06-20T00:00:00+09:00');
const state = { livingHistory: { seed: 'shrine' } };
const t = { all: 0, here: 0, morning: 0, morningHere: 0, later: 0, laterHere: 0, wetStarts: 0, places: {}, months: new Set() };
let togetherText = '';
const prevScene = {};
for (let ms = start; ms < end; ms += SLOT) {
  Life.advance(state, ms, ms + SLOT, Env.at);
  const g = Env.at(ms + SLOT), h = state.livingHistory;
  const wet = ['rain', 'snow'].includes(g.weather.kind);
  for (const who of Life.people) {
    const a = h.actors[who];
    // setting out: the actor is newly at the shrine this slot
    if (a?.scene === 'shrine' && prevScene[who] !== 'shrine' && a.status === 'active' && wet) t.wetStarts++;
    prevScene[who] = a?.status === 'active' ? a.scene : null;
  }
  if (!['morning', 'noon', 'afternoon'].includes(g.period)) continue;
  for (const who of Life.people) {
    const a = h.actors[who];
    if (!a || a.status !== 'active') continue;
    const here = a.scene === 'shrine';
    t.all++; if (here) { t.here++; t.months.add(g.date.slice(0, 7)); assert.equal(a.id, 'incense'); }
    t.places[a.scene] = (t.places[a.scene] || 0) + 1;
    if (g.period === 'morning') { t.morning++; if (here) t.morningHere++; } else { t.later++; if (here) t.laterHere++; }
  }
  const row = h.recent.at(-1);
  if (row?.id === 'incense-together') togetherText = row.text;
}
const share = t.here / t.all;
console.log(`  白天：小佛堂 ${t.here}/${t.all}（${(share * 100).toFixed(1)}%），上午 ${(t.morningHere / t.morning * 100).toFixed(1)}%，中午以后 ${(t.laterHere / t.later * 100).toFixed(1)}%`);
console.log('  各处：' + JSON.stringify(t.places));
ok(share > .015 && share < .08, '小佛堂是偶尔去的地方，不独占（' + (share * 100).toFixed(1) + '%）');
ok(t.months.size >= 11, '一年里几乎每个月都去过（' + t.months.size + ' 个月）');
ok(t.morningHere / t.morning > t.laterHere / t.later, '上午（朝の勤め）比中午以后更常去');
ok(t.wetStarts === 0, '雨雪天不往山径上的小佛堂去');
ok(['veranda', 'stream', 'pines', 'robata'].every(p => t.places[p] > 500), '廊下、溪边、松径、炉端照样都去');
ok(state.livingHistory.habits['incense-together'] > 0, '有一起焚香的记录（incense-together）');
ok(/小佛堂/.test(togetherText), '记录文字写的是小佛堂：' + togetherText);

ok(M.sites.shrine && M.route('veranda', 'shrine').length > 2, '山居图上从廊下能走到小佛堂');
const g = Env.at(Date.parse('2026-12-13T08:30:00+09:00'));
const cast = M.cast({ away: {}, livingHistory: { actors: { 尊氏: { id: 'incense', scene: 'shrine', status: 'active' }, 直义: { id: 'tea', scene: 'veranda', status: 'active' } } } }, g);
ok(cast[0].zone === 'shrine' && cast[0].action === '焚香', '山居图上尊氏在小佛堂、动作是焚香');
ok(Stage.layout('shrine', { livingHistory: { actors: { 尊氏: { id: 'incense', scene: 'shrine', status: 'active' }, 直义: { id: 'tea', scene: 'veranda', status: 'active' } }, garden: {} } })
  .people.map(p => p.visible).join() === 'true,false', '近景只画在小佛堂的人');
ok(jibutsu(0, []).flame === 1 && jibutsu(1, []).flame === 1, '常灯明昼夜都点着，没人时也不灭');
ok(jibutsu(1, []).glow > jibutsu(0, []).glow && jibutsu(0, []).glow > 0, '天黑后灯光更明显，白天只是小小的火');
ok(jibutsu(0, cast).smoke === 1 && jibutsu(0, []).smoke === 0, '有人在时香炉里才有烟');
ok(jibutsu(0, [{ zone: 'shrine', pose: 'sleep' }]).smoke === 0, '睡着的人不算在焚香');
// 常灯明の灯影（2026-12-17）：夜色之上另加的灯影，白天没有，天黑后 .6，不随有没有人改变（灯昼夜都点着）
ok(jibutsu(0, cast).pool === 0 && jibutsu(0, []).pool === 0, '白天常灯明不另加夜色上的灯影');
ok(jibutsu(1, []).pool === .6 && jibutsu(1, cast).pool === .6, '夜里灯影 .6，有没有人都一样');
ok(jibutsu(.5, []).pool === .3, '黄昏按天色渐亮（.5 → .3）');
ok(lampPlan(1, [], true).shrine > 0 && lampPlan(1, cast, false).shrine === lampPlan(1, [], true).shrine, '山居图上小佛堂的常灯明和近景一致：夜里总亮着');
console.log(`shrine: ${n} 项全部通过`);
