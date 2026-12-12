// 小日常 by Claude, written to GPT's Character Protocol v1. Adds to SanjoChatTopics (format: chat-engine.js).
// Ordinary talk first: tea, cats, birds, books, poems, small disagreements that are left as they are.
// Historical touches: 直義's questions to 夢窓疎石 (夢中問答), 尊氏's poems, 連歌. Nothing else is claimed as fact.
(window.SanjoChatTopics = window.SanjoChatTopics || []).push(
  // disagreement, then each does his own thing
  { id: 'c-tea-strength', cooldownDays: 5, when: { scenes: ['veranda', 'study'] }, opener: '直義', beats: [
    { who: 'A', ja: '兄上、この茶は濃すぎます。', zh: '兄长，这茶太浓了。' },
    { who: 'B', ja: '濃い方がよい。', zh: '浓一点才好。' },
    { who: 'A', ja: 'では、私は自分の分を淹れ直します。', zh: '那我重新泡自己的那份。' },
    { who: 'B', ja: 'うむ。', zh: '嗯。' },
  ] },
  // 直義 on his own subject; 尊氏 does not need to follow it
  { id: 'c-muso', weight: 0.6, cooldownDays: 14, when: { scenes: ['study', 'veranda'] }, opener: '直義', beats: [
    { who: 'A', ja: '昔、国師にお尋ねしたことを、また考えております。', zh: '从前向国师请教过的事，我又在想了。' },
    { who: 'B', ja: '何を尋ねたのじゃ。', zh: '问了什么？' },
    { who: 'A', ja: '……話せば長くなります。', zh: '……说来话长。', end: 0.5 },
    { who: 'B', ja: 'では、やめておこう。', zh: '那还是算了。' },
    { who: 'A', ja: 'はい。そう仰ると思いました。', zh: '是。我就知道兄长会这么说。' },
  ] },
  // 尊氏 misses the hint; 直義 has to say it plainly
  { id: 'c-pine', cooldownDays: 7, when: { scenes: ['veranda'], periods: ['morning', 'noon', 'afternoon'] }, opener: '直義', beats: [
    { who: 'A', ja: '庭の松が、ずいぶん伸びてまいりましたね。', zh: '院子里的松树长了不少呢。' },
    { who: 'B', ja: 'そうじゃな。よう伸びた。', zh: '是啊，长得真好。' },
    { who: 'A', ja: '……', zh: '……' },
    { who: 'A', ja: '兄上、鋏を取っていただけますか。', zh: '兄长，能把剪子递给我吗？' },
    { who: 'B', ja: 'おお、切るのか。', zh: '哦，要剪啊。' },
  ] },
  // 直義 declines, 尊氏 takes it lightly
  { id: 'c-renga', cooldownDays: 6, opener: '尊氏', beats: [
    { who: 'A', ja: '直義、連歌をせぬか。', zh: '直义，来连歌吧？' },
    { who: 'B', ja: '今日は、気が進みませぬ。', zh: '今天不太想。' },
    { who: 'A', ja: 'そうか。では一人で詠んでおる。', zh: '这样啊。那我自己吟。' },
  ] },
  // 尊氏's poem, no profundity
  { id: 'c-poem', cooldownDays: 5, opener: '尊氏', beats: [
    { who: 'A', ja: '一首できた。', zh: '作好一首了。' },
    { who: 'B', ja: 'お聞かせください。', zh: '请念给我听。' },
    { who: 'A', ja: '……忘れた。', zh: '……忘了。' },
    { who: 'B', ja: '先ほどできたばかりではございませぬか。', zh: '不是刚刚才作好的吗？', end: 0.4 },
    { who: 'A', ja: 'また作る。', zh: '再作一首就是了。' },
  ] },
  // 尊氏's interest in the world beyond his brother
  { id: 'c-doves', cooldownDays: 4, when: { periods: ['morning', 'noon'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '今朝、山鳩が二羽来ておった。', zh: '今早来了两只山鸠。' },
    { who: 'B', ja: '左様でございますか。', zh: '是吗。' },
    { who: 'A', ja: '一羽は、よう肥えておった。', zh: '有一只很胖。' },
    { who: 'B', ja: '……それで。', zh: '……然后呢？' },
    { who: 'A', ja: 'それだけじゃ。', zh: '就这样。' },
  ] },
  // 直義: observation → analysis → his own joke
  { id: 'c-cat-east', cooldownDays: 5, opener: '直義', beats: [
    { who: 'A', ja: 'この猫は、朝は必ず東の縁におります。', zh: '这只猫早上一定待在东边的廊子上。' },
    { who: 'B', ja: '日が当たるからであろう。', zh: '因为晒得到太阳吧。' },
    { who: 'A', ja: 'いえ。私の膳が先に運ばれる側だからです。', zh: '不。因为那边是我的饭先端过来的一侧。' },
    { who: 'B', ja: '……よう見ておるな。', zh: '……你观察得真仔细。' },
  ] },
  // 直義 arranges the day; 尊氏 gets a task he finds suspicious
  { id: 'c-airing-books', weight: 0.8, cooldownDays: 20, when: { seasons: ['夏', '秋'], weather: ['clear'], periods: ['morning', 'noon', 'afternoon'] }, opener: '直義', beats: [
    { who: 'A', ja: '今日は書物を干します。兄上もお手伝いください。', zh: '今天要晒书。兄长也来帮忙。' },
    { who: 'B', ja: 'わしは何をすればよい。', zh: '我该做什么？' },
    { who: 'A', ja: '運んで、開かずに並べてください。', zh: '搬过去，不要打开，摆好就行。' },
    { who: 'B', ja: '開いてはならぬのか。', zh: '不能打开吗？' },
    { who: 'A', ja: '兄上は、読み始めると止まりませぬゆえ。', zh: '因为兄长一开始读就停不下来。' },
  ] },
  // where the flowers go: no agreement needed
  { id: 'c-vase', cooldownDays: 6, when: { scenes: ['veranda', 'study'] }, beats: [
    { who: 'A', 尊氏: ['花はここがよい。', '花放这里好。'], 直義: ['花は、こちらに置きとうございます。', '花我想放在这边。'] },
    { who: 'B', 尊氏: ['いや、あちらの方が日が当たる。', '不，那边晒得到太阳。'], 直義: ['いえ、あちらの方が映えます。', '不，放那边更好看。'] },
    { who: 'A', ja: '……', zh: '……' },
    { who: 'B', 尊氏: ['では、明日はあちらにしよう。', '那明天放那边。'], 直義: ['では、一日ずつにいたしましょう。', '那就一天换一次吧。'] },
  ] },
  // food, plainly
  { id: 'c-soup', cooldownDays: 3, when: { periods: ['dusk', 'afternoon'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '今宵の汁は何じゃ。', zh: '今晚的汤是什么？' },
    { who: 'B', ja: '存じませぬ。', zh: '不知道。' },
    { who: 'A', ja: 'お前なら知っておると思うた。', zh: '我以为你会知道。' },
    { who: 'B', ja: '何でも知っておるわけではございませぬ。', zh: '我也不是什么都知道。', end: 0.5 },
    { who: 'B', ja: '……蕪だそうです。', zh: '……听说是芜菁。' },
  ] },
  // a correction, delivered with some pride
  { id: 'c-which-year', cooldownDays: 8, when: { needs: 'item:河石' }, opener: '尊氏', beats: [
    { who: 'A', ja: 'この河石は、去年拾うたのであったな。', zh: '这块河石，是去年捡的吧。' },
    { who: 'B', ja: 'いいえ。もっと前でございます。', zh: '不。比那还早。' },
    { who: 'A', ja: 'そうであったか。', zh: '是吗。' },
    { who: 'B', ja: 'そうでございます。', zh: '是的。' },
  ] },
  // 直義 enjoying his own time; 尊氏 just notices
  { id: 'c-own-time', cooldownDays: 4, when: { scenes: ['study'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '何を笑うておる。', zh: '在笑什么？' },
    { who: 'B', ja: '書物に、おかしなことが書いてございました。', zh: '书上写了件好笑的事。' },
    { who: 'A', ja: '聞かせてくれ。', zh: '说给我听听。' },
    { who: 'B', ja: '兄上には、たぶんおかしくございませぬ。', zh: '兄长大概不会觉得好笑。', end: 0.6 },
    { who: 'A', ja: 'では、お前が笑うておるのを見ておる。', zh: '那我就看你笑。' },
  ] },
  // nothing happens; that is the point
  { id: 'c-wind', weight: 1.2, cooldownDays: 1, beats: [
    { who: 'A', 尊氏: ['風が出てきたな。', '起风了。'], 直義: ['風が出てまいりましたね。', '起风了呢。'] },
    { who: 'B', 尊氏: ['うむ。', '嗯。'], 直義: ['はい。', '嗯。'] },
  ] },
  { id: 'c-eboshi', cooldownDays: 6, opener: '直義', beats: [
    { who: 'A', ja: '兄上、烏帽子が曲がっております。', zh: '兄长，乌帽子歪了。' },
    { who: 'B', ja: '誰も見ておらぬ。', zh: '又没人看。' },
    { who: 'A', ja: '私が見ております。', zh: '我在看。' },
  ] },
  // 炉端 (Claude, 2026-12-12): small talk by the sunken hearth. 焼き餅 at the 炉 and 宋 tea poems comparing the sound of
  // boiling water to wind in the pines (羅大経『鶴林玉露』「松風檜雨到来初」) are things 直義 could know; nothing else is claimed.
  { id: 'c-robata-mochi', cooldownDays: 4, when: { scenes: ['robata'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '直義、餅を焼こうか。', zh: '直义，烤块年糕吧？' },
    { who: 'B', ja: '……一つだけでございますよ。', zh: '……只烤一块哦。' },
    { who: 'A', ja: 'うむ。一人一つずつじゃ。', zh: '嗯，一人一块。' },
    { who: 'B', ja: '……それなら、よいでしょう。', zh: '……那倒也行。' },
  ] },
  { id: 'c-robata-sleeve', cooldownDays: 5, when: { scenes: ['robata'] }, opener: '直義', beats: [
    { who: 'A', ja: '兄上、お袖が火に近うございます。', zh: '兄长，袖子离火太近了。' },
    { who: 'B', ja: 'おお。', zh: '哦。' },
    { who: 'A', ja: '……もう少し、こちらへ。', zh: '……再往这边挪一点。' },
    { who: 'B', ja: 'そちらの方が暖かそうじゃな。', zh: '你那边看着更暖和嘛。' },
  ] },
  { id: 'c-robata-matsukaze', weight: 0.7, cooldownDays: 10, when: { scenes: ['robata'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '鍋が鳴り出したな。', zh: '锅响起来了。' },
    { who: 'B', ja: '宋の人は、湯の煮える音を松風にたとえたそうでございます。', zh: '听说宋人把水开的声音比作松风。' },
    { who: 'A', ja: 'ここには本物の松風もあるがの。', zh: '这里可是有真的松风呢。' },
    { who: 'B', ja: '……では、どちらも聞いておきましょう。', zh: '……那就两样都听着吧。' },
  ] },
  { id: 'c-robata-snow', cooldownDays: 3, when: { scenes: ['robata'], weather: ['snow'] }, opener: '直義', beats: [
    { who: 'A', ja: '雪の日は、ここが一番でございますね。', zh: '下雪天，还是这里最好。' },
    { who: 'B', ja: '書斎よりもか。', zh: '比书斋还好？' },
    { who: 'A', ja: '……書を持ってくればよいのです。', zh: '……把书带过来就好了。' },
    { who: 'B', ja: 'それでは、書斎と変わらぬではないか。', zh: '那不就和书斋一样了吗？' },
  ] },
  { id: 'c-robata-cat', cooldownDays: 3, when: { scenes: ['robata'], needs: 'cat-here' }, opener: '尊氏', beats: [
    { who: 'A', ja: '猫め、いちばん暖かいところを知っておる。', zh: '这猫，最暖和的地方它最清楚。' },
    { who: 'B', ja: '兄上のお隣でございますね。', zh: '是兄长身边呢。' },
    { who: 'A', ja: '……火の隣じゃ。', zh: '……是火边上。' },
  ] },
  // 小佛堂 (Claude, 2026-12-13): small talk in the little 持仏堂. Incense here is 焼香 in a 香炉 (stick 線香 comes much
  // later); 樒 is the plant set before the buddhas; the 常灯明 is an oil lamp kept burning. Nothing else is claimed.
  { id: 'c-shrine-tomyo', cooldownDays: 5, when: { scenes: ['shrine'] }, opener: '直義', beats: [
    { who: 'A', ja: '灯明の油を足しておきました。', zh: '灯里的油我添过了。' },
    { who: 'B', ja: '夜のうちに消えぬようにか。', zh: '怕夜里灭了？' },
    { who: 'A', ja: 'はい。ここの灯だけは。', zh: '是。只有这里的灯。' },
    { who: 'B', ja: '……そなたらしいの。', zh: '……真像你。' },
  ] },
  { id: 'c-shrine-shikimi', cooldownDays: 6, when: { scenes: ['shrine'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '樒を替えたのは、そなたか。', zh: '樒枝是你换的？' },
    { who: 'B', ja: '今朝、裏の山で折ってまいりました。', zh: '今早在后山折的。' },
    { who: 'A', ja: 'よい香りじゃ。', zh: '真香。' },
    { who: 'B', ja: '……仏さまのためでございますよ。', zh: '……那是供佛的。' },
  ] },
  { id: 'c-shrine-jizo', weight: 0.8, cooldownDays: 8, when: { scenes: ['shrine'] }, opener: '直義', beats: [
    { who: 'A', ja: 'このお地蔵さまは、兄上の絵に似ておられます。', zh: '这尊地藏，和兄长画的很像。' },
    { who: 'B', ja: '逆じゃ。わしの絵が似てきたのよ。', zh: '反了。是我的画越画越像他。' },
    { who: 'A', ja: '……では、もう少し似せてくださいませ。', zh: '……那就请再画得像一点。' },
  ] },
  { id: 'c-shrine-smoke', cooldownDays: 4, when: { scenes: ['shrine'], periods: ['morning'] }, opener: '尊氏', beats: [
    { who: 'A', ja: '今朝は、香の煙がまっすぐじゃな。', zh: '今早的香烟是直的。' },
    { who: 'B', ja: '風がございませんから。', zh: '因为没有风。' },
    { who: 'A', ja: 'よい日になりそうじゃ。', zh: '看来是个好日子。' },
    { who: 'B', ja: '……兄上は、毎朝そう仰せです。', zh: '……兄长每天早上都这么说。' },
  ] },
);
