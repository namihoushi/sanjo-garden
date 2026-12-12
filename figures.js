// 大和絵 figures (Claude), placeholder until the director draws her own.
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// The cat is redrawn here too.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 直義（慧源）, drawn after the director's character sheet 「三条小院 人物设定」 (2026-12-12): a chibi with a big round
// shaved head, calm half-closed olive eyes, a little blush; a grey 僧衣 with the gold 絡子 (a small 袈裟) at the chest.
// Faces right. Anchors presentation.js relies on are kept: robe base y ≈ 384, the head turns about y 274, arms near y 321.
// Mouths open while a brother speaks and eyes close in sleep (#bro/#tada[data-action], see the style rules below).
tada: `
<g data-layer="robe" stroke="#2a2420" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
 <path d="M262 384Q256 332 282 306Q300 291 330 290Q360 291 378 306Q404 332 398 384Z" fill="#5b5751"/>
 <path d="M282 330q-6 26-4 50M380 330q6 26 4 50M300 300q14 30 12 82" fill="none" stroke="#45413c" stroke-width="1.3"/>
 <g fill="#4d4944" stroke="none" opacity=".7"><path d="M290 350q6-4 10 0t10 0M352 362q6-4 10 0t10 0M300 374q6-4 10 0t10 0M370 344q5-3 9 0"/></g>
 <path d="M316 291L330 314L344 291" fill="#efe6d6" stroke-width="1.6"/>
 <path d="M310 292L330 324L350 292" fill="none" stroke="#3b3733" stroke-width="2"/>
 <path d="M298 297L318 336" stroke="#b08a45" stroke-width="10"/><path d="M298 297L318 336" stroke="#d6b36a" stroke-width="7"/>
 <path d="M290 330H374V352H290Z" fill="#d6b36a" stroke="#8a6a35" stroke-width="1.6"/>
 <path d="M296 335h72M296 347h72M318 330v22M346 330v22" stroke="#b08a45" stroke-width=".9" fill="none"/>
 <circle cx="342" cy="341" r="6" fill="none" stroke="#8a6a35" stroke-width="2.2"/>
 <path data-layer="sleeve" d="M268 320Q256 352 276 374Q306 382 330 376Q338 368 332 360Q306 362 292 352Q284 340 288 322Z" fill="#625e57"/>
 <ellipse data-layer="hand" cx="334" cy="364" rx="8" ry="6" fill="#f3d9c4" stroke-width="1.4"/>
</g>
<g data-layer="head" stroke="#2a2420" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cx="290" cy="248" rx="7" ry="10" fill="#f1d2bb" stroke-width="1.8"/>
 <path d="M288 238Q288 192 332 192Q376 192 376 238Q376 268 358 280Q342 288 326 286Q300 282 292 266Q288 254 288 238Z" fill="#f4ddc8" stroke-width="2.4"/>
 <path d="M300 214Q314 198 340 198" fill="none" stroke="#e7c9b0" stroke-width="5" opacity=".6"/>
 <path d="M314 229q9-3 17-1M347 228q8-2 15 0" fill="none" stroke="#9a7a60" stroke-width="1.5"/>
 <g data-layer="eyes"><g class="eye-open">
  <path d="M314 246q10 16 20 0Z" fill="#8a7b47" stroke="none"/><circle cx="325" cy="250.5" r="3.4" fill="#2e2620" stroke="none"/><circle cx="327.6" cy="248.6" r="1.2" fill="#fff" stroke="none"/>
  <path d="M347 245q8.5 15 17 0Z" fill="#8a7b47" stroke="none"/><circle cx="356.5" cy="249.5" r="3.1" fill="#2e2620" stroke="none"/><circle cx="358.6" cy="247.8" r="1.1" fill="#fff" stroke="none"/>
  <path d="M311.5 245.5q11-4.5 24 0M345 244.5q9.5-4 20 0" fill="none" stroke="#3b2a22" stroke-width="3"/></g>
  <path class="eye-shut" d="M313 248q10.5 5 21 0M346 247q9 4.5 18 0" fill="none" stroke="#3b2a22" stroke-width="2.2"/></g>
 <path d="M361 254q2 2 0 3.5" fill="none" stroke="#c99a84" stroke-width="1.2"/>
 <ellipse cx="320" cy="259" rx="6" ry="3" fill="#f0a49a" stroke="none" opacity=".45"/><ellipse cx="364" cy="258" rx="4.5" ry="2.6" fill="#f0a49a" stroke="none" opacity=".45"/>
 <path class="m-rest" d="M346 267q3 1.2 6 0" fill="none" stroke-width="1.4"/>
 <path class="m-talk" d="M344.5 265.5q4.5-1.5 9 0q-1.2 5.5-4.5 5.5q-3.3 0-4.5-5.5Z" fill="#b5574a" stroke-width="1.2"/>
</g>
`,
// 尊氏, after the same sheet: a chibi with loose dark-brown locks and a 髻 at the back under a tall black 折烏帽子,
// sleepy half-closed olive eyes, a pleased little ω mouth, a tuft of beard and stubble on the chin; a purple 直垂 with
// gold 輪宝 roundels, white 胸紐 tied in a bow, pale 袴 at the knees. Faces left.
bro: `
<g data-layer="robe" stroke="#241d26" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
 <path d="M398 386Q392 332 418 306Q436 291 466 290Q496 291 514 306Q540 332 534 386Z" fill="#4b3c60"/>
 <path d="M418 330q-6 26-4 52M516 330q6 26 4 52" fill="none" stroke="#382c4a" stroke-width="1.3"/>
 <path d="M440 352Q466 344 492 352L500 386H432Z" fill="#d9c9ad" stroke-width="1.8"/><path d="M466 350v36M452 356l-4 30M480 356l4 30" stroke="#b9a785" stroke-width="1"/>
 ${[[420,342],[512,330],[436,374],[504,372],[424,310],[508,302]].map(([x,y])=>`<g transform="translate(${x} ${y})"><g fill="none" stroke="#c9a35a" stroke-width="1.1" opacity=".9"><circle r="7"/><circle r="2.2"/><path d="M0-7V7M-7 0H7M-5-5L5 5M-5 5L5-5"/></g></g>`).join('')}
 <path d="M454 291L466 312L478 291Z" fill="#f2ede2" stroke-width="1.6"/>
 <path d="M446 292L466 326L486 292" fill="none" stroke="#2c2238" stroke-width="2"/>
 <path d="M466 320q-10-6-12 2q4 6 12-2q10-6 12 2q-4 6-12-2M466 320l-6 16M466 320l6 16" fill="#f2ede2" stroke="#8d8578" stroke-width="1.2"/>
 <path data-layer="sleeve" d="M412 320Q398 352 418 374Q446 382 470 376Q478 368 472 360Q446 362 432 352Q424 340 428 322Z" fill="#544468"/>
 <path data-layer="hand" d="M468 360q-4 8 6 10q10 0 10 -8" fill="#f6e0cb" stroke-width="1.4"/>
</g>
<g data-layer="head" stroke="#241d1a" stroke-linecap="round" stroke-linejoin="round">
 <path d="M492 214Q520 222 516 256Q512 276 498 282" fill="#4a3426" stroke-width="2"/>
 <circle cx="512" cy="230" r="10" fill="#4a3426" stroke-width="2"/><path d="M505 226q6 2 12 0" fill="none" stroke="#6b4c37" stroke-width="1.2"/>
 <ellipse cx="507" cy="252" rx="7" ry="10" fill="#f3d6bf" stroke-width="1.8"/>
 <path d="M422 238Q422 194 466 194Q510 194 510 238Q510 268 492 280Q476 288 460 286Q434 282 426 266Q422 254 422 238Z" fill="#f6e2cc" stroke-width="2.4"/>
 <path d="M427 224q-6 16-3 38q1 6 4 8M433 222q-4 10-3 20M503 222q7 14 5 34" fill="none" stroke="#4a3426" stroke-width="3.4"/>
 <path d="M424 226q6-6 14-4M498 222q8 2 10 8" fill="none" stroke="#4a3426" stroke-width="3.2"/>
 <path d="M430 232q9-3.5 18-1.5M456 231q9-2.5 17 0" fill="none" stroke="#2e2018" stroke-width="1.7"/>
 <g data-layer="eyes"><g class="eye-open">
  <path d="M430 248q9.5 15 19 0Z" fill="#8a7b47" stroke="none"/><circle cx="440" cy="252.4" r="3.3" fill="#2e2620" stroke="none"/><circle cx="442.3" cy="250.6" r="1.2" fill="#fff" stroke="none"/>
  <path d="M456 248q9.5 15 19 0Z" fill="#8a7b47" stroke="none"/><circle cx="466" cy="252.4" r="3.3" fill="#2e2620" stroke="none"/><circle cx="468.3" cy="250.6" r="1.2" fill="#fff" stroke="none"/>
  <path d="M427.5 247.5q11-4.5 23 .5M453.5 248q11-4.5 23 0" fill="none" stroke="#2e2018" stroke-width="3.2"/></g>
  <path class="eye-shut" d="M429 250q10 5 20 0M455 250q10 5 20 0" fill="none" stroke="#2e2018" stroke-width="2.2"/></g>
 <path d="M434 256q-2 2 0 3.5" fill="none" stroke="#c99a84" stroke-width="1.2"/>
 <path class="m-rest" d="M444 266q3 3 6 0q3 3 6 0" fill="none" stroke-width="1.5"/>
 <path class="m-talk" d="M443 264.5q6-1.5 12 0q-1.4 6.2-6 6.2q-4.6 0-6-6.2Z" fill="#b5574a" stroke-width="1.3"/>
 <path d="M447.5 274l.8 5M450 274.2l.3 5.4M452.5 274l-.2 5M445.5 274.5l1 4" fill="none" stroke="#3a2a20" stroke-width="1.7"/>
 <path d="M414 226L420 190L448 164Q474 156 498 168L518 196L516 224Q466 210 414 226Z" fill="#2b2622" stroke-width="2.4"/>
 <path d="M448 164L458 214M420 190Q454 184 498 168M478 186l2 24M430 204q20-6 40-6" fill="none" stroke="#4a423b" stroke-width="1.3"/>
 <path d="M414 226Q466 210 516 224" fill="none" stroke="#1a1614" stroke-width="2.8"/>
</g>
`
};
  // expressions: mouths open while speaking, eyes shut in sleep (driven by presentation.js's data-action)
  if (!document.getElementById('figureFaces')) document.head.insertAdjacentHTML('beforeend', '<style id="figureFaces">' +
    '#bro .m-talk,#tada .m-talk,#bro .eye-shut,#tada .eye-shut{display:none}' +
    '#bro[data-action="talk"] .m-talk,#tada[data-action="talk"] .m-talk{display:inline}#bro[data-action="talk"] .m-rest,#tada[data-action="talk"] .m-rest{display:none}' +
    '#bro[data-action="recline"] .eye-shut,#tada[data-action="recline"] .eye-shut{display:inline}#bro[data-action="recline"] .eye-open,#tada[data-action="recline"] .eye-open{display:none}</style>');
  tada.innerHTML = Y.tada + '<path id="tadaFace" d="" style="display:none"/>';
  bro.innerHTML = '<path id="arm" d="M421 315Q395 330 370 335" stroke="#94543f" stroke-width="20" stroke-linecap="round" fill="none" style="display:none"/>' +
    Y.bro + '<circle id="hand" cx="370" cy="335" r="8" fill="#f2eadc" stroke="#26221f" stroke-width="1.2" style="display:none"/>';
  // the cat, emaki style: white with dark patches, curled asleep, on a red 首綱 —
  // cats in Japan were kept on cords until 1602 (as in the 源氏物語 scene of 女三宮's cat)
  if (cat) {
    cat.setAttribute('fill', 'none');
    cat.innerHTML = `<g stroke="#2a2622" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
 <path d="M352 372Q392 380 388 356Q384 342 370 348" fill="none" stroke-width="5" stroke="#2a2622"/>
 <path d="M352 372Q392 380 388 356Q384 342 370 348" fill="none" stroke-width="3" stroke="#f6f1e6"/>
 <path d="M296 370Q292 348 318 344Q346 340 360 352Q370 362 360 372Q340 380 312 378Q298 376 296 370Z" fill="#f6f1e6"/>
 <path d="M318 344Q332 341 344 344Q346 356 334 360Q322 358 318 344Z" fill="#3b302a" stroke="none"/>
 <path d="M352 366Q360 360 364 366Q362 374 352 374Z" fill="#8a6a4e" stroke="none"/>
 <path d="M291 360Q286 346 296 340L294 328L304 336Q310 334 316 336L322 326L324 342Q330 352 322 362Q312 370 300 368Q292 366 291 360Z" fill="#f6f1e6"/>
 <path d="M294 330L304 336Q300 342 296 340Z" fill="#3b302a" stroke="none"/>
 <path d="M298 352q3 2 6 0M309 352q3 2 6 0" fill="none" stroke-width="1"/>
 <path d="M306 357l1 1.5" fill="none" stroke-width="1"/>
</g>
<path d="M296 362Q308 368 322 360" fill="none" stroke="#b5372c" stroke-width="2.2" stroke-linecap="round"/>
<path d="M309 366Q306 376 314 382Q322 388 318 396" fill="none" stroke="#b5372c" stroke-width="1.4" stroke-linecap="round"/>`;
    cat.setAttribute('transform', 'translate(-40 12)');
  }
  if (typeof paint === 'function') {
    const prev = paint;
    paint = function () {
      prev();
      const h = document.getElementById('hand'), a = document.getElementById('arm');
      const pat = h && h.getAttribute('cy') === '216';
      if (h) h.style.display = pat ? '' : 'none';
      if (a) a.style.display = pat ? '' : 'none';
    };
  }
})();
