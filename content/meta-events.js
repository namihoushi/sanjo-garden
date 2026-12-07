// Content schema: unique id, eligible scene, cooldown in JST days, chance per
// eligible visible five-minute window, trigger predicate, and bilingual beats.
// Only the runtime can translate an approved effect key into a state change.
(function (root) {
  const events = [
    {id:'guest',scene:'veranda',cooldown:35,chance:.045,when:c=>c.visibleMinutes>=18 && c.quiet,
      effect:'third-bowl',lines:[
        ['直義','兄上、誰かおいでのような気がいたします。','兄长，总觉得仿佛有谁来了。'],
        ['尊氏','そうか。ならば、もう一碗置いておこう。','是吗。那就再摆一碗吧。']]},
    {id:'pattern',scene:'stream',cooldown:42,chance:.04,when:c=>c.water?.status==='supported',
      effect:'water-note',lines:[
        ['直義','雨のあとには、いつもあの低い石が隠れます。今度はいつ顔を出すでしょう。','下雨后，那块低石总要没进水里。这回又要何时才露出来呢。'],
        ['尊氏','石にも、姿を隠したい日があるのかもしれぬ。','兴许石头也有想藏起来的日子。']]},
    {id:'new-path',scene:'pines',cooldown:365,chance:.12,once:true,when:c=>c.changes.includes('pines'),
      effect:'noticed-path',lines:[
        ['尊氏','ここからだと松の枝がよく見えるな。','从这里看，松枝倒看得清楚。'],
        ['直義','ええ。ここまで通れるようになったので、よく覚えておきましょう。','是啊。如今已经走得到这里了，我且把路记下来。']]},
    {id:'works-office',scene:'study',cooldown:365,chance:.005,once:true,when:c=>c.seen['new-path'],
      effect:'works-paper',lines:[
        ['直義','松の径ひと筋に、書付が二枚。控えは一枚で足りましょう。','修一条松径，竟有两张文书。留一张底稿也就够了。'],
        ['尊氏','裏が白い方は、絵に使うぞ。','背面空着的那张，就给我画画吧。']]},
    {id:'gift',scene:'veranda',cooldown:14,chance:.16,when:c=>Boolean(c.gift),
      effect:'return-gift',lines:[
        ['直義','お預かりした{giftJa}は、こちらへ置きました。','来客留下的{gift}，我放在这里了。'],
        ['尊氏','では、こちらからもひとつ。あの席へ置いておこう。','那咱们也留一样吧。就摆在那张座上。']]},
    {id:'plain-day',scene:'veranda',cooldown:28,chance:.035,when:c=>c.quiet && c.weather==='clear' && c.period==='afternoon',
      effect:'shared-rest',lines:[
        ['尊氏','こうして日が傾くのを見るのが、わしは好きじゃ。','我喜欢就这么坐着，看日头慢慢西斜。'],
        ['直義','ええ、兄上。もう少しここにおりましょう。','嗯，兄长。我们再坐一会儿吧。']]}
  ];
  if(typeof module!=='undefined' && module.exports)module.exports=events;
  else root.SanjoMetaEvents=events;
})(globalThis);
