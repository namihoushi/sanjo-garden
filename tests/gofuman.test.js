// 《三条殿御不満之像》(assets/gofuman.svg): a 书匣 collection piece, NOT a replacement for figures.js.
// Static checks only: well-formed tags, self-contained (no external refs), the 废稿 features the director named.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const svg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'gofuman.svg'), 'utf8');

// tag balance (comments removed, self-closing tags ignored)
const stack = [];
for (const m of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
  const [, close, name, self] = m;
  if (self) continue;
  if (close) assert.equal(stack.pop(), name, 'unbalanced </' + name + '>');
  else stack.push(name);
}
assert.deepEqual(stack, [], 'unclosed tags');

assert.match(svg, /viewBox="0 0 300 540"/);
assert.match(svg, /<title id="gofumanTitle">三条殿御不満之像<\/title>/);
assert.doesNotMatch(svg, /(href|src)\s*=\s*"(https?:|\/\/)/, 'no external references');
assert.doesNotMatch(svg, /<script|<image|<foreignObject/i, 'plain vector only');
for (const id of ['gfBrows', 'gfEyes', 'gfMouth']) assert.match(svg, new RegExp('id="' + id + '"'), id);
// heavy straight brows: two filled bars at least 6 units tall
assert.match(svg, /id="gfBrows" d="M[\d.]+ [\d.]+h[\d.]+v([6-9]|\d\d)/);

// cached for offline, and the formal figures are untouched by this piece
const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
assert.match(sw, /'assets\/gofuman\.svg'/);
const figures = fs.readFileSync(path.join(__dirname, '..', 'figures.js'), 'utf8');
assert.doesNotMatch(figures, /gofuman/);
// the 蔵品 page of 『山居異事考』下巻 shows this painting
const ge = fs.readFileSync(path.join(__dirname, '..', 'ijikou-ge.js'), 'utf8');
assert.match(ge, /tr\.img \|\| 'assets\/gofuman\.svg'/);
console.log('gofuman tests passed');
