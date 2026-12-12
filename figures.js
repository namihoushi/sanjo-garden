// 大和絵 figures (Claude), placeholder until the director draws her own.
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// The cat is redrawn here too.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 絵巻 figures (Claude, 2026-12-12), after the director's character sheet 「三条小院 人物設定」 and the 絵巻 she sent
// (平治物語絵巻-like crowds: small heads, big flat robes, fine ink line, 引目鉤鼻). Not Q版: the proportions are the
// scroll's. 尊氏: tall black 折烏帽子 with the hair gathered in a 髻 under it, a few brown locks at the temple, the tuft
// of beard, a purple 直垂 with gold 輪宝 roundels, white 胸紐 tied in a bow, pale 袴 at the knees. 慧源: shaved head, a grey
// 衣, the gold 絡子 hung at the chest with its ring, 数珠 in the hands. Mouths open while a brother speaks, eyes shut in
// sleep (classes .m-talk / .eye-shut, switched by data-action). Anchors kept: robe base y ≈ 384, the head turns about
// y 274, arms come out near y 321.
// 直義（慧源）: faces right.
tada: `
<defs><linearGradient id="tonsure" x2="0" y2="1"><stop stop-color="#b4bcbc"/><stop offset=".5" stop-color="#e0ded5"/><stop offset=".7" stop-color="#f6efe2"/></linearGradient></defs>
<g data-layer="robe" stroke="#1d1915" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <path d="M248 384Q246 338 262 308Q278 286 306 282L352 282Q378 286 390 308Q406 336 410 384Z" fill="#6c6964"/>
 <path d="M270 310Q262 346 262 382M392 316Q400 350 400 382M300 294q-6 34-2 86M360 292q8 40 6 88" fill="none" stroke="#4a4743" stroke-width="1.1"/>
 <path d="M248 384Q300 362 330 366Q370 360 410 384Z" fill="#57544f"/>
 <path d="M318 282L330 302L342 282Z" fill="#f3ede2"/>
 <path d="M316 284Q322 300 320 318M344 284Q340 300 344 318" fill="none" stroke="#b48f45" stroke-width="2.4"/>
 <path d="M312 318H352V346H312Z" fill="#c9a45a" stroke="#6b5326" stroke-width="1.3"/>
 <path d="M312 327H352M312 337H352M325 318V346M339 318V346" stroke="#8d6f35" stroke-width=".8"/>
 <circle cx="332" cy="314" r="4" fill="none" stroke="#e2c47c" stroke-width="2"/>
 <path data-layer="sleeve" d="M268 316Q254 350 276 370Q312 380 346 370Q358 362 352 352Q322 356 302 348Q286 336 290 316Z" fill="#65625d"/>
 <path d="M280 354q22 10 50 8" fill="none" stroke="#4a4743" stroke-width="1"/>
 <ellipse data-layer="hand" cx="340" cy="356" rx="8" ry="5.4" fill="#f6efe2"/>
</g>
<g fill="#4a2e22">${Array.from({length:9},(_,i)=>`<circle cx="${(331+Math.cos(i/9*6.283)*9).toFixed(1)}" cy="${(362+Math.sin(i/9*6.283)*4.5).toFixed(1)}" r="1.6"/>`).join('')}</g>
<g data-layer="head" stroke="#1d1915" stroke-linecap="round">
 <path d="M318 262Q316 243 333 241Q350 243 350 261Q351 273 343 279Q334 283 326 280Q318 275 318 262Z" fill="url(#tonsure)" stroke-width="1.5"/>
 <path d="M319 259q-4 3-1 9q2 2 4 0" fill="#f6efe2" stroke-width="1"/>
 <path d="M334.5 255.5l6.5-.4M343.6 255l5.6.5" fill="none" stroke-width="1.3" opacity=".8"/>
 <g data-layer="eyes"><path class="eye-open" d="M335 260.2q3 .7 6 0M344 259.8q2.6.6 5 0" fill="none" stroke-width="1.1"/>
  <path class="eye-shut" d="M335 259.6q3 1.4 6 0M344 259.2q2.6 1.2 5 0" fill="none" stroke-width="1"/></g>
 <path d="M349.5 262q2.2 3-.6 4.6" fill="none" stroke-width=".9"/>
 <circle class="m-rest" cx="344" cy="271.5" r="1.1" fill="#b5453a" stroke="none"/>
 <path class="m-talk" d="M342 270.8q2.4-1 4.8 0q-.8 3.6-2.4 3.6q-1.6 0-2.4-3.6Z" fill="#9b4a3a" stroke-width=".9"/>
</g>
`,
// 尊氏: faces left.
bro: `
<g data-layer="robe" stroke="#1d1915" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <path d="M392 386Q390 336 408 306Q426 286 452 282L486 282Q512 286 526 306Q544 336 544 386Z" fill="#5d4f7a"/>
 <path d="M414 312Q406 346 406 384M520 312Q530 348 530 384M492 294q8 36 6 90" fill="none" stroke="#3f3558" stroke-width="1.1"/>
 <g fill="none" stroke="#d8b55e" stroke-width=".9"><circle cx="420" cy="322" r="5"/><circle cx="420" cy="322" r="1.8"/><path d="M420.0 322.0l5.00 0.00M420.0 322.0l3.54 3.54M420.0 322.0l0.00 5.00M420.0 322.0l-3.54 3.54M420.0 322.0l-5.00 0.00M420.0 322.0l-3.54 -3.54M420.0 322.0l-0.00 -5.00M420.0 322.0l3.54 -3.54"/><circle cx="446" cy="348" r="5"/><circle cx="446" cy="348" r="1.8"/><path d="M446.0 348.0l5.00 0.00M446.0 348.0l3.54 3.54M446.0 348.0l0.00 5.00M446.0 348.0l-3.54 3.54M446.0 348.0l-5.00 0.00M446.0 348.0l-3.54 -3.54M446.0 348.0l-0.00 -5.00M446.0 348.0l3.54 -3.54"/><circle cx="424" cy="370" r="5"/><circle cx="424" cy="370" r="1.8"/><path d="M424.0 370.0l5.00 0.00M424.0 370.0l3.54 3.54M424.0 370.0l0.00 5.00M424.0 370.0l-3.54 3.54M424.0 370.0l-5.00 0.00M424.0 370.0l-3.54 -3.54M424.0 370.0l-0.00 -5.00M424.0 370.0l3.54 -3.54"/><circle cx="506" cy="322" r="5"/><circle cx="506" cy="322" r="1.8"/><path d="M506.0 322.0l5.00 0.00M506.0 322.0l3.54 3.54M506.0 322.0l0.00 5.00M506.0 322.0l-3.54 3.54M506.0 322.0l-5.00 0.00M506.0 322.0l-3.54 -3.54M506.0 322.0l-0.00 -5.00M506.0 322.0l3.54 -3.54"/><circle cx="520" cy="352" r="5"/><circle cx="520" cy="352" r="1.8"/><path d="M520.0 352.0l5.00 0.00M520.0 352.0l3.54 3.54M520.0 352.0l0.00 5.00M520.0 352.0l-3.54 3.54M520.0 352.0l-5.00 0.00M520.0 352.0l-3.54 -3.54M520.0 352.0l-0.00 -5.00M520.0 352.0l3.54 -3.54"/><circle cx="498" cy="372" r="5"/><circle cx="498" cy="372" r="1.8"/><path d="M498.0 372.0l5.00 0.00M498.0 372.0l3.54 3.54M498.0 372.0l0.00 5.00M498.0 372.0l-3.54 3.54M498.0 372.0l-5.00 0.00M498.0 372.0l-3.54 -3.54M498.0 372.0l-0.00 -5.00M498.0 372.0l3.54 -3.54"/><circle cx="470" cy="330" r="5"/><circle cx="470" cy="330" r="1.8"/><path d="M470.0 330.0l5.00 0.00M470.0 330.0l3.54 3.54M470.0 330.0l0.00 5.00M470.0 330.0l-3.54 3.54M470.0 330.0l-5.00 0.00M470.0 330.0l-3.54 -3.54M470.0 330.0l-0.00 -5.00M470.0 330.0l3.54 -3.54"/></g>
 <path d="M392 386Q426 364 468 366Q508 362 544 386Z" fill="#dcd0b4"/>
 <path d="M410 380q20-10 50-10M480 370q30 2 52 12" fill="none" stroke="#a99a78" stroke-width="1"/>
 <path d="M454 282L468 304L482 282Z" fill="#f3ede2"/>
 <path d="M468 306q-8-4-10 2q2 5 10 0q8 5 10 0q-2-6-10-2Zm-2 2l-6 12M470 308l7 11" fill="#f6f1e6" stroke-width="1"/>
 <path data-layer="sleeve" d="M412 310Q390 334 396 360Q408 374 440 372Q456 368 450 356Q428 358 420 346Q412 332 424 316Z" fill="#665785"/>
 <g fill="none" stroke="#d8b55e" stroke-width=".9"><circle cx="414" cy="352" r="4.4"/><circle cx="414" cy="352" r="1.5"/><path d="M414.0 352.0l4.40 0.00M414.0 352.0l3.11 3.11M414.0 352.0l0.00 4.40M414.0 352.0l-3.11 3.11M414.0 352.0l-4.40 0.00M414.0 352.0l-3.11 -3.11M414.0 352.0l-0.00 -4.40M414.0 352.0l3.11 -3.11"/></g>
 <path data-layer="hand" d="M406 356q-4 8 6 10q10 0 10 -8" fill="#f6efe2"/>
</g>
<g data-layer="head" stroke="#1d1915" stroke-linecap="round">
 <path d="M484 252q8 2 9 9q-1 5-5 6" fill="#4a3426" stroke-width="1.2"/>
 <path d="M450 262Q448 243 466 241Q484 243 484 261Q485 273 476 279Q467 283 458 280Q450 275 450 262Z" fill="#f6efe2" stroke-width="1.5"/>
 <path d="M481 249q5 8 1 19q-2 2-4 0M452 250q-3 6-2 12" fill="#4a3426" stroke-width="1"/>
 <path d="M483 260q4 3 1 8q-2 2-4 0" fill="#f6efe2" stroke-width="1"/>
 <path d="M451 255.6q3.4-1.4 6.6-.2M460.6 255.2q3-1.2 5.8.2" fill="none" stroke-width="1.3" opacity=".8"/>
 <g data-layer="eyes"><path class="eye-open" d="M452 260.2q3 .7 6 0M461 259.8q2.6.6 5 0" fill="none" stroke-width="1.1"/>
  <path class="eye-shut" d="M452 259.6q3 1.4 6 0M461 259.2q2.6 1.2 5 0" fill="none" stroke-width="1"/></g>
 <path d="M450.6 262q-2.2 3 .6 4.6" fill="none" stroke-width=".9"/>
 <path class="m-rest" d="M454 270.6q2.4 1.6 4.8 0" fill="none" stroke="#9b3a30" stroke-width="1.1"/>
 <path class="m-talk" d="M453.6 269.8q2.6-1 5.2 0q-.8 3.8-2.6 3.8q-1.8 0-2.6-3.8Z" fill="#9b4a3a" stroke-width=".9"/>
 <path d="M455.6 275l.5 3.4M457.4 275.1l.2 3.6M453.9 275.3l.7 2.9" fill="none" stroke-width="1.3"/>
 <path d="M447 254Q444 228 456 210L468 192Q480 182 490 190Q498 218 490 252Q470 244 447 254Z" fill="#1f1d1b" stroke-width="1.6"/>
 <path d="M456 210L438 214L449 228Z" fill="#2c2926" stroke-width="1.2"/>
 <path d="M462 206q12-10 22-6M452 236q18-7 36-4M470 200l6 40" fill="none" stroke="#4c4844" stroke-width=".9"/>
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
