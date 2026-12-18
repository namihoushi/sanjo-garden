'use strict';
// Shared-moment recollections (chat-engine sharedMemoryTopic, a395ad7):
// a played scene is recalled only 1–7 game days later, only once per
// occurrence (chatSeen), with a 3-day cooldown, and only in its own scene.
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const src = fs.readFileSync(require.resolve('../chat-engine.js'), 'utf8');
const TODAY = '2027-03-10';
const day = n => new Date(Date.parse(TODAY) + n * 864e5).toISOString().slice(0, 10);

// rng always 0: the shared branch wins whenever a recall is available.
function recall(state, scene, recent) {
  const win = {};
  vm.runInNewContext(src, {window: win, garden() {}, setInterval() {}, s: state});
  const t = win.SanjoChat.compose({scene, g: {date: TODAY}, life: {recent}}, () => 0);
  return t && t.id.startsWith('shared-recall-') ? t : null;
}

const stories = [['stream-stone', 'stream'], ['sleeve-leaf', 'veranda'],
  ['cat-water', 'veranda'], ['stream-listen', 'stream'], ['ink-island', 'study']];
const openers = {'sleeve-leaf': '尊氏', 'cat-water': '尊氏', 'stream-listen': '直義', 'ink-island': '直義'};
for (const [event, scene] of stories) {
  const row = {id: event, date: day(-2)};
  const t = recall({}, scene, [row]);
  assert.equal(t && t.id, 'shared-recall-' + event, event);
  assert.equal(t.beats[0].act, 'recall');
  assert.equal(t.beats[0].evidence, row.date);
  if (openers[event]) assert.equal(t.opener, openers[event], event);
  assert.ok(t.beats.length === 3 && t.beats.every(b => b.ja && b.zh), event);
  assert.equal(recall({}, scene === 'stream' ? 'veranda' : 'stream', [row]), null, event + ' other scene');
}

// The invented island is only remembered after the corresponding shared event.
assert.equal(recall({}, 'study', []), null);
assert.equal(recall({}, 'study', [{id:'brush-care', date:day(-2)}]), null);
assert.equal(recall({chatSeen:{'shared-recall-ink-island':day(-1)}}, 'study', [{id:'ink-island',date:day(-2)}]), null);
assert.equal(recall({}, 'study', [{id:'ink-island',date:day(0)}]), null);
assert.equal(recall({}, 'study', [{id:'ink-island',date:day(-8)}]), null);
const stone = n => ({id: 'stream-stone', date: day(n)});
// Age window: today / tomorrow excluded, 1–7 days back included, 8 and 40 excluded.
for (const [n, ok] of [[1, false], [0, false], [-1, true], [-7, true], [-8, false], [-40, false]])
  assert.equal(!!recall({}, 'stream', [stone(n)]), ok, 'age ' + n);
// Malformed dates are ignored.
for (const date of ['2027-02-30', 'yesterday', 20270308])
  assert.equal(recall({}, 'stream', [{id: 'stream-stone', date}]), null, String(date));

const seen = n => ({chatSeen: {'shared-recall-stream-stone': day(n)}});
// Recalled once: chatSeen on/after the occurrence suppresses it, even past cooldown.
assert.equal(recall(seen(-5), 'stream', [stone(-6)]), null);
assert.equal(recall(seen(-6), 'stream', [stone(-6)]), null);
// A newer occurrence after that recall is a new memory once cooldown has passed …
assert.equal(recall(seen(-5), 'stream', [stone(-6), stone(-2)]).beats[0].evidence, day(-2));
// … but stays quiet inside the 3-day cooldown.
assert.equal(recall(seen(-2), 'stream', [stone(-6), stone(-1)]), null);
// Old saves without chatSeen / recent compose without throwing.
recall({}, 'stream', undefined);
recall({chatSeen: undefined}, 'veranda', []);
console.log('shared-recall ok');
