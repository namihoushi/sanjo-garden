// Alternate SVG actors. Only the viewing preference persists, outside the save.
(() => {
  const pref='sanjo-dango';
  let enabled=false;
  try{enabled=localStorage.getItem(pref)==='1'}catch{}
  const buttons=[];
  function toggleButton(){
    const b=document.createElement('button');
    b.type='button';
    function update(){
      b.textContent=enabled?'换绘卷':'换团子';
      b.title=enabled?'切换为绘卷人物':'切换为团子人物';
    }
    update();buttons.push(update);
    b.onclick=()=>{
      enabled=!enabled;
      try{localStorage.setItem(pref,enabled?'1':'0')}catch{}
      buttons.forEach(f=>f());
      paint();
    };
    return b;
  }
  const style=document.createElement('style');
  style.textContent=`
  .mountain-zoom,.mountain-return{flex-wrap:wrap}
  @media(prefers-reduced-motion:no-preference){
    .dg-breath{animation:dg-rise 3.7s ease-in-out infinite alternate}
    .dg-nod{animation:dg-nod 3s ease-in-out infinite alternate;transform-origin:0 -84px}
    .dg-tea{animation:dg-sip 5s ease-in-out infinite}
    .dg-pen{animation:dg-stroke 2.6s ease-in-out infinite}
    .dg-paw{animation:dg-stroke 1.8s ease-in-out infinite alternate}
    .dg-blink{transform-box:fill-box;transform-origin:center;animation:dg-blink 5.1s infinite}
    .dg-step{animation:dg-step .65s ease-in-out infinite alternate}
    .dg-step.reverse{animation-direction:alternate-reverse}
  }
  @keyframes dg-rise{to{transform:translateY(-2px)}}
  @keyframes dg-nod{to{transform:rotate(10deg)}}
  @keyframes dg-sip{35%,55%{transform:translate(4px,-34px) rotate(-6deg)}}
  @keyframes dg-stroke{25%{transform:translate(4px,4px)}55%{transform:translate(-5px,6px)}80%{transform:translate(-8px,-3px)}}
  @keyframes dg-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
  @keyframes dg-step{from{transform:translate(-9px,0)}to{transform:translate(9px,-7px)}}`;
  document.head.append(style);
  const skin='#ffdbaf',white='#fff4d4',ink='#402d2a';
  const path=(d,f='none',w=2)=>`<path d="${d}" fill="${f}" stroke-width="${w}"/>`;
  const oval=(x,y,rx,ry,c,w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke-width="${w}"/>`;
  const group=(a,body)=>'<g '+a+'>'+body+'</g>';
  const wrap=(body,t='')=>group(`class="dango" transform="${t}" stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`,body);
  // Faces taken from the original inkstone paper doll in the wardrobe.
  const bro='<path d="M391 146C381 92 446 58 514 75Q614 76 577 194L602 217Q572 216 562 199L582 226Q549 222 533 202L399 169Z" fill="#322936" stroke="#402d2a" stroke-width="4"/><path d="M398 120Q418 71 506 96Q535 101 549 157Q567 133 575 158Q577 185 550 184C539 231 459 258 420 223Q376 192 398 120" fill="#ffdbaf" stroke="#402d2a" stroke-width="4"/><path d="M393 138Q414 86 477 108Q522 98 546 165L557 142L533 93L425 85Z" fill="#372e36" stroke="#402d2a" stroke-width="0"/><path d="M387 131Q378 100 394 75L430 12Q469 3 532 31L537 77L511 73L538 104Q467 74 387 131Z" fill="#2e2a35" stroke="#402d2a" stroke-width="4"/><path d="M400 80L432 17L514 32L445 44Z" fill="#4e4550" stroke="#402d2a" stroke-width="0"/><path d="M386 113Q450 70 526 94M442 44L452 85" fill="none" stroke="#847078" stroke-width="2"/><path d="M397 145Q414 126 431 137Q417 132 397 145M464 133Q484 108 511 133Q481 119 464 133" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><path d="M399 162Q415 144 431 163Q414 153 399 162M460 158Q479 133 507 148Q485 145 460 158" fill="#402d2a" stroke="#402d2a" stroke-width="3"/><ellipse cx="412" cy="173" rx="13" ry="7" fill="#f29671" stroke="#402d2a" stroke-width="0"/><ellipse cx="502" cy="163" rx="19" ry="9" fill="#f29671" stroke="#402d2a" stroke-width="0"/><path d="M419 191Q444 200 474 179Q455 226 419 191" fill="#993932" stroke="#402d2a" stroke-width="3"/><path d="M426 194Q447 199 466 186" fill="none" stroke="#fff6db" stroke-width="5"/><path d="M411 188Q425 179 441 182Q454 173 477 175Q456 176 442 185Q427 182 411 188Z M442 228L448 237L452 231L458 238L470 222Q453 230 442 228" fill="#402d2a" stroke="#402d2a" stroke-width="2"/>';
  const tada='<path d="M210 192C166 44 409 28 401 193C402 232 353 266 317 266Q251 262 227 226C193 232 184 184 210 192Z" fill="#ffe0bb" stroke="#402d2a" stroke-width="4"/><path d="M221 138Q264 62 350 106Q281 86 221 138" fill="#fff0d2" stroke="#402d2a" stroke-width="0"/><path d="M207 204L218 212M338 201l4 6 -4 1" fill="none" stroke="#c98462" stroke-width="2"/><ellipse cx="267" cy="211" rx="16" ry="7" fill="#f6ab87" stroke="#402d2a" stroke-width="0"/><ellipse cx="375" cy="203" rx="13" ry="7" fill="#f6ab87" stroke="#402d2a" stroke-width="0"/><path d="M245 156Q248 150 260 154L307 167Q274 164 245 156M353 155Q384 136 392 144Q377 146 353 155" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><path d="M265 182q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="295" cy="190" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="297" cy="188" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M349 173q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="379" cy="181" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="381" cy="179" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M317 231Q336 231 346 225" fill="none" stroke="#402d2a" stroke-width="3"/>';
  const hat='<path d="M387 131Q378 100 394 75L430 12Q469 3 532 31L537 77L511 73L538 104Q467 74 387 131Z" fill="#2e2a35" stroke="#402d2a" stroke-width="4"/><path d="M400 80L432 17L514 32L445 44Z" fill="#4e4550" stroke="#402d2a" stroke-width="0"/><path d="M386 113Q450 70 526 94M442 44L452 85" fill="none" stroke="#847078" stroke-width="2"/>';
  const broEyes='<path d="M399 162Q415 144 431 163Q414 153 399 162M460 158Q479 133 507 148Q485 145 460 158" fill="#402d2a" stroke="#402d2a" stroke-width="3"/>';
  const tadaEyes='<path d="M265 182q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="295" cy="190" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="297" cy="188" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M349 173q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="379" cy="181" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="381" cy="179" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/>';
  const smile='<path d="M419 191Q444 200 474 179Q455 226 419 191" fill="#993932" stroke="#402d2a" stroke-width="3"/><path d="M426 194Q447 199 466 186" fill="none" stroke="#fff6db" stroke-width="5"/>';
  function head(b,h,closed,quiet,amused=false){
    let face=b?bro:tada;
    if(b&&h)face=face.replace(hat,group('transform="translate(477 116) scale(3.95 2.45) translate(-467 -248)"',SanjoWardrobe.cap(h)));
    if(closed)face=face.replace(b?broEyes:tadaEyes,b?path('M399 160q14 12 30 0M461 155q22 12 44 -4','none',4):path('M268 183q17 12 34 0M355 175q14 10 30 -3','none',4));
    else face=face.replace(b?broEyes:tadaEyes,group('class="dg-blink"',b?broEyes:tadaEyes));
    if(b&&(quiet||closed))face=face.replace(smile,path('M430 197q12 3 23 -2','none',3));
    if(amused&&!closed&&!quiet){
      if(b)face=face.replace(broEyes,path('M399 161q14 15 30 0M460 155q22 15 44 -3','none',4));
      else face=face.replace(tadaEyes,path('M267 182q17 13 35 0M350 174q16 11 35 -2','none',4))
        .replace('M317 231Q336 231 346 225','M314 227Q334 246 350 222');
    }
    return group('transform="scale(.49) translate('+(b?'-482 -230':'-305 -264')+')"',face);
  }
  function cat(pose,tucked=false,ear=0){
    const shut=pose==='sleep';
    const turn=(pose==='watch'||pose==='near')?ear:0;
    return wrap(group('class="dg-breath"',
      path(shut&&tucked?'M18 -9Q45 0 46 -19Q45 -28 29 -23':'M18 -9Q58 -5 42 -39Q37 -45 34 -38Q41 -20 20 -23','#bd7646')+
      oval(5,-18,34,18,'#fffaeb')+oval(16,-26,12,9,'#db8743',0)+
      path(turn===-1?'M-39 -21L-47 -42L-27 -35L-10 -36L2 -46L1 -24C8 2 -46 2 -39 -21':turn===1?'M-39 -21L-41 -46L-27 -35L-10 -36L8 -42L1 -24C8 2 -46 2 -39 -21':'M-39 -21L-41 -46L-27 -35L-10 -36L2 -46L1 -24C8 2 -46 2 -39 -21','#fff8e5')+
      path(turn===-1?'M-44 -38L-23 -33L-35 -24Z':'M-38 -41L-23 -33L-35 -24Z','#d78336',0)+
      (shut?path('M-33 -21q4 4 8 0M-16 -21q4 4 8 0'):oval(-29,-21,2,3,ink)+oval(-12,-21,2,3,ink))+
      path('M-23 -16l3 2 3 -2')+
      (pose==='stretch'?group('data-cat-stretch=""',
        path('M-17 -9Q-32 -5 -49 -8Q-57 -9 -58 -4Q-58 0 -49 1L-24 0Z','#eadbc0',1.5)+
        path('M-22 -15Q-37 -9 -54 -12Q-63 -13 -63 -7Q-63 -3 -54 -3L-25 -4Z','#fffaeb',1.5)+
        path('M-58 -7l3 2m3 -2 3 2','none',1)):'')+
      (pose==='paw'?group('data-cat-paw="" class="dg-paw"',
        path('M-14 -8Q-30 -9 -46 -19Q-54 -21 -55 -15Q-51 -6 -22 0Z','#fffaeb',1.5)):'')
      ),'scale(1.16)');
  }
  function person(id,pose,look,dir=1,moment='',outdoor=false,amused=false,catWatch=false,sketchView='',sketchSubject='',studyCatSide=0,gardenNod=false,peerLook=0,studyBookShow=false,studyPaintShow='',studyReadingPause=false,studyCatOffer=false,studyBrushRest=false,studyWindowLook=0,studyReadingAdjust=false,hearthLook=false,hearthCatSide=0,hush=false,pathLook=0,shrineBeads=false,akaBucket=null){
    const b=id==='bro', [cloth,shade]=b?look.palette:['#40424e','#272936'];
    const [,h,motif,,token]=look.v;
    const standing=outdoor||['walk','stand','gather'].includes(pose),walk=pose==='walk';
    const rest=['sleep','doze','recline'].includes(pose),pray=pose==='pray';
    const pen=['write','paint'].includes(pose),book=['read','air'].includes(pose);
    const reach=['offer','gather','pet','play','sleeve','flowers'].includes(pose);
    const drink=['tea','eat'].includes(pose);
    const hand=(x,y)=>oval(x,y,8,6,skin);
    let feet='';
    if(standing)for(const i of [-1,1])feet+=group('class="'+(walk?'dg-step':'')+(i<0?' reverse':'')+'"',
      oval(i*18,-6,13,6,white)+path('M'+(i*18-11)+' -36v26h23v-26Z',shade));
    let body=path('M-57 -8Q-54 -81 -18 -86H19Q54 -80 59 -10Q55 1 0 0Q-47 2 -57 -8Z',cloth,2.7)+
      path('M-54 -9Q-6 -27 43 -11L18 -9L37 -6Q-19 2 -54 -9',shade,0)+
      path('M-22 -85L0 -48L22 -85Z',white)+path('M-12 -86L2 -66L13 -86',skin);
    if(!b)body+=path('M20 -83Q4 -55 -32 -32L-13 -17Q23 -38 40 -67Z','#a18a72')+
      path('M30 -76Q17 -51 -25 -25M7 -64L23 -48M-13 -47L3 -31','none',1.3);
    else{
      body+=`<path d="M0 -52Q-26 -71 -22 -51Q-19 -44 0 -52Q19 -72 22 -54Q22 -45 0 -52L-8 -25M0 -52L8 -25" stroke="${look.trim}" stroke-width="3" fill="none"/>`;
      if(motif!==5)body+=group('transform="translate(-33 -61)" stroke="'+white+'" fill="none"',path(['M-6 -2h12M-6 2h12','M0 0C-16 -3 1 -15 0 0C5 -15 16 1 0 0C13 10 -6 14 0 0','M-7 3Q0 -10 7 3M-4 4Q0 -4 4 4','M-6 0L0 -6L6 0L0 6Z','M-4 0h1M0 3h1M4 -4h1'][motif]));
      if(token===2)body+=path('M12 -61l-7 -5 6 1 2 -9 3 8 7 -4 -4 8Z','#ed802b',1);
    }
    const sleeve=path('M-40 -52Q-70 -16 -38 -13L-10 -18L-14 -36Q-32 -30 -26 -46',cloth);
    body+=sleeve+path('M41 -50Q66 -19 35 -13L10 -17L15 -36Q32 -30 28 -47',cloth);
    if(walk)body+=group('class="dg-step"',path('M-44 -49Q-67 -15 -44 -13L-29 -19L-28 -44',cloth));
    // Keep the book, brush and body in place while glancing at the sleeping cat.
    const deskLook=catWatch&&(pen||book)&&Math.abs(studyCatSide)===1;
    const paintRaised=['show','portrait','hand'].includes(studyPaintShow)&&b&&pose==='paint', paintLook=studyPaintShow==='look'&&!b&&pose==='read';
    // When not looking out the window, appraise the sheet during his own brush rest.
    const paintInspect=b&&pose==='paint'&&studyBrushRest&&!studyWindowLook&&!peerLook&&!paintRaised&&!deskLook;
    const tilt=hearthCatSide?10*hearthCatSide*dir:hearthLook?10*dir:pathLook?pathLook:studyWindowLook?0:paintInspect?12:paintLook?0:peerLook?4*peerLook*dir:gardenNod?12*dir:deskLook?10*studyCatSide*dir:moment==='lean'?12:(catWatch||sketchView)?10*dir:pen||book?6:0;
    const headFacing=(b?-1:1)*(hearthCatSide?hearthCatSide*dir:studyWindowLook?studyWindowLook*dir:peerLook?peerLook*dir:deskLook?studyCatSide*dir:1);
    const face=group(`${pathLook?'data-path-look="" ':''}${hearthLook?'data-hearth-look="" ':''}${studyWindowLook?'data-study-window-look="" ':''}${paintInspect?'data-study-paint-inspect="" ':''}${paintLook?'data-study-paint-look="" ':''}${peerLook?'data-peer-look="" ':''}${catWatch?'data-cat-watch="" ':''}transform="translate(${moment==='lean'?3:0} -80) rotate(${tilt}) scale(${headFacing} 1)"`,head(b,h,rest||pray,pen||book||catWatch||hearthLook||hush||!!pathLook,amused));
    body+=group('class="'+(studyWindowLook||deskLook||paintLook||paintRaised||paintInspect||(peerLook&&(studyBrushRest||studyReadingPause))?'dg-breath':rest||pray||book||pen?'dg-nod':'dg-breath')+'"',face);
    const hatRaised=sketchView==='show'&&sketchSubject==='hat-pair'&&!b&&pose==='read';
    const bookRaised=studyBookShow&&id==='tada'&&pose==='read';
    const bookLowered=studyReadingPause&&!bookRaised&&!paintLook&&id==='tada'&&pose==='read';
    const bookOffer=bookLowered&&deskLook&&studyCatOffer&&dir===1;
    if(!paintRaised&&(book||pen)){
      const sheet=path('M-27 -35Q7 -25 47 -38L54 -10Q17 0 -25 -8Z',white)+path('M-18 -28v13m7 -12v14m7 -13v12m7 -11v13m7 -13v13m7 -13v13','none',1)+hand(-25,-25);
      body+=hatRaised?group('transform="translate(-29 12)"',sheet):bookRaised?group('data-study-book-show="" transform="translate(12 -15)"',sheet+hand(49,-24)):
        bookOffer?group('data-study-cat-offer=""',group('transform="translate(-24 9)"',sheet)+
          path('M31 -51Q49 -30 56 -22L53 -8Q35 -9 25 -32Z',cloth)+hand(56,-10)):
        bookLowered?group('data-study-reading-pause="" transform="translate(0 9)"',
          studyReadingAdjust&&!studyCatOffer&&!deskLook?group('data-study-reading-adjust="" transform="rotate(-6 -25 -25)"',sheet+hand(49,-24)):sheet+hand(49,-24)):sheet;
    }
    if(pose==='paint'&&!paintRaised)body+=oval(5,-22,7,8,'#a94736',0)+path('M-7 -12Q0 -22 16 -15','none',1);
    if(paintRaised)body+=group('data-study-paint-show=""',path('M13 -51Q35 -42 45 -44L50 -28Q24 -19 13 -34',cloth)+path('M18 -65h45v32H18Z',white,1)+(studyPaintShow==='hand'?group('transform="translate(40 -49)"',path(SanjoStudySheets.hand,'none',1)):studyPaintShow==='portrait'?group('transform="translate(40 -49)"',path('M-10 -5Q-15 -15 -3 -15Q8 -15 10 -6L15 -2L10 0Q9 8 2 9L-5 6Q-12 3 -10 -5M3 -6l5 2m-2 1l3 1M8 3l3 0M-5 7Q-16 9 -18 15M2 9Q11 10 16 15M-5 8l6 7 6-4','none',1)):path('M32 -50Q30 -62 40 -62Q50 -62 49 -50Q47 -42 40 -42Q33 -42 32 -50M34 -51q3 3 5 0m3 0q3 3 5 0M38 -46h4M31 -37Q40 -43 50 -37','none',1))+hand(53,-34)+path('M-18 -51L-7 -18','none',3)+hand(-12,-32));
    else if(pen&&studyBrushRest)body+=group('data-study-brush-rest="" transform="translate(0 -12)"',path('M39 -63L24 -18','none',4)+path('M24 -18l-2 6')+hand(35,-36));
    else if(pen)body+=group(deskLook?'data-desk-pen-paused=""':'class="dg-pen"',path('M39 -63L24 -18','none',4)+path('M24 -18l-2 6')+hand(35,-36));
    else if(book&&!hatRaised){if(!bookRaised&&!bookLowered)body+=hand(49,-24);}
    else if(drink)body+=group('class="dg-tea"',path('M-7 -34Q-4 -10 20 -16Q33 -17 33 -34Z',b?'#b8cfbd':'#ae5540')+oval(13,-34,20,4,pose==='tea'?'#9c854c':white)+hand(-7,-27)+hand(32,-27));
    else if(pray&&shrineBeads&&!b)body+=group('data-shrine-beads=""',hand(2,-36)+group('class="sanjo-bead-pinch"',hand(14,-32))+
      group('class="sanjo-bead-loop"',oval(9,-22,8,12,'none',.8)+Array.from({length:12},(_,i)=>oval(9+8*Math.cos(i*Math.PI/6),-22+12*Math.sin(i*Math.PI/6),2,2,'#be9059',1)).join('')));
    else if(pray)body+=group('class="dg-nod"',oval(7,-50,6,14,skin)+oval(16,-50,5,14,skin));
    else if(sketchView==='show')body+=group('data-sketch-view="show"',path('M31 -51Q56 -39 63 -39L62 -20Q30 -13 25 -32',cloth)+hand(64,-33)+path('M47 -63h35v27H47Z','#f4ead0',1)+group('transform="translate(64 -50)"',path(window.SanjoStageModel?.sketchInk(sketchSubject)||'M0 9Q-3 0 2-7M0 3Q-13-7-12-2Q-9 3 0 3M1-1Q13-11 13-5Q11 0 1-1','none',1)));
    else if(pose==='adjust-sleeve')body+=group('data-sleeve-care=""',
      path('M-36 -49Q-25 -26 4 -28L8 -15Q-22 -8 -38 -24Z',cloth)+
      hand(7,-22)+path('M34 -48Q22 -31 10 -30L4 -18Q28 -9 42 -26Z',cloth)+
      path('M10 -30L4 -18',white,2)+hand(5,-25));
    else if(pose==='hearth-warm')body+=group('data-hearth-warm=""',hand(-8,-25)+path('M31 -51Q48 -40 59 -37L56 -22Q32 -21 25 -33Z',cloth)+hand(62,-32));
    else if(akaBucket){
      const y=akaBucket==='raised'?-47:-24;
      body+=group('data-aka-bucket="'+akaBucket+'"',
        path('M31 -51Q45 -43 49 '+(y-5)+'L55 '+(y+6)+'Q31 -13 25 -32',cloth)+
        group('transform="translate(49 '+y+')"',
          path('M-12 12Q-12 0 0 0Q12 0 12 12','none',1.5)+
          path('M-14 12L-10 32Q0 36 10 32L14 12Z','#b39a72')+
          oval(0,12,14,4,'#d8c5a1',1.5)+path('M-12 22Q0 26 12 22M-4 16L-3 33M4 16L3 33','none',1))+hand(49,y));
    }
    else if(reach)body+=group('class="dg-paw"',path('M31 -51Q56 -39 72 -34L69 -16Q30 -13 25 -32',cloth)+hand(74,-29)+(pose==='offer'?oval(78,-39,7,6,'#dc8990'):''));
    else body+=hand(-8,-25)+hand(7,-24);
    if(pray&&!(shrineBeads&&!b)||b&&token===1)for(let i=0;i<9;i++)body+=oval(12+8*Math.cos(i*.7),(pray?-37:-22)+9*Math.sin(i*.7),2,2,'#be9059',1);
    return wrap(feet+group(`transform="translate(0 ${standing?-28:0})"`,body),`scale(${dir} 1)`);
  }
  window.SanjoDango={get on(){return enabled},person,cat,toggleButton,head};
})();
