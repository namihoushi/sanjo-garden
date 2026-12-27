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
  for (const [id, label] of [['auto','随景'],['respect','尊氏'],['monk','直义']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.view = id;
    button.addEventListener('click',()=>{view=id==='auto'?null:id==='respect'?'尊氏':'直义';paint()});
    viewMenu.append(button);
  }
  document.getElementById('lifeStatus').after(viewMenu);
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
    return window.SanjoPresentation?.follow(s.livingHistory.actors) || 'veranda';
  }

  // 落椿：where fallen camellias lie (on the grass under the bush, above the path, left and right of the trunk), in the order they
  // appear; how many by month (fewer in the first month of bloom, most in early spring, thinning as the bush finishes).
  const OCHI = [[733,297,0],[712,304,1],[757,288,0],[699,293,-1]];
  const OCHI_COUNT = {12:1,1:2,2:3,3:4,4:3};
  const OCHI_UP = '<ellipse cy="2.5" rx="9" ry="2.6" fill="#3f4a33" opacity=".22"/><path d="M-8 0q0-6 8-6q8 0 8 6q-1 4-8 4q-7 0-8-4Z" fill="#9e3f3a" stroke="#6f2c28" stroke-width=".8"/><path d="M-5 -1q5 -4 10 0M0 -5.5v3" fill="none" stroke="#7b302c" stroke-width=".8"/><ellipse cy="-2.4" rx="2.8" ry="1.6" fill="#e2c27a" stroke="#b08f4a" stroke-width=".5"/>';
  const OCHI_SIDE = '<ellipse cx="1" cy="3" rx="8" ry="2.2" fill="#3f4a33" opacity=".22"/><path d="M-6 -6q-4 5 0 9q6 2 9 -2l-1 -7q-4 -3 -8 0Z" fill="#9e3f3a" stroke="#6f2c28" stroke-width=".8"/><path d="M-3 -5q-2 4 0 7" fill="none" stroke="#7b302c" stroke-width=".8"/><path d="M2 -5.5q4 1 4 4q-2 2.5 -4 1.5Z" fill="#e2c27a" stroke="#b08f4a" stroke-width=".5"/>';
  function ochiTsubaki(g) {
    if (g && g.plant.stage !== 'flower') return 0;
    const date = typeof garden === 'function' ? garden()?.date : null;
    return date ? OCHI_COUNT[+date.slice(5,7)] || 0 : 0;
  }
  // 松の巣の鳥 (Claude, 2026-12-27): what the nest in the pine shows. The old drawing was the same small blob whether a
  // bird was carrying grass, flying back, or the branch was still; now the picture follows life-depth's own bird fact
  // (SanjoDepth.birdMotion, read-only) so the cat's ear turn during a bird episode (#408) has something in the frame.
  // building: a half-made nest with loose straws; carrying: a small brown bird (雀-like, 鳥獣戯画 ink line) on the rim with
  // a straw in its beak; nesting: the bird sits low in the bowl; returning: it alights with wings raised; empty: the bowl.
  const INK = 'stroke="#3d3428" stroke-width=".7" stroke-linejoin="round"';
  const BOWL = '<path d="M-10 -2q10 7 20 0q-1 7 -10 7q-9 0 -10 -7Z" fill="#8c7656" '+INK+'/>'+
    '<path d="M-9 -1l17 2m-15 2l13 -3m-11 -1l8 4m-1 -5l-6 4" fill="none" stroke="#5f4f3a" stroke-width=".5"/>';
  const LIP = '<path d="M-10 -2q10 4 20 0q-1 3 -10 3.6q-9 -.4 -10 -3.6Z" fill="#8c7656" '+INK+'/>';
  const LOOSE = '<path d="M-12 -3l5 2m14 -3l6 -2m-17 6l-4 3" fill="none" stroke="#9c8562" stroke-width=".55" stroke-linecap="round"/>';
  const BIRD = (x,y,body) => '<g transform="translate('+x+' '+y+')">'+body+'</g>';
  // facing left; body 9 long, white cheek, dark bib (a tree sparrow, common round a mountain hermitage)
  const SIT = '<path d="M-4 -1q0 -4 4 -4q4 0 6 3l4 1l-4 1q-2 3 -6 3q-4 0 -4 -4Z" fill="#8a6644" '+INK+'/>'+
    '<path d="M-4 -2q0 -4 3 -4q3 0 3 3q-2 2 -6 1Z" fill="#6e4a32" '+INK+'/><path d="M-4 -2.6l-2 .6l2 .5" fill="#3d3428"/>'+
    '<path d="M-3.2 -1.9q1.6 1.1 3.8 .3q-.4 -1.2 -1.6 -1.2q-1.2 .4 -2.2 .9Z" fill="#efe7d6"/><circle cx="-2.4" cy="-3.6" r=".45" fill="#1f1a14"/>'+
    '<path d="M1 -2q3 0 5 1.5" fill="none" stroke="#4e3a28" stroke-width=".5"/>';
  const NEST = {
    building: BOWL.replace('#8c7656','#a08a64') + LOOSE,
    carrying: BOWL.replace('#8c7656','#a08a64') + LOOSE + BIRD(6,-3,SIT+'<path d="M-6 -2.4l-7 -1.6m3 .7l-2 2" fill="none" stroke="#b49a68" stroke-width=".7" stroke-linecap="round"/>'),
    nesting: BOWL + BIRD(1,-1,'<path d="M-5 0q0 -4 4 -4q4 0 6 2l3 0l-3 2Z" fill="#8a6644" '+INK+'/><path d="M-5 -1q0 -4 3 -4q3 0 3 3Z" fill="#6e4a32" '+INK+'/><path d="M-5 -1.6l-2 .5l2 .5" fill="#3d3428"/><circle cx="-3.4" cy="-2.6" r=".45" fill="#1f1a14"/>') + LIP,
    returning: BOWL + BIRD(5,-4,'<path d="M1 -3q0 -6 4 -8q0 5 -1 8Z" fill="#5e4430" '+INK+'/>'+SIT+'<path d="M0 -3q3 -6 9 -6q-3 3 -5 7Z" fill="#7a5a3e" '+INK+'/>'),
    empty: BOWL
  };
  function nestBird(g,h) {
    const stage = g?.bird?.stage;
    if (!stage || stage === 'away') return '';
    if (!NEST[stage]) return '';
    const slot = typeof simMs === 'function' ? Math.floor(simMs()/SanjoLife.SLOT) : NaN;
    const moving = typeof garden === 'function' && window.SanjoDepth?.birdMotion?.(h,garden(),slot);
    return moving ? (stage === 'building' ? 'carrying' : 'returning') : stage;
  }
  function paintObjects(scene,h) {
    const g = h?.garden;
    const t = h?.traces || {};
    const bird = nestBird(g,h);
    const key = [scene,g?.plant.stage,bird,t.stones,t.reading,t.sutra,t.stream,t.flowers,t.jizo,h?.depth?.items.stone?.place,h?.depth?.items.painting?.placed,h?.depth?.seeds.sprouted,ochiTsubaki(g)].join(':');
    if (key === previousKey) return;
    previousKey = key;
    const drawings = [];
    if (scene === 'veranda') {
      // 松の巣 (Claude, 2026-12-27): the nest sits in the crook of the near pine's lower branch, clear of the veranda post.
      if (bird) drawings.push('<g class="matsu-su" data-bird="'+bird+'" transform="translate(409 163)">'+NEST[bird]+'</g>');
      // 芽 (Claude, 2026-12-19): at the camellia's foot, right of where 尊氏 stands to look at the flowers, so he does not hide it;
      // presentation.js SHOOT points here
      if (g?.plant.stage === 'shoot')
        drawings.push('<path d="M770 333q0 -13 4 -19m-4 13q-3 -8 -9 -8q1 7 9 8m2 -5q4 -6 9 -5q-3 5 -9 5" fill="#809268" stroke="#566e4c"/>');
      if (!g || g.plant.stage === 'flower') {
        const bloom = '<path d="M0 -3q-8 -9 -9 0q-5 8 4 8q5 10 10 0q9 0 4 -8q-1 -9 -9 0Z" fill="#9e3f3a"/><circle r="3" fill="#e2c27a"/>';
        for (const [x,y] of [[685,125],[697,154],[729,136],[755,194],[772,153],[742,217],[781,128]])
          drawings.push('<g transform="translate('+x+' '+y+')">'+bloom+'</g>');
      }
      // 落椿 (Claude, 2026-12-26): a camellia drops its flowers whole, so from midwinter on a few lie face-up or on their
      // side under the bush. They give 直义's downward glance at the flowers (#387) something to rest on in the seasons
      // with no shoot. Drawn from the date alone (no save field); kept clear of the shoot, the sprout and the stone.
      for (const [x,y,side] of OCHI.slice(0,ochiTsubaki(g)))
        drawings.push('<g class="ochi-tsubaki" transform="translate('+x+' '+y+')'+(side<0?' scale(-1 1)':'')+'">'+(side?OCHI_SIDE:OCHI_UP)+'</g>');
      if (g?.plant.stage === 'fruit')
        drawings.push('<path d="M733 248l7 11m34 -50l4 9" stroke="#66513f"/><circle cx="740" cy="260" r="5" fill="#877749"/><circle cx="778" cy="220" r="4" fill="#877749"/>');
      if (h?.depth?.seeds.sprouted) drawings.push('<path d="M702 334q0-9 3-15m-3 10q-5-7-9-6m10 1q5-7 9-6" fill="none" stroke="#506d50" stroke-width="2"/>');
      if (t.stones && h?.depth?.items.stone?.place!=='study')
        drawings.push('<path d="M74 347q14 -12 28 3l-2 7H71Z" fill="#928f81" stroke="#615e52"/><path d="M80 348q8 -4 15 0" fill="none" stroke="#b6aa8d"/>');
    }
    if (scene === 'study') {
      if (t.reading || t.sutra || t.stream || t.flowers)
        drawings.push('<path d="M654 111h37v9h-37q-5 -5 0 -9Z" fill="#dfd0ac" stroke="#897052"/><path d="M657 112v7m17 -8v9" stroke="#89634d"/>');
      if (!window.SanjoQuiet && h?.depth?.items.stone?.place==='study')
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
    if (!focus || !SanjoLife.visible(s) || window.SanjoPresentation?.browsing()) return;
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
      // A pinned live room can be different from the brothers' actual location.
      // Responses use the responder as `from`, not the original inviter.
      if (line && h.actors?.[from]?.scene===scene) document.getElementById('dialog').textContent=(brother?'尊氏':'直義')+' · '+line[0]+' / '+line[1];
    }
    const lines = Object.entries(h.actors).map(([who,actor])=>{
      const name=SanjoLife.projects.find(p=>p.id===actor.id)?.name || SanjoLife.ordinary[actor.id]?.name;
      return who+' · '+(actor.scene===scene?'':sceneNames[actor.scene]+' / ')+name;
    });
    document.getElementById('lifeStatus').textContent=lines.join('　');
  };
  window.SanjoLifeScene = {place,reset:()=>{view=null;}};
})();
