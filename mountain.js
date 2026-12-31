(() => {
  'use strict';
  const D=window.SanjoDango;
  const M=window.SanjoMountainModel;
  const main=document.querySelector('main');
  const oldStage=main.querySelector(':scope > svg');
  const ns=oldStage.namespaceURI;
  const svg=(tag,attrs={})=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
    return node;
  };
  const wrap=document.createElement('section');
  wrap.className='mountain-shell';
  const map=svg('svg',{id:'mountainView',viewBox:'0 0 1400 860',role:'group','aria-label':'三条小院山居图'});
  // 巻子 (Claude): the map sits in a mount like an opened handscroll — 表紙 brocade at the right, the 軸 at the left (emaki.css)
  const makimono=document.createElement('div');
  makimono.className='makimono';
  makimono.append(map);
  wrap.append(makimono);
  oldStage.after(wrap);
  map.innerHTML=[
    '<image width="1400" height="860" href="assets/mountain-print.svg?v=27" pointer-events="none"/>',
    '<defs><pattern id="mapMat" width="17" height="9" patternUnits="userSpaceOnUse"><path d="M0 1H17M0 6H17" stroke="#75624c" opacity=".22" stroke-width=".6"/></pattern></defs>',
    '<g id="blueHills" pointer-events="none"></g>',
    '<path d="M346 500L631 344L807 450L594 584Z" fill="#9a8c65" opacity=".48"/>',
    '<path d="M375 467L590 337L781 438L566 564Z" fill="#d0ba8d" stroke="#75644e" stroke-width="2"/>',
    '<path d="M377 466l189 98v15L377 482Zm189 98l214-126v15L566 579Z" fill="#a49165" stroke="#75644e" stroke-width="1.5"/>',
    '<g stroke="#6d6650" stroke-width="1.6"><path d="M630 370l142-79 105 54-151 90Z" fill="#ad9d77"/><path d="M630 370l96 65v13l-96-66Zm96 65l151-90v14l-151 89Z" fill="#8f8667"/><path d="M726 435l46-26 9 6-45 28Zm10 8l45-28 7 6-45 26Z" fill="#b9a17a"/></g>',
    '<g stroke="#615a47" stroke-width="1.7"><path d="M983 262l99-59 83 41-100 64Z" fill="#b2a17a"/><path d="M983 262l82 46v11l-82-45Zm82 46l100-64v11l-100 64Z" fill="#91835f"/><path d="M1041 295l30-17 23 13-30 18Zm10 6l30-17 4 6-30 17Z" fill="#b7a17b"/></g>',
    '<g id="mountainRooms"></g><g id="mountainGarden"></g><g id="mountainCast"></g><g id="mountainRoofs"></g><g id="mountainTargets"></g>',
    '<rect id="mountainLight" width="1400" height="860" opacity="0" pointer-events="none"/>'
  ].join('');

  const rooms=map.querySelector('#mountainRooms'), roofs=map.querySelector('#mountainRoofs');
  function room(id,x,y,w,d,contents){
    const floor=x+' '+y;
    const path='M0 0l'+w+' '+(-w*.53)+'l'+d+' '+(d*.52)+'l'+(-w)+' '+(w*.53)+'Z';
    const wall='M0 0v-62l'+w+' '+(-w*.53)+'v62l'+(-w)+' '+(w*.53)+'Z';
    const side='M'+w+' '+(-w*.53)+'v-62l'+d+' '+(d*.52)+'v62Z';
    const short=Math.round(d*.55);
    const shrine=id==='shrine';
    rooms.insertAdjacentHTML('beforeend','<g transform="translate('+floor+')"><path d="'+path+'" fill="#c6ad80" stroke="#544839" stroke-width="2"/>'+
      '<path d="'+path+'" fill="url(#mapMat)"/><path d="'+wall+'" fill="#eee0b5" stroke="#5d4f3b" stroke-width="2"/>'+
      '<path d="'+side+'" fill="#c1ab82" stroke="#5d4f3b" stroke-width="2"/>'+
      '<path d="M0-31l'+w+' '+(-w*.53)+'m0 0l'+d+' '+(d*.52)+'" fill="none" stroke="#a88964" stroke-width="1.8"/>'+
      Array.from({length:6},(_,i)=>'<path d="M'+w/6*i+' '+(-w/6*i*.53)+'v-62" stroke="#886e50" stroke-width="1.6"/>').join('')+
      // Reed blinds in the back bay, and edging on the movable sleeping mat.
      '<g transform="translate('+w+' '+(-w*.53-61)+') matrix(1 .52 0 1 0 0)">'+
      '<rect width="'+d+'" height="37" fill="#737950" stroke="#454638" stroke-width="2"/>'+
      Array.from({length:10},(_,i)=>'<path d="M1 '+(3*i+3)+'h'+(d-2)+'" stroke="#c6aa6a" stroke-width="1"/>').join('')+
      '<path d="M5 0v37M'+(d-6)+' 0v37" stroke="#334b43" stroke-width="3"/><path d="M0 38h'+d+'" stroke="#523f31" stroke-width="3"/></g>'+
      (['bedroom','study'].includes(id)?'<path d="M12 0l98-52 56 29-98 52Z" fill="#97a57b" stroke="#344c44" stroke-width="3"/><path d="M12 0l98-52m-42 81 98-52" stroke="#ecd39b" stroke-dasharray="2 4" fill="none"/>':'')+
      contents+'</g>');
    const front='M-12 -54Q'+Math.round(w*.37)+' -101 '+(w+1)+' '+(-w*.53-64)+
      'L'+(w+d+15)+' '+(-w*.53+d*.52-55)+'Q'+Math.round(w*.72+d*.74)+' '+(-w*.30+d*.44-62)+' '+(d+7)+' '+(d*.52-49)+'Z';
    const ridge='M8 -75L'+(w+20)+' '+(-w*.53-82)+'L'+(w+d+14)+' '+(-w*.53+d*.52-55)+'L'+(w+1)+' '+(-w*.53-64)+'L-12 -54Z';
    const roof=svg('g',{'data-cover':id,transform:'translate('+floor+')',class:'mountain-roof'});
    // 茅葺 (Claude, 2026-12-12, やまと絵 restyle): straw-coloured thatch, its striations running down the slope, and a dark
    // 棟 (ridge cover). map-light.js ROOF_FACES keys its snow on these two fills.
    roof.innerHTML='<path d="'+front+'" fill="#9b8661" stroke="#3f3527" stroke-width="3"/>'+
      '<path d="'+ridge+'" fill="#5e5442" stroke="#3a3125" stroke-width="2"/>'+
      Array.from({length:13},(_,i)=>{
        const t=i/12,a=-8+w*t,b=-56-w*.53*t;
        return '<path d="M'+a+' '+b+'l'+short+' '+(d*.41)+'" stroke="'+(i%3?'#c2ad80':'#6d5b40')+'" opacity=".75" fill="none"/>';
      }).join('');
    roof.addEventListener('click',()=>{
      if(moved)return;
      const point=M.sites[id].at;
      focus(id,...point);
    });
    if(id==='veranda')roof.classList.add('veranda-eave');
    roofs.append(roof);
  }

  // 炉端 (Claude): drawn first so the study's roof stays in front of it; it stands on a low earth-and-stone base on the slope
  rooms.insertAdjacentHTML('beforeend','<path d="M426 319L538 259L608 297L496 357Z" fill="#b9a77f" stroke="#75644e" stroke-width="1.5"/>'+
    '<path d="M426 319L496 357v11L426 330Zm70 38L608 297v11L496 368Z" fill="#8f8565" stroke="#6d6650" stroke-width="1.3"/>');
  room('robata',440,318,96,58,
    '<path d="M56-9l24-12.7l18 9.4l-24 12.7Z" fill="#4c3b2c"/><path d="M61-9l19-10l12 6.5l-19 10Z" fill="#a69f92"/>'+
    '<ellipse cx="77" cy="-10" rx="5" ry="2.4" fill="#d9663a"/><path d="M77-12v-30" stroke="#4a3a2b" stroke-width="1.4"/><path d="M72-20h10l-2 6h-6Z" fill="#3b3732"/>'+
    '<path d="M14-16l16-8.5l8 4l-16 8.5Z" fill="#8a6c4c" stroke="#5e4a35"/>');
  room('bedroom',662,355,122,76,
    '<path d="M50 2l51-28l32 16l-50 31Z" fill="#ded0ae" stroke="#897459"/><path d="M70-6l21-10l12 6l-21 10Z" fill="#f0dfb5"/><path d="M119 9v-12m-6 0h10" stroke="#6f5a42"/>');
  room('study',481,427,128,83,
    '<path d="M38-15l42-22l27 13l-43 23Z" fill="#886b4c" stroke="#62523e"/><path d="M47-14l27-14l17 8l-27 14Z" fill="#ead9ac"/><path d="M69-21l9-2" stroke="#514436"/>'+
    '<path d="M21-49l24-12v27l-24 13Z" fill="#e7d6af" stroke="#947653"/><path d="M26-39l13-8v12l-13 7Z" fill="#726653"/>');
  room('veranda',493,486,141,73,
    '<path d="M13 1l124-65m-114 72l124-66m-111 72l124-65m-111 71l123-66" stroke="#8c7353" fill="none"/>'+
    '<path d="M65-9l26-14l27 12l-26 14Z" fill="#947653"/><ellipse cx="85" cy="-8" rx="5" ry="2.5" fill="#e6d3a6"/><ellipse cx="101" cy="-14" rx="5" ry="2.5" fill="#e6d3a6"/>'+
    '<path d="M54 20l16-8l11 5l-16 9Z" fill="#8e6b55"/>');
  room('shrine',1008,251,78,61,
    '<path d="M20-20l23-12v20L20 1Z" fill="#f4e0b4" stroke="#715b44"/><path d="M27-10q4-11 8-6l5 5l-13 7Z" fill="#71624d"/><path d="M43-2l27-15l15 7L57 6Z" fill="#78583d"/>');
  // 懸樋と閼伽棚 (Claude, 2026-12-31): east of the 小佛堂, a bamboo pipe on forked sticks comes down from the wooded rise
  // and drips into a stone 水鉢; the 閼伽棚 stands beside it with its pail. Its close-up is assets/kakei.svg.
  rooms.insertAdjacentHTML('beforeend','<g id="mapKakei" stroke-linecap="round">'+
    '<path d="M1258 259v12M1236 272v12" stroke="#4a3a2b" stroke-width="1.6"/>'+
    '<path d="M1322 226L1258 258L1218 282" fill="none" stroke="#2f3a24" stroke-width="4.4" stroke-linejoin="round"/>'+
    '<path d="M1322 226L1258 258L1218 282" fill="none" stroke="#86a35a" stroke-width="2.6" stroke-linejoin="round"/>'+
    '<path d="M1217 283v5" stroke="#e9f1ee" stroke-width="1"/>'+
    '<ellipse cx="1214" cy="295" rx="11" ry="5" fill="#3d4a3c" opacity=".3"/>'+
    '<path d="M1203 289q0 7 11 8q11-1 11-8Z" fill="#7b8782" stroke="#2f3a3d" stroke-width="1.2"/>'+
    '<ellipse cx="1214" cy="289" rx="11" ry="4.4" fill="#a7b1aa" stroke="#2f3a3d" stroke-width="1.2"/>'+
    '<ellipse cx="1214" cy="289.4" rx="7.6" ry="2.6" fill="#326977"/>'+
    '<path d="M1180 289v12M1196 297v-11M1176 285v12" stroke="#4a3a2b" stroke-width="1.6"/>'+
    '<path d="M1174 284l14-6l12 5l-14 6Z" fill="#c9a774" stroke="#4a3a2b" stroke-width="1.1" stroke-linejoin="round"/>'+
    '<path d="M1181 281l1-5h5l1 5Z" fill="#d2b27e" stroke="#4a3a2b" stroke-width=".8"/><path d="M1193 281q-1-5 2-7q2 3 1 7Z" fill="#2c5240"/></g>');

  const hotspots=[
    ['study','书斋',542,407,'卷案、册子与挂轴。'],
    ['bedroom','寝所',745,331,'席上铺衾，窗格留着天光。'],
    ['robata','炉端',514,290,'板间中央挖着地炉，天冷时在这里烤火。'],
    ['veranda','廊下',558,513,'茶具与赠物留在廊下。'],
    ['plum','白梅',679,492,'直义会在花开时把案移近。'],
    // 天意所贈之梅 (Claude): the young plum given on 直義's birthday, west of the study (tenni-ume.js draws it)
    ['tenni-ume','天意所贈之梅',441,388,'直义生辰时天意所赠，种在书斋窗外。『不求岁岁花开，但愿岁岁有人赏花。』'],
    ['pines','松径',906,372,'林梢有鸟声，山路在此转弯。'],
    ['stream','溪边',997,564,'水声绕过露在岸边的圆石。'],
    ['shrine','小佛堂',1057,244,'山径尽头的一间小佛堂。'],
    ['kakei','懸樋',1212,278,'竹樋从林间引来山水，一滴一滴落进石钵；旁边是供佛的閼伽棚。'],
    ['road','山下道',1189,739,'山道向下，离开庭院。']
  ];
  const gardenLayer=map.querySelector('#mountainGarden'), actors=map.querySelector('#mountainCast');
  const hit=map.querySelector('#mountainTargets');
  let formed=false,stamp='',selected='',castData={},indoor='';
  let view=M.camera(0,0,M.W,M.H);
  // 展巻 (Claude): on a phone the print is shown taller than it is wide-cropped, so it is read like an opened handscroll —
  // the full view is a window about two-thirds of the print wide, opening on the house, and a finger slides along it.
  const narrow=matchMedia('(max-width:560px)');
  const ratio=()=>narrow.matches?.92:M.H/M.W;          // the frame's height / width (emaki.css matches it)
  const fullW=()=>narrow.matches?Math.round(M.H/ratio()):M.W;
  const OPEN_AT=640;                                   // the house
  const status=document.createElement('div');
  status.className='mountain-context';
  status.hidden=true;
  status.setAttribute('aria-live','polite');
  wrap.append(status);

  function setView(next){
    view=M.camera(next.x,next.y,next.w,next.h);
    map.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
  }
  function zoom(fraction,at=[.5,.5]){
    const w=Math.max(326,Math.min(fullW(),view.w*fraction)),h=w*ratio();
    setView({x:view.x+(view.w-w)*at[0],y:view.y+(view.h-h)*at[1],w,h});
  }
  const roomsWithCloseups=new Set(['study','bedroom','veranda','robata','shrine','stream','pines','kakei']);
  const backBar=document.createElement('div');
  backBar.className='mountain-return';
  backBar.hidden=true;
  const backButton=document.createElement('button');
  backButton.type='button';
  backButton.textContent='返回山居全图';
  const roomLabel=document.createElement('span');
  backBar.append(backButton,roomLabel,D.toggleButton());
  oldStage.before(backBar);
  let roomEntry=null;
  function closeRoom(){
    if(!indoor)return;
    indoor='';
    document.body.classList.remove('mountain-indoor');
    wrap.hidden=false;
    backBar.hidden=true;
    oldStage.setAttribute('aria-hidden','true');
    window.SanjoPresentation.openScene('');
    roomEntry?.focus();
  }
  function openRoom(id,entry){
    if(!roomsWithCloseups.has(id))return;
    indoor=id;
    roomEntry=entry;
    document.body.classList.add('mountain-indoor');
    wrap.hidden=true;
    backBar.hidden=false;
    oldStage.removeAttribute('aria-hidden');
    roomLabel.textContent=M.sites[id].label;
    window.SanjoPresentation.openScene(id,{follow:true});
    if(entry)backButton.focus();
  }
  backButton.addEventListener('click',closeRoom);
  function describe(id){
    const location=hotspots.find(x=>x[0]===id);
    const actor=castData[id];
    const name=location?.[1]||actor?.who;
    if(!name)return;
    const line=document.createElement('span');
    line.textContent=name+' · '+(actor?actionLine(actor):location[4]);
    status.replaceChildren(line);
    status.hidden=false;
    if(roomsWithCloseups.has(id)){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=id==='veranda'||id==='stream'||id==='pines'||id==='kakei'?'到'+location[1]+'近看':'进入'+location[1];
      b.onclick=()=>openRoom(id,b);
      status.append(b);
    }
    if(id==='veranda'){
      for(const [kind,label] of [['paper','留纸笺'],['flowers','留花枝']]){
        const gift=document.querySelector('#gardenGifts button[data-kind="'+kind+'"]');
        const b=document.createElement('button');b.type='button';b.textContent=label;
        b.disabled=!gift||gift.disabled;
        b.addEventListener('click',()=>{
          if(!gift || gift.disabled)return;
          gift.click();
          const msg=document.querySelector('#gardenGifts p')?.textContent;
          if(msg)line.textContent=msg;
        });
        status.append(b);
      }
    }
    if(id==='study'){
      const b=document.createElement('button');b.type='button';b.textContent='翻看手记';
      b.onclick=()=>{
        const cupboard=document.getElementById('gardenCollection'),journal=document.getElementById('cultureJournal');
        if(cupboard)cupboard.open=true;
        if(journal){journal.open=true;journal.scrollIntoView({block:'nearest'});}
      };
      status.append(b);
    }
  }
  function actionLine(actor){return (M.sites[actor.zone]?.label||'')+' · '+actor.action;}
  const center=(x,y,w=620)=>setView({x:x-w/2,y:y-w*ratio()/2,w,h:w*ratio()});
  function focus(id,x,y){
    selected=id;
    center(x,y);
    for(const el of roofs.children)el.classList.toggle('is-open',el.dataset.cover===id||el.dataset.cover===castData[id]?.zone);
    describe(id);
  }
  function reset(){
    selected='';
    const w=fullW();
    setView({x:narrow.matches?OPEN_AT-w/2:0,y:0,w,h:w*ratio()});
    for(const el of roofs.children)el.classList.remove('is-open');
    status.hidden=true;
  }

  reset();
  narrow.addEventListener?.('change',()=>{if(!selected)reset();});

  const toolbar=document.createElement('nav');
  toolbar.className='mountain-zoom';
  const control=(label,content,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=content;b.title=label;
    b.setAttribute('aria-label',label);b.addEventListener('click',fn);toolbar.append(b);return b;
  };
  toolbar.append(D.toggleButton());
  control('缩小','−',()=>zoom(1.26));control('放大','+',()=>zoom(.8));control('山居全图','全景',reset);
  control('纯观赏','◫',()=>{document.body.classList.toggle('map-watch');status.hidden=true;});
  wrap.append(toolbar);

  function target(host,id,label,x,y,r){
    const c=svg('circle',{cx:x,cy:y,r,role:'button',tabindex:'0','aria-label':label,class:'mountain-target'});
    c.addEventListener('click',()=>{if(!moved)focus(id,Number(c.getAttribute('cx')),Number(c.getAttribute('cy')));});
    c.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();focus(id,Number(c.getAttribute('cx')),Number(c.getAttribute('cy')));}
    });
    host.append(c);
    return c;
  }
  for(const [id,name,x,y] of hotspots)target(hit,id,name,x,y,id==='plum'?29:id==='tenni-ume'?24:36);

  const points=new Map();
  let moved=false,initial=null;
  function pointerPoint(e){return {x:e.clientX,y:e.clientY};}
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    points.set(e.pointerId,pointerPoint(e));
    moved=false;
    initial={...view,points:[...points.values()]};
  });
  map.addEventListener('pointermove',e=>{
    if(!points.has(e.pointerId)||!initial)return;
    points.set(e.pointerId,pointerPoint(e));
    const now=[...points.values()], old=initial.points, box=map.getBoundingClientRect();
    if(!box.width||!box.height)return;
    if(old.length===2 && now.length===2){
      const length=(p)=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
      const w=Math.max(326,Math.min(fullW(),initial.w*length(old)/Math.max(1,length(now))));
      const h=w*ratio();
      const cx=(old[0].x+old[1].x)/2,cy=(old[0].y+old[1].y)/2;
      const fx=(cx-box.left)/box.width,fy=(cy-box.top)/box.height;
      const dx=(now[0].x+now[1].x)/2-cx,dy=(now[0].y+now[1].y)/2-cy;
      setView({x:initial.x+(initial.w-w)*fx-dx*w/box.width,y:initial.y+(initial.h-h)*fy-dy*h/box.height,w,h});
      moved=true;
    }else if(now.length===1 && old.length===1){
      const dx=now[0].x-old[0].x,dy=now[0].y-old[0].y;
      if(Math.hypot(dx,dy)<5&&!moved)return;
      if(!map.hasPointerCapture(e.pointerId))map.setPointerCapture(e.pointerId);
      moved=true;
      setView({x:initial.x-dx*initial.w/box.width,y:initial.y-dy*initial.h/box.height,w:initial.w,h:initial.h});
    }
  });
  function release(e){
    points.delete(e.pointerId);
    initial=points.size?{...view,points:[...points.values()]}:null;
    if(!points.size)setTimeout(()=>{moved=false;},0);
  }
  map.addEventListener('pointerup',release);
  map.addEventListener('pointercancel',release);
  map.addEventListener('pointerleave',e=>{if(!map.hasPointerCapture(e.pointerId))release(e);});
  map.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey&&view.w>=fullW())return;
    e.preventDefault();
    const rect=map.getBoundingClientRect();
    zoom(e.deltaY>0?1.13:.885,[(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]);
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(indoor){closeRoom();return;}
      if(document.body.classList.contains('map-watch'))document.body.classList.remove('map-watch');
      else reset();
    }
  });

  const figures={}, variants={}, reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function portrait(p){
    const look=SanjoWardrobe.current(s.livingHistory,garden());
    const palette=p.id==='bro'?look.palette:['#554f4a','#867454'];
    const seated=['sit','read','write','paint','tea','sleep'].includes(p.pose);
    const head=seated?-45:-57;
    const hem=seated?13:10;
    const mantle='<path d="M-10 '+(head+9)+'q11-7 22 2Q19-24 '+hem+' 0q-13 4-28 0q3-22 5-32Z" fill="'+palette[0]+'" stroke="#493e33" stroke-width="1.6"/>'+
      '<path d="M-8 '+(head+12)+'q11 7 16 28m-21 9q12 2 25 0" fill="none" stroke="'+palette[1]+'" stroke-width="2.2"/>';
    const face='<path d="M-9 '+(head-9)+'q8-8 17 0l-1 10q-6 7-13 2Z" fill="#e6c49a" stroke="#4d4034" stroke-width="1.4"/>'+
      '<path d="M-4 '+(head-2)+'h3m4 1h2" stroke="#755847" stroke-width="1.05"/>';
    const hair=p.id==='bro'?look.v[1]?'<g transform="translate(0 '+head+')" fill="#383b35" stroke="#33372f" stroke-width="1.2" stroke-linejoin="round">'+(look.v[1]===1?
      // 揉烏帽子: low and round, the tip fallen behind
      '<path d="M-10 -5Q-11 -20 -1 -22Q9 -22 10 -4Q0 -8 -10 -5Z"/><path d="M0 -21q11-6 14 4l-3 2q-3-5-9-4Z"/>':
      // 夜帽: pushed back off the brow, loose strands at the temple
      '<path d="M-6 -5Q-7 -15 2 -16Q11 -16 10 -3Q2 -7 -6 -5Z"/><path d="M8 -13q7 3 5 12l-3-1Z"/><path d="M-10 -4q0-3 4-2M9 -3q1 4 0 7" fill="none" stroke-width=".9"/>')+'</g>':'<path d="M-10 '+(head-6)+'l-1-11l9-7l8 2l4 14l-12-1Z" fill="#383b35" stroke="#33372f" stroke-width="1.2"/>':
      '<path d="M-9 '+(head-8)+'q6-9 15-3l3 5q-13-3-18 1Z" fill="#b3b09b"/>';
    const props={
      read:'<path d="M-13-23q7-3 13 2q6-5 13-1l-2 7q-7-2-11 2q-7-3-11-2Z" fill="#eddeb7" stroke="#76664d"/>',
      write:'<path d="M-12-14h24l3 8h-26Z" fill="#e7d4a9"/><path d="M2-10l7-14" stroke="#413b2f" stroke-width="2"/>',
      paint:'<path d="M-14-18h26l4 10h-27Z" fill="#e7d4a9" stroke="#876f54"/><path d="M-2-12l10-15" stroke="#534538" stroke-width="2"/>',
      tea:'<path d="M0-34h12l-2 7H2Z" fill="#ede1bd" stroke="#8b7455"/>',
      flowers:'<path d="M0-17q9-6 14-17m-2 2l8-2" fill="none" stroke="#667a55" stroke-width="2"/>',
      gather:'<path d="M5-16q4-4 9 0v3H4Z" fill="#879082" stroke="#59634f"/>'
    };
    if(p.pose==='sleep')return '<ellipse cx="1" cy="-10" rx="22" ry="12" fill="'+palette[0]+'" stroke="#6d5848"/><ellipse cx="-17" cy="-16" rx="7" ry="5" fill="#dec39d"/>';
    const feet=seated?'':'<g fill="#e3cfab" stroke="#655641" stroke-width="1.7">'+
      '<path data-foot="left" d="M-10-8l-4 9l7 2l4-10Z"/><path data-foot="right" d="M6-8l4 10l8-2l-7-9Z"/></g>';
    return feet+mantle+face+hair+(props[p.pose]||'');
  }
  function drawPose(a,p,pose){
    const detail=D.on&&pose==='sit'?({'午睡':'doze','晾书':'air','用朝膳':'eat','用夕膳':'eat','焚香':'pray'}[p.action]||pose):pose;
    const key=detail+':'+D.on+':'+p.zone+':'+pose+':'+(p.id==='bro'?SanjoWardrobe.current(s.livingHistory,garden()).key:'')+':'+(variants[p.id]?.version||0);
    if(a.key===key)return;
    a.key=key;
    const set=variants[p.id]?.poses?.[pose];
    a.art.replaceChildren();
    if(D.on){
      const action=p.zone==='shrine'&&detail==='sit'?'pray':detail;
      const dir=pose==='walk'||p.id==='tada'?1:-1;
      a.art.innerHTML='<g transform="scale(.37)">'+D.person(p.id,action,SanjoWardrobe.current(s.livingHistory,garden()),dir)+'</g>';
    }else if(set)for(const asset of set)
      a.art.append(svg('image',{href:asset.src,x:asset.x,y:asset.y,width:asset.w,height:asset.h}));
    else a.art.innerHTML=portrait({...p,pose});
  }
  function pointActor(a,point){
    const [x,y]=point;
    a.point=point;
    a.n.setAttribute('transform','translate('+x+' '+y+')');
    a.tap.setAttribute('cx',x);
    a.tap.setAttribute('cy',y-24);
  }
  function standActor(a,p){
    a.frame=0;
    pointActor(a,p.foot);
    drawPose(a,p,p.pose);
    a.art.removeAttribute('transform');
    for(const foot of a.art.querySelectorAll('[data-foot]'))foot.removeAttribute('transform');
    a.n.dataset.pose=p.pose;
    a.tap.setAttribute('aria-label',p.who+' · '+p.action);
  }
  function walkActor(a,p,segments){
    const length=segments.at(-1).end;
    const ms=Math.max(500,Math.min(6200,length*11));
    let begin;
    drawPose(a,p,'walk');
    a.n.dataset.pose='walk';
    a.tap.setAttribute('aria-label',p.who+' · 正沿路走');
    function step(now){
      begin??=now;
      if(now-begin>=ms || reduce.matches || document.hidden){standActor(a,a.latest);return;}
      const {point,facing}=M.sample(segments,length*(now-begin)/ms);
      pointActor(a,point);
      const stride=Math.sin((now-begin)/72);
      a.art.setAttribute('transform','translate(0 '+(-Math.abs(stride)*2)+') scale('+facing+' 1)');
      for(const foot of a.art.querySelectorAll('[data-foot]')){
        const lead=foot.dataset.foot==='left'?stride:-stride;
        foot.setAttribute('transform','translate('+(lead*3)+' '+(-Math.max(0,lead)*3)+')');
      }
      a.frame=requestAnimationFrame(step);
    }
    a.frame=requestAnimationFrame(step);
  }
  function frameActor(p){
    let a=figures[p.id];
    if(!a){
      const n=svg('g',{'data-resident':p.id});
      const art=svg('g');
      n.append(art);actors.append(n);
      const tap=target(hit,p.id,p.who,p.foot[0],p.foot[1]-22,18);
      const poke=()=>{if(!moved)window.SanjoChat?.poke(p.who==='尊氏'?'尊氏':'直義');};
      tap.addEventListener('click',poke);
      tap.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')poke();});
      a=figures[p.id]={n,art,tap,frame:0};
      standActor(a,p);
    }
    const prev=a.latest;
    a.latest=p;
    if(prev && (prev.foot[0]!==p.foot[0]||prev.foot[1]!==p.foot[1])){
      cancelAnimationFrame(a.frame);
      const route=M.travel(prev.zone,p.zone,a.point,p.foot);
      if(route.length && !reduce.matches && !document.hidden)walkActor(a,p,route);
      else standActor(a,p);
    }else if(!a.frame)standActor(a,p);
    else drawPose(a,p,'walk');
  }

  const cat=svg('g',{'aria-hidden':'true'});
  cat.innerHTML='<path d="M-6 0q-11 5-9-3m6 4q-5-9 1-12l-1-4l4 2l4-3l1 4q11-1 10 9q-4 6-16 4Z" fill="#edddba" stroke="#5e4e3c" stroke-width="1.1"/><path d="M2-8q7-3 9 4l-5 2Z" fill="#674f43"/><path d="M-8-4q4 2 7-1" fill="none" stroke="#a6503a"/>';
  const inkCat=cat.innerHTML;
  actors.append(cat);
  const catHit=target(hit,'cat','猫',614,506,14);
  function landscape(s,g){
    const c=s.livingHistory?.culture,m=s.metaLife;
    const dusk=map.querySelector('#mountainLight');
    const dark=Math.min(.54,Math.max(0,(-g.sun.alt-1)/22));
    dusk.setAttribute('opacity',String(dark));
    dusk.setAttribute('fill',g.period==='night'?'#2b4055':'#a2644c');
    const key=[c?.plum?.stage,g.weather.kind,g.season?.name,g.period,m?.gifts?.length,m?.current?.effect,m?.current?.until>Date.now()].join(':');
    if(key===stamp)return;
    stamp=key;
    map.querySelector('#blueHills').innerHTML=SanjoHills.paint(g);
    const flowers=c?.plum?.stage==='bloom' || c?.plum?.stage==='fall';
    const branch='<path d="M680 503q-5-24 2-49m-1 23-20-18m19 25 19-25m-17 9 14-21m-31 16-12-5" fill="none" stroke="#6a5543" stroke-width="3.5" stroke-linecap="round"/>';
    const petals=flowers?[[682,453],[659,461],[698,456],[700,443],[672,471],[657,455],[685,467]].map(([x,y])=>
      '<path d="M'+x+' '+y+'q-8-7-9 0q-5 5 2 6q5 7 8 0q8-1 4-6q-2-5-5 0Z" fill="#f2e5c7" stroke="#ab987b" stroke-width=".75"/>').join(''):
      '<path d="M648 458q8-7 15 4q-7 2-15-4m39 2q8-9 17-3q-8 9-17 3" fill="#83946b"/>';
    const gift=m?.gifts?.some(x=>!x.returned);
    const late=g.period==='night';
    const littleLight=late?'<path d="M601 483l16-9v5l-16 10Zm130-124l12-6v6l-12 7Z" fill="#ecc38a" opacity=".78"/>':'';
    const autumn=g.season?.name==='秋'?
      '<path d="M375 512q4-18 17-21q3-15 16-17q14 3 18 15q14 4 18 13q-17 9-31 6q-19 12-38 4m576-215q1-12 14-15q7-13 23-6l10 7q10 2 11 11q-13 11-31 8q-16 6-27-5" fill="#a66b49" stroke="#75543f" stroke-width="1.4"/>':'';
    const summer=g.season?.name==='夏'?
      '<path d="M291 599q67 7 124-14m-154 38q57 5 134-20m462-193q24-15 46-38" fill="none" stroke="#688164" stroke-width="4" opacity=".53"/>':'';
    const guest=m?.current?.effect==='third-bowl'&&m.current.until>Date.now();
    gardenLayer.innerHTML=autumn+summer+branch+petals+littleLight+(gift?'<path d="M586 504l12-6l11 5l-13 8Z" fill="#f1e0b4" stroke="#8b714c"/>':'')+
      (guest?'<ellipse cx="590" cy="495" rx="6" ry="3" fill="#ded1a6" stroke="#766746"/>':'');
    if(g.weather.kind==='snow')gardenLayer.insertAdjacentHTML('beforeend',
      '<path d="M349 552q90 22 180-26l22-10q-83 47-194 41m458 4q38-2 63-18m232 96q16 36 37 49" fill="none" stroke="#eee7d2" stroke-width="6" opacity=".86"/>');
  }
  castData.cat={who:'猫',zone:'veranda',action:'歇息'};
  let selectedActivity='';
  function render(){
    const g=garden();
    const cast=M.cast(s,g);
    for(const p of cast){castData[p.id]=p;frameActor(p);}
    const company=window.SanjoCompanionship.current(s,g);
    const lap=SanjoLife.moment(s,Date.now())?.lap;
    const c=lap?{scene:'shrine',action:'sleep'}:s.livingHistory?.garden?.cat;
    const zone=company?.sleep?.cat?'bedroom':M.sites[c?.scene] ? c.scene:'veranda';
    const [x,y]=M.sites[zone].at;
    const offset=lap?-16:company?.sleep?.near&&company.sleep.cat?2:c?.action==='pounce'?30:22;
    const catY=y+(company?.sleep?.near&&company.sleep.cat?14:23);
    const catKey=D.on+':'+c?.action;
    if(cat.dataset.style!==catKey){
      cat.dataset.style=catKey;
      cat.innerHTML=D.on?'<g transform="scale(.35)">'+D.cat(c?.action||'sleep')+'</g>':inkCat;
    }
    cat.setAttribute('transform','translate('+(x+offset)+' '+catY+')'+(c?.action==='stretch'?' scale(1.18 .9)':''));
    catHit.setAttribute('cx',x+offset);catHit.setAttribute('cy',catY-5);
    catHit.style.display=s.away?.cat?'none':'';
    cat.style.display=s.away?.cat?'none':'';
    castData.cat={who:'猫',zone,action:({watch:'伏着观察',near:'挨人坐下',stretch:'伸懒腰',pounce:'扑向落叶'})[c?.action]||'睡着了'};
    landscape(s,g);
    const subject=castData[selected];
    if(subject && !status.hidden){
      const activity=subject.who+' · '+(figures[selected]?.frame?'正沿山路前往'+M.sites[subject.zone].label:actionLine(subject));
      if(activity!==selectedActivity){selectedActivity=activity;status.firstChild.textContent=activity;}
    }
    const outdoor=cast.some(p=>p.zone==='veranda');
    const eave=roofs.querySelector('.veranda-eave');
    eave?.classList.toggle('has-company',outdoor && selected!=='veranda');
    if(!formed){
      formed=true;
      document.body.classList.add('mountain-ready');
      oldStage.classList.add('mountain-legacy');
      oldStage.setAttribute('aria-hidden','true');
    }
  }
  const previous=paint;
  window.SanjoMountain={
    indoor:()=>indoor,
    register(id,poses){
      if(!['bro','tada'].includes(id)||!poses||typeof poses!=='object')return false;
      const safe={};
      for(const [pose,items] of Object.entries(poses)){
        if(!Array.isArray(items))continue;
        const valid=items.filter(a=>a && typeof a.src==='string' && /^assets\/[\w./-]+\.(png|webp|svg)$/i.test(a.src) &&
          !a.src.split('/').includes('..') && [a.x,a.y,a.w,a.h].every(Number.isFinite));
        if(valid.length)safe[pose]=valid;
      }
      variants[id]={poses:safe,version:(variants[id]?.version||0)+1};
      render();return true;
    }
  };
  paint=function(){previous();render();};
  window.addEventListener('load',()=>setTimeout(()=>{
    const g=garden(),rest=window.SanjoCompanionship.current(s,g)?.sleep;
    if(g.period==='dawn' && rest?.near && rest.cat && !selected && !indoor &&
        !document.body.classList.contains('map-watch')){
      focus('bedroom',...M.sites.bedroom.at);
      openRoom('bedroom',null);
    }
  },700),{once:true});
  render();
})();
