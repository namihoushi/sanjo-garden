// 试衣绘卷（Claude）：画上的尊氏就是 figures.js 的正式人物，衣色和院子里一致。
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const paper=read('wardrobe.html'),index=read('index.html'),sw=read('sw.js'),pres=read('presentation.js');
// 1. 用同一版 figures.js（离线时也能从缓存取到）
const fig=index.match(/figures\.js\?v=\d+/)[0];
assert.ok(paper.includes('src="'+fig+'"'),'wardrobe.html 应加载 '+fig);
assert.ok(sw.includes("'"+fig+"'"));
// 2. 页面版本号在 presentation.js 和 sw.js 里一致
const ver=pres.match(/wardrobe\.html\?v=(\d+)/)[1];
assert.ok(sw.includes("'wardrobe.html?v="+ver+"'"));
// 3. 衣色、襟带与 wardrobe.js 同值
const W=read('wardrobe.js');
const game=JSON.parse(W.match(/const palette=(\[[\s\S]*?\]);/)[1].replace(/'/g,'"').replace(/\s/g,''));
const trims=JSON.parse(W.match(/const trims=(\[.*?\]);/)[1].replace(/'/g,'"'));
const pal=JSON.parse(paper.match(/pal=(\[\[.*?\]\]),/)[1].replace(/'/g,'"'));
const trim=JSON.parse(paper.match(/trim=(\[.*?\]),/)[1].replace(/'/g,'"'));
assert.deepEqual(pal.map(r=>r.map(x=>'#'+x)),game);
assert.deepEqual(trim.map(x=>'#'+x),trims);
// 4. 不再有 Q 版脸（腮红椭圆、大笑嘴）
assert.ok(!/f29671|f6ab87/.test(paper));
console.log('wardrobe paper ok');
