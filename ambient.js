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
  // 松径 (Claude): the pine path close-up is open sky under the pines, like the veranda and the stream — full rain, no
  // shoji, and 松風 at its thickest. No eave there, nor at the stream, so no 雨垂れ or 雪の玉水 from either.
  // 懸樋 (Claude, 2026-12-31): out in the open behind the 小佛堂, no eave over it either; the stream is far below.
  const OPEN_AIR = new Set(['veranda', 'stream', 'pines', 'kakei']), EAVELESS = new Set(['stream', 'pines', 'kakei']);
  const ZOUSUI = 0.5, NAGI = 0.6, KOGARASHI = 1.3;
  // how high the stream runs, 0–1, on the close-up's own clock (ML = map-light.js; prev = yesterday's weather kind)
  const zousuiOf = (ML, g, prev) => Math.max(ML.kumori(g).wet * (1 - ML.yuki(g, prev).lying), ML.amaato(g, prev).nigori);
  const underEave = room => !!room && !EAVELESS.has(room);
  function mix(o) {
    const { period, month: m, weather: w } = o;
    const night = period === 'night' || period === 'dusk';
    let indoor, water, pine = 0;
    if (o.room) {                       // a close-up room is open
      indoor = !OPEN_AIR.has(o.room);
      water = o.room === 'stream' ? 0.12 : 0.03; // the stream is just below the house; at 溪边 it is right there
      pine = o.room === 'pines' ? 1 : 0;   // 松径: standing among the pines, as close as the print zoomed all the way in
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
    // 蝉 (Claude, 2027-01-01): the hills are wooded all round, so the cicadas are heard everywhere, a little thicker the
    // nearer you stand to the trees (懸樋 and 松径 are in them). mix() only knows the month; target() passes o.date.
    const trees = o.room ? (o.room === 'kakei' || o.room === 'pines' ? 1 : SEMI_OPEN) : o.view ? SEMI_MAP : SEMI_OPEN;
    const semiSky = w === 'clear' ? 1 : w === 'cloudy' ? SEMI_CLOUDY : 0;
    // 雨後の増水 (Claude, 2026-12-29): in rain, and the day after it, the stream runs high and cloudy (the 濁り川 the
    // close-up shows, map-light.js amaato().nigori) and is heard so: up to ZOUSUI louder wherever the stream is heard at
    // all, fading on the picture's clock. The 河鹿 still calls from the rocks at its own level.
    const kajikaWater = water;
    water *= 1 + ZOUSUI * clamp(o.zousui || 0);
    // 雪の静けさ: lying snow swallows sound. o.snow is how white the ground is (map-light.js yuki().lying)
    const hush = 1 - 0.35 * clamp(o.snow || 0);
    // 冬の風 (Claude, 2026-12-30): the winter wind was one level all day. On a clear winter day it now keeps the day's
    // own shape: still in the frost of the morning (霜の朝凪 — frost forms only on a calm, clear night; o.frost is the
    // white the picture shows, map-light.js frost()), and a little stronger in the afternoon (木枯らし, the dry north
    // wind of early winter). Cloudy and snowy days, and the other seasons, are as before.
    const mushiNight = night && w !== 'rain' && !o.snow ? muffle : 0;
    const winter = m >= 11 || m <= 2;
    const kaze = winter && w === 'clear' ? (1 - NAGI * clamp(o.frost || 0)) * (period === 'afternoon' ? KOGARASHI : 1) : 1;
    return {
      indoor, pine,
      rain: w === 'rain' ? 0.18 * muffle : 0,
      wind: (w === 'snow' ? 0.03 : winter ? 0.05 : 0.025) * kaze * muffle * (1 + 0.8 * pine) * hush,
      water: water * hush,
      // 秋の虫 (Claude, 2027-01-01): three voices by the calendar instead of one all autumn (see MUSHI below).
      // insects is still the 鈴虫 layer, at its old level in its season.
      insects: +(mushiNight * MUSHI.suzu.vol * mushiSeason('suzu', o.date, m)).toFixed(5),
      matsumushi: +(mushiNight * MUSHI.matsu.vol * mushiSeason('matsu', o.date, m)).toFixed(5),
      korogi: +(mushiNight * MUSHI.koro.vol * mushiSeason('koro', o.date, m)).toFixed(5),
      // 河鹿: the stream frog of 万葉 poems, calling from the rocks in early summer
      kajika: m >= 5 && m <= 7 && w !== 'snow' ? Math.min(0.05, kajikaWater * 0.45) * (night ? 0.7 : 1) * (indoor ? 0.5 : 1) : 0,
      // 炉端 (Claude): the pot over a tended fire simmers — a low, steady hiss the 宋 tea poets called 松風
      kama: o.room === 'robata' && o.fire ? KAMA_VOL : 0,
      semi: +(SEMI_VOL * semiSeason(o.date, m) * (SEMI_DAY[period] || 0) * semiSky * trees * muffle).toFixed(5),
      higurashi: +(HIGURASHI_VOL * higurashiSeason(o.date, m) * (period === 'dawn' || period === 'dusk' ? 1 : 0) *
        (w === 'rain' || w === 'snow' ? 0 : 1) * trees * muffle).toFixed(5),
    };
  }
  // 蝉時雨 (Claude, 2027-01-01): high summer in the daytime, the trees on the hills ring with cicadas — a thick, swelling
  // buzz (アブラゼミ, ミンミンゼミ). In Kyoto the first are heard about mid-July; they fill late July and August and thin out
  // through early September. Strongest at noon, silent at night and from dusk to dawn, silent in rain, half under cloud.
  // ひぐらし: at dawn and dusk from early July to mid-September, the evening cicada's カナカナカナ, a few voices at a time.
  //   ひぐらしの鳴きつるなへに日は暮れぬと思ふは山の陰にぞありける （古今集 秋上・よみ人しらず）
  // A layer like the wind and the water, nothing recorded, nothing unlocked. Dates without a year: MMDD.
  const SEMI_VOL = 0.03, SEMI_CLOUDY = 0.5, SEMI_OPEN = 0.8, SEMI_MAP = 0.6, HIGURASHI_VOL = 0.04;
  const SEMI_DAY = { morning: 0.8, noon: 1, afternoon: 0.9 };
  const mdOf = (date, month) => typeof date === 'string' && /^\d{4}-\d\d-\d\d/.test(date) ? +date.slice(5, 7) * 100 + +date.slice(8, 10) : month * 100 + 15;
  const dayOfYear = md => { const m = Math.floor(md / 100); return [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + md % 100; };
  // 0 before a, rising to 1 at b, 1 until c, falling to 0 at d (all MMDD)
  function ramp(md, a, b, c, d) {
    const x = dayOfYear(md), A = dayOfYear(a), B = dayOfYear(b), C = dayOfYear(c), D = dayOfYear(d);
    return x <= A || x >= D ? 0 : x < B ? (x - A) / (B - A) : x <= C ? 1 : (D - x) / (D - C);
  }
  const semiSeason = (date, month) => ramp(mdOf(date, month), 708, 725, 820, 915);
  // 秋の虫 (Claude, 2027-01-01): the autumn night was one 鈴虫-like voice from August to October. Now the three that
  // are heard in turn round a mountain hut near Kyoto, each in its own weeks, so early autumn and late autumn sound
  // different, the way the picture's colours do:
  //   鈴虫   リーン — from mid-August, fullest late August to late September, gone by mid-October
  //   松虫   チン・チロリン — from late August, fullest in September, gone by late October
  //   蟋蟀   リッ リッ リッ (ツヅレサセコオロギ) — from late August, fullest October, the last voice into late November,
  //          and slower as the nights get cold (a cricket's chirp rate follows the temperature)
  // In 古今集 and 源氏 the two names are thought to be the other way round (their 松虫 is our 鈴虫), and the
  // きりぎりす of the old poems is our 蟋蟀:
  //   きりぎりす鳴くや霜夜のさむしろに衣かたしきひとりかも寝む （新古今集 秋下・後京極摂政前太政大臣）
  // Only at dusk and night, not in rain or over lying snow, through the walls indoors. Nothing recorded or unlocked.
  const MUSHI = {
    suzu: { ramp: [810, 825, 925, 1015], vol: 0.06 },
    matsu: { ramp: [825, 905, 930, 1025], vol: 0.045 },
    koro: { ramp: [825, 920, 1031, 1125], vol: 0.04 },
  };
  const mushiSeason = (k, date, month) => ramp(mdOf(date, month), ...MUSHI[k].ramp);
  // 0 while the nights are warm (to the end of September), 1 by late November: the 蟋蟀's pulses space out
  const korogiCold = date => { const x = dayOfYear(mdOf(date, 9)); return Math.min(1, Math.max(0, (x - dayOfYear(930)) / (dayOfYear(1120) - dayOfYear(930)))); };
  const higurashiSeason = (date, month) => ramp(mdOf(date, month), 625, 710, 825, 920);
  // 炭のはぜる音: in the 炉端 close-up, while someone tends the fire (map-light.js rohi().fire), a stick or a piece of
  // charcoal now and then gives a small pop — single, sometimes two close together, never a crackling bonfire.
  // Banked fire (埋み火), out of season, on the map or any other room: silent. Not in the first 20 s after the tap.
  const KAMA_VOL = 0.022, HAZE_VOL = 0.035, HAZE_WAIT = 20e3, HAZE_RATE = 0.06; // pops per second, on average
  function hazePlan(o, startedAt, now, rnd) {
    if (!o.on || o.room !== 'robata' || !o.fire || now - startedAt < HAZE_WAIT) return [];
    const out = [];
    for (let i = 0; i < 10; i++) if (rnd() < HAZE_RATE / 2) {
      const at = i / 2 + rnd() / 2, vol = +(HAZE_VOL * (0.5 + 0.5 * rnd())).toFixed(4);
      out.push({ at: +at.toFixed(3), vol, f: Math.round(2200 + 2600 * rnd()) });
      if (rnd() < 0.3) out.push({ at: +(at + 0.06 + 0.12 * rnd()).toFixed(3), vol: +(vol * 0.6).toFixed(4), f: Math.round(2600 + 2000 * rnd()) });
    }
    return out;
  }
  // 明け六つの鐘: the dawn bell, once a morning, when the rising sun passes about -7°
  // (明け六つ: light enough to see the lines of your palm). Half the 入相の鐘's volume.
  const DAWN_ALT = -7.4, DAWN_END = -3;
  function dawnBellDue(g, rungDate) {
    if (!g || !g.sun || g.date === rungDate || g.minutes >= 720) return false;
    return g.sun.alt >= DAWN_ALT && g.sun.alt < DAWN_END;
  }
  // 四季の遠音: now and then a far voice from the hills, by season and hour. Never a reward:
  // nothing is unlocked or recorded, it does not follow a tap, and it is silent in rain or snow.
  //   鶯   (春)  ホーホケキョ, in daylight; 初音 about early March in Kyoto, singing on into June
  //   時鳥 (夏)  キョッキョキョキョ, at night and dawn, from mid-May to early July
  //   鹿   (秋)  the stag's long call, at dusk and night, late September to November (奥山に紅葉踏み分け…)
  //   千鳥 (冬)  川千鳥, a few thin notes from the stream on winter nights
  //   笹鳴 (冬)  the 鶯 before it sings: in winter it only gives a dry チャッ チャッ from the bushes by day
  //              (地鳴き, the winter word 笹鳴). Its season ends the day before the 鶯's 初音, so one bird hands over to itself.
  //   梟   (冬)  (Claude, 2027-01-02) the owl of the wooded hills, ホーッ ホー … ゴロッ ホー ホー, low and soft, only
  //              in the dark of night (not at dusk), November to February, when owls call most. A mountain-hut sound:
  //              山ふかみけぢかき鳥のおとはせでもの恐ろしきふくろふの声 （西行『山家集』）
  const VOICES = {
    uguisu: { from: 301, to: 630, periods: ['dawn', 'morning', 'noon', 'afternoon'], vol: 0.05 },
    hototogisu: { from: 515, to: 710, periods: ['night', 'dawn', 'morning'], vol: 0.05 },
    shika: { from: 920, to: 1130, periods: ['dusk', 'night'], vol: 0.06 },
    chidori: { from: 1201, to: 229, periods: ['dusk', 'night'], vol: 0.035 },
    sasanaki: { from: 1201, to: 229, periods: ['morning', 'noon', 'afternoon'], vol: 0.03 },
    fukurou: { from: 1101, to: 229, periods: ['night'], vol: 0.05 },
  };
  const FAR_GAP = 8 * 60e3, FAR_P = 5 / (20 * 60);   // 5 s ticks: about one call in 20 min, never two within 8
  function farVoices(date, period, weather) {
    if (weather === 'rain' || weather === 'snow') return [];
    const md = +date.slice(5, 7) * 100 + +date.slice(8, 10);
    return Object.keys(VOICES).filter(k => {
      const v = VOICES[k], season = v.from <= v.to ? md >= v.from && md <= v.to : md >= v.from || md <= v.to;
      return season && v.periods.includes(period);
    });
  }
  function farVoiceDue(o, lastAt, now, r) {
    if (!o.on || now - lastAt < FAR_GAP || r >= FAR_P) return null;
    const list = farVoices(o.date, o.period, o.weather);
    if (!list.length) return null;
    const name = list[Math.floor(r / FAR_P * list.length)];
    return { name, vol: VOICES[name].vol * (o.indoor ? 0.5 : 1) };
  }
  // 垂り雪（しずり）: now and then a load of snow slips off a pine bough — a soft rustle and thump. Only while snow lies on
  // the pines of the mountain print (map-light.js matsu() > 0, the same white you see). Most often once the sun is out
  // and the boughs warm and sway; less while it is still snowing; seldom at night or under cloud, when the snow holds.
  // Never a reward, nothing is recorded, not on the tap that starts the sound; quieter indoors, a little nearer by the pines.
  const SHIZURI_GAP = 4 * 60e3, SHIZURI_VOL = 0.045, SHIZURI_ENGAWA = 0.8;
  function shizuriRate(o) { return !o.matsu ? 0 : o.sunny ? 4 : o.snowing ? 2 : 1; }   // per hour, on average
  function shizuriDue(o, lastAt, now, r) {
    if (!o.on || now - lastAt < SHIZURI_GAP) return null;
    const p = shizuriRate(o) / 720;                    // 5 s ticks
    if (!p || r >= p) return null;
    // On the veranda close-up the garden pines are right there below the eaves: as near as standing by the pine path.
    const near = o.room === 'veranda' ? SHIZURI_ENGAWA : clamp(o.pine || 0);
    const vol = SHIZURI_VOL * (0.6 + 0.4 * clamp(o.matsu)) * (o.indoor ? 0.5 : 1) * (1 + 0.5 * near);
    return { vol: +vol.toFixed(4) };
  }
  // 雪の玉水（軒の雫）: the day after snow, once the sun has warmed the roof, melt-water drips from the eaves — single
  // drops, now thicker, now thinning out (たえだえ), never a steady patter. Heard only from inside a close-up room, which
  // sits right under the eave: on the mountain print the camera is too far off. Only while snow is on the roofs you see
  // (map-light.js yane() > 0) and the sun is out and high enough to melt it; not while it snows, not at night, not in the
  // first 30 s after the tap that starts the sound. Quieter behind the shoji. Nothing is recorded.
  //   山深み春とも知らぬ松の戸にたえだえかかる雪の玉水 （式子内親王・新古今集 春上）
  const SHIZUKU_VOL = 0.02, SHIZUKU_WAIT = 30e3, SHIZUKU_SPELL = 90e3;
  function shizukuRate(o) {                           // drops per second, on average, at the top of a spell
    if (!underEave(o.room) || !o.yane || !o.sunny) return 0;
    const warm = clamp((o.sunAlt - 8) / 17);
    return warm ? +(0.08 + 0.3 * warm * clamp(o.yane * 2)).toFixed(3) : 0;
  }
  // 軒の雨垂れ (Claude): while it rains, from inside a close-up room (or on the veranda, right under the eave) you hear,
  // besides the hiss of rain on the roof and the garden (the rain layer), single drops falling from the eave into the
  // 雨落ち — the stone gutter under the eaves. A lower, rounder plip than the melt-water 玉水 above, steady rather than
  // たえだえ, never a patter. Not at the stream (no eave there), not on the mountain print (too far), not in snow,
  // not in the first 30 s after the tap that starts the sound. Quieter behind the shoji. Nothing is recorded.
  const AMADARE_VOL = 0.016, AMADARE_WAIT = 30e3, AMADARE_RATE = 0.5;   // drops per second, on average, at the eave
  function amadarePlan(o, startedAt, now, rnd) {
    if (!o.on || o.weather !== 'rain' || !underEave(o.room) || now - startedAt < AMADARE_WAIT) return [];
    const near = o.room === 'veranda', rate = AMADARE_RATE * (near ? 1 : 0.6), vol = AMADARE_VOL * (near ? 1 : 0.5);
    const out = [];
    for (let i = 0; i < 10; i++) if (rnd() < rate / 2) out.push({ at: +(i / 2 + rnd() / 2).toFixed(3), f: Math.round(700 + 600 * rnd()), vol: +(vol * (0.6 + 0.4 * rnd())).toFixed(4) });
    return out;
  }
  // the drops for the next 5 s tick: [{ at: seconds from now, f: pitch, vol }]
  function shizukuPlan(o, startedAt, now, rnd) {
    if (!o.on || now - startedAt < SHIZUKU_WAIT) return [];
    const rate = shizukuRate(o);
    if (!rate) return [];
    const spell = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(2 * Math.PI * now / SHIZUKU_SPELL));   // たえだえ
    const vol = SHIZUKU_VOL * (o.room === 'veranda' ? 1 : 0.5) * (0.5 + 0.5 * clamp(o.yane));
    const out = [];
    for (let i = 0; i < 10; i++) if (rnd() < rate * spell / 2) out.push({ at: +(i / 2 + rnd() / 2).toFixed(3), f: Math.round(1300 + 900 * rnd()), vol: +(vol * (0.6 + 0.4 * rnd())).toFixed(4) });
    return out;
  }
  // 懸樋の雫 (Claude, 2026-12-31): in the 懸樋 close-up the bamboo pipe drips into the stone 水鉢 — a round, low 'pochan',
  // nearly in time (a spring keeps an even flow) but never a metronome. In rain the pipe runs fuller and drips faster.
  // Only in that close-up, not in the first 5 s after the tap that starts the sound. Nothing is recorded.
  //   木の葉に埋もるる懸樋の雫ならでは、つゆおとなふものなし。 （『徒然草』第十一段）
  const KAKEHI_VOL = 0.022, KAKEHI_WAIT = 5e3, KAKEHI_GAP = 1.35;   // seconds between drops (assets/kakei.svg's drip)
  function kakehiPlan(o, startedAt, now, rnd) {
    if (!o.on || o.room !== 'kakei' || now - startedAt < KAKEHI_WAIT) return [];
    const gap = KAKEHI_GAP * (o.weather === 'rain' ? 0.6 : 1), out = [];
    for (let at = gap * rnd(); at < 5; at += gap * (0.85 + 0.3 * rnd()))
      out.push({ at: +at.toFixed(3), f: Math.round(560 + 220 * rnd()), vol: +(KAKEHI_VOL * (0.75 + 0.25 * rnd())).toFixed(4) });
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { MUSHI, mushiSeason, korogiCold, semiSeason, higurashiSeason, SEMI_VOL, SEMI_CLOUDY, SEMI_OPEN, SEMI_MAP, SEMI_DAY, HIGURASHI_VOL, kakehiPlan, KAKEHI_VOL, KAKEHI_WAIT, KAKEHI_GAP, mix, ZOUSUI, NAGI, KOGARASHI, zousuiOf, streamDist, OPEN_AIR, underEave, dawnBellDue, farVoices, farVoiceDue, VOICES, FAR_GAP, shizuriRate, shizuriDue, SHIZURI_GAP, SHIZURI_VOL, SHIZURI_ENGAWA, shizukuRate, shizukuPlan, SHIZUKU_VOL, SHIZUKU_WAIT, hazePlan, HAZE_VOL, HAZE_WAIT, HAZE_RATE, KAMA_VOL, amadarePlan, AMADARE_VOL, AMADARE_WAIT, AMADARE_RATE }; return; }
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
    return { gain: g, filter: f, buffer: src.buffer };
  }
  // 鈴虫: リーン — short pulsed tones, scheduled while audible (the 秋の虫 insects layer)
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
  // The autumn insects keep their own random stream, so adding them never shifts the seeded far-voice tests.
  let mushiSeed = (Date.now() % 2147483647) || 1;
  const mushiRnd = () => (mushiSeed = (mushiSeed * 48271) % 2147483647) / 2147483647;
  let mushiCold = 0;   // korogiCold(today), set by update()
  // 松虫: チン・チロリン — one clear note, a breath, then two quick ones, a voice now near, now far
  function matsumushiLayer() {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    function call() {
      if (!ctx || g.gain.value < 0.001) { setTimeout(call, 2000); return; }
      const t = ctx.currentTime + 0.05, f = 4700 + mushiRnd() * 400, out = ctx.createGain();
      out.gain.value = 0.35 + 0.65 * mushiRnd(); out.connect(g);
      const reps = 1 + Math.floor(mushiRnd() * 3);
      for (let r = 0; r < reps; r++) for (const [dt, len, a] of [[0, 0.06, 0.28], [0.2, 0.035, 0.22], [0.26, 0.05, 0.25]]) {
        const s = t + r * 0.55 + dt, o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.value = f * (dt ? 1.02 : 1);
        e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(a, s + 0.008); e.gain.exponentialRampToValueAtTime(0.001, s + len);
        o.connect(e).connect(out); o.start(s); o.stop(s + len + 0.02);
      }
      setTimeout(() => out.disconnect(), reps * 550 + 600);
      setTimeout(call, 1800 + mushiRnd() * 4200);
    }
    call();
    return { gain: g };
  }
  // 蟋蟀: リッ リッ リッ — a run of soft short chirps, lower than the 鈴虫, spaced wider as the nights get cold
  function korogiLayer() {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    function call() {
      if (!ctx || g.gain.value < 0.001) { setTimeout(call, 2000); return; }
      const t = ctx.currentTime + 0.05, f = 3500 + mushiRnd() * 400, gap = 0.16 + 0.22 * mushiCold;
      const n = 5 + Math.floor(mushiRnd() * 8), out = ctx.createGain(); out.gain.value = 0.4 + 0.6 * mushiRnd(); out.connect(g);
      for (let k = 0; k < n; k++) {
        const s = t + k * gap, o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.value = f;
        e.gain.setValueAtTime(0, s);
        for (let q = 0; q < 3; q++) { e.gain.linearRampToValueAtTime(0.22, s + q * 0.018 + 0.006); e.gain.linearRampToValueAtTime(0, s + q * 0.018 + 0.015); }
        o.connect(e).connect(out); o.start(s); o.stop(s + 0.07);
      }
      setTimeout(() => out.disconnect(), n * gap * 1000 + 500);
      setTimeout(call, n * gap * 1000 + 1200 + mushiRnd() * 3000);
    }
    call();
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
  // 蝉時雨: band-limited noise around 4–5 kHz with two slow swells out of step, so the chorus rises and ebbs like
  // a passing shower (時雨) instead of standing still. It reuses the rain layer's noise (a different band of it; the two are
  // never heard together, there are no cicadas in rain) rather than drawing another 4 s of Math.random, so the seeded
  // far-voice tests hear the same nights as before. Started with start() and no offset, and no 0.025–0.08 AudioParam
  // value, so ambient-shizuri.py does not mistake it for a しずり (it listens for start(t, offset) and those volumes).
  function semiLayer(buffer) {
    const src = ctx.createBufferSource(); src.buffer = buffer || noiseBuffer(); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4600; f.Q.value = 3;
    const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 3200; f2.Q.value = 6; f2.gain.value = 6;
    const swell = ctx.createGain(); swell.gain.value = 0.7;
    for (const [hz, depth] of [[0.09, 0.2], [0.19, 0.1]]) {
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = hz; lg.gain.value = depth;
      l.connect(lg).connect(swell.gain); l.start();
    }
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(f2).connect(swell).connect(g).connect(master); src.start();
    return { gain: g };
  }
  // ひぐらし: カナカナカナ… — a run of short bright pulses, quick at first and slowing and fading, from here or there
  function higurashiLayer() {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    function call() {
      if (!ctx || g.gain.value < 0.001) { setTimeout(call, 3000); return; }
      const t = ctx.currentTime + 0.05, n = 10 + Math.floor(Math.random() * 12), base = 4300 + Math.random() * 500;
      const out = ctx.createGain(); out.gain.value = 0.4 + 0.6 * Math.random(); out.connect(g);
      let s = t;
      for (let k = 0; k < n; k++) {
        const o = ctx.createOscillator(), e = ctx.createGain(), fade = 1 - k / (n + 4), f0 = base * (1 - 0.004 * k);
        o.frequency.setValueAtTime(f0 * 1.06, s); o.frequency.exponentialRampToValueAtTime(f0, s + 0.05);
        e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(0.3 * fade, s + 0.012); e.gain.exponentialRampToValueAtTime(0.001, s + 0.09);
        o.connect(e).connect(out); o.start(s); o.stop(s + 0.1);
        s += 0.11 + 0.006 * k;
      }
      setTimeout(() => out.disconnect(), (s - t) * 1000 + 500);
      setTimeout(call, 4000 + Math.random() * 7000);
    }
    call();
    return { gain: g };
  }
  function setLevel(layer, v) { layer.gain.gain.setTargetAtTime(v, ctx.currentTime, 2); }

  // the same snow you see on the mountain print (map-light.js), so the sound never runs ahead of the picture
  function snowNow(g) {
    const ML = window.SanjoMapLight;
    if (!g || !ML || !ML.yuki || !ML.matsu) return { lying: 0, matsu: 0, yane: 0, sunny: false, snowing: false };
    let prev = null;
    try { prev = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind; } catch (e) {}
    return { lying: ML.yuki(g, prev).lying, matsu: ML.matsu(g, prev), yane: ML.yane ? ML.yane(g, prev) : 0, sunny: g.weather.kind === 'clear' && g.sun.alt > 2, snowing: g.weather.kind === 'snow' };
  }
  // the same morning frost you see on the mountain print (map-light.js frost, the open ground, not the longer shade)
  function frostNow(g) {
    const ML = window.SanjoMapLight;
    if (!g || !ML || !ML.frost) return 0;
    let prev = null;
    try { prev = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind; } catch (e) {}
    try { return ML.frost(g, prev); } catch (e) { return 0; }
  }
  // the same high, cloudy stream you see in the 溪边 close-up (map-light.js: rain, or amaato().nigori; never over lying snow)
  function zousuiNow(g) {
    const ML = window.SanjoMapLight;
    if (!g || !ML || !ML.amaato || !ML.kumori || !ML.yuki) return 0;
    let prev = null;
    try { prev = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind; } catch (e) {}
    try { return zousuiOf(ML, g, prev); } catch (e) { return 0; }
  }
  // the same fire you see in the 炉端 close-up (map-light.js rohi), so the sound never runs ahead of the picture
  function fireNow(g) {
    const ML = window.SanjoMapLight, MM = window.SanjoMountainModel;
    if (!g || !ML || !ML.rohi || !MM) return 0;
    try { return ML.rohi(g, MM.cast(s, g)).fire; } catch (e) { return 0; }
  }
  function target() {
    const g = typeof garden === 'function' ? garden() : null;
    if (!g) return {};
    mushiCold = korogiCold(g.date);
    const st = document.querySelector('main > svg'), mv = document.getElementById('mountainView');
    const vb = mv && !mv.closest('[hidden]') && (mv.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    return mix({
      period: g.period, month: +g.date.slice(5, 7), date: g.date, weather: g.weather.kind,
      room: window.SanjoMountain ? window.SanjoMountain.indoor() : null,
      view: vb && vb.length === 4 && vb.every(Number.isFinite) ? vb : null,
      legacyScene: (st && st.dataset.scene) || 'veranda',
      snow: snowNow(g).lying,
      fire: fireNow(g),
      zousui: zousuiNow(g),
      frost: frostNow(g),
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
  // the far voices: plain oscillators through a low-pass (distance) and a faint 山彦 echo
  let farOut = null, lastFar = 0;
  function farBus() {
    if (farOut) return farOut;
    const lp = ctx.createBiquadFilter(), dl = ctx.createDelay(1), fb = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3400; dl.delayTime.value = 0.42; fb.gain.value = 0.22;
    lp.connect(master); lp.connect(dl); dl.connect(fb).connect(dl); fb.connect(master);
    return (farOut = lp);
  }
  function note(out, t, f0, f1, dur, a = 1, vib = 0) {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + Math.min(.04, dur / 4));
    e.gain.setValueAtTime(a, t + dur * .7); e.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(e).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function farVoice(name, vol) {
    if (!ctx || !VOICES[name]) return;
    const out = ctx.createGain(); out.gain.value = vol; out.connect(farBus());
    const t = ctx.currentTime + 0.05;
    if (name === 'uguisu') {                       // ホーー … ホケキョ
      note(out, t, 1250, 1350, 1.1, .7);
      note(out, t + 1.35, 2500, 2300, .12); note(out, t + 1.52, 2100, 1900, .12); note(out, t + 1.7, 3300, 2400, .32);
    } else if (name === 'hototogisu') {            // キョッ キョ キョキョキョ
      [[0, .13], [.2, .1], [.42, .09], [.55, .09], [.68, .22]].forEach(([d, l], i) => note(out, t + d, 2300 - i * 60, 1750, l));
    } else if (name === 'shika') {                 // ピィーーョ, twice, far away
      for (const d of [0, 2.6]) { note(out, t + d, 950, 1500, .45, .8, 0); note(out, t + d + .45, 1500, 720, 1.1, .8, 18); }
    } else if (name === 'chidori') {               // ピォ ピォ ピォ
      for (const d of [0, .34, .68]) note(out, t + d, 2900, 2200, .16, .8);
    } else if (name === 'sasanaki') {              // チャッ … チャッ チャッ, short dry ticks, unevenly spaced
      for (const d of [0, .55, .9, 1.6]) if (d < 1.5 || Math.random() < .5) note(out, t + d, 3300, 2500, .045, .9);
    } else if (name === 'fukurou') {               // ホーッ  ホー … ゴロッ ホー ホー: round low hoots, the pure tone is the point
      note(out, t, 431, 405, .32, .9); note(out, t + .75, 455, 415, .55, .8);
      note(out, t + 2.1, 370, 355, .1, .6); note(out, t + 2.24, 395, 380, .12, .7);
      note(out, t + 2.45, 450, 410, .5, .9); note(out, t + 3.25, 440, 400, .45, .75);
    }
    setTimeout(() => out.disconnect(), 8000);
  }
  function maybeFar(t) {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    const due = farVoiceDue({ on, date: g.date, period: g.period, weather: g.weather.kind, indoor: t.indoor }, lastFar, Date.now(), Math.random());
    if (due) { lastFar = Date.now(); farVoice(due.name, due.vol); }
  }
  // しずり: a short rustle through the needles, then the soft thump of the load landing in snow, then a little powder
  let lastShizuri = 0, snowBuf = null;
  function burst(out, t, type, freq, q, dur, a) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain();
    src.buffer = snowBuf || (snowBuf = noiseBuffer()); f.type = type; f.frequency.value = freq; f.Q.value = q;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + Math.min(.03, dur / 5)); e.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(e).connect(out); src.start(t, Math.random() * 3); src.stop(t + dur + .05);
  }
  function shizuri(vol) {
    if (!ctx) return;
    const out = ctx.createGain(); out.gain.value = vol; out.connect(master);
    const t = ctx.currentTime + 0.05;
    burst(out, t, 'bandpass', 2400, 0.8, .35, .35);          // サワ… the bough gives
    burst(out, t + .28, 'lowpass', 320, 0.9, .55, 1);        // ドサ  it lands in the snow below
    burst(out, t + .4, 'highpass', 3500, 0.5, .9, .12);      // サラサラ fine powder after
    setTimeout(() => out.disconnect(), 3000);
  }
  function maybeShizuri(t) {
    let g; try { g = garden(); } catch (e) { return; }
    const sn = snowNow(g);
    const room = window.SanjoMountain ? window.SanjoMountain.indoor() : null;
    const due = shizuriDue({ on, matsu: sn.matsu, sunny: sn.sunny, snowing: sn.snowing, indoor: t.indoor, pine: t.pine, room }, lastShizuri, Date.now(), Math.random());
    if (due) { lastShizuri = Date.now(); shizuri(due.vol); }
  }
  // 玉水: one drop — a tiny click, then the short rising 'plink' of the bubble it makes below
  let started = 0;
  function drop(when, f, vol) {
    const out = ctx.createGain(); out.gain.value = vol; out.connect(master);
    burst(out, when, 'lowpass', 1500, 0.7, .03, .5);
    note(out, when + .005, f, f * 1.6, .07, 1);
    setTimeout(() => out.disconnect(), (when - ctx.currentTime) * 1000 + 600);
  }
  function maybeShizuku() {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    const sn = snowNow(g), room = window.SanjoMountain ? window.SanjoMountain.indoor() : null;
    const plan = shizukuPlan({ on, room, yane: sn.yane, sunny: sn.sunny, sunAlt: g.sun.alt }, started, Date.now(), Math.random);
    const t0 = ctx.currentTime + 0.05;
    for (const d of plan) drop(t0 + d.at, d.f, d.vol);
  }
  function maybeAmadare() {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    const room = window.SanjoMountain ? window.SanjoMountain.indoor() : null;
    const plan = amadarePlan({ on, room, weather: g.weather.kind }, started, Date.now(), Math.random);
    const t0 = ctx.currentTime + 0.05;
    for (const d of plan) drop(t0 + d.at, d.f, d.vol);
  }
  function maybeKakehi() {
    let g; try { g = garden(); } catch (e) { return; }
    if (!g) return;
    const room = window.SanjoMountain ? window.SanjoMountain.indoor() : null;
    const plan = kakehiPlan({ on, room, weather: g.weather.kind }, started, Date.now(), Math.random);
    const t0 = ctx.currentTime + 0.05;
    for (const d of plan) drop(t0 + d.at, d.f, d.vol);
  }
  // はぜ: one pop — a very short bright click with a little woody body under it
  function pop(when, f, vol) {
    const out = ctx.createGain(); out.gain.value = vol; out.connect(master);
    burst(out, when, 'bandpass', f, 1.2, .025, 1);
    burst(out, when + .004, 'lowpass', 700, 0.8, .05, .4);
    setTimeout(() => out.disconnect(), (when - ctx.currentTime) * 1000 + 500);
  }
  function maybeHaze() {
    let g; try { g = garden(); } catch (e) { return; }
    const room = window.SanjoMountain ? window.SanjoMountain.indoor() : null;
    const plan = hazePlan({ on, room, fire: fireNow(g) }, started, Date.now(), Math.random);
    const t0 = ctx.currentTime + 0.05;
    for (const p of plan) pop(t0 + p.at, p.f, p.vol);
  }
  // A short pair of filtered strokes, using the existing ambience switch.
  let lastPaper=0;
  function paperSound(){
    const now=Date.now();
    if(!on||document.hidden||!ctx||ctx.state!=='running'||now-Math.max(lastPaper,started)<18000||
       window.SanjoMountain?.indoor()!=='study'||document.querySelector('main > svg')?.dataset.scene!=='study')return;
    const actor=document.querySelector('#bro[data-attention="work"],#tada[data-attention="work"]');
    if(!actor||actor.style.opacity!=='1'||Math.random()>.36)return;
    const reading=actor.dataset.action==='read', t=ctx.currentTime+.02;
    const out=ctx.createGain();
    out.gain.value=reading?.035:.026;
    out.connect(master);
    burst(out,t,'bandpass',reading?1800:3200,.65,reading?.38:.16,.8);
    burst(out,t+(reading?.21:.24),'bandpass',reading?950:2500,.8,.24,.6);
    lastPaper=now;
    setTimeout(()=>out.disconnect(),1100);
  }
  function update() {
    if (!ctx) return;
    const t = target();
    for (const k in layers) setLevel(layers[k], on ? (t[k] || 0) : 0);
    if (on) { paperSound(); maybeBell(); maybeFar(t); maybeShizuri(t); maybeShizuku(); maybeAmadare(); maybeHaze(); maybeKakehi(); }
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
        kama: noiseLayer('bandpass', 620, 1.6),
      };
      layers.semi = semiLayer(layers.rain.buffer);
      layers.higurashi = higurashiLayer();
      layers.matsumushi = matsumushiLayer();
      layers.korogi = korogiLayer();
      lastFar = lastShizuri = started = Date.now();   // not on the tap that starts the sound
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
  window.SanjoAmbient = { target, mix, get on() { return on; }, bell: () => ctx && bell(), dawnBell: () => ctx && bell(0.11), farVoice: (n, v = 0.06) => ctx && farVoice(n, v), shizuri: (v = SHIZURI_VOL) => ctx && shizuri(v), drop: (f = 1700, v = SHIZUKU_VOL) => ctx && drop(ctx.currentTime + 0.05, f, v) };
})();
