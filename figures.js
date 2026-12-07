// 大和絵 figures (Claude), placeholder until the director draws her own.
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 直義（慧源）: 剃髪, 墨染の衣, 袈裟 over the left shoulder, hands with 数珠 in his lap. Faces right.
tada: `
<defs><linearGradient id="tonsure" x2="0" y2="1"><stop stop-color="#cfd2cf"/><stop offset=".38" stop-color="#e3e0d6"/><stop offset=".55" stop-color="#f1e7d6"/></linearGradient></defs>
<g stroke="#26221f" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M258 382Q248 336 270 308Q288 288 312 284L340 283Q362 286 374 300Q392 322 396 382Z" fill="#3b3734"/>
 <path d="M258 382Q296 366 328 370Q364 364 396 382Z" fill="#2f2c29"/>
 <path d="M312 284Q330 300 334 330Q338 356 352 370L376 372Q366 344 364 316Q360 296 344 284Z" fill="#a0814f"/>
 <path d="M318 294l18 4M324 312l22 3M330 332l24 2M336 352l26 1M326 290l10 72" fill="none" stroke="#6f5532" stroke-width="1"/>
 <path d="M318 283L330 306L342 283Z" fill="#f2ede2"/>
 <path d="M276 318Q262 344 282 362Q312 372 340 364Q352 358 346 348Q320 352 300 344Q288 334 290 318Z" fill="#3b3734"/>
 <ellipse cx="338" cy="352" rx="11" ry="7" fill="#f1e8d8"/>
</g>
<g fill="#5b3b2c">${Array.from({length:9},(_,i)=>`<circle cx="${(330+Math.cos(i/9*6.283)*10).toFixed(1)}" cy="${(358+Math.sin(i/9*6.283)*5).toFixed(1)}" r="1.9"/>`).join('')}</g>
<g stroke="#26221f" stroke-width="1.4" stroke-linecap="round">
 <path d="M306 248Q304 214 330 210Q356 211 356 240Q358 262 348 274Q338 282 326 280Q310 276 306 260Z" fill="url(#tonsure)"/>
 <path d="M318 240Q328 232 352 236" fill="none" stroke-width=".8" opacity=".25"/>
 <path d="M307 246q-6 4 -2 12q3 3 6 1" fill="#efe6d6" stroke-width="1.1"/>
 <path d="M330 252h8M344 251h7" fill="none" stroke-width="1.2"/><path d="M329 244q5 -2 9 0M343 243q4 -2 8 0" fill="none" stroke-width=".8" opacity=".6"/>
 <path d="M351 256q4 5 0 8" fill="none" stroke-width="1"/>
</g>
<circle cx="344" cy="270" r="1.6" fill="#a8443a"/>`,
// 尊氏: 折烏帽子 slightly askew, 直垂 in 蘇芳, white 小袖 at the neck. Faces left.
bro: `
<g stroke="#26221f" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M394 384Q392 334 414 306Q432 288 452 284L480 284Q504 288 516 306Q536 334 534 384Z" fill="#94543f"/>
 <path d="M394 384Q430 366 464 370Q500 366 534 384Z" fill="#7a4334"/>
 <path d="M452 284L466 312L480 284Z" fill="#f2ede2"/>
 <path d="M456 284L466 302L476 284" fill="none" stroke-width="1"/>
 <path d="M432 318q6 4 0 8M500 318q-6 4 0 8" fill="none" stroke="#efe5d2" stroke-width="2.4"/>
 <path d="M414 312Q394 330 400 352Q412 368 440 366Q452 362 448 352Q428 352 420 342Q414 330 426 318Z" fill="#94543f"/>
 <path d="M410 352q-4 8 6 10q10 0 10 -8" fill="#f1e8d8"/>
 <path d="M500 330Q492 354 498 374" fill="none" stroke-width="1" opacity=".5"/>
</g>
<g stroke="#26221f" stroke-width="1.4" stroke-linecap="round">
 <path d="M442 252Q440 222 466 220Q490 222 490 250Q490 274 470 280Q450 280 444 266Z" fill="#f2eadc"/>
 <path d="M486 240Q492 200 476 186Q466 178 454 186L436 206Q430 216 438 236Q458 228 478 234Z" fill="#2a2826" transform="rotate(-6 462 210)"/>
 <path d="M452 192L426 196L432 210Z" fill="#2a2826" transform="rotate(-6 462 210)"/>
 <path d="M489 250q6 4 2 12q-3 3 -6 1" fill="#f2eadc" stroke-width="1.1"/>
 <path d="M449 253h7M462 254h8" fill="none" stroke-width="1.2"/><path d="M448 245q4 -2 8 0M462 246q5 -2 9 0" fill="none" stroke-width=".8" opacity=".6"/>
 <path d="M446 258q-4 5 0 8" fill="none" stroke-width="1"/>
 <path d="M448 270q4 5 10 6" fill="none" stroke-width=".8" opacity=".45"/>
</g>
<circle cx="453" cy="272" r="1.6" fill="#a8443a"/>`
};
  tada.innerHTML = Y.tada + '<path id="tadaFace" d="" style="display:none"/>';
  bro.innerHTML = '<path id="arm" d="M421 315Q395 330 370 335" stroke="#94543f" stroke-width="20" stroke-linecap="round" fill="none" style="display:none"/>' +
    Y.bro + '<circle id="hand" cx="370" cy="335" r="8" fill="#f2eadc" stroke="#26221f" stroke-width="1.2" style="display:none"/>';
  if (cat) cat.setAttribute('transform', 'translate(-40 16)');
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
