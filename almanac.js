// 暦と灯 (Claude): traditional moon names, the 七十二候 (宣明暦 order, as used in the 1300s —
// not the Edo 貞享暦 Japanese revision), and lamp light after dark.
(() => {
  if (typeof garden !== 'function' || !window.Env) return;

  // ---- 月の名 (by 旧暦 day) ----
  function moonName(d) {
    if (d === 1) return '朔';
    if (d === 2) return '二日月';
    if (d === 3) return '三日月';
    if (d <= 6) return '夕月';
    if (d <= 8) return '上弦の月';
    if (d <= 12) return '十日余りの月';
    if (d === 13) return '十三夜';
    if (d === 14) return '待宵';
    if (d === 15) return '望月';
    if (d === 16) return '十六夜';
    if (d === 17) return '立待月';
    if (d === 18) return '居待月';
    if (d === 19) return '寝待月';
    if (d === 20) return '更待月';
    if (d <= 21) return '二十日余りの月';
    if (d <= 23) return '下弦の月';
    if (d === 26) return '二十六夜';
    return '有明の月';
  }
  const MOON_LINES = {
    '立待月': ['「立って待つうちに出る月じゃ」', '哥哥说，站着等一会儿就会出来的月亮，叫立待月。'],
    '居待月': ['「今宵は座って待ちましょう」', '直义把圆座摆好。坐着等的月亮，叫居待月。'],
    '寝待月': ['「兄上、横になって待ちましょう」', '十九夜的月叫寝待月。哥哥就在身旁，直义不必独自等待。'],
    '更待月': ['「夜更けまで待たねば出ぬ月です」', '更待月。直义说他可以等，哥哥说那就一起等。'],
    '十六夜': ['「月もためらって出てくるのじゃな」', '十六夜的月亮迟迟才出来。哥哥说它像早上不肯起床的人，直义看了他一眼。'],
    '有明の月': ['「明日の朝にも見えましょう」', '有明之月，天亮了还挂在天上。直义约哥哥明早一同看。'],
    '三日月': ['「細い月ですね」', '三日月。直义说它像哥哥画歪了的眉毛，哥哥笑了。'],
    '望月': ['「今宵はよい月ですね」', '望月。哥哥把圆座搬到直义身边，两人赏月。'],
  };
  const prevStory = typeof moonStory === 'function' ? moonStory : null;
  moonStory = function () {
    const l = garden().lunar, d = l ? l.day : 1, name = moonName(d), line = MOON_LINES[name];
    const head = '今宵は' + name + '。\n';
    if (line) return head + line[0] + '\n' + line[1];
    return head + (prevStory ? prevStory() : '');
  };

  // ---- 七十二候（宣明暦） from 立春 ----
  const KO = ['東風解凍', '蟄虫始振', '魚上氷', '獺祭魚', '鴻雁来', '草木萌動', '桃始華', '倉庚鳴', '鷹化為鳩',
    '玄鳥至', '雷乃発声', '始電', '桐始華', '田鼠化為鴽', '虹始見', '萍始生', '鳴鳩払其羽', '戴勝降于桑',
    '螻蟈鳴', '蚯蚓出', '王瓜生', '苦菜秀', '靡草死', '小暑至', '螳螂生', '鵙始鳴', '反舌無声',
    '鹿角解', '蜩始鳴', '半夏生', '温風至', '蟋蟀居壁', '鷹乃学習', '腐草為蛍', '土潤溽暑', '大雨時行',
    '涼風至', '白露降', '寒蝉鳴', '鷹乃祭鳥', '天地始粛', '禾乃登', '鴻雁来', '玄鳥帰', '群鳥養羞',
    '雷乃収声', '蟄虫坏戸', '水始涸', '鴻雁来賓', '雀入大水為蛤', '菊有黄華', '豺乃祭獣', '草木黄落', '蟄虫咸俯',
    '水始氷', '地始凍', '雉入大水為蜃', '虹蔵不見', '天気上騰地気下降', '閉塞而成冬', '鶡鳥不鳴', '虎始交', '茘挺出',
    '蚯蚓結', '麋角解', '水泉動', '雁北郷', '鵲始巣', '雉始雊', '鶏始乳', '征鳥厲疾', '水沢腹堅'];
  function ko(ms) {
    const lam = Env._internal.sunEcliptic(ms).lambda;
    return KO[Math.floor(((lam - 315 + 720) % 360) / 5) % 72];
  }

  // ---- 灯 ----
  const stage = document.querySelector('main > svg'), ns = 'http://www.w3.org/2000/svg';
  const shade = document.getElementById('shade');
  const lamp = document.createElementNS(ns, 'g');
  lamp.setAttribute('pointer-events', 'none');
  lamp.innerHTML = '<defs><radialGradient id="lampGlow"><stop stop-color="#ffd48a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></radialGradient></defs>' +
    '<rect id="lampShoji" x="0" y="60" width="190" height="250" fill="#ffcf7a"/>' +
    '<ellipse id="lampRoom" cx="400" cy="320" rx="360" ry="220" fill="url(#lampGlow)"/>';
  if (shade) shade.after(lamp);
  const shoji = lamp.querySelector('#lampShoji'), room = lamp.querySelector('#lampRoom');

  const prevPaint = paint;
  paint = function () {
    prevPaint();
    const g = garden(), scene = (stage && stage.dataset.scene) || 'veranda', l = g.lunar;
    const dark = Math.max(0, Math.min(1, (-g.sun.alt - 2) / 8));
    const ganmon = l && l.month === 8 && l.day === 17;
    let sh = 0, rm = 0;
    if (scene === 'veranda') { sh = dark * (ganmon ? .45 : .28); rm = 0; }
    else if (scene === 'study') { rm = dark * (ganmon ? .4 : .28); }
    else if (scene === 'bedroom') { rm = dark * .06; }
    shoji.setAttribute('opacity', sh.toFixed(3));
    room.setAttribute('opacity', rm.toFixed(3));
    const k = ko(Date.now()), ls = document.getElementById('lifeStatus');
    if (ls && !ls.textContent.includes(k)) ls.textContent += ' · ' + k;
  };
  window.SanjoAlmanac = { moonName, ko };
})();
