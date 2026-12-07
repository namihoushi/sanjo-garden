// 年中行事 (Claude). Dates are the old lunar calendar (旧暦) or the 24 solar terms, as the brothers
// would have kept them. Lines use the same shape as SanjoDialogue: [speaker, ja, zh].
// Kept short on purpose; GPT may add choices or longer scenes on top.
window.SanjoFestivals = [
  { id: 'shogatsu', name: '正月', when: { lunar: [1, 1] }, lines: [
    ['尊氏', '年が明けたな、直義。', '新年了，直义。'],
    ['直義', '兄上にとって、よき年となりますように。', '愿兄长今年一切顺遂。'],
    ['尊氏', '今年も、ここで茶を飲もう。', '今年也在这里喝茶吧。'],
  ] },
  { id: 'jinjitsu', name: '人日 · 七草', when: { lunar: [1, 7] }, lines: [
    ['直義', '七草の粥にございます。', '是七草粥。'],
    ['尊氏', '……苦いものも入っておるな。', '……里面也有苦的呢。'],
    ['直義', '体によいのです。お召し上がりください。', '对身体好。请吃吧。'],
  ] },
  { id: 'setsubun', name: '節分', when: { beforeSekki: '立春' }, lines: [
    // 豆打ち is first attested in the 1420s–40s (看聞日記, 臥雲日件録), after 直義's time; 方違え fits the 1340s.
    ['尊氏', '明日から春じゃな。', '明天就是春天了。'],
    ['直義', '今宵は節分です。方違えをなさいますか。', '今晚是节分。兄长要避方位出门吗？'],
    ['尊氏', 'いや、ここにおる。お前のそばが吉方じゃ。', '不了，就在这里。你身边就是吉方。'],
  ] },
  { id: 'joshi', name: '上巳', when: { lunar: [3, 3] }, lines: [
    ['尊氏', '桃が咲いたな。', '桃花开了。'],
    ['直義', '今日は上巳です。水辺で身を清める日だと申します。', '今天是上巳。据说是到水边祓除的日子。'],
    ['尊氏', 'では、あとで溪へ行こう。', '那等会儿去溪边吧。'],
  ] },
  { id: 'tango', name: '端午', when: { lunar: [5, 5] }, lines: [
    ['直義', '軒に菖蒲を挿しておきました。', '屋檐上插好菖蒲了。'],
    ['尊氏', 'よい匂いじゃ。', '好香。'],
    ['直義', '邪気を払うそうです。……兄上の分も。', '据说能驱邪。……也算兄长一份。'],
  ] },
  { id: 'tanabata', name: '七夕', when: { lunar: [7, 7] }, lines: [
    ['尊氏', '梶の葉に何か書け、直義。', '直义，在梶叶上写点什么吧。'],
    ['直義', '兄上こそ、歌がお上手なのですから。', '兄长才是，歌写得那么好。'],
    ['尊氏', 'では二人で一枚にしよう。', '那就两个人写在一片上吧。'],
  ] },
  { id: 'urabon', name: '盂蘭盆', when: { lunar: [7, 15] }, lines: [
    ['直義', '迎え火を焚きました。', '迎魂火点好了。'],
    ['尊氏', '……父上も、迷わず来られるな。', '……父亲大人也不会迷路了吧。'],
    ['直義', 'はい。', '嗯。'],
  ] },
  { id: 'jugoya', name: '十五夜', when: { lunar: [8, 15] }, night: true, lines: [
    ['尊氏', '今宵は名月じゃな。', '今晚是名月啊。'],
    ['直義', '芒と芋を供えておきました。', '芒草和芋头已经供好了。'],
    ['尊氏', '芋は、あとで二人で食べよう。', '芋头等会儿我们两个吃。'],
  ] },
  { id: 'choyo', name: '重陽', when: { lunar: [9, 9] }, lines: [
    ['直義', '菊の酒です。長寿を願う日ですので。', '是菊花酒。今天是祈求长寿的日子。'],
    ['尊氏', 'お前も飲め。', '你也喝。'],
    ['直義', '……一口だけ。', '……就一口。'],
  ] },
  { id: 'jusanya', name: '十三夜', when: { lunar: [9, 13] }, night: true, lines: [
    ['尊氏', '後の月じゃ。十五夜にも劣らぬな。', '这是后月。一点不输十五夜啊。'],
    ['直義', 'では、今宵も起きていなければなりませんね。', '那今晚也得醒着了。'],
  ] },
  { id: 'toji', name: '冬至', when: { sekki: '冬至' }, lines: [
    ['尊氏', '今日がいちばん日が短いそうじゃ。', '听说今天是白天最短的一天。'],
    ['直義', '明日からは、少しずつ長くなります。', '从明天起，会一点点变长。'],
  ] },
  { id: 'omisoka', name: '大晦日', when: { lastDay: true }, lines: [
    ['直義', '今年も、終わりますね。', '今年也要结束了。'],
    ['尊氏', 'うむ。……来年も、ここにおるか。', '嗯。……明年也在这里吧？'],
    ['直義', 'おりますとも。', '当然在。'],
  ] },
];

// Which festival (if any) falls on the JST day containing ms. Uses Env only.
window.SanjoFestivalOn = function (ms) {
  const DAY = 864e5, a = Env.at(ms), l = a.lunar;
  const prev = Env.at(ms - DAY), next = Env.at(ms + DAY);
  for (const f of window.SanjoFestivals) {
    const w = f.when;
    if (w.lunar && l && !l.leap && l.month === w.lunar[0] && l.day === w.lunar[1]) return f;
    if (w.sekki && a.season.sekki === w.sekki && prev.season.sekki !== w.sekki) return f;
    if (w.beforeSekki && next.season.sekki === w.beforeSekki && a.season.sekki !== w.beforeSekki) return f;
    if (w.lastDay && next.lunar && next.lunar.month === 1 && next.lunar.day === 1 && !next.lunar.leap) return f;
  }
  return null;
};
