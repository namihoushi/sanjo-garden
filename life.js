// Fixed fifteen-minute JST slots. All progress and its cursor are saved together.
(function (root) {
  'use strict';
  const Company=typeof module!=='undefined'?require('./companionship.js'):root.SanjoCompanionship;
  const Depth = typeof module !== 'undefined' && module.exports ? require('./life-depth.js') : root.SanjoDepth;
  const Culture=typeof module!=='undefined' && module.exports ? require('./culture.js') : root.SanjoCulture;
  const Keepsakes=typeof module!=='undefined'?require('./keepsakes.js'):root.SanjoKeepsakes;
  const Inner=typeof module!=='undefined'?require('./inner-life.js'):root.SanjoInner;
  const Daily=typeof module!=='undefined'?require('./everyday.js'):root.SanjoEveryday;
  const Wardrobe=typeof module!=='undefined'?require('./wardrobe.js'):root.SanjoWardrobe;
  const Quiet=typeof module!=='undefined'?require('./quiet-life.js'):root.SanjoQuiet;
  const Daybook=typeof module!=="undefined" ? require("./daybook.js") : root.SanjoDaybook;
  const SLOT = 900000;
  const DAY = 86400000;
  const JST = 9 * 3600000;
  const projects = [
    {id:'flowers',who:'直义',name:'观察花期',scene:'veranda',steps:['观察植株','记下眼前的形态','再看一次，记下疑问','收起本轮观察札记']},
    {id:'reading',who:'直义',name:'读书',scene:'study',steps:['翻开书卷','读过一段并思索','继续阅读','读完这一卷']},
    {id:'stream',who:'直义',name:'观察溪流',scene:'stream',steps:['观察岸边水流','比较两处水流','记录观察结果']},
    {id:'jizo',who:'尊氏',name:'画地藏',scene:'study',steps:['构思地藏的姿态','画出轮廓','添上衣纹','收笔']},
    {id:'stones',who:'尊氏',name:'寻找圆石',scene:'stream',steps:['沿溪寻找圆石','比较石头的形状','选出一块喜欢的石头']},
    {id:'birds',who:'尊氏',name:'观察鸟儿',scene:'veranda',steps:['留意鸟鸣','观察飞来的鸟','静静看了一会儿鸟']},
  ];
  projects.push({id:'sutra',who:'直义',name:'抄经',scene:'study',steps:['展卷研墨','抄写数行','收起这一卷']});
  const people = ['尊氏', '直义'];
  const subjects = { flowers:'plant', birds:'bird', reading:'scroll', sutra:'ink', jizo:'ink', stones:'water', stream:'water' };
  const ordinary = {
    ...Daily.activities,
    rest:{id:'rest',scene:'veranda',name:'在廊下歇息'},
    'rain-listen':{id:'rain-listen',scene:'veranda',name:'在廊下听檐雨'},
    tea:{id:'tea',scene:'veranda',name:'沏茶'},
    listen:{id:'listen',scene:'stream',name:'听水'},
    look:{id:'look',scene:'veranda',name:'看庭院'},
    'pine-watch':{id:'pine-watch',scene:'pines',name:'沿松径看鸟'},
    hearth:{id:'hearth',scene:'robata',name:'围炉烤火'},
    // 小佛堂 (Claude): going up the path to burn incense (焼香) before the little 地蔵; never on wet days (the path runs by the pines)
    incense:{id:'incense',scene:'shrine',name:'佛前焚香'},
    aka:{id:'aka',scene:'kakei',name:'汲閼伽水'}
  };
  // 炉端 (Claude): the hearth is lit from 立冬 until 春分 (炉開き in the first cold month, 炉塞ぎ as spring settles in).
  // Only then is sitting by it one of the ordinary choices, a little likelier on wet days and on cold mornings.
  // Slightly favour the existing daily office; do not change quiet, cat or meal guards.
  const SHRINE_MORNING = .10, SHRINE_DAY = -.08;
  const hearthSeason = g => g.season?.name === '冬' || ['立春','雨水','啓蟄'].includes(g.season?.sekki);

  function random(slot, salt) {
    let h = slot ^ 0x811c9dc5;
    for (const ch of salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  // Distinguish the two listeners' own curiosity, without making either a shared event.
  function rainAttentionLine(h,who,slot) {
    const plain=who+'在廊下坐下，听了一会儿檐雨。';
    const choice=random(slot,(h.seed||'')+who+'rain-attention');
    if(who==='尊氏'){
      if(choice<.25)return '尊氏坐在廊下，留意雨落在屋檐与庭中的声音有何不同。';
      if(choice<.50)return '尊氏听着檐雨，觉得一滴一滴的水声颇有趣味。';
    }else if(who==='直义'){
      if(choice<.25)return '直义坐在廊下听雨，试着分辨雨点声息的疏密。';
      if(choice<.50)return '直义听了一阵檐雨，又留意起两声水滴之间的间隔。';
    }
    return plain;
  }

  function history(state, from) {
    const h = state.livingHistory ||= {};
    for (const field of ['active','paused','counts','completed','years','traces','jokes','habits','actors','objects','worked']) h[field] ||= {};
    h.recent ||= [];
    h.cursor ??= Math.floor(from / SLOT);
    h.garden ||= { plant:{year:null,stage:'dormant'}, bird:{stage:'away'}, cat:{action:'sleep',scene:'veranda'} };
    return h;
  }

  function entry(h, g, slot, event) {
    const row = { date:g.date, text:event.text, id:event.id, done:!!event.done, slot, source:'simulation',
      participants:event.participants || [], fact:event.fact || null, ...(event.scene ? {scene:event.scene} : {}), ...(event.plantSketch ? {plantSketch:event.plantSketch} : {}), ...(event.sketchSubject ? {sketchSubject:event.sketchSubject} : {}) };
    h.recent.push(row);
    Depth.memorial(h,row);
    if (event.done || row.participants.length === 2) {
      const milestones = h.milestones ||= [];
      milestones.push(row);
      if (milestones.length > 512) milestones.shift();
    }
    if (h.recent.length > 120) h.recent.shift();
    const year = h.years[g.date.slice(0,4)] ||= {};
    const season = year[g.season.name] ||= {};
    season[event.id] = (season[event.id] || 0) + 1;
    return row;
  }

  function ecology(h, g, day, slot) {
    const { plant, bird } = h.garden;
    const month = Number(g.date.slice(5,7));
    if (plant.day === undefined) {
      // The mature shrub is part of the setting. Only subsequent transitions are events.
      Object.assign(plant,{stage:month>=11||month<=4?'flower':month<=9?'fruit':'leaf',day,
        year:month>=7?g.date.slice(0,4):null});
      return;
    }
    const elapsed = day - plant.day;
    if ((plant.stage === 'dormant' || plant.stage === 'fruit') && month === 10 && plant.year !== g.date.slice(0,4)) {
      Object.assign(plant,{year:g.date.slice(0,4),stage:'shoot',day});
      entry(h,g,slot,{id:'shoot',text:'山茶根旁冒出一截新芽。'});
    } else if (plant.stage === 'shoot' && elapsed >= 14) {
      plant.stage = 'leaf';
    } else if (plant.stage === 'leaf' && month >= 11) {
      plant.stage = 'flower';
      entry(h,g,slot,{id:'flower',text:'庭里的山茶开了。'});
    } else if (plant.stage === 'flower' && month >= 5 && month <= 10) {
      plant.stage = 'fruit';
      entry(h,g,slot,{id:'fruit',text:'山茶枝上结了果。'});
    }
    if (bird.stage === 'away' && month >= 4 && month <= 6 && random(day,(h.seed || '')+'nest') < 0.14) {
      Object.assign(bird,{stage:'building',day});
    } else if (bird.stage === 'building' && day - bird.day >= 5) {
      bird.stage = 'nesting';
    } else if (bird.stage === 'nesting' && day - bird.day >= 32) {
      bird.stage = 'empty';
    } else if (bird.stage === 'empty' && month >= 9) {
      bird.stage = 'away';
    }
  }

  // An optional detour from an already chosen water outing, never a required rite.
  function akaChoice(h,who,g,slot,p,roll=random){
    const body=h.household?.persons?.[who];
    return p?.id==='listen'&&people.includes(who)&&body&&body.effort<body.restThreshold&&
      ['morning','noon','afternoon'].includes(g.period)&&['clear','cloudy'].includes(g.weather?.kind)&&
      !h.invitation&&h.actors?.[who]?.id!=='aka'&&
      !(h.recent||[]).some(e=>e.id==='aka'&&e.date===g.date&&e.participants?.includes(who))&&
      roll(slot,(h.seed||'')+who+'aka-outing')<.32 ? ordinary.aka : p;
  }

  function select(h, who, g, slot) {
    const wet = ['rain','snow'].includes(g.weather.kind);
    const actor = h.actors[who];
    const borrowed = Depth.borrowedHabits(h,who,slot);
    const options = [...projects.filter(p => p.who === who && h.worked[who]!==g.date && h.completed[p.id] !== g.date &&
      h.active[who]?.date !== g.date && h.paused[p.id]?.date !== g.date), ordinary.rest, ordinary.tea, ordinary.look, ordinary.listen, ordinary['pine-watch'],
      ...(hearthSeason(g) ? [ordinary.hearth] : []), ordinary.incense];
    return options.filter(p => !wet || !['stream','pines','shrine'].includes(p.scene)).map(p => {
      const habit = Math.min(0.20, (h.counts[p.id] || 0) / 80);
      const previous = h.recent.findLast(e => e.id === p.id && e.participants?.includes(who));
      const context = (p.id === 'birds' && ['building','nesting'].includes(h.garden.bird.stage)) ||
        (p.id === 'flowers' && ['shoot','flower','fruit'].includes(h.garden.plant.stage));
      const continuity = p.id === h.active[who]?.id ? 0.48 : h.paused[p.id] ? 0.24 : 0;
      const habitShare = p.id === 'tea' ? Math.min(.15,(h.habits['tea-together'] || 0) / 40) : 0;
      const attention = subjects[p.id] && actor?.attention === subjects[p.id] ? .08 : 0;
      const entity = subjects[p.id] || ({'pine-watch':'bird',listen:'water',look:'plant'}[p.id]);
      const note = h.depth?.notes?.[who]?.[entity];
      const curiosity = note?.question?.status==='open' && note.latest?.date!==g.date ? .16 : Depth.plantRevisitInterest(h,who,entity,g.date,slot);
      const preference = Math.min(.14, (note?.observations || 0)/300);
      const disposition = who==='尊氏' && p.id==='pine-watch' ? .13 : who==='直义' && p.id==='listen' ? .11 : 0;
      const repetition = actor?.id===p.id ? .16 : 0;
      const fireside = p.id==='hearth' ? (wet ? .12 : 0) + (g.period==='morning' ? .06 : 0) : 0;
      // 小佛堂: the walk up is long, so it is a short and occasional visit, most often in the morning (朝の勤め)
      const monk=who==='直义',body=h.household.persons[who];
      const office=monk&&(g.minutes<540||g.minutes>=930)&&body.effort<body.restThreshold&&
        !h.hallLeaves?.some(r=>r.who===who&&r.date===g.date&&Math.floor(r.slot/24)===Math.floor(slot/24));
      const shrineVisit = p.id==='incense' ? (g.period==='morning' ? SHRINE_MORNING : SHRINE_DAY)+(office ? .08 : 0)+(holyDay(g) ? .035 : 0) : 0;
      const plum = who==='直义' && h.culture?.plum?.stage==='bloom' && ['reading','sutra','look'].includes(p.id) ? .14 : 0;
      // A seasonal interest should not displace every other project for months.
      const interest=p.who?random(h.ecologyDay,who+p.id+'-inclination')*.32:0;
      const indoors=p.scene==='study'?(wet?.18:.10):0;
      const freshStart=p.who&&h.completed[p.id]&&Date.parse(g.date)-Date.parse(h.completed[p.id])<4*864e5?-.24:0;
      const score = Inner.bias(h,who,p) + interest + indoors + freshStart + random(slot,(h.seed || '')+who+p.id) + fireside + shrineVisit + curiosity + preference + disposition + plum - repetition + habit + continuity + attention + habitShare + (borrowed[p.id] || 0) +
        (context ? .12 : 0) + (previous?.done && previous.date === g.date ? -.2 : 0);
      return {p,score};
    }).sort((a,b) => b.score - a.score)[0].p;
  }

  // 花の覚え書き: the observation belongs to Tadayoshi, not the omniscient garden.
  // Keep the four existing project steps and use the stage captured when he began.
  const flowerSteps = {
    shoot:['看山茶根旁的小芽','记下小芽的位置与形状','再看小芽，暂不判定是什么植物','收起新芽札记，留待日后再看'],
    leaf:['细看新叶的形状','记下叶缘与叶脉','再看叶片，先记形态，不急于解释','收起新叶札记，仍留着未解的问题'],
    flower:['端详山茶花','记下花瓣的形状','再看花瓣与叶片','收起花期札记'],
    fruit:['看山茶枝上的果实','记下果实的形态','再看果实与叶片','收起果期札记'],
    dormant:['看山茶枝叶','记下眼前枝叶的形态','再看看枝叶','收起本轮观察札记']
  };
  // The last private observation need not settle a botanical question.
  // Stage-specific choices leave the four-step project and its evidence intact.
  const flowerClosing = {
    shoot:'收起小芽札记；不急着给它定名',
    leaf:'收起新叶札记；把尚不明白的叶脉留待日后再看',
    flower:'收起花期札记；今日只想再欣赏片刻，不另作解释',
    fruit:'收起果期札记；不凭今日的形态推断成熟的日子',
    dormant:'收起枝叶札记；暂不推断何时会有新芽'
  };
  function flowerLine(h, who, actor, g, slot, n, fallback) {
    if (who !== '直义' || actor.scene !== 'veranda' || !Object.hasOwn(flowerSteps,actor.observed)) return fallback;
    const line = flowerSteps[actor.observed][n] || fallback;
    if (n === 3 && random(slot,(h.seed || '')+'flower-closing') < .4) return flowerClosing[actor.observed];
    if (n !== 2) return line;
    const today = Date.parse(g.date);
    const prev = h.recent.findLast(row => row?.id === 'flowers' && row.participants?.includes(who) &&
      Object.hasOwn(flowerSteps,row.fact) && today-Date.parse(row.date)>=DAY && today-Date.parse(row.date)<=7*DAY);
    if (!prev) return line;
    // Compare two witnessed stages, without claiming that the small shoot was a camellia.
    return prev.fact === actor.observed
      ? line+'；与前次札记对照，仍愿意多看一回'
      : line+'；发现与前次所记的形态不同，先记下差别';
  }

  // A second ink study is an optional continuation of an actual earlier drawing,
  // not a promise from conversation or a guess about an unwitnessed plant.
  function priorPlantSketch(h, who, g, slot) {
    const today = Date.parse(g.date);
    return h.recent.findLast(row => row?.id === 'flowers' && row.source === 'simulation' &&
      row.participants?.length === 1 && row.participants[0] === who &&
      row.fact === row.plantSketch && Object.hasOwn(flowerSteps,row.plantSketch) &&
      Number.isInteger(row.slot) && row.slot < slot &&
      today-Date.parse(row.date)>=DAY && today-Date.parse(row.date)<=7*DAY);
  }

  function flowerSketch(h, who, actor, g, slot, n) {
    if (who !== '直义' || actor.id !== 'flowers' || actor.scene !== 'veranda' ||
        !Object.hasOwn(flowerSteps,actor.observed)) return null;
    if (n === 1) return random(slot,(h.seed || '')+'plant-sketch') < .65 ? actor.observed : null;
    if (n !== 2) return null;
    const prior = priorPlantSketch(h,who,g,slot);
    if (!prior) return null;
    const chance = prior.plantSketch === actor.observed ? .25 : .55;
    return random(slot,(h.seed || '')+'plant-sketch-return') < chance ? actor.observed : null;
  }

  // A private drawing only becomes shared knowledge after its owner offers it
  // and the other brother accepts. Use the existing dated event history.
  function sharePlantSketch(h, g, slot) {
    const b=h.actors?.['尊氏'], t=h.actors?.['直义'];
    const at=a=>a?.status==='active' && a.scene==='veranda' && a.intent!=='routine';
    if(!['morning','noon','afternoon'].includes(g.period) ||
       !['clear','cloudy'].includes(g.weather?.kind) || h.invitation ||
       !at(b)||!at(t)||!['rest','look','birds'].includes(b.id)||
       !['rest','look','flowers'].includes(t.id)||h.recent.some(e=>e.slot===slot))return;
    const today=Date.parse(g.date);
    const offers=[...(h.milestones||[]),...h.recent].filter(e=>
      e.source==='simulation' && ['plant-sketch-seen','plant-sketch-decline'].includes(e.id) &&
      e.scene==='veranda' && e.participants?.length===2 && people.every(w=>e.participants.includes(w)));
    const lastOffer=offers.reduce((last,e)=>Math.max(last,Date.parse(e.date)||0),0);
    const prior=h.recent.findLast(e=>e?.id==='flowers' && e.source==='simulation' &&
      e.participants?.length===1 && e.participants[0]==='直义' &&
      e.fact===e.plantSketch && Object.hasOwn(flowerSteps,e.plantSketch) &&
      Number.isInteger(e.slot) && e.slot<slot &&
      today-Date.parse(e.date)>=DAY && today-Date.parse(e.date)<=7*DAY &&
      Date.parse(e.date)>lastOffer);
    if(!prior || random(slot,(h.seed||'')+'plant-sketch-offer')>=.12)return;
    const accept=random(slot,(h.seed||'')+'plant-sketch-reply')<.67;
    const subject=prior.plantSketch;
    const caption={shoot:'小芽',leaf:'新叶',flower:'花瓣',fruit:'果实',dormant:'枝叶'}[subject];
    entry(h,g,slot,accept?
      {id:'plant-sketch-seen',text:'直义取出前些日子画的'+caption+'淡墨小图给兄长看。尊氏端详片刻，说墨色虽淡，形状却看得分明。直义又把纸收好。',participants:people.slice(),scene:'veranda',fact:'plant-sketch-view',sketchSubject:subject}:
      {id:'plant-sketch-decline',text:'直义问兄长要不要看一张小图。尊氏说想再静坐片刻。直义便仍将纸收着。',participants:people.slice(),scene:'veranda'});
  }

  // A private observation is not shared knowledge until its owner tells it.
  // Use only a recent completed observation, and allow a quiet refusal.
  function shareBirdObservation(h,g,slot) {
    if(!Number.isSafeInteger(slot)||slot<0||h.invitation||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g.weather?.kind)||
       h.recent.some(e=>e.slot===slot))return false;
    const at=a=>a?.status==='active'&&a.scene==='veranda'&&a.intent==='rest'&&
      ['rest','look','tea'].includes(a.id)&&Number.isSafeInteger(a.since)&&
      Number.isSafeInteger(a.until)&&a.since<=slot&&slot<a.until;
    if(!people.every(w=>at(h.actors?.[w])))return false;
    const reports=[...(h.milestones||[]),...h.recent].filter(e=>
      ['bird-observation-shared','bird-observation-declined'].includes(e.id)&&
      e.source==='simulation'&&e.scene==='veranda'&&e.participants?.length===2&&
      people.every(w=>e.participants.includes(w))&&Number.isSafeInteger(e.slot)&&e.slot<=slot);
    const last=reports.reduce((n,e)=>Math.max(n,e.slot),-Infinity);
    if(slot-last<3*96)return false;
    const words={building:'先前看见松枝间有鸟衔草',nesting:'先前看见鸟伏在巢里',empty:'先前看见鸟巢空了'};
    const prior=h.recent.findLast(e=>e.id==='birds'&&e.source==='simulation'&&e.done===true&&
      e.participants?.length===1&&e.participants[0]==='尊氏'&&Object.hasOwn(words,e.fact)&&
      Number.isSafeInteger(e.slot)&&e.slot>=0&&e.slot>last&&e.slot<slot&&
      slot-e.slot<=96&&[0,DAY].includes(Date.parse(g.date)-Date.parse(e.date)));
    if(!prior||random(slot,(h.seed||'')+'bird-observation-offer')>=.24)return false;
    const accept=random(slot,(h.seed||'')+'bird-observation-reply')<.67;
    entry(h,g,slot,accept?
      {id:'bird-observation-shared',scene:'veranda',participants:people.slice(),fact:'bird-report-'+prior.fact,
        text:'尊氏提起'+words[prior.fact]+'。直义听罢，问他是何时看见的。尊氏想了想，才答他。两人仍在廊下歇息。'}:
      {id:'bird-observation-declined',scene:'veranda',participants:people.slice(),
        text:'尊氏问直义可要听一件观鸟的小事。直义说想先静坐片刻。尊氏便也安静下来。'});
    return true;
  }

  // A real collected stone can become a small shared discovery. Keep its
  // provenance and position; the optional slot records only this witnessed event.
  function shareRoundStone(h,g,slot) {
    const stone=h.depth?.items?.stone;
    if(!stone||stone.author!=='尊氏'||stone.source!=='stream'||
       !Number.isSafeInteger(stone.slot)||stone.slot<0||stone.slot>=slot||
       h.invitation||
       !['morning','noon','afternoon'].includes(g.period)||
       h.recent.some(e=>e.slot===slot))return;
    const b=h.actors?.['尊氏'],t=h.actors?.['直义'];
    const at=a=>a?.status==='active'&&a.scene===stone.place&&a.since<=slot&&a.until>slot;
    if(!at(b)||!at(t))return;
    const veranda=stone.place==='veranda'&&!stone.position&&
      ['clear','cloudy'].includes(g.weather?.kind)&&
      ['rest','look','tea'].includes(b.id)&&['rest','look','tea'].includes(t.id);
    const study=stone.place==='study'&&(!stone.position||stone.position==='paper')&&
      Number.isSafeInteger(stone.firstUse)&&stone.firstUse<slot&&stone.firstUse>stone.slot&&
      b.id==='jizo'&&['reading','sutra'].includes(t.id);
    if(!veranda&&!study)return;
    // Recall only a witnessed encounter with this very stone. A missing or
    // malformed old-save marker is not evidence of a shared memory.
    if(stone.seenTogether!=null){
      const seen=stone.seenTogether;
      if(!Number.isSafeInteger(seen)||seen<=stone.slot||slot-seen<2*DAY/SLOT||
         stone.recalledTogether!=null)return;
      const witnessed=[...(h.milestones||[]),...h.recent].some(e=>
        e.slot===seen&&e.source==='simulation'&&e.id==='round-stone-seen'&&
        e.fact==='stone-seen'&&['veranda','study'].includes(e.scene)&&
        e.participants?.length===2&&people.every(w=>e.participants.includes(w)));
      if(!witnessed||random(slot,(h.seed||'')+'round-stone-recall')>=.12)return;
      stone.recalledTogether=slot;
      entry(h,g,slot,{id:'round-stone-recall',scene:stone.place,participants:people.slice(),
        fact:'stone-recalled',text:veranda?
          '尊氏看见圆石，笑说两人前些日子还一道端详过它。直义也记得，望了望那块石头，又继续歇息。':
          '直义看见压卷的圆石，想起两人曾一道端详过它，便向兄长提起。尊氏笑着应了一声，两人又各自低头做事。'});
      return;
    }
    if(random(slot,(h.seed||'')+'round-stone-seen')>=.24)return;
    stone.seenTogether=slot;
    entry(h,g,slot,{id:'round-stone-seen',scene:stone.place,participants:people.slice(),
      fact:'stone-seen',text:veranda?
        '尊氏拿起先前拾来的圆石，请直义看它不甚圆的一边。直义转过石头看了看，笑说原来那一边才有趣。两人仍将石头搁回原处。':
        '直义指着压卷的圆石，说这一面竟比另一面平些。尊氏凑近看了看，说捡来时倒没有留意。直义把石头仍放回卷角。'});
  }

  // Reviewing a real private drawing is not a second drawing or shared knowledge.
  function reviewPlantSketch(h, who, actor, g, slot, n, sketch) {
    if (sketch || n!==2 || who!=='直义' || actor.id!=='flowers' ||
        actor.scene!=='veranda' || !Object.hasOwn(flowerSteps,actor.observed)) return '';
    const prior=priorPlantSketch(h,who,g,slot);
    if (!prior || random(slot,(h.seed||'')+'plant-sketch-review')>=.45) return '';
    return prior.plantSketch===actor.observed
      ? '；取出旧日淡墨小图，对看纸上枝叶与眼前形态，今日只看不添笔'
      : '；取出旧日淡墨小图，细看未曾画下的变化，暂且不添笔';
  }

  // Recent completed drawings are memories, not additional physical keepsakes.
  // The first hung painting remains a separate, persistent object.
  function jizoLine(h,who,actor,g,slot,n,step) {
    if (who!=='尊氏'||actor.id!=='jizo'||actor.scene!=='study'||!step) return step;
    if (n===0 && random(slot,(h.seed||'')+'jizo-return')<.35) {
      const today=Date.parse(g.date);
      const past=row=>Number.isInteger(row?.slot)&&row.slot>=0&&row.slot<slot&&
        typeof row.date==='string'&&today-Date.parse(row.date)>=DAY;
      const recent=[...(h.milestones||[]),...(h.recent||[])].filter(row=>
        row?.id==='jizo'&&row.done===true&&row.source==='simulation'&&
        row.participants?.length===1&&row.participants[0]===who&&past(row)&&
        today-Date.parse(row.date)<=30*DAY).sort((a,b)=>b.slot-a.slot)[0];
      const p=h.depth?.items?.painting;
      const present=p?.author===who&&p.source==='study'&&p.place==='study'&&past(p);
      const hung=present&&typeof p.placed==='string'&&Date.parse(p.placed)>=Date.parse(p.date)&&
        Date.parse(p.placed)<today;
      if(recent&&present&&p.slot===recent.slot&&p.date===recent.date)
        return '先端详自己先前收笔的地藏画，再构思新一幅的姿态';
      // The wall is still part of his present surroundings even when he has newer memories.
      // Split the existing return chance; do not add a second opportunity to trigger it.
      if(hung&&(!recent||random(slot,(h.seed||'')+'jizo-wall-choice')<.25))
        return '抬头看了看墙上那幅旧地藏画，再低头构思新画';
      if(recent)
        return '想起不久前收笔的地藏画，换个姿态构思这一幅';
    }
    // The outline is an aesthetic choice too, even with no audience.
    if (n===1) {
      const choice=random(slot,(h.seed||'')+'jizo-outline-detail');
      if(choice<.25)return '先以淡墨定下身形，再画出轮廓';
      if(choice<.50)return '将画纸略转半面，顺着手腕自然的方向画出轮廓';
    }
    if (n===2) {
      const choice=random(slot,(h.seed||'')+'jizo-ink-detail');
      if(choice<.25)return '试了试较淡的墨色，再添上衣纹';
      if(choice<.50)return '顺着衣褶的走势添墨，特意留出几处纸白';
    }
    // Finishing is also an aesthetic decision, not another project step.
    if (n===3) {
      const choice=random(slot,(h.seed||'')+'jizo-finish-detail');
      if(choice<.25)return '将笔悬在纸上片刻，觉得再添反倒多了，便收笔';
      if(choice<.50)return '稍稍推远画纸，端详地藏的神情，满意地收笔';
    }
    return step;
  }

  // The final notebook line can compare two actual private observations.
  // A matching state is not proof that the water stayed the same in between.
  function streamLine(h,who,actor,g,slot,n,step) {
    if(who!=='直义'||actor.id!=='stream'||actor.scene!=='stream'||n!==2||
       !Number.isSafeInteger(actor.since)||actor.since<0) return step;
    const note=h.depth?.notes?.[who]?.water, latest=note?.latest;
    const valid=o=>o?.entity==='water'&&o.place==='stream'&&['high','low'].includes(o.fact)&&
      typeof o.date==='string'&&Number.isFinite(Date.parse(o.date))&&
      Number.isSafeInteger(o.slot)&&o.slot>=0&&o.slot<slot;
    if(!valid(latest)||latest.date!==g.date||latest.slot<actor.since) return step;
    const previous=[...(Array.isArray(note.previous)?note.previous:[]),...Object.values(note.question?.samples||{})]
      .filter(o=>valid(o)&&o.episode===latest.episode&&o.slot<latest.slot&&
        Date.parse(latest.date)-Date.parse(o.date)>=DAY&&Date.parse(latest.date)-Date.parse(o.date)<=14*DAY)
      .sort((a,b)=>b.slot-a.slot)[0];
    if(!previous) return step;
    return latest.fact===previous.fact
      ? '把今日与前次的水位札记并列，所见相同；中间的变化仍不知'
      : '把今日与前次的水位札记并列，记下两次所见的差别，暂不推断何时改变';
  }

  // An empty or inactive nesting episode need not make watching a failed task.
  // Use the actor's captured stage, not a new claim that no birds exist.
  function birdLine(h,who,actor,slot,n,step) {
    if(who!=='尊氏'||actor.id!=='birds'||actor.scene!=='veranda'||
       !['away','empty'].includes(actor.observed))return step;
    if(n===0)return '在廊下留意松枝间的动静';
    if(n===1)return '静坐片刻，看看松枝间是否有动静';
    if(n===2)return random(slot,(h.seed || '')+'bird-quiet-watch')<.5
      ? '望着松枝在风里轻摇，觉得这样坐一会儿也好'
      : '在廊下安静坐了一会儿，便结束这一轮观鸟';
    return step;
  }

  // The stone must really have been used as a paperweight today.
  // A fallen or displaced stone is not available, nor is an unknown legacy object.
  function readingLine(h,who,actor,g,slot,n,step) {
    if(who!=='直义'||actor.id!=='reading'||actor.scene!=='study')return step;
    // Reading for its own sake: two possible ways of attending to this passage.
    // Only a completed real project interval earns the existing single step.
    if(n===1 && step && actor.status==='active' && actor.intent==='project' &&
       Number.isSafeInteger(slot)&&slot>=0 &&
       Number.isSafeInteger(actor.since)&&actor.since<slot &&
       Number.isSafeInteger(actor.until)&&actor.until>actor.since&&actor.until<=slot){
      const choice=random(slot,(h.seed||'')+'reading-attention');
      if(choice<.25)return '回读方才的一段，想一想前后文如何相接';
      if(choice<.50)return '在一处尚未读明白的地方停了片刻，且不急着下结论';
    }
    if(n!==2)return step;
    const stone=h.depth?.items?.stone, use=stone?.uses?.[who];
    if(stone?.author!=='尊氏'||stone.source!=='stream'||stone.place!=='study'||
       (stone.position!==undefined&&stone.position!=='paper')||
       !Number.isSafeInteger(stone.slot)||stone.slot<0||
       !Number.isSafeInteger(stone.firstUse)||stone.firstUse<=stone.slot||stone.firstUse>=slot||
       stone.useDate!==g.date||use?.last!==g.date||!(use.count>0))return step;
    return random(slot,(h.seed||'')+'reading-paperweight')<.5
      ? '借案上圆石压住卷角，继续读下去'
      : step;
  }

  // Copying a sutra is a private practice, not a measure of merit or a shared event.
  function sutraLine(h,who,actor,slot,n,step) {
    if(who!=='直义'||actor.id!=='sutra'||actor.scene!=='study'||n!==1||
       !Number.isSafeInteger(slot)||slot<0||!step)return step;
    const choice=random(slot,(h.seed||'')+'sutra-copy-detail');
    if(choice<.25)return '核对经卷原文与方才抄下的数行，再继续落笔';
    if(choice<.50)return '略放慢笔势，留意字与字之间的疏密，抄写数行';
    return step;
  }

  // A stone can appeal to its finder without being useful or perfectly round.
  // Record only the real comparison interval, not a second collected object.
  function stoneChoiceLine(h,who,actor,slot,n,step) {
    if(who!=='尊氏'||actor.id!=='stones'||actor.scene!=='stream'||n!==1||!step||
       actor.status!=='active'||actor.intent!=='project'||
       !Number.isSafeInteger(slot)||slot<0||
       !Number.isSafeInteger(actor.since)||actor.since>=slot||
       !Number.isSafeInteger(actor.until)||actor.until<=actor.since||actor.until>slot)return step;
    const choice=random(slot,(h.seed||'')+'stone-shape-attention');
    if(choice<.25)return '将石头在掌中转了转，觉得不甚圆的一面反倒有趣';
    if(choice<.50)return '不急着挑最圆的石头，先留意握在手中的分量';
    return step;
  }

  function finish(h, who, actor, g, slot) {
    const project = projects.find(p => p.id === actor.id);
    if (!project) return;
    const current = h.active[who];
    if (!current || current.id !== project.id || current.date === g.date || h.worked[who]===g.date) return;
    const step = project.steps[current.n];
    const sketch = flowerSketch(h,who,actor,g,slot,current.n);
    const line = project.id === 'flowers' && step ? flowerLine(h,who,actor,g,slot,current.n,step)+(sketch?(current.n===2?'，又以淡墨描下眼前的形态':'，顺手以淡墨描了几笔'):reviewPlantSketch(h,who,actor,g,slot,current.n,sketch)) : project.id === 'jizo' ? jizoLine(h,who,actor,g,slot,current.n,step) : project.id === 'stream' ? streamLine(h,who,actor,g,slot,current.n,step) : project.id === 'birds' ? birdLine(h,who,actor,slot,current.n,step) : project.id === 'reading' ? readingLine(h,who,actor,g,slot,current.n,step) : project.id === 'stones' ? stoneChoiceLine(h,who,actor,slot,current.n,step) : project.id === 'sutra' ? sutraLine(h,who,actor,slot,current.n,step) : step;
    if (!line) return;
    current.n++;
    current.date = g.date;
    h.worked[who]=g.date;
    h.counts[project.id] = (h.counts[project.id] || 0) + 1;
    const done = current.n === project.steps.length;
    const details = {shoot:'新芽',leaf:'新叶',flower:'山茶花开了',fruit:'山茶结了果',building:'松枝间有鸟衔草',nesting:'鸟在巢里',empty:'鸟巢空了'};
    const observation = details[actor.observed];
    const row = entry(h,g,slot,{id:project.id,text:who+' · '+line+(observation?'。'+observation:''),done,participants:[who],fact:actor.observed,plantSketch:sketch});
    if (done) {
      Depth.made(h,project,g,slot);
      delete h.active[who];
      h.completed[project.id] = g.date;
      h.traces[project.id] = (h.traces[project.id] || 0) + 1;
      h.objects[project.id] = {slot,date:row.date,author:who,place:project.id === 'stones' ? 'veranda' : 'study',count:h.traces[project.id]};
    }
  }

  // A quarter hour in the existing hall. Only the chosen observance is persisted.
  const rites={
    bloom:['供花','尊氏将花枝向佛前转了半面。','花向灯前，影落袖间。'],
    road:['为行旅祈愿','尊氏合掌，愿暮行的人都有宿处。','山路远，留一盏灯。'],
    lamp:['礼敬地藏','尊氏向地藏低首，静看灯芯。','一灯照石，石亦温。'],
    sutra:['展卷诵经','直义展开经卷，低声诵读。','卷中一行，读罢闻松。'],
    still:['静坐','直义静坐，任檐外的声响来去。','风过空堂，不必追。'],
    beads:['持珠默念','直义缓缓移过一颗念珠。','一珠过指，香灰自落。']
  };
  function holyDay(g){
    const l=g.lunar;
    if(!l||l.leap)return '';
    return ({'4-8':'佛诞','7-15':'盂兰盆','12-8':'成道会','2-15':'涅槃会'})[l.month+'-'+l.day]||
      ([8,14,15,23,29,30].includes(l.day)?'斋日':'');
  }
  const exchanges={
    sleeve:['直义「兄上若要进来，便进来。」','尊氏「直义，你已有神通了么？」','直义「您的衣袖擦了三次柱子。」'],
    lap:['猫绕过圆座，在直义膝头睡熟了。','尊氏「还未坐完么？」','直义「……它尚未醒。」'],
    solo:['猫将尾巴拢到鼻尖，伏在直义膝上。','直义原想起身，又把手轻轻放下。'],
    wait:['尊氏先行礼毕，退到门边。','他把直义的履物摆正，坐在一边等。'],
    leave:['尊氏看见直义还在静坐，放轻了脚步。','他掩上半扇门，先到堂外去了。'],
    cake:['尊氏把最后一块饼推给直义。','直义「兄上自用便是。」　尊氏「当真不要？」','直义「……切作两半。」'],
    wrap:['尊氏「风这样冷，给你一块暖布。」','直义「兄上，何至于此。」'],
    wear:['昨日那块暖布，今日直义到底披上了。'],
    praise:['直义在兄长画的地藏旁题了一行小字。','「山径无人处，犹有一灯明。」']
  };
  function bedside(h,g,slot,state){
    if(state.story||state.storyCaption||Object.keys(state.away||{}).length)return;
    const sleep=Company?.current(state,g)?.sleep;
    if(!sleep)return;
    const log=h.practice||={notes:[],last:{}};
    const morning=g.minutes<450;
    const id=morning?'wash':sleep.bro?'quilt':'talk';
    if(sleep.tada||morning&&!sleep.bro||slot-log.last[id]<96*6||random(slot,(h.seed||'')+id+'寝所')>.18)return;
    const lines=morning?['直义轻手起身盥洗。尊氏翻了个身，仍未醒。']:
      sleep.bro?['兄长睡熟了，直义替他把滑下的被角掖好。']:
      ['尊氏「直义，你睡了么？」','直义「……兄上还有哪一句没说完？」'];
    log.notes.push({id,date:g.date,slot,scene:'bedroom',lines});
    log.notes=log.notes.slice(-24);
    log.last[id]=slot;
  }
  function practice(h,g,slot,state){
    const b=h.actors['尊氏'],t=h.actors['直义'];
    if(!visible(state)||state.storyCaption)return;
    const log=h.practice||={notes:[],last:{}};
    const roll=k=>random(slot,(h.seed||'')+'堂前'+k);
    function note(id,lines,scene,solo=false){
      log.notes.push({id,slot,date:g.date,lines,scene,solo});
      log.notes=log.notes.slice(-24);
      log.last[id]=slot;
    }
    const due=(id,days)=>slot-(log.last[id]??-Infinity)>=96*days;
    const both=t.scene===b.scene;
    const winter=g.season.name==='冬';
    if(both&&t.scene==='veranda'&&t.id==='tea'&&b.id==='tea'&&due('cake',16)&&!holyDay(g)&&roll('饼')<.38)
      note('cake',exchanges.cake,'veranda');
    if(winter&&both&&t.scene==='veranda'&&['rest','tea','look'].includes(t.id)&&['tea','rest','look'].includes(b.id)&&log.last.cake!==slot&&due('wrap',25)&&roll('衣')<.28){
      log.clothDay=h.ecologyDay+1;
      note('wrap',exchanges.wrap,'veranda');
    }
    if(h.ecologyDay===log.clothDay&&t.scene==='veranda'&&due('wear',1))note('wear',exchanges.wear,'veranda',true);
    const painting=h.depth?.items?.painting;
    if(painting?.shown&&!painting.placed&&!painting.verse&&t.scene==='study'&&['sutra','reading'].includes(t.id)&&roll('赞')<.36){
      painting.verse=exchanges.praise[1];
      note('praise',exchanges.praise,'study',true);
    }
    if(t.riteSlot!==slot&&b.riteSlot!==slot)return;
    const ritual=holyDay(g);
    if(ritual&&log.observed!==g.date){
      log.observed=g.date;
      const who=b.riteSlot===slot?'尊氏':'直义';
      note('calendar',[ritual+' · '+who+({'佛诞':'以净水供佛。','盂兰盆':'为亡者追善。','成道会':'在灯下静坐。','涅槃会':'默念无常。'}[ritual]||'于佛前合掌，自省一日言行。')],'shrine',true);
    }
    if(t.riteSlot!==slot)return;
    const hour=g.period==='morning'?'晨课':g.minutes>=930?'晚课':'日间';
    if(t.rite==='sutra'){
      log.readings=(log.readings||0)+1;
      t.section=log.readings;
    }
    if(log.tended!==g.date&&roll('水')<.48){
      log.tended=g.date;
      t.tend=roll('具')<.5?'换过净水':'拭净香炉边沿';
    }
    t.office=hour;
    if(t.rite!=='still')return;
    const together=b.riteSlot===slot;
    const cat=h.garden.cat;
    const nearby=['study','veranda'].includes(cat.scene)&&cat.action!=='pounce'&&cat.action!=='sleep';
    const quiet=Inner.social(h,'直义')<-.18;
    let kind;
    if(together&&!quiet&&due('sleeve',5)&&log.last.sleeve>(log.last.lap||0)) {
      // Give a wakeful cat the first opportunity after the sleeve incident.
      if(nearby&&due('lap',4))kind='lap';
    }
    if(!kind&&together&&!quiet&&due('sleeve',4)&&roll('袖')<.64)kind='sleeve';
    if(!kind&&(!together||!quiet)&&nearby&&due('lap',4)&&due('solo',2)&&roll('膝')<(together ? .8 : winter ? .55 : .35))kind=together?'lap':'solo';
    if(!kind&&together&&due('wait',3)&&due('leave',3))kind=quiet?'leave':roll('等')<.68?'wait':null;
    if(!kind)return;
    const lines=exchanges[kind].slice();
    if(kind==='sleeve'){
      const tired=h.household.persons['直义'].effort>=h.household.persons['直义'].restThreshold;
      log.resume=tired||roll('再坐')<.27?'later':'now';
      lines.push(log.resume==='later'?'直义舒开双膝，余下的功课改日再续。':'直义忍住笑，重新坐定。');
      if(log.resume==='later')log.deferred=g.date;
    }
    note(kind,lines,'shrine',kind==='solo');
  }
  function moment(state,ms){
    const h=state.livingHistory,r=h?.practice?.notes?.at(-1);
    if(!r||!Array.isArray(r.lines)||r.slot!==Math.floor(ms/SLOT)||state.story||state.storyCaption||Object.keys(state.away||{}).length)return;
    if(r.scene==='bedroom')return ms-r.slot*SLOT<180000?r:null;
    if(!visible(state)||!exchanges[r.id])return;
    if(h.actors['直义'].scene!==r.scene||(!r.solo&&h.actors['尊氏'].scene!==r.scene))return;
    const age=ms-r.slot*SLOT;
    const early=['wrap','wear','cake','praise'].includes(r.id);
    if(age<(early?0:90000)||age>=780000)return;
    return {...r,lap:r.id==='lap'||r.id==='solo'};
  }
  function hall(state,h,g,slot){
    if(state.story||state.storyCaption||Object.keys(state.away||{}).length||['rain','snow'].includes(g.weather.kind))return;
    for(const who of people){
      const a=h.actors[who];
      if(a?.status!=='active'||a.scene!=='shrine'||a.id!=='incense')continue;
      const leaves=h.hallLeaves||[],prior=leaves.slice().reverse().find(r=>r.who===who);
      const elder=who==='尊氏',morning=g.period==='morning';
      const choices=(elder?['road','lamp','bloom',morning?'lamp':'road']:
        ['sutra','still','beads',morning?'sutra':'still']).filter(id=>id!==prior?.id);
      let id=choices[Math.floor(random(slot,who+'佛前'+(h.seed||''))*choices.length)];
      if(!elder&&h.practice?.deferred&&h.practice.deferred!==g.date){
        id='still';delete h.practice.deferred;
      }
      delete a.section;delete a.tend;delete a.office;
      a.rite=id;
      a.riteSlot=slot;
      if(prior?.date===g.date)continue;
      leaves.push({date:g.date,slot,who,id,season:g.season.name,paired:people.every(w=>h.actors[w]?.scene==='shrine'&&h.actors[w].status==='active')});
      h.hallLeaves=leaves.slice(-12);
    }
  }
  function observance(actor,ms){
    const rite=rites[actor?.rite];
    const age=ms-actor?.riteSlot*SLOT;
    if(!Array.isArray(rite)||actor.status!=='active'||actor.id!=='incense'||actor.scene!=='shrine'||!(age>=0&&age<SLOT))return;
    if(age<90000)return {action:'焚香合掌',line:actor.tend?actor.tend+'，焚香。':'焚香，合掌。',pose:'sit'};
    // After the closing bow, lower the hands and remain seated briefly. No new rite or progress.
    if(age>=870000)return {action:'礼毕稍坐',line:'礼毕，放下双手，静坐片刻。',pose:'watch'};
    if(age>=780000)return {action:'礼毕低首',line:'低首一礼。',pose:'sit',bow:true};
    // Let the painter watch the lamp quietly, with hands lowered, before returning to prayer.
    if(actor.rite==='lamp'&&age>=540000&&age<660000)return {action:'静观灯火',line:'放下合掌的双手，静静看着灯火。',pose:'watch'};
    // The fingers may rest briefly during bead recitation; silence and the chosen rite remain.
    if(actor.rite==='beads'&&age>=690000&&age<720000)return {action:'持珠稍歇',line:'指间稍歇，仍默然端坐。',pose:'watch'};
    // A brief quiet interval after reading, before the existing closing bow. No new rite or saved progress.
    if(actor.rite==='sutra'&&age>=750000)return {action:'掩卷静坐',line:'暂且掩卷，静坐片刻。',pose:'sit'};
    return {action:rite[0],line:(actor.office?actor.office+' · ':'')+(actor.section?'诵读第'+actor.section+'段。':rite[1].slice(2)),pose:actor.rite==='sutra'?'read':actor.rite==='still'?'watch':'sit',flower:actor.rite==='bloom'};
  }

  // One optional memory, measured in simulation slots even during catch-up.
  // A private stop on a walk already chosen. Never route these words through entry().
  function visitStone(state,h,g,slot){
    if(!visible(state)||state.storyCaption||h.invitation||['rain','snow'].includes(g.weather.kind))return;
    const who=people.find(w=>h.actors[w].id==='listen'&&h.actors[w].scene==='stream');
    if(!who||people.some(w=>w!==who&&h.actors[w].scene==='stream'))return;
    const rows=h.stoneWords||[],mine=rows.filter(r=>r.who===who);
    if(slot-rows.at(-1)?.slot<12||mine.at(-1)?.date===g.date)return;
    const elder=who==='尊氏',used=mine.slice(-2).map(r=>r.id);
    const events=elder?{decline:'later','sleeve-6':'book','sleeve-8':'pat','sleeve-16':'cat','sleeve-14':'page'}:
      {'tea-together':'tea','hearth-together':'fire','sleeve-9':'tea','sleeve-13':'willow','portrait-seen':'portraitGlad','portrait-question':'portraitGlad'};
    const source=h.recent.slice().reverse().find(e=>e.slot<slot&&slot-e.slot<=96&&
      (e.id!=='decline'||e.participants?.[0]===who)&&people.every(w=>e.participants?.includes(w))&&events[e.id]&&!used.includes(events[e.id])&&
      (!e.id.startsWith('sleeve-')||h.banter?.slot===e.slot)&&!mine.some(r=>r.sourceSlot===e.slot));
    const draw=k=>random(slot,(h.seed||'')+who+'漱玉'+k);
    // Letters are opened only by the addressee, on a later, already chosen solo walk.
    const note=h.stoneInbox?.[who];
    const remembered=mine.slice().reverse().find(r=>(r.reply==='ink'||r.letter)&&r.date!==g.date&&!r.recalled&&
      slot-r.slot<=14*96&&/我.{0,6}(累了|好累|很累|委屈|不开心|难过|心烦|失眠)/.test(r.ink||r.letter));
    if(note?.slot<slot||remembered&&draw('惦念')<.55){
      const row={who,date:g.date,slot};
      if(note?.slot<slot){
        row.id=elder?'broNote':'tadaNote';
        row.letter=note.text;
        row.sent=note.slot;
        delete h.stoneInbox[who];
      }else{
        row.id=elder?'broRecall':'tadaRecall';
        remembered.recalled=true;
      }
      rows.push(row);
      h.stoneWords=rows.slice(-12);
      h.actors[who].stoneVisit=slot;
      return;
    }
    if(draw('来')>=(source ? .85 : .32))return;
    const pool=(elder?['draw','water','stone','nap']:['read','listen','slow','pray']).filter(id=>!used.includes(id));
    const id=source?events[source.id]:pool[Math.floor(draw('话')*pool.length)];
    rows.push({who,slot,date:g.date,id,...(source?{sourceSlot:source.slot}:{})});
    h.stoneWords=rows.slice(-12);
    h.actors[who].stoneVisit=slot;
  }

  function mischief(h,g,slot,catAway){
    const old=h.banter;
    if(old?.pending && slot-old.slot>192)old.pending=false;
    if(h.invitation||!people.every(w=>{
      const a=h.actors[w];
      return a?.status==='active'&&a.scene==='veranda'&&['rest','look','tea'].includes(a.id);
    }))return;
    const roll=k=>random(slot,h.inner.seed+'袖'+k);
    const tired=people.some(w=>h.household.persons[w].effort>=h.household.persons[w].restThreshold);
    const mood=Inner.social(h,'直义');
    const cat=!catAway&&h.garden.cat.scene==='veranda'&&h.garden.cat.action==='near';
    let act;
    if(h.banter?.pending){
      if(slot-old.slot<3||tired||mood<-.32)return;
      act=g.weather.kind==='rain'?11:cat?10:g.period==='morning'&&old.date!==g.date?12:9;
    }else{
      if(tired||mood<-.22||slot-(old?.slot??-Infinity)<288||roll('缘')>.31)return;
      const options=[6,7,13,14,15];
      if(mood>-.14)options.push(8,8,8);
      if(cat)options.push(16);
      const pool=options.filter(n=>n!==h.lastTease);
      act=pool[Math.floor(roll('戏')*pool.length)];
      h.lastTease=act;
    }
    const pending=[6,7,13,14].includes(act);
    h.banter={act,date:g.date,slot,pending};
    const text=[
      '尊氏探头偷看，直义把书卷挪开了半尺。','碟里最后一块饼不见了。直义看了看兄长的嘴角。',
      '尊氏凑过来，倒被直义摸了摸头。','尊氏送来两盏茶。直义把书箱挪开，让出身边的位置。',
      '尊氏托猫传话。直义听完，连人带猫都留了下来。','雨落在檐头，尊氏轻轻牵住了直义的袖口。两人坐下听雨。',
      '直义把兄长惯用的茶碗摆在身边，等他来坐。','尊氏把柳叶搁在直义头顶。直义将它夹进书里。',
      '尊氏学直义说话，直义只翻了一页书。','尊氏装睡，听到点心二字便睁了眼。',
      '尊氏要找坐垫，直义指了指坐得端端正正的猫。'
    ][act-6];
    entry(h,g,slot,{id:'sleeve-'+act,text,participants:people,scene:'veranda'});
  }
  function tick(h, g, slot, blocked, catAway=false) {
    const day = Math.floor((slot * SLOT + JST) / DAY);
    if (h.ecologyDay !== day) {
      ecology(h,g,day,slot);
      h.ecologyDay = day;
    }
    Depth.grow(h,g,slot,entry);
    Culture.bloom(h,g,day,slot,entry);
    if (!blocked) Culture.twilight(h,g,day,slot,entry,random);
    const daylight = ['morning','noon','afternoon'].includes(g.period);
    const wet = ['rain','snow'].includes(g.weather.kind);
    if (!daylight) {
      // The cat chooses a sheltered warm floor on some wet, cold evenings.
      // One deterministic choice per JST day, independent of conversation and
      // player presence. Retain the ordinary veranda sleep and 21:00 bedtime.
      const warm = !blocked && !catAway && wet && hearthSeason(g) &&
        g.period==='night' && Number.isFinite(g.minutes) && g.minutes>=12*60 && g.minutes<21*60 &&
        random(day,'cat-winter-hearth')<.78;
      Object.assign(h.garden.cat,{action:'sleep',scene:warm?'robata':'veranda'});
    }
    else if (!blocked) Depth.daylight(h,g,slot,day,wet,random,entry,catAway);
    const actors = h.actors;
    if (blocked || !daylight) {
      for (const who of people) if (actors[who]) actors[who].status = 'interrupted';
      h.invitation = null;
      return;
    }
    for (const who of people) {
      const actor = actors[who];
      if (!actor || actor.status !== 'active') continue;
      if (wet && ['stream','pines','shrine','kakei'].includes(actor.scene)) actor.status = 'interrupted';
      else if (slot >= actor.until) {
        finish(h,who,actor,g,slot);
        actor.status = 'ended';
        if (actor.intent === 'invite' && h.invitation?.from !== who) actor.intent = 'rest';
      }
    }
    if (h.invitation?.slot < slot) {
      const {from,to,id,scene} = h.invitation;
      const recipient = actors[to];
      const sender = actors[from];
      const accepted = !Daily.next(h,from,g) && !Daily.next(h,to,g) && sender?.id === id && recipient?.status !== 'active' &&
        !(wet && ['stream','pines','shrine'].includes(scene)) && random(slot,to+'reply') < 0.72+Inner.social(h,to)*.2;
      h.invitation = null;
      h.response = {slot,from:to,to:from,accepted};
      if (accepted) {
        actors[from] = {...sender,status:'active',until:slot+1,intent:'share'};
        actors[to] = {...actors[from],intent:'join'};
        const text = id === 'tea' ? from+'沏了一壶茶，两人在廊下各饮一盏。' :
          id === 'listen' ? '兄弟在溪边一同听了片刻水声。' :
          id === 'pine-watch' ? '两人沿松径走了片刻，抬头看树梢。' :
          id === 'hearth' ? '两人在炉端相对而坐，添了一根柴，看火慢慢旺起来。' :
          id === 'incense' ? '两人在小佛堂并坐，焚了一炉香，在地藏前合掌片刻。' : '兄弟一同在廊下看了一会儿庭院。';
        h.habits[id+'-together'] = (h.habits[id+'-together'] || 0) + 1;
        entry(h,g,slot,{id:id+'-together',text,participants:[from,to],fact:id});
        Depth.observe(h,g,slot,day,random,entry,catAway);
        Culture.daylight(h,g,day,slot,entry,random,catAway);
        return;
      }
      entry(h,g,slot,{id:'decline',text:to+'想先做自己的事，'+from+'便自行去了。',participants:[from,to]});
    }
    for (const who of people) {
      if (actors[who]?.status === 'active') continue;
      const due=Daily.next(h,who,g);
      if(due){
        actors[who]=Daily.start(h,who,due,g,slot);
        continue;
      }
      const previous = actors[who];
      const pausedProject = h.worked[who]!==g.date && previous?.status === 'interrupted' && h.active[who]?.id === previous.id &&
        !(wet && ['stream','pines'].includes(previous.scene));
      let p = pausedProject ? projects.find(p => p.id === previous.id) : select(h,who,g,slot);
      // A rest already chosen for oneself may become listening to the rain.
      // This is not another competing project, and never asks the other to join.
      if(p.id==='rest'&&g.weather.kind==='rain'&&random(slot,(h.seed||'')+who+'rain-listen')<.25)
        p=ordinary['rain-listen'];
      p=akaChoice(h,who,g,slot,p);
      const existing = h.active[who];
      if (existing && existing.id !== p.id) {
        h.paused[existing.id] = existing;
        delete h.active[who];
      }
      if (p.who) {
        const resume = h.active[who] || h.paused[p.id];
        h.active[who] = resume || {id:p.id,n:0};
        delete h.paused[p.id];
      }
      const observed = p.id === 'flowers' ? h.garden.plant.stage : p.id === 'birds' ? h.garden.bird.stage : null;
      actors[who] = {id:p.id,scene:Culture.relocate(h,p,who,g),attention:subjects[p.id] || (p.id==='pine-watch'?'bird':p.id),observed,
        intent:p.who ? 'project' : 'rest',status:'active',since:slot,until:slot+(p.who ? 2 : 1)};
      const to = people.find(person => person !== who);
      if (!(h.banter?.pending && slot-h.banter.slot<3) && !h.invitation && !p.who && !['rest','rain-listen','aka'].includes(p.id) && random(slot,who+'invite') < 0.38+Inner.social(h,who)*.16) {
        h.invitation = {from:who,to,id:p.id,scene:p.scene,slot};
        actors[who].intent = 'invite';
      }
    }
    if(people.some(w=>actors[w]?.id==="nap"))return;
    Depth.observe(h,g,slot,day,random,entry,catAway);
    if(!people.some(w=>actors[w]?.intent==="routine"))Culture.daylight(h,g,day,slot,entry,random,catAway);
    if (pathEncounter(h,g,slot)) {
      h.pathMeeting=g.date;
      entry(h,g,slot,{id:'path-meeting',text:'两人各自上了松径，在拐弯处碰见，便顺道走了一段。',
        participants:people,fact:'path-encounter',scene:'pines'});
    }
    if (!catAway && h.garden.cat.scene==='veranda' && h.garden.cat.action === 'pounce' && people.every(who => actors[who].scene === 'veranda') &&
        (h.lastCatDay ?? -Infinity) + 3 < day && h.garden.bird.stage !== 'away') {
      h.lastCatDay = day;
      h.habits['cat-watch'] = (h.habits['cat-watch'] || 0) + 1;
      entry(h,g,slot,{id:'cat-watch',text:'两人看见猫伏在廊边，松枝一动，它却扑向了落叶。',
        participants:people,fact:'cat-leaf'});
    }
  }

  // Ordinary pine walks last exactly one slot. A genuine independent overlap
  // therefore has two current starts, not two starts one slot apart.
  function pathEncounter(h,g,slot) {
    return h?.pathMeeting!==g?.date && Number.isSafeInteger(slot) && slot>=0 &&
      ['morning','noon','afternoon'].includes(g?.period) &&
      ['clear','cloudy'].includes(g?.weather?.kind) && !h?.invitation &&
      people.every(who=>{
        const a=h?.actors?.[who];
        return a?.id==='pine-watch' && a.scene==='pines' && a.status==='active' &&
          a.intent==='rest' && a.since===slot && a.until>slot;
      });
  }

  // A shared place need not mean a shared task. Record actual independent
  // projects, never an invitation or a guessed memory.
  function streamParallel(h,g,slot) {
    return Number.isSafeInteger(slot) && slot>=0 &&
      ['morning','noon','afternoon'].includes(g?.period) &&
      ['clear','cloudy'].includes(g?.weather?.kind) &&
      !(h?.milestones||[]).some(e=>e.id==='stream-parallel' && e.date===g.date) &&
      people.every(who=>{
        const a=h?.actors?.[who];
        return a?.id===(who==='尊氏'?'stones':'stream') && a.scene==='stream' &&
          a.status==='active' && a.intent==='project' && a.since<=slot && a.until>slot;
      });
  }

  // Two independent garden projects may share the veranda without turning
  // either into a joint task. Keep the record sparse and replay-safe.
  function recordGardenParallel(h,g,slot) {
    if(!Number.isSafeInteger(slot)||slot<0||!['morning','noon','afternoon'].includes(g?.period)||
       typeof g.date!=='string'||h.invitation||
       (h.milestones||[]).some(e=>e.id==='garden-parallel'&&
         (e.date===g.date||(Number.isSafeInteger(e.slot)&&e.slot<=slot&&slot-e.slot<3*96))))return false;
    if(!people.every(who=>{
      const a=h.actors?.[who];
      return a?.id===(who==='尊氏'?'birds':'flowers')&&a.scene==='veranda'&&
        a.status==='active'&&a.intent==='project'&&Number.isSafeInteger(a.since)&&
        Number.isSafeInteger(a.until)&&a.since<=slot&&slot<a.until;
    }))return false;
    entry(h,g,slot,{id:'garden-parallel',scene:'veranda',participants:people.slice(),
      fact:'garden-parallel',text:'尊氏留意庭中有没有鸟儿飞来，直义在廊下观察花木。两人各自看着自己感兴趣的东西。'});
    return true;
  }

  // A real finished tea interval may lead to an independent, unhurried activity.
  // Only describe a transition already selected by tick; never select it here.
  function teaGardenTransition(h,g,slot,who,previous){
    if(!people.includes(who)||!Number.isSafeInteger(slot)||slot<1||
       !['morning','noon','afternoon'].includes(g?.period)||
       typeof g.date!=='string'||h?.invitation||
       previous?.id!=='tea'||previous.scene!=='veranda'||previous.intent!=='rest'||
       previous.status!=='active'||previous.since!==slot-1||previous.until!==slot)return null;
    const next=h.actors?.[who];
    if(next?.scene!=='veranda'||next.intent!=='rest'||next.status!=='active'||
       next.since!==slot||next.until!==slot+1||
       !['rest','look','rain-listen'].includes(next.id)||
       (next.id==='rain-listen'&&g.weather?.kind!=='rain')||
       (h.recent||[]).some(e=>e.id==='tea-garden-transition'&&e.date===g.date&&e.participants?.includes(who)))return null;
    const line=next.id==='rain-listen'?'茶歇过后，仍坐在廊下听檐雨。':
      next.id==='look'?'饮茶之后，在原处看看庭院。':'茶歇过后，仍在廊下歇息片刻。';
    return {id:'tea-garden-transition',scene:'veranda',participants:[who],text:who+' · '+line};
  }

  // Describe the next real independent activity without inventing delivery of the water.
  function akaCompletionText(h,g,slot,who){
    const base=who+'到懸樋汲了一些水，留作佛前供水。';
    const a=h?.actors?.[who];
    if(h?.invitation||!a||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||a.until!==slot+1)return base;
    if(a.scene==='shrine'&&a.id==='incense')return base+'随后去了小佛堂焚香。';
    if(a.scene==='veranda'&&a.id==='tea')return base+'随后到廊下沏茶。';
    if(a.scene==='veranda'&&a.id==='rest')return base+'随后到廊下歇息。';
    if(a.scene==='veranda'&&a.id==='look')return base+'随后到廊下看庭院。';
    return base;
  }

  function advance(state, from, to, env, blocked = () => false) {
    if (to < from) return;
    const h = history(state,from);
    if (state.diaries?.some(d=>d.title==='茶碗的回礼')) h.teaStoryCompleted = true;
    const last = Math.floor(to / SLOT);
    // Limit catch-up work for abandoned saves. The wall clock still advances to today.
    for (let slot = Math.max(h.cursor+1,last-370*96+1); slot <= last; slot++) {
      const g = env(slot * SLOT);
      const busy=blocked(g,slot*SLOT);
      Daily.begin(h,g,Math.floor((slot*SLOT+JST)/DAY),slot,random,busy);
      Inner.begin(h,g,slot,random);
      Wardrobe.settle(h,g,random);
      // tick mutates the outgoing actor's status, so copy the actual prior interval.
      const priorTea={},priorAka={};
      if(!busy&&!state.story&&!state.storyCaption&&!h.invitation){
        for(const who of people){
          const a=h.actors[who],id=who==='尊氏'?'bro':'tada';
          if(!state.away?.[id]&&a?.id==='tea'&&a.until===slot)priorTea[who]={...a};
          if(!state.away?.[id]&&a?.id==='aka'&&a.scene==='kakei'&&a.status==='active'&&a.intent==='rest'&&a.since===slot-1&&a.until===slot)priorAka[who]=true;
        }
      }
      tick(h,g,slot,busy,!!state.away?.cat);
      if(!busy&&['morning','noon','afternoon'].includes(g.period)&&['clear','cloudy'].includes(g.weather.kind)){
        for(const who of people)if(priorAka[who]&&!h.recent.some(e=>e.id==='aka'&&e.date===g.date&&e.participants?.includes(who)))
          entry(h,g,slot,{id:'aka',scene:'kakei',participants:[who],text:akaCompletionText(h,g,slot,who)});
      }
      for(const who of people){
        if(!priorTea[who])continue;
        const transition=teaGardenTransition(h,g,slot,who,priorTea[who]);
        if(transition)entry(h,g,slot,transition);
      }
      if(!busy && !state.story && !state.away?.bro && !state.away?.tada && streamParallel(h,g,slot)){
        entry(h,g,slot,{id:'stream-parallel',text:'尊氏沿溪寻石，直义在不远处观察水流。两人各自做着手边的事。',
          participants:people,fact:'stream-parallel',scene:'stream'});
      }
      if(!busy&&!state.story&&!state.storyCaption&&!state.away?.bro&&!state.away?.tada)recordGardenParallel(h,g,slot);
      // Record the first actual start per person/day, not a claim of shared attention.
      if(!busy&&!state.story&&!state.storyCaption&&g.weather.kind==='rain'){
        for(const who of people){
          const a=h.actors[who],id=who==='尊氏'?'bro':'tada';
          if(!state.away?.[id]&&a?.id==='rain-listen'&&a.scene==='veranda'&&
             a.intent==='rest'&&a.status==='active'&&a.since===slot&&slot<a.until&&
             !h.recent.some(e=>e.id==='rain-listen'&&e.date===g.date&&e.participants?.includes(who)))
            entry(h,g,slot,{id:'rain-listen',text:rainAttentionLine(h,who,slot),participants:[who],scene:'veranda'});
        }
      }
      Daily.record(h,g,slot,entry,busy);
      if(!busy&&!state.story&&!state.away?.bro&&!state.away?.tada)Daily.mealCompany(h,g,slot,entry);
      if(!busy&&(g.period==='night'||g.period==='dawn'))bedside(h,g,slot,state);
      Quiet?.settle(h,g,slot,random,entry,!!state.away?.cat);
      if(!busy&&['morning','noon','afternoon'].includes(g.period)){
        if(!state.story && !state.away?.bro && !state.away?.tada)sharePlantSketch(h,g,slot);
        if(!state.story&&!state.storyCaption&&!state.away?.bro&&!state.away?.tada)shareBirdObservation(h,g,slot);
        Keepsakes.settle(h,g,slot,entry,!!state.away?.cat);
        if(!state.story&&!state.away?.bro&&!state.away?.tada)shareRoundStone(h,g,slot);
        mischief(h,g,slot,!!state.away?.cat);
        hall(state,h,g,slot);
        practice(h,g,slot,state);
        visitStone(state,h,g,slot);
        Inner.settle(h,g,slot,random,!!state.away?.cat);
      }
      if(state.daybook)Daybook?.observe(state,h,g,slot);
      h.cursor = slot;
    }
  }

  function visible(state) {
    return !state.story && !Object.keys(state.away || {}).length &&
      people.every(who => state.livingHistory?.actors?.[who]?.status === 'active');
  }

  const api = {advance,visible,pathEncounter,streamParallel,teaGardenTransition,akaChoice,akaCompletionText,moment,observance,rites,projects,people,ordinary,SLOT,depth:Depth,culture:Culture};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SanjoLife = api;
})(globalThis);
