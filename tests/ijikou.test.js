// 运行：node tests/ijikou.test.js
// 『山居異事考』下巻（Claude，2026-12-12）：内容结构完整、无重复、每则都有真实对照、与上巻去重。
const assert = require('node:assert/strict');
global.window = {};
require('../content/ijikou-ge.js');
const C = require('../culture.js');
const B = window.SanjoIjikouGe;
let n = 0; const ok = (c, l) => { assert.ok(c, l); n++; console.log('  ok ' + l); };
ok(B.preface.length === 4 && B.preface[1].includes('建设部'), '卷首题记四行');
const tales = B.sections.flatMap(s => s.tales);
ok(new Set(tales.map(t => t.id)).size === tales.length, '各则 id 不重复（' + tales.length + ' 则）');
ok(tales.every(t => t.title && t.fact && t.lines.length), '每则都有标题、对照和正文');
ok(tales.every(t => t.lines.every(l => (l[0] === null && typeof l[1] === 'string') || (['尊氏', '直義'].includes(l[0]) && l[1] && l[2]))), '台词都是 [说话人, 日文, 中文]，旁白是 [null, 文]');
const titles = new Set(Object.values(C.definitions).map(d => d.title));
ok(tales.every(t => !titles.has(t.title)), '下巻不与上巻同名');
const dup = tales.find(t => t.id === 'neko-dake-ga');
ok(dup && dup.lines[0][1].includes('猫のみぞ知る') && titles.has('猫のみぞ知る'), '《猫だけが応える》去重，指向上巻《猫のみぞ知る》');
ok(B.sections.map(s => s.tales.length).join() === '4,5,6', '美術部三部作 4・無言 5 幕・建設部怪談 6 则');
ok(B.treasures.every(t => t.note && t.signed && t.about), '蔵品都有专属短评和署名');
console.log(`ijikou: ${n} 项全部通过`);
