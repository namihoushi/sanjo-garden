// 大和絵 figures (Claude), placeholder until the director draws her own.
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// The cat is redrawn here too.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 直義（慧源）: 剃髪, 鈍色の衣, 袈裟 over the left shoulder, hands with 数珠 in his lap. Faces right.
// Redrawn 2026-12-12 after the director's own drawings of the brothers: 絵巻 proportions (a small head on a broad,
// angular robe) and flat colour, but a brush-weight ink outline, her colours (兄 a muted purple, 弟 a grey-green),
// and her faces — 直義's low, straight, heavy brows and pressed mouth; 尊氏's easy smile and the little tuft of beard
// under his lip. Mouths open while a brother speaks (presentation.js sets #bro/#tada[data-action]); eyes close in sleep.
// Anchors presentation.js relies on are kept: robe base y ≈ 384, the head turns about y 274, arms come out near y 321.
tada: `
<defs><linearGradient id="tonsure" x2="0" y2="1"><stop stop-color="#aeb7b4"/><stop offset=".45" stop-color="#d8d8cf"/><stop offset=".62" stop-color="#f3ebdc"/></linearGradient>
<filter id="fude" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>
<g data-layer="robe" filter="url(#fude)" stroke="#1a1612" stroke-linejoin="round" stroke-linecap="round">
 <path d="M250 384Q249 340 265 312Q281 292 306 288L354 288Q374 292 386 310Q402 336 406 384Z" fill="#74837d" stroke-width="3.2"/>
 <path d="M276 312Q270 344 268 380M384 318Q392 350 394 380M300 300q-6 30-4 72" fill="none" stroke="#4d5955" stroke-width="1.3"/>
 <path d="M250 384Q298 364 330 368Q368 362 406 384Z" fill="#5c6a65" stroke-width="2.6"/>
 <path d="M306 289Q328 306 334 336Q340 360 356 375L386 377Q372 346 370 318Q366 298 352 289Z" fill="#8f6f3e" stroke-width="2.2"/>
 <path d="M314 298l40 2M320 314l44 3M326 332l42 3M332 350l42 3M338 366l42 3M330 291l14 82M346 291l10 84" fill="none" stroke="#5e4828" stroke-width="1"/>
 <path d="M318 288L332 308L346 288Z" fill="#efe8d8" stroke-width="1.6"/>
 <path data-layer="sleeve" d="M270 318Q255 348 276 369Q312 379 345 369Q357 361 351 350Q322 354 302 346Q288 334 292 318Z" fill="#6c7a74" stroke-width="2.6"/>
 <path d="M280 352q22 10 50 8" fill="none" stroke="#4d5955" stroke-width="1.2"/>
 <ellipse data-layer="hand" cx="340" cy="354" rx="9" ry="6" fill="#f3ebdc" stroke-width="1.6"/>
</g>
<g fill="#4a2e22">${Array.from({length:9},(_,i)=>`<circle cx="${(331+Math.cos(i/9*6.283)*9).toFixed(1)}" cy="${(360+Math.sin(i/9*6.283)*4.5).toFixed(1)}" r="1.8"/>`).join('')}</g>
<g data-layer="head" stroke="#1a1612" stroke-linecap="round">
 <path d="M314 258Q312 235 333 233Q353 235 353 256Q354 271 345 278Q335 283 325 279Q314 273 314 258Z" fill="url(#tonsure)" stroke-width="2.4" filter="url(#fude)"/>
 <path d="M315 255q-5 3-2 10q2 3 5 1" fill="#f3ebdc" stroke-width="1.4"/>
 <path d="M333.5 248.5l9 -.6M344 247.8l8 .6" fill="none" stroke-width="2.6"/>
 <g data-layer="eyes"><path class="eye-open" d="M337 254.5h3M347 254.2h2.6" fill="none" stroke-width="2.4"/>
  <path class="eye-shut" d="M335 254.5q3 1.6 6 0M345.5 254.2q2.6 1.4 5 0" fill="none" stroke-width="1.3"/></g>
 <path d="M352.5 257q2.5 3.5-.8 5.5" fill="none" stroke-width="1.1"/>
 <path class="m-rest" d="M342.5 268.5h6" fill="none" stroke-width="1.5"/>
 <path class="m-talk" d="M342.5 267.5q3-1.5 6 0q-1 4.5-3 4.5q-2.2 0-3-4.5Z" fill="#9b4a3a" stroke-width="1.2"/>
</g>
`,
// 尊氏: 折烏帽子 with its tip folded forward, 直垂 in a muted purple with white 菊綴, the 小袖 collar at the neck,
// a few loose locks under the cap and the tuft of beard. Faces left.
bro: `
<g data-layer="robe" filter="url(#fude)" stroke="#1a1612" stroke-linejoin="round" stroke-linecap="round">
 <path d="M394 386Q392 338 411 310Q427 292 450 288L486 288Q508 292 521 310Q540 338 540 386Z" fill="#665a80" stroke-width="3.2"/>
 <path d="M418 318Q412 350 410 382M512 318Q520 350 522 382M498 300q8 30 6 72" fill="none" stroke="#463d5c" stroke-width="1.3"/>
 <path d="M394 386Q432 366 468 370Q504 366 540 386Z" fill="#51476a" stroke-width="2.6"/>
 <path d="M454 288L468 310L482 288Z" fill="#f2ede2" stroke-width="1.6"/>
 <path d="M463 311l-6 11M473 311l6 11" fill="none" stroke="#efe5d2" stroke-width="2.2"/>
 <g fill="#f2ede2" stroke="#463d5c" stroke-width=".7"><circle cx="430" cy="318" r="3.2"/><circle cx="506" cy="318" r="3.2"/><circle cx="420" cy="350" r="2.8"/></g>
 <path data-layer="sleeve" d="M414 314Q392 334 398 359Q410 373 440 371Q455 367 450 354Q428 356 420 344Q414 332 426 318Z" fill="#6f6389" stroke-width="2.6"/>
 <path d="M404 350q18 12 42 10" fill="none" stroke="#463d5c" stroke-width="1.2"/>
 <path data-layer="hand" d="M408 354q-4 8 6 10q10 0 10 -8" fill="#f3ebdc" stroke-width="1.6"/>
</g>
<g data-layer="head" stroke="#1a1612" stroke-linecap="round">
 <path d="M448 257Q446 236 467 234Q487 236 487 257Q488 271 477 278Q467 283 457 279Q448 273 448 257Z" fill="#f3ebdc" stroke-width="2.4" filter="url(#fude)"/>
 <path d="M481 243q6 9 2 22q-3 2-5-1" fill="#1d1b19" stroke-width="1.2"/>
 <path d="M449 246q-3 8-1 14M485 246q4 9 1 17" fill="none" stroke-width="1.4"/>
 <path d="M486 256q5 3 2 10q-2 3-5 1" fill="#f3ebdc" stroke-width="1.3"/>
 <path d="M450.5 248q4-2.2 8-.6M460.5 247.6q3.6-1.8 7 .2" fill="none" stroke-width="2"/>
 <g data-layer="eyes"><path class="eye-open" d="M453 254.6h2.8M462.4 254.4h2.6" fill="none" stroke-width="2.4"/>
  <path class="eye-shut" d="M451.5 254q3 1.6 6 0M461 254q2.6 1.4 5 0" fill="none" stroke-width="1.3"/></g>
 <path d="M448.5 258q-2.5 3.5 .8 5.5" fill="none" stroke-width="1.1"/>
 <path class="m-rest" d="M452 267.5q3.2 2.4 6.4 0" fill="none" stroke-width="1.5"/>
 <path class="m-talk" d="M451.5 266.5q3.6-1.6 7.2 0q-1.2 5.2-3.6 5.2q-2.4 0-3.6-5.2Z" fill="#9b4a3a" stroke-width="1.2"/>
 <path d="M454.5 273.3l.6 4M456.6 273.4l.2 4.2M452.6 273.6l.8 3.4" fill="none" stroke-width="1.7"/>
 <path d="M445 249Q441 224 455 208L471 191Q484 184 492 195Q497 220 489 247Q468 240 445 249Z" fill="#22201e" stroke-width="2.4" filter="url(#fude)"/>
 <path d="M455 208L434 213L447 227Z" fill="#2e2b28" stroke-width="1.6"/>
 <path d="M462 204q12-10 22-6M452 232q16-6 34-4" fill="none" stroke="#55504a" stroke-width="1"/>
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
