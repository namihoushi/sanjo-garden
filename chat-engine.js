// 兄弟の会話エンジン (Claude runtime; GPT owns characters and corpus in content/chat-topics.js).
// Local only: no network, no API keys, nothing uploaded.
//
// Corpus format (window.SanjoChatTopics = [...]):
//   { id, weight?: 1, cooldownDays?: 3, cooldownWith?: ['other-topic-id'], // alternative outcomes share existing seen dates
//     when?: { scenes?: ['veranda'], periods?: ['night'], weather?: ['rain'], seasons?: ['冬'],
//              activities?: {'尊氏':'jizo','直义':['reading','sutra']}, // active in this scene; alternatives per actor
//              needs?: 'yearAgo' | 'moonUp' | 'item:河石' },
//     opener?: '尊氏' | '直義' | 'any',          // who starts; 'any' = picked by initiative
//     beats: [ { who: 'A'|'B', 尊氏?: [ja, zh], 直義?: [ja, zh], ja?, zh?, alt?: [[ja, zh], ...], end?: 0.3 } ] }
//   Each brother's own voice goes under 尊氏 / 直義; ja/zh is the fallback for lines either could say.
//   'A' is the opener, 'B' the other brother. A beat with `end` lets the talk stop there with that
//   probability (natural endings). `next: 'topic-id'` on a topic (or on the beat where it ended)
//   moves on to that topic after a short pause, if it fits; the brother who answered opens it. `alt` gives variants. Placeholders in ja/zh:
//   {moon} {sekki} {ko} {weatherJa} {lastYear} {item} {days}
// Priority: long stories, 年中行事, 尊直史料線 and scene-live's own dialogue all go first;
// the engine only talks into an empty dialogue box; first attempt after 5 s, then adaptive gaps.
(() => {
  if (typeof garden !== 'function') return;
  const INIT = { '尊氏': 0.5, '直義': 0.5 }; // either may open (Character Protocol: no fixed initiative)
  const W = { clear: '晴れ', cloudy: '曇り', rain: '雨', snow: '雪' };
  let advance = null, chatGeneration = 0;
  let liveGesture = null;
  // A spoken agreement to drink in silence lasts only for the current pair of tea activities.
  // Ephemeral: no new save field, no change to either actor or their schedule.
  let quietTea = null;
  function teaSession(c) {
    if (c.scene !== 'veranda' || !SanjoLife.visible(s) || !['morning','noon','afternoon'].includes(c.g.period)) return null;
    const actors = ['尊氏','直义'].map(who => c.life?.actors?.[who]);
    if (!actors.every(a => a?.id === 'tea' && a.scene === 'veranda' && a.status === 'active' && Number.isSafeInteger(a.since)) || s.away?.bro || s.away?.tada) return null;
    return JSON.stringify([c.g.date, ...actors.map(a => a.since)]);
  }
  function teaQuiet(c) { return quietTea !== null && quietTea === teaSession(c); }
  let talking = false, nextAt = Date.now() + 5e3, timer = 0, mine = '';
  // Pacing (Claude, at the director's request): the day's topic pool, not the timer, limits how much
  // they talk. Short gaps used the pool up in the first hour and left hours of silence after. So:
  // a gentler gap after each talk, longer still when only a few fresh topics are left; once every
  // fresh topic is used, the longest-unsaid old topic may come back after REPRISE (people do talk
  // about the same things twice in a day). saidAt lives in memory only, never in the save.
  const GAP = [25, 80], SPARSE_GAP = [90, 180], FEW = 8, REPRISE = 90 * 60e3, saidAt = {};
  // Give the opening hour room to breathe even when the brothers begin together at a meal.
  const openedAt = Date.now();
  function gap() {
    const c = ctx(), fresh = window.SanjoChatTopics ? SanjoChatTopics.filter(t => fits(t, c)).length : 0;
    const [a, b] = fresh < FEW ? SPARSE_GAP : GAP;
    const opening = Date.now() - openedAt < 60 * 60e3;
    return (a + Math.random() * (b - a)) * 1000 * (opening ? 1.5 : 1);
  }
  function reprise(c) {
    const old = SanjoChatTopics.filter(t => fits(t, c, true) && (!t.cooldownWith?.length || fits(t,c)) && Date.now() - (saidAt[t.id] || 0) > REPRISE)
      .sort((x, y) => (saidAt[x.id] || 0) - (saidAt[y.id] || 0));
    return old.slice(0, 5);
  }

  function box() { const d = document.getElementById('dialog'); return d && d.nextElementSibling; }
  // The winter evening cast is seated even when the legacy pose says sleep.
  function winterHearth(g) {
    const M=window.SanjoMountainModel;
    if (!M?.winterEvening?.(s,g)) return false;
    const cast=M.cast(s,g);
    return ['bro','tada'].every(id=>cast.some(p=>p.id===id && p.zone==='robata' && p.pose==='sit' && !p.away));
  }
  function asleep() {
    const g = garden(), company = window.SanjoCompanionship?.current(s, g);
    return !!(company?.sleep?.bro || company?.sleep?.tada || (s.pose === 'sleep' && g.period === 'night' && !winterHearth(g)));
  }
  function idle() {
    const b = box();
    // Looking into a room no longer silences them: together(scene) already requires both brothers to
    // really be in the room being viewed. Only a room view with no living-history positions stays quiet.
    if ((window.SanjoPresentation?.browsing() && !SanjoLife.visible(s) && !drawnHere()) || Date.now() < manual || window.SanjoMetaPlaying?.()) return false;
    if (!b || b.textContent.trim() || b.querySelector('button')) return false;
    if (window.SanjoFestivalPlaying?.() || window.SanjoHistoricalPlaying?.() || s.story || (s.away && Object.keys(s.away).length)) return false;
    if (asleep() || teaQuiet(ctx())) return false;
    return true;
  }
  // Evenings and nights (Claude): living history pauses outside daylight, but the mountain close-up
  // still draws both brothers from SanjoMountainModel (presentation.js, same rule). If both are drawn
  // in the room being viewed and neither is asleep there, they may talk; otherwise the room stays quiet.
  function drawnHere() {
    const MM = window.SanjoMountainModel, scene = ctx().scene;
    if (!MM || !window.SanjoMountain?.indoor()) return false;
    const g = garden(), here = MM.cast(s, g);
    if (!['bro', 'tada'].every(id => here.some(p => p.id === id && p.zone === scene && !p.away))) return false;
    const company = window.SanjoCompanionship?.current(s, g);
    return !(company?.room === scene && company.sleep && (company.sleep.bro || company.sleep.tada));
  }
  function together(scene) {
    if (winterHearth(garden())) return scene==='robata';
    const actors = s.livingHistory?.actors;
    return !SanjoLife.visible(s) || Object.values(actors).every(actor => actor.scene === scene && actor.id!=='nap');
  }
  function ctx() {
    const g = garden(), l = g.lunar || {}, st = document.querySelector('main > svg');
    const A = window.SanjoAlmanac, M = window.SanjoMemory;
    const ya = M ? M.yearAgo().filter(m => m.kind === 'say' || m.kind === 'diary') : [];
    const items = Object.keys(s.items || {});
    return {
      g, life:s.livingHistory, scene: (st && st.dataset.scene) || 'veranda',
      moon: A ? A.moonName(l.day || 1) : '', ko: A ? A.ko(Date.now()) : '',
      sekki: g.season.sekki, weatherJa: W[g.weather.kind] || '',
      lastYear: ya.length ? ya[0].text : '', yearAgo: ya, items,
      item: items.length ? items[Math.floor(Math.random() * items.length)] : '',
      moonUp: g.moon.alt > 5 && g.weather.kind === 'clear' && (g.period === 'night' || g.period === 'dusk'),
    };
  }
  // Revalidate current activities between subtitle beats, without reapplying
  // the cooldown that talk() has just recorded.
  function activitiesFit(t,c) {
    return Object.entries(t.when?.activities || {}).every(([who,id]) => {
      const actor=c.life?.actors?.[who];
      const allowed=Array.isArray(id)?id:[id];
      return typeof actor?.id==='string' && allowed.includes(actor.id) &&
        actor.status==='active' && actor.scene===c.scene &&
        !s.away?.[who==='尊氏'?'bro':'tada'];
    });
  }
  // A current rite, not the room itself, may call for silence. Use the same
  // simulation clock and observance as presentation; stale/absent rites do not block.
  function shrineQuiet(c) {
    if (c.scene !== 'shrine' || typeof simMs !== 'function' || !SanjoLife.observance) return false;
    const ms = simMs();
    return ['尊氏','直义'].some(who => {
      const a = c.life?.actors?.[who], rite = SanjoLife.observance(a, ms);
      return !!rite && (rite.bow || rite.action === '焚香合掌' || rite.action === '礼毕稍坐' ||
        ['sutra','still','beads','road'].includes(a.rite));
    });
  }
  // Present-tense animal talk must not outlive the animal's presence.
  const catNeeds=new Set(['cat-here','cat-asleep','cat-stretching','cat-pouncing','cat-watching','cat-nearby','cat-study-floor','cat-study-visitor']);
  function fits(t, c, ignoreCooldown) {
    const w = t.when || {};
    if (shrineQuiet(c)) return false;
    if (w.scenes && !w.scenes.includes(c.scene)) return false;
    if (w.periods && !w.periods.includes(c.g.period)) return false;
    if (!activitiesFit(t, c)) return false;
    if (w.weather && !w.weather.includes(c.g.weather.kind)) return false;
    if (w.seasons && !w.seasons.includes(c.g.season.name)) return false;
    if (w.needs === 'yearAgo' && !c.lastYear) return false;
    if (w.needs === 'moonUp' && !c.moonUp) return false;
    // A remembered shared visit, not conversation during the rite. Old saves without a record stay silent.
    if (w.needs === 'incense-recalled') {
      const h=c.life, slot=h?.cursor;
      if (!Number.isSafeInteger(slot) || !SanjoLife.visible(s) || s.story || s.storyCaption ||
          !Array.isArray(h.hallLeaves) || !h.hallLeaves.some(row=>row?.date===c.g.date &&
            row.paired===true && ['尊氏','直义'].includes(row.who) &&
            Number.isSafeInteger(row.slot) && row.slot>=0 && row.slot<slot)) return false;
    }
    // Remember an actual shared garden session, without claiming either saw a bird.
    if (w.needs === 'garden-parallel-recalled') {
      const h=c.life, slot=h?.cursor;
      if (!Number.isSafeInteger(slot) || !SanjoLife.visible(s) || s.story || s.storyCaption ||
          ![...(Array.isArray(h?.recent)?h.recent:[]), ...(Array.isArray(h?.milestones)?h.milestones:[])].some(row=>
            row?.id==='garden-parallel' && row.fact==='garden-parallel' && row.source==='simulation' &&
            row.scene==='veranda' && row.date===c.g.date &&
            Number.isSafeInteger(row.slot) && row.slot>=0 && row.slot<slot &&
            Array.isArray(row.participants) && row.participants.includes('尊氏') && row.participants.includes('直义'))) return false;
    }
    // Match the actual summer-night layer and both awake characters, never a calendar guess.
    if (w.needs === 'hotaru-present') {
      const H=window.SanjoHotaru, M=window.SanjoMountainModel, shown=H?.now?.();
      if (shown?.scene!==c.scene || !(shown.n>0) || !(H.count?.(c.scene,c.g)>0) ||
          !M?.cast || !['bro','tada'].every(id=>M.cast(s,c.g).some(p=>p.id===id && p.zone===c.scene && !p.away && p.pose!=='sleep')) ||
          !Array.from(document.querySelectorAll('#hotaru .hf')).some(el=>el.style.display!=='none')) return false;
    }
    if (['winter-hearth','hearth-neighbor','hearth-neighbor-cat'].includes(w.needs) && (c.scene!=='robata' || !winterHearth(c.g))) return false;
    // Use the same live fire calculation as the close-up, not an assumed ember phase.
    if (w.needs === 'hearth-lit') {
      const M=window.SanjoMountainModel, L=window.SanjoMapLight;
      if (c.scene!=='robata' || !M?.cast || !L?.rohi) return false;
      const cast=M.cast(s,c.g);
      if (!['bro','tada'].every(id=>cast.some(p=>p.id===id && p.zone==='robata' && !p.away && p.pose!=='sleep')) || !L.rohi(c.g,cast).fire) return false;
    }
    if (w.needs === 'hearth-neighbor' && !window.SanjoPresentation?.hearthNeighbor?.()) return false;
    if (w.needs === 'hearth-neighbor-cat' && !window.SanjoPresentation?.hearthNeighborCat?.()) return false;
    if (catNeeds.has(w.needs) && s.away?.cat) return false;
    // Match the close-up renderer, including interrupted activities and manual room browsing.
    if (w.needs === 'cat-here' || w.needs === 'cat-asleep') {
      const model = window.SanjoStageModel;
      const cat = model ? model.layout(c.scene, s, {browse:!!window.SanjoPresentation?.browsing()}).cat
        : c.life?.garden?.cat;
      // At night in the bedroom the cat is there only when companionship says so (and draws it curled up).
      const night = window.SanjoCompanionship?.current(s, c.g);
      const present = night?.room === c.scene && night.sleep ? night.sleep.cat : model ? cat?.visible : cat?.scene === c.scene;
      if (!present || (w.needs === 'cat-asleep' && cat?.action !== 'sleep')) return false;
    }
    // Only speak about a visible, current movement, not an inferred earlier nap.
    if (['cat-stretching','cat-pouncing','cat-watching','cat-nearby'].includes(w.needs)) {
      const action = { 'cat-stretching':'stretch', 'cat-pouncing':'pounce', 'cat-watching':'watch', 'cat-nearby':'near' }[w.needs];
      const cat = c.life?.garden?.cat;
      if (s.away?.cat || cat?.scene !== c.scene || cat.action !== action) return false;
      if (!['尊氏','直义'].every(who => {
        const a = c.life?.actors?.[who];
        return a?.scene === c.scene && a.status === 'active' && a.id !== 'nap' &&
          !s.away?.[who === '尊氏' ? 'bro' : 'tada'];
      })) return false;
      const model = window.SanjoStageModel;
      if (model) {
        const visible = model.layout(c.scene, s, {browse:!!window.SanjoPresentation?.browsing()}).cat;
        if (!visible?.visible || visible.action !== action) return false;
      }
    }
    // A current visit is not proof of contact or of the cat's intentions.
    if (w.needs === 'cat-study-visitor') {
      const h=c.life, cat=h?.garden?.cat, visit=h?.quiet?.cat;
      if (c.scene!=='study' || !['morning','noon','afternoon'].includes(c.g.period) ||
          !SanjoLife.visible(s) || s.story || s.storyCaption || h?.invitation ||
          cat?.scene!=='study' || cat.action!=='near' ||
          !Number.isSafeInteger(h?.cursor) || !Number.isSafeInteger(cat.changed) ||
          cat.changed<0 || cat.changed>h.cursor || visit?.id!=='tada' ||
          visit.scene!=='study' || visit.changed!==cat.changed) return false;
      const layout=window.SanjoStageModel?.layout(c.scene,s,{browse:!!window.SanjoPresentation?.browsing()});
      if (!layout?.shared || !layout.cat?.visible || layout.cat.action!=='near' ||
          !layout.people.every(p=>p.visible && !s.away?.[p.id])) return false;
    }
    // A floor nap beside the reader is an actual keepsake anchor, not a cat on a book.
    if (w.needs === 'cat-study-floor') {
      const cat=c.life?.garden?.cat, nap=c.life?.keepsakes?.nap;
      if (c.scene!=='study' || !['morning','noon','afternoon'].includes(c.g.period) ||
          !SanjoLife.visible(s) || s.story || s.storyCaption ||
          cat?.scene!=='study' || cat.action!=='sleep' || nap?.spot!=='reader' ||
          !Number.isSafeInteger(cat.changed) || cat.changed<0 || nap.since!==cat.changed) return false;
      if (!['尊氏','直义'].every(who=>{
        const a=c.life?.actors?.[who];
        return a?.scene==='study' && a.status==='active' && a.id!=='nap' &&
          !s.away?.[who==='尊氏'?'bro':'tada'];
      })) return false;
      const layout=window.SanjoStageModel?.layout(c.scene,s,{browse:!!window.SanjoPresentation?.browsing()});
      const drawn=layout?.cat && {...layout.cat};
      if (!drawn?.visible || drawn.action!=='sleep' ||
          !window.SanjoKeepsakes?.seat(c.life,drawn)) return false;
    }
    // A recurring nap is a selection hint, not a witnessed memory of either brother.
    // Match life-depth's dated, deduplicated fourteen-day window; today's nap alone is not a habit.
    if (w.recentCatNaps) {
      const day = Date.parse(c.g.date) / 864e5;
      const rows = c.life?.depth?.catNaps;
      if (!Number.isInteger(day) || !Array.isArray(rows)) return false;
      const valid = rows.filter(n => n && Number.isInteger(n.day) && n.day < day &&
        n.day > day - 14 && ['veranda','study','robata'].includes(n.scene));
      const distinct = new Map(valid.map(n => [n.day,n.scene]));
      if ([...distinct.values()].filter(scene => scene === c.scene).length < w.recentCatNaps) return false;
    }
    if (w.needs && w.needs.startsWith('item:') && !c.items.includes(w.needs.slice(5))) return false;
    // Alternative outcomes are one invitation, not independent opportunities to ask again.
    // Reuse the actual topic's existing chatSeen date; no group key or save migration.
    if (!ignoreCooldown && [t.id, ...(t.cooldownWith || [])].some(id => {
      const seen = (s.chatSeen || {})[id];
      return seen && (Date.parse(c.g.date) - Date.parse(seen)) / 864e5 < (t.cooldownDays ?? 3);
    })) return false;
    return true;
  }
  // A fresh, activity-bound subject can be fleeting. Give it a modest advantage
  // over scene-only small talk, without forcing it or altering the silent/compose gates.
  // Reprises, player pokes and shared moments retain their original weights.
  function pick(list, contextual = false) {
    const weight = t => (t.weight || 1) *
      (contextual && Object.keys(t.when?.activities || {}).length ? 3 : 1);
    const tot = list.reduce((a, t) => a + weight(t), 0);
    let r = Math.random() * tot;
    for (const t of list) { r -= weight(t); if (r <= 0) return t; }
    return list[list.length - 1];
  }
  function fill(str, c) { return str.replace(/\{(\w+)\}/g, (_, k) => (c[k] ?? '')); }

  // Each move names the proposition it addresses and its epistemic status.
  const topics = [
    {id:'water', scenes:['stream'], attention:['water'], issue:'water-sound',
      look:['石のそばでは、水の音が高いな。','石头边的水声高些。'],
      ask:['水の音は、石のそばとこちらで違うでしょうか。','石头边与这里的水声有区别吗？'],
      hypothesis:['石に当たる流れのせいかもしれませぬ。','或许是水流撞上了石头。'],
      counter:['こちらは風も強いぞ。風の音が交じっておらぬか。','这边风也强。会不会混进了风声？'],
      verify:['風がやんだ折に、同じ所でもう一度聞きましょう。','等风停了，再在同一个地方听一回吧。']},
    {id:'plant', scenes:['veranda'], attention:['plant'], issue:'camellia-shoot',
      when:c=>c.life?.garden?.plant.stage==='shoot',
      look:['椿の根もとに、小さな芽があるぞ。','山茶根旁有一截小芽。'],
      ask:['兄上、椿の根もとの芽は、椿のものでしょうか。','兄长，山茶根旁的小芽也是山茶吗？'],
      hypothesis:['根もとですから、椿の若枝かもしれませぬ。','长在根旁，或许是山茶的新枝。'],
      counter:['根もとに生えても、同じ木とは限らぬぞ。','长在根旁，也未必就是同一棵树。'],
      verify:['葉が開いたら、椿の葉と見比べましょう。','等叶子舒展了，和山茶叶比一比吧。']},
    {id:'ink', scenes:['study'], attention:['ink','scroll'], issue:'ink-tone',
      when:c=>c.life?.actors?.['尊氏']?.id==='jizo'||c.life?.actors?.['直义']?.id==='sutra',
      look:['同じ墨でも、この紙では淡く見えるな。','同样的墨，在这张纸上看着浅些。'],
      ask:['兄上、墨が淡いのは、紙のためでしょうか。','兄长，墨色浅是纸的缘故吗？'],
      hypothesis:['紙の吸い方が違うのかもしれませぬ。','或许是两张纸吸墨的方式不同。'],
      counter:['筆に水が残っておったかもしれぬぞ。','也可能是笔里还留着水。'],
      verify:['同じ筆で続けて二枚に引いてみましょう。','用同一支笔接连在两张纸上各画一笔吧。']},
    {id:'bird', scenes:['veranda'], attention:['bird'], issue:'nest-owner',
      when:c=>['building','nesting'].includes(c.life?.garden?.bird.stage),
      look:['松の枝に巣がある。','松枝上有个鸟窝。'],
      ask:['兄上、あの巣へ来る鳥をご覧になりましたか。','兄长，您见过飞到那窝里的鸟吗？'],
      hypothesis:['枝の辺りで鳴く鳥かもしれませぬ。','或许是在枝边叫的鸟。'],
      counter:['鳴いた鳥が巣に入るとは限らぬぞ。','叫过的鸟未必就会飞进窝。'],
      verify:['ここから、巣へ戻る鳥を待ってみましょう。','就在这里等等看，会有什么鸟飞回窝里吧。']}
  ];
  const endings = {
    '尊氏':{unknown:['さあ、まだ分からぬな。','唔，还不知道呢。'],
      revise:['うむ。決めるには早かったな。','嗯。下判断还早了些。'],
      accept:['うむ、そうしよう。','嗯，就这样吧。'],
      decline:['今は手を離せぬ。また後でな。','我现在腾不出手，晚些吧。']},
    '直義':{unknown:['まだ分かりませぬ。','尚不能确定。'],
      revise:['ええ、今の見立ては保留にしましょう。','嗯，先保留这个看法吧。'],
      accept:['はい、兄上。','好，兄长。'],
      decline:['兄上、今はこのままで。','兄长，现在先这样吧。']}
  };
  const replies = {
    observe:[['ask',3],['hypothesis',2],['silence',1]],
    ask:[['counter',2],['unknown',2]],
    hypothesis:[['counter',4],['verify',1]],
    counter:[['revise',2],['verify',3],['unknown',1]],
    revise:[['verify',2],['silence',1]],
    verify:[['accept',3],['decline',2]],
    recall:[['remember',3],['silence',1]]
  };

  function grounded(c,who) {
    const depth=c.life?.depth;
    if (!depth) return null;
    const person=who==='尊氏'?'尊氏':'直义';
    const opener=who==='尊氏'?'A':'B';
    const bird=SanjoLife.depth.recall(c.life,c.scene,c.g.date);
    const stone=depth.items.stone;
    const water=depth.notes[person]?.water?.question;
    const annualPlants=depth.years[String(Number(c.g.date.slice(0,4))-1)];
    const seed=depth.seeds;
    const beat=(ja,zh,claim,status,evidence)=>({ja,zh,claim,status,evidence});
    const records=[];
    if (bird && ['春','夏'].includes(c.g.season?.name)) {
      const saw=bird.observer===person;
      records.push({id:'last-year-bird',first: saw?
        beat(opener==='A'?'去年、松に鳥が来たな。':'去年、松に鳥が来ましたね。','去年松树上来过一只鸟。','bird-visit','witnessed',bird.source):
        beat(opener==='A'?'去年、松に鳥が来たと聞いたな。':'去年、松に鳥が来たと伺いましたね。','我记得去年听你说过，松树上来过鸟。','bird-visit','reported',bird.slot),
        second:saw?beat(opener==='B'?'そう聞いた覚えはあるが、時分までは覚えておらぬ。':'ええ。ですが、時分までは覚えておりませぬ。','记得听过这事，什么时辰倒是忘了。','bird-time','unknown',bird.slot):
        beat(opener==='B'?'うむ。今年もあの鳥かは分からぬな。':'ええ。今年の鳥も同じかは分かりませぬ。','是啊。不过还不知道今年来的是不是同一只。','bird-identity','unknown',bird.source)});
    }
    if (c.scene==='study' && stone?.place==='study') {
      const made=opener==='A';
      records.push({id:'paperweight',first:made?
        beat('この石、川から持ってきた石じゃな。','这不是我从溪边捎回来的石头吗？','stone-source','witnessed',stone.slot):
        beat('この石は卷を押さえるのにちょうどよいのです。','这石头压书卷正合适。','stone-use','witnessed',stone.firstUse),
        second:made?beat('ええ。卷が巻き戻らなくて重宝します。','是啊。有它压着，卷子不会自己卷回去。','stone-use','witnessed',stone.firstUse):
        beat('丸いと思って拾ったが、役に立つとはな。','我拾它只因看着圆，竟还派上用场了。','stone-source','witnessed',stone.slot)});
    }
    if (c.scene==='stream' && water?.status==='supported') {
      records.push({id:'water-notes',first:beat(opener==='A'?'雨のあとと晴れた日で、見える石が違ったぞ。':'雨のあとと晴れた日とでは、見える石が違いました。','雨后和晴日，露在水面的石头果然不一样。','water-level','witnessed',water.closed),
        second:beat(opener==='B'?'明日も見てみるか。石は逃げぬからな。':'また明日、見に参りましょう。',opener==='B'?'明日再看一眼？石头又不会跑。':'明日再去看看吧。','water-revisit','proposed',water.closed)});
    }
    if (c.scene==='veranda' && seed.sprouted && seed.author===person && annualPlants?.['save-seed']) {
      records.push({id:'seed-memory',first:beat(opener==='A'?'去年、根元に残した種が芽を出したぞ。':'去年、根元に残した種が芽を出しました。','去年留在根旁的籽发芽了。','seed-origin','witnessed',seed.kept),
        second:beat(opener==='B'?'では、足もとを見て歩かねばな。':'では、そこは踏まぬようにいたしましょう。',opener==='B'?'那走路可得留意脚下了。':'那么，便避开那一处吧。','seed-care','proposed',seed.sprouted)});
    }
    return records[0] || null;
  }

  function culturalTopic(c) {
    const culture=c.life?.culture;
    if (!culture) return null;
    const packet=culture.packet;
    if (c.scene==='veranda' && packet?.shown && packet.shown<c.g.date && culture.plum?.stage==='fall') return {
      id:'culture-pressed-plum',opener:'尊氏',scene:c.scene,cooldownDays:30,
      beats:[
        {who:'A',ja:'あの梅は、まだ紙の中か。',zh:'那些梅花，还在纸包里吗？',act:'recall',evidence:packet.slot,status:'witnessed'},
        {who:'B',ja:'ええ。開けるたびに、一つずつ形が違います。',zh:'在。每次打开看，每一朵的形状都不一样。',act:'respond',evidence:packet.slot}
      ]
    };
    const cat=culture.cases.cat;
    if (c.scene==='veranda' && cat?.notes.length && cat.notes[0].witness.length===2 && cat.notes[0].date<c.g.date) return {
      id:'culture-cat-case',opener:'直義',scene:c.scene,cooldownDays:45,
      beats:[
        {who:'A',ja:'兄上、猫の耳は、あの葉の音を追っておりましたね。',zh:'兄长，那回猫的耳朵是追着枯叶的声音转的。',act:'recall',evidence:cat.notes[0].slot,status:'witnessed'},
        {who:'B',ja:'わしよりよい耳じゃ。',zh:'耳朵比我灵。',act:'respond',evidence:cat.notes[0].slot}
      ]
    };
    return null;
  }

  // Shared moments are public to both brothers, unlike either person's private notes.
  // Recall only a dated, previously played scene; the object need not still be there.
  function sharedMemoryTopic(c,rng=Math.random) {
    const stories = [
      {event:'portrait-seen',scene:'study',opener:'尊氏',sharedArtwork:true,lines:[
        ['直義、あの眉間の皺は、書を読んでおる時にも出るのか。','直义，读书的时候，眉间也会有那道纹么？'],
        ['兄上のお描きになった絵で、初めて知りました。','看了兄长画的那幅画，我才知道呢。'],
        ['うむ。書のほうは、何も申し開きをせぬがな。','嗯。不过书可不会为自己辩解啊。'],
        ['ふふ。書に罪はございませぬ。','呵呵。书可没有罪。']]},
      {event:'portrait-question',scene:'study',opener:'直義',sharedArtwork:true,lines:[
        ['兄上、今度は私が見ておるところでお描きになれば。','兄长，下回不妨当着我的面画。'],
        ['うむ、見られておっては、わしの手が止まるかもしれぬ。','嗯，被你看着，说不定我的笔就停住了。'],
        ['では、私も書を読んでおりましょう。','那么，我还是读我的书吧。']]},
      {event:'hat-seen',scene:'study',opener:'直義',sharedArtwork:true,daylight:true,lines:[
        ['兄上、先日の烏帽子、傾いたほうがお気に召したようで。','兄长，前些日子那两顶乌帽子，您倒更喜欢歪的那顶。'],
        ['うむ。人がかぶれば、いくらかは傾くものじゃ。','嗯。人戴上去，总会有些歪斜嘛。'],
        ['では、形ばかり整えても、まだ足りませぬね。','那么，光把形画端正，倒还不够呢。'],
        ['お前の絵は、あのままでよいぞ。','你的画就那么着，很好。']]},
      {event:'hat-joke',scene:'study',opener:'尊氏',sharedArtwork:true,daylight:true,lines:[
        ['直義、あの二つの烏帽子は、どちらもわしのか。','直义，那两顶乌帽子都是我的？'],
        ['はい。絵の中なら、兄上も二つお持ちになれます。','是啊。若在画里，兄长也可以有两顶。'],
        ['それでは頭がもう一つ要るな。','那可还得有另一颗脑袋。'],
        ['一度にお召しにならずともよいのです。','您倒也不必同时戴上。']]},
      {event:'plant-sketch-seen',scene:'veranda',opener:'尊氏',sharedArtwork:true,daylight:true,fact:'plant-sketch-view',lines:[
        ['直義、先日の淡墨の絵、薄い墨でも形がよう分かったぞ。','直义，前些日子那张淡墨小图，墨虽淡，形状却看得分明。'],
        ['濃く描けば、かえって見えなくなるところもございましょう。','画得浓些，反倒有些地方看不清了吧。'],
        ['うむ。紙の白いところも絵のうちじゃな。','嗯。纸上留白的地方也是画的一部分啊。'],
        ['次は、余白もよく見てみましょう。','下回，我也仔细看看留白吧。']]},
      {event:'shoot-guess',scene:'veranda',opener:'直義',lines:[
        ['兄上、先日の芽は何の芽でしょうね。','兄长，前些日子那截小芽，究竟是什么呢？'],
        ['葉が開くまで待つのであったな。','说好了等叶子舒展再看嘛。'],
        ['ええ。待つのも楽しみになりました。','是啊。等着看也成了一件趣事。']]},
      {event:'two-brush-bird',scene:'study',opener:'尊氏',lines:[
        ['この前の鳥は、山にするつもりで描いたのだぞ。','前些日子那只鸟，我原本是打算画成山的。'],
        ['嘴を一つ添えただけで、山でなくなりましたね。','只添了一张嘴，便不是山了呢。'],
        ['うむ。紙の上では山も飛べるのだな。','嗯。在纸上，山也能飞啊。']]},
      {event:'ink-island',scene:'study',opener:'直義',lines:[
        ['兄上、先日の島には、船を描かずにおかれましたね。','兄长，前些日子那座岛上，您没画船呢。'],
        ['海も描いておらぬぞ。','我连海也没画啊。'],
        ['ふふ。では、島かどうかも分かりませぬね。','呵呵。那么，连是不是岛也不知道了。']]},
      {event:'stream-stone',scene:'stream',opener:'直義',lines:[
        ['兄上、先日の石は魚に似ておりましたね。','兄长，前些日子那枚石头还真有些像鱼呢。'],
        ['裏返せば、魚も腹を見せるからの。','翻过来，鱼也会露出肚皮嘛。'],
        ['ふふ。石は逃げませぬが。','呵呵。不过石头可不会逃走。']]},
      {event:'sleeve-leaf',scene:'veranda',opener:'尊氏',lines:[
        ['この前はお互いの袖ばかり見ておったな。','前些日子，我们净顾着看彼此的衣袖了。'],
        ['兄上の袖口も折れておりました。','兄长的袖口当时也翻起来了。'],
        ['うむ。お前が直してくれたな。','嗯，是你替我理好的。']]},
      {event:'cat-water',scene:'veranda',opener:'尊氏',lines:[
        ['この前は、猫にも碗が一つあったな。','前些日子，猫也有自己的一只碗呢。'],
        ['ええ。茶と水は別にしておきませぬと。','是啊。茶和清水总得分开放才好。'],
        ['あやつは喉が渇いたら、自分で来るからの。','那小家伙渴了，自会过来的。']]},
      // A real encounter on the pine path can be remembered later at home.
      // Shared evidence is the encounter, not either brother's private interpretation.
      {event:'path-meeting',scene:'veranda',sourceScene:'pines',opener:'尊氏',
        sharedSimulation:true,daylight:true,fact:'path-encounter',
        activities:{'尊氏':['rest','tea','look'],'直义':['rest','tea','look']},lines:[
        ['直義、先日はあの曲がり角でばったり会うたな。','直义，前些日子我们在那个拐弯处碰了个正着呢。'],
        ['ええ。別々に出たのに、同じ道を歩くことになりましたね。','是啊。明明是各自出门的，后来倒走了同一段路。'],
        ['うむ。待ち合わせずとも会えるものじゃな。','嗯。不约好也能碰见呢。'],
        ['次も会えるとは限りませぬが、それもよろしゅうございます。','不过下回未必碰得见，那也很好。']],
        // Both may recall the same witnessed event; stable slot parity needs no new save state.
        alternate:{opener:'直義',lines:[
          ['兄上、先日は松の道でお会いしましたね。','兄长，前些日子我们在松径碰见了呢。'],
          ['うむ。お前もあの道が好きなのか。','嗯。你也喜欢那条路么？'],
          ['ええ。行きと帰りでは、また違う眺めがございます。','是啊。去时和归时，所见的景致也不同。'],
          ['では、今度は反対から歩いてみるか。','那下回我也从另一头走走看吧。']]}},
      // A keepsake's actual shared inspection can become a spoken recollection.
      // The object may have moved since; do not claim it is in view now.
      {event:'round-stone-seen',scene:'study',sourceScenes:['veranda','study'],opener:'直義',
        sharedSimulation:true,stoneMemory:true,daylight:true,fact:'stone-seen',
        activities:{'尊氏':'jizo','直义':['reading','sutra']},lines:[
        ['兄上、先日はあの石を二人で眺めましたね。','兄长，前些日子我们一道端详过那块石头呢。'],
        ['うむ。丸い石にも、いろいろな面があるものじゃ。','嗯。圆石也有各式各样的面啊。'],
        ['丸いと申しても、見る向きによるのでございますね。','说是圆的，也得看从哪个方向看呢。']],
        alternate:{opener:'尊氏',lines:[
          ['直義、あの石は二人で見ておるうちに面白くなったな。','直义，那块石头，两个人看着看着便有趣起来了呢。'],
          ['ええ。一つの石にも、見るところは幾つもございますね。','是啊。一块石头也有好几处可看的呢。'],
          ['ふふ。飽きぬものじゃ。','呵呵，倒不叫人腻烦。']]}},
      {event:'stream-listen',scene:'stream',opener:'直義',lines:[
        ['兄上、先日は葉がくるくると回っておりましたね。','兄长，前些日子那片叶子一直在打转呢。'],
        ['ああ。水が筆を持てば、あんな輪を描くかの。','是啊。若水也有笔，大概会画出那样的圈吧。'],
        ['ふふ。紙には留まりませぬね。','呵呵。却留不到纸上呢。']]}
    ];
    const history = c.life?.recent;
    if (!Array.isArray(history)) return null;
    // A recent incident can be recalled once; later occurrences may become new memories.
    // chatSeen already persists the day a topic starts, so old saves need no migration.
    const today = Date.parse(c.g.date);
    const available = stories.filter(story=>story.scene===c.scene).map(story=>{
      const seen = (s.chatSeen || {})['shared-recall-'+story.event];
      // Completed shared artwork viewings are recorded as public simulation milestones.
      // Never derive a shared memory from a private sketch, a refusal or a stone whisper.
      const strictShared = story.sharedArtwork || story.sharedSimulation;
      const records = strictShared && Array.isArray(c.life.milestones)
        ? [...c.life.milestones,...history] : history;
      const row = records.findLast(row=>{
        if(row?.id!==story.event || typeof row.date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return false;
        if(strictShared && (row.source!=='simulation' || !(story.sourceScenes || [story.sourceScene || story.scene]).includes(row.scene) ||
          (story.fact && row.fact!==story.fact) ||
          !Array.isArray(row.participants) || row.participants.length!==2 ||
          !['尊氏','直义'].every(who=>row.participants.includes(who)))) return false;
        if(story.sharedSimulation && (!Number.isInteger(row.slot) || row.slot<0)) return false;
        if(story.stoneMemory){
          const stone=c.life?.depth?.items?.stone;
          if(stone?.author!=='尊氏'||stone.source!=='stream'||
            !Number.isSafeInteger(stone.slot)||stone.slot<0||stone.slot>=row.slot||
            !Number.isSafeInteger(row.slot)||stone.seenTogether!==row.slot||
            !Number.isSafeInteger(c.life.cursor)||row.slot>c.life.cursor) return false;
        }
        const played = Date.parse(row.date), age = (today-played)/864e5;
        return age>=1 && age<=7 && new Date(played).toISOString().slice(0,10)===row.date &&
          (!seen || row.date>seen);
      });
      return {story,row};
    }).filter(entry=>entry.row);
    const choices=available.map(({story,row})=>{
      const voice=story.alternate && row.slot%2===1 ? story.alternate : story;
      return {
      id:'shared-recall-'+story.event, opener:voice.opener, scene:story.scene,
      cooldownDays:3, when:{scenes:[story.scene],...(story.daylight?{periods:['morning','noon','afternoon']}: {}),
        ...(story.activities?{activities:story.activities}: {})},
      beats:voice.lines.map(([ja,zh],i)=>({who:i%2?'B':'A',ja,zh,
        act:i===0?'recall':'respond',status:i===0?'witnessed':'response',
        evidence:row.date,replyTo:i?i-1:null}))
    };}).filter(topic=>fits(topic,c));
    return choices.length ? choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))] : null;
  }

  function compose(c,rng=Math.random) {
    const culture=culturalTopic(c);
    if(culture && rng()<.3) return culture;
    const shared=sharedMemoryTopic(c,rng);
    if(shared && rng()<.35) return shared;
    const memory = c.life?.milestones?.findLast(e=>e.fact==='cat-leaf' && e.date<c.g.date &&
      ['尊氏','直义'].every(who=>e.participants.includes(who)));
    const options = topics.filter(t=>t.scenes.includes(c.scene) && (!t.when || t.when(c)));
    if (memory && c.scene==='veranda') options.push({id:'cat-memory',issue:'cat-leaf',attention:['look'],memory});
    if (c.life?.depth) {
      const who=rng()<.52?'尊氏':'直義';
      const thread=grounded(c,who);
      if (thread && (!options.length || rng()<.52)) return {
        id:'observed-'+thread.id,opener:who,scene:c.scene,cooldownDays:14,
        beats:[{...thread.first,who:'A',act:'observe',replyTo:null},
          {...thread.second,who:'B',act:'respond',replyTo:0}]
      };
    }
    if (!options.length) return null;
    const opener = rng()<0.5?'尊氏':'直義';
    const other = opener==='尊氏'?'直義':'尊氏';
    const actorOf = who => c.life?.actors?.[who==='尊氏'?'尊氏':'直义'];
    const choose = choices => {
      let value = rng()*choices.reduce((sum,[,weight])=>sum+weight,0);
      return choices.find(([,weight])=>(value-=weight)<0)?.[0];
    };
    const selected = choose(options.map((topic,index)=>[index,topic.attention.includes(actorOf(opener)?.attention)?4:1]));
    const topic = options[selected];
    let move = topic.memory?'recall':opener==='尊氏'?'observe':'ask';
    let who = opener;
    const beats = [];
    const used = new Set();
    const lines = {observe:topic.look,ask:topic.ask,hypothesis:topic.hypothesis,counter:topic.counter,verify:topic.verify,
      recall:opener==='尊氏'?['あの猫、鳥を待つ顔で、葉を捕ったな。','那猫摆出等鸟的神情，捉到的却是叶子。']:
        ['兄上、猫の獲物は落葉でございましたね。','兄长，那猫捉到的是片落叶呢。'],
      remember:other==='尊氏'?['葉のほうが、よく跳ねたからな。','落叶倒是跳得更高嘛。']:
        ['猫の目は、落葉を追っておりました。','猫的目光倒是跟着落叶走了。']};
    const status = {observe:'observed',recall:'witnessed',remember:'witnessed',hypothesis:'inferred',
      counter:'unconfirmed',ask:'unconfirmed',unknown:'unconfirmed',revise:'unconfirmed',verify:'proposed'};
    for(let i=0;i<6 && move && move!=='silence';i++) {
      const line = lines[move] || endings[who][move];
      if (!line) break;
      beats.push({who:who===opener?'A':'B',ja:line[0],zh:line[1],act:move,
        entity:topic.id,claim:topic.issue,status:status[move] || 'response',
        replyTo:i?i-1:null,evidence:topic.memory?.slot ?? null});
      used.add(move);
      who = who===opener?other:opener;
      const audience = actorOf(who);
      const candidates = (replies[move] || []).filter(([act])=>!used.has(act) &&
        (who==='直義' || act!=='hypothesis') && (who==='尊氏' || act!=='counter'));
      move = choose(candidates.map(([act,weight])=>[act,
        act==='decline' && audience?.intent==='project' ? weight*3 : weight]));
    }
    return {id:'semantic-'+topic.id,opener,beats,cooldownDays:1,scene:c.scene};
  }

  // Present an already recorded simulation event, not a second conversation
  // or a new memory. Only a fresh slot and the actual participants qualify.
  let lastLifeReport = null;
  function lifeReportTopic(c, ms, continuing = false) {
    if (!Number.isFinite(ms) || !['veranda','study'].includes(c.scene) || !SanjoLife.visible(s) ||
        s.story || s.storyCaption || c.life?.invitation ||
        Object.keys(s.away || {}).length || window.SanjoMetaPlaying?.() ||
        !['morning','noon','afternoon'].includes(c.g.period) ||
        (c.scene==='veranda' && !['clear','cloudy'].includes(c.g.weather?.kind))) return null;
    const slot=Math.floor(ms/SanjoLife.SLOT);
    if (!continuing && ms-slot*SanjoLife.SLOT>=90000) return null;
    const row=c.life?.recent?.findLast(e=>e?.slot===slot && e.date===c.g.date &&
      e.source==='simulation' && e.scene===c.scene && e.participants?.length===2 &&
      ['尊氏','直义'].every(w=>e.participants.includes(w)) &&
      ['bird-observation-shared','bird-observation-declined','plant-sketch-seen','plant-sketch-decline','round-stone-seen','round-stone-recall','portrait-seen','portrait-question','portrait-decline','hat-seen','hat-joke','hat-decline'].includes(e.id));
    if (!row) return null;
    const plant=row.id.startsWith('plant-sketch-'), stone=row.id.startsWith('round-stone-'), portrait=row.id.startsWith('portrait-'), hat=row.id.startsWith('hat-');
    if (portrait || hat ? c.scene!=='study' : !stone && c.scene!=='veranda') return null;
    if (!['尊氏','直义'].every(w=>{
      const a=c.life?.actors?.[w];
      return a?.scene===c.scene && a.status==='active' &&
        (hat ? (w==='尊氏'?a.id==='jizo':a.id==='reading') && a.since<slot : portrait ? (w==='尊氏'?a.id==='jizo':a.id==='reading'&&a.since===slot) : stone ? (c.scene==='study' ? (w==='尊氏'?a.id==='jizo':['reading','sutra'].includes(a.id)) : ['rest','look','tea'].includes(a.id)) : plant ? a.intent!=='routine' && ['rest','look',w==='尊氏'?'birds':'flowers'].includes(a.id) :
          a.intent==='rest' && ['rest','look','tea'].includes(a.id)) && Number.isSafeInteger(a.since) &&
        Number.isSafeInteger(a.until) && a.since<=slot && slot<a.until;
    })) return null;
    const key=JSON.stringify([row.date,slot,row.scene,row.id,row.fact,row.sketchSubject]);
    const beat=(who,ja,zh)=>({who,ja,zh});
    let beats;
    if (hat) {
      // Private drawings are never projected; both must have witnessed the offer.
      const k=c.life?.keepsakes, offer=k?.hatOffer;
      const age=(Date.parse(row.date)-Date.parse(k?.hatSketch))/864e5;
      if (row.fact!==null || typeof k?.hatSketch!=='string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(k.hatSketch) || !Number.isFinite(age) || age<2 ||
          offer?.slot!==slot || offer.date!==row.date || offer.reply!==row.id) return null;
      if (row.id==='hat-seen') beats=[
        beat('A','兄上、この二つの烏帽子、どちらがお好みでございますか。','兄长，这两顶乌帽子，您更喜欢哪一顶？'),
        beat('B','こっちの傾いたほうじゃ。真っ直ぐなのは、まだ誰もかぶっておらぬように見える。','歪的这顶。端正的倒像还没有人戴过。')];
      else if (row.id==='hat-joke') beats=[
        beat('A','兄上、烏帽子を二つ描いてみました。','兄长，我试着画了两顶乌帽子。'),
        beat('B','この傾いたのが、わしのか。','歪的这顶是我的么？'),
        beat('A','どちらも兄上のものでございます。真っ直ぐにおかぶりになるかどうかは、兄上次第。','两顶都是兄长的。戴得端正与否，全在兄长自己。')];
      else beats=[
        beat('A','兄上、小さな絵を一枚お目にかけてもよろしゅうございますか。','兄长，可愿看一张小图？'),
        beat('B','まだ墨が乾いておらぬ。今はしまっておいてくれ。','墨还没干，此刻先收着吧。'),
        beat('A','承知いたしました。','知道了。')];
      return {id:'live-hat',opener:'直義',beats,replay:key,hatPresent:row.id!=='hat-decline'};
    }
    if (portrait) {
      // The completed drawing and the actual offer must agree with this witnessed row.
      // A refusal never reveals the subject of the picture.
      const k=c.life?.keepsakes, offer=k?.portraitOffer;
      if (row.fact!==null || typeof k?.finished!=='string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(k.finished) || k.finished>=row.date ||
          offer?.slot!==slot || offer.date!==row.date || offer.reply!==row.id) return null;
      if (row.id==='portrait-seen') beats=[
        beat('A','直義、先ごろ描いたお前の絵じゃ。','直义，这是前些日子给你画的小像。'),
        beat('B','この眉間の一筆、昔、裁許をしておりました折のようでございますね。','眉间这一笔，倒像从前断案时的模样呢。')];
      else if (row.id==='portrait-question') beats=[
        beat('A','直義、これを見よ。','直义，你看看这个。'),
        beat('B','兄上、なぜうつむいておるところばかりお描きになるのでございますか。','兄长，何以偏画我低头的时候？'),
        beat('A','顔を上げられては、描いておるのが知れるからの。','你一抬头，岂不就知道我在画你了。')];
      else beats=[
        beat('A','直義、小さな絵が一枚ある。見るか。','直义，有张小画，要看看么？'),
        beat('B','兄上、今は書を読みとうございます。そのままおしまいくださいませ。','兄长，我此刻想读书，请先收着吧。'),
        beat('A','うむ。','嗯。')];
      return {id:'live-portrait',opener:'尊氏',beats,replay:key,portraitPresent:row.id!=='portrait-decline'};
    }
    if (stone) {
      const item=c.life?.depth?.items?.stone, study=c.scene==='study', recall=row.id==='round-stone-recall';
      if (!item || item.author!=='尊氏' || item.source!=='stream' || item.place!==c.scene ||
          !Number.isSafeInteger(item.slot) || item.slot<0 || item.slot>=slot ||
          (study ? ((item.position && item.position!=='paper') || !Number.isSafeInteger(item.firstUse) || item.firstUse<=item.slot || item.firstUse>=slot) : !!item.position) ||
          (recall ? row.fact!=='stone-recalled' || item.recalledTogether!==slot || !Number.isSafeInteger(item.seenTogether) || item.seenTogether<=item.slot || item.seenTogether>=slot : row.fact!=='stone-seen' || item.seenTogether!==slot)) return null;
      if (study) beats=recall ? [
        beat('A','兄上、この石を二人で眺めたことがございましたね。','兄长，我们曾一道端详过这块石头呢。'),
        beat('B','うむ、覚えておるぞ。','嗯，我记得。')]:[
        beat('A','兄上、この石はこちらの面のほうが平らでございますね。','兄长，这块石头倒是这一面更平些。'),
        beat('B','拾った折には気づかなんだな。','捡来的时候倒没留意。'),
        beat('A','では、また巻物の端に置いておきましょう。','那么，还是放回卷角吧。')];
      else beats=recall ? [
        beat('A','直義、この石、先ごろ二人で眺めたな。','直义，前些日子我们一道端详过这块石头呢。'),
        beat('B','はい、覚えております。','是啊，我记得。')]:[
        beat('A','直義、見よ。この石、こちらはあまり丸くないぞ。','直义，你看，这块石头这一边不甚圆呢。'),
        beat('B','なるほど、こちらのほうが面白うございますね。','原来如此，倒是这一边更有趣呢。'),
        beat('A','では、元の所へ置いておこう。','那么，还是搁回原处吧。')];
      return {id:'live-round-stone',opener:study?'直義':'尊氏',beats,replay:key,stonePresent:!recall};
    }
    if (plant) {
      if (row.id==='plant-sketch-decline' && row.fact===null && row.sketchSubject==null) beats=[
        beat('A','兄上、小さな絵を一枚お目にかけてもよろしゅうございますか。','兄长，可愿看一张小图？'),
        beat('B','今はもう少し、静かに座っておりたい。','此刻还想再静坐片刻。'),
        beat('A','さようでございますか。','这样啊。')];
      else if (row.id==='plant-sketch-seen' && row.fact==='plant-sketch-view') {
        const subjects={shoot:['若芽','小芽'],leaf:['若葉','新叶'],flower:['花びら','花瓣'],fruit:['実','果实'],dormant:['冬木の枝','冬枝']};
        if (!Object.hasOwn(subjects,row.sketchSubject)) return null;
        const [ja,zh]=subjects[row.sketchSubject];
        beats=[beat('A','兄上、先ごろ描いた'+ja+'の絵でございます。','兄长，这是前些日子画的'+zh+'小图。'),
          beat('B','墨は薄いが、形はよう分かるな。','墨色虽淡，形状却看得分明。'),
          beat('A','ありがとうございます。では、しまっておきましょう。','多谢兄长。那么，我先收起来了。')];
      } else return null;
      return {id:'live-plant-sketch',opener:'直義',beats,replay:key,sketchSubject:row.id==='plant-sketch-seen'?row.sketchSubject:null};
    }
    if (row.id==='bird-observation-declined' && row.fact===null) beats=[
      beat('A','直義、鳥のことで面白い話があるぞ。聞くか。','直义，有件关于鸟儿的小事，想听么？'),
      beat('B','兄上、今しばし、静かに座っておりとうございます。','兄长，我此刻想再静坐一会儿。'),
      beat('A','うむ。','嗯。')];
    else if (row.id==='bird-observation-shared') {
      const words={
        'bird-report-building':['先ごろ、松の枝で、鳥が草をくわえておるのを見たぞ。','先前我看见松枝间有鸟衔草。'],
        'bird-report-nesting':['先ごろ、鳥が巣に伏しておるのを見たぞ。','先前我看见鸟伏在巢里。'],
        'bird-report-empty':['先に見た時は、鳥の巣が空であったぞ。','先前我看时，鸟巢是空的。']
      };
      if (!Object.hasOwn(words,row.fact)) return null;
      beats=[beat('A',...words[row.fact]),
        beat('B','いつご覧になったのでございますか。','兄长是什么时候看见的呢？'),
        beat('A','さて、庭の鳥を眺めておった折じゃ。','唔，是先前在庭院观鸟的时候。')];
    } else return null;
    return {id:'live-bird-report',opener:'尊氏',beats,replay:key};
  }

  function talk(t, c, starter) {
    const generation = ++chatGeneration;
    talking = true; mine = ''; liveGesture = null;
    let A = t.opener && t.opener !== 'any' ? t.opener : starter || (Math.random() < INIT['尊氏'] ? '尊氏' : '直義');
    const B = A === '尊氏' ? '直義' : '尊氏';
    if (!t.replay) {
      s.chatSeen = s.chatSeen || {}; s.chatSeen[t.id] = c.g.date; saidAt[t.id] = Date.now();
      if (window.SanjoMemory) SanjoMemory.record('chat', t.id, { participants:[A,B] });
    }
    let i = 0, endedAt = null;
    const teaAgreement = t.id === 'gpt-tea-quiet-choice' ? teaSession(c) : null;
    function step() {
      const b = box();
      if (!writable() || asleep() || (window.SanjoPresentation?.browsing() && !SanjoLife.visible(s) && !drawnHere()) || Date.now() < manual || i >= t.beats.length || !b || !together(c.scene) || ctx().scene !== c.scene || window.SanjoFestivalPlaying?.() || window.SanjoHistoricalPlaying?.() || s.story || (mine && b.textContent !== mine)) return finish(); // someone else took the box
      if (t.replay && lifeReportTopic(ctx(),simMs(),true)?.replay!==t.replay) return finish();
      if (shrineQuiet(ctx())) return finish();
      // Activity-bound present-tense topics must retain their weather and period as well.
      if (t.when?.activities && !fits(t, ctx(), true)) return finish();
      if ((catNeeds.has(t.when?.needs) || ['winter-hearth','hearth-neighbor','hearth-neighbor-cat','hearth-lit','hotaru-present'].includes(t.when?.needs)) && !fits(t, ctx(), true)) return finish();
      liveGesture = null;
      const beat = t.beats[i++], who = beat.who === 'A' ? A : B;
      let v = beat[who] || [beat.ja, beat.zh];
      if (beat.alt && Math.random() < 0.5) v = beat.alt[Math.floor(Math.random() * beat.alt.length)];
      b.textContent = mine = who + ' · ' + fill(v[0], c) + ' / ' + fill(v[1], c);
      // An explicitly authored smile belongs to the speaker and this exact subtitle only.
      // Ephemeral; it must not lengthen the line.
      if (beat.expression==='smile' && t.when?.activities)
        liveGesture={kind:'spoken-smile',speaker:who==='尊氏'?'bro':'tada',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // Only after the brother's final assent is actually spoken; an interrupted offer is not agreement.
      if (teaAgreement && i === t.beats.length && teaAgreement === teaSession(ctx())) quietTea = teaAgreement;
      // Only a recipient's explicit acceptance authorizes the visual cue.
      if (i===2 && beat.who==='B' && beat.gesture==='accept-sleeve-help' &&
          t.beats[0]?.gesture==='offer-sleeve-help' && t.when?.activities)
        liveGesture={kind:'sleeve',helper:A==='尊氏'?'bro':'tada',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // The wearer may also ask for help; the responding brother must assent.
      if (i===2 && beat.who==='B' && beat.gesture==='accept-request-sleeve-help' &&
          t.beats[0]?.who==='A' && t.beats[0]?.gesture==='request-sleeve-help' && c.scene==='veranda' &&
          t.when?.activities?.['尊氏']==='rest' && t.when?.activities?.['直义']==='rest')
        liveGesture={kind:'sleeve',helper:who==='尊氏'?'bro':'tada',topic:t,scene:c.scene,line:mine,started:Date.now()};
      if (i===3 && A==='直義' && beat.who==='A' && beat.gesture==='show-study-book' && t.beats[1]?.who==='B' && t.beats[1]?.gesture==='accept-study-reading' && c.scene==='study' && t.when?.activities)
        liveGesture={kind:'book',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // A reader may explicitly accept the painter's request to see the open book.
      if (i===2 && A==='尊氏' && beat.who==='B' && beat.gesture==='accept-and-show-study-book' && t.beats[0]?.who==='A' && t.beats[0]?.gesture==='request-study-book' && c.scene==='study' && t.when?.activities)
        liveGesture={kind:'book',topic:t,scene:c.scene,line:mine,started:Date.now()};
      if (i===3 && A==='尊氏' && beat.who==='A' && beat.gesture==='show-study-paint' && t.beats[1]?.who==='B' && t.beats[1]?.gesture==='accept-study-paint' && c.scene==='study' && t.when?.activities)
        liveGesture={kind:'paint',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // The painter may also explicitly accept a reader's request and show his own sheet.
      if (i===2 && A==='直義' && beat.who==='B' && beat.gesture==='accept-and-show-study-paint' && t.beats[0]?.who==='A' && t.beats[0]?.gesture==='request-study-paint' && c.scene==='study' && t.when?.activities)
        liveGesture={kind:'paint',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // A witnessed drawing stays in its owner's hands for the first two beats only.
      if (t.id==='live-plant-sketch' && t.sketchSubject && i<=2)
        liveGesture={kind:'life-sketch',topic:t,scene:c.scene,line:mine,started:Date.now()};
      if (t.id==='live-hat' && t.hatPresent && i<=2)
        liveGesture={kind:'life-hat',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // Only a witnessed, accepted portrait offer raises the finished sheet.
      if (t.id==='live-portrait' && t.portraitPresent && i<=2)
        liveGesture={kind:'life-portrait',topic:t,scene:c.scene,line:mine,started:Date.now()};
      // A remembered stone is not a present inspection.
      if (t.id==='live-round-stone' && t.stonePresent && i<=2)
        liveGesture={kind:'life-stone',topic:t,scene:c.scene,line:mine,started:Date.now()};
      if (beat.end && Math.random() < beat.end) { i = t.beats.length; endedAt = beat; }
      // Leave time for approaching, touching the sleeve, and returning before the next line.
      timer = setTimeout(step, liveGesture && liveGesture.kind!=='spoken-smile' ? 6500 : 4200 + Math.random() * 2800);
    }
    advance = () => { clearTimeout(timer); step(); return talking; };
    step();
    function finish() {
      talking = false; liveGesture = null; advance = null; clearTimeout(timer);
      const last = mine; mine = '';
      setTimeout(() => { const b = box(); if (generation === chatGeneration && !talking && last && b && b.textContent === last) b.textContent = ''; }, 5000);
      nextAt = Date.now() + gap();
      // 転題: a topic (or a beat that ended it) may name what comes next
      const nx = (endedAt && endedAt.next) || t.next, nt = nx && SanjoChatTopics.find(x => x.id === nx);
      if (nt) setTimeout(() => { if (writable() && !talking && idle()) { const c2 = ctx(); if (together(c2.scene) && fits(nt, c2)) talk(nt, c2, B); } }, 6000);
    }
  }

  // Living history: additive state, advanced only by the writable leader.
  function writable(){return typeof isLeader!=='undefined' && isLeader && !readOnly && ownLease();}
  function rememberLife(h,c,line,id,done){
    h.recent.push({date:c.g.date,text:line,id,done});h.recent=h.recent.slice(-120);
    const y=c.g.date.slice(0,4),season=c.g.season.name;
    const yr=h.years[y]||(h.years[y]={});const bucket=yr[season]||(yr[season]={});
    bucket[id]=(bucket[id]||0)+1;
  }
  function sharedMoment(c,h){
    // Legacy sharedDate remains the first-event marker; a second small scene is optional.
    const events=[
      {id:'shoot-guess',scene:'veranda',youngShoot:true,text:'直义在观察山茶时，招呼正在廊下歇息的哥哥看根旁的小芽，猜想是不是山茶的新枝。尊氏说也许是别的种子。直义又看了一会儿，说等叶子舒展再辨认。两人没有急着下结论。'},
      {id:'tea-care',scene:'veranda',text:'直义给哥哥沏茶，自己也倒了一杯。'},
      {id:'sleeve-leaf',scene:'veranda',text:'尊氏见弟弟袖上沾了一片叶子，伸手替他拂去。直义低头看看，又替哥哥理了理翻起的袖缘。'},
      {id:'cat-water',scene:'veranda',catHere:true,text:(h.habits['cat-water']||0)>0?'尊氏先把茶碗往里挪了挪，给猫的小水碗让出位置。直义盛了清水，仍由猫自行来去。':'直义在廊边另放了一只盛清水的小碗。尊氏把自己的茶碗往里挪了挪，任猫自行来去。'},
      {id:'cat-nap-quiet',scene:'veranda',catAsleep:true,text:'尊氏正要唤弟弟，直义指了指睡着的猫。尊氏便凑近一些，放轻了声音。'},
      {id:'two-brush-bird',scene:'study',twoPens:true,text:'尊氏在闲纸上画了一道弧，说是山。直义在弧的一端添了个尖嘴。尊氏又点上一只眼睛，笑道：「山飞起来了。」两人将闲纸搁在案前晾墨。'},
      {id:'ink-island',scene:'study',drawing:true,text:'尊氏在一张闲纸上点了一团墨，说像一座岛。直义问船从何处靠岸。尊氏看看那片空白，笑道：「连海都没有呢。」两人笑了一阵。'},
      {id:'brush-care',scene:'study',text:'直义替哥哥磨墨，尊氏随后自己洗净了笔。'},
      {id:'quiet-water',scene:'stream',text:'兄弟在溪边坐了一会儿，听水声。'},
      {id:'stream-stone',scene:'stream',text:'尊氏拾起一枚扁石，问弟弟像不像一尾鱼。直义翻过石头看了看，又将它放回水边。'},
      {id:'stream-listen',scene:'stream',text:'直义听见水声忽然变了，示意哥哥静听。尊氏听了一阵，指给弟弟看一片被水推着打转的落叶。'},
      {id:'winter-sun',scene:'veranda',winterSun:true,text:'直义把书挪到日照处，尊氏也移近了一些。两人各自读书。'},
      {id:'horse-joke',scene:'study',text:'尊氏画了一匹马。直义端详片刻，说更像驴。尊氏笑了。'},
      {id:'horse-recall',scene:'study',text:'尊氏指着新画的马问：「这回不像驴了吧？」直义笑了。',needs:'horse-joke'},
      {id:'learn-brush',scene:'study',text:'尊氏记得直义洗笔的做法，自己照样洗了笔。',habit:'brush-care'},
      {id:'learn-rest',scene:'study',text:'直义写坏一字，看看纸，决定留下这一张。'},
      {id:'cat-cord',scene:'veranda',catHere:true,text:'猫挣脱红绳，钻到廊下。尊氏蹲下来等它自己出来，直义把绳收好。'},
      {id:'cat-recall',scene:'veranda',catHere:true,text:'直义见猫又往廊下钻，笑道：「这回倒不必解绳了。」',needs:'cat-cord'},
      {id:'tea-recall',scene:'veranda',text:'尊氏记得弟弟上回泡的茶，今日也照那个浓淡沏了一壶。',habit:'tea-care'},
      {id:'bird-nest',scene:'veranda',nest:true,text:'尊氏发现松枝间有鸟衔草，便招呼直义远远看着。',trace:'birds'},
      {id:'flower-share',scene:'veranda',text:'直义请哥哥一同看看自己观察过的植株。',trace:'flowers'}
    ];
    const pool=events.filter(e=>e.scene===c.scene&&(!e.youngShoot||(h.garden?.plant?.stage==='shoot'&&['morning','noon','afternoon'].includes(c.g.period)&&['clear','cloudy'].includes(c.g.weather?.kind)&&h.actors?.['直义']?.scene==='veranda'&&h.actors['直义'].id==='flowers'&&h.actors['直义'].status==='active'&&h.actors?.['尊氏']?.scene==='veranda'&&['rest','look'].includes(h.actors['尊氏'].id)&&h.actors['尊氏'].status==='active'))&&(!e.twoPens||(['尊氏','直义'].every(who=>c.life?.actors?.[who]?.scene==='study')&&c.life.actors['尊氏'].id==='jizo'&&c.life.actors['直义'].id==='sutra'))&&(!e.drawing||c.life?.actors?.['尊氏']?.id==='jizo')&&(!e.catHere||fits({id:e.id,when:{needs:'cat-here'}},c,true))&&(!e.catAsleep||fits({id:e.id,when:{needs:'cat-asleep'}},c,true))&&(!e.winterSun||(c.g.season.name==='冬'&&c.g.weather.kind==='clear'&&['morning','noon','afternoon'].includes(c.g.period)))&&(!e.nest||h.garden?.bird.stage==='building')&&(!e.needs||(h.jokes[e.needs]&&h.jokes[e.needs]<c.g.date))&&(!e.habit||(h.habits[e.habit]||0)>=2)&&(!e.trace||h.traces[e.trace])&&(!['horse-joke','cat-cord'].includes(e.id)||!h.jokes[e.id]));
    const ordinary=new Set(['tea-care','brush-care','quiet-water','stream-listen','winter-sun','learn-rest','cat-water','cat-nap-quiet','sleeve-leaf']);
    const today=h.recent.filter(r=>r.date===c.g.date&&events.some(e=>e.id===r.id));
    const eligible=h.sharedDate===c.g.date ? (today.length===1 ? pool.filter(e=>ordinary.has(e.id)&&e.id!==today[0].id) : []) : pool;
    if(!eligible.length)return false;
    const e=pick(eligible.map(e=>({...e,weight:1+Math.min(2,(h.habits[e.id]||0)/4)})));
    h.sharedDate=c.g.date;h.habits[e.id]=(h.habits[e.id]||0)+1;if(e.id==='horse-joke'||e.id==='cat-cord')h.jokes[e.id]=c.g.date;
    rememberLife(h,c,e.text,e.id,false);SanjoMemory.record('shared-life',e.text,{event:e.id});
    const b=box();b.textContent=e.text;setTimeout(()=>{if(b.textContent===e.text)b.textContent='';},12000);nextAt=Date.now()+30000;save();return true;
  }

  // A real room transition can shorten an existing wait, at most once per minute.
  let lastViewedScene = null, lastArrivalBoost = -Infinity;
  let pendingArrival = null;
  function tick() {
    if (writable()) {
      const scene = ctx().scene, now = Date.now();
      const indoor = !!window.SanjoMountain?.indoor?.();
      const view = (indoor ? 'in:' : 'out:') + scene;
      if (lastViewedScene !== null && view !== lastViewedScene)
        pendingArrival = indoor ? { view, expires: now + 60000 } : null;
      if (pendingArrival && (pendingArrival.view !== view || now >= pendingArrival.expires)) pendingArrival = null;
      if (pendingArrival && !talking && idle() && together(scene)) {
        if (now - lastArrivalBoost >= 60000) {
          nextAt = Math.min(nextAt, now + 5000);
          lastArrivalBoost = now;
        }
        pendingArrival = null;
      }
      lastViewedScene = view;
    }
    // A fresh simulation report can be shown before the ordinary chat gap,
    // but never interrupts an existing caption, story, quiet tea or conversation.
    if (writable() && !talking && idle() && typeof simMs==='function') {
      const c=ctx(), report=lifeReportTopic(c,simMs());
      if (report && report.replay!==lastLifeReport) {
        lastLifeReport=report.replay; talk(report,c); return;
      }
    }
    if (!writable() || talking || Date.now() < nextAt || !window.SanjoChatTopics || !idle()) return;
    const c = ctx(); if (!together(c.scene) || shrineQuiet(c)) return; if (Math.random() < 0.18 && s.livingHistory?.habits && sharedMoment(c,s.livingHistory)) return; let ok = SanjoChatTopics.filter(t => fits(t, c));
    const fresh = ok.length > 0;
    if (!fresh) ok = reprise(c);
    if(Math.random()<0.35){const generated=compose(c);if(generated&&fits(generated,c)){talk(generated,c);return;}}
    if (Math.random() < 0.15 || !ok.length) { nextAt = Date.now() + 15e3; return; } // sometimes they just sit
    talk(pick(ok, fresh), c);
  }
  setInterval(tick, 5000);
  function pokeFeedback(message) {
    const el = document.createElement('div');
    el.setAttribute('role','status');
    el.style.cssText='position:fixed;left:50%;top:12%;transform:translateX(-50%);max-width:85vw;padding:8px 14px;background:#30291ee8;color:#fff8e8;border-radius:6px;z-index:1001;pointer-events:none;text-align:center';
    document.getElementById('sanjoPokeFeedback')?.remove();
    el.id='sanjoPokeFeedback'; el.textContent=message; document.body.append(el);
    setTimeout(()=>el.remove(),2400);
    return false;
  }
  function poke(who) {
    if (!writable()) return pokeFeedback('此页暂时只读，另一页可能正在照看小院。');
    // 剧情已经结束、只剩结尾还挂着：轻触先收尾，再照常开口（Claude）
    if (!s.story && s.storyCaption && window.SanjoStoryFinish && !window.SanjoStoryFinish()) return true; // 刚翻到结尾，先让人看一眼
    // 长剧情进行中：轻触翻到下一段（Claude）；节日、历史、meta 事件仍然只提示
    if (s.story && !window.SanjoFestivalPlaying?.() && !window.SanjoHistoricalPlaying?.() && !window.SanjoMetaPlaying?.()) return window.SanjoStoryAdvance?.() ? true : pokeFeedback('故事正在进行，稍候会接着说下去。');
    if (window.SanjoFestivalPlaying?.() || window.SanjoHistoricalPlaying?.() || window.SanjoMetaPlaying?.() || s.story) return pokeFeedback('正在发生别的故事，稍候再来。');
    if (talking && advance && advance()) return true;
    const c = ctx(), b = box();
    if (!b || b.querySelector('button') || (window.SanjoPresentation?.browsing() && !SanjoLife.visible(s) && !drawnHere()) || !together(c.scene) || (s.away && Object.keys(s.away).length) || asleep()) return pokeFeedback('两人此刻不便交谈。');
    if (shrineQuiet(c)) return pokeFeedback('此刻正在礼佛，且让他们安静片刻。');
    if (teaQuiet(c)) return pokeFeedback('两人想静静喝完这盏茶。');
    const pool = SanjoChatTopics.filter(t => fits(t,c,true) && (!t.opener || t.opener === 'any' || t.opener === who));
    if (!pool.length) return pokeFeedback('此刻没有合适的话题。');
    const fresh = pool.filter(t => fits(t,c) && !saidAt[t.id]);
    const choices = fresh.length ? fresh : pool.slice().sort((a,b)=>(saidAt[a.id]||0)-(saidAt[b.id]||0)).slice(0,5);
    manual = 0;
    talk(pick(choices),c,who); return true;
  }
  function validLiveGesture(kind){
    const cue=liveGesture;
    if(cue?.kind!==kind)return null;
    if(!cue||!talking||!writable()||box()?.textContent!==cue.line||s.story||s.storyCaption||
       Object.keys(s.away||{}).length||window.SanjoFestivalPlaying?.()||window.SanjoHistoricalPlaying?.()||
       window.SanjoMetaPlaying?.()||Date.now()<manual)return null;
    const c=ctx();
    return c.scene===cue.scene&&together(c.scene)&&fits(cue.topic,c,true)?cue:null;
  }
  function spokenSmile(){
    const cue=validLiveGesture('spoken-smile');
    if(!cue||!SanjoLife.visible(s)||window.SanjoPresentation?.browsing()||asleep())return null;
    const age=Date.now()-cue.started;
    return age>=0&&age<2200?cue.speaker:null;
  }
  function acceptedSleeveHelp(){return validLiveGesture('sleeve')?.helper||null;}
  // Presentation only; never transfers ownership or records a completed action.
  function studyBookShow(){
    const cue=validLiveGesture('book');
    if(!cue||!SanjoLife.visible(s)||window.SanjoPresentation?.browsing())return false;
    const age=Date.now()-cue.started;
    return age>=0&&age<6500;
  }
  function studyPaintShow(){
    const portrait=liveGesture;
    if(portrait?.kind==='life-portrait'){
      if(!talking||!writable()||box()?.textContent!==portrait.line||
         window.SanjoPresentation?.browsing()||window.SanjoFestivalPlaying?.()||window.SanjoHistoricalPlaying?.()||Date.now()<manual)return false;
      const age=Date.now()-portrait.started;
      if(age<0||age>=6500)return false;
      const current=lifeReportTopic(ctx(),simMs(),true);
      return current?.replay===portrait.topic.replay&&current.portraitPresent===true?'portrait':false;
    }
    const cue=validLiveGesture('paint');
    if(!cue||!SanjoLife.visible(s)||window.SanjoPresentation?.browsing())return false;
    const age=Date.now()-cue.started;
    // Claude 2026-12-31: a topic may name what the raised sheet shows ("sheet":"hand" for the Jizo hand).
    // Only 'hand' is recognised; without it the ordinary face study is shown, as before (true).
    return age>=0&&age<6500?(cue.topic?.sheet==='hand'?'hand':true):false;
  }
  function plantSketchShowing(){
    const cue=liveGesture;
    if(cue?.kind!=='life-sketch'||!talking||!writable()||box()?.textContent!==cue.line||
       window.SanjoPresentation?.browsing()||window.SanjoFestivalPlaying?.()||window.SanjoHistoricalPlaying?.()||Date.now()<manual)return null;
    const age=Date.now()-cue.started;
    if(age<0||age>=6500)return null;
    const current=lifeReportTopic(ctx(),simMs(),true);
    return current?.replay===cue.topic.replay&&current.sketchSubject===cue.topic.sketchSubject?current.sketchSubject:null;
  }
  function hatSketchShowing(){
    const cue=liveGesture;
    if(cue?.kind!=='life-hat'||!talking||!writable()||box()?.textContent!==cue.line||
       window.SanjoPresentation?.browsing()||window.SanjoFestivalPlaying?.()||window.SanjoHistoricalPlaying?.()||Date.now()<manual)return false;
    const age=Date.now()-cue.started;
    if(age<0||age>=6500)return false;
    const current=lifeReportTopic(ctx(),simMs(),true);
    return current?.replay===cue.topic.replay&&current.hatPresent===true;
  }
  function roundStoneLooking(){
    const cue=liveGesture;
    if(cue?.kind!=='life-stone'||!talking||!writable()||box()?.textContent!==cue.line||
       window.SanjoPresentation?.browsing()||window.SanjoFestivalPlaying?.()||window.SanjoHistoricalPlaying?.()||Date.now()<manual)return false;
    const age=Date.now()-cue.started;
    if(age<0||age>=6500)return false;
    const current=lifeReportTopic(ctx(),simMs(),true);
    return current?.replay===cue.topic.replay&&current.stonePresent===true;
  }
  function acceptedSleeveHelpPhase(){
    if(!acceptedSleeveHelp())return null;
    const age=Date.now()-liveGesture.started;
    if(age<0||age>=6500)return null;
    return age<2000?'approach':age<4500?'contact':'return';
  }
  // A new conversation must not inherit a previous offer's visual continuity.
  function acceptedSleeveHelpToken(){return acceptedSleeveHelp()?chatGeneration:null;}
  window.SanjoChat = { poke, compose, tick, reprise, gap, spokenSmile, studyBookShow, studyPaintShow, plantSketchShowing, hatSketchShowing, roundStoneLooking, acceptedSleeveHelp, acceptedSleeveHelpPhase, acceptedSleeveHelpToken, force: () => { nextAt = 0; talking = false; liveGesture=null; tick(); }, ctx, fits };
})();
