// Small one-off episodes. The existing object keeps its provenance and room;
// position describes where in the study it is. No state is advanced by viewing.
(function(root){
  'use strict';
  const names=['尊氏','直义'];
  const essays={
    'found-round':['白脉/俯身拾了案脚下一颗石子。翻过来，白脉绕了半匝。原来是我从溪边带回来的那一颗。',null],
    'slide-round':['各守一端/直义腾不出手，我便替他压住那一头。他把另一头推给我看。','卷端/纸一松，兄上的手已到了。连同那颗石头。'],
    'young-scroll':['长卷/小时候同看一卷书，我总想知道后面如何，手先伸了出去。直义便用胳膊压住纸。今日他又压住了。','慢些/幼时兄上展卷极快，我读不及，只好把卷子按住。如今仍须按住。只是这回，他等了我。'],
    'first-brow':['眉间/直义读书，眉间有一道纹。趁他低头，拿余纸勾了几笔。','何事/兄上今日频频看我。问他，只说无事。'],
    'finish-brow':['补一笔/先前画直义，眼睛一直空着。今日见他从卷上抬眼，才知道该怎样落笔。',null],
    'portrait-seen':['眉眼/把小像给直义看，他说眉间那一笔倒像是在审案。纸原是余纸，竟教我画出个三条殿来。','小像/兄上画了我。我只说眉间颇像从前审案时的样子。原来读书也是这副面孔。'],
    'portrait-question':['似处/直义问我，何以只画他低头的时候。我说抬头时怕被他看见。他便笑了。','低头/看了兄上的小像，问何以偏画低头时。他说怕我看见。这样说来，作画之人倒也颇忙。'],
    'portrait-decline':['收纸/本欲把小像给直义看。他正要展卷，我便把纸收回自己案上。','卷首/兄上要给我看一张小画。我正想读书，便请他自行收着。并未见画。'],
    'hat-study':[null,'烏帽子/兄上正在执笔，我便另取余纸描了两顶乌帽子。一顶端端正正，另一顶有意画歪。后一顶倒更有趣。'],
    'hat-seen':['一正一斜/直义给我看了两顶乌帽子。问哪一顶好，我指了歪的那顶。端正的倒像还没人戴过。','戴过/把那两顶乌帽子给兄上看。他说歪的倒像有人戴过。我先前只顾着看斜度，竟未想到这一层。'],
    'hat-joke':['帽子/直义画了两顶帽子。我问歪的那顶是不是我的。他说，只要我肯戴正，便都是我的。','两顶/兄上问哪一顶是他的。我说，两顶都是，端正与否只在兄上一念之间。'],
    'hat-decline':['未展/直义问我要不要看一张小图。笔下墨尚未干，便请他自行收着。','收卷/原想给兄上看一张小图。他正执笔，我便仍旧收好。'],
    'sleeping-paw':['一团/画到尾巴，猫却翻了个身。只好把尾巴圈回来。',null]
  };
  const notes=[
    ['谁在说话','「我」字之上，前人点了一点。若是引语未尽，这个我，便是来客。'],
    ['再看卷首','把来客入门至辞去的几行抄在一处。「我」字两见，后一次却在门外。'],
    ['试读','将两人的话分作两行，读至门前，恰好各自道别。旧点仍留着，好叫下次读的人也疑一疑。']
  ];
  // Offer the actual completed sketch once, not repeatedly after a refusal.
  // Neither the offer nor the reply changes the ongoing activity or gives a reward.
  function portraitOffer(h,g,slot,log,k,b,t){
    if(!k.finished||k.finished>=g.date||k.portraitOffer||h.invitation||
       b?.status!=='active'||b.scene!=='study'||b.id!=='jizo'||
       t?.status!=='active'||t.scene!=='study'||t.id!=='reading'||t.since!==slot||
       !['morning','noon','afternoon'].includes(g.period)||
       h.recent?.some(e=>e.slot===slot))return;
    let hash=slot^0x811c9dc5;
    for(const c of (h.seed||'')+'portrait-offer')hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const choice=((hash^(hash>>>16))>>>0)%3;
    const id=['portrait-seen','portrait-question','portrait-decline'][choice];
    const lines=[
      '尊氏将画好的小像递给直义。直义端详片刻，说眉间那一笔倒像从前审案时的模样。',
      '直义接过兄长递来的小像，问何以只画低头时。尊氏说，抬头时怕被他看见。直义笑了。',
      '尊氏问直义要不要看一张小画。直义说正想读书，请兄长自行收着；尊氏便收了回去。'
    ];
    k.portraitOffer={date:g.date,slot,reply:id};
    log(id,lines[choice],names.slice());
  }
  // A drawing belongs to its maker. A private decision creates no shared event.
  // The brother may decline an unspecified picture without learning its contents.
  function hatOffer(h,g,slot,log,k,b,t){
    const age=(Date.parse(g.date)-Date.parse(k.hatSketch))/864e5;
    if(!k.hatSketch||!Number.isFinite(age)||age<2||k.hatOffer||h.invitation||
       b?.status!=='active'||b.scene!=='study'||b.id!=='jizo'||!(b.since<slot)||
       t?.status!=='active'||t.scene!=='study'||t.id!=='reading'||!(t.since<slot)||
       !['morning','noon','afternoon'].includes(g.period)||
       h.recent?.some(e=>e.slot===slot))return;
    let hash=slot^0x811c9dc5;
    for(const c of (h.seed||'')+'hat-offer')hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const choice=((hash^(hash>>>16))>>>0)%4;
    const id=['hat-private','hat-seen','hat-joke','hat-decline'][choice];
    k.hatOffer={date:g.date,slot,reply:id};
    if(choice===0)return;
    const lines=[
      null,
      '直义取出自己画的两顶乌帽子。尊氏指了指歪的那顶，说端正的倒像还没人戴过。',
      '直义将乌帽子小图递给尊氏。尊氏问歪的那顶是不是自己的。直义说，只要兄长肯戴正，便都是。',
      '直义问兄长要不要看一张小图。尊氏正执笔，请他自行收着，直义便将纸收好。'
    ];
    log(id,lines[choice],names.slice());
  }
  // When the cat independently starts a study nap, it can choose the
  // floor beside a worker instead of the sun patch, even if both work. Never change
  // a nap that has already begun, or make the worker stop.
  function studyNapSpot(h,g,slot,away=false){
    const cat=h?.garden?.cat;
    if(away||h?.invitation||!Number.isSafeInteger(slot)||slot<0||
       cat?.scene!=='study'||cat.action!=='sleep'||cat.changed!==slot||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy','rain','snow'].includes(g.weather?.kind))return null;
    const actors=names.map(w=>h.actors?.[w]);
    if(!actors.every(a=>a?.status==='active'&&a.since<=slot&&a.until>slot))return null;
    const workers=actors.map(a=>a.scene==='study'&&a.intent==='project'&&['reading','sutra','jizo'].includes(a.id));
    const i=workers.indexOf(true);
    if(i<0)return null;
    // Independent work in the same room need not be a shared activity.
    // At the start of a nap the cat can choose either working companion.
    const both=workers.every(Boolean);
    if(!both&&actors[1-i].scene==='study')return null;
    const sun=g.weather.kind==='clear'&&g.season?.name!=='夏';
    // Without a sun patch the ordinary nap already picks a worker's floor.
    // When both are working, do not default to the painter or lifetime visits.
    // In a sunny room the cat may still prefer its original sun patch.
    if(!both&&!sun)return null;
    let hash=slot^0x811c9dc5;
    for(const c of (h.seed||'')+':study-cat-nap')hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const choice=(hash^(hash>>>16))>>>0;
    if(sun&&choice%5>=2)return null;
    return (both?Math.floor(choice/5)%2:i)===0?'painter':'reader';
  }
  function settle(h,g,slot,entry,away){
    const [b,t]=names.map(n=>h.actors[n]);
    const at=a=>a?.status==='active'&&a.scene==='study';
    const art=at(b)&&b.id==='jizo',read=at(t)&&t.id==='reading';
    const cat=h.garden.cat,here=!away&&cat.scene==='study';
    const stone=h.depth?.items?.stone;
    const k=h.keepsakes||={};
    // Pick one patch per nap. Do not drag a sleeping cat after a moving reader.
    if(here&&cat.action==='sleep'&&cat.changed!==k.nap?.since){
      const sun=g.weather.kind==='clear'&&g.season.name!=='夏';
      const byReader=at(t)&&!at(b)||at(t)&&at(b)&&(h.quiet?.visits?.tada?.days||0)>(h.quiet?.visits?.bro?.days||0);
      let spot=sun?'sun':byReader?'reader':at(b)?'painter':'shade';
      // A familiar working companion can be an alternative to the sun patch.
      // Choose only at the start of a nap, from actual work and prior visit days.
      // Most naps keep the old choice; never follow a person who moves away.
      const familiar=[];
      if(read&&(h.quiet?.visits?.tada?.days||0)>=2)familiar.push('reader');
      if(art&&(h.quiet?.visits?.bro?.days||0)>=2)familiar.push('painter');
      if(Number.isSafeInteger(cat.changed)&&cat.changed>=0&&cat.changed%3===0&&familiar.length){
        spot=familiar[Math.floor(cat.changed/3)%familiar.length];
      }
      spot=studyNapSpot(h,g,slot,away)||spot;
      k.nap={since:cat.changed,spot};
    }
    const log=(id,text,participants=[])=>entry(h,g,slot,{id,text,participants,scene:'study'});
    const today=h.household;
    if(stone?.place==='study'&&stone.firstUse!=null){
      if(!stone.fell&&here&&cat.action==='pounce'&&cat.changed===slot&&slot-stone.firstUse>=96){
        stone.fell=g.date;
        k.paw=slot;
        stone.position='floor';
        log('round-paw','猫拨了一下卷角，圆石滚到书案脚下。');
      }else if(stone.position==='floor'&&at(b)&&g.date>stone.fell){
        stone.found=g.date;
        stone.position='brush';
        log('found-round','尊氏从案脚拾回圆石，暂且搁在笔架旁。',[names[0]]);
      }else if(stone.position==='brush'&&g.date>stone.found&&art&&read){
        stone.position='paper';
        stone.returned=g.date;
        k.slide=slot;
        log('slide-round','尊氏把圆石推到卷角，直义将卷子往两人中间展了展。',names.slice());
      }
    }
    if(read&&(!k.lastStudy||Date.parse(g.date)-Date.parse(k.lastStudy)>=3*864e5)&&(k.study||0)<notes.length){
      k.lastStudy=g.date;
      today.inquiry=k.study||0;
      k.study=today.inquiry+1;
    }
    // Occasionally repeat the gesture without repeating a journal event.
    if(art&&read&&k.memory&&stone?.returned&&k.slide!=null&&slot-k.slide>=96*21){
      k.slide=slot;
    }
    if(art&&read){
      // Preserve the older two margin episodes on their original dates.
      if(h.recent.some(e=>e.slot===slot&&e.id.endsWith('-margin'))||k.slide===slot)return;
      if(!k.brow){
        k.brow=g.date;
        log('first-brow','尊氏在余纸上勾了直义低头读书的侧影。',names.slice());
      }else if(!k.finished&&k.brow<g.date&&k.cat!==g.date&&!today.sketch){
        k.finished=g.date;
        today.sketch='brow';
        log('finish-brow','尊氏给那幅小像补上了眉眼。',[names[0]]);
      }else if(!k.memory&&k.finished&&k.finished<g.date&&stone?.returned&&stone.returned<g.date){
        k.memory=g.date;
        log('young-scroll','两人同看一卷，直义伸手压住了将要翻过去的纸。',names.slice());
      }
    }
    // A sleeping cat can catch the painter's eye even while his brother reads.
    // Keep the existing one-sketch-per-day archive and never replace a day's drawing.
    if(art&&here&&cat.action==='sleep'&&!k.cat&&k.finished!==g.date&&!today.sketch&&
       !h.invitation&&!h.recent?.some(e=>e.slot===slot)){
      k.cat=g.date;
      today.sketch='cat';
      log('sleeping-paw','猫在书斋睡着，尊氏在纸边画了它。',[names[0]]);
    }
    portraitOffer(h,g,slot,log,k,b,t);
    hatOffer(h,g,slot,log,k,b,t);
    // An independent private sketch; the tilt is imagined, not a witnessed fact.
    if(art&&read&&t.since<slot&&!k.hatSketch&&k.finished&&k.finished<g.date&&
       k.memory!==g.date&&k.portraitOffer?.date!==g.date&&!h.invitation&&
       ['morning','noon','afternoon'].includes(g.period)&&!h.recent.some(e=>e.slot===slot)){
      k.hatSketch=g.date;
      log('hat-study','直义另取余纸，描了两顶乌帽子，一正一斜。',[names[1]]);
    }
  }
  // 乌帽子小图：与草木小图同一路淡墨没骨笔触。画的是尊氏平日戴的折烏帽子
  // （figures.js 同形：峰尖向前折下，帽身有横向的「さび」皱纹，帽口一道缘，垂一条懸緒），
  // 一顶端正，一顶向后歪约十六度；歪的那顶是直义的想象，不是哪天看见的样子。
  function hatSketch(){
    const ink=t=>'rgba(47,42,35,'+t+')';
    const hat=(x,y,deg,tone)=>'<g transform="translate('+x+' '+y+') rotate('+deg+') scale(1.3)">'+
      '<path d="M-22 1Q-25 -22 -12 -36Q-2 -48 10 -50Q22 -50 25 -36Q28 -16 22 0Q0 -6 -22 1Z" fill="'+ink(tone)+'"/>'+
      '<path d="M-22 1Q-25 -22 -12 -36M10 -50Q22 -50 25 -36Q28 -16 22 0" fill="none" stroke="'+ink(.85)+'" stroke-width="1.4" stroke-linecap="round"/>'+
      '<path d="M10 -50Q-4 -49 -14 -41Q-24 -34 -33 -24Q-22 -23 -12 -28Q-6 -31 0 -33Q6 -41 10 -50Z" fill="'+ink(.8)+'"/>'+
      '<path d="M-33 -24Q-22 -23 -12 -28Q-6 -31 0 -33" fill="none" stroke="'+ink(.92)+'" stroke-width=".9" stroke-linecap="round"/>'+
      '<path d="M-17 -14q10-4 21-3q8 1 15 -1M-12 -23q6-3 12-2M5 -27q6 0 12-2M-19 -5q12-3 24-2" fill="none" stroke="'+ink(.7)+'" stroke-width=".6" stroke-linecap="round"/>'+
      '<path d="M-22 1Q0 -5 22 0L23 4Q0 -1 -23 5Z" fill="'+ink(.88)+'"/>'+
      '<path d="M-20 4q-3 7 0 13" fill="none" stroke="'+ink(.55)+'" stroke-width=".6" stroke-linecap="round"/>'+
      '<path d="M13 -46q7 1 9 7" fill="none" stroke="#f3ead6" stroke-width="1" stroke-linecap="round" opacity=".5"/></g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150" role="img" aria-label="两顶乌帽子，一正一斜" style="width:100%;max-width:410px">'+
      '<defs><filter id="hatInk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter></defs>'+
      '<rect x="1" y="1" width="258" height="148" rx="4" fill="#f3ead6"/><path d="M1 138H259V145Q259 149 255 149H5Q1 149 1 145Z" fill="#e9ddc2"/>'+
      '<g filter="url(#hatInk)">'+
      '<path d="M48 112Q82 106 118 112Q82 116 48 112Z" fill="'+ink(.16)+'"/><path d="M146 117Q182 111 218 117Q182 121 146 117Z" fill="'+ink(.16)+'"/>'+
      hat(82,110,0,.5)+hat(180,112,16,.44)+'</g></svg>';
  }
  function sketch(kind){
    if(kind==='hat')return hatSketch();
    const cat=kind==='cat';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150" role="img" aria-label="'+(cat?'蜷猫':'直义读卷')+'" style="width:100%;max-width:410px"><rect width="260" height="150" rx="6" fill="#f3e2bb"/><g fill="none" stroke="#493927" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
    (cat?'<path d="M78 78Q97 19 161 43C232 71 190 129 123 114Q92 114 102 102Q180 109 168 80Q161 64 128 77M70 89L64 57L86 70Q99 65 109 69L129 53L124 83Q136 111 96 111Q60 109 70 89M76 87q5 6 12 1M104 88q7 4 12 -3M92 95l3 2 4 -2M80 96l-20 -3M109 96l19 -4"/><path fill="#5c4935" d="M127 39q-10 13 23 16l10 -12Q144 37 127 39M71 64l16 10 -14 5Z"/><path fill="#bd7d40" stroke="none" d="M169 48q17 45 23 16Z M159 102l5 10 16 -6 -5 -12Z"/>':
    '<path fill="#9c8c70" d="M39 123Q47 66 104 62L149 73Q183 78 196 117L97 126Z"/><path fill="#f3e2bb" d="M108 74C78 46 110 9 142 26Q165 37 159 56L165 66L158 68Q155 94 124 79L112 96Z"/><path d="M123 63q-13 -15 -11 0l8 7M137 48l14 6M137 59l13 1M153 53l3 -4M153 74l5 -2M103 64l6 45 29 -25M90 65L78 95M81 85l21 26 -19 9 -26 -12M62 111l12 -26M96 115l95 -15 29 12 -95 21Z M126 119l12 7m-2 -9 11 7m0 -9 10 7m-2 -9 12 7m-2 -9 12 7M169 88l-23 17"/><path d="M142 59h2" stroke-width="3"/>')+
    '<path stroke="#ad5036" d="M228 112h12v15h-12zM231 116h6v8h-5v-4h7"/></g></svg>';
  }
  function seat(h,cat){
    const k=h?.keepsakes;
    if(!k||!cat.visible)return;
    if(cat.action==='pounce'&&k.paw===h.cursor&&k.paw!=null){
      cat.x=282;cat.y=400;
    }else if(cat.action==='sleep'&&k.nap&&k.nap.since===h.garden?.cat?.changed){
      const spot=({sun:[157,390],reader:[289,409],painter:[465,409],shade:[543,409]});
      const known=Object.hasOwn(spot,k.nap.spot);
      [cat.x,cat.y]=known?spot[k.nap.spot]:[530,409];
      // Only a current, recognized study nap owns its floor anchor.
      return known&&h.garden?.cat?.scene==='study'&&h.garden.cat.action==='sleep'&&
        Number.isSafeInteger(k.nap.since)&&k.nap.since>=0;
    }
  }
  const api={settle,essays,notes,sketch,seat,studyNapSpot};
  if(typeof module!=='undefined')module.exports=api;else root.SanjoKeepsakes=api;
})(globalThis);
