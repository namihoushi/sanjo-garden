// 大和絵 figures (Claude). 2026-12-12: redrawn in the 絵巻 manner (墨線, flat pigment, 引目鉤鼻).
// 直義 has taken the tonsure (慧源): 剃髪, 墨染の衣, 袈裟, 数珠. 尊氏: 折烏帽子, 直垂.
// The cat is redrawn here too.
// Keeps the ids other code uses: #tadaFace (hidden), #arm / #hand (shown only when 尊氏 pats his head).
(() => {
  const tada = document.getElementById('tada'), bro = document.getElementById('bro'), cat = document.getElementById('cat');
  if (!tada || !bro) return;
const Y = {
// 直義（慧源）: 剃髪, 墨染の衣, 木蘭色の袈裟 (田相 and 環) over the left shoulder, hands with 数珠 in his lap. Faces right.
// 絵巻風: 墨の描線 over flat pigment; angular 強装束-like folds; 引目鉤鼻 face with a dot of 朱 for the mouth.
tada: `
<defs><linearGradient id="tonsure" x2="0" y2="1"><stop stop-color="#bcc4c0"/><stop offset=".36" stop-color="#d8dcd4"/><stop offset=".52" stop-color="#f3eadb"/></linearGradient></defs>
<g data-layer="robe" stroke="#2b2420" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <path d="M255 382Q251 338 268 311Q285 289 311 284L346 283Q367 287 379 303Q395 326 399 382Z" fill="#3d3935"/>
 <path d="M255 382Q299 363 330 367Q366 361 399 382Z" fill="#2f2b28"/>
 <path d="M274 326L263 371M290 304L281 336M380 318L390 368M300 372L318 367" fill="none" stroke="#615a52" stroke-width="1"/>
 <path d="M311 284Q330 299 335 329Q339 355 352 371L378 373Q367 345 364 316Q360 295 345 284Z" fill="#9c7a46"/>
 <path d="M319 293l19 4M325 311l23 3M331 331l25 2M337 351l27 1M327 289l10 73M345 287l9 84" fill="none" stroke="#6a5130" stroke-width=".9"/>
 <circle cx="323" cy="302" r="4.2" fill="#d9c08a" stroke-width="1.1"/>
 <path d="M318 283L330 305L342 283Z" fill="#f4ecdc"/>
 <path data-layer="sleeve" d="M277 314L262 352Q265 365 284 367L340 366Q352 360 347 348L302 345Q290 335 291 318Z" fill="#3d3935"/>
 <ellipse data-layer="hand" cx="338" cy="352" rx="10.5" ry="6.5" fill="#f4ecdc" stroke-width="1.1"/>
</g>
<g fill="#5b3b2c">${Array.from({length:9},(_,i)=>`<circle cx="${(330+Math.cos(i/9*6.283)*10).toFixed(1)}" cy="${(358+Math.sin(i/9*6.283)*5).toFixed(1)}" r="1.9"/>`).join('')}</g>
<g data-layer="head" stroke="#2b2420" stroke-width="1.4" stroke-linecap="round">
 <path d="M307 252Q305 219 331 215Q356 216 357 245Q359 266 348 276Q338 283 326 281Q309 277 307 262Z" fill="url(#tonsure)"/>
 <path d="M307 247q-6 4 -2 12q3 3 6 1" fill="#f3eadb" stroke-width="1.1"/>
 <path d="M333 241.5q5 -2.4 10 -.6M347 241q3 -1.6 6 0" fill="none" stroke-width=".75" opacity=".7"/>
 <path data-layer="eyes" d="M333 252.5q5 -1.1 10 .2M347.5 252q3 -.7 5.5 .1" fill="none" stroke-width="1.15"/>
 <path d="M354.5 252.5q3.6 4 -.6 6.6" fill="none" stroke-width="1"/>
 <path d="M345 266.5h3.2" stroke="#b4473b" stroke-width="1.7"/>
</g>
`,
// 尊氏: 折烏帽子 (黒漆, with さび wrinkles) slightly askew, 直垂 in 弁柄 with 胸紐 and 菊綴,
// white 小袖 at the neck. Faces left.
bro: `
<g data-layer="robe" stroke="#2b2420" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <path d="M392 384Q390 336 410 308Q428 288 452 284L482 284Q506 288 520 308Q540 336 538 384Z" fill="#9a5640"/>
 <path d="M392 384Q430 366 466 370Q502 366 538 384Z" fill="#7d4232"/>
 <path d="M422 328L411 372M512 320L525 372M478 372L498 368" fill="none" stroke="#6b3628" stroke-width="1"/>
 <path d="M452 284L466 312L480 284Z" fill="#f4ecdc"/>
 <path d="M448 284L466 318L484 284" fill="none" stroke="#5e3024" stroke-width="2.6"/>
 <path d="M463 321l-4 8M469 321l4 8" fill="none" stroke="#eadcc0" stroke-width="1.6"/><circle cx="466" cy="320" r="2.2" fill="#eadcc0" stroke="none"/>
 <path d="M430 317l2 5l2-5M500 317l2 5l2-5" fill="none" stroke="#eadcc0" stroke-width="1.6"/>
 <path data-layer="sleeve" d="M415 312L398 350Q400 364 420 366L448 364Q455 358 448 350L430 346Q420 336 426 318Z" fill="#9a5640"/>
 <path data-layer="hand" d="M410 352q-4 8 6 10q10 0 10 -8" fill="#f4ecdc" stroke-width="1.1"/>
</g>
<g data-layer="head" stroke="#2b2420" stroke-width="1.4" stroke-linecap="round">
 <path d="M442 255Q440 225 466 223Q490 225 490 253Q491 277 470 282Q449 282 443 269Z" fill="#f4ecdc"/>
 <path d="M486 236q5 9 3 18" fill="none" stroke-width="2.2"/>
 <g transform="rotate(-6 462 210)">
  <path d="M438 236Q435 214 446 200L462 182Q474 175 484 186Q494 202 490 238Q466 228 438 236Z" fill="#26231f"/>
  <path d="M446 200L427 205L440 217Z" fill="#26231f"/>
  <path d="M450 215q10-4 22 2M456 200q8-3 16 1M444 228q20-6 40 0" fill="none" stroke="#5a5550" stroke-width=".8"/>
 </g>
 <path d="M489 251q6 4 2 12q-3 3 -6 1" fill="#f4ecdc" stroke-width="1.1"/>
 <path d="M445.5 245q3 -1.6 6 0M458.5 245.5q5 -2.4 10 -.6" fill="none" stroke-width=".75" opacity=".7"/>
 <path data-layer="eyes" d="M446 255q3 -.7 5.5 .1M458.5 255.5q5 -1.1 10 .2" fill="none" stroke-width="1.15"/>
 <path d="M443.5 256q-3.6 4 .6 6.6" fill="none" stroke-width="1"/>
 <path d="M450 270h3.2" stroke="#b4473b" stroke-width="1.7"/>
</g>
`
};
  tada.innerHTML = Y.tada + '<path id="tadaFace" d="" style="display:none"/>';
  bro.innerHTML = '<path id="arm" d="M421 315Q395 330 370 335" stroke="#9a5640" stroke-width="20" stroke-linecap="round" fill="none" style="display:none"/>' +
    Y.bro + '<circle id="hand" cx="370" cy="335" r="8" fill="#f4ecdc" stroke="#2b2420" stroke-width="1.2" style="display:none"/>';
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
