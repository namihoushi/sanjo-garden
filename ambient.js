// Ambient sound for 三条殿の小春日和 (Claude).
// Synthesised with Web Audio, no audio files. Follows the real weather, season,
// time of day and scene from garden() / Env. Default on; starts on the first tap
// (browser autoplay rules). The on/off choice lives in its own localStorage key,
// never in the save.
(() => {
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
  function setLevel(layer, v) { layer.gain.gain.setTargetAtTime(v, ctx.currentTime, 2); }

  function target() {
    const g = typeof garden === 'function' ? garden() : null;
    if (!g) return {};
    const st = document.querySelector('main > svg'), scene = (st && st.dataset.scene) || 'veranda';
    const indoor = scene === 'study' || scene === 'bedroom', night = g.period === 'night' || g.period === 'dusk';
    const m = +g.date.slice(5, 7), w = g.weather.kind;
    const muffle = indoor ? 0.4 : 1;
    return {
      rain: w === 'rain' ? 0.18 * muffle : 0,
      wind: (w === 'snow' ? 0.03 : m >= 11 || m <= 2 ? 0.05 : 0.025) * muffle,
      water: scene === 'stream' ? 0.12 : 0,
      insects: night && m >= 8 && m <= 10 && w !== 'rain' ? 0.06 * muffle : 0,
    };
  }
  // 入相の鐘: a distant temple bell once, in the 20 minutes after the real sunset
  let rungOn = '';
  function bell() {
    const t0 = ctx.currentTime, out = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; out.gain.value = 0.22; out.connect(lp).connect(master);
    [[1, 1, 16], [1.006, .7, 16], [2.01, .45, 9], [2.76, .3, 6], [3.9, .18, 4], [5.4, .1, 2.5]].forEach(([r, a, d]) => {
      const o = ctx.createOscillator(), e = ctx.createGain();
      o.frequency.value = 128 * r; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(a, t0 + 0.02);
      e.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(e).connect(out); o.start(t0); o.stop(t0 + d + .1);
    });
  }
  function maybeBell() {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g || !g.sun.set || rungOn === g.date) return;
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
      };
      timer = setInterval(update, 5000);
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
  window.SanjoAmbient = { target, get on() { return on; }, bell: () => ctx && bell() };
})();
