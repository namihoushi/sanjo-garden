// Small one-off episodes. The existing object keeps its provenance and room;
// position describes where in the study it is. No state is advanced by viewing.
(function(root){
  'use strict';
  const names=['尊氏','直义'];
  const essays={
    'found-round':['白脉/俯身拾了案脚下一颗石子。翻过来，白脉绕了半匝。原来是我从溪边带回来的那一颗。',null],
    'slide-round':['各守一端/直义腾不出手，我便替他压住那一头。他把另一头推给我看。','卷端/纸一松，兄上的手已到了。连同那颗石头。'],
    'young-scroll':['长卷/小时候同看一卷书，我总想知道后面如何，手先伸了出去。直义便用胳膊压住纸。今日他又压住了。','慢些/幼时兄上展卷极快，我读不及，只好把卷子按住。如今仍须按住。只是这回，他等了我。'],
    'first-brow':['眉间/慧源读书，眉间有一道纹。趁他低头，拿余纸勾了几笔。','何事/兄上今日频频看我。问他，只说无事。'],
    'finish-brow':['补一笔/先前画慧源，眼睛一直空着。今日见他从卷上抬眼，才知道该怎样落笔。',null],
    'sleeping-paw':['一团/画到尾巴，猫却翻了个身。只好把尾巴圈回来。',null]
  };
  const notes=[
    ['谁在说话','「我」字之上，前人点了一点。若是引语未尽，这个我，便是来客。'],
    ['再看卷首','把来客入门至辞去的几行抄在一处。「我」字两见，后一次却在门外。'],
    ['试读','将两人的话分作两行，读至门前，恰好各自道别。旧点仍留着，好叫下次读的人也疑一疑。']
  ];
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
        log('first-brow','尊氏在余纸上勾了慧源低头读书的侧影。',names.slice());
      }else if(!k.finished&&k.brow<g.date){
        k.finished=g.date;
        today.sketch='brow';
        log('finish-brow','尊氏给那幅小像补上了眉眼。',[names[0]]);
      }else if(!k.memory&&k.finished&&k.finished<g.date&&stone?.returned&&stone.returned<g.date){
        k.memory=g.date;
        log('young-scroll','两人同看一卷，直义伸手压住了将要翻过去的纸。',names.slice());
      }
    }else if(art&&here&&cat.action==='sleep'&&!k.cat){
      k.cat=g.date;
      today.sketch='cat';
      log('sleeping-paw','猫在书斋睡着，尊氏在纸边画了它。',[names[0]]);
    }
  }
  function sketch(kind){
    const cat=kind==='cat';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150" role="img" aria-label="'+(cat?'蜷猫':'慧源读卷')+'" style="width:100%;max-width:410px"><rect width="260" height="150" rx="6" fill="#f3e2bb"/><g fill="none" stroke="#493927" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
    (cat?'<path d="M78 78Q97 19 161 43C232 71 190 129 123 114Q92 114 102 102Q180 109 168 80Q161 64 128 77M70 89L64 57L86 70Q99 65 109 69L129 53L124 83Q136 111 96 111Q60 109 70 89M76 87q5 6 12 1M104 88q7 4 12 -3M92 95l3 2 4 -2M80 96l-20 -3M109 96l19 -4"/><path fill="#5c4935" d="M127 39q-10 13 23 16l10 -12Q144 37 127 39M71 64l16 10 -14 5Z"/><path fill="#bd7d40" stroke="none" d="M169 48q17 45 23 16Z M159 102l5 10 16 -6 -5 -12Z"/>':
    '<path fill="#9c8c70" d="M39 123Q47 66 104 62L149 73Q183 78 196 117L97 126Z"/><path fill="#f3e2bb" d="M108 74C78 46 110 9 142 26Q165 37 159 56L165 66L158 68Q155 94 124 79L112 96Z"/><path d="M123 63q-13 -15 -11 0l8 7M137 48l14 6M137 59l13 1M153 53l3 -4M153 74l5 -2M103 64l6 45 29 -25M90 65L78 95M81 85l21 26 -19 9 -26 -12M62 111l12 -26M96 115l95 -15 29 12 -95 21Z M126 119l12 7m-2 -9 11 7m0 -9 10 7m-2 -9 12 7m-2 -9 12 7M169 88l-23 17"/><path d="M142 59h2" stroke-width="3"/>')+
    '<path stroke="#ad5036" d="M228 112h12v15h-12zM231 116h6v8h-5v-4h7"/></g></svg>';
  }
  function seat(h,cat){
    const k=h?.keepsakes;
    if(!k||!cat.visible)return;
    if(cat.action==='pounce'&&k.paw===h.cursor&&k.paw!=null){
      cat.x=282;cat.y=400;
    }else if(cat.action==='sleep'&&k.nap&&k.nap.since===h.garden.cat.changed){
      [cat.x,cat.y]=({sun:[157,390],reader:[289,409],painter:[465,409],shade:[543,409]})[k.nap.spot]||[530,409];
    }
  }
  const api={settle,essays,notes,sketch,seat};
  if(typeof module!=='undefined')module.exports=api;else root.SanjoKeepsakes=api;
})(globalThis);
