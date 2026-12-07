(() => {
  const svg = document.querySelector('main > svg');
  const backdrop = svg.querySelector('image');
  const ns = svg.namespaceURI;
  const group = document.createElementNS(ns,'g');
  group.setAttribute('pointer-events','none');
  if (backdrop) backdrop.after(group);
  let previousKey = '';
  let view = null;
  const sceneNames = SanjoLife.depth.places;
  const viewMenu = document.createElement('nav');
  viewMenu.id = 'livingViews';
  viewMenu.setAttribute('aria-label','观察小院');
  for (const [id, label] of [['auto','随景'],['respect','尊氏'],['monk','慧源']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.view = id;
    button.addEventListener('click',()=>{view=id==='auto'?null:id==='respect'?'尊氏':'直义';paint()});
    viewMenu.append(button);
  }
  document.getElementById('lifeStatus').after(viewMenu);
  const props = document.createElementNS(ns,'g');
  props.setAttribute('pointer-events','none');
  svg.insertBefore(props,document.getElementById('bro'));
  let previousPose = '';

  function place() {
    if (Date.now() < manual || s.story || s.storyCaption || Object.keys(s.away || {}).length ||
        window.SanjoFestivalPlaying?.() || window.SanjoHistoricalPlaying?.()) return null;
    if (!SanjoLife.visible(s)) {
      const row=s.livingHistory?.recent?.at(-1);
      if (row?.slot===Math.floor(simMs()/SanjoLife.SLOT) && ['odd-moon','check-moon','odd-sutra'].includes(row.id))
        return row.scene;
      return null;
    }
    if (view && s.livingHistory.actors[view]) return s.livingHistory.actors[view].scene;
    const actors = Object.values(s.livingHistory.actors);
    const [first,second]=actors;
    if (first.since===second.since) return actors[Math.floor(first.since/2)%2].scene;
    return (first.since>second.since?first:second).scene;
  }

  function paintObjects(scene,h) {
    const g = h?.garden;
    const t = h?.traces || {};
    const key = [scene,g?.plant.stage,g?.bird.stage,t.stones,t.reading,t.sutra,t.stream,t.flowers,t.jizo,h?.depth?.items.stone?.place,h?.depth?.items.painting?.placed,h?.depth?.seeds.sprouted].join(':');
    if (key === previousKey) return;
    previousKey = key;
    const drawings = [];
    if (scene === 'veranda') {
      if (g?.bird.stage && g.bird.stage !== 'away')
        drawings.push('<path d="M416 192q13 6 24 -1q-3 12 -12 11q-9 -1 -12 -10Z" fill="#958065" stroke="#5a5242"/><path d="M419 195l16 3m-8 -5l-3 8" fill="none" stroke="#675640"/>');
      if (['building','nesting'].includes(g?.bird.stage))
        drawings.push('<path d="M428 193q-6 -3 -4 -6q2 -3 5 0q5 -1 7 4l-5 3Z" fill="#646251"/>');
      if (g?.plant.stage === 'shoot')
        drawings.push('<path d="M712 327q0 -13 4 -19m-4 13q-3 -8 -9 -8q1 7 9 8m2 -5q4 -6 9 -5q-3 5 -9 5" fill="#809268" stroke="#566e4c"/>');
      if (!g || g.plant.stage === 'flower') {
        const bloom = '<path d="M0 -3q-8 -9 -9 0q-5 8 4 8q5 10 10 0q9 0 4 -8q-1 -9 -9 0Z" fill="#9e3f3a"/><circle r="3" fill="#e2c27a"/>';
        for (const [x,y] of [[685,125],[697,154],[729,136],[755,194],[772,153],[742,217],[781,128]])
          drawings.push('<g transform="translate('+x+' '+y+')">'+bloom+'</g>');
      }
      if (g?.plant.stage === 'fruit')
        drawings.push('<path d="M733 248l7 11m34 -50l4 9" stroke="#66513f"/><circle cx="740" cy="260" r="5" fill="#877749"/><circle cx="778" cy="220" r="4" fill="#877749"/>');
      if (h?.depth?.seeds.sprouted) drawings.push('<path d="M702 334q0-9 3-15m-3 10q-5-7-9-6m10 1q5-7 9-6" fill="none" stroke="#506d50" stroke-width="2"/>');
      if (t.stones && h?.depth?.items.stone?.place!=='study')
        drawings.push('<path d="M74 347q14 -12 28 3l-2 7H71Z" fill="#928f81" stroke="#615e52"/><path d="M80 348q8 -4 15 0" fill="none" stroke="#b6aa8d"/>');
    }
    if (scene === 'study') {
      if (t.reading || t.sutra || t.stream || t.flowers)
        drawings.push('<path d="M654 111h37v9h-37q-5 -5 0 -9Z" fill="#dfd0ac" stroke="#897052"/><path d="M657 112v7m17 -8v9" stroke="#89634d"/>');
      if (h?.depth?.items.stone?.place==='study')
        drawings.push('<path d="M320 360q6-10 16-1l-2 5h-16Z" fill="#7c8074" stroke="#5e675d"/>');
      if (h?.depth?.items.painting ? h.depth.items.painting.placed : t.jizo)
        drawings.push('<g transform="translate(386 67)" stroke="#837056"><path d="M-11 0h98m-98 132h98" stroke="#69523d" stroke-width="3"/><path d="M-8 2h92v128H-8Z" fill="#af9570"/><path d="M2 15h72v101H2Z" fill="#e4d5b2"/><ellipse cx="37" cy="45" rx="16" ry="17" fill="none" stroke="#b49b69"/><path d="M33 52q-7 -4 -5 -11q2 -8 10 -7q10 3 7 12q-1 4 -7 6q12 14 19 36q-20 12 -41 1q6 -21 17 -37Zm-5 20l19 17m-24 -9l16 -17m17 -20v46" fill="none" stroke="#68594d"/><path d="M17 97q20 -7 40 0q-18 10 -40 0Z" fill="#ac9672"/></g>');
    }
    group.innerHTML = drawings.join('');
  }

  const prev = paint;
  paint = function () {
    prev();
    const scene = svg.dataset.scene || 'veranda';
    const h = s.livingHistory;
    paintObjects(scene,h);
    const focus = place();
    viewMenu.hidden = !focus || !SanjoLife.visible(s);
    for (const button of viewMenu.children)
      button.setAttribute('aria-pressed', String(button.dataset.view===(view==='尊氏'?'respect':view==='直义'?'monk':'auto')));
    document.getElementById('cat').style.pointerEvents='';
    if (!focus || !SanjoLife.visible(s)) {props.replaceChildren();previousPose='';document.getElementById('cat').style.rotate='';return;}
    const invitation = h.invitation || h.response;
    if (invitation && simMs()-invitation.slot*SanjoLife.SLOT < 45e3 && s.scene.every(line=>!line)) {
      const {from,accepted,id} = invitation;
      const brother = from==='尊氏';
      const invite = {
        tea:brother?['茶を飲まぬか。','喝茶吗？']:['兄上、お茶はいかがですか。','兄长，要喝茶吗？'],
        listen:brother?['水の音を聞きに行かぬか。','要去听水声吗？']:['兄上、川の音を聞きに参りませんか。','兄长，要去听溪声吗？'],
        'pine-watch':brother?['松の小径を行かぬか。','去松径走走吗？']:['兄上、松の小径を歩きませんか。','兄长，要去松径走走吗？'],
        look:brother?['庭を見ておらぬか。','来看看庭院吗？']:['兄上、庭をご一緒にいかがですか。','兄长，要一起看看庭院吗？']
      };
      const line = accepted===undefined?invite[id]:accepted?
        brother?['よかろう。','好啊。']:['ええ、兄上。','好，兄长。']:
        brother?['今は手が離せぬ。また後でな。','我现在腾不出手，晚些吧。']:
          ['兄上、今は手が離せませぬ。','兄长，我现在腾不出手。'];
      if (line) document.getElementById('dialog').textContent=(brother?'尊氏':'直義')+' · '+line[0]+' / '+line[1];
    }
    const lines = [];
    for (const [who,id] of [['尊氏','bro'],['直义','tada']]) {
      const actor = h.actors[who];
      const here = actor.scene === focus;
      const el = document.getElementById(id);
      el.style.opacity = here ? 1 : 0;
      if (here) {
        const working = actor.intent === 'project';
        el.style.translate = working ? (focus === 'study' ? (id==='bro'?'32px 10px':'-25px 10px') : '-25px -12px') : '0 0';
        el.style.rotate = working ? '3deg' : '0deg';
      }
      const name = SanjoLife.projects.find(p=>p.id===actor.id)?.name || SanjoLife.ordinary[actor.id]?.name;
      lines.push((who==='直义'?'慧源':who)+' · '+(here?'':sceneNames[actor.scene]+' / ')+name);
    }
    const cat = h.garden.cat;
    document.getElementById('cat').style.opacity = cat.scene === focus ? 1 : 0;
    if(cat.scene!==focus)document.getElementById('cat').style.pointerEvents='none';
    document.getElementById('cat').style.translate = cat.action === 'pounce' ? '205px -25px' :
      cat.action === 'watch' ? '135px -12px' : '0 0';
    const poseKey = [focus,cat.action,...Object.values(h.actors).map(a=>a.scene+a.id)].join(':');
    if (poseKey!==previousPose) {
      previousPose=poseKey;
      const sceneProps=[];
      for (const [who,x] of [['尊氏',454],['直义',300]]) {
        const actor=h.actors[who];
        if (actor.scene!==focus) continue;
        if (actor.id==='jizo')
          sceneProps.push('<path d="M'+x+' 363h42l13 17h-54Z" fill="#eee2be" stroke="#9c8662"/><path d="M'+(x+20)+' 371l14-14" stroke="#574835" stroke-width="2"/>');
        if (['reading','sutra'].includes(actor.id))
          sceneProps.push('<path d="M'+(x-20)+' 357h43v15h-43q-7-7 0-15Z" fill="#eee2be" stroke="#9c8662"/><path d="M'+(x-12)+' 360h24m-24 4h19" stroke="#9f9379"/>');
      }
      props.innerHTML=sceneProps.join('');
    }
    document.getElementById('cat').style.rotate = cat.action==='stretch'?'7deg':'0deg';
    if (focus==='veranda' && s.livingHistory.culture?.cases.cat?.slot===Math.floor(simMs()/SanjoLife.SLOT))
      document.getElementById('cat').style.translate='190px -30px';
    if (cat.action==='near') document.getElementById('cat').style.translate='52px 4px';
    document.getElementById('lifeStatus').textContent = lines.join('　');
  };
  window.SanjoLifeScene = {place};
})();
