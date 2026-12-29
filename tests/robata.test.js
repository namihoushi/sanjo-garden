// 炉端 (Claude, 2026-12-12): the new hearth room joins the daily life without crowding out the old places.
// Runs a whole year of the real simulation slot by slot and checks
//   1. the brothers sit by the hearth only from 立冬 to 啓蟄 (炉開き … 炉塞ぎ), never in summer;
//   2. it is an ordinary choice, not a takeover: in winter a modest share of daytime slots, and the veranda, study,
//      stream and pines are all still visited that winter;
//   3. on wet winter days it is a little likelier than on dry ones;
//   4. sitting there together is logged as hearth-together, the cat sometimes comes in to the ash (only to a tended fire);
//   5. map and close-up know the room (mountain-model route, stage space, map-light fire plan).
const assert = require('node:assert/strict');
const Life = require('../life.js');
const Env = require('../env.js');
const M = require('../mountain-model.js');
const Stage = require('../stage-model.js');
const { rohi, rohiPool, roKurasa, roSeason, lampPlan } = require('../map-light.js');
const SLOT = Life.SLOT;
let n = 0;
const ok = (c, label) => { assert.ok(c, label); n++; console.log('  ok ' + label); };

const start = Date.parse('2026-06-20T00:00:00+09:00'), end = Date.parse('2027-06-20T00:00:00+09:00');
const state = { livingHistory: { seed: 'robata' } };
const tally = { winter: { all: 0, hearth: 0, wet: 0, wetHearth: 0, dry: 0, dryHearth: 0, places: {} }, off: { all: 0, hearth: 0 } };
let catHere = 0, lastFire = -99, togetherText = '';
for (let t = start; t < end; t += SLOT) {
  Life.advance(state, t, t + SLOT, Env.at);
  const g = Env.at(t + SLOT), h = state.livingHistory;
  if (!['morning', 'noon', 'afternoon'].includes(g.period)) continue;
  const season = roSeason(g), wet = ['rain', 'snow'].includes(g.weather.kind);
  for (const who of Life.people) {
    const a = h.actors[who];
    if (!a || a.status !== 'active') continue;
    const k = season ? tally.winter : tally.off, here = a.scene === 'robata';
    k.all++; if (here) k.hearth++;
    if (season) {
      k.places[a.scene] = (k.places[a.scene] || 0) + 1;
      if (wet) { k.wet++; if (here) k.wetHearth++; } else { k.dry++; if (here) k.dryHearth++; }
      if (here) assert.equal(a.id, 'hearth');
    }
  }
  const row = h.recent.at(-1);
  if (row?.id === 'hearth-together') togetherText = row.text;
  const slot = Math.floor((t + SLOT) / SLOT);
  if (Object.values(h.actors).some(a => a.scene === 'robata' && a.status === 'active')) lastFire = slot;
  if (h.garden.cat.scene === 'robata') {
    catHere++;
    // it comes in only to a tended fire, and may doze on by the warm ash for a little while after
    assert.ok(slot - lastFire <= 2, 'the cat comes in only while the fire is tended');
  }
}
const W = tally.winter, share = W.hearth / W.all;
console.log(`  冬季白天：炉端 ${W.hearth}/${W.all}（${(share * 100).toFixed(1)}%），雨雪天 ${(W.wetHearth / W.wet * 100).toFixed(1)}%，晴天 ${(W.dryHearth / W.dry * 100).toFixed(1)}%；猫在炉端 ${catHere} 次`);
console.log('  冬季各处：' + JSON.stringify(W.places));
ok(tally.off.hearth === 0, '炉塞ぎ之后（春分到立冬）一次也不去炉端');
ok(share > .04 && share < .25, '冬天炉端是寻常的去处之一，不独占（' + (share * 100).toFixed(1) + '%）');
ok(['veranda', 'study', 'stream', 'pines'].every(p => W.places[p] > 50), '冬天廊下、书斋、溪边、松径照样都去');
ok(W.wetHearth / W.wet > W.dryHearth / W.dry, '雨雪天比晴天更常围炉');
ok(state.livingHistory.habits['hearth-together'] > 0, '有一起围炉的记录（hearth-together）');
ok(/炉端/.test(togetherText), '记录文字写的是炉端：' + togetherText);
ok(catHere > 0, '有人烤火时，猫有时也进来');

ok(M.sites.robata && M.route('veranda', 'robata').length > 2, '山居图上有炉端，从廊下能走过去');
const g = (date, extra = {}) => ({ ...Env.at(Date.parse(date + 'T13:00:00+09:00')), ...extra });
const cast = M.cast({ away: {}, livingHistory: { actors: { 尊氏: { id: 'hearth', scene: 'robata', status: 'active' }, 直义: { id: 'tea', scene: 'veranda', status: 'active' } } } }, g('2026-12-12'));
ok(cast[0].zone === 'robata' && cast[0].action === '围炉', '山居图上尊氏在炉端、动作是围炉');
ok(Stage.spaces.robata && Stage.layout('robata', { livingHistory: { actors: { 尊氏: { id: 'hearth', scene: 'robata', status: 'active' }, 直义: { id: 'tea', scene: 'veranda', status: 'active' } }, garden: {} } })
  .people.map(p => p.visible).join() === 'true,false', '近景只画在炉端的人');
ok(roSeason(g('2026-11-08')) && !roSeason(g('2026-11-06')), '炉開き：立冬（2026-11-07）起');
ok(roSeason(g('2027-03-19')) && !roSeason(g('2027-03-22')), '炉塞ぎ：春分（2027-03-21）前后');
const winterDay = g('2026-12-12');
ok(rohi(winterDay, cast).fire === 1, '有人在炉端时火是旺的');
ok(rohi(winterDay, []).fire === 0 && rohi(winterDay, []).ember > 0, '没人时埋着火（埋み火）');
ok(rohi(winterDay, [{ zone: 'robata', pose: 'sleep' }]).fire === 0, '睡着的人不算看火');
ok(rohi(g('2027-07-10'), cast).ash === 1 && rohi(g('2027-07-10'), cast).fire === 0, '夏天炉里只是平整的灰');
ok(lampPlan(1, [{ zone: 'robata', pose: 'sit' }], false).robata > .5 && lampPlan(0, [{ zone: 'robata', pose: 'sit' }], false).robata === 0,
  '天黑后有人在炉端，山居图上那间屋透出火光；白天不亮');
// 炉の火影 (2026-12-16): the glow laid over the night shade
ok(rohiPool(rohi(winterDay, cast), 0) === 0 && rohiPool(rohi(winterDay, []), 0) === 0, '白天炉火不另加夜色上的火影');
ok(rohiPool(rohi(winterDay, []), 1) === .5 && rohiPool(rohi(winterDay, cast), 1) === .8, '夜里：埋み火 .5，有人看火 .8');
ok(rohiPool(rohi(winterDay, []), .5) === .25, '薄暮：火影随天色渐显');
ok(rohiPool(rohi(g('2027-07-10'), []), 1) === 0, '夏夜炉里是灰，没有火影');
// 曇り・雪の日の炉火 (2026-12-29): a grey day is a little like dusk for the hearth (roKurasa), never less than the night
const wx = (kind, alt = 30) => ({ sun: { alt }, weather: { kind } });
ok(roKurasa(wx('clear'), 0) === 0, '晴天白天：不另加暗（炉火照旧）');
ok(roKurasa(wx('rain'), 0) === .35 && roKurasa(wx('cloudy'), 0) === .21 && roKurasa(wx('snow'), 0) === .175, '雨 .35 > 阴 .21 > 雪 .175');
ok(roKurasa(wx('rain', -10), 1) === 1 && roKurasa(wx('rain', 0), .5) === .5 && roKurasa(wx('rain', 0), .1) === .35, '夜里、薄暮：取天色本身（不会比它少），日落时灰天的那份不先退');
ok(rohiPool(rohi(winterDay, cast), roKurasa(wx('rain'), 0)) === .28, '雨天白天有人看火：火影 .28');
{ let last = .35, jump = 0; // 日落前后不跳、不先暗后亮：只升不降
  for (let a = 10; a >= -8; a -= .25) { const dk = Math.min(1, Math.max(0, (2 - a) / 10)), v = roKurasa(wx('rain', a), dk); jump = Math.max(jump, Math.abs(v - last)); if (v < last) jump = 1; last = v; }
  ok(jump < .06, `雨天傍晚 roKurasa 连续、只升不降（最大一步 ${jump.toFixed(3)}）`); }
console.log(`robata: ${n} 项全部通过`);
