// 运行：node tests/bedroom-night.test.js
// 《存在しない夜》的修复（Claude，2026-12-13）：21:00 起两人进寝所，第一个人睡着之前都醒着，
// 寝所夜话才有开口的时刻；有人睡着后照旧安静；猫有时在两人睡前就进来。
const assert = require('node:assert/strict');
const C = require('../companionship.js');
const M = require('../mountain-model.js');
const s = { away: {}, livingHistory: { seed: 'winter' } };
let n = 0; const ok = (c, l) => { assert.ok(c, l); n++; console.log('  ok ' + l); };

const windows = [], catEarly = [];
for (let i = 0; i < 360; i++) {
  const date = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
  let awake = 0, cat = false, first = null;
  for (let m = 1260; m < 1440; m++) {
    const g = { date, period: 'night', minutes: m };
    const c = C.current(s, g);
    assert.equal(c?.room, 'bedroom', date + ' ' + m + ' 在寝所');
    if (!c.sleep.bro && !c.sleep.tada) {
      awake++; if (c.sleep.cat) cat = true;
      if (first === null) {
        first = m;
        const cast = M.cast(s, g);
        assert.ok(cast.every(p => p.zone === 'bedroom' && p.pose === 'sit'), '醒着时两人都坐在寝所');
      }
    } else assert.ok(first === null || awake > 0);
  }
  windows.push(awake); if (cat) catEarly.push(date);
}
ok(windows.every(w => w >= 30 && w <= 75), `每晚都有两人都醒着的寝所时刻（${Math.min(...windows)}–${Math.max(...windows)} 分钟）`);
ok(catEarly.length > 20 && catEarly.length < 200, `有些夜里猫在两人睡前就进了寝所（${catEarly.length}/360 夜）`);

// 一人睡着：另一人也在寝所，但 sleep 里有人睡着，chat-engine 的 asleep() 照旧挡住对话
let mixed = 0;
for (let i = 0; i < 360; i++) {
  const date = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
  for (let m = 1290; m < 1340; m++) {
    const g = { date, period: 'night', minutes: m }, c = C.current(s, g);
    if (c.sleep.bro !== c.sleep.tada) {
      mixed++;
      const cast = M.cast(s, g);
      assert.ok(cast.every(p => p.zone === 'bedroom'));
      assert.ok(cast.every(p => p.pose === (c.sleep[p.id] ? 'sleep' : 'sit')));
      break;
    }
  }
}
ok(mixed > 300, `一人先睡时两人都在寝所，睡着的躺下、醒着的坐着（${mixed} 夜）`);

// 21:00 之前、清晨：不变
const before = { date: '2026-01-10', period: 'night', minutes: 1259 };
ok(C.current(s, before) === null, '20:59 还不进寝所（没有作息时照旧）');
ok(M.cast(s, before).every(p => p.zone !== 'bedroom'), '20:59 人物不在寝所');
ok(C.current({ ...s, away: { bro: true } }, { ...before, minutes: 1300 }) === null && C.current({ ...s, story: true }, { ...before, minutes: 1300 }) === null, '出门、剧情时不进寝所');
console.log(`bedroom-night: ${n} 项全部通过`);
