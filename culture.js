// Dated cultural acts and observations, settled on the existing life clock.
(function (root) {
  'use strict';
  const Company=typeof module!=='undefined'&&module.exports?require('./companionship.js'):root.SanjoCompanionship;
  const SLOT = 900000;
  const definitions = {
    'bug-cat':{title:'猫のみぞ知る',kind:'界畔',opening:'尊氏说，昨日山外似有人来，无论兄弟如何招呼，唯独猫有所感应。',trial:'尊氏：「……この庵の主は、あれであったか。」（原来这座庵的主人，是它啊。）慧源低头看猫，没有反驳。猫打了个哈欠。'},
    'bug-tea':{title:'茶碗の怪',kind:'界畔',opening:'慧源问兄长为何端详茶碗许久。尊氏说，仿佛已经过了三日。慧源也觉得自己忍笑忍了三日。',trial:'两人相顾无言。猫嗅了嗅茶碗便走了。尊氏说：「あれだけは、いつも通りだな。」（唯独那家伙倒是一如往常。）此后兄弟不再同时端详一只茶碗超过半刻钟。'},
    'bug-echo':{title:'夜の沈黙',kind:'界畔',opening:'夜里，兄弟并坐廊下。慧源问兄长方才是否说了什么。尊氏伸出三根手指，说已经说了三遍。',trial:'慧源说自己一句也未听见。尊氏笑道：「わしもじゃ。」猫在两人之间伸了个懒腰。慧源索性把茶递到兄长手中，这一回谁也不必开口。'},
    'bug-lantern':{title:'もう一つの庵',kind:'界畔',opening:'慧源指着对面山脊，说那里似乎也亮着一盏与自家相同的灯。尊氏说，莫非那边也住着我们。',trial:'再望时灯已熄灭。尊氏说：「では、こちらへ戻ったのだな。」慧源把自家的灯芯拨亮了一点。此后山脊上再未见灯。'},
    tea:{title:'无人之茶',kind:'界畔',opening:'廊下摆出了第三只茶碗。',trial:'慧源问起第三只碗。尊氏记得是自己添上的，想的是那位也许会来的客人。'},
    cat:{title:'猫所见之物',kind:'自然',opening:'猫伏在松影边，盯着空地看了许久。',trial:'慧源在同一处停了一会儿。猫的耳尖随枯叶擦地而动，空地上并无足迹。'},
    moon:{title:'溪中之月',kind:'自然',opening:'天上月轮犹圆，溪中的亮痕却断作两截。',trial:'待波纹稍息，溪中亮痕便接在一处。慧源把「月有异」改记为「水纹有异」。'},
    sutra:{title:'夜半抄经',kind:'未解',opening:'夜里，慧源在案上发现一张未署名的抄经纸。',trial:'两人次日各拿出旧字比看。纸上只有寥寥数笔，慧源仍不能断定来历。'},
    woman:{title:'山中鬼女',kind:'未解',opening:'尊氏自山下归来，说路人传言有女子夜过松径。',trial:'兄弟白日循松径走了一趟。风过树间，只见一角淡雾。这不能证实山下的传闻。'},
    jizo:{title:'地藏微笑',kind:'自然',opening:'晚光斜入书斋时，挂轴上的地藏好像比早晨多一分笑意。',trial:'两人换了站处，又以纸挡去斜光。画上的笔线没有动，眼下的阴影却浅了。'},
    time:{title:'不老之山',kind:'界畔',opening:'慧源复检旧记，发现两人起身换事的时刻，常恰好落在同样的间隔上。',trial:'慧源又核对了跨日的记录。只知此地日常自有节拍，缘由且阙。'}
  };
  // Original 5-7-5-7-7 verses. These are fictional compositions, not quotations.
  const verses = {
    plum:[
      ['白梅の','花をつつみて','置く紙に','散りしあとにも','春の香ぞする'],
      ['袖に入れ','持ちて帰らむ','梅の花','風の行方を','問ふ人もなし']
    ],
    water:[
      ['山の端に','月はのぼりぬ','谷川の','水にほどけて','また結びけり'],
      ['雨やみて','石のかたへに','立ち寄れば','水のひびきに','暮るる山かな']
    ]
  };

  function book(h) {
    const c=h.culture ||= {cases:{},works:{},tastes:{},evidence:{}};
    c.packets ||= {};
    if (c.packet) c.packets[c.packet.year] ||= c.packet;
    return c;
  }

  function log(h,g,slot,record,id,text,participants,scene) {
    record(h,g,slot,{id,text,participants,scene,fact:id});
  }

  function open(h,g,slot,record,id,scene,witness,source) {
    const c=book(h), d=definitions[id];
    if (c.cases[id] || !d) return false;
    c.cases[id]={day:g.date,slot,scene,witness,source,kind:d.kind,notes:[]};
    log(h,g,slot,record,'odd-'+id,d.opening,witness,scene);
    return true;
  }

  function rare(h,day,id,roll,chance) {
    return roll(day,(h.seed || '')+':culture:'+id)<chance;
  }

  function bloom(h,g,day,slot,record) {
    const c=book(h);
    if (!c.plum) return;
    const month=Number(g.date.slice(5,7)), year=g.date.slice(0,4);
    if (c.plum.changeDay===day) return;
    if (month===2 && c.plum.year!==year && day-c.plum.plantedDay>=20) {
      Object.assign(c.plum,{stage:'bloom',year,changeDay:day});
      log(h,g,slot,record,'plum-bloom','慧源栽在廊前的白梅开了。',[],'veranda');
    } else if (c.plum.stage==='bloom' && day-c.plum.changeDay>=19) {
      Object.assign(c.plum,{stage:'fall',changeDay:day});
    } else if (c.plum.stage==='fall' && day-c.plum.changeDay>=9) {
      Object.assign(c.plum,{stage:'leaf',changeDay:day});
    }
  }

  function relocate(h,p,who,g) {
    if (who==='直义' && ['reading','sutra'].includes(p.id) && h.culture?.plum?.stage==='bloom' &&
        !['rain','snow'].includes(g.weather.kind)) return 'veranda';
    return p.scene;
  }

  function takeTaste(c,who,interest,g,slot,detail) {
    const t=c.tastes[who] ||= {};
    const m=t[interest] ||= {first:g.date,visits:0};
    if (m.last===g.date) return;
    m.last=g.date;
    m.slot=slot;
    m.visits++;
    m.detail=detail;
  }

  function daylight(h,g,day,slot,record,roll) {
    const a=h.actors['直义'], b=h.actors['尊氏'];
    if (a?.status!=='active' || b?.status!=='active') return;
    const c=book(h), same=a.scene===b.scene;
    const veranda=a.scene==='veranda';
    const wet=['rain','snow'].includes(g.weather.kind);
    const m=Number(g.date.slice(5,7));
    if (!c.plum && veranda && !wet && (m===3||m>=10) && rare(h,day,'plant',roll,.32)) {
      c.plum={planted:g.date,plantedDay:day,stage:'leaf',year:null};
      log(h,g,slot,record,'plant-plum','慧源亲手在廊前栽下一株白梅。',['直义'],'veranda');
    }
    if (veranda && ['bloom','fall'].includes(c.plum?.stage)) {
      const reading=['reading','sutra'].includes(a.id);
      takeTaste(c,'直义','plum',g,slot,reading?'卷案移到花下':'常在廊前看白梅');
      if (same && reading && c.watchYear!==c.plum.year) {
        c.watchYear=c.plum.year;
        takeTaste(c,'尊氏','plum-watching',g,slot,'慧源读到行末，抬眼看了一回梅花');
        log(h,g,slot,record,'watch-plum','尊氏看见慧源读到行末便抬眼看梅，翻页时还把近花的一侧留了出来。',['尊氏','直义'],'veranda');
      }
      if (c.plum.stage==='fall' && c.packet?.year!==c.plum.year) {
        c.packet={year:c.plum.year,date:g.date,slot,by:'直义'};
        c.packets[c.plum.year]=c.packet;
        log(h,g,slot,record,'wrap-plum','慧源从廊板上拣了干净的落梅，以纸包好。',['直义'],'veranda');
      } else if (same && c.packet && c.packet.date<g.date && c.packet.shown==null) {
        c.packet.shown=g.date;
        c.packets[c.packet.year]=c.packet;
        log(h,g,slot,record,'show-plum','慧源打开纸包给哥哥看，给他指了最完整的一朵。',['直义','尊氏'],'veranda');
      } else if (same && c.plum.stage==='bloom' && c.branch?.year!==c.plum.year && rare(h,day,'plum-branch',roll,.3)) {
        c.branch={year:c.plum.year,date:g.date,from:'直义',to:'尊氏'};
        log(h,g,slot,record,'plum-branch','慧源把修下的一小枝白梅插在水盂里，移到尊氏画案旁。',['直义','尊氏'],'study');
      }
    }
    if (b.scene==='pines' && c.packet?.shown && !c.leaf && g.season.name==='秋' && rare(h,day,'leaf',roll,.27)) {
      c.leaf={date:g.date,slot,by:'尊氏'};
      takeTaste(c,'尊氏','leaf',g,slot,'学慧源折纸珍藏落叶');
      log(h,g,slot,record,'wrap-leaf','尊氏从松径拾了一枚叶子，回去学慧源的样子折纸收好。',['尊氏'],'pines');
    }
    if (same && wet && a.scene==='veranda' && rare(h,day,'rain',roll,.18) && c.rain!==g.date) {
      c.rain=g.date;
      takeTaste(c,'尊氏','rain',g,slot,'听檐声中夹了一滴落在石上的雨');
      log(h,g,slot,record,'listen-rain','檐雨声里夹着一声清脆的响。尊氏指给慧源看，原来是水滴落到了石上。',['尊氏','直义'],'veranda');
    }
    if (a.id==='reading' && b.id==='jizo' && same && c.readingExchange!==g.date && rare(h,day,'discuss',roll,.13)) {
      c.readingExchange=g.date;
      log(h,g,slot,record,'discuss-scroll','慧源谈到卷中一处前后相应的笔法。尊氏听罢，在画纸边上试了一笔。',['直义','尊氏'],a.scene);
    }
    waka(h,g,day,slot,record,roll,a,b);
    // Fictional recollections of repaired interaction bugs; no story lock or new save schema.
    if (same && veranda && h.garden.cat.scene==='veranda' && rare(h,day,'bug-cat',roll,.012))
      open(h,g,slot,record,'bug-cat','veranda',['直义','尊氏'],{kind:'fictional-bug-recollection',fix:'#41 f5f2a7c'});
    if (same && veranda && a.id==='tea' && b.id==='tea' && h.teaStoryCompleted && rare(h,day,'bug-tea',roll,.012))
      open(h,g,slot,record,'bug-tea','veranda',['直义','尊氏'],{kind:'fictional-bug-recollection',fix:'#42 #43'});

    if (veranda && h.garden.cat.action==='watch' && h.garden.cat.scene==='veranda' && rare(h,day,'cat',roll,.075))
      open(h,g,slot,record,'cat','veranda',['直义'],{action:'watch',slot});
    if (a.scene==='study' && h.depth?.items.painting?.placed && g.period==='afternoon' && rare(h,day,'jizo',roll,.08))
      open(h,g,slot,record,'jizo','study',['直义'],{painting:h.depth.items.painting.slot});
    const readings=h.depth?.notes?.['直义']?.water?.question;
    if (a.id==='reading' && readings?.closed && g.date!==c.evidence.time?.date && rare(h,day,'time',roll,.16)) {
      const sample={date:g.date,slot,period:g.period};
      if (!c.evidence.time) c.evidence.time=sample;
      else open(h,g,slot,record,'time',a.scene,['直义'],[c.evidence.time,sample]);
    }
    for (const [id,k] of Object.entries(c.cases)) {
      if (k.notes.length===1 && k.kind==='未解' && k.notes[0].date<g.date && same && a.scene===k.scene &&
          rare(h,day,'second-'+id,roll,.21)) {
        const text=id==='woman'?'再过松径，尊氏仍只肯说那是山下人的话。慧源在末尾补了「未亲见」。':
          '慧源又收来一张案上的字纸。笔迹仍不足辨认，只把日期记在包纸上。';
        k.notes.push({date:g.date,slot,text,witness:['直义','尊氏']});
        log(h,g,slot,record,'revisit-'+id,text,['直义','尊氏'],k.scene);
      }
      if (k.notes.length || k.day>=g.date || a.scene!==k.scene ||
          !rare(h,day,'check-'+id,roll,.42)) continue;
      if ((id==='tea'||id==='woman'||id==='jizo'||id==='sutra'||id.startsWith('bug-'))&&!same) continue;
      if (id==='moon') continue; // Only inspect a reflection with the moon actually up.
      if (id==='cat' && h.garden.cat.scene!=='veranda') continue;
      addNote(h,g,slot,record,id,k,same?['直义','尊氏']:['直义']);
    }
  }

  function waka(h,g,day,slot,record,roll,a,b) {
    const c=book(h), year=g.date.slice(0,4);
    const subject=c.plum?.stage==='bloom'?'plum':c.moonWatch?'water':null;
    if (!subject) return;
    const key=year+subject, work=c.works[key];
    const scene=subject==='plum'?'veranda':'study';
    const author=subject==='plum'?'直义':'尊氏';
    const writer=author==='直义'?a:b;
    if (!work && writer.scene===scene && rare(h,day,'verse-'+key,roll,.11)) {
      c.works[key]={subject,author,scene,draft:g.date,slot,status:'draft',source:'game-original'};
      log(h,g,slot,record,'waka-draft',author+'试写一首和歌，把稿纸暂置一边。',[author],scene);
    } else if (work?.status==='draft' && work.draft<g.date && writer.scene===scene && rare(h,day,'finish-'+key,roll,.3)) {
      work.status='finished';work.finished=g.date;work.verse=verses[subject][0];
      log(h,g,slot,record,'waka-finish',author+'重新展开旧稿，写完了那首和歌。',[author],scene);
    } else if (work?.status==='finished' && work.finished<g.date && a.scene===scene && b.scene===scene &&
        rare(h,day,'offer-'+key,roll,.4)) {
      work.status='shared';work.shared=g.date;work.reply=verses[subject][1];
      log(h,g,slot,record,'waka-exchange','兄弟各写了一首和歌，把两张纸收在一处。',['直义','尊氏'],scene);
    }
  }

  function addNote(h,g,slot,record,id,k,witness) {
    k.notes.push({date:g.date,slot,text:definitions[id].trial,witness});
    log(h,g,slot,record,'check-'+id,definitions[id].trial,witness,k.scene);
  }

  function twilight(h,g,day,slot,record,roll) {
    const c=book(h);
    const a=h.actors['直义'], b=h.actors['尊氏'];
    if (!a || !b) return;
    // Life.tick marks both brothers 'interrupted' outside daylight, so a status check would never pass at night.
    // Presence is already guaranteed by !blocked; keep to the evening before they retire (not after midnight).
    if (g.period==='night' && g.minutes>=17*60 && a.scene==='veranda' && b.scene==='veranda') {
      if (rare(h,day,'bug-echo',roll,.012)) open(h,g,slot,record,'bug-echo','veranda',['直义','尊氏'],{kind:'fictional-bug-recollection',fix:'#41 fad752d'});
      if (!['rain','snow'].includes(g.weather.kind) && rare(h,day,'bug-lantern',roll,.012)) open(h,g,slot,record,'bug-lantern','veranda',['直义','尊氏'],{kind:'fictional-bug-recollection',fix:'#41 fad752d'});
    }
    const fine=!['rain','snow'].includes(g.weather.kind);
    if (g.period==='dusk' && fine && g.moon.alt>7 && g.moon.illum>.65 &&
        ['stream','veranda'].includes(a.scene) && rare(h,day,'moon',roll,.27)) {
      if (c.moonWatch!==g.date) {
        c.moonWatch=g.date;
        const witness=b.scene===a.scene?['直义','尊氏']:['直义'];
        takeTaste(c,'直义','moon',g,slot,'留意月光在水面随波纹散合');
        log(h,g,slot,record,'watch-moon','暮色里现出月亮，慧源停下脚步看了片刻。',witness,a.scene);
      }
      if (a.scene==='stream') {
        const k=c.cases.moon;
        const broken=slot%4>=2;
        if (!broken && k && !k.notes.length && k.day<g.date) addNote(h,g,slot,record,'moon',k,['直义']);
        else if (broken && !k) open(h,g,slot,record,'moon','stream',['直义'],{alt:g.moon.alt,illum:g.moon.illum,reflection:'broken',slot});
      }
    }
    if (g.period==='night' && a.scene==='study' && h.depth?.items.sutra && rare(h,day,'sutra',roll,.035))
      open(h,g,slot,record,'sutra','study',['直义'],{practice:h.depth.items.sutra.slot});
  }

  function returnFromTown(state,g,ms) {
    if (!state.livingHistory || state.townOuting!==g.date) return;
    const slot=Math.floor(ms/SLOT);
    const day=Math.floor((ms+9*3600000)/86400000);
    const h=state.livingHistory, c=book(h);
    if (!h.recent.some(e=>e.id==='town-two-cats') && Company.townNews(h.seed,g.date))
      append(h,g,slot,{id:'town-two-cats',scene:'veranda',participants:['尊氏'],
        text:'山下有人原想领养一只幼猫。两只猫挨在一起，最后便被一同领走了。'});
    if (c.cases.woman || (day+(h.seed?.length||0))%11!==0) return;
    open(h,g,slot,append,'woman','pines',['尊氏'],{kind:'hearsay',returnSlot:slot});
  }

  function append(h,g,slot,event) {
    h.recent.push({...event,date:g.date,slot,source:'simulation'});
    if (h.recent.length>120) h.recent.shift();
  }

  function guest(state,g,row) {
    if (row.effect!=='third-bowl' || !state.livingHistory) return;
    open(state.livingHistory,g,Math.floor(row.at/SLOT),append,'tea','veranda',['尊氏','直义'],
      {event:row.id,at:row.at});
  }

  const api={definitions,book,bloom,relocate,daylight,twilight,returnFromTown,guest,verses};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.SanjoCulture=api;
})(globalThis);
