// 运行：node tests/chat-daylight.test.js
// 闲聊话题的日照时段（Claude）：台词里说「此刻有太阳」的话题（日が強い・眩しい・干す・太阳晃眼……），
// when.periods 必须限定在白天（morning / noon / afternoon），不能在夜里或天还没亮时开出来。
// 「日が暮れる前に」这种说「天黑之前」的，允许 dusk，但不能是 night。
// 只说一般性质的台词（「那边晒得到太阳」「猫早上待在东边」）不算，写在 GENERAL 里并注明理由。
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = {};
require(path.join(__dirname, '../content/chat-topics.js'));
require(path.join(__dirname, '../content/chat-topics-claude.js'));
const topics = window.SanjoChatTopics;
assert.ok(Array.isArray(topics) && topics.length > 50, '话题读取失败');

const DAY = ['morning', 'noon', 'afternoon'];
const SUN_NOW = /日が強|日が眩|眩し|日差し|日なた|日向|干しま|干す|太阳有点|太阳晃|日照太强|阳光|晒书/;
const BEFORE_DARK = /日が暮れる前|天黑之前/;
// 一般性质，不是「此刻」：任何时段都说得通
const GENERAL = {
  'c-cat-east': '说猫「早上」总在东廊，是习惯，不是此刻的日照',
  'c-vase': '「那边晒得到太阳」是位置的性质',
};
// 已知待修（GPT 负责的文件，提案后由 GPT 改；改好后从这里删掉）
const PENDING = {
  'gpt-stream-return': '「日が暮れる前には戻りましょう」没有限定时段，夜里在溪边也会说',
};

const text = t => JSON.stringify(t.beats);
let checked = 0;
const pendingHit = [];
for (const t of topics) {
  const s = text(t);
  const sun = SUN_NOW.test(s), dark = BEFORE_DARK.test(s);
  if (!sun && !dark) continue;
  if (GENERAL[t.id]) continue;
  const periods = t.when?.periods;
  const allowed = sun ? DAY : [...DAY, 'dusk'];
  const ok = Array.isArray(periods) && periods.length > 0 && periods.every(p => allowed.includes(p));
  if (PENDING[t.id]) { pendingHit.push(t.id); if (!ok) { console.log(`  待修 ${t.id}：${PENDING[t.id]}`); continue; } }
  assert.ok(ok, `${t.id} 说的是此刻的日照，periods 应限定在 ${allowed.join('/')}，现在是 ${JSON.stringify(periods)}`);
  checked++;
}
// GENERAL / PENDING 里的 id 必须真的存在，避免改名后漏查
for (const id of [...Object.keys(GENERAL), ...Object.keys(PENDING)])
  assert.ok(topics.some(t => t.id === id), `例外表里的 ${id} 已不存在，请从表中删掉`);
assert.ok(checked >= 3, `至少应检查到 3 个日照话题，实际 ${checked}`);
console.log(`chat daylight: ${checked} topics checked, ${pendingHit.length} pending`);
