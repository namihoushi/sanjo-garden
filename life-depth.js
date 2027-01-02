// Observations describe what an actor could see at this slot. An episode is
// inferred from observations, so finishing it never advances the environment.
(function (root) {
  'use strict';
  const DAY_SLOTS = 96;
  const places = {veranda:'廊下',study:'书斋',stream:'溪边',pines:'松径',bedroom:'寝所',robata:'炉端',shrine:'小佛堂',kakei:'懸樋'};
  const voices = {
    '尊氏': {bird:'留意飞来飞去的影子',plant:'看新叶在风里动',water:'留意水色与声响',cat:'看猫挑地方'},
    '直义': {bird:'记下鸟来的时辰',plant:'比较相邻枝条的长势',water:'比较雨后与晴日的水位',cat:'留意它何时搬到阴处'}
  };
  const facts = {
    carrying:'有鸟衔草',returning:'有鸟飞回巢边',empty:'巢空着',quiet:'松枝间一时无动静',
    shoot:'山茶生了新芽',leaf:'新叶已舒展开',flower:'山茶开着花',fruit:'山茶结了果',
    high:'水没过岸边低石',low:'低石露出水面',sleep:'猫蜷起来了',stretch:'猫伸了个懒腰',
    pounce:'猫扑向落叶',watch:'猫伏着看动静',near:'猫挨人坐下',seedling:'根旁的实生苗生了新叶'
  };

  function prepare(h) {
    const d = h.depth ||= {};
    d.notes ||= {};
    d.items ||= {};
    d.recalls ||= {};
    d.heard ||= {};
    d.years ||= {};
    d.seeds ||= {};
    d.catSpots ||= {};
    return d;
  }

  function random(h, slot, salt, roll) {
    return roll(slot, (h.seed || '') + ':' + salt);
  }

  // Dated daytime naps guide preference; legacy lifetime totals remain archival.
  const napPlaces = ['veranda','study','robata'];
  function recentNaps(d,day) {
    const rows=Array.isArray(d.catNaps)?d.catNaps:[];
    const valid=rows.filter(n=>n && Number.isInteger(n.day) && n.day<=day &&
      n.day>day-14 && napPlaces.includes(n.scene));
    return [...new Map(valid.map(n=>[n.day,n])).values()].sort((a,b)=>a.day-b.day);
  }
  function daylight(h, g, slot, day, wet, roll, entry, catAway=false) {
    const d = prepare(h);
    const r = salt => random(h, slot, salt, roll);
    if (wet) d.wetDay = day;
    const cat = h.garden.cat;
    const naps = recentNaps(d,day);
    if (Array.isArray(d.catNaps)) d.catNaps=naps;
    // A cat already visiting the reader may choose to doze after one slot.
    // A dated visit to this very person is required; don't follow a departing
    // reader or infer contact from mere co-location. This is the cat's choice.
    const reader=h.actors?.['直义'], painter=h.actors?.['尊氏'], visit=h.quiet?.cat;
    const readerNap=!catAway&&!h.invitation&&cat.scene==='study'&&cat.action==='near'&&
      Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
      visit?.id==='tada'&&visit.scene==='study'&&visit.changed===cat.changed&&
      reader?.status==='active'&&reader.scene==='study'&&reader.id==='reading'&&
      reader.intent==='project'&&reader.since<=slot&&reader.until>slot&&
      r('cat-reader-doze')<.30;
    // A real visit to the painter can likewise turn into a nap in place.
    const painterNap=!catAway&&!h.invitation&&cat.scene==='study'&&cat.action==='near'&&
      Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
      visit?.id==='bro'&&visit.scene==='study'&&visit.changed===cat.changed&&
      painter?.status==='active'&&painter.scene==='study'&&painter.id==='jizo'&&
      painter.intent==='project'&&painter.since<=slot&&painter.until>slot&&
      r('cat-painter-doze')<.30;
    const studyNap=readerNap||painterNap;
    // An awake cat may choose to approach a still-resting verandah companion
    // after one slot of watching. The ordinary two-slot choice then resumes;
    // no summons, contact, new memory or obligation to stay.
    const verandaRest=!catAway&&!wet&&!h.invitation&&cat.scene==='veranda'&&cat.action==='watch'&&
      Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
      ['尊氏','直义'].some(w=>{
        const a=h.actors?.[w];
        return a?.status==='active'&&a.scene==='veranda'&&a.id==='rest'&&
          a.intent==='rest'&&a.since<=slot&&a.until>slot;
      })&&r('cat-veranda-approach')<.25;
    if(verandaRest){
      Object.assign(cat,{action:'near',changed:slot});
      return;
    }
    // At a lit hearth, an awake cat may independently choose company.
    // Life.tick calls daylight before ending/replacing actors. Accept the
    // immediately preceding hearth interval, including its closing boundary;
    // the floor may still be warm even when its occupant gets up.
    const hearthCompanion=Object.values(h.actors||{}).some(a=>
      a?.scene==='robata'&&a.status==='active'&&a.id==='hearth'&&a.since<slot&&a.until>=slot);
    if(!catAway&&!h.invitation&&hearthCompanion&&cat.scene==='robata'&&cat.action==='watch'&&
       Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
       r('cat-hearth-approach')<.25){
      Object.assign(cat,{action:'near',changed:slot});
      return;
    }
    // A short hearth visit can become a floor nap while residual warmth remains.
    const hearthDoze=!catAway&&!h.invitation&&hearthCompanion&&cat.scene==='robata'&&cat.action==='near'&&
      Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
      r('cat-hearth-early-doze')<.30;
    // A watching cat may choose the company of a solitary worker in the study.
    // This is an independent visit, not a summons or a change to the project.
    const studyVisit=!catAway&&!h.invitation&&cat.scene==='study'&&cat.action==='watch'&&
      Number.isSafeInteger(cat.changed)&&cat.changed>=0&&slot-cat.changed===1&&
      ['尊氏','直义'].some(w=>{
        const a=h.actors?.[w],peer=h.actors?.[w==='尊氏'?'直义':'尊氏'];
        return a?.status==='active'&&a.scene==='study'&&a.id===(w==='尊氏'?'jizo':'reading')&&
          a.intent==='project'&&a.since<=slot&&a.until>slot&&
          peer?.status==='active'&&peer.scene&&peer.scene!=='study'&&
          peer.since<=slot&&peer.until>slot;
      })&&r('cat-study-approach')<.25;
    if(studyVisit){
      Object.assign(cat,{action:'near',changed:slot});
      return;
    }
    // The cat ranges around the dwelling. It never appears on a distant trail.
    if (studyNap || hearthDoze || cat.changed == null || slot - cat.changed >= (cat.action === 'stretch' ? 1 : 2)) {
      const sunlight = g.period === 'morning' && !wet;
      const choices = wet ? ['study','veranda'] : ['veranda','study'];
      // 炉端 (Claude): when someone has the hearth going, the cat may come in to the warm ash as well
      const fire = Object.values(h.actors).some(a=>a.scene==='robata' && a.status==='active');
      if (fire) choices.push('robata');
      const score = scene => r('cat-place'+scene) + (sunlight && scene === 'veranda' ? .22 : 0) + (scene === 'robata' ? .18 : 0) +
        Math.min(.3,naps.reduce((sum,n)=>sum+(n.scene===scene && n.day<day ? (14-day+n.day)/14*.065 : 0),0));
      let scene = choices.sort((a,b)=>score(b)-score(a))[0];
      const nearby = Object.values(h.actors).some(a=>a.scene===scene && a.status==='active');
      const actions = wet || scene === 'robata' ? ['sleep','stretch','watch'] : ['sleep','stretch','pounce','watch'];
      if (nearby) actions.push('near');
      let action = (studyNap||hearthDoze)?'sleep':actions[Math.floor(r('cat-act')*actions.length)];
      if(studyNap)scene='study';
      if(hearthDoze)scene='robata';
      // A cat already choosing to watch at a lit hearth may instead sit by
      // the person immediately, without needing another overlapping slot.
      if(!catAway&&!h.invitation&&hearthCompanion&&scene==='robata'&&action==='watch'&&
         r('cat-hearth-arrival-company')<.25)action='near';
      // A cat that has actually napped here can stretch in place before
      // moving on. Do not invent a wake-up from an undated/overnight sleep,
      // prolong a nap the cat would rather continue, or keep a cold hearth.
      if (!catAway && cat.action === 'sleep' && Number.isInteger(cat.changed) &&
          slot - cat.changed === 2 && choices.includes(cat.scene) &&
          action !== 'sleep' && r('cat-waking-stretch') < .45) {
        Object.assign(cat,{action:'stretch',changed:slot});
        return;
      }
      // When the existing bird episode actually has visible movement, a
      // watching cat may keep watching rather than switching to a leaf.
      // The independent watch choice, dry veranda and normal visit/nap
      // priorities remain; no bird event or memory is generated here.
      if (!catAway && !wet && !h.invitation && cat.scene === 'veranda' &&
          cat.action === 'watch' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'watch' &&
          ['building','nesting'].includes(h.garden.bird?.stage) &&
          g.weather?.kind && ['carrying','returning'].includes(birdFact(h,g,slot)) &&
          r('cat-veranda-bird-watch') < .35) {
        Object.assign(cat,{action:'watch',changed:slot});
        return;
      }
      // Watching a leaf and pouncing need not be unrelated draws. On a
      // dry veranda, a cat may follow its own interest for another slot
      // instead of moving away. Sleep and visiting people keep priority.
      if (!catAway && !wet && cat.scene === 'veranda' &&
          Number.isInteger(cat.changed) && slot - cat.changed === 2 &&
          ['watch','pounce'].includes(action) &&
          ['watch','pounce'].includes(cat.action) &&
          r('cat-leaf-sequence') < .40) {
        Object.assign(cat,{action:cat.action === 'watch'?'pounce':'watch',changed:slot});
        return;
      }
      // A stretch need not mean leaving. If the next independent choice is
      // sleep, the cat can curl up again where it just stretched. Keep the
      // normal nap accounting below; never hold it in a now-cold hearth.
      if (!catAway && cat.action === 'stretch' && Number.isInteger(cat.changed) &&
          slot - cat.changed === 1 && action === 'sleep' && choices.includes(cat.scene) &&
          r('cat-settle-after-stretch') < .55) {
        scene = cat.scene;
      }
      // After a real veranda visit, a cat that independently chooses a
      // stretch may do it in the same room instead of moving away first.
      // Never prolong the visit or invent contact with a resting person.
      const visitor=visit?.id==='bro'?h.actors?.['尊氏']:
        visit?.id==='tada'?h.actors?.['直义']:null;
      if (!catAway && !wet && !h.invitation && cat.scene==='veranda' &&
          cat.action==='near' && Number.isSafeInteger(cat.changed) &&
          cat.changed>=0 && slot-cat.changed===2 && action==='stretch' &&
          visit?.scene==='veranda' && visit.changed===cat.changed &&
          visitor?.status==='active' && visitor.scene==='veranda' &&
          visitor.id==='rest' && visitor.intent==='rest' &&
          visitor.since<=slot && visitor.until>slot &&
          r('cat-veranda-visit-stretch')<.55) {
        scene='veranda';
      }
      // After stretching, a cat that chooses to watch may stay where it is.
      // Keep the independently selected action; neither a person nor a
      // favourite nap site is required. Invalid/closed places still lose.
      if (!catAway && cat.action === 'stretch' && Number.isInteger(cat.changed) &&
          slot - cat.changed === 1 && action === 'watch' && choices.includes(cat.scene) &&
          r('cat-watch-after-stretch') < .50) {
        scene = cat.scene;
      }
      // A visit can end without the cat leaving the room. If its next
      // independent action is watching, it may stay even after the person
      // has gone. This is not a new visit; no companion is selected here.
      if (!catAway && !h.invitation && cat.action === 'near' &&
          Number.isSafeInteger(cat.changed) && cat.changed >= 0 &&
          slot - cat.changed === 2 && action === 'watch' &&
          (cat.scene === 'study' || (!wet && cat.scene === 'veranda')) &&
          choices.includes(cat.scene) && r('cat-watch-after-visit') < .50) {
        scene = cat.scene;
      }
      // An ended visit can turn into an ordinary floor nap in the same room.
      // Keep only the place of an independently chosen sleep; the person may
      // have left. Do not carry over a lap/visit anchor or prefer a wet veranda.
      if (!catAway && !h.invitation && cat.action === 'near' &&
          Number.isSafeInteger(cat.changed) && cat.changed >= 0 &&
          slot - cat.changed === 2 && action === 'sleep' &&
          (cat.scene === 'study' || (!wet && cat.scene === 'veranda')) &&
          choices.includes(cat.scene) && r('cat-nap-after-visit') < .50) {
        scene = cat.scene;
      }
      // A completed hearth visit may become an ordinary floor nap, but
      // only while the outgoing hearth interval is current. No lap anchor.
      if(!catAway&&!h.invitation&&hearthCompanion&&choices.includes('robata')&&
         cat.scene==='robata'&&cat.action==='near'&&Number.isSafeInteger(cat.changed)&&
         cat.changed>=0&&slot-cat.changed===2&&action==='sleep'&&
         r('cat-hearth-nap-after-visit')<.50){
        scene='robata';
      }
      // An independent stretch after play can happen without changing rooms.
      // Keep the next action and normal timing; neither person is required.
      if (!catAway && !h.invitation && cat.action === 'pounce' &&
          Number.isSafeInteger(cat.changed) && cat.changed >= 0 &&
          slot - cat.changed === 2 && action === 'stretch' &&
          (cat.scene === 'study' || (!wet && cat.scene === 'veranda')) &&
          r('cat-stretch-after-play') < .50) {
        scene = cat.scene;
      }
      // After playing, an independently chosen nap can start right here.
      // Preserve the normal nap accounting and do not invent a visit.
      if (!catAway && !wet && !h.invitation && cat.scene === 'veranda' &&
          cat.action === 'pounce' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'sleep' &&
          r('cat-rest-after-play') < .50) {
        scene = 'veranda';
      }
      // Watching can turn into a nap in the same place. Keep the cat's
      // independent sleep choice and ordinary nap accounting; no person
      // needs to be nearby, and a wet veranda must not be preferred.
      if (!catAway && !wet && !h.invitation && cat.scene === 'veranda' &&
          cat.action === 'watch' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'sleep' &&
          r('cat-veranda-watch-doze') < .45) {
        scene = 'veranda';
      }
      // A watching cat may stretch where it is before deciding where to go.
      // Keep only the place of an independent stretch choice; no visit,
      // human activity, or nap accounting changes.
      if (!catAway && !h.invitation && cat.scene === 'study' &&
          cat.action === 'watch' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'stretch' &&
          r('cat-study-watch-stretch') < .55) {
        scene = 'study';
      }
      // A cat watching in the study may choose to nap without changing rooms.
      // This only keeps the place of its independent sleep choice, even when
      // nobody is reading. Use normal nap accounting and don't invent a visit.
      if (!catAway && !h.invitation && cat.scene === 'study' &&
          cat.action === 'watch' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'sleep' &&
          r('cat-study-watch-doze') < .45) {
        scene = 'study';
      }
      // A cat waking on the dry veranda may simply open its eyes and
      // continue watching there. Waking stretches keep their earlier priority;
      // this only preserves the place of an independently chosen watch.
      if (!catAway && !wet && !h.invitation && cat.scene === 'veranda' &&
          cat.action === 'sleep' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'watch' &&
          r('cat-veranda-waking-watch') < .50) {
        scene = 'veranda';
      }
      // Waking in the study need not entail a move to the veranda.
      // Keep an independently chosen watch, even in rain or an empty room;
      // the earlier waking stretch and all normal action choices still win.
      if (!catAway && !h.invitation && cat.scene === 'study' &&
          cat.action === 'sleep' && Number.isSafeInteger(cat.changed) &&
          cat.changed >= 0 && slot - cat.changed === 2 && action === 'watch' &&
          r('cat-study-waking-watch') < .50) {
        scene = 'study';
      }
      Object.assign(cat,{scene,action,changed:slot});
      // Use the existing per-nap floor anchor. Keepsakes.settle must not
      // reroll it later or drag the sleeping cat after its companion.
      if(studyNap)(h.keepsakes||={}).nap={since:slot,spot:painterNap?'painter':'reader'};
      if (!catAway && action === 'sleep' && d.catRestDay !== day) {
        d.catRestDay = day;
        d.catNaps = [...naps.filter(n=>n.day!==day),{day,scene}];
        if(h.household)h.household.catSpot=scene;
        d.catSpots[scene] = (d.catSpots[scene] || 0)+1;
        if (d.catSpots[scene]===5) entry(h,g,slot,{id:'cat-home',text:'猫已五次选在'+places[scene]+'小睡。'});
      }
    }
  }

  function birdFact(h, g, slot) {
    const stage = h.garden.bird.stage;
    if (stage === 'empty') return 'empty';
    const moving = g.period === 'morning' || (slot % 4 < 2 && g.weather.kind !== 'rain');
    if (moving && stage === 'building') return 'carrying';
    if (moving && stage === 'nesting') return 'returning';
    return 'quiet';
  }

  // Read-only environmental cue for presentation; old saves may lack a bird.
  function birdMotion(h,g,slot) {
    if(!Number.isSafeInteger(slot)||slot<0||h?.cursor!==slot||
       !['building','nesting'].includes(h?.garden?.bird?.stage)||
       !g?.weather?.kind||['rain','snow'].includes(g.weather.kind))return false;
    return ['carrying','returning'].includes(birdFact(h,g,slot));
  }

  function observations(h, actor, g, slot, day, catAway) {
    switch (actor.id) {
      case 'birds': case 'pine-watch':
        return ['bird', birdFact(h,g,slot), h.garden.bird.day ?? day];
      case 'flowers':
        return ['plant', h.depth.seeds.sprouted && slot % 3===0 ? 'seedling' : h.garden.plant.stage, h.garden.plant.year || g.date.slice(0,4)];
      case 'stream': case 'stones': case 'listen':
        return ['water',day - (h.depth.wetDay ?? -Infinity) <= 1?'high':'low', g.date.slice(0,4)];
      case 'look':
        if (slot % 3===0) return ['plant',h.garden.plant.stage,h.garden.plant.year || g.date.slice(0,4)];
        // A quiet verandah can turn into a cat observation instead.
      case 'rest': case 'reading':
        if (!catAway && actor.scene === h.garden.cat.scene) return ['cat',h.garden.cat.action,g.date.slice(0,4)];
        return null;
      default: return null;
    }
  }

  // A question belongs to the observer, not to the garden or a conversation.
  // Only two genuinely witnessed states may answer it, and only provisionally.
  function plantQuestion(h, who, n, observation, actor, g, slot, entry) {
    const {fact,episode,date}=observation;
    if(who!=='直义'||actor.id!=='flowers'||actor.scene!=='veranda'||
       !['shoot','leaf','flower','fruit'].includes(fact))return;
    const q=n.question;
    if(q && q.kind!=='plant-duration')return; // preserve unknown/legacy questions
    if(!q || q.episode!==episode){
      n.question={kind:'plant-duration',episode,claim:'数日后再看，是否仍是这般形态',
        opened:slot,status:'open',first:{fact,date,slot}};
      entry(h,g,slot,{id:'plant-question',text:'直义记下眼前的形态，想过几日再看，不急于作答。',
        participants:[who],scene:'veranda'});
      return;
    }
    const first=q.first;
    // Revisiting an old note is a different question from answering it.
    // Preserve the original lapse and keep the new observation private.
    if(q.status==='ended' && q.fieldRevisit==null &&
       Number.isSafeInteger(q.closed)&&Number.isSafeInteger(q.revisited)&&
       q.revisited-q.closed>=3*DAY_SLOTS&&q.revisited-q.closed<=60*DAY_SLOTS&&
       slot>q.revisited&&slot-q.revisited<=7*DAY_SLOTS&&
       first&&['shoot','leaf','flower','fruit'].includes(first.fact)&&
       Number.isSafeInteger(first.slot)&&first.slot<q.closed&&
       typeof first.date==='string'&&Number.isFinite(Date.parse(first.date))&&date>first.date){
      q.fieldRevisit={fact,date,slot};
      entry(h,g,slot,{id:'plant-note-field-revisit',
        text:first.fact===fact?
          '直义又去看了山茶，眼前形态与旧札记相同。中间有无变化，依旧不知道。':
          '直义又去看了山茶，眼前形态已与旧札记不同。至于何时变的，仍不知道。',
        participants:[who],scene:'veranda'});
      return;
    }
    if(q.status!=='open'||!first||!['shoot','leaf','flower','fruit'].includes(first.fact)||
       !Number.isInteger(first.slot)||slot<=first.slot||slot-first.slot>14*DAY_SLOTS||
       !Number.isFinite(Date.parse(first.date))||date<=first.date)return;
    const same=first.fact===fact;
    if(same && (Date.parse(date)-Date.parse(first.date)<2*86400000 || slot-first.slot<2*DAY_SLOTS))return;
    q.status=same?'supported':'revised';
    q.closed=slot;
    q.second={fact,date,slot};
    entry(h,g,slot,{id:'compare-plant',text:same?
      '直义隔了几日再看山茶，所见形态仍相同；中间有无变化，尚不能断言。':
      '直义比对前次札记，发现眼前形态已经不同；先记下差别，变化的时刻仍不清楚。',
      participants:[who],scene:'veranda',fact:'plant-comparison'});
  }

  // The sound of the present stream may bring back an actual earlier visit.
  // This is a private association, not a new observation or shared evidence.
  function streamRecollection(h, who, n, observation, actor, g, slot, roll, entry) {
    if (who!=='尊氏'||actor.id!=='listen'||actor.scene!=='stream'||
        !['morning','noon','afternoon'].includes(g.period)||
        !['clear','cloudy'].includes(g.weather.kind)||n.question?.closed===slot) return;
    const last=n.lastStreamRecall;
    if (last && (!Number.isInteger(last.slot)||!Number.isInteger(last.source)||
        slot-last.slot<14*DAY_SLOTS)) return;
    const earlier=[...(n.previous||[]),...Object.values(n.question?.samples||{})]
      .filter(o=>o && o.entity==='water' && o.place==='stream' &&
        ['high','low'].includes(o.fact) && o.fact!==observation.fact &&
        typeof o.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) &&
        Number.isFinite(Date.parse(o.date)) && o.date<g.date &&
        Number.isInteger(o.slot) && slot-o.slot>=2*DAY_SLOTS &&
        slot-o.slot<=45*DAY_SLOTS && (!last||o.slot>last.source))
      .sort((a,b)=>b.slot-a.slot)[0];
    if (!earlier || random(h,slot,'stream-recollection',roll)>=.18) return;
    n.lastStreamRecall={slot,source:earlier.slot};
    entry(h,g,slot,{id:'stream-recollection',participants:[who],scene:'stream',
      text:observation.fact==='low'?
        '尊氏听了一会儿水声，想起前些日子水漫过低石的模样。今日那块石头又露了出来。':
        '尊氏望着眼前的水，想起前些日子露在水面的低石。溪水还是那条溪水，模样却不同了。'});
  }

  function note(h, who, seen, actor, g, slot, roll, entry) {
    if (!seen || !facts[seen[1]]) return;
    const [entity,fact,episode] = seen;
    const model = h.depth.notes[who] ||= {};
    const n = model[entity] ||= {observations:0, previous:[]};
    const period = g.period;
    const changed = n.latest?.fact!==fact || n.latest?.episode!==episode;
    if (n.latest?.date===g.date && (!changed || n.latest.slot > slot-4)) return;
    const observation = {entity,fact,episode,place:actor.scene,date:g.date,slot,period};
    if (n.latest && (changed || n.latest.period!==period)) {
      n.previous.push(n.latest);
      if (n.previous.length>6) n.previous.shift();
    }
    n.latest = observation;
    n.observations++;
    if(entity==='plant')plantQuestion(h,who,n,observation,actor,g,slot,entry);
    if (entity==='water' && (!n.question || n.question.episode!==episode)) {
      n.question = {episode,claim:'近日的雨可能让溪水上涨',opened:slot,status:'open',samples:{}};
    }
    if (entity==='water') {
      const q = n.question;
      const sample = q.samples[fact] ||= observation;
      if (q.samples.high && q.samples.low && sample.slot!==q.opened &&
          q.samples.high.date!==q.samples.low.date && q.status==='open') {
        q.status='supported';
        if (h.depth.notes[who].scroll?.status==='open') {
          h.depth.notes[who].scroll.status='supported';
          h.depth.notes[who].scroll.fieldEvidence=slot;
        }
        q.closed=slot;
        entry(h,g,slot,{id:'compare-water',text:who+(h.depth.notes[who].scroll?.fieldEvidence===slot?'读到的疑问暂有了印证。':'比过雨后的高水和晴日露出的低石，暂且保留原来的猜测。'),
          participants:[who],fact:'water-comparison'});
      }
    }
    if (entity==='water') streamRecollection(h,who,n,observation,actor,g,slot,roll,entry);
    if (entity==='bird') {
      if (fact==='carrying'||fact==='returning') {
        if (n.question?.episode!==episode) n.question={
          episode,opened:slot,status:'open',claim:who==='直义'?'这鸟是否多在早晨回来':'飞来的鸟是不是同一只',periods:{}
        };
        const q=n.question;
        const count=q.periods[period] ||= {days:0};
        if (count.last!==g.date) { count.last=g.date;count.days++; }
        if (who==='直义' && q.periods.afternoon?.days && q.periods.morning?.days) q.status='revised';
      }
      if (fact==='empty' && n.question?.episode===episode) {
        n.question.status='ended';
        n.question.closed=slot;
      }
    }
    if (changed && (entity==='bird'||entity==='plant')) entry(h,g,slot,{
      id:'notice-'+entity,text:who+'在'+places[actor.scene]+'看到'+facts[fact]+'，'+voices[who][entity]+'。',
      participants:[who],fact,scene:actor.scene
    });
  }

  function objects(h, g, slot, entry) {
    const d = h.depth;
    const stone = d.items.stone;
    const reader = h.actors['直义'];
    if (stone && !['floor','brush'].includes(stone.position) && slot>stone.slot && reader.scene==='study' && ['reading','sutra'].includes(reader.id) && stone.useDate!==g.date) {
      stone.useDate = g.date;
      const use=stone.uses['直义'] ||= {count:0,first:g.date};
      use.count++;use.last=g.date;
      if (stone.place!=='study') {
        stone.place='study';
        stone.firstUse=slot;
        entry(h,g,slot,{id:'stone-paper',text:'直义把尊氏从溪边拾回的圆石移到案上，压住了卷角。',
          participants:['直义'],fact:'paperweight',scene:'study'});
      }
    }
    const painting=d.items.painting;
    const together=h.actors['尊氏'].scene==='study' && reader.scene==='study';
    if (painting && together && !painting.shown && slot-painting.slot>=2) {
      painting.shown=g.date;
      painting.uses['直义']={count:1,first:g.date,last:g.date};
      entry(h,g,slot,{id:'show-painting',text:'尊氏给直义看了收笔的地藏画；直义把画挪到明处端详。',
        participants:['尊氏','直义'],fact:'painting-shown',scene:'study'});
      return;
    }
    if (painting?.shown && painting.shown<g.date && together && !painting.placed) {
      painting.placed=g.date;
      painting.place='study';
      entry(h,g,slot,{id:'hang-painting',text:'两人挪了几个位置，把那幅地藏画挂在书斋墙上。',
        participants:['尊氏','直义'],fact:'painting-placed',scene:'study'});
    }
  }

  function made(h, project, g, slot) {
    const id = {stones:'stone',jizo:'painting',sutra:'sutra'}[project.id];
    if (!id) return;
    const items=prepare(h).items;
    // One object with continuing provenance per kind; other completions keep
    // their own dated entries in the existing project history.
    items[id] ||= {id,author:project.who,date:g.date,slot,source:project.scene,
      place:id==='stone'?'veranda':'study',uses:{}};
  }

  function grow(h,g,slot,entry) {
    const seeds=h.depth?.seeds;
    if (!seeds || seeds.sprouted || g.weather.kind!=='rain') return;
    const year=Number(g.date.slice(0,4)), month=Number(g.date.slice(5,7));
    if (seeds.year!==year-1 || month<4 || month>6) return;
    seeds.sprouted=g.date;
    entry(h,g,slot,{id:'seedling',text:'去年留在母株旁的山茶籽长出了细芽。',scene:'veranda'});
  }

  // Re-reading an abandoned note is not a new observation or a new answer.
  // One quiet revisit per question; reading remains the actor's own activity.
  function revisitPlantNote(h, who, actor, g, slot, roll, entry) {
    const q=h.depth.notes[who]?.plant?.question;
    if(who!=='直义'||actor.scene!=='study'||q?.kind!=='plant-duration'||
       q.status!=='ended'||q.revisited!=null||!Number.isInteger(q.closed)||
       !Number.isInteger(q.first?.slot)||q.first.slot>=q.closed||
       !['shoot','leaf','flower','fruit'].includes(q.first.fact))return;
    const age=slot-q.closed;
    if(age<3*DAY_SLOTS||age>60*DAY_SLOTS||
       random(h,slot,'plant-note-revisit',roll)>=.22)return;
    q.revisited=slot;
    entry(h,g,slot,{id:'reread-plant-note',
      text:'直义读罢书卷，偶然翻到搁置的山茶札记。还是有些好奇，得闲再去看看也好。',
      participants:[who],scene:'study'});
  }

  // A brief, modest preference, never a deadline, and never field evidence.
  function plantRevisitInterest(h, who, entity, date, slot) {
    if(who!=='直义'||entity!=='plant')return 0;
    const n=h.depth?.notes?.[who]?.plant, q=n?.question;
    if(q?.kind!=='plant-duration'||q.status!=='ended'||q.fieldRevisit!=null||n.latest?.date===date||
       !Number.isInteger(q.revisited)||!Number.isInteger(q.closed)||q.revisited<q.closed+3*DAY_SLOTS||
       q.revisited>q.closed+60*DAY_SLOTS||slot<=q.revisited||slot-q.revisited>7*DAY_SLOTS)return 0;
    return .08;
  }

  // Notice a familiar outing only after actually choosing it independently.
  // Repeated accepted invitations support familiarity, not a claim of causation.
  function noticeBorrowedHabit(h,who,actor,g,slot,roll,entry) {
    const scenes={look:'veranda',listen:'stream','pine-watch':'pines'};
    if (!['尊氏','直义'].includes(who)||!Object.hasOwn(scenes,actor.id)||
        actor.scene!==scenes[actor.id]||actor.status!=='active'||actor.intent!=='rest'||
        actor.since!==slot||!(actor.until>slot)||h.invitation||
        !['morning','noon','afternoon'].includes(g.period)||
        !['clear','cloudy'].includes(g.weather?.kind)) return;
    const other=who==='尊氏'?'直义':'尊氏';
    const companion=h.actors[other];
    if (companion?.status!=='active'||companion.scene===actor.scene||!companion.scene) return;
    if (!borrowedHabits(h,who,slot)[actor.id]) return;
    const last=h.depth.habitReflections?.[who];
    if (last!=null&&(!Number.isSafeInteger(last)||slot-last<14*DAY_SLOTS)) return;
    // Ordinary sensory notices may coexist; a more specific reflection takes priority.
    if (h.recent?.some(row=>row.slot===slot&&row.participants?.includes(who)&&
        !['notice-bird','notice-plant'].includes(row.id))) return;
    if (random(h,slot,who+'-borrowed-reflection',roll)>=.20) return;
    const subject={look:'在廊下看庭院',listen:'去溪边听水','pine-watch':'沿松径看树梢'}[actor.id];
    const text=who==='尊氏'
      ? '尊氏想起前些日子弟弟几次相邀'+subject+'。今日独自也来了，便照自己的兴致待上一会儿。'
      : '直义想起前些日子兄长几次相邀'+subject+'。今日自己也起了兴致，不必特意约人。';
    (h.depth.habitReflections ||= {})[who]=slot;
    entry(h,g,slot,{id:'borrowed-habit-reflection',text,participants:[who],scene:actor.scene});
  }

  function observe(h, g, slot, day, roll, entry, catAway=false) {
    const d=h.depth;
    // Let an unanswered question lapse without creating a chore or an observation.
    const plant=d.notes['直义']?.plant?.question;
    if(plant?.kind==='plant-duration'&&plant.status==='open'&&Number.isInteger(plant.opened)&&slot-plant.opened>14*DAY_SLOTS){
      plant.status='ended';plant.closed=slot;
    }
    for (const [who,actor] of Object.entries(h.actors)) {
      if (actor.status!=='active') continue;
      if (actor.id==='reading' && slot>=actor.until-1) {
        const notes=d.notes[who] ||= {};
        if (!notes.scroll || (notes.scroll.status==='open' && slot-notes.scroll.slot>96*120)) {
          notes.scroll={status:'open',slot,date:g.date,question:'同一处溪岸，何时看得见低石'};
          entry(h,g,slot,{id:'reading-question',text:who==='直义'?'直义掩卷，想起溪边那块时现时隐的低石。':'尊氏放下书卷，想起溪水漫过石头时的声响。',participants:[who],scene:'study'});
        } else {
          revisitPlantNote(h,who,actor,g,slot,roll,entry);
        }
      }
      note(h,who,observations(h,actor,g,slot,day,catAway),actor,g,slot,roll,entry);
      noticeBorrowedHabit(h,who,actor,g,slot,roll,entry);
    }
    if (!Object.values(h.actors).every(a=>a.status==='active')) return;
    const year=Number(g.date.slice(0,4));
    const month=Number(g.date.slice(5,7));
    const seeds=d.seeds;
    for (const [who,actor] of Object.entries(h.actors)) {
      if (actor.scene!=='veranda'||!['look','flowers'].includes(actor.id)||h.garden.plant.stage!=='fruit'||month!==9||
          seeds.year===year||seeds.sprouted) continue;
      Object.assign(seeds,{year,kept:g.date,author:who});
      entry(h,g,slot,{id:'save-seed',text:who+'把山茶落下的籽留在母株旁的湿土里。',
        participants:[who],scene:'veranda'});
    }
    objects(h,g,slot,entry);
    const [first,second]=Object.keys(h.actors);
    const a=h.actors[first], b=h.actors[second];
    if (a.scene!==b.scene || d.sharedDay===day) return;
    const candidates=[first,second].flatMap(who=>{
      const receiver=who===first?second:first;
      return Object.values(d.notes[who] || {}).filter(n=>{
        const o=n.latest;
        if (!o || slot-o.slot>DAY_SLOTS*12 || o.shared || ['quiet','sleep','watch','stretch'].includes(o.fact)) return false;
        if (d.notes[receiver]?.[o.entity]?.latest?.fact===o.fact &&
            d.notes[receiver][o.entity].latest.episode===o.episode) return false;
        return true;
      }).map(n=>({who,receiver,o:n.latest}));
    });
    if (!candidates.length || random(h,slot,'share-observation',roll)>.12) return;
    const {who,receiver,o} = candidates[Math.floor(random(h,slot,'which-observation',roll)*candidates.length)];
    d.sharedDay=day;
    o.shared=slot;
    const shared=entry(h,g,slot,{id:'share-'+o.entity,text:who+'提起'+places[o.place]+'所见：'+facts[o.fact]+'。',
      participants:[who,receiver],fact:o.fact,scene:a.scene});
    const heard = d.heard[receiver] ||= {};
    heard[o.entity] = {source:o.slot,from:who,fact:o.fact,episode:o.episode,received:slot};
    const question = d.notes[receiver]?.[o.entity]?.question;
    if (o.entity==='bird' && question?.episode===o.episode && question.status==='open' &&
        o.fact==='returning' && o.period==='afternoon' && question.periods.morning?.days) {
      question.status='revised';
      question.revisedBy=o.slot;
    }
    if (o.entity==='bird' && ['carrying','returning'].includes(o.fact)) {
      d.recalls['bird-'+shared.date.slice(0,4)] ||= {slot:shared.slot,date:shared.date,participants:shared.participants,source:o.slot,
        observer:who,place:a.scene,fact:o.fact,entity:o.entity};
    }
  }

  // Repeated, accepted invitations can make an ordinary activity familiar.
  // Only the recipient gains this small, temporary preference; no new habit
  // is recorded merely because the brothers happened to share a scene.
  function borrowedHabits(h, who, slot) {
    const result = {};
    if (!['尊氏','直义'].includes(who) || !Number.isSafeInteger(slot) || slot < 0) return result;
    const other = who === '尊氏' ? '直义' : '尊氏';
    const day = Math.floor((slot + 36) / DAY_SLOTS);
    const days = {look:new Set(),listen:new Set(),'pine-watch':new Set()};
    if (!Array.isArray(h?.milestones)) return result;
    for (const row of h.milestones) {
      if (!row || row.source !== 'simulation' || !Object.hasOwn(days,row.fact) ||
          row.id !== row.fact+'-together' || !Number.isSafeInteger(row.slot) ||
          row.slot < 0 || row.slot >= slot || !Array.isArray(row.participants) ||
          row.participants.length !== 2 || row.participants[0] !== other ||
          row.participants[1] !== who) continue;
      const past = Math.floor((row.slot + 36) / DAY_SLOTS);
      if (past >= day || past < day-21) continue;
      if (row.date !== new Date((row.slot+36)*900000).toISOString().slice(0,10)) continue;
      days[row.fact].add(past);
    }
    for (const [id,seen] of Object.entries(days)) {
      if (seen.size >= 2) result[id] = Math.min(3,seen.size)*.04;
    }
    return result;
  }

  function recall(h, scene, date) {
    const rows = Object.values(h?.depth?.recalls || {});
    return rows.find(r=>r.date<date && Number(r.date.slice(0,4))===Number(date.slice(0,4))-1 && scene==='pines') || null;
  }

  function memorial(h,row) {
    const notable=['save-seed','seedling','share-bird','stone-paper','show-painting','hang-painting','compare-water','cat-home'];
    if (!h.depth || !notable.includes(row.id)) return;
    const year=h.depth.years[row.date.slice(0,4)] ||= {};
    year[row.id] ||= {date:row.date,text:row.text};
  }

  const api={places,facts,prepare,grow,daylight,observe,made,recall,memorial,plantRevisitInterest,borrowedHabits,birdMotion};
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  else root.SanjoDepth=api;
})(globalThis);
