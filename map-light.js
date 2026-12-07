// 山居図の天と灯 (Claude): brings the real sky onto GPT's mountain map.
// A woodblock 一文字ぼかし sky that follows Env light, the real sun and moon (with phase),
// a graded night instead of a flat sheet, lamp light in the rooms after dark, rain and snow,
// and slim gold すやり霞 to tie the map to the 絵巻 page. Presentation only; no save writes.
(() => {
  const map = document.getElementById('mountainView');
  if (!map || typeof paint !== 'function' || typeof garden !== 'function') return;
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const print = map.querySelector('image');
  const light = map.querySelector('#mountainLight');

  let defs = map.querySelector('defs') || map.insertBefore(el('defs', {}), map.firstChild);
  defs.insertAdjacentHTML('beforeend',
    '<linearGradient id="mlSky" x2="0" y2="1"><stop id="mlSkyTop" offset="0" stop-color="#7f9db3" stop-opacity=".55"/><stop id="mlSkyMid" offset=".55" stop-color="#7f9db3" stop-opacity=".12"/><stop offset="1" stop-color="#7f9db3" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="mlNight" x2="0" y2="1"><stop stop-color="#16203a"/><stop offset=".5" stop-color="#2a3552"/><stop offset="1" stop-color="#46485a"/></linearGradient>' +
    '<radialGradient id="mlLamp"><stop stop-color="#ffd089" stop-opacity=".85"/><stop offset="1" stop-color="#ffd089" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mlSunGlow"><stop stop-color="#fff3c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient>' +
    '<pattern id="mlRain" width="40" height="60" patternUnits="userSpaceOnUse"><path d="M6 0l-7 22M26 18l-7 22M38 36l-7 22" stroke="#d8e2ea" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></pattern>' +
    '<pattern id="mlSnow" width="70" height="70" patternUnits="userSpaceOnUse"><g fill="#fbfbf6"><circle cx="9" cy="12" r="2.2"/><circle cx="44" cy="6" r="1.6"/><circle cx="31" cy="38" r="2.4"/><circle cx="61" cy="47" r="1.8"/><circle cx="16" cy="58" r="1.5"/></g></pattern>' +
    '<linearGradient id="mlKin" x2="0" y2="1"><stop stop-color="#e6cf8e"/><stop offset="1" stop-color="#c7a659"/></linearGradient>');

  // sky tint sits right on the print, under the houses and people
  const sky = el('rect', { width: 1400, height: 300, fill: 'url(#mlSky)', 'pointer-events': 'none' });
  sky.style.mixBlendMode = 'multiply';
  print.after(sky);

  // the real night: graded and multiplied (GPT's #mountainLight keeps its opacity logic)
  if (light) light.style.mixBlendMode = 'multiply';

  // sun, moon, lamps, weather, 霞 — above the light so they are not darkened
  const top = el('g', { 'pointer-events': 'none' });
  map.append(top);
  const sunGlow = el('circle', { r: 70, fill: 'url(#mlSunGlow)', opacity: 0 });
  const sun = el('circle', { r: 24, fill: '#fff1c0', opacity: 0 });
  const moon = el('g', { opacity: 0 });
  moon.innerHTML = '<circle r="21" fill="#59647a" opacity=".55"/><path id="mlMoonLit" fill="#f7ecc6"/>';
  const lamps = el('g', {});
  const ROOMS = { veranda: [493, 486, 141, 73], study: [481, 427, 128, 83], bedroom: [662, 355, 122, 76], shrine: [1008, 251, 78, 61] };
  const lampEls = {};
  for (const [id, [x, y, w, d]] of Object.entries(ROOMS)) {
    const e = el('ellipse', { cx: x + w / 2 + d / 2, cy: y - w * .265 + d * .26 - 28, rx: w * .62, ry: w * .36, fill: 'url(#mlLamp)', opacity: 0 });
    e.style.mixBlendMode = 'screen'; lamps.append(e); lampEls[id] = e;
  }
  const rain = el('rect', { width: 1400, height: 860, fill: 'url(#mlRain)', opacity: 0 });
  const snow = el('rect', { width: 1400, height: 860, fill: 'url(#mlSnow)', opacity: 0 });
  const kasumi = el('g', { fill: 'url(#mlKin)' });
  kasumi.innerHTML =
    '<path d="M-10-10H1410V14Q1404 24 1380 24H1010Q988 24 980 32Q972 40 950 40H560Q536 40 528 30Q520 20 498 20H170Q146 20 138 14Q130 8 110 8H-10Z"/>' +
    '<path d="M-10 870H1410V842Q1404 834 1384 834H1120Q1100 834 1092 826Q1084 818 1062 818H700Q680 818 672 828Q664 838 642 838H240Q220 838 212 846Q204 854 184 854H-10Z"/>';
  top.append(sunGlow, sun, moon, lamps, rain, snow, kasumi);

  function skyPos(az, alt) {
    return { x: Math.max(70, Math.min(1330, 700 + (az - 180) * 5.2)), y: 96 - Math.min(alt, 40) * 1.55 };
  }
  function moonPath(illum, waxing) {
    const k = Math.max(0, Math.min(1, illum)), r = 21, rx = Math.max(.01, r * Math.abs(1 - 2 * k));
    if (k < .01) return '';
    const o = waxing ? 1 : 0, i = (waxing === (k < .5)) ? 0 : 1;
    return `M0 ${-r}A${r} ${r} 0 0 ${o} 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${i} 0 ${-r}Z`;
  }
  const SKY = { // top colour of the ぼかし by time of day
    dawn: '#c98f74', morning: '#7f9db3', noon: '#6f93b0', afternoon: '#7f9db3', dusk: '#b66a4e', night: '#1d2a48',
  };

  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    const dark = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
    const wet = g.weather.kind === 'rain' || g.weather.kind === 'snow', cloudy = g.weather.kind === 'cloudy';
    // sky
    const c = wet || cloudy ? '#8d939a' : (SKY[g.period] || '#7f9db3');
    map.querySelector('#mlSkyTop').setAttribute('stop-color', c);
    map.querySelector('#mlSkyMid').setAttribute('stop-color', c);
    map.querySelector('#mlSkyTop').setAttribute('stop-opacity', (dark > .5 ? .8 : .55).toFixed(2));
    // night: graded instead of flat
    if (light && dark > 0) light.setAttribute('fill', 'url(#mlNight)');
    // sun
    const sp = skyPos(g.sun.az, g.sun.alt), sunUp = g.sun.alt > 2 && !wet;
    sun.setAttribute('cx', sp.x); sun.setAttribute('cy', sp.y); sunGlow.setAttribute('cx', sp.x); sunGlow.setAttribute('cy', sp.y);
    sun.setAttribute('opacity', sunUp ? (cloudy ? .35 : .9) : 0); sunGlow.setAttribute('opacity', sunUp && !cloudy ? .6 : 0);
    // moon, real phase; seen over the ridge once it is a little up
    const mp = skyPos(g.moon.az, g.moon.alt), moonUp = g.moon.alt > 3 && !wet && (dark > .2 || g.moon.illum > .35); // a thin daytime moon beside the sun only confuses
    moon.setAttribute('transform', `translate(${mp.x.toFixed(1)} ${mp.y.toFixed(1)})`);
    moon.querySelector('#mlMoonLit').setAttribute('d', moonPath(g.moon.illum, g.moon.waxing));
    moon.setAttribute('opacity', moonUp ? (dark > .3 ? (cloudy ? .55 : 1) : .45) : 0);
    // lamps: the rooms glow after dark; the bedroom only faintly
    for (const [id, e] of Object.entries(lampEls)) {
      const k = id === 'bedroom' ? .25 : id === 'shrine' ? .5 : .85;
      e.setAttribute('opacity', (dark * k).toFixed(3));
    }
    rain.setAttribute('opacity', g.weather.kind === 'rain' ? .55 : 0);
    snow.setAttribute('opacity', g.weather.kind === 'snow' ? .85 : 0);
    kasumi.setAttribute('opacity', (1 - dark * .3).toFixed(3));
  };
  window.SanjoMapLight = { skyPos };
})();
