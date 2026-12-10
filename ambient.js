// Ambient sound for 三条殿の小春日和 (Claude).
// Synthesised with Web Audio, no audio files. Follows the real weather, season,
// time of day and scene from garden() / Env. Default on; starts on the first tap
// (browser autoplay rules). The on/off choice lives in its own localStorage key,
// never in the save.
(() => {
  // ---- what you hear depends on where YOU are looking, not where the brothers are ----
  // On the mountain print (#mountainView) the listener is the camera: the stream is always
  // faintly there and grows as you zoom toward it; 松風 thickens near the pine path.
  // Inside a close-up room the listener is in that room. Without the map, fall back to the
  // old single-scene stage.
  const W = 1400, H = 860, MIN_W = 326;
  // the stream as drawn on assets/mountain-print.svg (map units), top-right to bottom-left
  const STREAM = [[1400, 272], [1280, 345], [1120, 415], [990, 478], [922, 515], [860, 625], [740, 690], [600, 730], [500, 777], [400, 837], [370, 860]];
  const PINES = [902, 366];
  const clamp = v => Math.max(0, Math.min(1, v));
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy));
    return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy);
  }
  function streamDist(p) { let d = Infinity; for (let i = 1; i < STREAM.length; i++) d = Math.min(d, segDist(p, STREAM[i - 1], STREAM[i])); return d; }
  function mix(o) {
    const { period, month: m, weather: w } = o;
    const night = period === 'night' || period === 'dusk';
    let indoor, water, pine = 0;
    if (o.room) {                       // a close-up room is open
      indoor = o.room !== 'veranda';
      water = 0.03;                     // the stream is just below the house
    } else if (o.view) {                // the mountain print, listener = camera centre
      const [x, y, vw, vh] = o.view, c = [x + vw / 2, y + vh / 2];
      const zoomIn = clamp((W - vw) / (W - MIN_W)), reach = vw * 0.45;
      indoor = false;
      water = 0.035 + 0.085 * zoomIn * clamp(1 - streamDist(c) / reach);
      pine = zoomIn * clamp(1 - Math.hypot(c[0] - PINES[0], c[1] - PINES[1]) / reach);
    } else {                            // legacy single-scene stage
      const s = o.legacyScene || 'veranda';
      indoor = s === 'study' || s === 'bedroom';
      water = s === 'stream' ? 0.12 : 0;
      pine = s === 'pines' ? 0.6 : 0;
    }
    const muffle = indoor ? 0.4 : 1;
    if (indoor) water *= 0.5;
    return {
      rain: w === 'rain' ? 0.18 * muffle : 0,
      wind: (w === 'snow' ? 0.03 : m >= 11 || m <= 2 ? 0.05 : 0.025) * muffle * (1 + 0.8 * pine),
      water,
      insects: night && m >= 8 && m <= 10 && w !== 'rain' ? 0.06 * muffle : 0,
      // 河鹿: the stream frog of 万葉 poems, calling from the rocks in early summer
      kajika: m >= 5 && m <= 7 && w !== 'snow' ? Math.min(0.05, water * 0.45) * (night ? 0.7 : 1) * (indoor ? 0.5 : 1) : 0,
    };
  }
  // 明け六つの鐘: the dawn bell, once a morning, when the rising sun passes about -7°
  // (明け六つ: light enough to see the lines of your palm). Half the 入相の鐘's volume.
  const DAWN_ALT = -7.4, DAWN_END = -3;
  function dawnBellDue(g, rungDate) {
    if (!g || !g.sun || g.date === rungDate || g.minutes >= 720) return false;
    return g.sun.alt >= DAWN_ALT && g.sun.alt < DAWN_END;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { mix, streamDist, dawnBellDue }; return; }
  if (typeof document === 'undefined') return;

  const KEY = 'sanjo-ambient';
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  let ctx = null, master = null, layers = {}, timer = 0;

  function noiseBuffer() {
    const len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; }
    return b;
  }
  function noiseLayer(type, freq, q) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start();
    return { gain: g, filter: f };
  }
  // 虫の音: short pulsed tones (鈴虫-like), scheduled while audible
  function insectLayer() {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    let next = 0;
    function chirp() {
      if (!ctx || g.gain.value < 0.001) { next = setTimeout(chirp, 1500); return; }
      const t = ctx.currentTime, o = ctx.createOscillator(), e = ctx.createGain();
      o.frequency.value = 4100 + Math.random() * 400;
      e.gain.setValueAtTime(0, t);
      for (let k = 0; k < 6; k++) { e.gain.linearRampToValueAtTime(0.25, t + k * 0.05 + 0.01); e.gain.linearRampToValueAtTime(0, t + k * 0.05 + 0.04); }
      o.connect(e).connect(g); o.start(t); o.stop(t + 0.35);
      next = setTimeout(chirp, 700 + Math.random() * 1600);
    }
    chirp();
    return { gain: g };
  }
  // 河鹿の声: a clear rising trill (フィフィフィ…), a few pulses, from the stream
  function kajikaLayer() {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    function call() {
      if (!ctx || g.gain.value < 0.001) { setTimeout(call, 2500); return; }
      const t = ctx.currentTime, n = 4 + Math.floor(Math.random() * 5), base = 2300 + Math.random() * 300;
      for (let k = 0; k < n; k++) {
        const o = ctx.createOscillator(), e = ctx.createGain(), s = t + k * 0.13 * (1 - k * 0.04);
        o.frequency.setValueAtTime(base, s); o.frequency.linearRampToValueAtTime(base * 1.22, s + 0.08);
        e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(0.3, s + 0.015); e.gain.exponentialRampToValueAtTime(0.001, s + 0.1);
        o.connect(e).connect(g); o.start(s); o.stop(s + 0.12);
      }
      setTimeout(call, 3000 + Math.random() * 6000);
    }
    call();
    return { gain: g };
  }
  function setLevel(layer, v) { layer.gain.gain.setTargetAtTime(v, ctx.currentTime, 2); }

  function target() {
    const g = typeof garden === 'function' ? garden() : null;
    if (!g) return {};
    const st = document.querySelector('main > svg'), mv = document.getElementById('mountainView');
    const vb = mv && !mv.closest('[hidden]') && (mv.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    return mix({
      period: g.period, month: +g.date.slice(5, 7), weather: g.weather.kind,
      room: window.SanjoMountain ? window.SanjoMountain.indoor() : null,
      view: vb && vb.length === 4 && vb.every(Number.isFinite) ? vb : null,
      legacyScene: (st && st.dataset.scene) || 'veranda',
    });
  }
  // 入相の鐘: a distant temple bell once, in the 20 minutes after the real sunset
  let rungOn = '', rungDawn = '';
  function bell(vol = 0.22) {
    const t0 = ctx.currentTime, out = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; out.gain.value = vol; out.connect(lp).connect(master);
    [[1, 1, 16], [1.006, .7, 16], [2.01, .45, 9], [2.76, .3, 6], [3.9, .18, 4], [5.4, .1, 2.5]].forEach(([r, a, d]) => {
      const o = ctx.createOscillator(), e = ctx.createGain();
      o.frequency.value = 128 * r; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(a, t0 + 0.02);
      e.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(e).connect(out); o.start(t0); o.stop(t0 + d + .1);
    });
  }
  function maybeBell() {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    if (dawnBellDue(g, rungDawn)) { rungDawn = g.date; bell(0.11); return; }
    if (!g.sun.set || rungOn === g.date) return;
    const dt = Date.now() - g.sun.set;
    if (dt >= 0 && dt < 20 * 60e3) { rungOn = g.date; bell(); }
  }
  function update() {
    if (!ctx) return;
    const t = target();
    for (const k in layers) setLevel(layers[k], on ? (t[k] || 0) : 0);
    if (on) maybeBell();
  }
  function start() {
    if (!on) return;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { return; }
      master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
      layers = {
        rain: noiseLayer('bandpass', 2500, 0.4),
        wind: noiseLayer('lowpass', 350, 0.7),
        water: noiseLayer('bandpass', 900, 1.2),
        insects: insectLayer(),
        kajika: kajikaLayer(),
      };
      timer = setInterval(update, 5000);
      // follow zoom, pan and room changes without waiting for the 5 s tick
      let pend = 0; const soon = () => { if (!pend) pend = setTimeout(() => { pend = 0; update(); }, 250); };
      const mv = document.getElementById('mountainView');
      if (window.MutationObserver) {
        const mo = new MutationObserver(soon);
        if (mv) mo.observe(mv, { attributes: true, attributeFilter: ['viewBox'] });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    update();
  }
  document.addEventListener('pointerdown', start);
  document.addEventListener('touchend', start);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : (on && ctx.resume()); });

  // toggle button next to the save panel
  const btn = document.createElement('button');
  btn.id = 'ambientToggle';
  function label() { btn.textContent = on ? '环境音：开' : '环境音：关'; btn.setAttribute('aria-pressed', on); }
  btn.onclick = e => {
    e.stopPropagation(); on = !on; label();
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (err) {}
    on ? start() : update();
  };
  label();
  const anchor = document.querySelector('main > small:last-of-type') || document.querySelector('main');
  const wrap = document.createElement('div'); wrap.style.cssText = 'text-align:center;margin:10px 0'; wrap.append(btn);
  anchor.after(wrap);
  window.SanjoAmbient = { target, mix, get on() { return on; }, bell: () => ctx && bell(), dawnBell: () => ctx && bell(0.11) };
})();
