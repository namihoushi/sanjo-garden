(() => {
  'use strict';
  const stage=document.querySelector('main > svg'), M=window.SanjoStageModel;
  const ns=stage.namespaceURI, main=stage.parentElement;
  const make=(tag,attrs={})=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
    return node;
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // A tiny, purely visual sleep twitch. CSS handles live reduced-motion changes.
  const dreamStyle=document.createElement('style');
  dreamStyle.textContent=`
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
      if(ears)ears.classList.add('sanjo-dream-ear');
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
  function gatherPanels(){
    for(const node of [...main.querySelectorAll(':scope > .cols, :scope > details.panel, :scope > #toolbar')])
      collection.append(node);
  }
  // The audio/language toolbar is assembled by the existing interface first.
  window.addEventListener('load',gatherPanels,{once:true});
  gatherPanels();

  const hit=make('g',{id:'objectTargets'});
  stage.append(hit);
  const furniture=make('g',{id:'stageFurniture','pointer-events':'none'});
  stage.insertBefore(furniture,rigs.tada.actor);
  let inspected=null, manualScene='', watching=false;
  let followScene='', candidate='', candidateAt=0;
  let lastScene='', lastHit='', lastFurniture='', speaking=null, spokenAt=0, talkText='';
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
    manualScene=scout.value;clearInspection();paint();
  });
  full.addEventListener('click',clearInspection);
  pure.addEventListener('click',()=>setWatching(!watching));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(inspected)clearInspection();
      else if(watching)setWatching(false);
      else if(manualScene){manualScene='';scout.value='';paint();}
    }
  });
  document.getElementById('livingViews')?.addEventListener('click',event=>{
    if(!event.target.closest('button'))return;
    manualScene='';scout.value='';clearInspection();paint();
  });

  function poseArt(r,p,id) {
    const facing=id==='bro'?-1:1;
    const near=id==='bro'?-26:23;
    const standing=['stand','walk','gather'].includes(p.pose) || p.outdoor && p.pose!=='recline';
    const bottom=standing?42:0;
    const flip=p.toward===facing?1:-1;
    const lying=p.pose==='recline';
    const angle=p.pose==='gather'?9:0;
    r.body.setAttribute('transform','scale('+flip+' 1) rotate('+angle+') translate(0 '+(-bottom)+')');
    r.native.classList.toggle('lying-figure',lying);
    r.hem.innerHTML=standing?
      '<path d="M-55-33Q0-47 53-33L46 33q-24 7-45-1q-24 8-49-1Z" fill="'+(id==='bro'?'#754939':'#383530')+'" stroke="#372d27" stroke-width="1.5"/><path d="M-47 30l-9 6q2 7 29 3m35-8q13 11 33 6" fill="#ede2cf" stroke="#4d4132"/><path d="M-14-12l-7 38m43-40l7 41" fill="none" stroke="#382e28" opacity=".55"/>':'';
    if(lying){
      r.hem.innerHTML='<path d="M-65-6q3-14 21-15h83q13 3 19 17l13 58h-146Z" fill="'+
        (id==='bro'?'#aa826c':'#8c8174')+'" stroke="#76604f" stroke-width="1.6"/>'+
        '<path d="M-58 14q56-11 115-3M-63 28q63-9 126-3" fill="none" stroke="#6d5c4e" opacity=".42"/>';
    }
    r.shadow.setAttribute('rx',lying?69:standing?44:62);
    r.shadow.setAttribute('cy',lying?41:0);
    const head=r.native.querySelector('[data-layer="head"]');
    const eyes=r.native.querySelector('[data-layer="eyes"]');
    if(head){
      const tilt=p.company==='lean'?facing*15:['read','write','paint','gather'].includes(p.pose)?(facing*12):p.pose==='flowers'?(-facing*8):
        ['talk','turn'].includes(p.pose)?(facing*6):0;
      head.setAttribute('transform',lying?
        'translate(0 91) rotate('+(facing*-18)+' '+r.x+' 265)':
        'rotate('+tilt+' '+r.x+' 274)');
    }
    if(eyes)eyes.setAttribute('opacity',p.pose==='recline'?'.6':'1');
    const sleeve=r.native.querySelector('[data-layer="sleeve"]');
    if(sleeve)sleeve.setAttribute('opacity',['read','tea','offer','write','paint','pet'].includes(p.pose)?'.32':'1');
    const skin='#eee3d1',cloth=id==='bro'?'#985a43':'#3e3935';
    const hand=(x,y)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="8" ry="5" fill="'+skin+'" stroke="#625245" stroke-width=".8"/>';
    const arm=(x,y)=>'<path d="M'+(-near*.75)+' -63Q'+near*.3+' -33 '+x+' '+y+'" fill="none" stroke="'+cloth+'" stroke-width="17" stroke-linecap="round"/>'+hand(x,y);
    const prop=(name,x,y)=>'<g transform="translate('+x+' '+y+')">'+symbols[name]+'</g>';
    if(p.pose==='read')r.added.innerHTML=arm(near,-42)+prop('book',near,-47)+hand(near-13,-42);
    else if(p.pose==='write'||p.pose==='paint')r.added.innerHTML=arm(near,-23)+prop('paper',near,-10)+prop('brush',near+3,-25);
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

  function move(r,p,scene){
    const key=[scene,p.visible,p.pose,p.x,p.y,p.scale,p.toward,p.token,p.company,artwork[r.actor.id]?.revision].join(':');
    const id=r.actor.id;
    r.actor.style.translate='';r.actor.style.rotate='';r.actor.style.opacity=p.visible?'1':'0';
    r.actor.style.pointerEvents=p.visible?'auto':'none';
    r.actor.removeAttribute('transform');
    if(key===r.last?.key)return;
    r.animation?.cancel();
    const ground='translate('+p.x+' '+p.y+') scale('+p.scale+')';
    r.ground.setAttribute('transform',ground);
    r.actor.dataset.action=p.pose;
    if(id==='cat'){
      r.body.setAttribute('transform',p.pose==='stretch'?'scale(1.10 .86)':p.pose==='pounce'?'rotate(-7)':'');
    }else poseArt(r,p,id);
    if(!reduced.matches && r.last?.visible && p.visible && r.last.scene===scene &&
        (r.last.x!==p.x || r.last.y!==p.y || p.pose==='walk' && r.last.token!==p.token)){
      const old=r.last;
      const css=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
      r.animation=r.ground.animate([{transform:css(old.x,old.y,old.scale)},{transform:css(p.x,p.y-3,p.scale),offset:.65},
        {transform:css(p.x,p.y,p.scale)}],{duration:740,easing:'ease-in-out'});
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
    const action=rigs.cat.last?.pose;
    return ({sleep:'猫把尾巴拢在身旁，正睡得安稳。',watch:'猫伏着，听廊外的动静。',stretch:'猫把前爪往前伸了伸。',pounce:'猫正留意脚边的落叶。',near:'猫挨着人坐了一会儿。'})[action] || '白底黑褐斑的猫系着红首綱。';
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
  }

  const companyLayer=make('g',{'pointer-events':'none',id:'companionshipLayer'});
  rigs.cat.actor.after(companyLayer);
  let companionKey='';
  function bedding(id,x,y,tilt,near){
    const bro=id==='bro';
    const cloth=bro?'#9c6d58':'#777b6e';
    const cap=bro?'<path d="M-15 -11l-4 -15q8-9 19-1l7 14Z" fill="#413b32" stroke="#3b342b"/>':
      '<path d="M-13 -13q5-13 17-8l5 6q-13-1-22 2Z" fill="#ada996"/>';
    const fold=near?(bro?38:-38):0;
    return '<g transform="translate('+x+' '+y+')">'+
      '<path d="M-44 5q42-6 86 0l11 56h-106Z" fill="#bda98e" stroke="#796853"/>'+
      '<path d="M-31-18q27-10 61-1l5 19q-33 8-68 0Z" fill="#e4d3ae" stroke="#9c886b"/>'+
      '<path d="M'+(-39+fold*.20)+' 16q41-10 '+(76-fold*.25)+' -2l'+(8-fold*.35)+' 48h-96Z" fill="'+cloth+'" stroke="#635749" stroke-width="1.3"/>'+
      '<path d="M-36 27q36-8 73-5m-67 18q32-4 59-2" fill="none" stroke="#e1cba2" opacity=".42"/>'+
      '<g transform="rotate('+tilt+')"><ellipse cx="0" cy="-6" rx="15" ry="17" fill="#e3c6a0" stroke="#74604a"/>'+
      cap+'<path d="M-8 -6q3 3 6 1m4 0q3 2 6-1" fill="none" stroke="#6d5241" stroke-width="1.3"/>'+
      '<path d="M0-4l2 5-3 1m-2 4h4" fill="none" stroke="#a18169"/></g></g>';
  }
  function curledCat(x,y){
    return '<g transform="translate('+x+' '+y+')"><path d="M-19 0q-6-9 5-15q21-9 34 4q7 12-7 17q-20 8-32-6Z" fill="#eee0c3" stroke="#655242" stroke-width="1.6"/>'+
      '<path d="M-11-16q10-5 18 0q4 13-8 14q-11-4-10-14Z" fill="#534944"/><path d="M7-16q14 2 16 11q-7 5-14-2Z" fill="#ad764e"/>'+
      '<path class="sanjo-curled-ear" d="M-16 1l-2-8l6 3l4-5l3 7q1 7-7 7Z" fill="#e9d8b7" stroke="#655242"/><path d="M-13 0l3 1m0 4q4 3 8 1" fill="none" stroke="#a24f3d"/>'+
      '<path d="M21 1q-2 13-18 8q-5-2 0-5" fill="none" stroke="#827054" stroke-width="3" stroke-linecap="round"/></g>';
  }
  function companyArt(c,scene){
    const key=JSON.stringify([scene,c]);
    if(key===companionKey)return;
    companionKey=key;
    companyLayer.replaceChildren();
    if(!c||c.room!==scene){delete companyLayer.dataset.moment;return;}
    companyLayer.dataset.moment=c.sleep?.near&&c.sleep.cat?'three-cats':c.sleep?'sleep':c.kind;
    if(c.sleep){
      const {near,bro,tada,cat}=c.sleep;
      let drawing='';
      if(bro)drawing+=bedding('bro',near?430:489,near?347:343,near?-19:-8,near);
      if(tada)drawing+=bedding('tada',near?392:304,near?340:350,near?19:6,near);
      if(cat)drawing+=curledCat(near?412:367,near?366:392);
      companyLayer.innerHTML=drawing;
      return;
    }
    if(c.kind==='sleeve'||c.kind==='play'){
      const x=c.by==='bro'?425:362, end=c.by==='bro'?380:411;
      const tone=c.by==='bro'?'#895b46':'#56594e';
      companyLayer.innerHTML='<path class="sleeve-motion" d="M'+x+' 337q'+((end-x)*.7)+' 15 '+(end-x)+' 6" fill="none" stroke="'+tone+'" stroke-width="14" stroke-linecap="round"/>'+
        '<ellipse class="sleeve-motion" cx="'+end+'" cy="343" rx="6" ry="4" fill="#dfbf99" stroke="#80684e"/>';
    }
  }

  const before=paint;
  paint=function(){
    before();
    const scene=stage.dataset.scene || 'veranda';
    if(scene!==lastScene){
      if(lastScene && !reduced.matches)stage.animate([{opacity:.93},{opacity:1}],{duration:240});
      clearInspection();lastScene=scene;
    }
    const event=s.livingHistory?.recent?.at(-1);
    const cue=event && ['plum-branch','waka-exchange','show-plum'].includes(event.id) &&
      simMs()-event.slot*SanjoLife.SLOT<24000?(event.participants?.[0]==='尊氏'?'bro':'tada'):null;
    const cast=M.layout(scene,s,{browse:!!manualScene,speaker:manualScene?null:talker(),cue});
    if(window.SanjoMountain?.indoor() && !SanjoLife.visible(s)){
      const occupants=window.SanjoMountainModel.cast(s,garden());
      for(const person of cast.people)
        person.visible=occupants.some(p=>p.id===person.id && p.zone===scene && !p.away);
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
    if(company?.room===scene){
      if(company.sleep){
        for(const p of cast.people)if(company.sleep[p.id])p.visible=false;
        cast.cat.visible=false;
      }else if(['lean','sleeve','play'].includes(company.kind)){
        for(const p of cast.people){
          if(!p.visible)continue;
          p.x=p.id==='bro'?438:353;
          p.company=company.kind;
          p.pose=company.kind==='lean'?'sit':'turn';
        }
      }
    }
    for(const p of cast.people)move(rigs[p.id],p,scene);
    const {cat}=cast;
    if(cat.action==='near'){
      const person=cast.people.find(p=>p.visible);
      if(person){cat.x=person.x+56;cat.y=person.y+14;}
      if((company?.kind==='page' && company.room===scene) || (winterReading && calm && cast.people.length===2 && cast.people.every(p=>p.visible&&p.pose==='read'))){
        const reader=cast.people.find(p=>p.visible&&p.pose==='read');
        if(reader){cat.x=reader.x+36;cat.y=reader.y+14;}
      }
    }
    move(rigs.cat,{...cat,pose:cat.action||'sleep',toward:1},scene);
    if(scene!==lastFurniture){
      lastFurniture=scene;
      furniture.innerHTML=scene==='veranda'?'<path d="M325 407h86l-6 12h-73Z" fill="#847053" stroke="#52483a"/>'+
        '<g transform="translate(346 403)">'+symbols.bowl+'</g><g transform="translate(389 405)">'+symbols.bowl+'</g>':'';
    }
    companyArt(company,scene);
    syncTargets(scene,s,cast);
  };

  window.SanjoPresentation={
    follow,
    browsing:()=>Boolean(manualScene),
    scene:()=>manualScene,
    openScene(scene){
      if(scene && !Object.hasOwn(M.spaces,scene))return;
      manualScene=scene || '';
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
