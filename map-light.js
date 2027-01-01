// 山居図の天と灯 (Claude): brings the real sky onto GPT's mountain map.
// A woodblock 一文字ぼかし sky that follows Env light, the real sun and moon (with phase),
// a graded night instead of a flat sheet, lamp light in the rooms after dark, rain and snow,
// and slim gold すやり霞 to tie the map to the 絵巻 page. Presentation only; no save writes.
(() => {
  // ---- pure parts (tested in tests/map-night.test.js) ----
  const clamp = v => Math.max(0, Math.min(1, v));
  // 月明かり: how much the moon lights the land. A full moon high in a clear sky ≈ 1.
  function moonlight(g) {
    if (!g || g.moon.alt <= 0 || g.weather.kind === 'rain' || g.weather.kind === 'snow') return 0;
    const height = clamp(Math.sin(g.moon.alt * Math.PI / 180) / Math.sin(35 * Math.PI / 180));
    const k = g.moon.illum * g.moon.illum * height; // a half moon gives far less than half the light of a full one
    return +(k * (g.weather.kind === 'cloudy' ? .35 : 1)).toFixed(3);
  }
  // 灯: lamp oil (荏胡麻油) was dear, so a room is lit only while someone is in it and awake.
  // After they lie down every lamp goes out except the 常灯明 before the buddha in the 小佛堂.
  // The 炉端 is lit by its own fire, not by oil: it glows only while someone sits there awake (robata below).
  const LAMP = { veranda: .85, study: .85, bedroom: .45, shrine: .5, robata: .6 };
  function lampPlan(dark, cast, sleeping) {
    const out = { veranda: 0, study: 0, bedroom: 0, robata: 0, shrine: +(dark * LAMP.shrine).toFixed(3) };
    if (dark <= 0) return out;
    for (const p of cast || []) {
      if (p.away || !(p.zone in out) || p.zone === 'shrine') continue;
      if (sleeping || p.pose === 'sleep') continue; // one may still sit up after the other has lain down
      out[p.zone] = +(dark * LAMP[p.zone]).toFixed(3);
    }
    if (!sleeping && out.veranda && !out.study) out.study = +(dark * .2).toFixed(3); // the room behind the open veranda
    return out;
  }
  // stars only in a clear, dark sky, washed out by the moon
  const starAlpha = (g, dark, ml) => g.weather.kind === 'clear' ? +(clamp(dark) ** 2 * (1 - .85 * ml)).toFixed(3) : 0;
  // 寝所の灯台 in the close-up follows the same plan as the map: lit (0..1) only while the bedroom lamp is lit there.
  // By day, at dawn, and after everyone has lain down the wick is dark.
  const roomLamp = (plan, room) => +clamp((plan?.[room] || 0) / LAMP[room]).toFixed(3);
  // 障子の日差し: the shoji in the study and bedroom close-ups face south (the same way the map looks, the sun crossing
  // its top). Deep 草庵 eaves keep the high summer sun off the paper; the low winter sun lights the whole shoji and its
  // warmth reaches far onto the tatami. Heights in metres: sill, window top, eave edge, eave overhang beyond the wall.
  const SHOJI = { sill: .32, top: 2.4, eave: 2.9, over: 1.2, depth: 3 };
  function shojiSun(g) {
    const none = { k: 0, lit: 0, line: SHOJI.top, near: 0, far: 0, slant: 0 };
    if (!g || g.weather.kind !== 'clear' || g.sun.alt <= 2) return none;
    const off = (g.sun.az - 180) * Math.PI / 180, cosd = Math.cos(off);
    if (cosd < .2) return none; // the sun is round the side of the house
    const tanP = Math.tan(g.sun.alt * Math.PI / 180) / cosd; // profile angle in the plane across the wall
    const line = Math.min(SHOJI.top, SHOJI.eave - SHOJI.over * tanP); // where the eave's shadow falls on the shoji
    const lit = clamp((line - SHOJI.sill) / (SHOJI.top - SHOJI.sill));
    if (lit <= 0) return none;
    const k = +(clamp((g.sun.alt - 2) / 8) * clamp((cosd - .2) / .4) * Math.cos(g.sun.alt * Math.PI / 180) ** .5).toFixed(3);
    return { k, lit: +lit.toFixed(3), line: +line.toFixed(3), near: +Math.min(SHOJI.depth, SHOJI.sill / tanP).toFixed(3),
      far: +Math.min(SHOJI.depth, line / tanP).toFixed(3), slant: +Math.tan(off).toFixed(3) };
  }
  // 障子を開けて (Claude, 2026-12-17): when study-bay.js slides the left panel open (the gap, window x 0–GAP), the sun no
  // longer comes through paper there. Below the blind (簾) it is the full sun: a sharp-edged patch on the tatami, brighter
  // than the paper's glow beside it. What passes the blind lands deeper in, dimmed and striped by the slats. Same profile
  // angle as shojiSun; the blind's hem (bay frame top + drop, stage px) is turned into a height on the wall in metres.
  const SUKIMA = { gap: 118, top: 26, bottom: 255, floor: 290, sudare: .3 };
  function sukima(g, bay) {
    const sh = shojiSun(g), none = { k: 0, near: 0, clear: 0, far: 0, slant: 0, hem: SHOJI.top };
    if (!bay || !bay.open || !sh.k) return none;
    const off = (g.sun.az - 180) * Math.PI / 180, tanP = Math.tan(g.sun.alt * Math.PI / 180) / Math.cos(off);
    const px = (SUKIMA.floor - SUKIMA.bottom) / SHOJI.sill;
    const hem = Math.max(SHOJI.sill, SHOJI.sill + (SUKIMA.bottom - (SUKIMA.top + (bay.drop || 0))) / px);
    const clear = Math.min(SHOJI.depth, Math.min(sh.line, hem) / tanP);
    return { k: sh.k, near: sh.near, clear: +Math.max(sh.near, clear).toFixed(3), far: +Math.max(sh.near, clear, sh.far).toFixed(3),
      slant: sh.slant, hem: +hem.toFixed(3) };
  }
  // 縁側の日だまり: the veranda close-up looks out over the south garden, its far edge (y 320 in veranda.svg) the outer
  // edge of the boards. The eave stands about 2.4 m above the boards and reaches 0.6 m past that edge; the veranda is
  // half a ken (0.9 m) deep. The eave's shadow falls `eave / tanP − over` in from the outer edge, so the low winter sun
  // fills the whole veranda (日向ぼっこ), at the equinoxes it just fills it at noon, by May only the outer third is lit and
  // at midsummer the veranda lies in shade all day. Same sun gating as the shoji.
  const ENGAWA = { eave: 2.4, over: .6, depth: .9 };
  function engawaSun(g) {
    const none = { k: 0, lit: 0, edge: 0, slant: 0 };
    if (!g || g.weather.kind !== 'clear' || g.sun.alt <= 2) return none;
    const off = (g.sun.az - 180) * Math.PI / 180, cosd = Math.cos(off);
    if (cosd < .2) return none;
    const tanP = Math.tan(g.sun.alt * Math.PI / 180) / cosd;
    const edge = ENGAWA.eave / tanP - ENGAWA.over, lit = clamp(edge / ENGAWA.depth);
    if (lit <= 0) return none;
    const k = +(clamp((g.sun.alt - 2) / 8) * clamp((cosd - .2) / .4) * Math.cos(g.sun.alt * Math.PI / 180) ** .5).toFixed(3);
    return { k, lit: +lit.toFixed(3), edge: +edge.toFixed(3), slant: +Math.tan(off).toFixed(3) };
  }
  // 夏の照り返し: from the veranda the south garden is always in the sun on a clear day, but how hard it glares depends on
  // how high the sun stands: at a midsummer noon (≈78°) the gravel is white with light while the boards lie in the eave's
  // shade, the coolness of 檐下; at the winter solstice (≈32°) the garden is only softly lit and the veranda itself is in
  // the sun. glare ∝ sin²(alt), faded in over the first 15° and when the sun stands round the back of the house (early
  // and late on a summer day the house shades the near garden). shade darkens the part of the boards the sun does not
  // reach, in step with the glare outside. Clear skies only, like the rest.
  function teriKaeshi(g) {
    if (!g || g.weather.kind !== 'clear' || g.sun.alt <= 5) return { glare: 0, shade: 0 };
    const cosd = Math.cos((g.sun.az - 180) * Math.PI / 180), s = Math.sin(g.sun.alt * Math.PI / 180);
    const glare = s * s * clamp((g.sun.alt - 5) / 15) * clamp((cosd + .5) / .7);
    return { glare: +glare.toFixed(3), shade: +(glare * (1 - engawaSun(g).lit)).toFixed(3) };
  }
  // 曇り・雨の廊下: on a grey day the garden seen from the veranda has no sun on it, so it should read duller than the
  // clear-day garden, not the same: a soft grey veil (dull), faded in with daylight (at night the dark already does it),
  // half strength under plain cloud, full in rain. In rain the wind blows drops in under the eave and the outer edge of the
  // boards darkens, wet (濡れ縁), by day and by night: along the far edge and down the open, slanting side end (Claude, 2026-12-28). (The veil is painted plain, not multiplied: inside the garden mask
  // the group is isolated, so a blend mode would only see the veil itself.) Snow is left alone: its own white must not be greyed.
  // Held full while the sun is above 4° and faded out between 4° and −2°, like kumoriShoji: the old 10°→−2° fade lifted
  // the veil faster than the daylight left, so a rainy veranda grew brighter just before sunset (and dipped after sunrise).
  function kumori(g) {
    const kind = g && g.weather.kind;
    if (kind !== 'cloudy' && kind !== 'rain') return { dull: 0, wet: 0 };
    const day = clamp((g.sun.alt + 2) / 6);
    return { dull: +((kind === 'rain' ? 1 : .6) * day).toFixed(3), wet: kind === 'rain' ? 1 : 0 };
  }
  // 雨落ち (Claude, 2026-12-28): the eave reaches 0.6 m past the boards (ENGAWA.over), so in rain the water running off it
  // falls in one line on the ground beyond the veranda — the line the 雨垂れ of ambient.js is heard on, and the one
  // the brothers watch ("先ほどから同じ所に落ちておりますね"). A faint, soft dark strip of wet earth just past the outer edge
  // (y 310) and down past the open, slanting side, with a row of small pits where the drops land, thicker toward the
  // viewer. Garden ground only (csGarden): never on the boards, the shoji or the post. Rain only, day and night, like .cs-wet.
  const AMAOCHI = { front: [196, 300, 494], side: [[494, 300], [584, 446]], w: [3, 9], pit: 11 };
  function amaochi() {
    const A = AMAOCHI, [x0, y, x1] = A.front, [[sx0, sy0], [sx1, sy1]] = A.side, [w0, w1] = A.w;
    const len = Math.hypot(sx1 - sx0, sy1 - sy0), nx = (sy1 - sy0) / len, ny = -(sx1 - sx0) / len; // outward normal
    const f = n => n.toFixed(1);
    const strip = `M${x0} ${y - w0 / 2}H${sx0 + w0 / 2}L${f(sx1 + nx * w1 / 2)} ${f(sy1 + ny * w1 / 2)}` +
      `L${f(sx1 - nx * w1 / 2)} ${f(sy1 - ny * w1 / 2)}L${sx0 - w0 / 2} ${y + w0 / 2}H${x0}Z`;
    const pits = [];
    for (let x = x0 + A.pit / 2; x < x1 - 4; x += A.pit) pits.push([+x.toFixed(1), y, 1.8, .6]);
    const n = Math.floor(len / A.pit);
    for (let i = 1; i <= n; i++) {
      const t = i / n, k = 1 + 1.6 * t;
      pits.push([+(sx0 + (sx1 - sx0) * t).toFixed(1), +(sy0 + (sy1 - sy0) * t).toFixed(1), +(1.8 * k).toFixed(2), +(.6 * k).toFixed(2)]);
    }
    return { strip, pits };
  }
  // 曇り・雨の障子 (Claude, 2026-12-27): the closed shoji of the study and the bedroom on a grey day. Without the sun the
  // paper no longer glows warm; it turns a flat, cool grey-white and the room behind it dims a little, so a rainy morning
  // in the study is not the same picture as a clear one with the sun just off the paper (rain and snow are not drawn on
  // the shoji, see scene-live.js). Rain full, plain cloud .6, falling snow .5 (its own light off the snow keeps the room
  // brighter). Never with direct sun. Held full while the sun is above 4° and faded out between 4° and −2°, where the
  // dark of night takes over (lamps light only below −2°, so they are never greyed). A slower fade (the old 10°→−2°)
  // lifted the grey faster than the daylight left: a rainy room grew brighter for half an hour before sunset (and dipped
  // after sunrise); tests/kumori-shoji.py checks the room only darkens towards evening.
  // 曇り・雨の窓景 (Claude, 2026-12-28): the 炉端 and 小佛堂 lattice windows showed the same bright green hills on a grey
  // day as on a clear one (only the sky behind them greyed). The hills between the bars now take the veranda garden's veil
  // at the same strength and timing (.4 × kumori().dull: rain full, cloud .6, faded out between 4° and −2°), never over
  // lying snow (its white is the yuki layer just under this one).
  function madoKumori(g, yk) {
    return +(.4 * kumori(g).dull * (1 - (yk ? yk.lying : 0))).toFixed(3);
  }
  function kumoriShoji(g) {
    const kind = g && g.weather.kind, w = { cloudy: .6, rain: 1, snow: .5 }[kind];
    if (!w) return 0;
    return +(w * clamp((g.sun.alt + 2) / 6)).toFixed(3);
  }
  // 月白（つきしろ）: before a bright moon rises the sky low in the east pales, the first sign while one lies on the
  // veranda waiting (十九夜の寝待月). Grows from about 8° below the horizon, peaks as the moon reaches it, and gives way
  // to the moon itself a few degrees up. Clear skies only; through thin cloud just a little; never by day or in rain.
  function tsukishiro(g, dark) {
    if (!g || g.weather.kind === 'rain' || g.weather.kind === 'snow' || g.moon.illum < .5) return 0;
    const a = g.moon.alt, rise = a < -8 || a > 8 ? 0 : a < -1 ? (a + 8) / 7 : a <= 2 ? 1 : (8 - a) / 6;
    const k = rise * clamp((g.moon.illum - .5) / .4) * clamp(dark) * (g.weather.kind === 'cloudy' ? .3 : 1);
    return +k.toFixed(3);
  }
  // 霜の朝: on a clear winter morning the ground of the mountain is white with frost until the sun is up and warms it.
  // Season (this hillside above Kamakura): first frost about late November, hardest from mid-December to mid-February,
  // last frost about the 春分. Needs a clear sky now; after a cloudy day the night was half blanketed, after rain or
  // snow the ground is wet or already white, so none. Forms in the small hours, gone once the sun is about 20° up.
  function frostSeason(date) {
    const [, m, d] = date.split('-').map(Number), x = m >= 11 ? (m - 11) * 30 + d : (m + 1) * 30 + d; // Nov 1 = 1
    if (x < 50) return clamp((x - 20) / 30);             // Nov 20 → Dec 20
    if (x <= 110) return 1;                             // to about Feb 20
    return clamp((140 - x) / 30);                       // gone by about Mar 20
  }
  // end: the sun's altitude by which it has gone (20°). 日陰の霜 (Claude, 2026-12-30): in the shade it lasts longer (SHIMO_KAGE).
  function frost(g, prev, end = 20) {
    if (!g || g.weather.kind !== 'clear' || prev === 'rain' || prev === 'snow') return 0;
    if (g.minutes < 120 || g.minutes >= 720) return 0;  // from the small hours, mornings only
    const t = g.sun.alt <= 4 ? 1 : clamp((end - g.sun.alt) / (end - 4));
    return +(frostSeason(g.date) * t * (prev === 'cloudy' ? .5 : 1)).toFixed(3);
  }
  // 懸樋の冬 (Claude, 2026-12-31): on a hard winter morning the 水鉢 by the 懸樋 skins over with thin ice (薄氷), except
  // where the drip keeps falling (KAKEI.hole), and on the coldest of them a few short icicles hang under the bamboo just
  // above its mouth (the mouth itself keeps running). The ice needs more cold than frost: only in the heart of the frost
  // season (frostSeason ≥ .4), from the small hours, and it lasts longer, until the sun is about KAKEI.kooriEnd° up —
  // about noon at midwinter (Kamakura's noon sun is 31° at the solstice). Clear now is coldest; after a grey or wet day the
  // night was blanketed (half); under cloud or snow now, less. Never in rain, never in the afternoon. Icicles only on
  // about one morning in four (by the date) and only while the ice is more than half.
  const KAKEI = { hole: [435, 330, 11, 2.6], kooriEnd: 32, tsuki: [12, 66], tsukiOp: .85 };
  function koori(g, prev) {
    if (!g || g.weather.kind === 'rain' || g.minutes < 120 || g.minutes >= 720) return 0;
    const s = clamp((frostSeason(g.date) - .4) / .6);
    if (!s) return 0;
    const t = g.sun.alt <= 10 ? 1 : clamp((KAKEI.kooriEnd - g.sun.alt) / (KAKEI.kooriEnd - 10));
    const kind = g.weather.kind, sky = kind === 'clear' ? (prev === 'cloudy' || prev === 'rain' ? .5 : 1) : kind === 'snow' ? .6 : .25;
    return +(s * t * sky).toFixed(3);
  }
  function tsurara(g, prev) {
    const k = koori(g, prev);
    return g && dateHash(g.date) % 4 === 1 && k > .5 ? +clamp((k - .5) / .3).toFixed(3) : 0;
  }
  // 水鉢の月: on a clear night the moon shows in the 水鉢 — a small pale oval, trembling with the drip. Only while it stands
  // where one looking down into the basin would catch it (between KAKEI.tsuki°), bright enough (a thin crescent gives
  // little), and not on ice. dx: a little left or right with the moon's bearing (az 180 a little right of the middle, as skyPos, kept off the
  // art's own sky gleam on the left of the water, x 402–424).
  function suigetsu(g, prev, dark) {
    const none = { op: 0, rx: 0, dx: 0 };
    if (!g || g.weather.kind !== 'clear') return none;
    const a = g.moon.alt, [lo, hi] = KAKEI.tsuki, win = clamp((a - lo) / 6) * clamp((hi - a) / 6);
    const k = win * clamp((g.moon.illum - .15) / .5) * clamp(dark) * (1 - clamp(koori(g, prev) / .5));
    if (!k) return none;
    return { op: +(KAKEI.tsukiOp * k).toFixed(3), rx: +(2.2 + 2.6 * g.moon.illum).toFixed(1), dx: +(14 + 12 * Math.max(-1, Math.min(1, (g.moon.az - 180) / 90))).toFixed(1) };
  }
  // 雪明かり: snow lying in the south garden. On the day it snows the ground whitens through the morning; the day after
  // (clear or cloudy) it lies white until mid-morning, then melts away by night in the sun (by midnight under cloud) —
  // the low hills by Kamakura rarely keep snow a second day. Rain washes it off. By day the white garden throws light
  // back up under the eave onto the boards; at night the snow itself glows (雪明かり), faintly even with no moon, more
  // under a bright one. lying: how white the ground is; garden: the white of the garden as seen now; boards: light the
  // snow throws onto the veranda. A grey veil must never sit over it (see kumori); frost needs a bare ground, so none.
  // shiro (雪の夜の地面, Claude 2026-12-17): how white the ground itself is — lying snow, a little less under a grey sky —
  // whatever the light. The close-ups paint the snow with this under their night shade (#shade, multiplied), which already
  // does the dark; painting it with garden (which also falls with the light) darkened it twice, so on a snowy night the
  // stream and the path were barely whiter than bare grass, and at dusk (sun −2°) the white vanished for a moment.
  function yuki(g, prev) {
    const none = { lying: 0, garden: 0, boards: 0, shiro: 0 }, kind = g && g.weather.kind;
    if (!g || kind === 'rain') return none;
    const h = g.minutes / 60;
    let lying = 0;
    if (kind === 'snow') lying = prev === 'snow' ? 1 : .4 + .6 * clamp(h / 8);
    else if (prev === 'snow') lying = kind === 'clear' ? (h < 10 ? 1 : clamp(1 - (h - 10) / 12)) : (h < 12 ? 1 : clamp(1 - (h - 12) / 12));
    if (!lying) return none;
    const day = clamp((g.sun.alt + 2) / 12), dark = clamp((-g.sun.alt - 2) / 8);
    const night = kind === 'clear' ? .35 + .65 * moonlight(g) : .35;
    const garden = Math.max(lying * day * (kind === 'clear' ? 1 : .7), lying * dark * night);
    return { lying: +lying.toFixed(3), garden: +garden.toFixed(3), boards: +(lying * day * (kind === 'clear' ? 1 : .6)).toFixed(3), shiro: +(lying * (kind === 'clear' ? 1 : .7)).toFixed(3) };
  }
  // 雪の屋根: how white the roofs are. Snow settles on a cold roof a little before the ground whitens and, in sun, slides
  // and melts off the dark boards a little sooner; under cloud it lingers with the ground. Nothing without lying snow.
  function yane(g, prev) {
    const y = yuki(g, prev);
    if (!y.lying) return 0;
    const sunny = g.weather.kind === 'clear' && g.sun.alt > 2;
    return +clamp(sunny ? y.lying * 1.15 - .15 : Math.min(1, y.lying * 1.1)).toFixed(3);
  }
  // 軒の雫 (Claude, 2027-01-01): the day after snow, once the sun is high enough to warm the roof, the snow on the 小佛堂's
  // eave in the 懸樋 close-up melts and drips from the eave's lower edge — the same spell in which ambient.js plays the
  // 雪の玉水 under the eaves of the other rooms (shizukuRate: roof snow, clear, sun above 8°, fuller as it climbs to 25°).
  // The 懸樋 has no eave over the listener, so this is seen, not heard. Stops as the roof clears or the sun drops, never
  // while it snows or at night. NOKI: drip points on the eave's lower edge (0,116 → 106,146), the ground under each (the
  // 黄土 bank kkGround) and the seconds between drops, uneven (たえだえ).
  const NOKI = [[30, 124.5, 313, 3.3], [68, 135.2, 307.5, 2.6], [103, 144.6, 304, 4.1]];
  function nokiShizuku(g, prev) {
    if (!g || g.weather.kind !== 'clear' || g.sun.alt <= 2) return 0;
    const yn = yane(g, prev), warm = clamp((g.sun.alt - 8) / 17);
    return yn && warm ? +clamp(.35 + .65 * warm * clamp(yn * 2)).toFixed(3) : 0;
  }
  // 朝の湯気 (Claude, 2027-01-01): the 懸樋 is fed by a spring, and spring water keeps near its year-round warmth while
  // the air of a hard winter dawn is below freezing, so on such a morning thin steam (水烟) rises off the running water
  // and the 水鉢. Needs the cold of the frost season (frostSeason above .2) after a clear night; after a grey night half,
  // under cloud now a third; never after or in rain or snow (damp, milder air; the snow hides it anyway). Seen only once
  // there is light to catch it (from civil dawn, sun −6°), fullest in the low sun, gone by the time the sun is about
  // YUGE.end° up (mid-morning in midwinter). hole: wisps off the drip and the fall, which the ice never closes; basin:
  // wisps off the open water, which thin ice (koori) mostly stops. Seen, not heard.
  const YUGE = { end: 18, hole: [[431, 326, 7.5], [441, 324, 9]], basin: [[404, 327, 8.5], [463, 326, 8]] };
  function yuge(g, prev) {
    if (!g || g.minutes < 240 || g.minutes >= 720 || prev === 'rain' || prev === 'snow') return 0;
    const kind = g.weather.kind, sky = kind === 'clear' ? (prev === 'cloudy' ? .5 : 1) : kind === 'cloudy' ? .33 : 0;
    const s = clamp((frostSeason(g.date) - .2) / .6), light = clamp((g.sun.alt + 6) / 6);
    const t = g.sun.alt <= 4 ? 1 : clamp((YUGE.end - g.sun.alt) / (YUGE.end - 4));
    return +(s * sky * light * t).toFixed(3);
  }
  // 松の雪: snow on the pines of the mountain print. Needles catch snow only once it is falling in earnest, so on the
  // day it snows they whiten a little after the ground; once the sun is out the boughs warm, sway and drop their load,
  // so they clear sooner than the roofs; under cloud or at night the snow stays on them as long as on the ground.
  function matsu(g, prev) {
    const y = yuki(g, prev);
    if (!y.lying) return 0;
    if (g.weather.kind === 'snow') return +clamp((y.lying - .3) / .7).toFixed(3);
    const sunny = g.weather.kind === 'clear' && g.sun.alt > 2;
    return +clamp(sunny ? y.lying * 1.4 - .4 : y.lying).toFixed(3);
  }
  // 入り日・朝日の色: the sun on the map was always the same pale cream, even sitting on the ridge at dusk under a red sky.
  // Low down its light crosses far more air and comes through warm: cream from about 12° up, deepening to an orange-red
  // as it nears the ridge (shown down to 2°). In winter the sun never climbs past ≈31°, so a December afternoon turns
  // warm by half past three (冬の日の短さ). Disc and glow share the shift; returns [disc, glow] as #rrggbb.
  const HI = { high: [[255, 241, 192], [255, 243, 200]], low: [[246, 160, 92], [244, 176, 120]] };
  function hiIro(alt) {
    const t = clamp((12 - alt) / 10) ** 1.3, h = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    return HI.high.map((c, i) => h(c.map((v, j) => v + (HI.low[i][j] - v) * t)));
  }
  // 入り日の照り (Claude): the sky and the disc already turn warm as the sun drops, but the land under them stayed the
  // same midday green, so a December 15:40 with an orange sun on the ridge looked like noon. A low clear sun now lays a
  // thin warm wash over the whole map (land, houses and people, like the night layer): nothing above 12° (where the
  // disc too is still cream, hiIro), growing as the sun nears the ridge, gone again once it is 2° under it. Evening (入り日) is deeper and redder than morning
  // (朝日). Cloud, rain and snow have no direct sun, so no wash. The wash is strongest on the sun's side of the map.
  // Returns { op, color } (op 0–.22).
  const IRIHI = { am: ['#e6a487', .14], pm: ['#e39456', .22] };
  function irihi(g) {
    if (!g || g.weather.kind !== 'clear') return { op: 0, color: IRIHI.pm[0] };
    const ss = v => v * v * (3 - 2 * v), alt = g.sun.alt;
    const k = ss(clamp((12 - alt) / 8)) * ss(clamp((alt + 2) / 4));
    const [color, peak] = IRIHI[g.minutes < 720 ? 'am' : 'pm'];
    return { op: +(peak * k).toFixed(3), color };
  }
  // 入り日の日だまり (Claude): the sunlit band on the veranda boards, the lit shoji paper and the patch on the tatami in
  // the close-ups kept their noon cream while the map outside (irihi) and the disc (hiIro) already glowed orange, so a
  // December 15:30 on the veranda read like midday. They now take the same low-sun warmth: unchanged from 12° up,
  // deepening toward an apricot as the sun nears the ridge (the patches themselves fade out by 2°, shojiSun/engawaSun).
  // Morning light is only half as warm. Clear skies only (no sun patch otherwise). Returns { paper, floor, band, t }.
  const HIDAMARI = { paper: ['#fff1c9', '#ffcf9c'], floor: ['#ffe7ad', '#ffbf82'], band: ['#ffe3a3', '#ffb978'] };
  function hidamariIro(g) {
    const ss = v => v * v * (3 - 2 * v), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const t = !g || g.weather.kind !== 'clear' ? 0 : +(ss(clamp((12 - g.sun.alt) / 10)) * (g.minutes < 720 ? .5 : 1)).toFixed(3);
    const mix = ([a, b]) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
    return { paper: mix(HIDAMARI.paper), floor: mix(HIDAMARI.floor), band: mix(HIDAMARI.band), t };
  }
  // 空のうつろい: the sky band used to jump in one step at the period edges (dawn→morning and afternoon→dusk at 6°,
  // dawn/dusk→night at −6°, and its opacity at the same −6°), so a winter sunrise went from rose to blue in a minute.
  // Now it is graded by sun height: the dawn/dusk rose holds from −3° to 3°, fades into the day blue by 10° and into
  // the night indigo by −9° (each crossover still falls on the old ±6° threshold). Rain, snow and cloud keep the grey.
  // Returns [#rrggbb, top stop-opacity].
  const SKY = { // top colour of the ぼかし by time of day
    dawn: '#c98f74', morning: '#7f9db3', noon: '#6f93b0', afternoon: '#7f9db3', dusk: '#b66a4e', night: '#1d2a48',
  };
  function soraIro(g) {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ss = v => v * v * (3 - 2 * v);
    const mixc = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
    const alt = g.sun.alt, dark = clamp((-alt - 2) / 8), op = +(.55 + .25 * ss(clamp((dark - .3) / .4))).toFixed(2);
    if (g.weather.kind === 'rain' || g.weather.kind === 'snow' || g.weather.kind === 'cloudy') return ['#8d939a', op];
    const am = g.minutes < 720, edge = am ? SKY.dawn : SKY.dusk;
    const day = SKY[g.period === 'noon' ? 'noon' : am ? 'morning' : 'afternoon'];
    if (alt >= 3) return [mixc(edge, day, ss(clamp((alt - 3) / 7))), op];
    if (alt >= -3) return [edge, op];
    return [mixc(edge, SKY.night, ss(clamp((-3 - alt) / 6))), op];
  }
  // 遠山の暮色 (Claude): in the close-ups the sky behind the art already warms with the sun (Env light), but two things
  // stayed at noon. The horizon end of the sky held its cream until the sun was 6° under, then jumped to night in one
  // step; and in the veranda close-up the two ranges kept their day blue while the sky over them went rose, so the
  // ridge read as a cold cut-out at dusk. Now the horizon is graded by sun height like soraIro (cream from 8° up, a
  // warm 山際 from 2° to −3°, night by −9°; morning paler, no glow under cloud, rain or snow), and the ranges take a thin
  // multiplied tint: warm while the sun is low, turning to the violet of 暮山 once it is down, gone again by −10° where
  // the night shade takes over. Morning is 60 % as strong. Clear skies only. yamagiwa → #rrggbb, tooyama → { op, color }.
  const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
    return Math.round(x + (y - x) * k).toString(16).padStart(2, '0'); }).join('');
  const smooth = v => v * v * (3 - 2 * v);
  const YAMAGIWA = { day: '#f2dfb6', am: '#f1d1ba', pm: '#efbf98', night: '#3a4360' };
  function yamagiwa(g) {
    const alt = g.sun.alt, glow = g.weather.kind === 'clear';
    const edge = glow ? YAMAGIWA[g.minutes < 720 ? 'am' : 'pm'] : YAMAGIWA.day;
    if (alt >= 2) return mixHex(edge, YAMAGIWA.day, smooth(clamp((alt - 2) / 6)));
    if (alt >= -3) return edge;
    return mixHex(edge, YAMAGIWA.night, smooth(clamp((-3 - alt) / 6)));
  }
  const TOOYAMA = { am: ['#eccab8', '#b9b2d2'], pm: ['#e6ae94', '#a598c2'] };
  // 遠山の暮色 at the stream and on the pine path (Claude): the ranges of assets/stream.svg and assets/pines.svg, copied
  // from the art so the scenes themselves are never changed (tests/map-night.test.js checks they still match). far takes
  // the full tint, mid (the wooded ridge on the pine path) half; ground, gold 霞 and the pines in front stay untinted.
  const KASUMI = (x, y, w1, x2, w2) => `M${x}.0 ${y}H${x + w1}.0a13.0 13.0 0 0 1 0 26H${x}.0a13.0 13.0 0 0 1 0 -26ZM${x2}.0 ${y + 22}H${x2 + w2}.0a11.0 11.0 0 0 1 0 22H${x2}.0a11.0 11.0 0 0 1 0 -22Z`;
  // what stands on the veranda garden of assets/veranda.svg (art coordinates): its five pines and the camellia's leaves
  const ENGAWA_MATSU = ['translate(330 206) scale(0.55)', 'translate(520 212) scale(0.6)', 'translate(60 236) scale(0.8)', 'translate(255 240) scale(1.0)', 'translate(432 232) scale(0.82)'];
  const ENGAWA_TSUBAKI = ['translate(726 126) rotate(117)', 'translate(780 116) rotate(105)', 'translate(714 115) rotate(75)', 'translate(700 172) rotate(149)', 'translate(794 207) rotate(105)', 'translate(753 167) rotate(176)', 'translate(751 123) rotate(75)', 'translate(703 152) rotate(147)', 'translate(701 197) rotate(34)', 'translate(750 111) rotate(11)', 'translate(745 190) rotate(140)', 'translate(754 177) rotate(54)', 'translate(767 141) rotate(103)', 'translate(744 158) rotate(81)', 'translate(736 229) rotate(27)', 'translate(736 264) rotate(14)', 'translate(753 249) rotate(56)', 'translate(729 184) rotate(143)', 'translate(742 213) rotate(11)', 'translate(724 198) rotate(123)', 'translate(721 166) rotate(120)', 'translate(793 160) rotate(110)', 'translate(696 231) rotate(23)', 'translate(734 256) rotate(89)', 'translate(739 193) rotate(159)', 'translate(785 147) rotate(75)', 'translate(765 165) rotate(42)', 'translate(709 139) rotate(42)', 'translate(781 131) rotate(51)', 'translate(736 163) rotate(102)', 'translate(766 188) rotate(111)', 'translate(771 178) rotate(157)', 'translate(778 167) rotate(72)', 'translate(743 168) rotate(34)', 'translate(738 119) rotate(108)', 'translate(701 162) rotate(5)', 'translate(758 125) rotate(45)', 'translate(756 181) rotate(21)', 'translate(799 179) rotate(87)', 'translate(706 227) rotate(133)', 'translate(781 127) rotate(4)', 'translate(730 217) rotate(165)', 'translate(723 209) rotate(16)'];
  const YAMA_ART = {
    stream: { far: 'M0 190Q180 20 400 170T800 90V450H0Z', ground: 'M0 260Q200 150 400 240T800 200V450H0Z', water: 'M800 235Q440 200 520 300T0 420V450H800Z',
      kasumi: KASUMI(343, 112, 464, 491, 258), matsu: ['translate(70 290) scale(2.1) rotate(8)'] },
    pines: { far: 'M0 202Q136 91 331 166T800 96V450H0Z', mid: 'M0 240Q210 134 400 216T800 155V450H0Z', ground: 'M0 307Q168 215 384 260T800 224V450H0Z',
      kasumi: KASUMI(-17, 150, 384, 131, 188), matsu: ['translate(605 260) scale(1.4)', 'translate(490 230) scale(1.0)', 'translate(174 300) scale(2.3)', 'translate(746 250) scale(2.4)'] },
    // 懸樋の光 (Claude, 2026-12-31): the 懸樋 close-up (assets/kakei.svg) joins the stream and the pine path, so its far hills
    // take the dusk, its ground the low sun, the grey veil, frost, lying snow, 月白 and 雪明かり like theirs. Its ground is
    // two shapes (the 黄土 bank kkGround and the 緑青 slope kkSlope); water is only the 水鉢. No pines (its trees are
    // 点叶樹), so nothing is cut out for them. keep: black in the snow and frost mask, so the legs of the 閼伽棚 and the
    // stone of the 水鉢 do not whiten (only its rim does); snowy: what else holds snow and rime above the ground — the
    // shelf's board. yane (小佛堂の軒の雪, Claude, 2027-01-01): the eave of the 小佛堂 (kkDo, top edge 0,92 → 118,132) lies
    // above those layers' y 150, so it gets its own cap, a soft 胡粉 ridge along the top edge with a small lip at the corner,
    // as white as the map's roofs (yane()): on a cold roof before the ground, gone from the boards a little sooner in sun.
    kakei: { far: 'M0 182Q150 86 330 150T800 112V450H0Z',
      ground: 'M0 318Q190 284 372 312Q450 324 520 360Q600 404 800 396V450H0Z M286 450Q332 318 470 262Q600 206 800 150V450Z',
      water: 'M386 329a44 7.6 0 1 0 88 0a44 7.6 0 1 0 -88 0Z',
      kasumi: 'M-24.0 122H300.0a13.0 13.0 0 0 1 0 26H-24.0a13.0 13.0 0 0 1 0 -26ZM96.0 146H262.0a11.0 11.0 0 0 1 0 22H96.0a11.0 11.0 0 0 1 0 -22Z',
      matsu: [],
      keep: '<path d="M162 252V366M288 252V366M154 252V362M296 252V362M152 318H298" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/>' +
        '<path fill="#000" d="M364 338Q360 318 392 314Q430 308 470 314Q500 320 496 340Q496 366 476 378Q430 390 388 380Q366 370 364 338Z"/><ellipse cx="430" cy="327" rx="54" ry="11.5" fill="#fff"/>',
      snowy: '<path fill="#fff" d="M142 249L308 249L299 238L151 238Z"/>',
      yane: 'M-3 86.5C22 93 54 102.5 84 113.5Q104 121 117.5 127Q123.5 130.5 121.5 135Q119 138.5 114.5 134.5L112 133.5L0 94Z' }
  };
  // 入り日の水辺・松径 (Claude): the ground of the two outdoor close-ups (their ground path, the pines standing on it and
  // the stones) takes the same low-sun wash as the map and the veranda garden (irihi). The stream itself only a third:
  // deep 群青 multiplied by the full orange would turn to mud, and water keeps more of the sky's own colour.
  const NIWA_WATER = .3;
  // 曇り・雨の水辺・松径 (Claude, 2026-12-28): on a grey day the ground, the pines and the stones of the two outdoor
  // close-ups were the same sunlit green as on a clear one. They now take the veranda garden's veil (kumori: .4 × dull,
  // rain full, cloud .6, faded out between 4° and −2°, never over lying snow), like the lattice windows (madoKumori). The
  // water takes it at .6: unlike the low sun's orange, a grey veil over 群青 just reads as water under a grey sky.
  const KUMORI_WATER = .6;
  function kumoriNiwa(g, yk) { return madoKumori(g, yk); }
  // 雨の水輪・濡れ道 (Claude, 2026-12-28): in rain the stream close-up had the grey veil but its water was as smooth as
  // on a dry day, and the pine path's bare earth as pale as in sun. Now, rain only (kumori().wet, day and night, like the
  // veranda's .cs-wet and 雨落ち): small rings open and fade on the stream (art coordinates, the three stones masked out,
  // wider toward the viewer), and the pine path darkens to wet earth with three shallow puddles on it that show the grey
  // sky and take rings of their own. Drawn in closeSun, so under the people, the night shade and the falling rain.
  // Static at half-open under prefers-reduced-motion.
  const MIZUWA = {
    stream: { rings: [[600, 266, 9], [742, 262, 9], [578, 300, 10], [700, 336, 11], [622, 338, 11], [768, 372, 12],
      [612, 402, 13], [716, 420, 14], [560, 432, 14], [352, 436, 14], [120, 440, 15], [776, 300, 10]],
      // 雨後の濁り川: where the risen water breaks white on the upstream (right) side of each stone
      awa: 'M332 368q12 6 8 18M338 360q9 3 10 10M727 292q10 5 7 14M733 287q7 2 7 7M536 344q14 8 12 26M545 340q8 4 9 12',
      stones: '<ellipse cx="250" cy="384" rx="88" ry="31"/><ellipse cx="690" cy="304" rx="45" ry="19"/>' +
        '<path d="M398 392Q392 358 428 341Q462 325 500 333Q537 341 544 372Q548 392 530 398L470 404L410 400Z"/>' },
    pines: { path: 'M113 450Q177 339 448 318Q607 286 800 314V369Q617 328 528 363Q367 399 351 450Z',
      puddles: [[288, 392, 30, 7], [520, 334, 22, 5], [706, 326, 18, 4]] },
    // 懸樋: rain rings on the 水鉢 (art kkMizu, cx 430 cy 329, 44 × 7.6), small, apart from the drip's own ring at x 435
    kakei: { rings: [[404, 329, 6], [456, 327, 5], [420, 332, 5], [449, 332, 6]] }
  };
  // 雨上がりの水溜まり (Claude, 2026-12-28): the day after rain (clear or cloudy, no snow) the pine path does not dry at
  // midnight. From the small hours it is still dark and its three puddles still show the sky; in sun the earth pales
  // from about 8 and is dry by 12, the puddles linger and are gone by about 14; under cloud each takes some 4 hours
  // longer. No rings: the rain has stopped. path: how wet the earth still is; mizu: how much of the puddles is left.
  function amaato(g, prev) {
    const none = { path: 0, mizu: 0, en: 0, ochi: 0, nigori: 0, tsuyu: 0 }, kind = g && g.weather.kind;
    if (!g || prev !== 'rain' || (kind !== 'clear' && kind !== 'cloudy')) return none;
    const h = g.minutes / 60, late = kind === 'cloudy' ? 4 : 0;
    const dry = (a, b) => clamp(1 - (h - a - late) / (b - a));
    // 雨上がりの廊下 (Claude, 2026-12-28): the veranda dries on the same clock: the wet outer edge of the boards (濡れ縁,
    // .cs-wet) is planed wood half under the eave and goes first, by about 10; the 雨落ち line of earth past it, where the
    // eave's water stood all day, is the last bare ground to pale, by about 13 (the pits the drops dug stay with it).
    // 雨後の濁り川 (Claude, 2026-12-29): the stream, fed from the whole hillside, is the slowest of all: still cloudy and
    // a little high at dawn, clear again by about 17 (cloudy: 21).
    // 松の露 (Claude, 2026-12-29): drops left hanging under the pines' needle pads are the first to go, gone by about 11
    // (they only catch the light on a clear morning: see TSUYU).
    return { path: +dry(8, 12).toFixed(3), mizu: +dry(9, 14).toFixed(3), en: +dry(7, 10).toFixed(3), ochi: +dry(8, 13).toFixed(3),
      nigori: +dry(10, 17).toFixed(3), tsuyu: +dry(8, 11).toFixed(3) };
  }
  // 雨後の濁り川 (Claude, 2026-12-29): the 黄土 wash laid over the water (plain, not multiplied: over 群青 a multiply only darkens it), and the foam's strength, at full nigori
  const NIGORI = { water: .3, awa: .7 };
  // 松の露 (Claude, 2026-12-29): on the clear morning after rain, small bright drops hang just under the lower edge of each of
  // the three needle pads of the close-ups' pines (#matsu in assets/pines.svg and assets/stream.svg, its own units),
  // drawn with the art's transforms (YAMA_ART[room].matsu) so the near, big pines carry the bigger drops. Under cloud
  // there is no sun for them to catch, so nothing is drawn.
  const TSUYU = [[4, -78], [-16, -75.5], [-32, -76], [19, -97], [-4, -95], [-19, -95.5], [48, -68], [27, -67], [12, -67.5]];
  function mizuwaRing([x, y, r], i) {
    return `<ellipse class="cs-mizuwa-ring" cx="${x}" cy="${y}" rx="${r}" ry="${(r * .3).toFixed(1)}" style="animation-delay:${((i * .53) % 1.9).toFixed(2)}s"/>`;
  }
  // 近景の松の雪 (Claude, 2026-12-17): the pines in front of the stream and on the path carry the same snow as the map's
  // (matsu: on a bit after the ground, off a bit sooner in sun), at the map's strength. Under the night shade like the art.
  const MATSU_YUKI = .92;
  // 近景の霜 (Claude, 2026-12-29): the map whitens its ground on a clear winter morning (frost), but the stream and the
  // pine path close-ups kept their green. Their ground (csYukiNiwa-*: the water and the pines in front left out, running
  // water does not frost) now takes a thin 胡粉 wash with a fine grain of rime on it, at SHIMO × frost(), and never over
  // lying snow. Plain fills (a blend inside a masked group would only see the group). Under the night shade like the art.
  const SHIMO = .9;
  // 庭の霜・日陰の霜 (Claude, 2026-12-30): the veranda garden (csYukiGarden: the boards, shoji, post, the five pines and the
  // camellia left out) takes the same rime. In the shade — under each pine, away from the low morning sun (toward the
  // viewer and a little west), and the strip the house's own shadow keeps beside the boards — it stays on until the sun
  // is up to SHIMO_KAGE° instead of 20°: the sunny ground goes green first, the shaded patches stay white a while.
  const SHIMO_KAGE = 30;
  function tooyama(g) {
    if (!g || g.weather.kind !== 'clear') return { op: 0, color: TOOYAMA.pm[0] };
    const alt = g.sun.alt, am = g.minutes < 720, [warm, kure] = TOOYAMA[am ? 'am' : 'pm'];
    const op = .5 * smooth(clamp((10 - alt) / 8)) * (1 - smooth(clamp((-alt - 4) / 6))) * (am ? .6 : 1);
    return { op: +op.toFixed(3), color: mixHex(warm, kure, smooth(clamp((2 - alt) / 6))) };
  }
  // 曙の雲 (Claude, 2026-12-31): 「やうやう白くなりゆく山ぎは、すこしあかりて、紫だちたる雲の細くたなびきたる」. On a clear
  // morning, from about 9° below the horizon until the sun is a few degrees up, a few thin bands of cloud lie low in the
  // sky of the veranda, stream and pine-path close-ups: violet on top, lit from beneath in the warm of the 山際, both
  // paling as the light comes. Not every clear morning (about three in five, by the date), and where they lie shifts a
  // little from day to day. Drawn behind the scene art like 月白, so the ranges, pines and eave simply hide what is
  // behind them. Stage coordinates; [x, y, length, thickness], the tapered tail to the left (−) or right (+).
  const AKEBONO = {
    top: ['#76688f', '#a596b4'], under: ['#d9a5a2', '#f4d0ad'], op: .8,
    bands: {
      veranda: [[204, 100, 170, 11, -1], [548, 66, 250, 14, 1], [606, 92, 170, 9, -1], [450, 56, 130, 8, 1]],
      stream: [[262, 56, 270, 14, -1], [330, 80, 200, 10, 1], [596, 64, 190, 11, -1]],
      pines: [[282, 60, 250, 13, -1], [366, 84, 180, 9, 1], [536, 70, 150, 10, -1]],
      kakei: [[330, 70, 220, 12, -1], [410, 96, 160, 9, 1], [660, 60, 140, 10, -1]]
    },
    // 山居図 (2026-12-31): the same morning's clouds, far off, in the strip of sky between the top 金霞 and the far range
    // (assets/mountain-print.svg, the gh0 ridge). Map coordinates, thinner; the ridge itself hides anything below it.
    map: [[176, 54, 150, 10, -1], [236, 71, 104, 7, 1], [462, 64, 128, 8, -1], [1036, 54, 168, 10, 1], [1148, 72, 108, 7, -1]],
    ridge: 'M0 129q168-72 328-34T635 85Q772 29 932 78t468-18V860H0Z'
  };
  const dateHash = date => { let h = 7; for (const c of String(date)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function akebono(g) {
    if (!g || g.weather.kind !== 'clear' || g.minutes >= 720) return { op: 0, top: AKEBONO.top[0], under: AKEBONO.under[0], dx: 0 };
    const h = dateHash(g.date), a = g.sun.alt, k = smooth(clamp((a + 6) / 8));
    const op = h % 5 < 3 ? AKEBONO.op * smooth(clamp((a + 9) / 4)) * (1 - smooth(clamp((a - 1) / 5))) : 0;
    return { op: +op.toFixed(3), top: mixHex(AKEBONO.top[0], AKEBONO.top[1], k), under: mixHex(AKEBONO.under[0], AKEBONO.under[1], k), dx: (h >>> 4) % 41 - 20 };
  }
  function akebonoBand([x, y, len, th, dir]) { // a flat band, rounded at one end and drawn out thin at the other
    const r = th / 2, tip = len * .28, f = n => n.toFixed(1);
    const d = dir < 0
      ? `M${x} ${f(y + r * .4)}Q${f(x + tip * .45)} ${f(y - r)} ${f(x + tip)} ${f(y - r)}H${f(x + len - r)}A${r} ${r} 0 0 1 ${f(x + len - r)} ${f(y + r)}H${f(x + tip * 1.2)}Q${f(x + tip * .5)} ${f(y + r)} ${x} ${f(y + r * .4)}Z`
      : `M${f(x + len)} ${f(y + r * .4)}Q${f(x + len - tip * .45)} ${f(y - r)} ${f(x + len - tip)} ${f(y - r)}H${f(x + r)}A${r} ${r} 0 0 0 ${f(x + r)} ${f(y + r)}H${f(x + len - tip * 1.2)}Q${f(x + len - tip * .5)} ${f(y + r)} ${f(x + len)} ${f(y + r * .4)}Z`;
    return `<path d="${d}"/>`;
  }
  // 窓景の暮色 (Claude, 2026-12-28): the hills seen through the 炉端 and 小佛堂 lattice windows kept their day 群青 and
  // 緑青 at dusk while the sky behind them went rose and then violet, the same cold cut-out the veranda ranges had. The
  // window's far range now takes the veranda's 遠山 tint (tooyama, full), the near slope the low-sun wash of the ground
  // out of doors (irihi), both multiplied and only between the bars; the gold 霞 across them stays untinted. Paths are
  // those of assets/robata.svg and assets/shrine.svg (the same window art; tests/mado-kure.test.js checks they match).
  const MADO_YAMA = { far: 'M60 182Q110 160 160 172T250 162V222H60Z', near: 'M60 200Q130 186 190 196T250 192V222H60Z',
    kasumi: 'M72 160H232a7 7 0 0 1 0 14H72a7 7 0 0 1 0-14Z' };
  function madoKure(g) { return { yama: tooyama(g), niwa: irihi(g) }; }
  // GPT's 22 pines in assets/mountain-print.svg (<use href="#pine">) and the pale top line of their three crowns
  // (the #829171 path). Copied here so the print itself is never changed; tests/map-night.test.js checks they still match.
  const PINES = [[111, 350, 1.35], [178, 365, .84], [245, 392, 1.02], [118, 516, 1.2], [207, 504, .69], [320, 470, 1.12],
    [804, 254, .86], [869, 288, 1.08], [939, 265, .76], [970, 369, 1.08], [802, 403, .87], [1116, 299, .84], [1175, 312, .72],
    [1251, 541, 1.12], [1341, 554, 1.16], [1169, 627, .95], [198, 766, 1.32], [270, 809, .76], [52, 767, 1.51],
    [1313, 843, 1.44], [1220, 857, 1.03], [1089, 836, 1.21]];
  const PINE_TOP = 'M-40-83q16-8 29-5m-11-15q17-9 40-7M12-76q19-8 39-4';
  // 炉の火 (Claude): the hearth of the 炉端 is opened at 立冬 (炉開き) and closed after 啓蟄 (炉塞ぎ), the same season
  // life.js lets the brothers sit there. In season the charcoal is kept banked under the ash (埋み火) all day and night;
  // it is stirred up into a real fire only while someone is sitting by it awake. Out of season the pit is smoothed ash.
  const roSeason = g => !!g && (g.season?.name === '冬' || ['立春', '雨水', '啓蟄'].includes(g.season?.sekki));
  function rohi(g, cast) {
    if (!roSeason(g)) return { fire: 0, ember: 0, ash: 1 };
    const tending = (cast || []).some(p => p.zone === 'robata' && !p.away && p.pose !== 'sleep');
    return tending ? { fire: 1, ember: 1, ash: 0 } : { fire: 0, ember: .45, ash: 0 };
  }
  // 炉の火影 (Claude, 2026-12-16): the hearth's glow (.cf-glow) lies under the night shade (#shade, multiplied), so after
  // dark it all but vanished. Like the study lamp's pool, a second glow is laid over the shade, screen-blended: a live fire
  // lights the pit, the 自在鉤 pot and the faces either side; the banked 埋み火 of an empty hut is only a dull red breath.
  // Only after dark (in daylight the under-shade glow already shows); nothing out of season.
  function rohiPool(f, dark) {
    const k = f.fire ? .8 : f.ember ? .5 : 0;
    return +(k * clamp(dark)).toFixed(3);
  }
  // 曇り・雪の日の炉火 (Claude, 2026-12-29): on a grey day the 炉端 is dimmed like the other rooms (#closeKumori), and the
  // fire's glow, laid at its daylight strength, sank with it into the grey (pit and boards measured the same as on a clear
  // noon). A dull day is a little like dusk for the hearth: the glow and its pool go by this darkness instead of the sun's
  // alone, so the fire tells a little more in rain (.35), cloud (.21) and falling snow (.175): the pit stays about as bright as
  // on a clear noon (the fire gives what it gave), only the boards round it are dimmer. Never less than the night's.
  // The weather's weight is kumoriShoji's without its fade at sunset: that fade (4° → −2°) runs before the night's own
  // darkness rises, and the glow would have sunk and come back at dusk; held, it simply hands over to the night.
  function roKurasa(g, dark) {
    const w = { cloudy: .6, rain: 1, snow: .5 }[g && g.weather.kind] || 0;
    return +Math.max(clamp(dark), .35 * w).toFixed(3);
  }
  // 小佛堂 (Claude): the two 常灯明 before the 地蔵 burn day and night, whoever is there (the same lamp lampPlan keeps lit on
  // the map after dark); in daylight they are only small flames, after dark their glow fills the little hall. Incense smoke
  // rises from the 香炉 only while someone is there awake to have lit it.
  function jibutsu(dark, cast) {
    const here = (cast || []).some(p => p.zone === 'shrine' && !p.away && p.pose !== 'sleep');
    // 常灯明の灯影 (Claude, 2026-12-17): the glow above lies under the night shade (#shade, multiplied), so after dark the
    // hall went flat and the two flames themselves turned a dull brown. `pool` is a second glow laid over the shade,
    // screen-blended (as the study lamp and the hearth), and the flames are drawn again on top of it at full colour.
    // Two small oil lamps, not a fire: a soft light on the 地蔵, the stands and the mats, and nothing in daylight.
    return { flame: 1, glow: +(.3 + .7 * clamp(dark)).toFixed(3), smoke: here ? 1 : 0, pool: +(.6 * clamp(dark)).toFixed(3) };
  }
  // 近景の月明かり (Claude, 2026-12-17): the close-ups' night shade (#shade, env.js light.shade) goes by the sun alone, so
  // a high full moon and a moonless night looked the same. On a clear night with the moon up (moonlight(): illum² and
  // height), the shade is lifted a little — out of doors (veranda, stream, pine path) by up to TSUKI.out, in the rooms,
  // where it comes only through paper and lattice, by TSUKI.room — and out of doors a pale 月白 wash is laid over the
  // shade on the ground. Cloud, rain, snow and a new moon leave the night as it was. lift: shade taken off; wash: the
  // wash layer's opacity. Nothing by day.
  const TSUKI = { out: .1, room: .04, wash: .55, outdoor: ['veranda', 'stream', 'pines', 'kakei'], hito: ['tada', 'bro', 'cat'] };
  function tsukiakari(g, scene, dark) {
    if (!g || !scene || g.weather.kind !== 'clear') return { lift: 0, wash: 0 };
    const k = moonlight(g) * clamp(dark), out = TSUKI.outdoor.includes(scene);
    return { lift: +((out ? TSUKI.out : TSUKI.room) * k).toFixed(3), wash: +(out ? TSUKI.wash * k : 0).toFixed(3) };
  }
  // 雪の水辺・松径と雪明かり (Claude, 2026-12-17): the stream and pine-path close-ups had no lying snow at all (only the
  // veranda garden whitened), and in every outdoor close-up the snow was pressed under the night shade (#shade, multiplied)
  // like bare ground. ground: the white laid on the ground of the stream and the path under the shade — the veranda's own
  // .55 × yuki().shiro; the stream water and the pines in front stay as they are. glow: a pale wash over the shade on the
  // snow out of doors after dark, by lying snow × dark, a little even with no moon, more under a bright clear one (the
  // map's 雪明かり). Rooms none; nothing without lying snow; rain melts it (yuki gives none).
  const YUKI_AKARI = { ground: .55, glow: .34, outdoor: ['veranda', 'stream', 'pines', 'kakei'] };
  function yukiakari(g, prev, scene, dark) {
    const none = { ground: 0, glow: 0 };
    if (!g || !YUKI_AKARI.outdoor.includes(scene)) return none;
    const y = yuki(g, prev);
    if (!y.lying) return none;
    const night = g.weather.kind === 'clear' ? .35 + .65 * moonlight(g) : .35;
    return { ground: scene === 'veranda' ? 0 : +(YUKI_AKARI.ground * y.shiro).toFixed(3), glow: +(YUKI_AKARI.glow * y.lying * clamp(dark) * night).toFixed(3) };
  }
  // 山の端 (Claude): in the close-ups the sun and moon were placed on a flat horizon line (index.html skyPos) that lies
  // well above the drawn ridge, so on the veranda a winter sun at 0° already hung as a whole orange disc over the hills
  // while the map (sunUp from 2°) still had none. The disc now rises out of the far range itself: it sits wholly behind
  // the ridge up to YAMA_NO_HA.a0 (the map's 2°), climbs clear of it by a1, and from there joins the old track; setting
  // runs the same way back down. Only where the old track would show the body above the ridge too early; where a scene's
  // hills stand higher than that line nothing changes. Ridges are the far ranges of the art (drawn at y −10).
  const YAMA_NO_HA = { a0: 2, a1: 5.5, ridges: { veranda: 'M0 190Q100 60 200 135T400 110T600 125T800 80', stream: YAMA_ART.stream.far, pines: YAMA_ART.pines.far, kakei: YAMA_ART.kakei.far }, dy: -10 };
  function ridgeOf(d) { // the M/Q/T top line of a range → y at x
    const n = d.match(/[MQT]|-?\d*\.?\d+/g), seg = []; let i = 0, p = null, c = null, cmd = '';
    while (i < n.length) {
      if (/[MQT]/.test(n[i])) cmd = n[i++];
      if (cmd === 'M') { p = [+n[i], +n[i + 1]]; i += 2; }
      else if (cmd === 'Q') { c = [+n[i], +n[i + 1]]; const q = [+n[i + 2], +n[i + 3]]; seg.push([p, c, q]); p = q; i += 4; }
      else if (cmd === 'T') { c = [2 * p[0] - c[0], 2 * p[1] - c[1]]; const q = [+n[i], +n[i + 1]]; seg.push([p, c, q]); p = q; i += 2; }
      else break;
    }
    const at = (s, t, k) => (1 - t) ** 2 * s[0][k] + 2 * t * (1 - t) * s[1][k] + t * t * s[2][k];
    return x => {
      const s = seg.find(s => x <= s[2][0]) || seg[seg.length - 1];
      let lo = 0, hi = 1;
      for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; if (at(s, m, 0) < x) lo = m; else hi = m; }
      return at(s, (lo + hi) / 2, 1) + YAMA_NO_HA.dy;
    };
  }
  const RIDGE = Object.fromEntries(Object.entries(YAMA_NO_HA.ridges).map(([k, d]) => [k, ridgeOf(d)]));
  // y of a body of radius r at sun/moon height alt, given the old track's y at the same x
  function yamaNoHa(scene, x, alt, r, y) {
    const ridge = RIDGE[scene] && RIDGE[scene](x);
    if (ridge == null) return y;
    const { a0, a1 } = YAMA_NO_HA, rise = ridge + r - (alt - a0) * (2 * r / (a1 - a0));
    return Math.max(y, rise);
  }
  // 窓の山の端 (Claude): the 炉端 and 小佛堂 close-ups see the sky only through a window (art x 60–250, y 72–222), and their
  // far hill is a half-transparent wash (opacity .55). On the old track (horizon at y 212, below that hill) a moon of 12°
  // still sat on the hill and showed through it, and nothing cleared the ridge before ~25°. Here the track is re-based on
  // the window's own ridge: wholly behind it below a0, rising clear of it by a1 like the veranda, then on up at the old
  // 3.6 px/°; and the disc is clipped to the sky above the ridge so the wash can no longer show it through the hill.
  // 窓の方角 (Claude, 2026-12-26): the window is in the south wall, so it looks out SSE, not east. The close-ups had spread
  // the whole sky over the stage (index.html skyPos: az 180 at x 400, 2.6 px/°), which put only az ≈ 49°–123° in the window:
  // a disc there only in the first two hours after sunrise, in summer in the ENE (az 63°–94°) where a south window sees
  // nothing, and never at the winter noon whose bars of light (madoHi) lie on the boards. In these two rooms the window's
  // own span now stands for az 110°–200° (ESE–SSW): a winter sun rises in it (az ≈ 118°) and climbs behind the blind
  // by about nine; the summer sun, rising in the ENE and then high, never shows (no bars then either, madoHi); a moon
  // rising in the ESE (a summer full moon) comes up in the window, one rising in the ENE (a winter full moon) does not.
  const MADO_RIDGE = 'M60 182Q110 160 160 172T250 162', MADO = { rooms: ['robata', 'shrine'], ridge: MADO_RIDGE, x0: 60, x1: 250, k: 3.6, az: [110, 200] };
  function madoX(az) {
    const [a0, a1] = MADO.az;
    return Math.max(-200, Math.min(1000, MADO.x0 + (az - a0) * (MADO.x1 - MADO.x0) / (a1 - a0)));
  }
  const madoRidge = ridgeOf(MADO_RIDGE);
  const madoY = x => madoRidge(Math.max(MADO.x0, Math.min(MADO.x1, x)));
  function madoNoYama(scene, x, alt, r, y) {
    if (!MADO.rooms.includes(scene)) return y;
    const ridge = madoY(x), { a0, a1 } = YAMA_NO_HA;
    return alt >= a1 ? ridge - r - (alt - a1) * MADO.k : ridge + r - (alt - a0) * (2 * r / (a1 - a0));
  }
  // the sky above the window ridge, as a closed path in stage coordinates (art drawn at y −10), shifted by (dx, dy)
  function madoSky(dx = 0, dy = 0) {
    const f = v => (+v).toFixed(1), P = (x, y) => f(x + dx) + ' ' + f(y + dy + YAMA_NO_HA.dy);
    return 'M' + P(0, 182) + 'L' + P(60, 182) + 'Q' + P(110, 160) + ' ' + P(160, 172) + 'T' + P(250, 162) + 'L' + P(800, 162) + 'L' + P(800, -400) + 'L' + P(0, -400) + 'Z';
  }
  // 連子窓の朝日 (Claude, 2026-12-26): the 小佛堂's window (assets/shrine.svg, art x 60–250, rows between the bars
  // y 72–108, 113–146, 151–184, 189–222, floor line y 290) is in the south wall like the shoji, under the same eaves. On a
  // clear day its open lattice lets the sun straight in: twenty small lit cells on the boards, thrown away from the sun
  // (a morning sun in the south-east sends them right, toward the altar) and reaching nearer the wall as it climbs.
  // The high summer sun stays off it (the eave), and so does a sun round the side of the house. Heights use the study's
  // wall scale (px per metre) on this art; depth on the boards as the study's tatami (fy px per metre).
  // 簾の下から (Claude, 2026-12-26): the rolled reed blind (room-scroll.js blind(), y 66 + its height)
  // hangs over the top of both windows; the sun comes in only below its hem (sudare, art y). 簾脚の実寸 (Claude,
  // 2026-12-29): #roomPrint is already shifted by the art's -10 (presentation.js), so blind() draws in art coordinates
  // and the hem is art 66 + 36 = 102 here (66 + 42 = 108 in the 炉端), not +10 more. In the 小佛堂 the blind covers
  // all but the bottom 6 px of the top row (72–108), so a clear winter noon lays three full rows and a thin fourth.
  const MADO_HI = { x: [[63, 96], [101, 134], [139, 172], [177, 210], [215, 247]], rows: [[72, 108], [113, 146], [151, 184], [189, 222]],
    floor: 290, px: 109, fy: 55, depth: 3, sudare: 102,
    pole: { x: [262, 538], y: 384, h: 1.2 } };
  // 炉端の連子 (Claude, 2026-12-26): the 炉端's window is the same opening in the same south wall (assets/robata.svg,
  // frame 60–250 × 72–222, floor line 290), but a true 連子窓: upright slats only (x 72, 93 … 240, 7 wide), so the sun
  // comes through as tall bars of light, one per gap, cut at the top by the blind (dry: 66+42 = art 108) or the
  // eave's shadow, whichever is lower. The 金霞 band across the window is the painting's convention, not a rail.
  const MADO_HI_ROBATA = { x: [[64, 72], [79, 93], [100, 114], [121, 135], [142, 156], [163, 177], [184, 198], [205, 219], [226, 240]],
    rows: [[76, 218]], floor: 290, px: 109, fy: 55, depth: 3, sudare: 108 };
  const MADO_HI_ROOMS = { shrine: MADO_HI, robata: MADO_HI_ROBATA };
  function madoHi(g, room = 'shrine') {
    const none = { k: 0, cells: [], kage: [] };
    const M = MADO_HI_ROOMS[room];
    if (!M) return none;
    if (!g || g.weather.kind !== 'clear' || g.sun.alt <= 2) return none;
    const off = (g.sun.az - 180) * Math.PI / 180, cosd = Math.cos(off);
    if (cosd < .2) return none;
    const tanP = Math.tan(g.sun.alt * Math.PI / 180) / cosd, slant = Math.tan(off);
    const line = SHOJI.eave - SHOJI.over * tanP; // the eave's shadow on the wall, in metres
    const h = y => (M.floor - y) / M.px, at = hm => Math.min(M.depth, hm / tanP);
    const cells = [];
    for (const [y0, y1] of M.rows) {
      const top = Math.min(h(Math.max(y0, M.sudare || 0)), line), bot = h(y1);
      if (top <= bot) continue;
      const dn = at(bot), df = at(top);
      if (df - dn < .02) continue;
      const yn = M.floor + dn * M.fy, yf = M.floor + df * M.fy, sn = -dn * slant * M.px, sf = -df * slant * M.px;
      for (const [x0, x1] of M.x) cells.push([[x0 + sn, yn], [x1 + sn, yn], [x1 + sf, yf], [x0 + sf, yf]].map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]));
    }
    if (!cells.length) return none;
    const k = +(clamp((g.sun.alt - 2) / 8) * clamp((cosd - .2) / .4)).toFixed(3);
    // 灯台の影 (Claude, 2026-12-26): each 灯台 pole (art x 262 / 538, foot on the boards at y 384) throws a thin shadow
    // straight away from the sun, the same way the cells are thrown; it only shows where it crosses the lit cells
    // (drawCloseShrine cuts it out of them). Length on the boards = pole height / tan(alt), as the cells' depth.
    if (!M.pole) return { k, cells, kage: [] };
    const L = M.pole.h / tanP, kage = M.pole.x.map(x => [x, M.pole.y, +(x - L * slant * M.px).toFixed(1), +(M.pole.y + L * M.fy).toFixed(1)]);
    return { k, cells, kage };
  }
  const OBORO = { rooms: ['study', 'bedroom'], id: 'shojiOboro', blur: 7 };
  const oboro = scene => OBORO.rooms.includes(scene) ? `url(#${OBORO.id})` : null;
  const calc = { MIZUWA, NIGORI, TSUYU, amaato, TSUKI, tsukiakari, YUKI_AKARI, yukiakari, OBORO, oboro, YAMA_NO_HA, RIDGE, yamaNoHa, MADO, madoX, madoY, madoNoYama, madoSky, MADO_YAMA, madoKure, NIWA_WATER, jibutsu, rohi, rohiPool, roKurasa, roSeason, hiIro, irihi, hidamariIro, soraIro, yamagiwa, tooyama, YAMA_ART, moonlight, lampPlan, starAlpha, roomLamp, shojiSun, SHOJI, MADO_HI, MADO_HI_ROBATA, madoHi, SUKIMA, sukima, engawaSun, ENGAWA, teriKaeshi, kumori, AMAOCHI, amaochi, madoKumori, kumoriNiwa, KUMORI_WATER, kumoriShoji, tsukishiro, AKEBONO, akebono, akebonoBand, frost, frostSeason, KAKEI, koori, tsurara, suigetsu, YUGE, yuge, SHIMO, SHIMO_KAGE, yuki, yane, NOKI, nokiShizuku, matsu, MATSU_YUKI, PINES, PINE_TOP };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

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
    '<linearGradient id="mlMoonNight" x2="0" y2="1"><stop stop-color="#2b3b5e"/><stop offset=".5" stop-color="#46597a"/><stop offset="1" stop-color="#5f6a80"/></linearGradient>' +
    '<radialGradient id="mlLamp"><stop stop-color="#ffd089" stop-opacity=".85"/><stop offset="1" stop-color="#ffd089" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mlTsuki"><stop stop-color="#e4e3d2" stop-opacity=".75"/><stop offset=".55" stop-color="#c9cdc4" stop-opacity=".3"/><stop offset="1" stop-color="#c9cdc4" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mlSunGlow"><stop id="mlSunGlowIn" stop-color="#fff3c8" stop-opacity=".9"/><stop id="mlSunGlowOut" offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient>' +
    '<pattern id="mlRain" width="40" height="60" patternUnits="userSpaceOnUse"><path d="M6 0l-7 22M26 18l-7 22M38 36l-7 22" stroke="#d8e2ea" stroke-width="1.3" stroke-linecap="round" opacity=".7"/></pattern>' +
    '<pattern id="mlSnow" width="70" height="70" patternUnits="userSpaceOnUse"><g fill="#fbfbf6"><circle cx="9" cy="12" r="2.2"/><circle cx="44" cy="6" r="1.6"/><circle cx="31" cy="38" r="2.4"/><circle cx="61" cy="47" r="1.8"/><circle cx="16" cy="58" r="1.5"/></g></pattern>' +
    '<linearGradient id="mlFrostFade" x2="0" y2="1"><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/></linearGradient>' +
    '<mask id="mlFrostMask" maskContentUnits="userSpaceOnUse"><rect width="1400" height="860" fill="url(#mlFrostFade)"/>' +
    // running water does not frost: keep the stream (same line as the 月影 glints below) clear
    '<path d="M1420 260L1280 345L1120 415L990 478L922 515L860 625L740 690L600 730L500 777L400 837L330 900" fill="none" stroke="#000" stroke-width="95" stroke-linejoin="round" stroke-linecap="round"/></mask>' +
    '<pattern id="mlFrostDots" width="23" height="17" patternUnits="userSpaceOnUse"><g fill="#fdfdf8"><circle cx="3" cy="4" r=".9"/><circle cx="14" cy="2" r=".7"/><circle cx="9" cy="11" r="1"/><circle cx="20" cy="13" r=".8"/></g></pattern>' +
    '<radialGradient id="mlIrihi" gradientUnits="userSpaceOnUse" cx="700" cy="60" r="1300"><stop id="mlIrihiIn" stop-color="#e39456"/><stop id="mlIrihiOut" offset="1" stop-color="#e39456" stop-opacity=".4"/></radialGradient>' +
    '<linearGradient id="mlKin" x2="0" y2="1"><stop stop-color="#e6cf8e"/><stop offset="1" stop-color="#c7a659"/></linearGradient>');

  // sky tint sits right on the print, under the houses and people
  const sky = el('rect', { width: 1400, height: 300, fill: 'url(#mlSky)', 'pointer-events': 'none' });
  sky.style.mixBlendMode = 'multiply';
  print.after(sky);
  // 霜: a pale bloom and fine crystals on the land (not the sky strip), under the houses and people
  const frostLayer = el('g', { mask: 'url(#mlFrostMask)', opacity: 0, class: 'ml-frost', 'pointer-events': 'none' });
  frostLayer.innerHTML = '<rect width="1400" height="860" fill="#dfe7ec" style="mix-blend-mode:screen" opacity=".3"/>' +
    '<rect width="1400" height="860" fill="url(#mlFrostDots)" opacity=".7"/>';
  sky.after(frostLayer);
  // 曙の雲, far off: in the sky strip just above the far range, behind it (masked by the ridge line), under the houses and people
  defs.insertAdjacentHTML('beforeend',
    '<linearGradient id="mlAkebono" x2="0" y2="1"><stop offset=".25"/><stop offset="1"/></linearGradient>' +
    `<mask id="mlAkebonoMask" maskUnits="userSpaceOnUse" x="-60" y="0" width="1520" height="860"><rect x="-60" width="1520" height="860" fill="#fff"/><path d="${AKEBONO.ridge}" fill="#000"/></mask>`);
  const mapAkebonoClip = el('g', { mask: 'url(#mlAkebonoMask)', id: 'mlAkebonoClip', 'pointer-events': 'none' });
  const mapAkebono = el('g', { fill: 'url(#mlAkebono)', opacity: 0, id: 'mlAkebonoBands' });
  mapAkebono.innerHTML = AKEBONO.map.map(akebonoBand).join('');
  mapAkebono.style.display = 'none';
  mapAkebonoClip.append(mapAkebono);
  frostLayer.before(mapAkebonoClip);
  function drawMapAkebono(g) {
    const a = akebono(g);
    mapAkebono.setAttribute('opacity', a.op);
    mapAkebono.style.display = a.op > 0 ? '' : 'none';
    if (!a.op) return;
    mapAkebono.setAttribute('transform', `translate(${a.dx} 0)`);
    const st = map.querySelectorAll('#mlAkebono stop');
    st[0].setAttribute('stop-color', a.top); st[1].setAttribute('stop-color', a.under);
  }
  // 松の雪: a warm grey-white cap along the top of each crown, on the print but under the houses and people. Each pine
  // keeps its own scale, so the far ones get thinner caps; the line is the crown's own highlight, lifted a little toward the edge.
  const pineSnow = el('g', { fill: 'none', stroke: '#ece8de', 'stroke-width': 4.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    opacity: 0, class: 'ml-matsu', 'pointer-events': 'none' });
  pineSnow.innerHTML = PINES.map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k}) translate(0 -2.5)" d="${PINE_TOP}"/>`).join('');
  pineSnow.style.display = 'none';
  frostLayer.after(pineSnow);

  // 雪の屋根: warm grey-white copies of each roof's two faces — the long eave slope and the ridge strip (GPT's paths, read
  // from mountain.js, never changed). Each copy sits right on top of the face it copies, inside that roof's own <g>, so it
  // keeps the roof's transform, its open/fade state and its clicks (pointer-events:none); the rafter lines stay above and
  // read as rows of tiles through the snow. Copies keep the original dark stroke, so every roof keeps its outline.
  // Re-added if mountain.js ever redraws a roof.
  const ROOF_FACES = [['#9b8661', '#e3ded3'], ['#5e5442', '#f0ece3']]; // [thatch fill in mountain.js, snow on it]: the slope a touch greyer
  function roofSnow(k) {
    for (const roof of map.querySelectorAll('.mountain-roof')) {
      for (const [base, white] of ROOF_FACES) {
        const face = roof.querySelector('path[fill="' + base + '"]');
        if (!face) continue;
        let cap = face.nextElementSibling;
        if (!cap || !cap.classList.contains('ml-yane')) {
          cap = el('path', { d: face.getAttribute('d'), fill: white, stroke: face.getAttribute('stroke') || 'none',
            'stroke-width': face.getAttribute('stroke-width') || 0, class: 'ml-yane', 'pointer-events': 'none' });
          face.after(cap);
        }
        cap.setAttribute('fill-opacity', (.9 * k).toFixed(3));
        cap.style.display = k > 0 ? '' : 'none';
      }
    }
  }

  // the real night: graded and multiplied (GPT's #mountainLight keeps its opacity logic)
  if (light) light.style.mixBlendMode = 'multiply';
  // 入り日の照り: just under the night, over the land, the houses and the people
  const irihiLayer = el('rect', { width: 1400, height: 860, fill: 'url(#mlIrihi)', opacity: 0, class: 'ml-irihi', 'pointer-events': 'none' });
  irihiLayer.style.mixBlendMode = 'multiply';
  if (light) light.before(irihiLayer); else frostLayer.after(irihiLayer);

  // sun, moon, lamps, weather, 霞 — above the light so they are not darkened
  const top = el('g', { 'pointer-events': 'none' });
  map.append(top);
  const sunGlow = el('circle', { r: 70, fill: 'url(#mlSunGlow)', opacity: 0 });
  const sun = el('circle', { r: 24, fill: '#fff1c0', opacity: 0 });
  const moonWhite = el('ellipse', { rx: 230, ry: 95, fill: 'url(#mlTsuki)', opacity: 0, class: 'ml-tsuki' });
  moonWhite.style.mixBlendMode = 'screen';
  const moon = el('g', { opacity: 0 });
  moon.innerHTML = '<circle r="21" fill="#59647a" opacity=".55"/><path id="mlMoonLit" fill="#f7ecc6"/>';
  const lamps = el('g', {});
  const ROOMS = { veranda: [493, 486, 141, 73], study: [481, 427, 128, 83], bedroom: [662, 355, 122, 76], robata: [440, 318, 96, 58], shrine: [1008, 251, 78, 61] };
  const lampEls = {};
  for (const [id, [x, y, w, d]] of Object.entries(ROOMS)) {
    const e = el('ellipse', { cx: x + w / 2 + d / 2, cy: y - w * .265 + d * .26 - 28, rx: w * .62, ry: w * .36, fill: 'url(#mlLamp)', opacity: 0 });
    e.style.mixBlendMode = 'screen'; e.classList.add('ml-lamp'); lamps.append(e); lampEls[id] = e;
  }
  const rain = el('rect', { width: 1400, height: 860, fill: 'url(#mlRain)', opacity: 0 });
  const snow = el('rect', { width: 1400, height: 860, fill: 'url(#mlSnow)', opacity: 0 });
  const kasumi = el('g', { fill: 'url(#mlKin)' });
  kasumi.innerHTML =
    '<path d="M-10-10H1410V14Q1404 24 1380 24H1010Q988 24 980 32Q972 40 950 40H560Q536 40 528 30Q520 20 498 20H170Q146 20 138 14Q130 8 110 8H-10Z"/>' +
    '<path d="M-10 870H1410V842Q1404 834 1384 834H1120Q1100 834 1092 826Q1084 818 1062 818H700Q680 818 672 828Q664 838 642 838H240Q220 838 212 846Q204 854 184 854H-10Z"/>';
  // a few stars in the strip of sky above the far ridges (fixed, like a print)
  const stars = el('g', { fill: '#f4efd9', opacity: 0 });
  stars.innerHTML = [[64,38,1.3],[151,52,1],[233,30,1.5],[318,47,1],[402,26,1.2],[489,55,.9],[571,36,1.4],[655,49,1],[742,28,1.1],
    [826,44,1.5],[903,58,.9],[988,33,1.2],[1067,50,1],[1150,29,1.4],[1236,46,1],[1318,35,1.2],[1372,56,.9],[455,50,.8],[1110,22,.8]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  // 月影: moonlight caught on the stream
  const STREAM = [[1400, 272], [1280, 345], [1120, 415], [990, 478], [922, 515], [860, 625], [740, 690], [600, 730], [500, 777], [400, 837]];
  const glints = el('g', { stroke: '#f3f0dc', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0, class: 'ml-glints' });
  glints.style.mixBlendMode = 'screen';
  for (let i = 1; i < STREAM.length; i++) {
    const [ax, ay] = STREAM[i - 1], [bx, by] = STREAM[i], len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
    for (const f of [.25, .55, .8]) {
      const cx = ax + (bx - ax) * f + (((i * 7 + f * 10) % 5) - 2) * 3, cy = ay + (by - ay) * f + (((i * 3 + f * 20) % 5) - 2) * 3, h = 7 + (i + f * 10) % 6;
      glints.insertAdjacentHTML('beforeend', `<path d="M${(cx - ux * h).toFixed(1)} ${(cy - uy * h).toFixed(1)}L${(cx + ux * h).toFixed(1)} ${(cy + uy * h).toFixed(1)}" style="animation-delay:${((i * 0.37 + f) % 3).toFixed(2)}s"/>`);
    }
  }
  if (!document.getElementById('mlNightStyle')) document.head.insertAdjacentHTML('beforeend',
    '<style id="mlNightStyle">.ml-glints path{animation:mlGlint 3.2s ease-in-out infinite}@keyframes mlGlint{0%,100%{opacity:.25}50%{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.ml-glints path{animation:none;opacity:.7}}#mountainView .ml-lamp{transition:opacity 1.6s}</style>');
  top.append(stars, moonWhite, sunGlow, sun, moon, glints, lamps, rain, snow, kasumi);

  // 寝所・書斎の近景: the lamp stands stay in assets/bedroom.svg and assets/study.svg; the flame and its glow are drawn here, over the scene art
  // (scene-live.js shows that art as an <image> at y = -10, so its insides cannot be switched directly).
  const stage = document.querySelector('main > svg');
  const CLOSE_LAMP = ['bedroom', 'study'];
  // where each lamp's pool falls (art coordinates) and how strong it is: the study lamp is set by the desk for reading,
  // the bedroom one is kept low
  const LAMP_POOL = { study: { cx: 545, cy: 318, rx: 230, ry: 120, k: .9 }, bedroom: { cx: 640, cy: 300, rx: 150, ry: 95, k: .45 } };
  let closeLampPool = null;
  const closeLamp = stage && el('g', { transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0, id: 'closeLamp' });
  if (closeLamp) {
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<radialGradient id="clWarm"><stop stop-color="#e8c588" stop-opacity=".48"/><stop offset="1" stop-color="#e8c588" stop-opacity="0"/></radialGradient>');
    // 書斎の灯台 (Claude, 2026-12-16): assets/study.svg has a taller stand right of the desk (dish top 589,279); its
    // light reaches the desk and the reader's face, so its glow is wider than the bedroom's.
    closeLamp.innerHTML = '<g class="cl-bedroom"><ellipse cx="669" cy="283" rx="107" ry="86" fill="url(#clWarm)"/>' +
      '<path class="cl-flame" d="M672 276q-7-6 2-15q4 6 3 11q-1 4-5 4Z" fill="#f6d79a" stroke="#b88956"/></g>' +
      '<g class="cl-study"><ellipse cx="560" cy="300" rx="190" ry="120" fill="url(#clWarm)"/>' +
      '<path class="cl-flame" d="M589 279q-7-6 2-15q4 6 3 11q-1 4-5 4Z" fill="#f6d79a" stroke="#b88956"/></g>';
    // the night shade (#shade, multiplied) lies over everything, so the lamp's pool of light is laid over it again,
    // screen-blended like polish.js's shoji spill: it lifts the desk, the paper and the readers' faces, not the far wall
    closeLampPool = el('ellipse', { id: 'closeLampPool', transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0, fill: 'url(#clPool)' });
    closeLampPool.style.mixBlendMode = 'screen';
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<radialGradient id="clPool"><stop stop-color="#ffc77e" stop-opacity=".5"/><stop offset=".5" stop-color="#f2b46c" stop-opacity=".2"/><stop offset="1" stop-color="#f2b46c" stop-opacity="0"/></radialGradient>');
    document.head.insertAdjacentHTML('beforeend', '<style>#closeLamp,#closeLampPool{transition:opacity 1.2s}#closeLamp .cl-flame{transform-box:fill-box;transform-origin:50% 100%;animation:clFlicker 2.7s ease-in-out infinite}' +
      '@keyframes clFlicker{0%,100%{transform:scale(1,1)}35%{transform:scale(.94,1.06)}70%{transform:scale(1.03,.95)}}@media (prefers-reduced-motion:reduce){#closeLamp .cl-flame{animation:none}}</style>');
  }
  // 炉の火 in the 炉端 close-up (assets/robata.svg, hearth pit x 291–509, embers at 400,369 in art coordinates): a warm
  // glow that tells more as the room darkens, a small flame while someone tends it, and smooth ash out of season.
  // Also the snow on the hills seen between the window bars (cfLattice = the gaps between the art's bars).
  let closeFirePool = null;
  const closeFire = stage && el('g', { transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0, id: 'closeFire' });
  if (closeFire) {
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<clipPath id="cfLattice"><rect x="64" y="75" width="8" height="144"/><rect x="79" y="72" width="14" height="150"/><rect x="100" y="72" width="14" height="150"/><rect x="121" y="72" width="14" height="150"/><rect x="142" y="72" width="14" height="150"/><rect x="163" y="72" width="14" height="150"/><rect x="184" y="72" width="14" height="150"/><rect x="205" y="72" width="14" height="150"/><rect x="226" y="72" width="14" height="150"/></clipPath>' +
      // 窓景の暮色: masks shared by both windows (in the art's own coordinates, like the group they are used in)
      '<mask id="madoKureYama" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" d="' + MADO_YAMA.far + '"/>' +
      '<path fill="#000" d="' + MADO_YAMA.near + '"/><path fill="#000" stroke="#000" stroke-width="1.4" d="' + MADO_YAMA.kasumi + '"/></mask>' +
      '<mask id="madoKureNiwa" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" d="' + MADO_YAMA.near + '"/></mask>' +
      // 炉端の連子の光 (Claude, 2026-12-26): the bars of sun lie on the boards, so the 壺 at left and the hanging pot and
      // its 自在鉤 (all as drawn in assets/robata.svg, the pot group at y +18) hide them where they stand in front
      '<filter id="cfHiSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4"/></filter>' +
      '<mask id="cfHiMask" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><rect width="800" height="450" fill="#fff"/>' +
      '<g fill="#000" stroke="#000" stroke-width="2"><path d="M58 300q-4-26 18-30h26q22 4 18 30l-6 20h-50Z"/><ellipse cx="89" cy="272" rx="25" ry="6"/>' +
      '<path d="M400 0V306" stroke-width="7"/><path d="M369 308h62v6h-3q-2 30-28 34q-26-4-28-34h-3Z"/></g></mask>' +
      '<radialGradient id="cfGlow"><stop stop-color="#f2b067" stop-opacity=".55"/><stop offset=".45" stop-color="#e8a060" stop-opacity=".22"/><stop offset="1" stop-color="#e8a060" stop-opacity="0"/></radialGradient>');
    closeFire.innerHTML = '<path class="cf-yuki" clip-path="url(#cfLattice)" d="M60 176Q110 156 160 168T250 158V222H60Z" fill="#f1f3f5"/>' +
      // 窓景の暮色 (see MADO_YAMA): over the snow (it turns rose like the garden's), under the grey veil (never both)
      '<g class="cf-madokure" clip-path="url(#cfLattice)" opacity="0"><g mask="url(#madoKureYama)"><rect x="60" y="150" width="190" height="72" fill="#e6ae94"/></g></g>' +
      '<g class="cf-madoakane" clip-path="url(#cfLattice)" opacity="0"><g mask="url(#madoKureNiwa)"><rect x="60" y="180" width="190" height="42" fill="#e39456"/></g></g>' +
      // 曇り・雨の窓景 (Claude, 2026-12-28): the hills seen through the bars take the veranda garden's grey veil (kumori)
      '<path class="cf-kumori" clip-path="url(#cfLattice)" d="M60 176Q110 156 160 168T250 158V222H60Z" fill="#6a727b" opacity="0"/>' +
      '<ellipse class="cf-glow" cx="400" cy="352" rx="300" ry="150" fill="url(#cfGlow)"/>' +
      '<path class="cf-ash" d="M306 350H494L507 390H293Z" fill="#aaa396"/><path class="cf-ash" d="M330 380q70-14 140 0q-70 10-140 0Z" fill="#c2bcae" opacity=".6"/>' +
      '<g mask="url(#cfHiMask)"><g class="cf-hi" filter="url(#cfHiSoft)"></g></g>' +
      '<path class="cf-steam" d="M390 300q-6-12 2-22q6-8 0-18M410 298q6-10-1-20q-5-8 2-16" fill="none" stroke="#efe7d6" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>' +
      '<g class="cf-flame"><path d="M391 367q-4-12 6-22q1 8 5 11q2-7 0-12q11 9 6 23Z" fill="#f0a24e"/><path d="M396 367q-1-7 4-12q3 6 4 12Z" fill="#fbe1a0"/></g>';
    closeFire.querySelector('.cf-glow').style.mixBlendMode = 'screen';
    for (const t of closeFire.querySelectorAll('.cf-madokure, .cf-madoakane')) t.style.mixBlendMode = 'multiply';
    // laid over #shade (see rohiPool); its colour follows the fire: a flame's warm orange, or the ember's deep red
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<radialGradient id="cfPoolFire"><stop stop-color="#ffb466" stop-opacity=".55"/><stop offset=".45" stop-color="#ef9a52" stop-opacity=".22"/><stop offset="1" stop-color="#ef9a52" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="cfPoolEmber"><stop stop-color="#e2683a" stop-opacity=".8"/><stop offset=".5" stop-color="#b8482c" stop-opacity=".3"/><stop offset="1" stop-color="#b8482c" stop-opacity="0"/></radialGradient>');
    closeFirePool = el('ellipse', { id: 'closeFirePool', transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0, cx: 400, cy: 360, rx: 260, ry: 140, fill: 'url(#cfPoolFire)' });
    closeFirePool.style.mixBlendMode = 'screen';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeFirePool{transition:opacity 1.5s}</style>');
    document.head.insertAdjacentHTML('beforeend', '<style>#closeFire{transition:opacity 1.5s}#closeFire .cf-flame{transform-box:fill-box;transform-origin:50% 100%;animation:cfFlicker 1.9s ease-in-out infinite}' +
      '@keyframes cfFlicker{0%,100%{transform:scale(1,1)}30%{transform:scale(.92,1.1)}65%{transform:scale(1.05,.9)}}@media (prefers-reduced-motion:reduce){#closeFire .cf-flame{animation:none}}</style>');
  }
  // 常灯明 in the 小佛堂 close-up (assets/shrine.svg: lamp dishes at 262,185 and 538,185, 香炉 at 400,304 in art coordinates)
  // and the snow on the hills seen through its 格子窓 (csLattice = the gaps between the bars of the lower two rows).
  const madoClip = id => {
    if (!stage) return null;
    const defs = stage.querySelector('defs') || stage, c = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    c.id = id; c.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')); defs.appendChild(c); return c;
  };
  const madoClipSun = madoClip('madoSkySun'), madoClipMoon = madoClip('madoSkyMoon');
  // 障子越しの日月 (書斎・寝所): through the paper the disc is a soft blot of light, not a crisp edge
  if (stage) (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
    `<filter id="${OBORO.id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${OBORO.blur}"/></filter>`);
  let closeShrinePool = null;
  const closeShrine = stage && el('g', { transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0, id: 'closeShrine' });
  if (closeShrine) {
    const gaps = [[63, 33], [101, 33], [139, 33], [177, 33], [215, 32]];
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<clipPath id="csLattice">' + gaps.map(([x, w]) => '<rect x="' + x + '" y="151" width="' + w + '" height="33"/><rect x="' + x + '" y="189" width="' + w + '" height="30"/>').join('') + '</clipPath>' +
      '<filter id="csHiSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4"/></filter>' +
      // 格子光の遮り (Claude, 2026-12-26): the light lies on the boards, so whatever stands on them in front of the lit
      // floor hides it: the 須弥壇, the 香炉 table and its legs, both 灯台 poles and feet, the shelf at right (all as
      // drawn in assets/shrine.svg). The poles' own shadows (madoHi().kage) are cut out of the cells here too.
      '<mask id="csHiMask" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><rect width="800" height="450" fill="#fff"/>' +
      '<g fill="#000" stroke="#000"><path d="M318 246H482L492 262H308Z M308 262H492V272H308Z M314 272H486L480 296H320Z M302 296H498V306H302Z" stroke="none"/>' +
      '<path d="M346 318H454L460 330H340Z" stroke-width="1"/><path d="M346 330V360M454 330V360" stroke-width="5"/>' +
      '<path d="M262 384V188M538 384V188" stroke-width="5" stroke-linecap="round"/><path d="M250 384h24M526 384h24" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M650 312H770L774 322H646Z" stroke-width="1"/><path d="M654 322v26M766 322v26" stroke-width="4"/></g>' +
      '<path class="cs-kage" d="" fill="none" stroke="#000" stroke-width="4.5" stroke-linecap="round" filter="url(#csHiSoft)"/></mask>' +
      '<radialGradient id="csGlow"><stop stop-color="#f6c47a" stop-opacity=".75"/><stop offset=".4" stop-color="#eab06a" stop-opacity=".3"/><stop offset="1" stop-color="#eab06a" stop-opacity="0"/></radialGradient>');
    const flame = x => '<g class="cs-flame"><path d="M' + (x - 3) + ' 183q-1-8 3-14q4 6 3 14Z" fill="#f2a64e"/><path d="M' + (x - 1.4) + ' 183q0-4 1.4-7q1.6 3 1.4 7Z" fill="#fde7a8"/></g>';
    closeShrine.innerHTML = '<path class="cs-yuki" clip-path="url(#csLattice)" d="M60 176Q110 156 160 168T250 158V222H60Z" fill="#f1f3f5"/>' +
      '<g class="cs-madokure" clip-path="url(#csLattice)" opacity="0"><g mask="url(#madoKureYama)"><rect x="60" y="150" width="190" height="72" fill="#e6ae94"/></g></g>' +
      '<g class="cs-madoakane" clip-path="url(#csLattice)" opacity="0"><g mask="url(#madoKureNiwa)"><rect x="60" y="180" width="190" height="42" fill="#e39456"/></g></g>' +
      '<path class="cs-kumori" clip-path="url(#csLattice)" d="M60 176Q110 156 160 168T250 158V222H60Z" fill="#6a727b" opacity="0"/>' +
      '<ellipse class="cs-glow" cx="262" cy="190" rx="150" ry="120" fill="url(#csGlow)"/><ellipse class="cs-glow" cx="538" cy="190" rx="150" ry="120" fill="url(#csGlow)"/>' +
      '<ellipse class="cs-glow" cx="400" cy="170" rx="70" ry="80" fill="url(#csGlow)" opacity=".7"/>' +
      '<g mask="url(#csHiMask)"><g class="cs-hi" filter="url(#csHiSoft)"></g></g>' + flame(262) + flame(538) +
      '<path class="cs-smoke" d="M400 302q-5-14 2-26q7-12-1-26q-7-14 3-30q6-10 2-22" fill="none" stroke="#e9e4da" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>';
    for (const gl of closeShrine.querySelectorAll('.cs-glow')) gl.style.mixBlendMode = 'screen';
    for (const t of closeShrine.querySelectorAll('.cs-madokure, .cs-madoakane')) t.style.mixBlendMode = 'multiply';
    // over the night shade (see jibutsu().pool): a pool round each lamp, a fainter one on the 地蔵, the flames on top
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<radialGradient id="csPool"><stop stop-color="#ffcf86" stop-opacity=".7"/><stop offset=".35" stop-color="#f0b468" stop-opacity=".28"/><stop offset="1" stop-color="#f0b468" stop-opacity="0"/></radialGradient>');
    closeShrinePool = el('g', { id: 'closeShrinePool', transform: 'translate(0 -10)', 'pointer-events': 'none', opacity: 0 });
    closeShrinePool.innerHTML = '<g class="csp-light"><ellipse cx="262" cy="200" rx="120" ry="130" fill="url(#csPool)"/><ellipse cx="538" cy="200" rx="120" ry="130" fill="url(#csPool)"/>' +
      '<ellipse cx="400" cy="190" rx="90" ry="110" fill="url(#csPool)" opacity=".55"/></g>' + flame(262) + flame(538);
    closeShrinePool.querySelector('.csp-light').style.mixBlendMode = 'screen';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeShrine,#closeShrinePool{transition:opacity 1.5s}#closeShrine .cs-flame,#closeShrinePool .cs-flame{transform-box:fill-box;transform-origin:50% 100%;animation:csFlicker 3.1s ease-in-out infinite}' +
      '#closeShrine .cs-smoke{animation:csSmoke 6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}' +
      '@keyframes csFlicker{0%,100%{transform:scale(1,1)}40%{transform:scale(.95,1.07)}75%{transform:scale(1.03,.95)}}' +
      '@keyframes csSmoke{0%,100%{transform:skewX(0)}50%{transform:skewX(4deg)}}' +
      '@media (prefers-reduced-motion:reduce){#closeShrine .cs-flame,#closeShrinePool .cs-flame,#closeShrine .cs-smoke{animation:none}}</style>');
  }
  // 近景の月明かり: a cool pale wash over the night shade on the ground out of doors (see tsukiakari); on the veranda only
  // on the open garden (csGarden: not the boards under the eave, the shoji or the post)
  let closeMoonPool = null;
  if (stage) {
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<linearGradient id="ctWash" x2="0" y2="1"><stop offset=".25" stop-color="#b9c6da" stop-opacity="0"/><stop offset=".6" stop-color="#b9c6da" stop-opacity=".45"/><stop offset="1" stop-color="#c8d2e0" stop-opacity=".6"/></linearGradient>');
    // 月白・雪明かりは人に被らない (Claude, 2026-12-17): both washes are screened over the night shade, and the shade lies
    // over the people too, so at a bright full moon the wash laid a milky veil on the brothers and the cat (a black robe
    // went grey, the faces chalky) and on the foreground pine trunks. ctHito: everything white less the actors' own
    // silhouettes (live <use> of #tada, #bro, #cat, blackened by ctKuro; an actor away at opacity 0 leaves no hole), so
    // the people keep only the shade's own lift (tsukiakari().lift); csTsukiNiwa-*: the open stream and path less the
    // pines in front (the art's #matsu), like the snow masks.
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<filter id="ctKuro"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter>' +
      '<mask id="ctHito" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><rect width="800" height="450" fill="#fff"/>' +
      '<g filter="url(#ctKuro)">' + TSUKI.hito.map(id => `<use href="#${id}"/>`).join('') + '</g></mask>' +
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csTsukiNiwa-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450">` +
        '<rect width="800" height="450" fill="#fff"/><g transform="translate(0 -10)">' + a.matsu.map(t => `<use href="#csMatsuK" transform="${t}"/>`).join('') + '</g></mask>').join(''));
    closeMoonPool = el('g', { id: 'closeMoonPool', 'pointer-events': 'none', opacity: 0 });
    closeMoonPool.innerHTML = '<g mask="url(#ctHito)"><rect x="0" y="0" width="800" height="450" fill="url(#ctWash)"/></g>';
    closeMoonPool.style.mixBlendMode = 'screen';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeMoonPool{transition:opacity 2s}</style>');
  }
  function drawCloseMoon(scene, g, dark) {
    const t = tsukiakari(g, scene, dark), shade = document.getElementById('shade');
    if (shade && t.lift) shade.setAttribute('opacity', Math.max(0, (parseFloat(shade.getAttribute('opacity')) || 0) - t.lift).toFixed(3));
    if (!closeMoonPool) return;
    if (shade && !closeMoonPool.parentNode) shade.after(closeMoonPool);
    if (scene === 'veranda') closeMoonPool.setAttribute('mask', 'url(#csGarden)');
    else if (YAMA_ART[scene]) closeMoonPool.setAttribute('mask', `url(#csTsukiNiwa-${scene})`); else closeMoonPool.removeAttribute('mask');
    closeMoonPool.setAttribute('opacity', t.wash);
  }
  // 雪明かり in the close-ups: a pale wash over the night shade on the lying snow (see yukiakari); masked like the snow
  // itself — the veranda's open garden (csGarden), the ground of the stream and the path (csYukiNiwa-*)
  let closeYukiPool = null;
  if (stage) {
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<linearGradient id="cyWash" x2="0" y2="1"><stop offset=".3" stop-color="#d4dce8" stop-opacity=".5"/><stop offset="1" stop-color="#e6ebf2"/></linearGradient>');
    closeYukiPool = el('g', { id: 'closeYukiPool', 'pointer-events': 'none', opacity: 0 });
    closeYukiPool.innerHTML = '<g mask="url(#ctHito)"><rect x="0" y="150" width="800" height="300" fill="url(#cyWash)"/></g>';
    closeYukiPool.style.mixBlendMode = 'screen';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeYukiPool{transition:opacity 2s}</style>');
  }
  // 水鉢の月 (suigetsu): over the night shade (screened, like 月白), less the people in front of the basin (ctHito)
  let closeSuigetsu = null;
  if (stage) {
    closeSuigetsu = el('g', { id: 'closeSuigetsu', 'pointer-events': 'none', opacity: 0 });
    closeSuigetsu.innerHTML = '<g mask="url(#ctHito)"><g transform="translate(0 -10)"><g class="kk-suigetsu">' +
      '<ellipse cx="430" cy="329" rx="9" ry="2.6" fill="#e9ecdc" opacity=".35"/><ellipse cx="430" cy="328.8" rx="4" ry="1.8" fill="#fbf7e4"/>' +
      '<path d="M421 331.6h18M425 333.4h10" fill="none" stroke="#e6e8da" stroke-width=".8" stroke-linecap="round" opacity=".6"/></g></g></g>';
    closeSuigetsu.style.mixBlendMode = 'screen';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeSuigetsu{transition:opacity 2s}' +
      '.kk-suigetsu{transform-box:fill-box;transform-origin:center;animation:kkSuigetsu 1.35s linear infinite}' +
      '@keyframes kkSuigetsu{0%,58%{transform:scale(1,1)}66%{transform:scale(1.4,.8)}82%{transform:scale(.9,1.1)}100%{transform:scale(1,1)}}' +
      '@media (prefers-reduced-motion:reduce){.kk-suigetsu{animation:none}}</style>');
  }
  function drawCloseSuigetsu(scene, g, prev, dark) {
    if (!closeSuigetsu) return;
    const shade = document.getElementById('shade');
    if (shade && !closeSuigetsu.parentNode) shade.after(closeSuigetsu);
    const m = scene === 'kakei' ? suigetsu(g, prev, dark) : { op: 0 };
    if (m.op) {
      const [halo, disc] = closeSuigetsu.querySelectorAll('ellipse');
      disc.setAttribute('rx', m.rx); halo.setAttribute('rx', +(m.rx * 2).toFixed(1));
      closeSuigetsu.querySelector('.kk-suigetsu').setAttribute('transform', `translate(${m.dx} 0)`);
    }
    closeSuigetsu.setAttribute('opacity', m.op);
  }
  function drawCloseYuki(scene, g, prev, dark) {
    if (!closeYukiPool) return;
    const y = yukiakari(g, prev, scene, dark), shade = document.getElementById('shade');
    if (shade && !closeYukiPool.parentNode) shade.after(closeYukiPool);
    if (y.glow) closeYukiPool.setAttribute('mask', scene === 'veranda' ? 'url(#csYukiGarden)' : `url(#csYukiNiwa-${scene})`);
    closeYukiPool.setAttribute('opacity', y.glow);
  }
  function drawMadoKure(root, c, g) {
    const k = madoKure(g);
    for (const [cls, t] of [['madokure', k.yama], ['madoakane', k.niwa]]) {
      const n = root.querySelector('.' + c + '-' + cls);
      n.setAttribute('opacity', t.op); n.querySelector('rect').setAttribute('fill', t.color);
    }
  }
  function drawCloseShrine(on, g, cast, dark, prev) {
    if (!closeShrine) return;
    if (!on) { closeShrine.setAttribute('opacity', 0); if (closeShrinePool) closeShrinePool.setAttribute('opacity', 0); return; }
    const yk = yuki(g, prev);
    closeShrine.querySelector('.cs-yuki').setAttribute('opacity', (.85 * yk.lying * (1 - .6 * dark)).toFixed(3));
    closeShrine.querySelector('.cs-kumori').setAttribute('opacity', madoKumori(g, yk));
    drawMadoKure(closeShrine, 'cs', g);
    const hi = madoHi(g), hiEl = closeShrine.querySelector('.cs-hi');
    hiEl.innerHTML = hi.cells.map(c => '<path d="M' + c.map(p => p.join(' ')).join('L') + 'Z"/>').join('');
    hiEl.setAttribute('fill', hidamariIro(g).floor); hiEl.setAttribute('opacity', (.42 * hi.k).toFixed(3));
    const kageEl = stage.querySelector('#csHiMask .cs-kage');
    if (kageEl) kageEl.setAttribute('d', hi.kage.map(([x0, y0, x1, y1]) => 'M' + x0 + ' ' + y0 + 'L' + x1 + ' ' + y1).join(''));
    const j = jibutsu(dark, cast);
    for (const gl of closeShrine.querySelectorAll('.cs-glow')) gl.style.opacity = j.glow;
    closeShrine.querySelector('.cs-smoke').style.display = j.smoke ? '' : 'none';
    if (closeShrinePool) {
      const shade = document.getElementById('shade');
      if (shade && !closeShrinePool.parentNode) shade.after(closeShrinePool);
      closeShrinePool.setAttribute('opacity', j.pool);
    }
    closeShrine.setAttribute('opacity', 1);
  }
  function drawCloseFire(on, g, cast, dark, prev) {
    if (!closeFire) return;
    if (!on) { closeFire.setAttribute('opacity', 0); if (closeFirePool) closeFirePool.setAttribute('opacity', 0); return; }
    // the hills seen through the 連子窓 whiten with the same lying snow as the map (yuki), dimmed after dark
    const yk = yuki(g, prev);
    closeFire.querySelector('.cf-yuki').setAttribute('opacity', (.85 * yk.lying * (1 - .6 * dark)).toFixed(3));
    closeFire.querySelector('.cf-kumori').setAttribute('opacity', madoKumori(g, yk));
    drawMadoKure(closeFire, 'cf', g);
    const f = rohi(g, cast), rk = roKurasa(g, dark);
    closeFire.querySelector('.cf-glow').setAttribute('opacity', (Math.max(f.fire, f.ember * .5) * (.45 + .55 * rk)).toFixed(3));
    if (closeFirePool) {
      const shade = document.getElementById('shade');
      if (shade && !closeFirePool.parentNode) shade.after(closeFirePool);
      // a live fire's pool is wide and reaches the faces; the 埋み火's stays low in the pit
      const [rx, ry, cy] = f.fire ? [260, 140, 352] : [150, 60, 372];
      closeFirePool.setAttribute('rx', rx); closeFirePool.setAttribute('ry', ry); closeFirePool.setAttribute('cy', cy);
      closeFirePool.setAttribute('fill', f.fire ? 'url(#cfPoolFire)' : 'url(#cfPoolEmber)');
      closeFirePool.setAttribute('opacity', rohiPool(f, rk));
    }
    // 炉端の連子の光: the window's bars of sun on the boards, as the 小佛堂's lattice light (madoHi)
    const hi = madoHi(g, 'robata'), hiEl = closeFire.querySelector('.cf-hi');
    hiEl.innerHTML = hi.cells.map(c => '<path d="M' + c.map(p => p.join(' ')).join('L') + 'Z"/>').join('');
    hiEl.setAttribute('fill', hidamariIro(g).floor); hiEl.setAttribute('opacity', (.42 * hi.k).toFixed(3));
    for (const a of closeFire.querySelectorAll('.cf-ash')) a.style.display = f.ash ? '' : 'none';
    for (const c of closeFire.querySelectorAll('.cf-flame, .cf-steam')) c.style.display = f.fire ? '' : 'none'; // the pot simmers only over a live fire
    closeFire.setAttribute('opacity', 1);
  }
  // 障子の日差し in the close-ups (study, bedroom): sunlit paper below the eave's shadow line, and a soft warm patch on the
  // tatami that reaches deeper as the sun gets lower. Window rects are the scene art's, in stage coordinates (art at y -10).
  // 曇り・雨の炉端と小佛堂 (Claude, 2026-12-29): these two rooms have open lattice windows, not paper shoji, and had no
  // grey-day dimming at all: a rainy or snowy morning by the hearth was exactly as bright inside as a clear one (only
  // the hills between the bars greyed, madoKumori). They now take the same room dim as the study and the bedroom
  // (#closeKumori, .2 × kumoriShoji: rain 1, cloud .6, falling snow .5, faded out between 4° and −2°), with no paper layer.
  const KUMORI_ROOMS = ['robata', 'shrine'];
  const WIN = { study: { x0: 50, x1: 310, top: 25, bottom: 255, floor: 290 }, bedroom: { x0: 55, x1: 276, top: 33, bottom: 243, floor: 280 } };
  const closeSun = stage && el('g', { 'pointer-events': 'none', opacity: 0, id: 'closeSun' });
  if (closeSun) {
    (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
      '<filter id="csSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '<filter id="csEdge" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0 4"/></filter>' +
      '<filter id="csSharp" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<pattern id="csSudare" width="8" height="4" patternUnits="userSpaceOnUse"><rect width="8" height="2.2" fill="#fff0c4"/></pattern>' +
      '<filter id="csBand" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="2 5"/></filter>' +
      '<filter id="csYugeBlur" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
      // the veranda boards of assets/veranda.svg (art at y -10): light stays on the boards, never on the garden
      '<clipPath id="csBoards"><path d="M0 310H470L540 440H0Z"/></clipPath>' +
      // the open garden of veranda.svg: its ground, less the boards, the shoji (x 0–190) and the open-side post (x 440)
      '<mask id="csGarden" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" d="M0 250Q180 180 390 230T800 200V440H0Z"/>' +
      '<path fill="#000" d="M0 310H470L540 440H0Z M0 40H194V312H0Z M429 40H451V312H429Z"/></mask>' +
      // 雪は幹に積もらない (Claude, 2026-12-26): the lying snow on the veranda garden, less what stands on it — the five pines
      // (the art's #matsu, as csYukiNiwa-* leave out the pines of the stream and the path) and the camellia's trunk, boughs
      // and leaves — so the snow wash no longer whitens their trunks where they meet the ground. Art coordinates (y −10).
      '<mask id="csYukiGarden" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" d="M0 250Q180 180 390 230T800 200V440H0Z"/>' +
      '<path fill="#000" d="M0 310H470L540 440H0Z M0 40H194V312H0Z M429 40H451V312H429Z"/><g transform="translate(0 -10)">' +
      ENGAWA_MATSU.map(t => `<use href="#csMatsuK" transform="${t}"/>`).join('') +
      '<path d="M742 300q-6-60 10-110q6-30-6-70M748 220q20-14 40-18M750 170q-22-10-40-30M744 250q-18-8-34-6" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round"/>' +
      ENGAWA_TSUBAKI.map(t => `<path transform="${t}" d="M-10 0q10-7 20 0q-10 7-20 0Z" fill="#000" stroke="#000"/>`).join('') + '</g></mask>' +
      // 日陰の霜: the shade of the five pines and of the house beside the boards, on the same ground (csYukiGarden inside)
      '<filter id="csKageSoft" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="5 3"/></filter>' +
      '<mask id="csShimoKage" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g fill="#fff" filter="url(#csKageSoft)">' +
      '<rect x="-20" y="292" width="500" height="22"/><g transform="translate(0 -10)">' +
      ENGAWA_MATSU.map(t => `<ellipse transform="${t}" cx="18" cy="9" rx="44" ry="9"/>`).join('') + '</g></g></mask>' +
      // veranda.svg coordinates (the art sits at y −10): far range white, near range grey, everything in front black
      '<mask id="csYama" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">' +
      '<path fill="#fff" d="M0 190Q100 60 200 135T400 110T600 125T800 80V290H0Z"/><path fill="#808080" d="M0 220Q110 130 220 190T430 155T640 180T800 130V300H0Z"/>' +
      '<path fill="#000" d="M183 168H707a13 13 0 0 1 0 26H183a13 13 0 0 1 0-26ZM311 186H549a11 11 0 0 1 0 22H311a11 11 0 0 1 0-22Z"/>' +
      '<path fill="#000" d="M0 260Q180 190 390 240T800 210V450H0Z M0 0H520L475 55H0Z M0 48H485V65H0Z M0 65H194V322H0Z M429 50H451V322H429Z"/></g></mask>' +
      // 雪明かり: the snow-covered garden, a touch whiter near the house, and its light thrown back onto the outer boards
      // the same for the stream and the pine path; the pines in front masked by their silhouette (the art's #matsu)
      '<g id="csMatsuK"><path d="M0 0Q-14-29-5-61q4-16 2-37m0 41q16-18 36-25m-39 25q-13-17-33-23" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M-47-81q19-17 33-13q16-4 28 6q-10 10-30 10q-16 4-31-3Zm15-22q14-16 32-15q21-4 35 10q-13 12-39 11q-17 2-28-6ZM0-75q20-15 40-14q14 0 26 10q-17 13-39 10q-17 2-27-6Z" fill="#000" stroke="#000" stroke-width="2.5"/></g>' +
      '<g id="csMatsuW"><path d="M0 0Q-14-29-5-61q4-16 2-37m0 41q16-18 36-25m-39 25q-13-17-33-23" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M-47-81q19-17 33-13q16-4 28 6q-10 10-30 10q-16 4-31-3Zm15-22q14-16 32-15q21-4 35 10q-13 12-39 11q-17 2-28-6ZM0-75q20-15 40-14q14 0 26 10q-17 13-39 10q-17 2-27-6Z" fill="#fff" stroke="#fff" stroke-width="2.5"/></g>' +
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csYama-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">` +
        `<path fill="#fff" d="${a.far}"/>` + (a.mid ? `<path fill="#808080" d="${a.mid}"/>` : '') +
        `<path fill="#000" stroke="#000" stroke-width="3" d="${a.kasumi}"/><path fill="#000" stroke="#000" stroke-width="3" d="${a.ground}"/>` +
        a.matsu.map(t => `<use href="#csMatsuK" transform="${t}"/>`).join('') + '</g></mask>').join('') +
      // 雪 on the ground of the stream and the pine path: the ground white, the water and the pines in front of it black
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csYukiNiwa-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">` +
        `<path fill="#fff" d="${a.ground}"/>` + (a.snowy || '') + (a.keep || '') + (a.water ? `<path fill="#000" d="${a.water}"/>` : '') + a.matsu.map(t => `<use href="#csMatsuK" transform="${t}"/>`).join('') + '</g></mask>').join('') +
      // 日陰の霜・近景 (Claude, 2026-12-30): the shade of the pines of the stream and the path, the veranda's shape (csShimoKage) on
      // each pine's foot. The two close-ups give no bearing of their own, so the low morning sun is taken as the veranda's.
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csShimoKage-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g fill="#fff" filter="url(#csKageSoft)">` +
        '<g transform="translate(0 -10)">' + a.matsu.map(t => `<ellipse transform="${t}" cx="18" cy="9" rx="44" ry="9"/>`).join('') + '</g></g></mask>').join('') +
      // 入り日 on the ground of the stream and the pine path: ground and its pines full, the water a third (NIWA_WATER)
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csNiwa-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">` +
        `<path fill="#fff" d="${a.ground}"/>` + a.matsu.map(t => `<use href="#csMatsuW" transform="${t}"/>`).join('') +
        (a.water ? `<path fill="${mixHex('#000000', '#ffffff', NIWA_WATER)}" d="${a.water}"/>` : '') + '</g></mask>').join('') +
      // 曇り・雨の水辺・松径: the same ground and pines, the water more than a third (it shows the grey sky, see kumoriNiwa)
      Object.entries(YAMA_ART).map(([room, a]) => `<mask id="csKumoriNiwa-${room}" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">` +
        `<path fill="#fff" d="${a.ground}"/>` + a.matsu.map(t => `<use href="#csMatsuW" transform="${t}"/>`).join('') +
        (a.water ? `<path fill="${mixHex('#000000', '#ffffff', KUMORI_WATER)}" d="${a.water}"/>` : '') + '</g></mask>').join('') +
      // 雨の水輪: the stream's water less its three stones; on the path, its puddles
      `<mask id="csMizuwa-stream" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)">` +
        `<path fill="#fff" d="${YAMA_ART.stream.water}"/><g fill="#000">${MIZUWA.stream.stones}</g></g></mask>` +
      `<mask id="csMizuwa-pines" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><g transform="translate(0 -10)" fill="#fff">` +
        MIZUWA.pines.puddles.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('') + '</g></mask>' +
      `<mask id="csMizuwa-kakei" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" transform="translate(0 -10)" d="${YAMA_ART.kakei.water}"/></mask>` +
      `<mask id="csNureMichi" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="450"><path fill="#fff" transform="translate(0 -10)" d="${MIZUWA.pines.path}"/></mask>` +
      // 霜の粒: short pale flecks, staggered, a little denser than the snow's smooth white
      '<pattern id="csShimoTen" width="14" height="8" patternUnits="userSpaceOnUse"><g fill="#f6f9fa">' +
        '<rect x="1" y="1" width="2.4" height=".9" rx=".45"/><rect x="8" y="2.6" width="1.8" height=".8" rx=".4"/>' +
        '<rect x="4.5" y="5.2" width="2.2" height=".9" rx=".45"/><rect x="11" y="6.4" width="1.6" height=".7" rx=".35"/></g></pattern>' +
      '<linearGradient id="csYukiGround" x2="0" y2="1"><stop offset=".1" stop-color="#f3f5f8" stop-opacity=".75"/><stop offset=".8" stop-color="#fbfbf9"/></linearGradient>' +
      '<linearGradient id="csYukiRefl" x2="0" y2="1"><stop offset=".05" stop-color="#eef2f8"/><stop offset=".8" stop-color="#eef2f8" stop-opacity=".15"/></linearGradient>');
    closeSun.innerHTML = '<rect class="cs-kumori-paper" fill="#a3abb5" filter="url(#csEdge)"/>' +
      '<rect class="cs-shade" fill="#6f6658" filter="url(#csEdge)"/><rect class="cs-paper" fill="#fff1c9" filter="url(#csEdge)"/>' +
      '<path class="cs-floor" fill="#ffe7ad" filter="url(#csSoft)"/>' +
      '<path class="cs-sudare" fill="url(#csSudare)" filter="url(#csSharp)"/><path class="cs-sukima" fill="#fff0c4" filter="url(#csSharp)"/>' +
      '<g class="cs-engawa" mask="url(#csGarden)"><rect class="cs-teri" x="0" y="170" width="800" height="270" fill="#fff4d6"/>' +
      '<rect class="cs-dull" x="0" y="170" width="800" height="270" fill="#6a727b"/>' +
      '<rect class="cs-yuki" x="0" y="170" width="800" height="270" fill="url(#csYukiGround)" mask="url(#csYukiGarden)"/></g>' +
      // 庭の霜 (SHIMO) and the longer 日陰の霜: their own groups, as the stream's and the path's
      '<g class="cs-engawa cs-shimo-engawa" mask="url(#csGarden)" opacity="0"><g mask="url(#csYukiGarden)">' +
        '<rect x="0" y="170" width="800" height="270" fill="#dfe7eb" opacity=".34"/><rect x="0" y="170" width="800" height="270" fill="url(#csShimoTen)" opacity=".75"/></g></g>' +
      '<g class="cs-engawa cs-shimo-kage" mask="url(#csGarden)" opacity="0"><g mask="url(#csYukiGarden)"><g mask="url(#csShimoKage)">' +
        '<rect x="0" y="170" width="800" height="270" fill="#dfe7eb" opacity=".34"/><rect x="0" y="170" width="800" height="270" fill="url(#csShimoTen)" opacity=".75"/></g></g></g>' +
      // 雨落ち: its own masked group, multiplied as a whole
      (() => { const a = amaochi(); return '<g class="cs-engawa cs-amaochi" mask="url(#csGarden)" opacity="0" fill="#4f4a3c">' +
        `<path d="${a.strip}" filter="url(#csBand)" opacity=".8"/>` + a.pits.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('') + '</g>'; })() +
      // 入り日の庭: its own masked group, multiplied as a whole (inside the group above a blend would only see the group)
      '<g class="cs-engawa cs-akane" mask="url(#csGarden)" opacity="0"><rect x="0" y="170" width="800" height="270" fill="#e39456"/></g>' +
      // 遠山の暮色: the two ranges of veranda.svg (the near one at half strength), less the gold 霞, garden, shoji, post and eave
      '<g class="cs-engawa cs-tooyama" mask="url(#csYama)" opacity="0"><rect x="0" y="40" width="800" height="260" fill="#e6ae94"/></g>' +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-tooyama-${room}" mask="url(#csYama-${room})" opacity="0"><rect x="0" y="0" width="800" height="320" fill="#e6ae94"/></g>`).join('') +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-akane-${room}" mask="url(#csNiwa-${room})" opacity="0"><rect x="0" y="150" width="800" height="300" fill="#e39456"/></g>`).join('') +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-dull-${room}" mask="url(#csKumoriNiwa-${room})" opacity="0"><rect x="0" y="150" width="800" height="300" fill="#6a727b"/></g>`).join('') +
      // 雨の水輪・濡れ道 (MIZUWA): the wet path, then the puddles, then the rings, all in the art's own units
      '<g class="cs-pines cs-nure-pines" opacity="0"><rect class="cs-nure-michi" x="0" y="250" width="800" height="200" fill="#5e5242" opacity=".28" mask="url(#csNureMichi)"/>' +
        '<g transform="translate(0 -10)">' + MIZUWA.pines.puddles.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8f9ca4" stroke="#4e4638" stroke-width="1"/>`).join('') +
        // 水溜まりの照り: once the sky has cleared, one short pale streak of it lies on each puddle, toward its far side
        '<path class="cs-nure-teri" opacity="0" fill="none" stroke="#f2f7f8" stroke-width="1.3" stroke-linecap="round" d="' +
        MIZUWA.pines.puddles.map(([x, y, rx, ry]) => `M${x - rx * .55} ${y - ry * .35}L${x - rx * .1} ${y - ry * .45}`).join('') + '"/></g></g>' +
      // 雨後の濁り川 (MIZUWA.stream): in rain and through the day after, the water clouded toward 黄土 and a little foam at the stones
      '<g class="cs-stream cs-nigori-stream" opacity="0"><rect x="0" y="150" width="800" height="300" fill="#a89468" mask="url(#csMizuwa-stream)"/>' +
        '<path class="cs-nigori-awa" transform="translate(0 -10)" fill="none" stroke="#f1efe4" stroke-width="1.6" stroke-linecap="round" d="' + MIZUWA.stream.awa + '"/></g>' +
      '<g class="cs-stream cs-mizuwa-stream" opacity="0" mask="url(#csMizuwa-stream)"><g transform="translate(0 -10)" fill="none" stroke="#e6eef0" stroke-width="1.4">' +
        MIZUWA.stream.rings.map(mizuwaRing).join('') + '</g></g>' +
      '<g class="cs-pines cs-mizuwa-pines" opacity="0" mask="url(#csMizuwa-pines)"><g transform="translate(0 -10)" fill="none" stroke="#eef2f2" stroke-width="1.1">' +
        MIZUWA.pines.puddles.map(([x, y, rx], i) => mizuwaRing([x + (i % 2 ? 5 : -6), y, Math.round(rx * .45)], i + 3)).join('') + '</g></g>' +
      '<g class="cs-kakei cs-mizuwa-kakei" opacity="0" mask="url(#csMizuwa-kakei)"><g transform="translate(0 -10)" fill="none" stroke="#e6eef0" stroke-width="1">' +
        MIZUWA.kakei.rings.map((r, i) => mizuwaRing(r, i + 5)).join('') + '</g></g>' +
      // 懸樋の冬: 薄氷 over the 水鉢 less the hole the drip keeps open (even-odd), a few white cracks and the far rim's
      // gleam; then the icicles under the bamboo just up from its mouth (the pipe's underside rises 1 in 3 to the right)
      (() => { const [hx, hy, hr, hry] = KAKEI.hole;
        return '<g class="cs-kakei cs-koori-kakei" opacity="0" transform="translate(0 -10)">' +
          `<path fill-rule="evenodd" fill="#dbe7ea" fill-opacity=".78" d="${YAMA_ART.kakei.water}M${hx - hr} ${hy}a${hr} ${hry} 0 1 0 ${2 * hr} 0a${hr} ${hry} 0 1 0 ${-2 * hr} 0Z"/>` +
          '<path fill="none" stroke="#f8fbfb" stroke-width=".8" stroke-linecap="round" d="M391 330l12-2l8 2.5M452 325.5l8 2.6l9-.8M414 334.5l7-1.6l5 1M463 332l-6 1.6"/>' +
          '<path fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7" d="M394 325.6q36-5.4 72 0"/>' +
          `<ellipse cx="${hx}" cy="${hy}" rx="${hr}" ry="${hry}" fill="none" stroke="#f4f8f8" stroke-width=".7" opacity=".8"/></g>`; })() +
      '<g class="cs-kakei cs-tsurara-kakei" opacity="0" transform="translate(0 -10)" fill="#eef6f8" stroke="#86a9b4" stroke-width=".6" stroke-linejoin="round">' +
        [[447, 9], [452.5, 6.5], [458, 8], [464, 4.5]].map(([x, l]) => { const y = 287.3 - (x - 441) / 3;
          return `<path d="M${x - 1.7} ${y.toFixed(1)}L${x + 1.7} ${(y - 1.1).toFixed(1)}L${(x + .3).toFixed(1)} ${(y + l).toFixed(1)}Z"/>`; }).join('') + '</g>' +
      // 軒の雫: at each drip point a bead that swells, lets go and falls to the bank, where the drip has already melted a
      // small grey pit in the snow and each drop throws a tiny splash (csNoki0–2, one per fall height)
      '<g class="cs-kakei cs-noki-kakei" opacity="0" transform="translate(0 -10)">' +
        NOKI.map(([x, y, gy, dt], i) => `<ellipse cx="${x}" cy="${gy}" rx="6" ry="1.7" fill="#7f8d94" opacity=".42"/>` +
          `<ellipse class="cs-noki-drop" cx="${x}" cy="${y + 2.2}" rx="1.9" ry="2.6" fill="#f2f7f8" stroke="#6f95a2" stroke-width=".7" style="animation:csNoki${i} ${dt}s cubic-bezier(.55,0,1,1) ${(-i * 1.1).toFixed(1)}s infinite"/>` +
          `<ellipse class="cs-noki-splash" cx="${x}" cy="${gy - .6}" rx="4.2" ry="1.2" fill="none" stroke="#f4f8f8" stroke-width="1" style="animation:csNokiHane ${dt}s linear ${(-i * 1.1).toFixed(1)}s infinite"/>`).join('') + '</g>' +
      // 朝の湯気: soft wisps that leave the water, lean a little, widen and thin out as they rise (csYuge, staggered; the
      // basin pair in its own group so thin ice can damp it). Blurred so they read as breath, not brush lines.
      '<g class="cs-kakei cs-yuge-kakei" opacity="0" transform="translate(0 -10)" fill="none" stroke="#f6f8f6" stroke-linecap="round" filter="url(#csYugeBlur)">' +
        [['hole', YUGE.hole], ['basin', YUGE.basin]].map(([k, ws]) => `<g class="cs-yuge-${k}">` + ws.map(([x, y, dt], i) =>
          `<path class="cs-yuge-wisp" d="M${x} ${y}c-4-8 6-13 1-21s-7-12 2-20" stroke-width="${k === 'hole' ? 5.5 : 4.5}" style="animation:csYuge ${dt}s ease-out ${(-(i * 2.9 + (k === 'hole' ? 0 : 1.6))).toFixed(1)}s infinite"/>` +
          `<path class="cs-yuge-wisp" d="M${x + 5} ${y + 1}c3-7-4-12 0-18s5-11-1-17" stroke-width="3.6" style="animation:csYuge ${(dt * 1.2).toFixed(1)}s ease-out ${(-(i * 3.7 + 4.2)).toFixed(1)}s infinite"/>`).join('') + '</g>').join('') +
        // and a low breath lying on the water itself, under the wisps
        '<ellipse class="cs-yuge-moya" cx="433" cy="322" rx="38" ry="6" fill="#f6f8f6" stroke="none" opacity=".4"/></g>' +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-shimo-${room}" mask="url(#csYukiNiwa-${room})" opacity="0">` +
        '<rect x="0" y="150" width="800" height="300" fill="#dfe7eb" opacity=".34"/><rect x="0" y="150" width="800" height="300" fill="url(#csShimoTen)" opacity=".75"/></g>').join('') +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-shimokage-${room}" mask="url(#csYukiNiwa-${room})" opacity="0"><g mask="url(#csShimoKage-${room})">` +
        '<rect x="0" y="150" width="800" height="300" fill="#dfe7eb" opacity=".34"/><rect x="0" y="150" width="800" height="300" fill="url(#csShimoTen)" opacity=".75"/></g></g>').join('') +
      Object.keys(YAMA_ART).map(room => `<g class="cs-${room} cs-yuki-${room}" mask="url(#csYukiNiwa-${room})" opacity="0"><rect x="0" y="150" width="800" height="300" fill="url(#csYukiGround)"/></g>`).join('') +
      // 近景の松の雪: the map's pine caps (PINE_TOP, the crown's own highlight line) on the pines in front of the stream and
      // the path, in the art's own transforms; drawn in the art's units, so the near, big pines get the heavier load
      Object.entries(YAMA_ART).map(([room, a]) => `<g class="cs-${room} cs-matsuyuki-${room}" opacity="0" fill="none" stroke="#ece8de" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -10)">` +
        a.matsu.map(t => `<path transform="${t} translate(0 -2.2)" d="${PINE_TOP}"/>`).join('') + '</g>').join('') +
      // 軒の雪: a roof in the close-up that the ground masks (y ≥ 150) cannot reach — only the 懸樋's 小佛堂 so far
      Object.entries(YAMA_ART).filter(([, a]) => a.yane).map(([room, a]) => `<g class="cs-${room} cs-yane-${room}" opacity="0" transform="translate(0 -10)">` +
        `<path d="${a.yane}" fill="#f1f2ef" stroke="#a9b5bf" stroke-width=".9" stroke-linejoin="round"/>` +
        `<path d="M2 90.5C26 96.5 56 105.5 86 116.5Q104 123 115 128" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/></g>`).join('') +
      // 松の露: drops under the needle pads, the clear morning after rain
      Object.entries(YAMA_ART).map(([room, a]) => `<g class="cs-${room} cs-tsuyu-${room}" opacity="0" fill="#f3f8f6" stroke="#9fb7b0" stroke-width=".35" transform="translate(0 -10)">` +
        a.matsu.map(t => `<g transform="${t}">` + TSUYU.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".85" ry="1.05"/>`).join('') + '</g>').join('') + '</g>').join('') +
      '<g class="cs-engawa" clip-path="url(#csBoards)"><rect class="cs-cool" x="0" y="300" width="560" height="150" fill="#7d8088" filter="url(#csBand)"/>' +
      '<path class="cs-wet" d="M-10 300H472L548 452H514L450 336H-10Z" fill="#6b5b49" filter="url(#csBand)"/>' +
      '<rect class="cs-yukiref" x="0" y="300" width="560" height="150" fill="url(#csYukiRefl)" filter="url(#csBand)"/>' +
      '<path class="cs-band" fill="#ffe3a3" filter="url(#csBand)"/>' +
      '<path class="cs-post" fill="#5d4a36" filter="url(#csBand)"/></g>';
    closeSun.querySelector('.cs-shade').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-kumori-paper').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-floor').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-sukima').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-sudare').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-band').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-post').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-teri').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-cool').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-wet').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-yukiref').style.mixBlendMode = 'screen';
    closeSun.querySelector('.cs-akane').style.mixBlendMode = 'multiply';
    closeSun.querySelector('.cs-amaochi').style.mixBlendMode = 'multiply';
    for (const t of closeSun.querySelectorAll('.cs-tooyama, [class*="cs-tooyama-"], [class*="cs-akane-"]')) t.style.mixBlendMode = 'multiply';
    document.head.insertAdjacentHTML('beforeend', '<style>#closeSun{transition:opacity 2s}</style>');
    closeSun.querySelector('.cs-nure-pines rect').style.mixBlendMode = 'multiply';
    document.head.insertAdjacentHTML('beforeend', '<style>.cs-mizuwa-ring{transform-box:fill-box;transform-origin:center;' +
      'animation:csMizuwa 1.9s ease-out infinite}@keyframes csMizuwa{0%{transform:scale(.15);opacity:0}15%{opacity:1}100%{transform:scale(1);opacity:0}}' +
      '@media (prefers-reduced-motion:reduce){.cs-mizuwa-ring{animation:none;transform:scale(.6);opacity:.7}}</style>');
    // 朝の湯気: rise about 38 units, drifting a little right and widening, in and out of sight; held, faint, for reduced motion
    document.head.insertAdjacentHTML('beforeend', '<style>@keyframes csYuge{0%{transform:translate(0,2px) scale(.7,.6);opacity:0}' +
      '25%{opacity:.9}100%{transform:translate(6px,-38px) scale(1.7,1.25);opacity:0}}' +
      '@keyframes csYugeMoya{0%,100%{opacity:.28}50%{opacity:.48}}.cs-yuge-moya{animation:csYugeMoya 11s ease-in-out infinite}' +
      '.cs-yuge-wisp{transform-box:fill-box;transform-origin:center bottom}' +
      '@media (prefers-reduced-motion:reduce){.cs-yuge-wisp{animation:none!important;opacity:.5;transform:translate(2px,-10px) scale(1.1,.9)}.cs-yuge-moya{animation:none!important}}</style>');
    // 軒の雫: hang and swell (0–55%), fall (55–80%, to the bank), gone; the splash as the drop lands. Still for reduced motion.
    document.head.insertAdjacentHTML('beforeend', '<style>' + NOKI.map(([, y, gy], i) => `@keyframes csNoki${i}{0%{transform:translateY(0) scale(.5);opacity:0}` +
      `15%{opacity:.95}55%{transform:translateY(0) scale(1.1);opacity:.95}80%{transform:translateY(${(gy - y - 4).toFixed(1)}px) scale(.85,1.5);opacity:.95}81%,100%{transform:translateY(${(gy - y - 4).toFixed(1)}px);opacity:0}}`).join('') +
      '@keyframes csNokiHane{0%,79%{transform:scale(.2);opacity:0}82%{opacity:.9}100%{transform:scale(1.3);opacity:0}}' +
      '.cs-noki-drop,.cs-noki-splash{transform-box:fill-box;transform-origin:center top}.cs-noki-splash{transform-origin:center}' +
      '@media (prefers-reduced-motion:reduce){.cs-noki-drop,.cs-noki-splash{animation:none!important}.cs-noki-splash{opacity:0}}</style>');
  }
  // 曇り・雨の障子: the room's own dimming sits right under the people (above the furniture, the hanging scroll and the
  // study bay, which are drawn over closeSun), so the whole room darkens together and nothing is left a lighter patch
  const closeKumori = stage && el('rect', { x: 0, y: 0, width: 800, height: 450, fill: '#858b93', opacity: 0, id: 'closeKumori', 'pointer-events': 'none' });
  if (closeKumori) { closeKumori.style.mixBlendMode = 'multiply'; closeKumori.style.transition = 'opacity 2s'; }
  // 月白 in the close-up: behind the scene art, so it shows only where the art leaves sky open
  // (its own gradient: the map's defs are inside an SVG that is display:none while a close-up is open)
  if (stage) (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
    '<radialGradient id="clTsuki"><stop stop-color="#e4e3d2" stop-opacity=".8"/><stop offset=".55" stop-color="#c9cdc4" stop-opacity=".32"/><stop offset="1" stop-color="#c9cdc4" stop-opacity="0"/></radialGradient>');
  const closeWhite = stage && el('ellipse', { rx: 150, ry: 70, fill: 'url(#clTsuki)', opacity: 0, id: 'closeTsuki', 'pointer-events': 'none' });
  const stageMoon = stage && stage.querySelector('#moon');
  if (closeWhite && stageMoon) stageMoon.before(closeWhite);
  // 曙の雲: behind the scene art, in front of the sun (the bands lie across a disc still low on the ridge)
  if (stage) (stage.querySelector('defs') || stage).insertAdjacentHTML('beforeend',
    '<linearGradient id="clAkebono" x2="0" y2="1"><stop offset=".25"/><stop offset="1"/></linearGradient>');
  const closeAkebono = stage && el('g', { fill: 'url(#clAkebono)', opacity: 0, id: 'closeAkebono', 'pointer-events': 'none' });
  if (closeAkebono && stageMoon) stageMoon.before(closeAkebono);
  let akebonoScene = null;
  function drawCloseAkebono(g) {
    if (!closeAkebono || !closeAkebono.isConnected) return;
    const scene = stage.dataset.scene, bands = AKEBONO.bands[scene], a = bands ? akebono(g) : { op: 0 };
    closeAkebono.setAttribute('opacity', a.op);
    closeAkebono.style.display = a.op > 0 ? '' : 'none';
    if (!a.op) return;
    if (akebonoScene !== scene) { closeAkebono.innerHTML = bands.map(akebonoBand).join(''); akebonoScene = scene; }
    closeAkebono.setAttribute('transform', `translate(${a.dx} 0)`);
    const st = stage.querySelectorAll('#clAkebono stop');
    st[0].setAttribute('stop-color', a.top); st[1].setAttribute('stop-color', a.under);
  }
  function drawCloseWhite(g, k) {
    if (!closeWhite || !closeWhite.isConnected || typeof window.skyPos !== 'function') return;
    const p = window.skyPos(g.moon.az, 0);
    closeWhite.setAttribute('cx', p.x.toFixed(1)); closeWhite.setAttribute('cy', (p.y - 12).toFixed(1));
    closeWhite.setAttribute('opacity', k);
  }
  // the boards run 130 px from the outer edge (y 310) to the bottom of the frame for the 0.9 m; the open side slants out
  const BOARDS = { y0: 310, y1: 440, x0: 470, x1: 540, post: 440, postW: 16, pxH: 200 };
  function drawEngawa(g, prev) {
    const sh = engawaSun(g), tk = teriKaeshi(g), km = kumori(g), yk = yuki(g, prev);
    closeSun.querySelector('.cs-teri').setAttribute('opacity', (.3 * tk.glare).toFixed(3));
    closeSun.querySelector('.cs-dull').setAttribute('opacity', (.4 * km.dull * (1 - yk.lying)).toFixed(3)); // never grey the snow
    closeSun.querySelector('.cs-yuki').setAttribute('opacity', (.55 * yk.shiro).toFixed(3)); // under the night shade: see yuki shiro
    closeSun.querySelector('.cs-yukiref').setAttribute('opacity', (.22 * yk.boards).toFixed(3));
    // 庭の霜: the open ground at SHIMO × frost(); the shade adds only what the sunny ground has already lost, so together
    // they never pass SHIMO (1 − (1 − a)(1 − b) = kage) and the shaded patches are no whiter than the whole garden at dawn
    const shimo = +(SHIMO * frost(g, prev) * (1 - yk.lying)).toFixed(3), kage = +(SHIMO * frost(g, prev, SHIMO_KAGE) * (1 - yk.lying)).toFixed(3);
    closeSun.querySelector('.cs-shimo-engawa').setAttribute('opacity', shimo);
    closeSun.querySelector('.cs-shimo-kage').setAttribute('opacity', kage > shimo ? +(1 - (1 - kage) / (1 - shimo)).toFixed(3) : 0);
    // 雨上がり: the day after rain the boards' edge and the 雨落ち line stay dark a while and dry (amaato)
    const at = amaato(g, prev), wet = Math.max(km.wet, at.en), ochi = Math.max(km.wet, at.ochi);
    closeSun.querySelector('.cs-wet').setAttribute('opacity', (.4 * wet).toFixed(3));
    closeSun.querySelector('.cs-amaochi').setAttribute('opacity', (.35 * ochi).toFixed(3)); // 雨落ち
    // 入り日の庭 (Claude): the garden seen past the boards takes the same low-sun wash as the map (irihi), so a winter
    // 15:45 no longer shows a noon-green garden beside an apricot band; snow in it turns the faint rose it should
    const ir = irihi(g), ak = closeSun.querySelector('.cs-akane');
    ak.setAttribute('opacity', ir.op); ak.firstChild.setAttribute('fill', ir.color);
    const ty = tooyama(g), tyEl = closeSun.querySelector('.cs-tooyama');
    tyEl.setAttribute('opacity', ty.op); tyEl.firstChild.setAttribute('fill', ty.color);
    const B = BOARDS, y = B.y0 + sh.lit * (B.y1 - B.y0), xr = B.x0 + (B.x1 - B.x0) * sh.lit + 12;
    // the cool shade only on the boards beyond the band's edge (all of them when the eave shades the whole veranda)
    const cool = closeSun.querySelector('.cs-cool'), cy = sh.k ? y : B.y0 - 10;
    cool.setAttribute('y', cy.toFixed(1)); cool.setAttribute('height', Math.max(0, B.y1 + 10 - cy).toFixed(1));
    cool.setAttribute('opacity', (.2 * tk.shade).toFixed(3));
    for (const c of closeSun.querySelectorAll('.cs-band, .cs-post')) c.style.display = sh.k ? '' : 'none';
    closeSun.setAttribute('opacity', sh.k || tk.glare || km.dull || wet || ochi || yk.shiro || yk.boards || ir.op || ty.op || kage ? 1 : 0);
    if (!sh.k) return;
    closeSun.querySelector('.cs-band').setAttribute('fill', hidamariIro(g).band);
    closeSun.querySelector('.cs-band').setAttribute('d', `M-10 ${B.y0 - 8}H${B.x0 + 12}L${xr.toFixed(1)} ${y.toFixed(1)}H-10Z`);
    // the open-side post at x 440 throws a stripe across the lit boards, away from the sun
    const sx = -sh.lit * ENGAWA.depth * sh.slant * B.pxH, p = B.post - B.postW / 2;
    closeSun.querySelector('.cs-post').setAttribute('d', `M${p} ${B.y0 - 4}h${B.postW}L${(p + B.postW + sx).toFixed(1)} ${y.toFixed(1)}h${-B.postW}Z`);
    // the band's own fade-in (low sun, sun round the side) now rides on its opacity, the group stays at 1 for the garden
    closeSun.querySelector('.cs-band').setAttribute('opacity', (.5 * sh.k).toFixed(3));
    closeSun.querySelector('.cs-post').setAttribute('opacity', (.28 * sh.k).toFixed(3));
  }
  function drawCloseSun(room, g, prev) {
    const w = WIN[room], sh = w && shojiSun(g);
    // each layer belongs to one close-up: cs-engawa to the veranda, cs-stream / cs-pines to those, the rest to the rooms
    const own = c => c.classList.contains('cs-engawa') ? 'veranda' : Object.keys(YAMA_ART).find(r => c.classList.contains('cs-' + r)) || 'room';
    const mine = room === 'veranda' || YAMA_ART[room] ? room : 'room';
    for (const c of closeSun.children) c.style.display = own(c) === mine ? '' : 'none';
    if (closeKumori && !WIN[room] && !KUMORI_ROOMS.includes(room)) closeKumori.setAttribute('opacity', 0);
    if (room === 'veranda') { drawEngawa(g, prev); return; }
    if (YAMA_ART[room]) { // only the ranges and the ground change here: the streamside and the path have no shoji or boards
      const ty = tooyama(g), tyEl = closeSun.querySelector('.cs-tooyama-' + room);
      tyEl.setAttribute('opacity', ty.op); tyEl.firstChild.setAttribute('fill', ty.color);
      const ir = irihi(g), akEl = closeSun.querySelector('.cs-akane-' + room);
      akEl.setAttribute('opacity', ir.op); akEl.firstChild.setAttribute('fill', ir.color);
      const yk = yukiakari(g, prev, room, 0).ground;
      closeSun.querySelector('.cs-yuki-' + room).setAttribute('opacity', yk);
      // 近景の霜: frost and snow never lie together (frost() is 0 the day after snow); the (1 − lying) is only a guard
      const sm = +(SHIMO * frost(g, prev) * (1 - yuki(g, prev).lying)).toFixed(3), smk = +(SHIMO * frost(g, prev, SHIMO_KAGE) * (1 - yuki(g, prev).lying)).toFixed(3);
      closeSun.querySelector('.cs-shimo-' + room).setAttribute('opacity', sm);
      // 日陰の霜: as on the veranda, the shade adds only what the open ground has lost (together never past SHIMO)
      closeSun.querySelector('.cs-shimokage-' + room).setAttribute('opacity', smk > sm ? +(1 - (1 - smk) / (1 - sm)).toFixed(3) : 0);
      const mk = +(MATSU_YUKI * matsu(g, prev)).toFixed(3);
      closeSun.querySelector('.cs-matsuyuki-' + room).setAttribute('opacity', mk);
      const yn = closeSun.querySelector('.cs-yane-' + room);
      if (yn) yn.setAttribute('opacity', yane(g, prev));
      const dk = kumoriNiwa(g, yuki(g, prev));
      closeSun.querySelector('.cs-dull-' + room).setAttribute('opacity', dk);
      // 雨の水輪・濡れ道: rain only, never over lying snow (the rings and puddles would sit on white)
      const nure = +(kumori(g).wet * (1 - yuki(g, prev).lying)).toFixed(3);
      closeSun.querySelector('.cs-mizuwa-' + room).setAttribute('opacity', (.7 * nure).toFixed(3));
      // 雨上がり: after a rainy day the path stays wet and its puddles stay (no rings), drying through the day
      const nm = closeSun.querySelector('.cs-nure-' + room), at = amaato(g, prev);
      const mizu = nm ? Math.max(nure, at.mizu) : 0;
      if (nm) {
        nm.setAttribute('opacity', mizu);
        nm.querySelector('.cs-nure-michi').setAttribute('opacity', (.28 * (nure ? 1 : mizu ? at.path / mizu : 0)).toFixed(3));
        // the puddles show the sky above them: grey in rain or under cloud, a pale clear blue once it has cleared
        for (const e of nm.querySelectorAll('ellipse')) e.setAttribute('fill', g.weather.kind === 'clear' ? '#aac4cf' : '#8f9ca4');
        nm.querySelector('.cs-nure-teri').setAttribute('opacity', g.weather.kind === 'clear' ? .85 : 0);
      }
      // 雨後の濁り川: rain, and the day after it, cloud the stream (never over lying snow, like the rings)
      const ng = closeSun.querySelector('.cs-nigori-' + room), nigori = ng ? Math.max(nure, at.nigori) : 0;
      if (ng) { ng.setAttribute('opacity', nigori); ng.firstChild.setAttribute('opacity', NIGORI.water); ng.lastChild.setAttribute('opacity', NIGORI.awa); }
      // 松の露: only once it has cleared (no sun to catch under cloud), never over snow on the pines
      const ts = g.weather.kind === 'clear' ? +(at.tsuyu * (1 - matsu(g, prev))).toFixed(3) : 0;
      closeSun.querySelector('.cs-tsuyu-' + room).setAttribute('opacity', ts);
      // 懸樋の冬: thin ice on the 水鉢 and, some mornings, icicles (koori, tsurara); none in the other two
      const ko = room === 'kakei' ? koori(g, prev) : 0, tr = room === 'kakei' ? tsurara(g, prev) : 0;
      // 軒の雫: melt-water off the 小佛堂's eave, the sunny day after snow (nokiShizuku)
      const ns = room === 'kakei' ? nokiShizuku(g, prev) : 0;
      // 朝の湯気: steam off the spring water on a hard winter dawn (yuge); thin ice keeps most of it to the drip
      const yg = room === 'kakei' ? yuge(g, prev) : 0;
      if (room === 'kakei') { closeSun.querySelector('.cs-koori-kakei').setAttribute('opacity', ko); closeSun.querySelector('.cs-tsurara-kakei').setAttribute('opacity', tr); closeSun.querySelector('.cs-noki-kakei').setAttribute('opacity', ns);
        const yu = closeSun.querySelector('.cs-yuge-kakei'); yu.setAttribute('opacity', yg); yu.querySelector('.cs-yuge-basin').setAttribute('opacity', (1 - .75 * clamp(ko)).toFixed(3));
        // 木の葉 (room-scroll.js konoha) lie on the ground in the stage print, above this layer: lying snow covers them
        stage.querySelector('#roomPrint [data-konoha-ground]')?.setAttribute('opacity', (1 - clamp(yuki(g, prev).lying * 1.6)).toFixed(3)); }
      closeSun.setAttribute('opacity', ty.op || ir.op || yk || sm || smk || mk || dk || nure || mizu || nigori || ts || ko || tr || ns || yg ? 1 : 0); return;
    }
    // 曇り・雨の障子: a grey day dims the room a little and greys the paper; the sun layers stay off (shojiSun gives 0)
    // (the 炉端 and 小佛堂 dim the same way, without paper: see KUMORI_ROOMS)
    const kg = w || KUMORI_ROOMS.includes(room) ? kumoriShoji(g) : 0, kp = closeSun.querySelector('.cs-kumori-paper'), people = stage.querySelector(':scope > #tada');
    if (people && closeKumori.nextSibling !== people) people.before(closeKumori);
    closeKumori.setAttribute('opacity', (.2 * kg).toFixed(3));
    if (w) { kp.setAttribute('x', w.x0); kp.setAttribute('y', w.top); kp.setAttribute('width', w.x1 - w.x0); kp.setAttribute('height', w.bottom - w.top); }
    kp.setAttribute('opacity', w ? (.28 * kg).toFixed(3) : 0);
    if (!w || !sh.k) {
      for (const c of closeSun.querySelectorAll('.cs-shade, .cs-paper, .cs-floor, .cs-sukima, .cs-sudare')) c.setAttribute('opacity', 0);
      closeSun.setAttribute('opacity', kg ? 1 : 0); return;
    }
    const px = (w.floor - w.bottom) / SHOJI.sill; // the art's wall scale, px per metre
    const yLine = Math.max(w.top, w.floor - sh.line * px), fy = 55; // floor depth: px per metre toward the viewer
    const shade = closeSun.querySelector('.cs-shade'), paper = closeSun.querySelector('.cs-paper');
    const iro = hidamariIro(g); paper.setAttribute('fill', iro.paper); closeSun.querySelector('.cs-floor').setAttribute('fill', iro.floor);
    for (const [n, y0, y1, a] of [[shade, w.top, yLine, .22], [paper, yLine, w.bottom, .38]]) {
      n.setAttribute('x', w.x0); n.setAttribute('width', w.x1 - w.x0);
      n.setAttribute('y', y0); n.setAttribute('height', Math.max(0, y1 - y0)); n.setAttribute('opacity', y1 > y0 ? a : 0);
    }
    // light travels away from the sun: an afternoon (western) sun throws the patch to the left
    const at = d => [w.floor + d * fy, -d * sh.slant * px];
    const [yn, sn] = at(sh.near), [yf, sf] = at(sh.far);
    // the study's slid-open panel (study-bay.js): direct sun through the gap, the paper's glow only from the closed part
    let bay = null; try { bay = room === 'study' && JSON.parse(stage.querySelector('#studyBay')?.dataset.state || 'null'); } catch (e) { }
    const sk = sukima(g, bay), gx = sk.k ? SUKIMA.gap : 0;
    const quad = (x0, x1, [ya, sa], [yb, sb]) => `M${(x0 + sa).toFixed(1)} ${ya.toFixed(1)}H${(x1 + sa).toFixed(1)}` +
      `L${(x1 + sb).toFixed(1)} ${yb.toFixed(1)}H${(x0 + sb).toFixed(1)}Z`;
    closeSun.querySelector('.cs-floor').setAttribute('d', quad(w.x0 + gx, w.x1, [yn, sn], [yf, sf]));
    closeSun.querySelector('.cs-floor').setAttribute('opacity', (.55 * sh.lit).toFixed(3));
    const sukimaEl = closeSun.querySelector('.cs-sukima'), sudareEl = closeSun.querySelector('.cs-sudare');
    for (const [n, a, b, op] of [[sukimaEl, sk.near, sk.clear, .7], [sudareEl, sk.clear, sk.far, .7 * SUKIMA.sudare]]) {
      const on = sk.k && b > a + .01;
      n.setAttribute('d', on ? quad(w.x0, w.x0 + SUKIMA.gap, at(a), at(b)) : '');
      n.setAttribute('opacity', on ? op : 0);
    }
    sukimaEl.setAttribute('fill', iro.floor); stage.querySelector('#csSudare rect')?.setAttribute('fill', iro.floor);
    closeSun.setAttribute('opacity', sh.k);
  }
  function placeCloseLamp() { // right above the scene art, under the people
    const art = [...stage.querySelectorAll(':scope > image')].find(i => (i.getAttribute('href') || '').startsWith('assets/'));
    // the study bay's paper panels (study-bay.js, 2026-12-17) go right on the art, so the shoji light falls on them
    const bayPaper = art && stage.querySelector(':scope > #studyBayPaper');
    if (bayPaper && art.nextSibling !== bayPaper) art.after(bayPaper);
    const under = bayPaper || art;
    if (art && under.nextSibling !== closeSun) under.after(closeSun);
    if (art && closeSun.nextSibling !== closeLamp) closeSun.after(closeLamp);
    if (art && closeFire && closeLamp.nextSibling !== closeFire) closeLamp.after(closeFire);
    if (art && closeShrine && closeFire && closeFire.nextSibling !== closeShrine) closeFire.after(closeShrine);
    return art;
  }
  function skyPos(az, alt) {
    return { x: Math.max(70, Math.min(1330, 700 + (az - 180) * 5.2)), y: 110 - Math.min(alt, 40) * 1.1 }; // high sun and moon stay below the gold 霞 (bottom edge ≈ y40)
  }
  function moonPath(illum, waxing) {
    const k = Math.max(0, Math.min(1, illum)), r = 21, rx = Math.max(.01, r * Math.abs(1 - 2 * k));
    if (k < .01) return '';
    const o = waxing ? 1 : 0, i = (waxing === (k < .5)) ? 0 : 1;
    return `M0 ${-r}A${r} ${r} 0 0 ${o} 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${i} 0 ${-r}Z`;
  }
  const prev = paint;
  paint = function () {
    prev();
    let g; try { g = garden(); } catch (e) { return; }
    const dark = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
    const wet = g.weather.kind === 'rain' || g.weather.kind === 'snow', cloudy = g.weather.kind === 'cloudy';
    // sky
    const [c, skyOp] = soraIro(g);
    map.querySelector('#mlSkyTop').setAttribute('stop-color', c);
    map.querySelector('#mlSkyMid').setAttribute('stop-color', c);
    map.querySelector('#mlSkyTop').setAttribute('stop-opacity', skyOp.toFixed(2));
    // night: graded instead of flat
    const ml = moonlight(g);
    if (light && dark > 0) {
      light.setAttribute('fill', ml > .3 ? 'url(#mlMoonNight)' : 'url(#mlNight)');
      const base = parseFloat(light.getAttribute('opacity')) || 0; // GPT's darkness by sun height
      light.setAttribute('opacity', (base * (1 - .35 * ml)).toFixed(3));
    }
    stars.setAttribute('opacity', starAlpha(g, dark, ml));
    let prevKind = null;
    try { prevKind = Env._internal.weather(Date.parse(g.date + 'T12:00:00+09:00') - 864e5).kind; } catch (e) {}
    // the same white bloom carries lying snow (雪明かり) on the land: frost and snow never come together
    frostLayer.setAttribute('opacity', Math.max(frost(g, prevKind), yuki(g, prevKind).lying).toFixed(3));
    roofSnow(yane(g, prevKind));
    const mk = matsu(g, prevKind);
    pineSnow.setAttribute('opacity', (MATSU_YUKI * mk).toFixed(3));
    pineSnow.style.display = mk > 0 ? '' : 'none';
    glints.setAttribute('opacity', (dark * ml * .8).toFixed(3));
    // sun
    const sp = skyPos(g.sun.az, g.sun.alt), sunUp = g.sun.alt > 2 && !wet;
    const ir = irihi(g);
    irihiLayer.setAttribute('opacity', ir.op);
    irihiLayer.style.display = ir.op > 0 ? '' : 'none';
    if (ir.op > 0) {
      map.querySelector('#mlIrihi').setAttribute('cx', skyPos(g.sun.az, 0).x.toFixed(0));
      map.querySelector('#mlIrihiIn').setAttribute('stop-color', ir.color); map.querySelector('#mlIrihiOut').setAttribute('stop-color', ir.color);
    }
    sun.setAttribute('cx', sp.x); sun.setAttribute('cy', sp.y); sunGlow.setAttribute('cx', sp.x); sunGlow.setAttribute('cy', sp.y);
    const iro = hiIro(g.sun.alt); sun.setAttribute('fill', iro[0]);
    map.querySelector('#mlSunGlowIn').setAttribute('stop-color', iro[1]); map.querySelector('#mlSunGlowOut').setAttribute('stop-color', iro[1]);
    sun.setAttribute('opacity', sunUp ? (cloudy ? .35 : .9) : 0); sunGlow.setAttribute('opacity', sunUp && !cloudy ? .6 : 0);
    // moon, real phase; seen over the ridge once it is a little up
    const mp = skyPos(g.moon.az, g.moon.alt), moonUp = g.moon.alt > 3 && !wet && (dark > .2 || g.moon.illum > .35); // a thin daytime moon beside the sun only confuses
    moon.setAttribute('transform', `translate(${mp.x.toFixed(1)} ${mp.y.toFixed(1)})`);
    moon.querySelector('#mlMoonLit').setAttribute('d', moonPath(g.moon.illum, g.moon.waxing));
    moon.setAttribute('opacity', moonUp ? (dark > .3 ? (cloudy ? .55 : 1) : .45) : 0);
    // 月白 low in the east before the moon rises
    const ts = tsukishiro(g, dark), wp = skyPos(g.moon.az, 0);
    moonWhite.setAttribute('cx', wp.x.toFixed(1)); moonWhite.setAttribute('cy', (wp.y - 10).toFixed(1));
    moonWhite.setAttribute('opacity', ts);
    drawCloseWhite(g, ts);
    drawCloseAkebono(g);
    drawMapAkebono(g);
    // the stage sky behind the close-up art: its horizon end graded (遠山の暮色), and the disc in the same colour as the map's
    const stageSky = stage && stage.querySelectorAll('#sky stop');
    if (stageSky && stageSky[1]) stageSky[1].setAttribute('stop-color', yamagiwa(g));
    const stageSun = stage && stage.querySelector('#sun');
    if (stageSun) stageSun.setAttribute('fill', hiIro(g.sun.alt)[0]);
    // 山の端: sun and moon rise out of (and set into) the far range of the close-up instead of a flat line above it
    const scene = stage && stage.dataset.scene;
    if (stageSun && RIDGE[scene]) {
      const x = +stageSun.getAttribute('cx'), y = +stageSun.getAttribute('cy');
      stageSun.setAttribute('cy', yamaNoHa(scene, x, g.sun.alt, +stageSun.getAttribute('r') || 37, y).toFixed(1));
    }
    const mt = stageMoon && RIDGE[scene] && /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/.exec(stageMoon.getAttribute('transform') || '');
    if (mt) { // index.html draws the moon at (650, 70), r 30, and moves the group
      const dy = yamaNoHa(scene, 650 + +mt[1], g.moon.alt, 30, 70 + +mt[2]) - 70;
      stageMoon.setAttribute('transform', `translate(${mt[1]},${dy.toFixed(1)})`);
    }
    // 窓の山の端: in the 炉端 and 小佛堂 windows the track is re-based on the window ridge and the disc clipped above it
    const mado = MADO.rooms.includes(scene);
    if (stageSun) {
      if (mado) {
        const x = +stageSun.getAttribute('cx'), y = +stageSun.getAttribute('cy');
        stageSun.setAttribute('cy', madoNoYama(scene, x, g.sun.alt, +stageSun.getAttribute('r') || 37, y).toFixed(1));
        madoClipSun.firstChild.setAttribute('d', madoSky());
        stageSun.setAttribute('clip-path', 'url(#madoSkySun)');
      } else if (stageSun.getAttribute('clip-path') === 'url(#madoSkySun)') stageSun.removeAttribute('clip-path');
    }
    const mm = stageMoon && /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/.exec(stageMoon.getAttribute('transform') || '');
    if (mm && mado) {
      const dy = madoNoYama(scene, 650 + +mm[1], g.moon.alt, 30, 70 + +mm[2]) - 70;
      stageMoon.setAttribute('transform', `translate(${mm[1]},${dy.toFixed(1)})`);
      madoClipMoon.firstChild.setAttribute('d', madoSky(-mm[1], -dy)); // the group's clip lives in its own (translated) space
      stageMoon.setAttribute('clip-path', 'url(#madoSkyMoon)');
    } else if (stageMoon && stageMoon.getAttribute('clip-path') === 'url(#madoSkyMoon)') stageMoon.removeAttribute('clip-path');
    // 障子越し: soften the disc only in the shoji rooms, and hand it back crisp everywhere else
    for (const d of [stageSun, stageMoon]) {
      if (!d) continue;
      const f = oboro(scene);
      if (f) d.setAttribute('filter', f); else if (d.getAttribute('filter') === `url(#${OBORO.id})`) d.removeAttribute('filter');
    }
    // lamps: the rooms glow after dark; the bedroom only faintly
    let cast = [];
    try { cast = window.SanjoMountainModel ? SanjoMountainModel.cast(s, g) : []; } catch (e) {}
    // follow the cast (who is actually lying down) when it is available; the old global pose only as a fallback
    const sleeping = cast.length > 0 ? cast.every(p => p.away || p.pose === 'sleep') : (typeof s !== 'undefined' && s.pose === 'sleep');
    const plan = lampPlan(dark, cast, sleeping);
    for (const [id, e] of Object.entries(lampEls)) e.style.opacity = plan[id];
    if (closeLamp) {
      const art = placeCloseLamp();
      const room = art && CLOSE_LAMP.includes(stage.dataset.scene) ? stage.dataset.scene : '';
      for (const r of CLOSE_LAMP) closeLamp.querySelector('.cl-' + r).style.display = r === room ? '' : 'none';
      closeLamp.setAttribute('opacity', room ? roomLamp(plan, room) : 0);
      const shade = document.getElementById('shade');
      if (shade && !closeLampPool.parentNode) shade.after(closeLampPool);
      if (room) for (const k of ['cx', 'cy', 'rx', 'ry']) closeLampPool.setAttribute(k, LAMP_POOL[room][k]);
      closeLampPool.setAttribute('opacity', room ? +(roomLamp(plan, room) * LAMP_POOL[room].k).toFixed(3) : 0);
      drawCloseSun(art ? stage.dataset.scene : '', g, prevKind);
      drawCloseFire(!!art && stage.dataset.scene === 'robata', g, cast, dark, prevKind);
      drawCloseShrine(!!art && stage.dataset.scene === 'shrine', g, cast, dark, prevKind);
      drawCloseMoon(art ? stage.dataset.scene : '', g, dark);
      drawCloseYuki(art ? stage.dataset.scene : '', g, prevKind, dark);
      drawCloseSuigetsu(art ? stage.dataset.scene : '', g, prevKind, dark);
    }
    rain.setAttribute('opacity', g.weather.kind === 'rain' ? .55 : 0);
    snow.setAttribute('opacity', g.weather.kind === 'snow' ? .85 : 0);
    kasumi.setAttribute('opacity', (1 - dark * .3).toFixed(3));
  };
  window.SanjoMapLight = { skyPos, ...calc };
})();
