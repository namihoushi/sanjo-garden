/*
 * env.js — 三条殿の小春日和 · 庭院环境模块（Claude 负责）
 *
 * 原则：纯函数。只由「现实时刻」决定，不读写任何存档。
 * 同一时刻，不论哪个标签页、在线还是离线补算，结果都相同。
 *
 *   Env.at(ms)                 → 那一刻的庭院环境
 *   Env.fixedEvents(from, to)  → 区间内的固定事件（目前：十九夜），以 id 去重
 *
 * 庭院时区：Asia/Tokyo（UTC+9，没有夏令时）
 * 观测点：镰仓附近山中（35.32N, 139.55E）
 *
 * 天文部分采用 Meeus《Astronomical Algorithms》的简化级数。
 * 精度目标：日月出没误差在 5 分钟以内，朔的时刻误差在 5 分钟以内，旧历日期与国立天文台一致。
 * 验证方法见 tests/env.test.js。
 */
(function (root) {
  'use strict';

  const TZ_OFFSET_MS = 9 * 3600e3;          // JST
  let LAT = 35.32, LON = 139.55;              // 镰仓附近山中
  const DELTA_T = 69;                         // TT - UT (秒), 2020 年代
  const DAY_MS = 86400e3;
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;

  const norm = d => ((d % 360) + 360) % 360;
  const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);

  /* ---------- 时间 ---------- */
  const jdUT = ms => ms / DAY_MS + 2440587.5;
  const centuriesTT = ms => (jdUT(ms) + DELTA_T / 86400 - 2451545.0) / 36525;

  // 庭院当地日期（JST）
  function localParts(ms) {
    const d = new Date(ms + TZ_OFFSET_MS);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(),
      minutes: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 };
  }
  const dateKey = ms => { const p = localParts(ms); return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); };
  // 某个 JST 日期 0 时对应的 ms
  const localMidnight = ms => { const p = localParts(ms); return Date.UTC(p.y, p.m - 1, p.d) - TZ_OFFSET_MS; };

  /* ---------- 太阳 ---------- */
  function sunEcliptic(ms) {
    const T = centuriesTT(ms);
    const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M)
      + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
    const omega = 125.04 - 1934.136 * T;
    const lambda = norm(L0 + C - 0.00569 - 0.00478 * sin(omega)); // 视黄经
    return { lambda, beta: 0, T };
  }

  /* ---------- 月亮（Meeus 第 47 章的主要项） ---------- */
  // [D, M, M', F, Σl(1e-6 度), Σr(0.001 km)]
  const LR = [
    [0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],
    [0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],
    [2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],
    [2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],
    [0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],
    [0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],
    [4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],
    [1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],
    [2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],
    [0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],
    [1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],
    [0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],
    [2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],
    [3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],
    [0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],
    [2,-1,0,-2,596,0],[4,0,1,0,549,-1423],[0,0,4,0,537,-1117],
    [4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],
    [0,0,2,-2,-381,-4421],[1,1,1,0,351,0],[3,0,-2,0,-340,0],
    [4,0,-3,0,330,0],[2,-1,2,0,327,0],[0,2,1,0,-323,1165],
    [1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752]
  ];
  // [D, M, M', F, Σb(1e-6 度)]
  const B = [
    [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],
    [2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],
    [2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],
    [2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],
    [2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
    [0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],
    [0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],
    [4,0,0,-1,1021],[4,0,-1,1,833]
  ];

  function moonEcliptic(ms) {
    const T = centuriesTT(ms), T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    const Lp = norm(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const A1 = norm(119.75 + 131.849 * T), A2 = norm(53.09 + 479264.290 * T), A3 = norm(313.45 + 481266.484 * T);
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of LR) {
      const arg = d * D + m * M + mp * Mp + f * F;
      const e = m === 0 ? 1 : (Math.abs(m) === 1 ? E : E * E);
      sl += l * e * sin(arg); sr += r * e * cos(arg);
    }
    for (const [d, m, mp, f, b] of B) {
      const e = m === 0 ? 1 : (Math.abs(m) === 1 ? E : E * E);
      sb += b * e * sin(d * D + m * M + mp * Mp + f * F);
    }
    sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
    sb += -2235 * sin(Lp) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(Lp - Mp) - 115 * sin(Lp + Mp);
    const omega = 125.04452 - 1934.136261 * T;
    const nut = -0.004778 * sin(omega) - 0.0003667 * sin(2 * (280.4665 + 36000.7698 * T)); // 黄经章动的主要项
    return { lambda: norm(Lp + sl / 1e6 + nut), beta: sb / 1e6, dist: 385000.56 + sr / 1000, T };
  }

  /* ---------- 坐标变换 ---------- */
  function equatorial(lambda, beta, T) {
    const eps = 23.439291 - 0.0130042 * T;
    const ra = Math.atan2(sin(lambda) * cos(eps) - Math.tan(beta * RAD) * sin(eps), cos(lambda)) * DEG;
    const dec = Math.asin(sin(beta) * cos(eps) + cos(beta) * sin(eps) * sin(lambda)) * DEG;
    return { ra: norm(ra), dec };
  }
  function horizontal(ms, ra, dec) {
    const JD = jdUT(ms), T = (JD - 2451545) / 36525;
    const gmst = norm(280.46061837 + 360.98564736629 * (JD - 2451545) + 0.000387933 * T * T);
    const H = norm(gmst + LON - ra);
    const alt = Math.asin(sin(LAT) * sin(dec) + cos(LAT) * cos(dec) * cos(H)) * DEG;
    const az = norm(Math.atan2(sin(H), cos(H) * sin(LAT) - Math.tan(dec * RAD) * cos(LAT)) * DEG + 180); // 北=0，东=90
    return { alt, az };
  }
  function sunHorizontal(ms) { const s = sunEcliptic(ms); const q = equatorial(s.lambda, 0, s.T); return horizontal(ms, q.ra, q.dec); }
  function moonHorizontal(ms) {
    const m = moonEcliptic(ms); const q = equatorial(m.lambda, m.beta, m.T); const h = horizontal(ms, q.ra, q.dec);
    const par = Math.asin(6378.14 / m.dist) * DEG;
    return { alt: h.alt, topoAlt: h.alt - par * cos(h.alt), az: h.az, parallax: par };
  }

  /* ---------- 出没：在一个窗口内找穿越地平线的时刻 ---------- */
  const SUN_H0 = -0.8333;
  function crossings(fn, from, to, step = 10 * 60e3) {
    const out = []; let t0 = from, v0 = fn(t0);
    for (let t1 = from + step; t1 <= to + 1; t1 += step) {
      const v1 = fn(t1);
      if ((v0 < 0) !== (v1 < 0)) {
        let a = t0, b = t1, va = v0;
        while (b - a > 5e3) { const c = (a + b) / 2, vc = fn(c); if ((va < 0) === (vc < 0)) { a = c; va = vc; } else b = c; }
        out.push({ t: Math.round((a + b) / 2), rising: v0 < 0 });
      }
      t0 = t1; v0 = v1;
    }
    return out;
  }
  const sunFn = t => sunHorizontal(t).alt - SUN_H0;
  const moonFn = t => { const h = moonHorizontal(t); return h.alt - (0.7275 * h.parallax - 0.5667); };

  const riseSetCache = new Map();
  function riseSet(kind, ms) {
    const mid = localMidnight(ms), key = kind + mid;
    if (riseSetCache.has(key)) return riseSetCache.get(key);
    const cs = crossings(kind === 'sun' ? sunFn : moonFn, mid, mid + DAY_MS);
    const r = { rise: (cs.find(c => c.rising) || {}).t ?? null, set: (cs.find(c => !c.rising) || {}).t ?? null };
    if (riseSetCache.size > 500) riseSetCache.clear();
    riseSetCache.set(key, r);
    return r;
  }

  /* ---------- 朔与中气（用于旧历） ---------- */
  const elong = ms => norm(moonEcliptic(ms).lambda - sunEcliptic(ms).lambda);
  // 在 [from, to] 内找函数 f 的值（0..360）穿过 target 的时刻
  function findAngle(f, target, from, to, step) {
    const g = t => { let v = norm(f(t) - target); return v > 180 ? v - 360 : v; };
    let t0 = from, v0 = g(t0);
    for (let t1 = from + step; t1 <= to; t1 += step) {
      const v1 = g(t1);
      if (v0 < 0 && v1 >= 0) {
        let a = t0, b = t1;
        while (b - a > 1e3) { const c = (a + b) / 2; if (g(c) < 0) a = c; else b = c; }
        return Math.round((a + b) / 2);
      }
      t0 = t1; v0 = v1;
    }
    return null;
  }
  const newMoonCache = new Map();
  function newMoonsOfYear(y) { // 公历 y 年前后的所有朔（多取前后一个多月）
    if (newMoonCache.has(y)) return newMoonCache.get(y);
    const out = []; let t = Date.UTC(y - 1, 10, 1);
    const end = Date.UTC(y + 1, 1, 15);
    while (t < end) {
      const nm = findAngle(elong, 0, t, t + 32 * DAY_MS, 6 * 3600e3);
      if (nm === null) break;
      out.push(nm); t = nm + 25 * DAY_MS;
    }
    newMoonCache.set(y, out);
    return out;
  }
  const sunLon = ms => sunEcliptic(ms).lambda;
  const termCache = new Map();
  function solarTermsOfYear(y) { // 公历 y 年前后的二十四节气 [{t, lon}]
    if (termCache.has(y)) return termCache.get(y);
    const out = []; let t = Date.UTC(y - 1, 10, 1); const end = Date.UTC(y + 1, 1, 15);
    while (t < end) {
      const nextLon = (Math.floor(sunLon(t) / 15) + 1) * 15 % 360;
      const tt = findAngle(sunLon, nextLon, t, t + 20 * DAY_MS, 12 * 3600e3);
      if (tt === null) break;
      out.push({ t: tt, lon: nextLon }); t = tt + 10 * DAY_MS;
    }
    termCache.set(y, out);
    return out;
  }

  /* ---------- 旧历（定气法，天保历的置闰规则） ---------- */
  // 以 JST 日期为单位：含朔的那一天是初一；含冬至的月是十一月；
  // 两个十一月之间若有 13 个月，第一个不含中气的月为闰月。
  const dayIndex = ms => Math.floor((ms + TZ_OFFSET_MS) / DAY_MS);
  function lunarMonthsAround(y) {
    const nms = [...new Set([...newMoonsOfYear(y - 1), ...newMoonsOfYear(y), ...newMoonsOfYear(y + 1)])].sort((a, b) => a - b);
    const starts = [...new Set(nms.map(dayIndex))].sort((a, b) => a - b);
    const terms = [...solarTermsOfYear(y - 1), ...solarTermsOfYear(y), ...solarTermsOfYear(y + 1)];
    const chuki = [...new Map(terms.filter(x => x.lon % 30 === 0).map(x => [dayIndex(x.t), x.lon])).entries()];
    const months = [];
    for (let i = 0; i + 1 < starts.length; i++) {
      const a = starts[i], b = starts[i + 1];
      const cs = chuki.filter(([d]) => d >= a && d < b).map(([, lon]) => lon);
      months.push({ start: a, end: b, chuki: cs });
    }
    // 找所有含冬至(270)的月，作为十一月的锚
    const anchors = months.map((m, i) => m.chuki.includes(270) ? i : -1).filter(i => i >= 0);
    for (let k = 0; k + 1 < anchors.length; k++) {
      const i0 = anchors[k], i1 = anchors[k + 1];
      const leapNeeded = i1 - i0 === 13;
      let leapDone = false, num = 11;
      months[i0].num = 11; months[i0].leap = false;
      for (let i = i0 + 1; i < i1; i++) {
        if (leapNeeded && !leapDone && months[i].chuki.length === 0) { months[i].num = num; months[i].leap = true; leapDone = true; continue; }
        num = num % 12 + 1; months[i].num = num; months[i].leap = false;
      }
    }
    return months;
  }
  const lunarCache = new Map();
  function lunarDate(ms) {
    const di = dayIndex(ms), y = localParts(ms).y;
    let months = lunarCache.get(y);
    if (!months) { months = lunarMonthsAround(y); lunarCache.set(y, months); }
    const m = months.find(x => di >= x.start && di < x.end && x.num);
    if (!m) return null;
    // 旧历年：正月及以后属于当年，十一、十二月若在公历年初则属于上一年
    const gy = localParts(ms).y;
    const year = (m.num >= 11 && localParts(ms).m <= 2) ? gy - 1 : (m.num <= 2 && localParts(ms).m >= 11 ? gy + 1 : gy);
    return { year, month: m.num, day: di - m.start + 1, leap: !!m.leap };
  }

  /* ---------- 节气名 ---------- */
  const SEKKI = ['春分','清明','穀雨','立夏','小満','芒種','夏至','小暑','大暑','立秋','処暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至','小寒','大寒','立春','雨水','啓蟄'];
  function season(ms) {
    const lon = sunLon(ms);
    const sekki = SEKKI[Math.floor(lon / 15)];
    // 以立春/立夏/立秋/立冬为界（太阳黄经 315/45/135/225）
    const name = lon >= 315 || lon < 45 ? '春' : lon < 135 ? '夏' : lon < 225 ? '秋' : '冬';
    return { name, sekki };
  }

  /* ---------- 天气：以庭院日期为种子的确定性随机 ---------- */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  //            1    2    3    4    5    6    7    8    9   10   11   12 月
  const RAIN = [.12, .15, .25, .28, .28, .50, .35, .25, .38, .30, .22, .12];
  const CLOUD = [.20, .22, .28, .28, .28, .25, .25, .22, .25, .25, .22, .20];
  // 降水日里雪的比例（镰仓一带）：12 月少，1、2 月多，3 月上旬还有なごり雪
  function snowShare(m, d) {
    if (m === 12) return .15;
    if (m === 1) return .40;
    if (m === 2) return .50;
    if (m === 3 && d <= 10) return .20;
    return 0;
  }
  function weather(ms) {
    const key = dateKey(ms), p = localParts(ms), r = rng(hash('sanjo-weather:' + key));
    const a = r(), b = r();
    let kind = 'clear';
    if (a < RAIN[p.m - 1]) kind = b < snowShare(p.m, p.d) ? 'snow' : 'rain';
    else if (a < RAIN[p.m - 1] + CLOUD[p.m - 1]) kind = 'cloudy';
    return { kind, seed: hash(key) };
  }

  /* ---------- 时段与光 ---------- */
  function period(ms, sunAlt) {
    const min = localParts(ms).minutes;
    if (sunAlt < -6) return 'night';
    if (sunAlt < 6) return min < 720 ? 'dawn' : 'dusk';
    if (min < 660) return 'morning';
    if (min < 780) return 'noon';
    return 'afternoon';
  }
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  function light(sunAlt, w) {
    const day = [185, 201, 189], gold = [233, 190, 150], dusk = [96, 92, 124], night = [38, 51, 79];
    let sky;
    if (sunAlt >= 10) sky = day;
    else if (sunAlt >= 0) sky = mix(gold, day, sunAlt / 10);
    else if (sunAlt >= -6) sky = mix(dusk, gold, (sunAlt + 6) / 6);
    else if (sunAlt >= -12) sky = mix(night, dusk, (sunAlt + 12) / 6);
    else sky = night;
    if (w === 'rain' || w === 'snow' || w === 'cloudy') sky = mix(sky, [150, 155, 160], w === 'cloudy' ? .35 : .5);
    const shade = sunAlt >= 6 ? 0 : sunAlt <= -12 ? .48 : .48 * (6 - sunAlt) / 18;
    const ambient = Math.max(.25, Math.min(1, (sunAlt + 12) / 30));
    return { sky: hex(sky), ambient: +ambient.toFixed(3), shade: +shade.toFixed(3) };
  }

  /* ---------- 公开接口 ---------- */
  function at(ms) {
    ms = Math.round(ms);
    const p = localParts(ms);
    const sh = sunHorizontal(ms), sr = riseSet('sun', ms);
    const mh = moonHorizontal(ms), mr = riseSet('moon', ms);
    const e = elong(ms);
    const w = weather(ms);
    return {
      tz: 'Asia/Tokyo',
      date: dateKey(ms),
      minutes: Math.floor(p.minutes),
      period: period(ms, sh.alt),
      season: season(ms),
      lunar: lunarDate(ms),
      sun: { alt: +sh.alt.toFixed(2), az: +sh.az.toFixed(2), rise: sr.rise, set: sr.set },
      moon: {
        age: +(((ms - lastNewMoon(ms)) / DAY_MS)).toFixed(2),
        illum: +((1 - cos(e)) / 2).toFixed(3),
        waxing: e < 180,
        alt: +mh.topoAlt.toFixed(2), az: +mh.az.toFixed(2), rise: mr.rise, set: mr.set
      },
      weather: w,
      light: light(sh.alt, w.kind)
    };
  }
  function lastNewMoon(ms) {
    const y = localParts(ms).y;
    const all = [...newMoonsOfYear(y - 1), ...newMoonsOfYear(y)];
    let best = null; for (const t of all) if (t <= ms && (best === null || t > best)) best = t;
    return best;
  }

  // 十九夜：旧历十九日。故事从日落开始，月出时刻由天文计算给出。
  // id 例：'jukuya:2026-11'（旧历 2026 年十一月；闰月写作 'L11'）
  function fixedEvents(from, to) {
    const out = [];
    for (let t = localMidnight(from); t <= to; t += DAY_MS) {
      const l = lunarDate(t + 12 * 3600e3);
      if (!l || l.day !== 19) continue;
      const sunset = riseSet('sun', t + 12 * 3600e3).set;
      // 月出可能在日落后、甚至午夜之后：在日落后 12 小时内寻找
      const cs = crossings(moonFn, sunset, sunset + 12 * 3600e3);
      const moonrise = (cs.find(c => c.rising) || {}).t ?? null;
      if (sunset < from || sunset > to) continue;
      const w = weather(t + 12 * 3600e3).kind;
      out.push({ id: 'jukuya:' + l.year + '-' + (l.leap ? 'L' : '') + l.month, kind: 'jukuya',
        start: sunset, moonrise, visible: w === 'clear' });
    }
    return out;
  }

  function _setObserver(lat, lon) { LAT = lat; LON = lon; riseSetCache.clear(); } // 仅供测试
  const Env = { at, fixedEvents, _setObserver, lunarDate, newMoonsOfYear, solarTermsOfYear, riseSet,
    _internal: { sunEcliptic, moonEcliptic, sunHorizontal, moonHorizontal, weather, localParts, dateKey } };
  if (typeof module !== 'undefined' && module.exports) module.exports = Env;
  else root.Env = Env;
})(typeof window !== 'undefined' ? window : globalThis);
