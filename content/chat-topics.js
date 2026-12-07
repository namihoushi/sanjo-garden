// 兄弟の会話・話題 (seed by Claude; GPT owns and expands this corpus). Format: see chat-engine.js.
// 'A' = whoever opens, 'B' = the other brother. Lines in each brother's own voice go under
// '尊氏' / '直義' as [ja, zh]; ja/zh alone is used when the line fits either (e.g. '……').
// 直義 to 兄上: respectful (お～になる, ～ございます). 尊氏: plain (じゃ, ぞ, おる).
window.SanjoChatTopics = [
  { id: 'weather-rain', when: { weather: ['rain'] }, beats: [
    { who: 'A', 尊氏: ['よう降るな。', '雨下得真大。'], 直義: ['今日は止みそうにございませんね。', '今天看来不会停了。'] },
    { who: 'B', ja: '……', zh: '……', end: 0.4 },
    { who: 'B', 尊氏: ['雨の音は、嫌いではない。', '雨声，我不讨厌。'], 直義: ['雨の音は、嫌いではございません。', '雨声，我并不讨厌。'] },
  ] },
  { id: 'weather-snow', when: { weather: ['snow'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '直義、積もるかの。', zh: '直义，会积起来吗？' },
    { who: 'B', ja: '明日の朝には、庭が白うございましょう。', zh: '明早院子大概就白了。' },
    { who: 'A', ja: 'では、早う起きねばな。', zh: '那得早点起来。', end: 0.5 },
    { who: 'B', ja: '兄上がお起きになれるのでしたら。', zh: '如果兄长起得来的话。' },
  ] },
  { id: 'sekki', weight: 0.7, cooldownDays: 10, beats: [
    { who: 'A', 尊氏: ['もう{sekki}か。', '已经{sekki}了啊。'], 直義: ['暦では、もう{sekki}だそうです。', '历书上说，已经{sekki}了。'] },
    { who: 'B', 尊氏: ['早いものじゃな。', '真快啊。'], 直義: ['早いものでございますね。', '真快呢。'], end: 0.5 },
    { who: 'A', 尊氏: ['……来年の今ごろも、ここにおろう。', '……明年这个时候，也在这里吧。'], 直義: ['……来年の今ごろも、ここにおりましょう。', '……明年这个时候，也在这里吧。'] },
  ] },
  { id: 'ko', weight: 0.5, cooldownDays: 5, opener: '直義', beats: [
    { who: 'A', ja: '兄上、今は「{ko}」の候だそうです。', zh: '兄长，据说现在是「{ko}」之候。' },
    { who: 'B', ja: '……よう知っておるな。', zh: '……你知道得真多。' },
    { who: 'A', ja: '暦に書いてございます。', zh: '历书上写着呢。', end: 0.5 },
    { who: 'B', ja: 'わしは、お前に聞けばよい。', zh: '我问你就好了。' },
  ] },
  { id: 'moon', when: { needs: 'moonUp' }, beats: [
    { who: 'A', 尊氏: ['今宵は{moon}じゃな。', '今晚是{moon}啊。'], 直義: ['兄上、{moon}が出ております。', '兄长，{moon}出来了。'] },
    { who: 'B', ja: '……', zh: '……', end: 0.3 },
    { who: 'B', 尊氏: ['もう少し、見ていよう。', '再看一会儿吧。'], 直義: ['もう少し、見ておりましょう。', '再看一会儿吧。'] },
  ] },
  { id: 'last-year', weight: 2, cooldownDays: 30, when: { needs: 'yearAgo' }, beats: [
    { who: 'A', 尊氏: ['去年の今日のことを、覚えておるか。', '还记得去年的今天吗？'], 直義: ['兄上、去年の今日を覚えておいでですか。', '兄长，还记得去年的今天吗？'] },
    { who: 'B', 尊氏: ['覚えておる。', '记得。（{lastYear}）'], 直義: ['覚えております。', '记得。（{lastYear}）'] },
    { who: 'A', 尊氏: ['そうであった。', '是啊。'], 直義: ['……はい。', '……嗯。'] },
  ] },
  { id: 'item', weight: 0.8, cooldownDays: 4, when: { scenes: ['veranda', 'study'] }, beats: [
    { who: 'A', 尊氏: ['この{item}は、いつからここにあったかの。', '这个{item}，是什么时候放在这里的？'], 直義: ['兄上、この{item}はいつからここに。', '兄长，这个{item}是什么时候放在这里的？'] },
    { who: 'B', 尊氏: ['さて、いつであったか。', '这个嘛，是什么时候来着。'], 直義: ['ずいぶん前からでございます。', '很早以前就在了。'], end: 0.4 },
    { who: 'A', 尊氏: ['では、ずっとここに置いておこう。', '那就一直放在这里吧。'], 直義: ['では、このまま置いておきましょう。', '那就这样放着吧。'] },
  ] },
  { id: 'night-quiet', when: { periods: ['night'], scenes: ['veranda', 'study'] }, beats: [
    { who: 'A', 尊氏: ['そろそろ休むか。', '差不多该休息了吧。'], 直義: ['兄上、そろそろお休みになりますか。', '兄长，差不多该休息了吧？'] },
    { who: 'B', ja: 'もう少しだけ。', zh: '再一会儿。', end: 0.5 },
    { who: 'A', 尊氏: ['……では、わしも。', '……那我也是。'], 直義: ['……では、私も。', '……那我也是。'] },
  ] },
  { id: 'nothing', weight: 1.2, cooldownDays: 1, beats: [
    { who: 'A', ja: '……', zh: '……' },
    { who: 'B', ja: '……', zh: '……', end: 0.6 },
    { who: 'A', 尊氏: ['よい日じゃな。', '真是好日子。'], 直義: ['よい日でございますね。', '真是好日子呢。'] },
  ] },
];
