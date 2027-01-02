(() => {
  'use strict';
  const stage=document.querySelector('main > svg'), M=window.SanjoStageModel;
  const ns=stage.namespaceURI, main=stage.parentElement;
  const hallLayer=document.createElementNS(ns,'g');
  hallLayer.id='hallPractice';
  hallLayer.setAttribute('pointer-events','none');
  let hallStamp='';
  function updateHall(cast,scene){
    const lines=[];
    let flower=false;
    if(scene==='shrine'&&!s.story&&!s.storyCaption){
      for(const p of cast.people){
        if(!p.visible)continue;
        const who=p.id==='bro'?'尊氏':'直义';
        const rite=window.SanjoLife?.observance(s.livingHistory?.actors?.[who],simMs());
        if(!rite)continue;
        p.pose=rite.pose;p.bow=rite.bow;p.gassho=rite.pose==='sit';
        // Only the actual bead recitation phase gets its own hand arrangement.
        p.beads=p.id==='tada'&&rite.action==='持珠默念';
        flower=flower||rite.flower;
        lines.push(who+'　'+rite.line);
      }
    }
    const moment=SanjoLife.moment(s,simMs());
    const active=moment?.scene===scene&&(scene==='bedroom'||cast.people[1]?.visible);
    if(moment?.lap){
      Object.assign(cast.cat,{visible:active,action:'sleep',x:240,y:358,scale:.79});
    }
    let screen=false,shoes=false;
    if(active){
      const [bro,tada]=cast.people;
      const elapsed=simMs()-moment.slot*SanjoLife.SLOT;
      if(hallLayer.visit!==moment.slot){
        hallLayer.visit=moment.slot;
        hallLayer.start=simMs();
      }
      const beat=Math.floor((simMs()-hallLayer.start)/6500);
      const talking=beat<moment.lines.length;
      if(moment.id==='sleeve'){
        screen=true;
        Object.assign(bro,{x:704,y:369,pose:'stand',peek:true,gassho:false});
        flower=false;
        if(!talking){
          bro.visible=false;
          if(moment.lines.at(-1).includes('改日'))tada.pose='turn';
        }
      }
      if(moment.id==='wait'||moment.id==='leave'){
        shoes=true;
        Object.assign(bro,{x:692,y:381,pose:'sit',gassho:false});
        if(moment.id==='leave')bro.visible=false;
        else bro.x=571;
        flower=false;
      }
      if(moment.lap&&elapsed<130000)cast.cat.action='watch';
      if(talking||moment.lap||shoes||screen){
        lines.length=0;
        lines.push(talking?moment.lines[beat]:moment.lap?'直义轻轻收拢衣袖，仍未起身。':moment.lines.at(-1));
      }
    }else hallLayer.visit=null;
    const stamp=lines.join('|')+screen+shoes+flower;
    if(stamp===hallStamp)return;
    hallStamp=stamp;
    hallLayer.replaceChildren();
    if(!lines.length)return;
    stage.append(hallLayer);
    if(screen||shoes){
      const door=make('g',{'data-doorway':'',stroke:'#513e2a','stroke-width':1.6});
      door.innerHTML='<path fill="#b7905f" d="M694 0H720V386H694Z"/><path d="M700 0V386M715 0V386" opacity=".5"/><path fill="#64462f" d="M690 365H724V386H690Z"/><path fill="#ceb585" d="M720 0H800V373H720Z"/><path d="M740 0V373M773 0V373" opacity=".3"/>';
      if(shoes)door.innerHTML+='<g transform="translate(623 371)" fill="#b08a52"><ellipse rx="15" ry="6"/><ellipse cy="13" rx="15" ry="6"/><path d="M-4 -6L4 0L-4 6M-4 7L4 13L-4 19" fill="none"/></g>';
      hallLayer.append(door);
    }
    if(flower){
      const vase=make('g',{transform:'translate(324 314)'});
      vase.innerHTML='<path d="M0 0Q-1 -36 -19 -49M0 -12Q3 -40 12 -43" fill="none" stroke="#435936" stroke-width="2"/><path d="M-4 -22Q-24 -19 -26 -34Q-13 -34 -4 -22M2 -17Q5 -32 20 -26Q15 -15 2 -17" fill="#49664a"/><path d="M-6 -9H6Q4 -4 10 3Q13 16 0 16Q-13 16 -10 3Q-4 -4 -6 -9" fill="#72928c" stroke="#47382b"/>';
      for(const [x,y] of [[-19,-49],[12,-43]]){
        for(let i=0;i<5;i++)vase.append(make('circle',{cx:x+5*Math.cos(i*1.257),cy:y+5*Math.sin(i*1.257),r:4.8,fill:'#f9e6ce'}));
        vase.append(make('circle',{cx:x,cy:y,r:3,fill:'#ca8832'}));
      }
      hallLayer.append(vase);
    }
    const top=446-28*lines.length;
    hallLayer.append(make('rect',{x:110,y:top-5,width:580,height:28*lines.length+6,fill:'#f8eed7',opacity:.93}));
    lines.forEach((line,i)=>{
      const t=make('text',{x:400,y:top+17+i*28,'text-anchor':'middle','font-size':22,fill:'#493927','font-family':'serif'});
      t.textContent=line;hallLayer.append(t);
    });
  }
  const make=(tag,attrs={})=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
    return node;
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // A tiny, purely visual sleep twitch. CSS handles live reduced-motion changes.
  const dreamStyle=document.createElement('style');
  dreamStyle.textContent=`
    @media(prefers-reduced-motion:no-preference){
      #bro[data-peeking]{animation:brush-pillar 1.35s ease-in-out 3}
      @keyframes brush-pillar{0%,100%{translate:0 0}55%{translate:6px 1px}}
      /* A small draw of the free hand, followed by the hanging loop; no pose or progress change. */
      [data-shrine-beads] .sanjo-bead-pinch{animation:sanjo-bead-pinch 4.8s ease-in-out infinite}
      [data-shrine-beads] .sanjo-bead-loop{animation:sanjo-bead-loop 4.8s ease-in-out infinite}
      @keyframes sanjo-bead-pinch{0%,64%,100%{translate:0 0}76%,82%{translate:0 1.4px}}
      @keyframes sanjo-bead-loop{0%,68%,100%{translate:0 0}80%,86%{translate:0 .7px}}
    }
    @keyframes sanjo-dream-ear {
      0%, 91%, 95%, 100% { transform: rotate(0deg); }
      92%, 94% { transform: rotate(7deg); }
      93% { transform: rotate(-3deg); }
    }
    #cat[data-action="sleep"] .sanjo-dream-ear, .sanjo-curled-ear {
      transform-box: fill-box; transform-origin: 50% 100%;
      animation: sanjo-dream-ear 19s linear infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      #cat[data-action="sleep"] .sanjo-dream-ear, .sanjo-curled-ear { animation: none; }
    }`;
  document.head.append(dreamStyle);
  const artwork={};
  for (const name of Object.keys(M.spaces)) {
    const preload=new Image();
    preload.src='assets/'+name+'.svg'+(name==='bedroom'?'?stage=21':'');
  }
  const rigs={};
  const origin={bro:[466,384],tada:[330,382],cat:[327,379]};
  for (const [id,[x,y]] of Object.entries(origin)) {
    const actor=document.getElementById(id);
    const ground=make('g',{class:'figure-ground'});
    const body=make('g');
    const costume=make('g',{transform:'translate('+(-x)+' '+(-y)+')'});
    const added=make('g',{'pointer-events':'none'});
    const art=make('g',{'pointer-events':'none'});
    const shadow=make('ellipse',{cx:0,cy:0,rx:id==='cat'?34:61,ry:id==='cat'?6:8,fill:'#443d31',opacity:'.23'});
    const hem=make('g',{'pointer-events':'none'});
    const native=make('g');
    native.append(...actor.childNodes);
    if(id==='cat'){
      const ears=native.querySelector('path[d^="M294 330L304 336"]');
      if(ears){ears.classList.add('sanjo-dream-ear');ears.setAttribute('data-cat-ear-patch','');}
      native.querySelector('path[d^="M291 360Q286 346"]')?.setAttribute('data-cat-head-outline','');
      // 片目 (Claude, 2026-12-19): the closed 引目 of the sleeping cat; hidden only while it bats at the air
      native.querySelector('path[d^="M298 352q3 2 6 0"]')?.setAttribute('data-cat-eyes','');
      for(const tail of native.querySelectorAll('path[d="M352 372Q392 380 388 356Q384 342 370 348"]'))
        tail.setAttribute('data-cat-nap-tail','');
    }
    costume.append(native);
    body.append(hem,costume,added,art);
    ground.append(shadow,body);
    actor.append(ground);
    rigs[id]={actor,ground,body,native,added,art,hem,shadow,x,y,last:null,animation:null};
    if(id!=='cat'){
      actor.style.cursor='pointer';
      actor.setAttribute('role','button');
      actor.setAttribute('tabindex','0');
      actor.setAttribute('aria-label',id==='bro'?'与尊氏搭话':'与直义搭话');
      const poke=event=>{event.stopPropagation();window.SanjoChat?.poke(id==='bro'?'尊氏':'直義');};
      actor.addEventListener('click',poke);
      actor.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();poke(event);}});
    }
  }

  // Keep the original 引目 paths. The tiny ink points disappear behind them
  // during a blink. All movement is relative to the existing neck pose.
  const detailStyle=document.createElement('style');
  detailStyle.textContent=`
    @keyframes sanjo-meal{0%,60%,100%{translate:0 4px}24%,38%{translate:0 -22px;rotate:3deg}}
    @media(prefers-reduced-motion:no-preference){
      .meal-hand{animation:sanjo-meal 8s ease-in-out infinite}
      #tada .meal-hand{animation-duration:10.7s;animation-delay:-4s}
    }
    @keyframes sanjo-blink{0%,47%,51%,96%,100%{opacity:1}49%,98%{opacity:0}}
    @keyframes sanjo-trace{0%,100%{translate:0 0}45%{translate:1px 1px}65%{translate:-1px 2px}}
    @keyframes sanjo-stroke{0%,65%,100%{rotate:0deg}24%{rotate:3deg}40%{rotate:-2deg}}
    @keyframes sanjo-tail{0%,74%,100%{rotate:0deg}86%{rotate:-12deg}}
    @media (prefers-reduced-motion:no-preference){
      .sanjo-ink{animation:sanjo-blink 10.7s linear infinite;transition:transform .26s}
      #tada .sanjo-ink{animation-duration:13.9s;animation-delay:-2.2s}
      [data-attention=work][data-action=read] .sanjo-ink{animation-name:sanjo-blink,sanjo-trace;animation-duration:13.9s,4.7s}
      [data-attention=work] .brush-arm{animation:sanjo-stroke 3.6s ease-in-out infinite}
      #bro .brush-arm{animation-duration:5.1s}
      .sanjo-neck{transition:rotate .8s ease-in-out}
      #cat:is([data-action=watch],[data-action=near]) .quiet-tail{animation:sanjo-tail 7.3s ease-in-out infinite;transform-origin:352px 372px}
    }`;
  document.head.append(detailStyle);
  for(const id of ['tada','bro']){
    const r=rigs[id], bro=id==='bro';
    const head=r.native.querySelector('[data-layer=head]');
    const robe=r.native.querySelector('[data-layer=robe]');
    if(!head||!robe)continue;
    // A nested pivot keeps the figure's SVG rotate(cx cy) in its original coordinates.
    const neck=make('g');
    neck.append(...head.childNodes);
    head.append(neck);
    neck.classList.add('sanjo-neck');
    neck.style.transformOrigin=r.x+'px 274px';
    const ink=make('g',{class:'sanjo-ink',fill:'#271e18',stroke:'none'});
    const points=bro?[454,463]:[338,347];
    points.forEach((x,i)=>ink.append(make('ellipse',{cx:x,cy:i?254.7:255.2,rx:1.24,ry:1.48})));
    neck.append(ink);
    const collar=make('path',{d:bro?'M453 289Q460 298 468 311L484 289':'M316 289Q326 301 332 310L348 289',
      fill:'none','stroke-width':4,'stroke-linejoin':'round','pointer-events':'none'});
    // Join chin to kosode behind the neckline, following the robe's lean.
    robe.insertBefore(make('path',{d:bro?'M459 271H476L478 291H457Z':'M324 271H341L343 291H322Z',
      fill:'#efdac1','stroke-width':1}),robe.firstElementChild.nextSibling);
    robe.append(collar);
    const mouth=neck.querySelector('circle[fill="#b5453a"]');
    const smile=make('path',{d:bro?'M451 267q4 4 9 0':'M342 267q4 3 8 -1',
      fill:'none',stroke:'#a04d42','stroke-width':1.1,'stroke-linecap':'round','data-play-smile':id});
    smile.style.display='none';
    neck.append(smile);
    r.detail={ink,neck,collar,mouth,smile};
  }
  for(const path of rigs.cat.native.querySelectorAll('path[d^="M352 372Q392"]'))path.classList.add('quiet-tail');
  function express(p,peer,cat,scene,speaker){
    const r=rigs[p.id];
    if(!r.detail)return;
    const {ink,neck,collar,mouth,smile}=r.detail;
    const season=garden().season.name;
    const winter=season==='冬';
    collar.setAttribute('stroke',winter?(p.id==='bro'?'#c39a65':'#8e8274'):'#e3dfc8');
    collar.style.display=(winter||season==='夏')&&!p.company?'':'none';
    const look=p.pose==='doze'||reduced.matches||scene==='bedroom'||scene==='shrine'||!window.SanjoQuiet||
      artwork[p.id]?.[p.pose]?.expression?'still':
      p.hearthLook&&!speaker?'hearth':p.studyWindowLook&&!speaker?'window':p.peerLook&&!speaker?'peer':p.id==='bro'&&p.pose==='paint'&&p.studyBrushRest&&!speaker?'inspect':p.sketchView&&!speaker?'inspect':p.shootWatch&&!speaker?'plant':p.catWatch&&!speaker?'cat':SanjoQuiet.attention(p,peer,cat,Math.floor(simMs()/1000),speaker);
    r.actor.dataset.attention=look;
    const up=look==='pause'||look==='listen'||look==='glance';
    const busy=['read','paint','write'].includes(p.pose);
    const side=p.id==='bro'?-1:1;
    // 芽を見る (Claude, 2026-12-19): the shoot is a hand's height above the ground, so 'plant' is a look down,
    // a little less than at the cat at their knees; the eyes drop toward where he faces.
    const plant=look==='plant';
    const inspect=look==='inspect';
    const hearth=look==='hearth';
    const down=look==='cat'||plant||inspect||hearth;
    // The desk cat may be behind the default facing. Convert its scene side to
    // the mirrored scroll rig's local coordinates, without turning the desk.
    const deskSide=look==='cat'&&p.studyCatSide?p.studyCatSide*(p.toward===side?1:-1):0;
    neck.style.rotate=look==='still'||look==='peer'||look==='window'||p.hearthCatSide?'':(deskSide?deskSide*8:side*(up?(busy?-15:-4):plant?10:inspect?7:down?(busy?5:14):0))+'deg';
    ink.style.display=look==='still'||p.amused?'none':'';
    const show=!!p.amused&&!artwork[p.id]?.[p.pose]?.expression;
    smile.style.display=show?'':'none';
    if(mouth)mouth.style.display=show?'none':'';
    ink.style.transform='translate('+(look==='peer'?side:inspect?0:plant||hearth?side:down?(p.hearthCatSide?side:deskSide||Math.sign(cat.x-p.x)):up?side:0)+'px,'+(down?1.5:up?-.6:0)+'px)';
  }

  const symbols={
    book:'<path d="M-27 -8q13-5 27-1q14-4 27 1l-2 13q-12-4-25 0q-13-4-25 0Z" fill="#eadbb5" stroke="#71624b" stroke-width="1.2"/><path d="M0-9v14m-20-9 13-1m10 1 15 1" stroke="#847356" fill="none"/>',
    paper:'<path d="M-28 -7l49-3 8 16-49 4Z" fill="#ecdfb9" stroke="#8a775a"/><path d="M-15-2l25-2m-22 6 18-1" stroke="#9a8769"/>',
    brush:'<path d="M-1 11L11-19" stroke="#624e3a" stroke-width="2.5"/><path d="M-2 10l-3 7 5-3Z" fill="#312c22"/>',
    bowl:'<path d="M-13 0h26l-4 10h-18Z" fill="#9a8263" stroke="#655542"/><ellipse rx="13" ry="3.8" fill="#e0d2aa" stroke="#655542"/><path d="M-9 1q9 3 18 0" fill="none" stroke="#777450"/>',
    bloom:'<path d="M-11 12L8-13m-7 12 13-4" stroke="#5d7558" stroke-width="2"/><path d="M8-13l-4-4 2-4 5 1 4-3 4 3-1 5-5 3Z" fill="#f1e7d2" stroke="#a99575"/>',
    stone:'<path d="M-13 4q7-16 23-7l3 8H-11Z" fill="#7e887d" stroke="#535f56"/>'
  };
  const sceneMap={
    scroll:'卷纸铺在案上，书斋里还留着他们翻过的几卷。',
    tea:'茶具搁在廊下。杯沿上的釉比杯身浅些。',
    flowers:'山茶与白梅各有花期。近看还能辨出庭前的新叶。',
    shoji:'明障子的细格把窗外的光分成一片一片。',
    lamp:'灯影落在席边。',
    hanging:'地藏画挂在墙上。挪个角度，脸上的阴影便不同了。',
    gift:'廊下留着来客的东西或两人备下的回礼。',
    irori:'炉灰拢得平平的，炭火埋在中间，添一根柴便又亮起来。',
    pot:'锅吊在钩上，水将开未开，壶底一阵一阵地响。',
    lattice:'连子窗不糊纸，山色和天气从木格间直接进来。',
    zushi:'厨子的门开着，里面站着一尊小小的木雕地藏，一手持宝珠，一手扶锡杖。',
    tomyo:'灯台上的小碟盛着油，灯芯一点火，昼夜不熄。',
    koro:'香炉里焚的是香木与香末。烟很细，一直往上走。',
    kyozukue:'经案上叠着经卷，还有直义抄好的几张。',
    sougyoku:'溪畔一块青灰的圆石，被水磨得圆润，隐约透出白色的玉纹。尊氏给它取名「漱玉」。'
  };
  const controls=document.createElement('nav');
  controls.id='stageControls';
  controls.setAttribute('aria-label','画面');
  const scout=document.createElement('select');
  scout.setAttribute('aria-label','观看场所');
  for(const [key,name] of [['','随景'],...Object.entries(M.spaces).map(([k,v])=>[k,v.name])]){
    const option=document.createElement('option');option.value=key;option.textContent=name;scout.append(option);
  }
  function button(id,label,icon){
    const b=document.createElement('button');
    b.type='button';b.id=id;b.textContent=icon||label;b.setAttribute('aria-label',label);b.title=label;return b;
  }
  const full=button('fullView','恢复全景');
  const pure=button('pureView','进入纯观赏','◫');
  controls.append(scout,full,pure);
  stage.after(controls);
  const label=document.createElement('p');
  label.id='inspectionNote';label.setAttribute('role','status');label.hidden=true;
  controls.after(label);

  const collection=document.createElement('details');
  collection.id='gardenCollection';
  const title=document.createElement('summary');title.textContent='书匣';
  collection.append(title);main.append(collection);
  // The drawing in the chest is a paper doll. It can observe, never dress, the actor.
  const chest=document.createElement('details'), heading=document.createElement('summary');
  chest.id='robeChest';
  const note=document.createElement('p'),paper=document.createElement('iframe');
  paper.title='尊氏试衣绘卷';
  paper.style.cssText='display:block;width:100%;height:740px;border:0';
  note.textContent='试搭只留在画上。院子里穿哪一身，由尊氏自己定。';
  chest.append(heading,note);
  collection.append(chest);
  const theater=SanjoTheater.mount(collection,stage,rigs);
  const brother=rigs.bro,neck=brother.detail.neck;
  const hat=neck.querySelectorAll('[fill="#22201e"],[fill="#2e2b28"],[stroke="#55504a"]');
  const locks=make('g'),ornament=make('g',{'stroke-width':.7});
  neck.append(locks);
  brother.native.querySelector('[data-layer=robe]').append(ornament);
  const weave=make('pattern',{id:'broWeave',width:16,height:16,patternUnits:'userSpaceOnUse'});
  stage.prepend(weave);
  const clothStyle=document.createElement('style');
  clothStyle.textContent=`
    #bro [fill="#8e4a3a"]{fill:url(#broWeave)}
    #bro [fill="#743a2e"]{fill:var(--bro-dark)}
    #bro [stroke="#b56b55"]{stroke:var(--bro-light)}
    #bro [stroke="#efe5d2"]{stroke:var(--bro-tie)}
  `;
  document.head.append(clothStyle);
  let dressed;
  chest.ontoggle=()=>{
    if(chest.open&&!paper.parentNode){
      paper.src='wardrobe.html?v=4#'+dressed;
      chest.append(paper);
    }
  };
  function dress(){
    const look=SanjoWardrobe.current(s.livingHistory,garden());
    heading.textContent='尊氏衣笥 · '+look.mood+' · '+look.color;
    if(dressed===look.key)return;
    dressed=brother.actor.dataset.outfit=look.key;
    paper.contentWindow?.postMessage(dressed,location.origin);
    const [,hair,motif,,token]=look.v;
    const [cloth,dark,light]=look.palette;
    for(const [key,value] of Object.entries({dark,light,tie:look.trim}))
      brother.actor.style.setProperty('--bro-'+key,value);
    const motifs=[
      '<circle cx="8" cy="8" r="4"/><path d="M4 7h8M4 9h8"/>',
      '<path d="M8 7C2 1 14 1 9 7C17 1 17 13 10 9C15 16 4 16 7 10C0 14 0 3 8 7Z"/>',
      '<path d="M0 16Q8 1 16 16M0 8Q8 -7 16 8M3 16Q8 7 13 16"/>',
      '<path d="M0 8L8 0L16 8L8 16Z"/>',
      '<circle cx="4" cy="4" r="1"/><circle cx="12" cy="12" r="1"/>',''];
    weave.innerHTML='<rect width="16" height="16" fill="'+cloth+'"/><g stroke="#fff1d4" opacity=".37" fill="none">'+motifs[motif]+'</g>';
    hat.forEach(n=>n.style.display=hair?'none':'');
    locks.innerHTML=SanjoWardrobe.cap(hair);
    ornament.innerHTML=token===1?Array.from({length:8},(_,i)=>'<circle cx="'+(492+Math.sin(i*.6)*4)+'" cy="'+(310+i*3)+'" r="2" fill="#daa056"/>').join(''):
      token===2?'<path d="M490 320l-9 -7 6 1 1 -9 4 7 7 -4 -3 8 4 1Z" fill="#ed772e"/>':'';
  }
  function gatherPanels(){
    for(const node of [...main.querySelectorAll(':scope > .cols, :scope > details.panel, :scope > #toolbar')])
      collection.append(node);
  }
  // The audio/language toolbar is assembled by the existing interface first.
  window.addEventListener('load',gatherPanels,{once:true});
  gatherPanels();

  const hit=make('g',{id:'objectTargets'});
  stage.append(hit);
  const panels=make('g',{id:'roomPrint',transform:'translate(0 -10)','pointer-events':'none'});
  stage.querySelector('image[y="-10"]').after(panels);
  const dailyProps=make('g',{id:'dailyProps','pointer-events':'none'});
  rigs.cat.actor.before(dailyProps);
  // 猫の水（cat-water）：その日の小景のあと、廊の縁に素焼きの土器（かわらけ）一つ。三つの茶碗（third-bowl）とは形も場所も別。
  const catWater=make('g',{id:'catWater','pointer-events':'none'});
  rigs.cat.actor.before(catWater);
  const kawarake='<g transform="translate(509 409)" data-kawarake="1">'+
    '<ellipse cx="1" cy="5" rx="14" ry="2.6" fill="#443d31" opacity=".2"/>'+
    '<path d="M-11 0q1 6 4 6.5h14q3-.5 4-6.5Z" fill="#c4875a" stroke="#7d5236" stroke-width=".8"/>'+
    '<ellipse rx="11.5" ry="3.2" fill="#d39a6b" stroke="#7d5236" stroke-width=".8"/>'+
    '<ellipse cy=".4" rx="9" ry="2.2" fill="#9fbcb8"/>'+
    '<path d="M-5 -.3q3-1 6-.6" fill="none" stroke="#eef4ee" stroke-width=".8" stroke-linecap="round" opacity=".85"/></g>';
  // 溪の石（stream-stone）：その日の小景のあと、直義が水辺に戻した扁たい石を一つ。尊氏が「魚に似ている」と言った細長い形。漱玉とは別、汀の手前。
  const streamStone=make('g',{id:'streamStone','pointer-events':'none'});
  rigs.cat.actor.before(streamStone);
  const hiraishi='<g transform="translate(372 379) rotate(-4) scale(1.25)" data-hiraishi="1">'+
    '<ellipse cx="1" cy="3.2" rx="16" ry="2.4" fill="#2f3b44" opacity=".22"/>'+
    '<path d="M-14 .2q3-5 12.5-5.4q8.6-.2 13.4 2.6q3 1.6 4 2.8q-1 1.2-4 2.4q-5 2.4-13.6 2.4q-9-.2-12.3-2.4q-1.2-.8 0-2.4Z" fill="#7f8f95" stroke="#4b5a62" stroke-width=".8"/>'+
    '<path d="M-13.6 1.6q3.6 1.6 11.8 1.8q8.8 0 13.6-2.2q2.6-1 4.1-1.2q-1 1.2-4 2.4q-5 2.4-13.6 2.4q-9-.2-12.3-2.4Z" fill="#56656c" opacity=".75"/>'+
    '<path d="M-7 -2.6q5-1.6 11-1.2" fill="none" stroke="#dfe7e6" stroke-width=".8" stroke-linecap="round" opacity=".7"/>'+
    '<path d="M-20 4.6q3-1.2 6 0M15 4.2q3-1 6 0" fill="none" stroke="#e8f0ee" stroke-width=".7" stroke-linecap="round" opacity=".6"/>'+
    // 天気（Claude 2026-12-18）：和漱玉同一套——雨天和雨后清晨湿而发亮、霜晨一层白点、积雪时顶上一道薄雪；opacity 由 sougyoku.js 每次 paint 设
    '<clipPath id="hsStone"><path d="M-14 .2q3-5 12.5-5.4q8.6-.2 13.4 2.6q3 1.6 4 2.8q-1 1.2-4 2.4q-5 2.4-13.6 2.4q-9-.2-12.3-2.4q-1.2-.8 0-2.4Z"/></clipPath>'+
    '<g class="hs-nure" clip-path="url(#hsStone)" opacity="0"><rect x="-16" y="-7" width="34" height="14" fill="#33414c" opacity=".34"/>'+
    '<path d="M-8 -3.2q6-1.8 13-1" fill="none" stroke="#f6f8f6" stroke-width="1.2" stroke-linecap="round" opacity=".8"/></g>'+
    '<rect class="hs-shimo" x="-16" y="-7" width="34" height="6" fill="url(#sgShimo)" clip-path="url(#hsStone)" opacity="0"/>'+
    '<path class="hs-yuki" d="M-13.2 -.2q3-4.8 11.6-5.2q8.4-.2 13 2.4q2.6 1.4 3.6 2.4q-3.4-1-6.4-.4q-3.6-1.6-7.6-.2q-4.6-1.2-8 .2q-3.4-.6-6.2.8Z" fill="#f6f7f8" stroke="#aebccb" stroke-width=".5" opacity="0"/></g>';
  // 墨の島（ink-island，Claude 2026-12-18）：その日の小景のあと、文机の前、尊氏の膝先の畳に閑紙（すさび紙）が一枚、墨を乾かすように置いてある。
  // 墨を一つ落としただけの「島」：にじみの淡墨の量と、濃墨の芯、飛び点二つ。舟も海も描かない（「海もない」が笑いの種）。
  const inkIsland=make('g',{id:'inkIsland','pointer-events':'none'});
  rigs.cat.actor.before(inkIsland);
  const sumiShima='<g transform="translate(446 368)" data-sumi-shima="1">'+
    '<path d="M-2 9.6h34" stroke="#5b4630" stroke-width="1" opacity=".22"/>'+
    '<path d="M1 0h25l4.6 9H-2.6Z" fill="#f4ead0" stroke="#a08560" stroke-width=".7" stroke-linejoin="round"/>'+
    '<path d="M2.2 .9h22.6" stroke="#fffaf0" stroke-width=".6" opacity=".7"/>'+
    '<path d="M8 4.6q1.2-2.6 5.6-2.6q5.2-.2 6.8 1.8q1.6 2-1 3.4q-3.4 1.6-8 1q-4.4-.6-3.4-3.6Z" fill="#6d6863" opacity=".38"/>'+
    '<path d="M9.4 4.6q.8-2 4.2-1.9q2.4 0 3.4.8q2.2-.2 2.4 1.2q.1 1-1.8 1.3q-1.4.2-2-.4q-1 .9-3.4.8q-3.2-.1-2.8-1.8Z" fill="#26221f" opacity=".9"/>'+
    '<path d="M12.4 3.6q1.6-.6 3.2-.3" stroke="#57514a" stroke-width=".5" fill="none" stroke-linecap="round"/>'+
    '<ellipse cx="21.6" cy="6.4" rx=".9" ry=".45" fill="#26221f" opacity=".8"/><ellipse cx="6.2" cy="6.8" rx=".6" ry=".3" fill="#26221f" opacity=".6"/></g>';
  // 二筆の鳥: the same spare-paper spot, a mountain arc turned into a bird by two brushes.
  const twoBrushBird='<g transform="translate(446 368)" data-two-brush-bird="1">'+
    '<path d="M-2 9.6h34" stroke="#5b4630" stroke-width="1" opacity=".22"/>'+
    '<path d="M1 0h25l4.6 9H-2.6Z" fill="#f4ead0" stroke="#a08560" stroke-width=".7" stroke-linejoin="round"/>'+
    '<path d="M2.2 .9h22.6" stroke="#fffaf0" stroke-width=".6" opacity=".7"/>'+
    '<path d="M5 7Q12 -1 20 5" fill="none" stroke="#34302b" stroke-width=".85" stroke-linecap="round"/>'+
    '<path d="M20 5l3.6 1.1-3.4 .8" fill="none" stroke="#51463c" stroke-width=".55" stroke-linejoin="round"/>'+
    '<circle cx="18.3" cy="5.5" r=".62" fill="#302b26"/></g>';
  const furniture=make('g',{id:'stageFurniture','pointer-events':'none'});
  stage.insertBefore(furniture,rigs.tada.actor);
  const bay=make('g',{id:'studyBay','pointer-events':'none'});
  stage.insertBefore(bay,furniture);
  const desk=make('g',{id:'quietDesk','pointer-events':'none'});
  stage.insertBefore(desk,furniture);
  // The paperweight sits at the front edge of the desk, nearer the viewer than
  // the seated reader's hem; keep it above the figures so his sleeve never swallows it.
  const deskFront=make('g',{id:'quietDeskFront','pointer-events':'none'});
  dailyProps.before(deskFront);
  const deskItem=selector=>desk.querySelector(selector)||deskFront.querySelector(selector);
  // the bay's paper panels: map-light.js keeps them right on the scene art, under the shoji light and the plum shadow
  const bayPaper=make('g',{id:'studyBayPaper','pointer-events':'none'});
  stage.insertBefore(bayPaper,bay);
  let inspected=null, manualScene='', liveRoom=false, watching=false;
  // A pinned room is a live window, not the legacy static scene scout.
  // Retain static browsing behavior when autonomous life is suspended.
  const isBrowsing=()=>Boolean(manualScene)&&(!liveRoom||!SanjoLife.visible(s));
  let followScene='', candidate='', candidateAt=0;
  let lastScene='', lastHit='', lastFurniture='', speaking=null, spokenAt=0, talkText='';
  let liveDeskDetail=null, hearthSeatStamp=null, stretchHold=null;
  const hearthStamp=g=>[g.date,g.minutes,g.weather.kind].join('/');
  // Only a currently painted, settled pair of neighboring seats may speak about proximity.
  function hearthNeighbor(){
    const g=garden();
    return !document.hidden&&stage.dataset.scene==='robata'&&window.SanjoMountain?.indoor()&&
      (!manualScene||liveRoom)&&!s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&!window.SanjoMetaPlaying?.()&&
      hearthSeatStamp===hearthStamp(g)&&rigs.tada?.animation?.playState!=='running';
  }
  // A sleeping cat must actually be drawn beside the seated brothers, not inferred from the schedule.
  function hearthNeighborCat(){
    const cat=rigs.cat?.last;
    return !!(hearthNeighbor()&&!s.away?.cat&&cat?.visible&&cat.scene==='robata'&&cat.pose==='sleep');
  }
  document.addEventListener('visibilitychange',()=>{liveDeskDetail=null;});
  let frame='0 0 800 450';
  const time=()=>performance.now();
  function follow(actors){
    const people=Object.values(actors);
    if (people.length!==2) return 'veranda';
    const proposed=people[0].scene===people[1].scene?people[0].scene:
      (people[0].since>=people[1].since?people[0].scene:people[1].scene);
    if (!followScene || !people.some(a=>a.scene===followScene)) {
      followScene=proposed;candidate='';return followScene;
    }
    if (proposed===followScene) {candidate='';return followScene;}
    if (candidate!==proposed) {candidate=proposed;candidateAt=time();}
    if (time()-candidateAt>24000) {followScene=proposed;candidate='';}
    return followScene;
  }
  function camera(rect){
    const next=rect?M.crop(rect).join(' '):'0 0 800 450';
    if(frame!==next){
      stage.setAttribute('viewBox',next);frame=next;
    }
    full.hidden=!rect;
  }
  function clearInspection(){
    inspected=null;label.hidden=true;camera(null);
  }
  function setWatching(on){
    watching=on;
    document.body.classList.toggle('watching-garden',on);
    pure.setAttribute('aria-label',on?'退出纯观赏':'进入纯观赏');
    pure.title=pure.getAttribute('aria-label');
    pure.setAttribute('aria-pressed',String(on));
    clearInspection();
    if(on)window.scrollTo({top:0,behavior:'instant'});
  }
  scout.addEventListener('change',()=>{
    liveRoom=false;manualScene=scout.value;liveDeskDetail=null;clearInspection();paint();
  });
  full.addEventListener('click',clearInspection);
  pure.addEventListener('click',()=>setWatching(!watching));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(inspected)clearInspection();
      else if(watching)setWatching(false);
      else if(manualScene){manualScene='';liveRoom=false;liveDeskDetail=null;scout.value='';paint();}
    }
  });
  document.getElementById('livingViews')?.addEventListener('click',event=>{
    if(!event.target.closest('button'))return;
    manualScene='';liveRoom=false;liveDeskDetail=null;scout.value='';clearInspection();paint();
  });

  const STAND_LIFT=92;
  const LEAN_SHEAR=.2,LEAN_HEAD=22,LEAN_ANSWER=7;   // 肩を寄せる: see poseArt
  const LEAN_BACK=10;   // how far back the pair sits when a sleeping cat is in front of them
  const AWAKE_TURN=16;   // 寝物語: an awake head on the pillow turns this far toward the other (asleep: 6)
  // x is drawn front-positive and turned by f so the step goes the way each figure faces in figures.js (尊氏 left, 慧源 right)
  function lowerBody(id,walking){
    const f=id==='bro'?-1:1,L=STAND_LIFT;
    const P=d=>d.replace(/(-?[\d.]+) (-?[\d.]+)/g,(m,x,y)=>(+x*f)+' '+(+y+L-92));
    const path=(d,attrs)=>'<path d="'+P(d)+'" '+attrs+'/>';
    // a 草履 with the foot on it; heel=true lifts the heel of the trailing foot
    const foot=(x,heel)=>heel?
      path('M'+(x-4)+' 91 L'+(x+12)+' 92 L'+(x+10)+' 86 Q'+(x+2)+' 81 '+(x-6)+' 84 Z','fill="#f2eadc" stroke="#3a2e26" stroke-width="1.2"')+
      path('M'+(x-2)+' 91.5 L'+(x+13)+' 92.2','fill="none" stroke="#3a2e26" stroke-width="2.2" stroke-linecap="round"'):
      path('M'+(x-9)+' 91 L'+(x+13)+' 91 Q'+(x+12)+' 85 '+(x+3)+' 84 L'+(x-8)+' 84 Z','fill="#f2eadc" stroke="#3a2e26" stroke-width="1.2"')+
      path('M'+(x-11)+' 92 L'+(x+15)+' 92','fill="none" stroke="#3a2e26" stroke-width="2.2" stroke-linecap="round"');
    const ink='stroke="#1f1b18" stroke-width="1.5" stroke-linejoin="round"';
    if(id==='bro'){
      const kiku='<circle cx="-38" cy="'+(L-84)+'" r="2.6"/><circle cx="38" cy="'+(L-84)+'" r="2.6"/>',cloth='#8e4a3a',fold='stroke="#b56b55" stroke-width="1.1" fill="none"',tie='stroke="#efe5d2" stroke-width="1.6" fill="none"';
      return walking?
        foot(-36,true)+foot(66,false)+
        path('M-60 -34 Q-68 20 -62 62 Q-58 80 -46 82 L-22 82 Q-14 56 2 40 Q26 58 52 78 L78 76 Q84 62 72 40 Q64 0 58 -34 Z','fill="'+cloth+'" '+ink)+
        path('M-30 0 Q-38 40 -36 78 M28 4 Q40 34 64 72 M-4 -4 L0 34',fold)+
        path('M-46 79 Q-34 74 -22 79 M52 75 Q64 68 78 73',tie)+
        '<g fill="#f2ede2" stroke="'+cloth+'" stroke-width=".6">'+kiku+'</g>':
        foot(-26,false)+foot(28,false)+
        path('M-60 -34 Q-68 20 -60 66 Q-56 82 -42 83 L-10 83 Q-6 60 0 42 Q6 60 10 83 L42 83 Q56 82 60 66 Q68 20 60 -34 Z','fill="'+cloth+'" '+ink)+
        path('M-30 0 Q-36 40 -32 78 M30 0 Q36 40 32 78 M-5 -2 L-1 36',fold)+
        path('M-42 80 Q-26 75 -10 80 M10 80 Q26 75 42 80',tie)+
        '<g fill="#f2ede2" stroke="'+cloth+'" stroke-width=".6">'+kiku+'</g>';
    }
    const pleat='stroke="#5c5751" stroke-width="1.1" fill="none"';
    // the 衣 stops just above the 草履 so the feet show; walking, its front swings up off the stepping foot
    return walking?
      path('M-54 74 Q-10 84 20 78 Q50 76 78 62 L80 69 Q50 84 20 85 Q-10 90 -55 81 Z','fill="#efe8d8" '+ink)+
      path('M-68 -34 Q-72 30 -54 74 Q-10 84 20 78 Q50 76 78 62 Q70 24 66 -34 Z','fill="#34312e" '+ink)+
      path('M-40 4 Q-44 44 -38 77 M-12 6 Q-14 46 -8 80 M16 6 Q22 44 28 77 M42 4 Q52 36 62 70',pleat)+
      foot(-30,true)+foot(58,false):
      path('M-60 76 Q0 86 60 76 L60 82 Q0 92 -60 82 Z','fill="#efe8d8" '+ink)+
      path('M-68 -34 Q-74 30 -62 76 Q-30 82 0 80 Q30 82 62 76 Q74 30 68 -34 Z','fill="#34312e" '+ink)+
      path('M-40 4 Q-44 44 -40 76 M-13 6 Q-15 46 -14 80 M13 6 Q15 46 14 80 M40 4 Q44 44 40 76',pleat)+
      foot(-22,false)+foot(24,false);
  }
  // where the camellia's young shoot is drawn on the 廊下 (life-scene.js), and how far a pointing hand goes from the shoulder
  const SHOOT=[773,324],SHOOT_REACH=96;
  function poseArt(r,p,id) {
    const facing=id==='bro'?-1:1;
    const near=id==='bro'?-26:23;
    const standing=['stand','walk','gather'].includes(p.pose) || p.outdoor && p.pose!=='recline';
    // 立ち姿・歩み (Claude, 2026-12-14): standing, the seated torso is lifted by STAND_LIFT and a full-length lower body
    // is drawn under it, so a standing figure is about five and a half heads tall as in the 絵巻 (it was a short skirt).
    // 尊氏: the 直垂's own 袴, tied at the ankle (括り袴) for walking out of doors; 慧源: the 衣 to the ankle, the white
    // 白衣 just showing, pleats. Both in 草履. Walking, the front leg steps out toward where he faces and the back heel lifts.
    // The foot anchor is unchanged: the soles are on y 0 of the figure's ground.
    const bottom=standing?STAND_LIFT:0;
    const flip=p.toward===facing?1:-1;
    const lying=p.pose==='recline';
    const angle=p.peek?-10:p.pose==='gather'?9:0;
    r.body.setAttribute('transform','scale('+flip+' 1) rotate('+angle+') translate(0 '+(-bottom)+')');
    r.native.classList.toggle('lying-figure',lying);
    r.hem.innerHTML=standing?lowerBody(id,p.pose==='walk'):'';
    if(lying){
      r.hem.innerHTML='<path d="M-65-6q3-14 21-15h83q13 3 19 17l13 58h-146Z" fill="'+
        (id==='bro'?'#aa826c':'#8c8174')+'" stroke="#76604f" stroke-width="1.6"/>'+
        '<path d="M-58 14q56-11 115-3M-63 28q63-9 126-3" fill="none" stroke="#6d5c4e" opacity=".42"/>';
    }
    r.shadow.setAttribute('rx',lying?69:standing?44:62);
    r.shadow.setAttribute('cy',lying?41:0);
    const head=r.native.querySelector('[data-layer="head"]');
    const eyes=r.native.querySelector('[data-layer="eyes"]');
    // 肩を寄せる (Claude, 2026-12-14): in the 廊下's 「靠肩」 moment the one who leans (companionship's `by`) inclines his whole
    // upper body toward the other, as the 絵巻 draw two people sitting close: the robe (and 数珠) are sheared about the
    // floor line so the lap stays where it sits and the shoulders come over (LEAN_SHEAR), and the head, not sheared, is
    // carried along to the new neck and laid over toward the other's shoulder (LEAN_HEAD°). The other answers with a
    // small tilt of the head toward him (LEAN_ANSWER°). Before, both heads just turned 15° where they sat.
    const leaning=p.company==='lean'&&!lying&&!standing;
    const leaner=leaning&&p.companyBy===id;
    const shear=leaner?-facing*LEAN_SHEAR:0,neck=r.y-110;   // neck: the head's pivot, y 274 in figures.js
    for(const node of r.native.querySelectorAll(':scope > [data-layer="robe"],:scope > [data-layer="juzu"]')){
      if(shear)node.setAttribute('transform','translate(0 '+r.y+') skewX('+(Math.atan(shear)*180/Math.PI).toFixed(2)+') translate(0 '+(-r.y)+')');
      else node.removeAttribute('transform');
    }
    if(head){
      head.querySelector('[data-warm-cloth]')?.remove();
      if(p.cloth)head.append(make('path',{'data-warm-cloth':'',d:'M315 264Q305 230 331 229Q352 227 354 248Q331 240 315 264L308 284L303 280Z',fill:'#797a75',stroke:'#363632'}));
      const tilt=p.hearthCatSide?facing*10*(p.hearthCatSide===p.toward?1:-1):p.hearthLook?facing*10:p.pathLook?facing*p.pathLook:p.studyWindowLook?0:p.peerLook?facing*4:p.id==='bro'&&p.pose==='paint'&&p.studyBrushRest?facing*18:p.studyPaintShow==='look'?0:p.gardenNod?facing*16:p.bow?facing*26:p.gassho?facing*10:p.pose==='doze'?facing*22:p.pose==='eat'?facing*8:leaning?facing*(leaner?LEAN_HEAD:LEAN_ANSWER):['read','write','paint','gather'].includes(p.pose)?(facing*12):p.pose==='flowers'?(p.shootWatch?0:-facing*8):
        ['talk','turn'].includes(p.pose)?(facing*6):0;
      const carry=leaner?'translate('+(shear*(neck-r.y)).toFixed(1)+' 6) ':'';
      head.setAttribute('transform',lying?
        'translate(0 91) rotate('+(facing*-18)+' '+r.x+' 265)':
        carry+'rotate('+tilt+' '+r.x+' '+(leaner?284:274)+')'+
        ((p.hearthCatSide||p.studyWindowLook||p.peerLook)&&(p.hearthCatSide||p.studyWindowLook||p.peerLook)!==p.toward?' translate('+(2*r.x)+' 0) scale(-1 1)':''));
    }
    if(eyes)eyes.setAttribute('opacity',p.pose==='recline'?'.6':'1');
    // 大袖の手 (Claude, 2026-12-14): an arm that reaches for a book, a bowl or the brush is the near arm itself, so its
    // sleeve on the lap is hidden (it was left ghosted at .32 under a thick stroke). The arm is drawn as the 絵巻 draw it:
    // the wide sleeve covers it to the wrist and hangs in a bag below the elbow, the lining shows at the 袖口 (尊氏: the
    // white 小袖 under the 直垂, with a 菊綴; 慧源: the 白衣 under the 衣) and a small hand comes out of it. The hand ends
    // where the old arm ended, so the props keep their places. Reading or writing, the lap hand (and 数珠) go too:
    // the other hand holds the book or steadies the paper.
    // 袖を引く (Claude, 2026-12-14): in the 廊下's 「拉袖子」「逗弄」 moments the one who reaches (companionship's `by`) does it
    // with this same wide-sleeved arm. The hand ends where the old stage-level stroke ended (x 380 or 411, y 343 on the
    // stage), at the other's sleeve; playing, the arm (not the whole figure) gives its three little tugs.
    const tug=['sleeve','play','pass-stone'].includes(p.company)&&p.companyBy===id;
    const reach=p.akaBucket||p.sleeveCare||p.sketchView==='show'||p.gassho||tug||p.shootPoint||['eat','read','tea','offer','write','paint','pet','gather'].includes(p.pose);
    const both=p.sleeveCare||p.gassho||['read','write','paint'].includes(p.pose);   // the other hand holds the book or steadies the paper
    const sleeve=r.native.querySelector('[data-layer="sleeve"]');
    if(sleeve)sleeve.setAttribute('opacity',reach||p.hearthWarm?'0':'1');
    for(const node of r.native.querySelectorAll('[data-layer="hand"],[data-layer="juzu"]'))node.setAttribute('opacity',both?'0':'1');
    const skin='#f4ede0',cloth=id==='bro'?'#8e4a3a':'#3a3632',fold=id==='bro'?'#b56b55':'#5c5751',
      lining=id==='bro'?'#f2ede2':'#efe8d8',line='stroke="#1f1b18" stroke-width="1.5" stroke-linejoin="round"';
    const n1=v=>v.toFixed(1),pt=(x,y)=>n1(x)+' '+n1(y);
    const hand=(x,y,ux=near>0?1:-1,uy=0)=>'<ellipse cx="'+n1(x)+'" cy="'+n1(y)+'" rx="6.5" ry="4.6" transform="rotate('+
      n1(Math.atan2(uy,ux)*180/Math.PI)+' '+pt(x,y)+')" fill="'+skin+'" stroke="#1f1b18" stroke-width="1.1"/>';
    const arm=(x,y)=>{
      const d=near>0?1:-1,sx=-near*.75,sy=-63;
      const ex=sx+(x-sx)*.45,ey=Math.max(sy,y)+16;
      let ux=x-ex,uy=y-ey;const len=Math.hypot(ux,uy)||1;ux/=len;uy/=len;
      let nx=uy,ny=-ux;                                   // the side of the forearm that faces up (or forward)
      if(ny>0||Math.abs(ny)<.2&&nx*d<0){nx=-nx;ny=-ny;}
      const cx=x-ux*8,cy=y-uy*8,w=8.5;                    // the 袖口, just short of the hand
      // the bag of the sleeve hangs below the elbow but stays above the robe's hem
      const top=[cx+nx*w,cy+ny*w],bot=[cx-nx*w,cy-ny*w];
      const bag=[ex-d*5,Math.min(Math.max(ey,bot[1])+24,-7)],back=[sx-d*12,sy+12];
      return hand(x,y,ux,uy)+
        '<path d="M'+pt(back[0],back[1])+'Q'+pt(sx-d*6,sy-8)+' '+pt(sx+d*2,sy-7)+'Q'+pt(ex+nx*12,ey+ny*12)+' '+pt(top[0],top[1])+
        'L'+pt(bot[0],bot[1])+'Q'+pt(bot[0]-ux*6,bag[1]-4)+' '+pt(bag[0],bag[1])+'Q'+pt(back[0]+d*2,bag[1]+2)+' '+pt(back[0],back[1])+'Z" fill="'+cloth+'" '+line+'/>'+
        '<path d="M'+pt(ex,ey+4)+'Q'+pt(ex-d*2,bag[1]-8)+' '+pt(bag[0]+d*6,bag[1]-3)+'" fill="none" stroke="'+fold+'" stroke-width="1.1"/>'+
        '<ellipse cx="'+n1(cx)+'" cy="'+n1(cy)+'" rx="'+n1(w)+'" ry="3.2" transform="rotate('+n1(Math.atan2(ny,nx)*180/Math.PI)+' '+pt(cx,cy)+')" fill="'+lining+'" '+line.replace('1.5','1.1')+'/>'+
        (id==='bro'?'<circle cx="'+n1(ex+nx*4)+'" cy="'+n1(ey+ny*4+6)+'" r="2.6" fill="#f2ede2" stroke="'+cloth+'" stroke-width=".6"/>':'');
    };
    const prop=(name,x,y)=>'<g transform="translate('+x+' '+y+')">'+symbols[name]+'</g>';
    if(tug)r.added.dataset.company=p.company;else delete r.added.dataset.company;
    if(tug){
      const sx=p.company==='pass-stone'?370:id==='bro'?380:411,sy=343;
      r.added.innerHTML='<g class="sleeve-motion">'+arm((sx-p.x)/p.scale*flip,(sy-p.y)/p.scale)+'</g>';
    }
    else if(p.akaBucket){
      // 閼伽桶 (Claude, 2027-01-01): the same 手桶 as on the 閼伽棚 (room-scroll.js AKA_OKE, which hides meanwhile), at the
      // size it has there: the shelf's lines ×1.5 about the grip, and the figure's .64–.66 scale brings them back to the
      // shelf's size on the stage. 'low': carried by the crossbar, the arm down at the side, the pail hanging clear of the
      // hem. 'raised': lifted in both hands before the chest, as one brings the water up to the shelf.
      const d=near>0?1:-1,K=1.5;
      const oke=(x,y)=>'<g transform="translate('+n1(x)+' '+n1(y)+') scale('+K+')" stroke-linejoin="round">'+
        '<path d="M-17 40L-14 16H14L17 40Z" fill="#d2b27e" stroke="#3b2e24" stroke-width="1.6"/>'+
        '<path d="M-15.5 34H15.5M-14.4 22H14.4" stroke="#4f5b34" stroke-width="2.6"/>'+
        '<path d="M-7 16V-2M7 16V-2M-9 0H9" stroke="#3b2e24" stroke-width="3.4" stroke-linecap="round"/>'+
        '<path d="M-7 16V-2M7 16V-2M-9 0H9" stroke="#c5a372" stroke-width="1.6" stroke-linecap="round"/>'+
        '<ellipse cy="16.5" rx="14" ry="2.6" fill="#33617a" stroke="#3b2e24" stroke-width="1.1"/></g>';
      if(p.akaBucket==='raised'){
        const bx=near*1.75,hy=-36,by=hy-28*K;            // hands at the pail's sides, a little below its upper hoop
        r.added.innerHTML='<g data-aka-bucket="raised">'+oke(bx,by)+arm(bx-d*15.6*K,hy)+hand(bx+d*15.6*K,hy,-d,0)+'</g>';
      }else{
        const x=near*1.9,y=-2;                           // the wrist's 袖口 and the hand come over the crossbar
        r.added.innerHTML='<g data-aka-bucket="low">'+oke(x,y)+arm(x,y)+'</g>';
      }
    }
    else if(p.hearthWarm){
      // Warm one hand above the lap; the other remains at rest.
      r.added.innerHTML='<g data-hearth-warm="">'+arm(near*2,-38)+'</g>';
    }
    else if(p.sleeveCare){
      // Both hands meet at the owner's cuff, not at the other person's sleeve.
      // The standing torso retains its original foot anchor and facing.
      r.added.innerHTML='<g data-sleeve-care="">'+arm(near*.45,-43)+hand(near*.45+8*facing,-39,-facing,0)+'</g>';
    }
    else if(p.sketchView==='show'){
      // The owner keeps the sheet in his own hand; this is a view, not a gift.
      // 差し出す (Claude, 2026-12-20): the forearm goes out toward the brother, so the sheet sits in the gap
      // between the two rather than against Tadayoshi's own chest; still well inside SHOOT_REACH.
      r.added.innerHTML='<g data-sketch-view="show">'+(p.sketchSubject==='hat-pair'?prop('book',-near*.55,-23)+hand(-near*.55,-18):'')+arm(near*2.5,-45)+
        '<g transform="translate('+near*2.5+' -58) rotate('+(near>0?-5:5)+')"><path d="M-17 -11h34v24h-34Z" fill="#f4ead0" stroke="#927e5f" stroke-width=".9"/><path d="'+M.sketchInk(p.sketchSubject)+'" fill="none" stroke="#77786b" stroke-width=".9"/></g></g>';
    }
    else if(p.shootPoint){
      // 芽を指す (Claude, 2026-12-19): the hand goes out and down toward the shoot itself (SHOOT, stage coords), as far
      // as an arm reaches, so it reads as pointing at the ground by the camellia rather than a hand held at the chest.
      const ox=-near*.75,oy=-63,tx=(SHOOT[0]-p.x)/p.scale*flip,ty=(SHOOT[1]-p.y)/p.scale+bottom;   // the torso is lifted by `bottom` when standing
      const dist=Math.hypot(tx-ox,ty-oy)||1,len=Math.min(dist,SHOOT_REACH);
      r.added.innerHTML='<g data-shoot-point="">'+arm(ox+(tx-ox)/dist*len,oy+(ty-oy)/dist*len)+'</g>';
    }
    else if(p.beads&&p.gassho){
      const x=near*.65,y=-43;
      r.added.innerHTML='<g data-shrine-beads="">'+arm(x,y)+'<g class="sanjo-bead-pinch">'+hand(x-9*facing,y-5,-facing,0)+'</g>'+
        '<g class="sanjo-bead-loop"><ellipse cx="'+x+'" cy="'+(y+9)+'" rx="7" ry="12" fill="none" stroke="#71563b" stroke-width=".8"/>'+
        Array.from({length:12},(_,i)=>'<circle cx="'+(x+7*Math.cos(i*Math.PI/6))+'" cy="'+(y+9+12*Math.sin(i*Math.PI/6))+'" r="2" fill="#cba064" stroke="#71563b" stroke-width=".7"/>').join('')+'</g></g>';
    }
    else if(p.gassho){
      const dye=r.native.querySelector('[data-layer="sleeve"]')?.getAttribute('fill')||cloth;
      r.added.innerHTML='<g data-gassho="" transform="scale('+facing+' 1)" stroke="#30251d" stroke-width="1.5" stroke-linejoin="round">'+
        '<path fill="'+dye+'" d="M36 -66Q47 -50 41 -27L20 -20L12 -56L23 -68Z"/>'+
        '<path fill="'+skin+'" d="M10 -65L12 -74L13 -93Q15 -98 17 -93L20 -74L25 -65L17 -59ZM16 -94L16 -73"/>'+
        '<path fill="'+lining+'" d="M3 -58L9 -73L24 -63L18 -50Z"/>'+
        '<path fill="'+dye+'" d="M-24 -71Q-46 -49 -36 -16Q-20 -4 19 -13L20 -56L5 -69Q-1 -53 -17 -48M-29 -23Q1 -34 7 -54"/>'+
        Array.from({length:12},(_,i)=>'<circle cx="'+(19+7*Math.cos(i*.524))+'" cy="'+(-55+10*Math.sin(i*.524))+'" r="2.2" fill="#cba064" stroke-width=".8"/>').join('')+'</g>';
    }
    else if(p.pose==='read'){
      const x=p.studyBookShow?near*1.6:near,y=p.studyBookShow?-59:p.studyReadingPause?-31:-42;
      r.added.innerHTML=arm(x,y)+prop('book',x,y-5)+hand(x-13,y);
      if(p.studyCatOffer&&p.studyReadingPause&&!p.studyBookShow){
        // Left hand keeps the book open; the other is offered low, not touching the cat.
        r.added.innerHTML='<g data-study-cat-offer="">'+arm(48,-9)+prop('book',-12,-36)+hand(-14,-31)+'</g>';
      }
      else if(p.studyBookShow){
        // 書を見せる (Claude, 2027-01-02): held out toward the listener with the open pages turned to him, not kept flat
        // before one's own chest. The book turns about its holding hand so its spine stays in that hand.
        const bx=near*1.9,by=-61,turn=near>0?26:-26;
        r.added.innerHTML='<g data-study-book-show="" data-study-book-turn="'+turn+'">'+arm(bx,by)+
          '<g transform="rotate('+turn+' '+bx+' '+by+')">'+prop('book',bx,by-5)+hand(bx-13*(near>0?1:-1),by)+'</g></g>';
      }
      else if(p.studyReadingPause){
        if(p.studyReadingAdjust){
          // Rotate the book and supporting hand around the other hand, not the torso.
          r.added.innerHTML=arm(x,y)+'<g data-study-reading-adjust="" transform="rotate('+(near>0?-6:6)+' '+x+' '+y+')">'+prop('book',x,y-5)+hand(x-13,y)+'</g>';
        }
        r.added.innerHTML='<g data-study-reading-pause="">'+r.added.innerHTML+'</g>';
      }
    }
    else if(p.pose==='paint'&&['show','portrait','hand'].includes(p.studyPaintShow)){
      const x=near*1.65,y=-46;
      // The completed portrait is a separate sheet from the ordinary unfinished study drawing.
      // Claude 2026-12-31: 'hand' is the Jizo hand study (gpt-study-jizo-hand-now, "sheet":"hand").
      r.added.innerHTML='<g data-study-paint-show="">'+arm(x,y)+
        '<g transform="translate('+x+' '+(y-16)+')"><path d="M-23 -17h46v34h-46Z" fill="#f4ead0" stroke="#927e5f"/><path d="'+(p.studyPaintShow==='hand'?SanjoStudySheets.hand:p.studyPaintShow==='portrait'?'M-10 -5Q-15 -15 -3 -15Q8 -15 10 -6L15 -2L10 0Q9 8 2 9L-5 6Q-12 3 -10 -5M3 -6l5 2m-2 1l3 1M8 3l3 0M-5 7Q-16 9 -18 15M2 9Q11 10 16 15M-5 8l6 7 6-4':'M-10 -2Q-13 -15 0 -14Q13 -15 10 -2Q7 9 0 10Q-7 9 -10 -2M-7 -3q3 3 6 0m2 0q3 3 6 0M-2 4h4M-12 15Q0 8 12 15')+'" fill="none" stroke="#77786b" stroke-width="1.1"/></g>'+hand(-near*.45,-20)+prop('brush',-near*.45,-20)+'</g>';
    }
    else if(p.studyBrushRest&&(p.pose==='write'||p.pose==='paint'))r.added.innerHTML=
      prop('paper',near,-10)+'<g data-study-brush-rest="">'+arm(near,-35)+prop('brush',near+3,-37)+'</g>';
    else if(p.pose==='write'||p.pose==='paint')r.added.innerHTML=
      prop('paper',near,-10)+'<g class="brush-arm" style="transform-origin:'+near+'px -49px">'+arm(near,-23)+prop('brush',near+3,-25)+'</g>';
    else if(p.pose==='eat'){
      r.added.innerHTML='<g class="meal-hand" style="transform-origin:'+near+'px -62px">'+arm(near,-74)+
        '<g transform="translate('+near+' -74) scale('+facing+' 1)" stroke="#663a20" stroke-width="2.2" stroke-linecap="round"><path d="M-14 7L19-14M-12 10L20-11"/></g></g>';
    }
    else if(p.pose==='tea')r.added.innerHTML=arm(near,-96)+prop('bowl',near,-103);
    else if(p.pose==='offer')r.added.innerHTML=arm(near*1.8,-49)+prop('bloom',near*1.8,-58);
    else if(p.pose==='pet')r.added.innerHTML=arm(near*1.85,-11);
    else if(p.pose==='gather')r.added.innerHTML=arm(near,-20)+prop('stone',near,-20);
    else r.added.replaceChildren();
    for(const node of r.native.querySelectorAll('#arm,#hand'))node.style.display='none';
    // Director-supplied layers use the same foot anchor. Missing slots fall back to the vector rig.
    const spec=artwork[id]?.[p.pose];
    r.art.replaceChildren();
    r.native.style.display=spec?.body?'none':'';
    for(const layer of ['body','expression','sleeve','hands','prop']){
      const descriptor=spec?.[layer];
      if(!descriptor)continue;
      const uri=descriptor.src;
      const {x,y,width,height}=descriptor;
      r.art.append(make('image',{href:uri,x,y,width,height,'data-asset-layer':layer}));
    }
    r.added.style.display=spec?.prop||spec?.hands?'none':'';
    if(spec?.body)r.hem.replaceChildren();
  }

  const D=window.SanjoDango;
  function move(r,p,scene){
    const id=r.actor.id;
    const mode=D.on;
    const look=mode?SanjoWardrobe.current(s.livingHistory,garden()):null;
    const key=[p.peek,p.cloth,p.gassho,p.beads,p.bow,p.gardenNod,p.peerLook,p.pathLook,scene,p.visible,p.pose,p.x,p.y,p.scale,p.toward,p.token,p.company,p.companyBy,p.amused,p.catWatch,p.studyCatSide,p.shootWatch,p.shootPoint,p.sketchView,p.sketchSubject,artwork[id]?.revision,mode,look?.key,p.sleeveCare,p.studyBookShow,p.studyPaintShow,p.studyCatCurious,p.studyReadingPause,p.studyCatOffer,p.studyBrushRest,p.catWatchEar,p.studyWindowLook,p.catNapShape,p.studyReadingAdjust,p.hearthLook,p.hearthCatSide,p.akaBucket].join(':')+(p.hearthWarm?':warm':'');
    r.actor.style.translate='';r.actor.style.rotate='';r.actor.style.opacity=p.visible?'1':'0';
    r.actor.style.pointerEvents=p.visible?'auto':'none';
    r.actor.removeAttribute('transform');
    if(key===r.last?.key)return;
    r.animation?.cancel();r.fade?.cancel();r.fade=null;
    r.body.style.display=mode?'none':'';
    if(!r.doll){
      r.doll=make('g');
      r.ground.append(r.doll);
    }
    const pose=p.sleeveCare?'adjust-sleeve':scene==='shrine'&&p.pose==='sit'?'pray':
      p.companyBy===id&&['play','sleeve','pass-stone'].includes(p.company)?(p.company==='pass-stone'?'sleeve':p.company):p.hearthWarm?'hearth-warm':p.pose;
    r.doll.innerHTML=!mode?'':id==='cat'?D.cat(pose,p.catNapShape==='scale(.92 1)',p.catWatchEar):
      D.person(id,pose,look,p.toward,p.company,p.outdoor,p.amused,p.catWatch,p.sketchView,p.sketchSubject,p.studyCatSide,p.gardenNod,p.peerLook,p.studyBookShow,p.studyPaintShow,p.studyReadingPause,p.studyCatOffer,p.studyBrushRest,p.studyWindowLook,p.studyReadingAdjust,p.hearthLook,p.hearthCatSide,
        // 灯明の前（Claude, 2026-12-26）: a dango face gazing at the shrine lamp keeps the quiet mouth, not the everyday grin.
        scene==='shrine'&&p.pose==='watch',p.pathLook,!!p.beads&&!!p.gassho,p.akaBucket);
    if(p.peek&&mode)r.doll.setAttribute('transform','rotate(-14)');
    else if(p.bow&&mode)r.doll.setAttribute('transform','rotate('+(p.toward*12)+')');
    else if(p.company==='lean'&&mode)
      r.doll.setAttribute('transform','scale(.88)');
    else r.doll.removeAttribute('transform');
    // Keep the visitor's floor anchor fixed. A slight forward lean is not contact.
    const catShape=p.pose==='stretch'?'scale(1.10 .86)':p.pose==='pounce'?'rotate(-7)':
      p.pose==='near'&&p.studyCatCurious?'skewX(12)':p.pose==='sleep'?(p.catNapShape||''):'';
    if(id==='cat')r.doll.setAttribute('transform',catShape);
    const ground='translate('+p.x+' '+p.y+') scale('+p.scale+')';
    r.ground.setAttribute('transform',ground);
    r.actor.toggleAttribute('data-peeking',!!p.peek);
    r.actor.dataset.action=p.pose;
    if(id==='cat'){
      r.body.setAttribute('transform',catShape);
      // Move the actual ear outline and its patch together, keeping the face and anchor fixed.
      const ear=(p.pose==='watch'||p.pose==='near')?p.catWatchEar:0;
      const outline=r.native.querySelector('[data-cat-head-outline]');
      const patch=r.native.querySelector('[data-cat-ear-patch]');
      if(outline)outline.setAttribute('d',ear===-1?'M291 360Q286 346 296 340L289 331L304 336Q310 334 316 336L322 326L324 342Q330 352 322 362Q312 370 300 368Q292 366 291 360Z':ear===1?'M291 360Q286 346 296 340L294 328L304 336Q310 334 316 336L329 331L324 342Q330 352 322 362Q312 370 300 368Q292 366 291 360Z':'M291 360Q286 346 296 340L294 328L304 336Q310 334 316 336L322 326L324 342Q330 352 322 362Q312 370 300 368Q292 366 291 360Z');
      if(patch)patch.setAttribute('d',ear===-1?'M291 332L304 336Q300 342 296 340Z':'M294 330L304 336Q300 342 296 340Z');
      // Both ink outline and white inner stroke follow the same tucked tail.
      const tucked=p.pose==='sleep'&&p.catNapShape==='scale(.92 1)';
      for(const tail of r.native.querySelectorAll('[data-cat-nap-tail]'))
        tail.setAttribute('d',tucked?'M352 372Q372 379 373 368Q373 359 362 359':'M352 372Q392 380 388 356Q384 342 370 348');
      r.actor.toggleAttribute('data-study-cat-curious',p.pose==='near'&&!!p.studyCatCurious);
      // 猫のひと遊び: while the paw is out the cat half wakes — the eye on the paw's side opens (amber, slit pupil,
      // as in the 鳥獣戯画-like ink cats), the other stays a closed 引目. Native eyes at (298|309,352) → ground (-29|-18,-27).
      // 目覚めの猫 (Claude, 2026-12-27): 伏着看动静 (watch) and 扑落叶 (pounce) are awake — both eyes open, amber with
      // a slit pupil, so a watching cat no longer looks asleep and dozing off (watch → sleep, #402) can be seen as the
      // eyes closing into the 引目. The 団子 cat already opens its eyes for these poses.
      const paw=p.pose==='paw',awake=p.pose==='watch'||p.pose==='pounce';
      const eyes=r.native.querySelector('[data-cat-eyes]');
      if(eyes)eyes.style.display=paw||awake?'none':'';
      const openEye=dx=>'<g data-cat-eye="" pointer-events="none" transform="translate('+dx+' 0)"><path d="M-29.6 -26.4Q-26.2 -29.4 -22.6 -26.4Q-26.2 -24.2 -29.6 -26.4Z" fill="#e3c25c" stroke="#2a2622" stroke-width="1" stroke-linejoin="round"/>'+
        '<ellipse cx="-26.1" cy="-26.5" rx=".7" ry="1.4" fill="#2a2622"/></g>';
      r.added.innerHTML=paw?'<g data-cat-paw="" pointer-events="none"><path d="M-13 -9Q-29 -10 -44 -23Q-51 -25 -53 -19Q-48 -8 -23 0Z" fill="#fff5df" stroke="#8b745a" stroke-width="1.5"/></g>'+
        '<g data-cat-eye="" pointer-events="none"><path d="M-29.6 -26.4Q-26.2 -29.4 -22.6 -26.4Q-26.2 -24.2 -29.6 -26.4Z" fill="#e3c25c" stroke="#2a2622" stroke-width="1" stroke-linejoin="round"/>'+
        '<ellipse cx="-26.1" cy="-26.5" rx=".7" ry="1.4" fill="#2a2622"/><path d="M-18 -27q3 2 6 0" fill="none" stroke="#2a2622" stroke-width="1" stroke-linecap="round"/></g>':p.pose==='stretch'?
        '<g data-cat-stretch="" pointer-events="none" stroke="#2a2622" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">'+
        '<path d="M-14 -9Q-30 -5 -46 -7Q-55 -9 -56 -4Q-56 0 -47 1L-23 0Z" fill="#e5ded0"/>'+
        '<path d="M-21 -15Q-38 -9 -53 -12Q-62 -13 -63 -7Q-63 -3 -54 -3L-25 -4Z" fill="#f6f1e6"/>'+
        '<path d="M-58 -7l3 2m3 -2 3 2" fill="none" stroke-width=".9"/></g>':
        awake?'<g data-cat-awake-eyes="">'+openEye(0)+openEye(11)+'</g>':'';
    }else poseArt(r,p,id);
    if(!reduced.matches && r.last?.visible && p.visible && r.last.scene===scene &&
        !M.hearthSeatCrossing(scene,r.last,p) &&
        (r.last.x!==p.x || r.last.y!==p.y || p.pose==='walk' && r.last.token!==p.token)){
      const old=r.last;
      const css=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
      r.animation=r.ground.animate([{transform:css(old.x,old.y,old.scale)},{transform:css(p.x,p.y-3,p.scale),offset:.65},
        {transform:css(p.x,p.y,p.scale)}],{duration:740,easing:'ease-in-out'});
    }else if(!reduced.matches && r.last?.visible && p.visible && r.last.scene===scene &&
        M.hearthSeatCrossing(scene,r.last,p)){
      // 席替えの淡入淡出 (Claude, 2026-12-24): a seat change across the hearth
      // fades out in place and back in on the new 円座 (0.6s), never sliding over the fire.
      const old=r.last;
      const css=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
      r.animation=r.ground.animate([{transform:css(old.x,old.y,old.scale),opacity:1},
        {transform:css(old.x,old.y,old.scale),opacity:0,offset:.5},
        {transform:css(p.x,p.y,p.scale),opacity:0,offset:.5},
        {transform:css(p.x,p.y,p.scale),opacity:1}],{duration:600,easing:'ease-in-out'});
    }
    if(id==='cat'&&scene==='robata'&&!reduced.matches&&r.last?.visible&&!p.visible&&r.last.scene===scene){
      // 炉端を離れる猫の淡出 (Claude, 2026-12-25): when the hearth cat's real schedule moves it away
      // (21:00 back to the veranda, or an outing), the scene/eligibility change at once; only the picture
      // lingers 0.6s at the old 円座 spot and fades, instead of blinking out.
      const old=r.last;
      r.ground.setAttribute('transform','translate('+old.x+' '+old.y+') scale('+old.scale+')');
      r.fade=r.actor.animate([{opacity:1},{opacity:0}],{duration:600,easing:'ease-out'});
    }
    r.last={...p,key,scene};
  }

  function talker(){
    const d=document.getElementById('dialog');
    const text=(d.nextElementSibling.textContent || d.textContent).trim();
    const detected=/^(尊氏|直義|直义)\s*·/.exec(text);
    if(text!==talkText) {
      talkText=text;
      if(detected){speaking=detected[1]==='尊氏'?'bro':'tada';spokenAt=time();}
    }
    return time()-spokenAt<6500?speaking:null;
  }

  function target(name,rect){
    const [x,y,width,height]=rect;
    const button=make('rect',{x,y,width,height,rx:7,role:'button',tabindex:0,
      'aria-label':'近看'+M.labels[name],class:'scene-target',fill:'transparent'});
    const open=()=>{
      if(watching)return;
      if(inspected===name){clearInspection();return;}
      inspected=name;camera(rect);
      label.textContent=sceneMap[name] || catNote();
      label.hidden=false;
      // for content that hangs off a close-up thing (GPT's books at 漱玉); purely a notice, nothing is saved
      window.dispatchEvent(new CustomEvent('sanjo-inspect',{detail:{name,scene:document.querySelector('main > svg')?.dataset.scene||''}}));
    };
    button.addEventListener('click',open);
    button.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}
    });
    hit.append(button);
  }
  function catNote(){
    return M.catInspectionNote(rigs.cat.last);
  }

  function syncTargets(scene,state,cast){
    const sites={...(M.objectSites[scene]||{})};
    const h=state.livingHistory;
    if(!h?.depth?.items.painting?.placed && !state.items?.['地藏画'] && !h?.traces?.jizo)delete sites.hanging;
    const meta=state.metaLife;
    if(scene==='veranda' && (meta?.gifts?.some(g=>!g.returned) ||
        meta?.current?.returned && meta.current.until>Date.now())) sites.gift=[172,344,70,49];
    if(cast.cat.visible)sites.cat=[cast.cat.x-37,cast.cat.y-34,74,51];
    const key=JSON.stringify(sites);
    if(key!==lastHit){
      lastHit=key;
      if(inspected&&!sites[inspected])clearInspection();
      if(inspected==='cat'&&sites.cat)camera(sites.cat);
      // Preserve keyboard focus across geometry updates of other objects.
      const existing=new Map([...hit.children].map(n=>[n.getAttribute('aria-label'),n]));
      for(const [name,rect] of Object.entries(sites)){
        const old=existing.get('近看'+M.labels[name]);
        const same=old && ['x','y','width','height'].every((k,i)=>Number(old.getAttribute(k))===rect[i]);
        if(same)existing.delete(old.getAttribute('aria-label'));
        else target(name,rect);
      }
      for(const old of existing.values())old.remove();
    }
    // While the close-up is open, describe the current rendered pose, including
    // brief autonomous gestures. Do not repeatedly announce unchanged text.
    if(inspected==='cat'&&sites.cat){
      const note=catNote();
      if(label.textContent!==note)label.textContent=note;
    }
  }

  const companyLayer=make('g',{'pointer-events':'none',id:'companionshipLayer'});
  rigs.cat.actor.after(companyLayer);
  let companionKey='';
  // 直垂衾 (Claude, 2026-12-16): the night cover of the period was a 衾 cut like a garment, with a collar (衿) and
  // broad sleeves, laid over the sleeper. Drawn like the figures: ink contour, 引目鉤鼻 with the eyes closed,
  // a touch of 朱 at the mouth. 尊氏 keeps a soft 揉烏帽子 on even asleep (a bare topknot was not shown, even in bed);
  // 慧源 is shaven. Far apart, the heads lie on the two 括り枕 of assets/bedroom.svg (art y 348–362, stage y −10); drawn close, each brings his own.
  // 寝物語 (Claude, 2026-12-16): from 21:00 until the first falls asleep both are in the bedroom awake. They were drawn
  // as the old lying figure (a brown block with the head laid on it), beside nothing. Now each lies under his own 衾 on
  // his own 括り枕, the same as asleep, but awake: the 引目 open with a point of ink, and the head turned a little more
  // toward the other, as for talk in the dark (2026-12-25: the open lids now arch up, against the closed lids' downward
  // curve, and the 点睛 is heavier, so the two still read apart at the room's size). Falling asleep the eyes close and the head settles; the cover stays.
  function bedding(id,x,y,tilt,near,awake){
    const bro=id==='bro';
    const cloth=bro?'#8e4a3a':'#5f5a53', shade=bro?'#743a2e':'#4a4640', line=bro?'#b56b55':'#7c776f';
    const lining=bro?'#efe5d2':'#d9d2c2', hem=bro?'#c98f6a':'#8f897e';
    const skew=near?(bro?-12:12):0;
    const pillow='<path d="M-35 -4h68q9 4 4 14h-76q-4-9 4-14Z" fill="#efe4cb" stroke="#8c7862" stroke-width="1.2"/>'+
      '<path d="M-31 0h60" stroke="#c9b892" stroke-width=".9" fill="none"/>';
    const hair=bro?
      // 揉烏帽子: soft, black, pushed back over the crown, its tip fallen to one side
      '<path d="M-12 -15Q-12 -29 0 -31Q13 -31 14 -16Q2 -21 -12 -15Z" fill="#22201e"/>'+
      '<path d="M3 -30q12-6 19 3l-5 4q-5-6-13-3Z" fill="#2e2b28"/>'+
      '<path d="M-6 -26q8-4 16-1" fill="none" stroke="#55504a" stroke-width=".9"/>'+
      '<path d="M-13 -14q-2 6 0 10M13 -14q2 6 0 10" fill="none" stroke="#1d1b19" stroke-width="2"/>':
      '<path d="M-12.5 -13Q-10 -26 0 -26Q10 -26 12.5 -13Q0 -19 -12.5 -13Z" fill="#b9c0c0" stroke="none" opacity=".75"/>';
    return '<g data-layer="fusuma" data-who="'+id+'" transform="translate('+x+' '+y+')" stroke="#1f1b18" stroke-linejoin="round" stroke-linecap="round">'+
      // しとね (a thin under-mat)
      '<path d="M-46 6h92l11 57h-114Z" fill="#e4d8bb" stroke="#8c7862" stroke-width="1.1"/>'+
      pillow+
      '<g transform="rotate('+tilt+' 0 -4)">'+
        '<path d="M-13 -9Q-13 -25 0 -25Q13 -25 13 -9Q13 4 0 6Q-13 4 -13 -9Z" fill="#f4ede0" stroke-width="1.3"/>'+
        '<path d="M-13 -10q-4 2-2 7q1 2 3 1M13 -10q4 2 2 7q-1 2-3 1" fill="#f4ede0" stroke-width="1"/>'+
        hair+
        (awake?'<g data-layer="eyes" data-open="1"><path d="M-8.5 -9q3.2 -1.8 6.5 -.3M2 -9.3q3.3 -1.5 6.5 .3" fill="none" stroke-width="1.3"/>'+
          '<circle cx="-4.6" cy="-9.1" r="1.25" fill="#1f1b18" stroke="none"/><circle cx="5.4" cy="-9.1" r="1.25" fill="#1f1b18" stroke="none"/></g>':
          '<path data-layer="eyes" d="M-8 -9q3 1.6 6 0M2 -9q3 1.6 6 0" fill="none" stroke-width="1.2"/>')+
        '<path d="M1 -6q1.5 2.6-1.2 3.6" fill="none" stroke-width=".9"/>'+
        '<circle cx="0" cy="1" r="1.2" fill="#b5453a" stroke="none"/>'+
      '</g>'+
      '<g transform="skewX('+skew+')">'+
        // the 衾: shoulders, broad sleeves to both sides, the body to the hem
        '<path d="M-38 8Q-20 3 -9 6L0 16L9 6Q20 3 38 8L53 30L47 35L51 61H-51L-47 35L-53 30Z" fill="'+cloth+'" stroke-width="1.4"/>'+
        '<path d="M-47 35L-53 30L-38 8Q-42 24 -36 36ZM47 35L53 30L38 8Q42 24 36 36Z" fill="'+shade+'" stroke-width="1.1"/>'+
        // 衿 (collar) and the lining showing at the hem
        '<path d="M-14 6L0 19L14 6" fill="none" stroke="'+lining+'" stroke-width="4"/>'+
        '<path d="M-14 6L0 19L14 6" fill="none" stroke-width=".9"/>'+
        '<path d="M-51 61H51L50.5 57H-50.5Z" fill="'+hem+'" stroke="none"/>'+
        // the body under the cover, and the fall of the cloth
        '<path d="M-24 27q24-6 46 0M-30 45q30-5 58 1M0 19v40" fill="none" stroke="'+line+'" stroke-width="1"/>'+
        (bro?'<g fill="#f2ede2" stroke="#743a2e" stroke-width=".6"><circle cx="-26" cy="16" r="2.2"/><circle cx="26" cy="16" r="2.2"/></g>':
          '<path d="M-40 52q8-3 16 0M24 52q8-3 16 0" fill="none" stroke="'+line+'" stroke-width=".9"/>')+
      '</g></g>';
  }
  function curledCat(x,y){
    return '<g transform="translate('+x+' '+y+')"><path d="M-19 0q-6-9 5-15q21-9 34 4q7 12-7 17q-20 8-32-6Z" fill="#eee0c3" stroke="#655242" stroke-width="1.6"/>'+
      '<path d="M-11-16q10-5 18 0q4 13-8 14q-11-4-10-14Z" fill="#534944"/><path d="M7-16q14 2 16 11q-7 5-14-2Z" fill="#ad764e"/>'+
      '<path class="sanjo-curled-ear" d="M-16 1l-2-8l6 3l4-5l3 7q1 7-7 7Z" fill="#e9d8b7" stroke="#655242"/><path d="M-13 0l3 1m0 4q4 3 8 1" fill="none" stroke="#a24f3d"/>'+
      '<path d="M21 1q-2 13-18 8q-5-2 0-5" fill="none" stroke="#827054" stroke-width="3" stroke-linecap="round"/></g>';
  }
  function companyArt(c,scene,awake=[]){
    const key=JSON.stringify([scene,c,awake,D.on]);
    if(key===companionKey)return;
    companionKey=key;
    companyLayer.replaceChildren();
    if(!c||c.room!==scene){delete companyLayer.dataset.moment;return;}
    companyLayer.dataset.moment=c.sleep?.near&&c.sleep.cat?'three-cats':c.sleep?'sleep':c.kind;
    if(c.sleep){
      const {near,bro,tada,cat}=c.sleep;
      let drawing='';
      if(bro)drawing+=bedding('bro',near?430:516,near?347:342,near?-19:-6,near);
      else if(awake.includes('bro'))drawing+=bedding('bro',516,342,-AWAKE_TURN,false,true);
      if(tada)drawing+=bedding('tada',near?392:265,near?340:342,near?19:6,near);
      else if(awake.includes('tada'))drawing+=bedding('tada',265,342,AWAKE_TURN,false,true);
      if(cat)drawing+=curledCat(near?412:367,near?366:392);
      companyLayer.innerHTML=drawing;
      if(D.on){
        for(const bed of companyLayer.querySelectorAll('[data-layer=fusuma]')){
          const face=bed.querySelector('g');
          const open=!!face.querySelector('[data-open]');
          face.innerHTML='<g transform="translate(0 4) scale(.38)" stroke="#402d2a">'+D.head(bed.dataset.who==='bro',2,!open,true)+'</g>';
        }
        if(cat){
          const curled=companyLayer.querySelector('.sanjo-curled-ear')?.parentNode;
          if(curled)curled.innerHTML='<g transform="scale(.43)">'+D.cat('sleep')+'</g>';
        }
      }
      return;
    }
    // sleeve / play: the reaching arm is drawn on the figure itself (poseArt, 袖を引く)
  }

  const sleeveContinuity=window.SanjoCompanionship.createSleeveHelpContinuity();
  document.addEventListener('visibilitychange',()=>sleeveContinuity(null,null,performance.now()));
  const before=paint;
  paint=function(){
    before();
    dress();
    const scene=stage.dataset.scene || 'veranda';
    bay.style.display=bayPaper.style.display=scene==='study'?'':'none';
    desk.style.display=deskFront.style.display=scene==='study'?'':'none';
    if(scene==='study'&&window.SanjoQuiet){
      const detail=SanjoQuiet.detail(s.livingHistory);
      detail.slide=detail.slide&&!s.story&&SanjoLife.visible(s);
      const live=!isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&SanjoLife.visible(s);
      const marginMotion=live?SanjoQuiet.deskMarginMotion(s.livingHistory,liveDeskDetail,detail):[];
      liveDeskDetail=live?detail:null;
      const key=JSON.stringify(detail);
      if(desk.dataset.key!==key){
        desk.innerHTML=SanjoQuiet.desk(detail);
        deskFront.replaceChildren(...desk.querySelectorAll('[data-paperweight]'));
        if(detail.slide&&!reduced.matches){
          deskItem('[data-paperweight]')?.animate([{translate:'76px 16px'},{translate:'0px 0px'}],{duration:1700,easing:'ease-out'});
          deskItem('[data-manuscript]')?.animate([{translate:'-36px 0px'},{translate:'0px 0px'}],{duration:1250});
        }
        for(const {selector,dx,dy} of marginMotion){
          deskItem(selector)?.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
            {duration:1100,easing:'ease-in-out'});
        }
        desk.dataset.key=key;
      }
    }else liveDeskDetail=null;
    let studyBayState=null;
    if(scene==='study' && window.SanjoBay && window.SanjoMountainModel){
      const g=garden(), state=SanjoBay.arrange(SanjoMountainModel.cast(s,g),g);
      studyBayState=state;
      const key=JSON.stringify(state);
      if(bay.dataset.state!==key){
        bay.innerHTML=SanjoBay.render(state);
        if(SanjoBay.paper)bayPaper.innerHTML=SanjoBay.paper(state);
        bay.dataset.state=key;
      }
    }
    if(scene!==lastScene){
      if(lastScene && !reduced.matches)stage.animate([{opacity:.93},{opacity:1}],{duration:240});
      clearInspection();lastScene=scene;
    }
    const event=s.livingHistory?.recent?.at(-1);
    const cue=event && ['plum-branch','waka-exchange','show-plum'].includes(event.id) &&
      simMs()-event.slot*SanjoLife.SLOT<24000?(event.participants?.[0]==='尊氏'?'bro':'tada'):null;
    const cast=M.layout(scene,s,{browse:!!manualScene,speaker:isBrowsing()?null:talker(),cue});
    const winterEvening=window.SanjoMountainModel?.winterEvening(s,garden());
    // Night actors are interrupted, so layout's legacy fallback cannot locate
    // the cat in a pinned live room. Use the same animal state as the map.
    // Static scouting remains static; no animal or save is altered here.
    if(winterEvening && (!manualScene || liveRoom&&window.SanjoMountain?.indoor())){
      const animal=s.livingHistory?.garden?.cat;
      cast.cat.visible=!s.away?.cat&&(animal?.scene||'veranda')===scene;
      cast.cat.action=animal?.action||'sleep';
    }
    if((window.SanjoMountain?.indoor() && !SanjoLife.visible(s)) ||
       (winterEvening && (!manualScene || window.SanjoMountain?.indoor()))){
      const occupants=window.SanjoMountainModel.cast(s,garden());
      for(const person of cast.people){
        person.visible=occupants.some(p=>p.id===person.id && p.zone===scene && !p.away);
        if(winterEvening && person.visible && scene==='robata')person.pose='sit';
      }
    }

    // Match the live shared-life caption; do not persist or replay a pose from memory.
    const liveCaption=document.getElementById('dialog')?.nextElementSibling?.textContent;
    const winterReading = scene==='veranda' && !!liveCaption &&
      !!s.livingHistory?.recent?.some(e=>e.id==='winter-sun' &&
        e.date===garden().date && e.text===liveCaption);
    const company=window.SanjoCompanionship.current(s,garden());
    const calm=!company||company.kind==='nearby';
    if(winterReading && calm && cast.people.length===2 && cast.people.every(p=>p.visible)){
      for(const p of cast.people){
        p.pose='read';
        p.x=p.id==='bro'?438:353;
      }
    }
    const inBed=[];
    if(company?.room===scene){
      if(company.sleep){
        // 寝物語: one who is awake in the bedroom lies under his 衾 too (drawn by companyArt), not as a figure
        for(const p of cast.people){
          if(!company.sleep[p.id]&&p.visible&&p.pose==='recline')inBed.push(p.id);
          if(company.sleep[p.id]||inBed.includes(p.id))p.visible=false;
        }
        cast.cat.visible=false;
      }else if(['lean','sleeve','play'].includes(company.kind)){
        // A cat already asleep where they draw together stays where it is: the two sit a little further back on the
        // boards so their hands (and 慧源's 数珠) stay above it instead of resting on its ears (Claude, 2026-12-19).
        const napping=cast.cat.visible&&cast.cat.action==='sleep'&&!s.away?.cat&&cast.cat.x>300&&cast.cat.x<480;
        for(const p of cast.people){
          if(!p.visible)continue;
          p.x=p.id==='bro'?438:353;
          // 'look' is drawn as stepping down into the garden (flowers: standing, garden y, facing the camellia).
          // In a shared moment he sits back down beside his brother on the boards (Claude, 2026-12-18; before this
          // he stood at the garden's y in front of the seated 慧源).
          if(p.outdoor){p.y=p.id==='bro'?376:375;p.outdoor=false;p.toward=p.id==='bro'?-1:1;}
          if(napping)p.y-=LEAN_BACK;
          p.company=company.kind;
          p.companyBy=company.by;
          p.pose=company.kind==='lean'?'sit':'turn';
        }
      }
    }
    if(calm&&!winterReading&&!s.story&&SanjoLife.visible(s))window.SanjoQuiet?.seats(cast,scene,garden(),s.livingHistory?.quiet);
    const story=s.livingHistory;
    if(scene==='study'&&story?.keepsakes?.slide!=null&&story.keepsakes.slide===story.cursor&&
       !s.story&&SanjoLife.visible(s)&&cast.people.every(p=>p.visible&&!p.company)){
      for(const p of cast.people){
        p.x=p.id==='bro'?421:310;
        p.company='pass-stone';
        p.companyBy='bro';
      }
    }
    const sharedSmile=scene==='veranda'&&!winterReading&&SanjoLife.visible(s)&&
      cast.people.length===2&&cast.people.every(p=>p.visible)&&
      !talker()&&window.SanjoCompanionship.afterPlay(s,garden());
    // Optional smile-only reply; neither resting pose nor anchor changes.
    const quietSmile=scene==='veranda'&&calm&&!winterReading&&!isBrowsing()&&!talker()&&
      SanjoLife.visible(s)&&!window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.length===2&&cast.people.every(p=>p.visible&&!p.company&&!p.outdoor&&p.pose==='sit')&&
      (window.SanjoCompanionship.quietPlaySmile(s,garden(),simMs())||
       window.SanjoCompanionship.quietSleeveSmile?.(s,garden(),simMs()));
    const smileBeat=sharedSmile||!!quietSmile;
    if(smileBeat)for(const p of cast.people)if(sharedSmile||p.id===quietSmile)p.amused=true;
    if(scene==='veranda'&&s.livingHistory?.practice?.clothDay!=null&&s.livingHistory.practice.clothDay===s.livingHistory.ecologyDay)cast.people[1].cloth=true;
    // Alternate right-hand seats only in the live wet winter hearth.
    // Never move the cat, borrow a story pose or slide a figure over the fire.
    const hearthSeats=scene==='robata'&&winterEvening&&calm&&
      (!manualScene||liveRoom&&window.SanjoMountain?.indoor())&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.every(p=>!['sit','talk','turn'].some(pose=>
        ['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[pose]?.[layer])))&&
      M.hearthSideSeats(garden(),cast);
    hearthSeatStamp=hearthSeats?hearthStamp(garden()):null;
    if(hearthSeats)for(const p of cast.people)if(hearthSeats[p.id])Object.assign(p,hearthSeats[p.id]);
    updateHall(cast,scene);
    const {cat}=cast;
    if(s.away?.cat)cat.visible=false;
    if(cat.action==='near'){
      const friend=s.livingHistory?.quiet?.cat;
      const person=cast.people.find(p=>p.visible&&friend?.scene===scene&&p.id===friend.id)||cast.people.find(p=>p.visible);
      if(person){cat.x=person.x+56;cat.y=person.y+14;}
      // 縁の内 (Claude, 2027-01-02): the veranda boards end on a diagonal edge (≈(484,307)→(549,433)) and the
      // seated cat's tail reaches ~39 right of its anchor. Beside the right-hand seat the usual spot put the tail
      // out over the edge beam, into the rain; sit a little forward and inward instead, still on the boards. Display only.
      if(person&&scene==='veranda'&&cat.x+39>484+(cat.y-307)*.516-4){cat.x=person.x+44;cat.y=person.y+24;}
      if((company?.kind==='page' && company.room===scene&&!friend) || (winterReading && calm && cast.people.length===2 && cast.people.every(p=>p.visible&&p.pose==='read'))){
        const reader=cast.people.find(p=>p.visible&&p.pose==='read');
        if(reader){cat.x=reader.x+36;cat.y=reader.y+14;}
      }
    }
    const studyNapSeated=scene==='study'&&SanjoLife.visible(s)&&SanjoKeepsakes.seat(story,cat);
    if(scene==='study'&&cat.visible&&cat.x>=213&&cat.x<570)cat.y=409;
    const light=garden(),printKey=[scene,light.period,light.weather.kind,scene==='robata'?SanjoRooms.hoshigaki(light.date)+'-'+(SanjoRooms.maki?.(light.date)||'')+'-'+(SanjoRooms.uchiwa?.(light.date)||'')+'-'+(SanjoRooms.kayari?.(light.date,light.period)||''):scene==='shrine'?(SanjoRooms.kuge?.(light.date)||'')+'-'+(SanjoRooms.kagami?.(light.lunar)||''):scene==='bedroom'?(SanjoRooms.koromo?.(light.lunar)||'')+'-'+(SanjoRooms.byobu?.(light.lunar)||''):scene==='kakei'?(SanjoRooms.akadana?.(light.date)||'')+'-'+(SanjoRooms.konoha?.(light.date)||''):''].join('/');
    if(panels.dataset.key!==printKey){
      panels.innerHTML=SanjoRooms.paint(scene,light);
      panels.dataset.key=printKey;
    }
    const paperProps=SanjoInner.props(s.livingHistory,scene);
    const routineProps=scene==='veranda'?SanjoEveryday.veranda(cast,s.livingHistory,garden()):'';
    const daily=paperProps+routineProps;
    if(dailyProps.lastMarkup!==daily){
      dailyProps.innerHTML=daily;
      dailyProps.lastMarkup=daily;
    }
    furniture.style.display=daily&&scene==='veranda'?'none':'';
    const water=scene==='veranda'&&!!s.livingHistory?.recent?.some(e=>e.id==='cat-water'&&e.date===garden().date)?kawarake:'';
    if(catWater.lastMarkup!==water){
      catWater.innerHTML=water;
      catWater.lastMarkup=water;
    }
    const stone=scene==='stream'&&!!s.livingHistory?.recent?.some(e=>e.id==='stream-stone'&&e.date===garden().date)?hiraishi:'';
    if(streamStone.lastMarkup!==stone){
      streamStone.innerHTML=stone;
      streamStone.lastMarkup=stone;
    }
    const sheet=scene!=='study'?'':s.livingHistory?.recent?.some(e=>e.id==='two-brush-bird'&&e.date===garden().date)?twoBrushBird:
      s.livingHistory?.recent?.some(e=>e.id==='ink-island'&&e.date===garden().date)?sumiShima:'';
    if(inkIsland.lastMarkup!==sheet){
      inkIsland.innerHTML=sheet;
      inkIsland.lastMarkup=sheet;
    }
    // Study paper is on the desk (y=354); a sleeping cat owns its floor
    // anchor (y=409). The veranda's prop clearance must not move it.
    // A single drying sheet sits at x150 (right edge x174). It does not
    // occupy the boards beside a seated person. Meal trays/airing still
    // require the old clearance; only a real solitary near-cat is exempt.
    const friend=story?.quiet?.cat;
    const verandaPaperClear=scene==='veranda'&&!!paperProps&&!routineProps&&
      SanjoLife.visible(s)&&cat.visible&&cat.action==='near'&&cat.x>=240&&
      story?.garden?.cat?.scene==='veranda'&&story.garden.cat.action==='near'&&
      friend?.scene==='veranda'&&friend.changed===story.garden.cat.changed&&
      cast.people.filter(p=>p.visible).length===1&&
      cast.people.some(p=>p.id===friend.id&&p.visible&&!p.outdoor&&!p.company&&
        ['sit','watch'].includes(p.pose)&&cat.x-p.x>=42&&cat.x-p.x<=82&&Math.abs(cat.y-p.y)<=25);
    // A small paper at x150 does not occupy the space between two seated people.
    // Keep the actual cat anchor for the whole visit, not just the attention beat.
    const sharedCatPaperClear=scene==='veranda'&&!!paperProps&&!routineProps&&
      SanjoLife.visible(s)&&cat.visible&&['watch','near'].includes(cat.action)&&
      story?.garden?.cat?.scene==='veranda'&&story.garden.cat.action===cat.action&&
      cast.people.length===2&&cast.people.every(p=>p.visible&&!p.outdoor&&!p.company&&
        ['sit','watch'].includes(p.pose)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
        (cat.x-p.x)*(p.id==='bro'?-1:1)>=48&&(cat.x-p.x)*(p.id==='bro'?-1:1)<=110&&
        Math.abs(cat.y-p.y)<=35)&&cat.x>=280&&cat.x<=420;
    // The study's small manuscript is on the desk at (452,354).
    // A confirmed reader-side visitor on the floor can stay there even
    // between glances; it must not jump to the door whenever paper is out.
    const studyVisitClear=scene==='study'&&!!paperProps&&!routineProps&&
      SanjoLife.visible(s)&&cat.y===409&&cat.x>=260&&cat.x<=410&&
      cast.people.some(p=>window.SanjoQuiet?.studyVisitAnchor?.(story,p,cat,Math.floor(simMs()/900000)));
    if(daily&&!studyNapSeated&&!verandaPaperClear&&!sharedCatPaperClear&&!studyVisitClear&&cat.visible&&cat.x>223&&cat.x<510){cat.x=195;cat.y=402;}
    // 伸びはその場で (Claude, 2026-12-26, 复核 #378): a cat that was just drawn beside someone (near/paw) and now
    // really stretches in the same room stretches where it sat, instead of gliding 0.74s across a lap to the
    // room's default spot mid-stretch. Display only, keyed to the real stretch slot (garden.cat.changed);
    // a reload, another room or any later action uses the normal anchor.
    const liveCat=story?.garden?.cat;
    if(cat.visible&&cat.action==='stretch'&&liveCat?.action==='stretch'&&liveCat.scene===scene){
      const last=rigs.cat?.last,held=stretchHold?.scene===scene&&stretchHold.changed===liveCat.changed;
      if(!held&&last?.visible&&last.scene===scene&&['near','paw'].includes(last.pose)&&
         Number.isFinite(last.x)&&Number.isFinite(last.y))
        stretchHold={scene,changed:liveCat.changed,x:last.x,y:last.y};
      if(stretchHold?.scene===scene&&stretchHold.changed===liveCat.changed){cat.x=stretchHold.x;cat.y=stretchHold.y;}
    }
    // Only an unobstructed, real nap can occupy a vacant round cushion.
    const napSeat=scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!s.story&&!s.storyCaption&&
      !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoFestivalPlaying?.()&&
      !window.SanjoHistoricalPlaying?.()&&
      window.SanjoQuiet?.verandaNapSeat?.(story,cast,Math.floor(simMs()/900000));
    if(napSeat)Object.assign(cat,napSeat);
    const voice=isBrowsing()?null:talker();
    const pawBeat=scene==='veranda'&&!daily&&!winterReading&&!voice&&!isBrowsing()&&SanjoLife.visible(s)&&
      cat.visible&&cast.people.some(p=>p.visible&&!p.company&&cat.x-p.x>=42&&cat.x-p.x<=82&&Math.abs(cat.y-p.y)<=25)&&
      window.SanjoCompanionship.catPaw(s,light);
    // Only a visibly drawn paw beat can prompt this optional response.
    const soloCat=scene==='veranda'&&calm&&(!daily||verandaPaperClear)&&!winterReading&&!smileBeat&&!pawBeat&&!voice&&
      !isBrowsing()&&!reduced.matches&&!s.story&&!s.storyCaption&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      window.SanjoCompanionship.soloCatCue(s,light,cast.people,cat,simMs());
    const observer=soloCat?.observer||(pawBeat&&!reduced.matches?
      window.SanjoCompanionship.catObserver(s,light,cast.people,cat):null);
    const catPawBeat=pawBeat||soloCat?.paw;
    const shootWatch=calm&&!winterReading&&!smileBeat&&!pawBeat&&!voice&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&
      M.shootCue(scene,story,light,liveCaption,cast.people);
    // During a verified sharing caption, use the same drawing as the dialogue.
    // Never override a custom costume, reduced-motion preference or another speaker.
    const liveSketch=voice&&!document.hidden&&!reduced.matches&&
      cast.people.every(p=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      window.SanjoChat?.plantSketchShowing?.();
    const hatView=voice&&calm&&!document.hidden&&!reduced.matches&&!isBrowsing()&&
      !daily&&!winterReading&&!smileBeat&&!pawBeat&&!s.story&&!s.storyCaption&&
      !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&
      cast.people.every(p=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      M.hatSketchCue(scene,cast.people,window.SanjoChat?.hatSketchShowing?.());
    const sketchView=hatView||calm&&!daily&&!winterReading&&!smileBeat&&!pawBeat&&!shootWatch&&(!voice||liveSketch)&&!isBrowsing()&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      M.sketchCue(scene,story,light,simMs(),cast.people,liveSketch||null);
    const sketchSubject=hatView?'hat-pair':sketchView?M.sketchSubject(scene,story,light,simMs(),cast.people,liveSketch||null):'';
    const quietCatLook=!soloCat&&!sketchView&&scene==='veranda'&&calm&&(!daily||sharedCatPaperClear)&&!winterReading&&!smileBeat&&!pawBeat&&!shootWatch&&!voice&&
      !reduced.matches&&!s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&SanjoLife.visible(s);
    // Study naps are chosen by Keepsakes; the matching worker can glance
    // without interrupting the other worker or the cat's sleep.
    const quietSecond=Math.floor(simMs()/1000);
    const studyVisitLook=scene==='study'&&cast.people.some(p=>window.SanjoQuiet?.studyVisitObserver?.(story,p,cat,quietSecond));
    const studyCatLook=(studyNapSeated||studyVisitLook)&&calm&&!voice&&!isBrowsing()&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.();
    const greeting=calm&&!voice&&!isBrowsing()&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      (M.pathGreeting(scene,story,light,simMs(),cast.people)||
       M.pathFarewell(scene,story,light,simMs(),cast.people)||
       M.pathPause(scene,story,light,simMs(),cast.people)||
       (!shootWatch&&!sketchView&&!pawBeat&&!soloCat&&!smileBeat&&!winterReading&&!document.hidden&&
        !artwork.tada?.flowers?.expression&&M.flowerLook(scene,story,light,simMs(),cast.people)));
    if(greeting)for(const p of cast.people)Object.assign(p,greeting[p.id]);
    // A real, independently watching cat can draw staggered attention.
    // Do not replace an existing scene, custom face, or the reduced-motion choice.
    const sharedCat=quietCatLook&&!isBrowsing()&&!window.SanjoFestivalPlaying?.()&&
      !window.SanjoHistoricalPlaying?.()&&cast.people.every(p=>!artwork[p.id]?.[p.pose]?.expression)&&
      window.SanjoCompanionship.sharedCatAttention(s,light,cast.people,cat,simMs());
    const stretchSmile=sharedCat&&!document.hidden&&
      window.SanjoCompanionship.stretchSmile(s,sharedCat,simMs());
    // Keep standing garden appreciation separate from seated companionship.
    const gardenNod=scene==='veranda'&&calm&&!winterReading&&!smileBeat&&!pawBeat&&!shootWatch&&
      !sketchView&&!voice&&!isBrowsing()&&!reduced.matches&&!greeting&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.every(p=>!artwork[p.id]?.[p.pose]?.expression)&&
      window.SanjoCompanionship.gardenNod(s,light,cast.people,simMs());
    const peerLook=!sharedCat&&!gardenNod&&scene==='veranda'&&calm&&!winterReading&&!smileBeat&&!pawBeat&&!shootWatch&&
      !sketchView&&!voice&&!isBrowsing()&&!reduced.matches&&!greeting&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.every(p=>!artwork[p.id]?.[p.pose]?.expression)&&
      window.SanjoCompanionship.gardenPeerLook(s,light,cast.people,simMs());
    const teaSleeve=scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!smileBeat&&!pawBeat&&
      !shootWatch&&!sketchView&&!voice&&!talker()&&!soloCat&&!sharedCat&&!gardenNod&&!peerLook&&!greeting&&
      !isBrowsing()&&!document.hidden&&!reduced.matches&&SanjoLife.visible(s)&&
      !window.SanjoMetaPlaying?.()&&!window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.every(p=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        rigs[p.id]?.last?.scene==='veranda'&&rigs[p.id].last.visible&&rigs[p.id].last.x===p.x&&
        rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running')&&
      window.SanjoCompanionship.teaRestSleeve(s,light,cast.people,simMs());
    const sleeveCare=teaSleeve||scene==='veranda'&&calm&&!daily&&!winterReading&&!smileBeat&&!pawBeat&&!shootWatch&&
      !sketchView&&!voice&&!isBrowsing()&&!reduced.matches&&!greeting&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      cast.people.every(p=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      window.SanjoCompanionship.gardenSleeve(s,light,cast.people,simMs());
    // Only a live accepted offer may borrow the existing close-seat rig.
    const acceptedHelper=scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!smileBeat&&!pawBeat&&
      !shootWatch&&!sketchView&&!isBrowsing()&&!reduced.matches&&!greeting&&SanjoLife.visible(s)&&
      cast.people.every(p=>![p.pose,'turn'].some(pose=>['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[pose]?.[layer])))&&
      window.SanjoChat?.acceptedSleeveHelp?.();
    const helpPhase=acceptedHelper&&window.SanjoChat?.acceptedSleeveHelpPhase?.();
    const helpCandidate=helpPhase&&window.SanjoCompanionship.sleeveHelp(s,light,cast.people,cat,acceptedHelper,helpPhase);
    const helpToken=helpCandidate&&!document.hidden?window.SanjoChat?.acceptedSleeveHelpToken?.():null;
    // Changing art style also breaks the visible approach. Always call the gate,
    // even on ineligible frames, so removing an obstruction cannot resume contact.
    const help=sleeveContinuity(helpToken==null?null:helpToken+':'+D.on,helpPhase,performance.now())?helpCandidate:null;
    if(help)for(const p of cast.people)Object.assign(p,help[p.id]);
    // Keep the book in its reader's hands, without moving either worker or the cat.
    const studyBookShow=scene==='study'&&calm&&!isBrowsing()&&!document.hidden&&!reduced.matches&&
      !greeting&&!sketchView&&SanjoLife.visible(s)&&cast.people.length===2&&
      cast.people.every(p=>p.visible&&!p.company&&!p.outdoor&&!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      cast.people.some(p=>p.id==='tada'&&p.pose==='read'&&p.toward===1)&&
      cast.people.some(p=>p.id==='bro'&&p.pose==='paint')&&window.SanjoChat?.studyBookShow?.();
    const studyPaintShow=scene==='study'&&calm&&!isBrowsing()&&!document.hidden&&!reduced.matches&&
      !greeting&&!sketchView&&!studyCatLook&&!studyBookShow&&SanjoLife.visible(s)&&cast.people.length===2&&
      cast.people.every(p=>p.visible&&!p.company&&!p.outdoor&&!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      cast.people.some(p=>p.id==='tada'&&p.pose==='read'&&p.toward===1)&&
      cast.people.some(p=>p.id==='bro'&&p.pose==='paint'&&p.toward===-1)&&window.SanjoChat?.studyPaintShow?.();
    // The alternate seating has already been projected. Reuse the head-only
    // peer rig, never the close-contact or movement rigs. Live winter rooms can
    // have interrupted life actors; the seat gate already excludes static browsing.
    // Use the actual subtitle speaker, as for the other hearth gestures.
    // Only the witnessed first inspection in the study gets a brief head dip.
    // Existing desks, hands and possessions remain where they are.
    const stoneGlance=voice&&calm&&!isBrowsing()&&!document.hidden&&!reduced.matches&&
      !greeting&&!help&&!studyBookShow&&!studyPaintShow&&!s.story&&!s.storyCaption&&
      SanjoLife.visible(s)&&cast.people.every(p=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))&&
      M.roundStoneGlance(scene,story,cast.people,window.SanjoChat?.roundStoneLooking?.());
    const hearthPeer=hearthSeats&&!talker()&&!document.hidden&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&
      window.SanjoQuiet?.hearthPeerGlance?.(cast.people,quietSecond);
    // Both seats must already have been drawn at their current anchors. Do not
    // interrupt the 0.6s seat transition by changing a rig's pose key.
    const hearthCuff=hearthSeats&&!talker()&&!document.hidden&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&!window.SanjoMetaPlaying?.()&&
      cast.people.every(p=>rigs[p.id]?.last?.scene==='robata'&&rigs[p.id].last.visible&&
        rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&
        rigs[p.id].animation?.playState!=='running')&&
      window.SanjoQuiet?.hearthCuff?.(cast.people,quietSecond);
    // Read the actual live cat and settled rig, not a guessed nighttime schedule.
    const hearthCat=hearthSeats&&!talker()&&!document.hidden&&!reduced.matches&&
      !s.story&&!s.storyCaption&&!Object.keys(s.away||{}).length&&!window.SanjoMetaPlaying?.()&&
      s.livingHistory?.garden?.cat?.scene==='robata'&&s.livingHistory.garden.cat.action==='sleep'&&
      rigs.cat?.last?.scene==='robata'&&rigs.cat.last.visible&&rigs.cat.last.pose==='sleep'&&
      rigs.cat.last.x===cat.x&&rigs.cat.last.y===cat.y&&
      cast.people.every(p=>rigs[p.id]?.last?.scene==='robata'&&rigs[p.id].last.visible&&
        rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running')&&
      window.SanjoQuiet?.hearthCatAttention?.(cast.people,cat,quietSecond);
    const spokenSmile=voice&&calm&&!daily&&!water&&!winterReading&&!smileBeat&&!pawBeat&&
      !shootWatch&&!sketchView&&!greeting&&!help&&!studyBookShow&&!studyPaintShow&&
      !isBrowsing()&&!document.hidden&&!reduced.matches&&SanjoLife.visible(s)&&
      window.SanjoChat?.spokenSmile?.();
    for(const p of cast.people){
      p.studyBookShow=!!studyBookShow&&p.id==='tada';
      p.studyPaintShow=studyPaintShow?(p.id==='bro'?(['portrait','hand'].includes(studyPaintShow)?studyPaintShow:'show'):'look'):'';
      p.sleeveCare=p.id===sleeveCare;
      p.gardenNod=p.id===gardenNod;
      p.peerLook=peerLook?.observers?.includes(p.id)?Math.sign(cast.people.find(q=>q.id!==p.id).x-p.x):hearthPeer?.[p.id]||0;
      p.sketchView=sketchView?(p.id==='tada'?'show':'look'):'';
      p.sketchSubject=sketchSubject;
      p.shootWatch=!!shootWatch;
      // Both turn toward the camellia without moving their feet. The monk's existing
      // flowers pose already reaches in dango; the scroll rig adds a bare hand.
      if(shootWatch)p.toward=1;
      // 直义 points only when nobody stands between him and the shoot: with 尊氏 already beside the camellia
      // (both down in the garden) the hand would land on his brother's sleeve, so then they only look.
      p.shootPoint=!!shootWatch&&p.id==='tada'&&!cast.people.some(q=>q.id==='bro'&&q.pose==='flowers'&&q.x>p.x&&q.x<SHOOT[0]);
      const sleepyLook=quietCatLook&&window.SanjoQuiet?.sleepingCatObserver?.(p,cast.people.find(q=>q.id!==p.id),cat,quietSecond);
      const vacantSeatLook=napSeat&&quietCatLook&&!isBrowsing()&&!document.hidden&&
        window.SanjoQuiet?.verandaNapObserver?.(p,cat,quietSecond);
      const curiousLook=!sharedCat&&quietCatLook&&!isBrowsing()&&window.SanjoQuiet?.watchingCatObserver?.(p,cat,quietSecond);
      const studyLook=studyCatLook&&(window.SanjoQuiet?.studyNapObserver?.(story,p,cat,quietSecond)||
         window.SanjoQuiet?.studyVisitObserver?.(story,p,cat,quietSecond));
      p.catWatch=!!(p.id===observer||sleepyLook||vacantSeatLook||curiousLook||studyLook||sharedCat?.observers?.includes(p.id))&&!artwork[p.id]?.[p.pose]?.expression;
      // Return to a relaxed gaze with a smile, using the existing expression in
      // both styles; the cat and the other person continue their own activity.
      if(p.id===stretchSmile){p.amused=true;p.catWatch=false;}
      if(teaSleeve===p.id&&(help||p.catWatch||p.peerLook||p.amused||p.peek||p.bow||p.gassho||p.pose!=='sit'))p.sleeveCare=false;
      if(hearthCuff===p.id&&!p.catWatch&&!p.peerLook&&!p.peek&&!p.bow&&!p.gassho)p.sleeveCare=true;
      p.studyCatSide=studyLook&&p.catWatch?Math.sign(cat.x-p.x):0;
      if(soloCat?.observer===p.id&&p.catWatch)p.toward=1;
      p.studyReadingPause=!!(studyLook&&p.catWatch&&!document.hidden&&!p.studyBookShow&&!p.studyPaintShow&&
        !p.peerLook&&!p.sleeveCare&&!p.sketchView&&!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        window.SanjoQuiet?.studyReadingPause?.(story,p,cat,quietSecond));
      p.studyCatOffer=!!(p.studyReadingPause&&window.SanjoQuiet?.studyCatOffer?.(story,p,cat,quietSecond));
      // Reuse the open-book pose for an independent reading pause; never offer a hand to an absent cat.
      p.studyReadingAdjust=false;
      p.studyWindowLook=0;
      if(!p.studyReadingPause&&scene==='study'&&calm&&!isBrowsing()&&!document.hidden&&!reduced.matches&&
         !voice&&!greeting&&!help&&SanjoLife.visible(s)&&
         !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer]))
      {
        p.studyReadingPause=!!window.SanjoQuiet?.studyReadingRest?.(story,p,quietSecond);
        p.studyReadingAdjust=p.studyReadingPause&&!!window.SanjoQuiet?.studyReadingAdjust?.(story,p,quietSecond);
        if(p.studyReadingPause&&!p.studyReadingAdjust)
          p.studyWindowLook=window.SanjoQuiet?.studyReadingWindowLook?.(story,p,quietSecond,studyBayState)||0;
        if(p.studyReadingPause&&!p.studyReadingAdjust&&!p.studyWindowLook&&!p.peerLook)
          p.peerLook=window.SanjoQuiet?.studyReadingPeerGlance?.(story,p,cast.people.find(q=>q.id!==p.id),quietSecond)||0;
      }
      p.studyBrushRest=!!(scene==='study'&&calm&&!isBrowsing()&&!document.hidden&&!reduced.matches&&!voice&&!greeting&&!help&&
        SanjoLife.visible(s)&&!['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        window.SanjoQuiet?.studyBrushRest?.(story,p,quietSecond));
      if(p.studyBrushRest)p.studyWindowLook=window.SanjoQuiet?.studyWindowLook?.(story,p,quietSecond,studyBayState)||0;
      // Reuse the head-only peer pose; the resting brush and both desks stay put.
      if(p.studyBrushRest&&!p.studyWindowLook&&!p.peerLook)
        p.peerLook=window.SanjoQuiet?.studyPeerGlance?.(story,p,cast.people.find(q=>q.id!==p.id),quietSecond)||0;
      // Winter evening can be a live seated cast even when the daytime
      // scheduler has stopped. Static scout stays static.
      p.hearthLook=!!(scene==='robata'&&winterEvening&&calm&&
        (!manualScene||liveRoom&&window.SanjoMountain?.indoor())&&
        !talker()&&!document.hidden&&!reduced.matches&&!p.catWatch&&!p.peerLook&&!p.sleeveCare&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        window.SanjoQuiet?.hearthGlance?.(p,quietSecond));
      p.hearthWarm=!!(scene==='robata'&&winterEvening&&calm&&
        (!manualScene||liveRoom&&window.SanjoMountain?.indoor())&&
        !talker()&&!document.hidden&&!reduced.matches&&!p.catWatch&&!p.hearthLook&&!p.peerLook&&
        !p.sleeveCare&&!p.peek&&!p.bow&&!p.gassho&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        window.SanjoQuiet?.hearthWarm?.(p,quietSecond));
      p.hearthCatSide=hearthCat?.[p.id]&&!p.catWatch&&!p.peerLook&&!p.sleeveCare&&!p.hearthLook&&!p.hearthWarm&&!p.peek&&!p.bow&&!p.gassho?hearthCat[p.id]:0;
      if(p.hearthCatSide)p.catWatch=true;
      // Quiet tea is still a lived activity. Respect other gestures, custom art
      // and the reduced-motion preference; never move the bowl or the other actor.
      if(scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!voice&&!greeting&&!help&&
        !shootWatch&&!sketchView&&!pawBeat&&!soloCat&&!smileBeat&&!sharedCat&&!gardenNod&&!peerLook&&
        !isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&
        !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoMetaPlaying?.()&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])){
        // Keep the tea prop and actual cat activity intact. Only a settled,
        // unobstructed rig may borrow the existing two-style cat gaze.
        const catLook=!talker()&&!catPawBeat&&rigs[p.id]?.last?.scene===scene&&
          rigs[p.id].last.visible&&rigs[p.id].last.pose==='tea'&&
          rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&
          rigs[p.id].animation?.playState!=='running'?
            M.teaCatGlance(scene,story,light,simMs(),p,cat):null;
        const teaLook=catLook||M.teaBowlLook(scene,story,light,simMs(),p);
        if(teaLook)Object.assign(p,teaLook);
        else if(!talker()){
          const peer=cast.people.find(q=>q.id!==p.id);
          // A closing glance is only rendered once the existing tea rig is settled.
          const closing=rigs[p.id]?.last?.scene===scene&&rigs[p.id].last.visible&&
            rigs[p.id].last.pose==='tea'&&rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&
            rigs[p.id].animation?.playState!=='running'&&
            !['sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])?
              M.teaClosingLook(scene,story,light,simMs(),p,peer):null;
          const restTilt=closing||M.soloRestTilt(scene,story,light,simMs(),p,peer)||
            (cast.people.every(q=>!['body','expression'].some(layer=>artwork[q.id]?.[q.pose]?.[layer]))?
              M.sharedRestTilt(scene,story,light,simMs(),p,peer):null);
          if(restTilt)Object.assign(p,restTilt);
        }
      }
      // Real stream projects can include a brief, independent change of gaze.
      if(scene==='stream'&&calm&&!daily&&!water&&!winterReading&&!voice&&!talker()&&!greeting&&!help&&
        !isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&
        !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoMetaPlaying?.()&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])){
        const streamLook=M.streamSecondLook(scene,story,light,simMs(),p)||M.streamStoneCompare(scene,story,light,simMs(),p);
        if(streamLook)Object.assign(p,streamLook);
        // Both visible rigs must be uncustomized for a shared glance.
        if(!streamLook&&cast.people.every(q=>!['body','expression','sleeve','hands','prop'].some(layer=>artwork[q.id]?.[q.pose]?.[layer]))){
          const peer=cast.people.find(q=>q.id!==p.id);
          const settled=[p,peer].every(q=>q&&rigs[q.id]?.last?.scene===scene&&
            rigs[q.id].last.visible&&rigs[q.id].last.pose==='watch'&&
            rigs[q.id].last.x===q.x&&rigs[q.id].last.y===q.y&&
            rigs[q.id].animation?.playState!=='running');
          const glance=M.sharedStreamGlance(scene,story,light,simMs(),p,peer)||
            (settled?M.independentStreamGlance(scene,story,light,simMs(),p,peer):null);
          if(glance)Object.assign(p,glance);
        }
      }
      // A solitary bird-watcher or rain listener may briefly adjust his gaze.
      if(scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!voice&&!talker()&&!greeting&&!help&&
        !shootWatch&&!sketchView&&!pawBeat&&!soloCat&&!smileBeat&&!sharedCat&&!gardenNod&&!peerLook&&!sleeveCare&&
        !isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&
        !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoMetaPlaying?.()&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        rigs[p.id]?.last?.scene===scene&&rigs[p.id].last.visible&&rigs[p.id].last.pose==='watch'&&
        rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running'){
        const peer=cast.people.find(q=>q.id!==p.id);
        const tilt=M.quietBirdTilt(scene,story,light,simMs(),p,peer)||M.quietRainTilt(scene,story,light,simMs(),p,peer);
        if(tilt)Object.assign(p,tilt);
      }
      // A private cuff adjustment reuses the two existing costume rigs; it
      // must not interrupt travel, dialogue, custom artwork or another gesture.
      if(scene==='veranda'&&calm&&!daily&&!water&&!winterReading&&!voice&&!talker()&&!greeting&&!help&&
        !shootWatch&&!sketchView&&!pawBeat&&!soloCat&&!smileBeat&&!sharedCat&&!gardenNod&&!peerLook&&
        !isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&
        !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoMetaPlaying?.()&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
        !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        rigs[p.id]?.last?.scene===scene&&rigs[p.id].last.visible&&rigs[p.id].last.pose==='sit'&&
        rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running'&&
        M.soloVerandaCuff(scene,story,light,simMs(),p,cast.people.find(q=>q.id!==p.id))){
        p.sleeveCare=true;
      }
      // Only a settled live actor with the default rig can show the pail.
      if(scene==='kakei'&&calm&&!daily&&!water&&!winterReading&&!voice&&!talker()&&!greeting&&!help&&
         !isBrowsing()&&!document.hidden&&!reduced.matches&&!s.story&&!s.storyCaption&&
         !Object.keys(s.away||{}).length&&SanjoLife.visible(s)&&!window.SanjoMetaPlaying?.()&&
         !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
         !['body','expression','sleeve','hands','prop'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
         rigs[p.id]?.last?.scene===scene&&rigs[p.id].last.visible&&rigs[p.id].last.pose==='stand'&&
         rigs[p.id].last.x===p.x&&rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running')
      {
        const now=simMs();
        p.akaBucket=M.akaBucket(scene,story,light,now,p);
        if(!p.akaBucket){
          const look=M.akaWaterLook(scene,story,light,now,p,cast.people.find(q=>q.id!==p.id));
          if(look)Object.assign(p,look);
        }
      }
      if(stoneGlance)p.pathLook=18;
      // Explicit authored smiles may accompany speech (talk); silent smiles still yield to dialogue.
      // Reuse both styles' existing smile, without moving a hand, bowl or body.
      if(spokenSmile===p.id&&voice===p.id&&p.visible&&!p.outdoor&&['sit','tea','talk'].includes(p.pose)&&
        !['body','expression'].some(layer=>artwork[p.id]?.[p.pose]?.[layer])&&
        ![p.company,p.catWatch,p.peerLook,p.pathLook,p.sleeveCare,p.peek,p.bow,p.gassho].some(Boolean)&&
        rigs[p.id]?.last?.scene===scene&&rigs[p.id].last.visible&&rigs[p.id].last.x===p.x&&
        rigs[p.id].last.y===p.y&&rigs[p.id].animation?.playState!=='running')p.amused=true;
      move(rigs[p.id],p,scene);
    }
    // One 閼伽桶: while it is in someone's hands it is not on the shelf (room-scroll.js AKA_OKE).
    const shelfOke=panels.querySelector('[data-akadana-oke]');
    if(shelfOke)shelfOke.style.display=scene==='kakei'&&cast.people.some(p=>p.visible&&p.akaBucket)?'none':'';
    const seenCat=catPawBeat?{...cat,action:'paw'}:cat;
    cast.people.forEach((p,i)=>express(p,cast.people[1-i],seenCat,scene,voice));
    const selfCatCuriosity=calm&&!voice&&!reduced.matches&&!document.hidden&&!daily&&!water&&!winterReading&&
      !s.story&&!s.storyCaption&&!s.away?.cat&&!s.away?.tada&&!s.away?.bro&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&!window.SanjoMetaPlaying?.();
    const studyCatCurious=scene==='study'&&!catPawBeat&&!isBrowsing()&&SanjoLife.visible(s)&&cast.people.some(p=>
      window.SanjoQuiet?.studyCatCuriosity?.(story,p,cat,quietSecond,selfCatCuriosity));
    const catNapShape=calm&&!isBrowsing()&&!reduced.matches&&!document.hidden&&!catPawBeat&&
      !daily&&!water&&!winterReading&&!s.story&&!s.storyCaption&&!s.away?.cat&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      window.SanjoQuiet?.catNapShape?.(story,cat,scene,Math.floor(simMs()/900000),quietSecond,!!napSeat);
    const catWatchEar=calm&&!isBrowsing()&&!reduced.matches&&!document.hidden&&!catPawBeat&&
      !daily&&!water&&!winterReading&&!s.story&&!s.storyCaption&&!s.away?.cat&&SanjoLife.visible(s)&&
      !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&
      window.SanjoQuiet?.catWatchEar?.(story,cat,scene,Math.floor(simMs()/900000),quietSecond,
        scene==='veranda'&&window.SanjoDepth?.birdMotion?.(story,light,Math.floor(simMs()/900000)));
    move(rigs.cat,{...cat,catWatchEar,pose:catPawBeat?'paw':cat.action||'sleep',toward:1,studyCatCurious,catNapShape},scene);
    theater(scene==='veranda' && D.on && !reduced.matches && calm && !winterReading && !smileBeat && !pawBeat && !shootWatch && !sketchView &&
      !voice && !sharedCat && !gardenNod && !peerLook && !sleeveCare && !help && SanjoLife.visible(s) && cast.people.length===2 &&
      cast.people.every(p=>p.visible&&!p.company) && window.SanjoMountain?.indoor(),
      story,light,cat.visible);
    if(scene==='bedroom'&&window.SanjoQuiet){
      const covers=SanjoQuiet.beddingState(garden(),company,s.away).filter(c=>!inBed.includes(c.id)&&!cast.people.some(p=>p.id===c.id&&p.visible&&p.pose==='recline'));
      const mark=scene+JSON.stringify(covers);
      if(lastFurniture!==mark){
        furniture.innerHTML=SanjoQuiet.covers(covers);
        lastFurniture=mark;
      }
    }else{
      // 茶盆の碗 (Claude, 2027-01-01): a bowl someone is really holding (visible tea pose on the 廊下) leaves the
      // tray, so two drinkers never read as four bowls. Left bowl = 直义 (x 291), right bowl = 尊氏 (x 440).
      const holding=id=>scene==='veranda'&&cast.people.some(p=>p.id===id&&p.visible&&!p.outdoor&&p.pose==='tea');
      const mark=scene==='veranda'?scene+(holding('tada')?'T':'')+(holding('bro')?'B':''):scene;
      if(mark!==lastFurniture){
        lastFurniture=mark;
        furniture.innerHTML=scene==='veranda'?'<path d="M325 407h86l-6 12h-73Z" fill="#847053" stroke="#52483a"/>'+
          (holding('tada')?'':'<g data-tray-bowl="tada" transform="translate(346 403)">'+symbols.bowl+'</g>')+
          (holding('bro')?'':'<g data-tray-bowl="bro" transform="translate(389 405)">'+symbols.bowl+'</g>'):'';
      }
      // 炉端の第三の円座 (#309) is painted in assets/robata.svg (Claude, 2026-12-24), not drawn here.
    }
    companyArt(company,scene,inBed);
    syncTargets(scene,s,cast);
  };

  window.SanjoPresentation={
    follow,
    browsing:isBrowsing,
    hearthNeighbor,
    hearthNeighborCat,
    scene:()=>manualScene,
    openScene(scene,{follow=false}={}){
      if(scene && !Object.hasOwn(M.spaces,scene))return;
      manualScene=scene || '';
      liveRoom=!!manualScene&&follow===true;
      liveDeskDetail=null;
      scout.value=manualScene;
      clearInspection();
      paint();
    },
    register(id,poses){
      if(!['bro','tada'].includes(id))return false;
      const safe={revision:(artwork[id]?.revision||0)+1};
      for(const [pose,layers] of Object.entries(poses)){
        if(!M.poses.includes(pose))continue;
        safe[pose]={};
        for(const [name,asset] of Object.entries(layers)){
          if(!['body','expression','hands','sleeve','prop'].includes(name)||
             typeof asset?.src!=='string'||!/^assets\/[\w./-]+\.(png|webp|svg)$/i.test(asset.src)||asset.src.split('/').includes('..')||
             ![asset.x,asset.y,asset.width,asset.height].every(Number.isFinite))continue;
          safe[pose][name]=asset;
        }
      }
      artwork[id]=safe;paint();return true;
    }
  };
  paint();
})();
