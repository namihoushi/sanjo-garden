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
  {"id":"tea-strength","opener":"直義","when":{"scenes":["veranda"]},"cooldownDays":3,"beats":[{"who":"A","ja":"兄上、今日は少し濃うございませんか。","zh":"兄长，今天是不是有点浓？"},{"who":"B","ja":"湯を足せばよい。","zh":"添点水就好了。"},{"who":"A","ja":"初めからそうなさればよいのです。","zh":"一开始这样不就好了。"},{"who":"B","ja":"なるほど。明日はお前が淹れてくれ。","zh":"有道理。明天你来沏吧。"}]},
  {"id":"cat-law","opener":"直義","when":{"scenes":["veranda","study"]},"cooldownDays":3,"beats":[{"who":"A","ja":"猫がまた書の上におります。","zh":"猫又趴在书上了。"},{"who":"B","ja":"そこが好きなのじゃろう。","zh":"它大概喜欢那里吧。"},{"who":"A","ja":"円座も用意したのですが。","zh":"明明也准备了圆座。"},{"who":"B","ja":"猫には猫の理がある。","zh":"猫有猫的道理。"},{"who":"A","ja":"……その理を聞きたいものです。","zh":"……真想听听它的道理。"}]},
  {"id":"rain-eaves","opener":"直義","when":{"weather":["rain"],"scenes":["veranda"]},"cooldownDays":3,"beats":[{"who":"A","ja":"あの軒から落ちる水、少し流れを変えたいのです。","zh":"我想稍微改一下那边屋檐的流水。"},{"who":"B","ja":"昔は雨の中でも馬を走らせたものじゃ。","zh":"以前下雨也照样骑马呢。"},{"who":"A","ja":"今は屋根がございますから。","zh":"现在有屋顶了。"},{"who":"B","ja":"では、晴れてから見てみよう。","zh":"那等天晴了去看看。"}]},
  {"id":"stone-weight","opener":"尊氏","when":{"scenes":["stream"]},"cooldownDays":3,"beats":[{"who":"A","ja":"この石はどうじゃ。","zh":"这块石头如何？"},{"who":"B","ja":"少し重すぎます。","zh":"有点太重了。"},{"who":"A","ja":"何に使うのじゃ。","zh":"你要拿来做什么？"},{"who":"B","ja":"まだ決めておりませぬ。","zh":"还没决定。"},{"who":"A","ja":"では、軽いのも探そう。","zh":"那再找块轻的吧。"}]},
  {"id":"book-dispute","opener":"直義","when":{"scenes":["study"]},"cooldownDays":3,"beats":[{"who":"A","ja":"この箇所は、先ほどの説と合いませぬ。","zh":"这里和前面的说法不一致。"},{"who":"B","ja":"どちらもよいのではないか。","zh":"两个都好，不行吗？"},{"who":"A","ja":"それでは話が済みませぬ。","zh":"那样问题可没解决。"},{"who":"B","ja":"では、続きを読もう。","zh":"那继续读吧。"}]},
  {"id":"flower-choice","opener":"尊氏","when":{"scenes":["veranda"]},"cooldownDays":3,"beats":[{"who":"A","ja":"あの花をこちらに植えてはどうじゃ。","zh":"把那株花种到这边如何？"},{"who":"B","ja":"そこは日が強すぎます。","zh":"那里日照太强。"},{"who":"A","ja":"そうか。では、鉢を置くだけにしよう。","zh":"这样啊。那只摆个花盆吧。"},{"who":"B","ja":"それならよろしゅうございます。","zh":"那倒可以。"}]},
  {"id":"ordinary-grass-cat","opener":"直義","when":{"scenes":["veranda"]},"cooldownDays":5,"beats":[{"who":"A","ja":"あの草だけ、いつも倒れております。","zh":"只有那株草总是倒着。"},{"who":"B","ja":"猫がそこを通るぞ。","zh":"猫从那里走啊。"},{"who":"A","ja":"……なるほど。","zh":"……原来如此。"}]},
  {"id":"ordinary-cloud-discovery","opener":"尊氏","when":{"scenes":["veranda"]},"cooldownDays":5,"beats":[{"who":"A","ja":"直義、あの雲を見よ。","zh":"直义，看看那朵云。"},{"who":"B","ja":"この一行を読み終えてから。","zh":"等我读完这一行。"},{"who":"A","ja":"うむ。","zh":"嗯。"}]},
  {"id":"ordinary-ink-writing","opener":"尊氏","when":{"scenes":["study"]},"cooldownDays":5,"beats":[{"who":"A","ja":"昔より字がうまくなったと思わぬか。","zh":"不觉得我的字比小时候好了吗？"},{"who":"B","ja":"まことのことを申し上げても？","zh":"可以说实话吗？"},{"who":"A","ja":"いや、よい。","zh":"不，算了。"}]},
  {"id":"ordinary-stream-leaf","opener":"直義","when":{"scenes":["stream"]},"cooldownDays":5,"beats":[{"who":"A","ja":"葉は岸の近くでは逆に流れるのですね。","zh":"叶子在岸边反而往回流呢。"},{"who":"B","ja":"あちらにも浮かべてみよ。","zh":"在那边也放一片看看。"},{"who":"A","ja":"そういたしましょう。","zh":"就这么办吧。"}]},
  {"id":"ordinary-tea-care","opener":"直義","when":{"scenes":["veranda"]},"cooldownDays":5,"beats":[{"who":"A","ja":"兄上、お茶をお持ちしました。","zh":"兄长，我给您端茶来了。"},{"who":"B","ja":"おお、ありがたい。","zh":"哦，多谢。"},{"who":"A","ja":"私はもう少し書を読んでおります。","zh":"我再读一会儿书。"}]},
  {"id":"ordinary-stone-no-purpose","opener":"直義","when":{"scenes":["stream"]},"cooldownDays":5,"beats":[{"who":"A","ja":"この石の色はよいですね。","zh":"这块石头的颜色真好。"},{"who":"B","ja":"持って帰るか。","zh":"带回去吗？"},{"who":"A","ja":"いえ、ここにあるのがよいのです。","zh":"不，放在这里就很好。"}]},
  {"id":"ordinary-bird-call","opener":"尊氏","when":{"scenes":["veranda"]},"cooldownDays":5,"beats":[{"who":"A","ja":"今の鳥は何じゃろう。","zh":"刚才那是什么鸟呢？"},{"who":"B","ja":"姿が見えませなんだ。","zh":"没看见它的样子。"},{"who":"A","ja":"また鳴くかの。","zh":"还会再叫吗？"}]},
  {"id":"ordinary-book-question","opener":"直義","when":{"scenes":["study"]},"cooldownDays":5,"beats":[{"who":"A","ja":"兄上なら、この文をどうお読みになりますか。","zh":"兄长会如何理解这句话？"},{"who":"B","ja":"前の文も読んでくれ。","zh":"把前一句也读给我听吧。"},{"who":"A","ja":"はい。","zh":"好。"}]},
  {"id":"ordinary-brush-rest","opener":"尊氏","when":{"scenes":["study"]},"cooldownDays":5,"beats":[{"who":"A","ja":"今日はもう描かぬ。","zh":"今天不画了。"},{"who":"B","ja":"まだ半分でございますが。","zh":"才画了一半呢。"},{"who":"A","ja":"半分は描いたぞ。","zh":"已经画了一半啦。"},{"who":"B","ja":"それもそうですね。","zh":"倒也是。"}]},
  {"id":"ordinary-quiet-meal","opener":"直義","when":{"scenes":["veranda"],"periods":["dusk"]},"cooldownDays":5,"beats":[{"who":"A","ja":"兄上、そろそろ夕餉にいたしましょう。","zh":"兄长，差不多该吃晚饭了。"},{"who":"B","ja":"もうそんな時か。","zh":"已经这个时候了啊。"},{"who":"A","ja":"はい。","zh":"是啊。"}]},
];
