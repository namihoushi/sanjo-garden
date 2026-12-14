// 大和絵 figures (Claude), placeholder until the director draws her own.
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// The cat is redrawn here too.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 直義（慧源）: 剃髪, 墨染の衣, 袈裟 over the left shoulder, hands with 数珠 in his lap. Faces right.
// Redrawn 2026-12-12 in the 絵巻 manner: a smaller head on a broad, angular robe; 引目鉤鼻 (a single line for each eye,
// a little hook of a nose, a touch of 朱 at the mouth). The anchors presentation.js uses are kept: feet/robe base at
// y ≈ 384, the head turns about y 274, the arms come out near y 321.
tada: `
<defs><linearGradient id="tonsure" x2="0" y2="1"><stop stop-color="#b9c0c0"/><stop offset=".45" stop-color="#dcdad2"/><stop offset=".62" stop-color="#f4ede0"/></linearGradient></defs>
<g data-layer="robe" stroke="#1f1b18" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M250 384Q249 340 265 312Q281 292 306 288L354 288Q374 292 386 310Q402 336 406 384Z" fill="#34312e"/>
 <path d="M276 312Q270 344 268 380M384 318Q392 350 394 380" fill="none" stroke="#5c5751" stroke-width="1.1"/>
 <path d="M250 384Q298 364 330 368Q368 362 406 384Z" fill="#282624"/>
 <path d="M306 289Q328 306 334 336Q340 360 356 375L386 377Q372 346 370 318Q366 298 352 289Z" fill="#9a7b45"/>
 <path d="M314 298l40 2M320 314l44 3M326 332l42 3M332 350l42 3M338 366l42 3M330 291l14 82M346 291l10 84" fill="none" stroke="#5e4828" stroke-width="1"/>
 <path d="M318 288L332 308L346 288Z" fill="#efe8d8"/>
 <path d="M323 288L332 301L341 288" fill="none" stroke="#9a948a" stroke-width=".9"/>
 <path data-layer="sleeve" d="M270 318Q255 348 276 369Q312 379 345 369Q357 361 351 350Q322 354 302 346Q288 334 292 318Z" fill="#3a3632"/>
 <path d="M280 352q22 10 50 8" fill="none" stroke="#5c5751" stroke-width="1"/>
 <ellipse data-layer="hand" cx="340" cy="354" rx="9" ry="6" fill="#f4ede0"/>
</g>
<g data-layer="juzu" fill="#5b3b2c">${Array.from({length:9},(_,i)=>`<circle cx="${(331+Math.cos(i/9*6.283)*9).toFixed(1)}" cy="${(360+Math.sin(i/9*6.283)*4.5).toFixed(1)}" r="1.7"/>`).join('')}</g>
<g data-layer="head" stroke="#1f1b18" stroke-width="1.3" stroke-linecap="round">
 <path d="M314 258Q312 235 333 233Q353 235 353 256Q354 271 345 278Q335 283 325 279Q314 273 314 258Z" fill="url(#tonsure)"/>
 <path d="M315 255q-5 3-2 10q2 3 5 1" fill="#f4ede0" stroke-width="1"/>
 <path d="M335 247q3-1.5 6 0M345 246q3-1.5 5 0" fill="none" stroke-width=".7" opacity=".45"/>
 <path data-layer="eyes" d="M334.5 254.5q3.5 .8 7 0M344.5 253.8q3 .7 5.5 0" fill="none" stroke-width="1.2"/>
 <path d="M352.5 257q2.5 3.5-.8 5.5" fill="none" stroke-width="1"/>
 <circle cx="346" cy="268.5" r="1.3" fill="#b5453a" stroke="none"/>
</g>
`,
// 尊氏: 折烏帽子 with its tip folded forward, 直垂 in 蘇芳 with white 菊綴, the 小袖 collar at the neck. Faces left.
bro: `
<g data-layer="robe" stroke="#1f1b18" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M394 386Q392 338 411 310Q427 292 450 288L486 288Q508 292 521 310Q540 338 540 386Z" fill="#8e4a3a"/>
 <path d="M418 318Q412 350 410 382M512 318Q520 350 522 382" fill="none" stroke="#b56b55" stroke-width="1.1"/>
 <path d="M394 386Q432 366 468 370Q504 366 540 386Z" fill="#743a2e"/>
 <path d="M454 288L468 310L482 288Z" fill="#f2ede2"/>
 <path d="M458 288L468 302L478 288" fill="none" stroke-width=".9"/>
 <path d="M463 311l-6 11M473 311l6 11" fill="none" stroke="#efe5d2" stroke-width="2"/>
 <g fill="#f2ede2" stroke="#8e4a3a" stroke-width=".6"><circle cx="430" cy="318" r="3"/><circle cx="506" cy="318" r="3"/><circle cx="420" cy="350" r="2.6"/></g>
 <path data-layer="sleeve" d="M414 314Q392 334 398 359Q410 373 440 371Q455 367 450 354Q428 356 420 344Q414 332 426 318Z" fill="#8e4a3a"/>
 <path d="M404 350q18 12 42 10" fill="none" stroke="#b56b55" stroke-width="1"/>
 <path data-layer="hand" d="M408 354q-4 8 6 10q10 0 10 -8" fill="#f4ede0"/>
</g>
<g data-layer="head" stroke="#1f1b18" stroke-width="1.3" stroke-linecap="round">
 <path d="M448 257Q446 236 467 234Q487 236 487 257Q488 271 477 278Q467 283 457 279Q448 273 448 257Z" fill="#f4ede0"/>
 <path d="M481 243q6 9 2 22q-3 2-5-1" fill="#1d1b19" stroke-width="1"/>
 <path d="M486 256q5 3 2 10q-2 3-5 1" fill="#f4ede0" stroke-width="1"/>
 <path d="M452 247q3-1.5 6 0M461 246.5q3-1.5 5.5 0" fill="none" stroke-width=".7" opacity=".45"/>
 <path data-layer="eyes" d="M451 254.5q3.5 .8 7 0M460.5 254q3 .7 5.5 0" fill="none" stroke-width="1.2"/>
 <path d="M448.5 258q-2.5 3.5 .8 5.5" fill="none" stroke="#1f1b18" stroke-width="1"/>
 <circle cx="455" cy="269" r="1.3" fill="#b5453a" stroke="none"/>
 <path d="M445 249Q441 224 455 208L471 191Q484 184 492 195Q497 220 489 247Q468 240 445 249Z" fill="#22201e"/>
 <path d="M455 208L434 213L447 227Z" fill="#2e2b28"/>
 <path d="M462 204q12-10 22-6M452 232q16-6 34-4" fill="none" stroke="#55504a" stroke-width="1"/>
</g>
`
};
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
