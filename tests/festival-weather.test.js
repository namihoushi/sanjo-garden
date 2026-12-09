// 运行：node tests/festival-weather.test.js
// 十五夜、十三夜遇到雨或阴天时，不说「今宵は名月」，改用看不见月亮的台词；晴天和其他节日不变。
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const Env = require('../env.js');

const win = { Env };
const sandbox = { window: win, Env };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../content/festivals.js'), 'utf8'), sandbox);
const F = win.SanjoFestivals, lines = win.SanjoFestivalLines, on = win.SanjoFestivalOn;
let checks = 0;
function ok(c, label) { checks++; assert.ok(c, label); console.log('  ok ' + label); }
const byId = id => F.find(f => f.id === id);
const text = ls => ls.map(l => l[1]).join('');
const shape = ls => ls.every(l => Array.isArray(l) && l.length === 3 && ['尊氏', '直義'].includes(l[0]) && l[1] && l[2]);

const jugoya = byId('jugoya'), jusanya = byId('jusanya'), toji = byId('toji');
ok(lines(jugoya, 'clear') === jugoya.lines, '十五夜晴天：原台词');
ok(lines(jugoya, undefined) === jugoya.lines, '没有天气信息：原台词');
ok(!/名月じゃ/.test(text(lines(jugoya, 'rain'))), '十五夜下雨：不说「名月じゃな」');
ok(/雨にむかひて月を恋ひ/.test(text(lines(jugoya, 'rain'))), '十五夜下雨：引徒然草137段');
ok(!/名月じゃ/.test(text(lines(jugoya, 'cloudy'))), '十五夜阴天：不说「名月じゃな」');
ok(lines(jugoya, 'snow') === jugoya.unseen.rain, '十五夜万一下雪：用雨的台词');
ok(lines(jusanya, 'rain') === jusanya.unseen.any && lines(jusanya, 'cloudy') === jusanya.unseen.any, '十三夜雨／阴：看不见月亮的台词');
ok(!/劣らぬ/.test(text(lines(jusanya, 'cloudy'))), '十三夜阴天：不说「十五夜にも劣らぬ」');
ok(lines(toji, 'rain') === toji.lines, '没有 unseen 的节日（冬至）下雨也用原台词');
ok(F.every(f => !f.unseen || Object.values(f.unseen).every(shape)), '新台词都是 [说话人, 日语, 中文] 三元组');
ok(F.every(f => !f.unseen || f.night), '只有夜里赏月的节日有 unseen');

// 用真实历法跑 2026–2035：找出每年的十五夜、十三夜，取当天天气，确认都能拿到合适的台词
let seen = { clear: 0, rain: 0, cloudy: 0 }, nights = 0;
for (let ms = Date.UTC(2026, 0, 1, 3); ms < Date.UTC(2036, 0, 1); ms += 864e5) {
  const f = on(ms);
  if (!f || !f.unseen) continue;
  nights++;
  const k = Env.at(ms).weather.kind;
  seen[k] = (seen[k] || 0) + 1;
  const ls = lines(f, k);
  assert.ok(shape(ls), f.id + ' ' + k);
  if (k !== 'clear') assert.ok(ls !== f.lines, f.id + ' ' + k + ' 应换台词');
}
ok(nights === 20, '十年里十五夜、十三夜共 20 晚（实际 ' + nights + '）');
console.log('  十年分布：晴 ' + seen.clear + '、雨 ' + seen.rain + '、阴 ' + seen.cloudy + (seen.snow ? '、雪 ' + seen.snow : ''));
console.log('全部 ' + checks + ' 项通过');
