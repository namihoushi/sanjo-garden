// 尊氏と直義 — small historical threads (Claude). All dates are 旧暦 via garden().lunar.
//  · 八月十七日の夜: 建武三年八月十七日、尊氏は清水寺に願文を納めた（「この世は夢のごとくに候…今生の果報をば直義にたばせ給候て…」）。
//    The game only shows 尊氏 writing something alone and folding it away. Only the first phrase is quoted.
//  · 毎月廿四日（地蔵縁日）: 尊氏 paints a 地蔵. 尊氏 is known to have painted many 地蔵 images.
//  · 尊氏は物惜しみしない（梅松論、夢窓の評）: now and then he gives a duplicate treasure to a visitor.
//    Only items held ×2 or more lose one; no kind of treasure ever disappears, and 地蔵画 are never given.
//  · 七月廿七日: 尊氏の誕生日（嘉元三年七月廿七日）. 直義's own birthday is unknown and left blank.
(() => {
  if (typeof garden !== 'function') return;
  let playing = false, current = '';
  function leader() { try { return typeof isLeader === 'undefined' || (isLeader && !readOnly); } catch (e) { return false; } }
  function busy() { return s.story || (s.away && Object.keys(s.away).length); }
  function play(lines) {
    playing = true; let i = 0;
    (function step() {
      if (i >= lines.length) { playing = false; current = ''; return; }
      const l = lines[i++]; current = (l[0] ? l[0] + ' · ' : '') + l[1] + '\n' + l[2];
      document.getElementById('dialog').textContent = current;
      setTimeout(step, 5500);
    })();
  }
  function once(id, g) { s.tdyvSeen = s.tdyvSeen || {}; if (s.tdyvSeen[id] === g.date) return false; s.tdyvSeen[id] = g.date; return true; }
  function log(t) { s.log.unshift('第' + s.day + '日 · ' + t); s.log = s.log.slice(0, 60); }
  function addItem(n, icon) { if (!s.items[n]) s.items[n] = { icon, n: 0 }; s.items[n].n++; }

  const JIZO = [
    ['尊氏', '今日は廿四日じゃ。地蔵を描こう。', '今天是廿四日。来画地藏吧。', '今日画地藏一幅。直义看了半晌，说眉眼像我。'],
    ['直義', '兄上、そのお地蔵は少し笑っておられますね。', '兄长，这尊地藏好像在笑。', '今日画地藏一幅。不知为何，画成了笑脸。'],
    ['直義', '……讃を添えてもよろしいですか。', '……我可以在上面题一句吗？', '今日画地藏一幅。直义题了一行字，字比画好。'],
    ['尊氏', '猫が踏んだ。', '被猫踩了。', '今日画地藏一幅，猫在角上留了一个脚印。直义说这样也好。'],
  ];

  function check() {
    if (playing || window.SanjoFestivalPlaying?.() || busy() || !leader() || !ownLease()) return;
    const g = garden(), l = g.lunar; if (!l || l.leap) return;
    const night = g.period === 'night' || g.period === 'dusk';

    // 八月十七日の夜
    if (l.month === 8 && l.day === 17 && night && once('ganmon', g)) {
      log('兄上は夜更けまで灯の下におられた');
      diaryEntry('直义', '兄长今夜灯下独坐，久不就寝。所书何物，未问。', '山居杂记');
      save();
      play([['', '尊氏は一人、灯の下で何かを書いている。', '尊氏独自在灯下写着什么。'],
            ['', '書き終えると、丁寧に折って、文箱の底にしまった。', '写完后，仔细折好，收进了文箱的最底下。'],
            ['直義', '兄上、まだ起きておられたのですか。', '兄长，还没睡吗？'],
            ['尊氏', 'うむ。もう休む。', '嗯。这就睡。']]);
      return;
    }
    // 毎月廿四日 · 地蔵
    if (l.day === 24 && !night && once('jizo', g)) {
      const k = (l.month * 7 + l.year) % JIZO.length, j = JIZO[k];
      addItem('尊氏の地蔵画', '🖼️');
      log('尊氏が地蔵を描いた');
      diaryEntry('尊氏', j[3], '山居杂记');
      save();
      play([[j[0], j[1], j[2]]]);
      return;
    }
    // 七月廿七日 · 尊氏の誕生日
    if (l.month === 7 && l.day === 27 && once('tanjo', g)) {
      addItem('新しい筆', '🖌️');
      log('文机に新しい筆が置いてあった');
      diaryEntry('尊氏', '文机上有新笔一支。直义不言，吾亦不问。', '山居杂记');
      save();
      play([['直義', '兄上、今日は……いえ、何でもございません。', '兄长，今天是……不，没什么。'],
            ['尊氏', '何じゃ、言うてみよ。', '什么嘛，说说看。'],
            ['直義', '文机に、新しい筆を置いておきました。', '我在文案上放了一支新笔。']]);
      return;
    }
    // 物惜しみしない兄上: about once every ten days, never the last of a kind, never 地蔵画
    if (once('give', g)) {
      const seed = (Date.parse(g.date) / 864e5) | 0;
      if (seed % 10 === 3 && s.offlineReturnDate !== g.date) {
        const pool = Object.entries(s.items).filter(([k, v]) => v.n >= 2 && !/地蔵画|地藏画/.test(k));
        if (pool.length) {
          const [k] = pool[seed % pool.length];
          s.items[k].n--;
          log('兄上が' + k + 'を客人に与えられた');
          diaryEntry('直义', '兄长又把' + k + '送给客人了。……罢了。', '山居杂记');
          save();
          play([['直義', '兄上、' + k + 'はどちらに。', '兄长，' + k + '呢？'],
                ['尊氏', '客人が欲しそうにしておったのでな。', '客人看起来很想要嘛。'],
                ['直義', '……兄上は、何でもお与えになる。', '……兄长什么都送人。'],
                ['尊氏', '地蔵の絵はやらぬぞ。あれは直義のものじゃ。', '地藏画可不送。那是直义的。']]);
        }
      } else save();
      return;
    }
  }
  const prev = paint;
  paint = function () {
    prev();
    if (playing && current) document.getElementById('dialog').textContent = current;
    const g = garden(), l = g.lunar, st = document.getElementById('storyTitle');
    const night = g.period === 'night' || g.period === 'dusk';
    if (st && !s.storyCaption && l && l.month === 8 && l.day === 17 && night && s.tdyvSeen && s.tdyvSeen.ganmon === g.date) st.textContent = 'この世は夢のごとくに候';
    check();
  };
  window.SanjoHistoricalPlaying = () => playing;
  window.SanjoTdyv = { check };
})();
