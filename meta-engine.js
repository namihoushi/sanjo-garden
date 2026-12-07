(function (root) {
  'use strict';
  const DAY=86400000;
  const WINDOW=300000;
  const RELEASE='living-depth-1';
  const releases={'living-simulation':['veranda','study','stream','bedroom'],
    'living-depth-1':['veranda','study','stream','bedroom','pines']};
  const defaults = typeof module!=='undefined' && module.exports ? require('./content/meta-events.js') : root.SanjoMetaEvents;
  const effects={
    'third-bowl': 7*60000,'water-note':5*60000,'noticed-path':5*60000,
    'works-paper':9*60000,'return-gift':8*60000,'shared-rest':6*60000
  };
  const giftNames={paper:'纸笺',flowers:'花枝'};
  function book(state) {
    return state.metaLife ||= {seen:{},changes:[],gifts:[],chronicle:[]};
  }
  function upgrade(state) {
    const m=book(state);
    if (m.release===RELEASE) return;
    const prior=m.release || (state.livingHistory?.actors && Object.keys(state.livingHistory.actors).length &&
      !state.livingHistory.depth ? 'living-simulation' : null);
    const known=prior && releases[prior];
    if (known) for (const feature of releases[RELEASE]) {
      if (!known.includes(feature) && !m.changes.includes(feature)) m.changes.push(feature);
    }
    m.release=RELEASE;
  }
  function offer(state,kind,date) {
    if (!Object.hasOwn(giftNames,kind)) return null;
    const m=book(state);
    if (m.gifts.some(g=>g.date===date) || m.gifts.filter(g=>!g.returned).length>=16) return null;
    const gift={id:date+'-'+kind,kind,name:giftNames[kind],date};
    m.gifts.push(gift);
    return gift;
  }
  function settle(state,input,roll=Math.random,events=defaults) {
    if (!input.visible || !input.idle || !input.leader || !input.together || input.visibleMinutes<3) return null;
    const {date,now,scene}=input;
    const m=book(state);
    const bucket=Math.floor(now/WINDOW);
    if (bucket<=(m.lastCheck??-Infinity)) return null;
    const age=seen=>(Date.parse(date)-Date.parse(seen))/DAY;
    if (m.lastDate && age(m.lastDate)<5) return null;
    const actors=state.livingHistory?.actors;
    const context={...input,changes:m.changes,seen:m.seen,gift:m.gifts.find(g=>!g.returned),
      quiet:Object.values(actors || {}).every(a=>['rest','tea','look'].includes(a.id)),
      water:state.livingHistory?.depth?.notes?.['直义']?.water?.question};
    const eligible=events.filter(e=>e.scene===scene && Object.hasOwn(effects,e.effect) &&
      (!m.seen[e.id] || (!e.once && age(m.seen[e.id])>=e.cooldown)) && e.when(context));
    if (!eligible.length) return null;
    m.lastCheck=bucket;
    for (const e of eligible) {
      if (roll()>=e.chance) continue;
      const row={id:e.id,scene,date,at:now,effect:e.effect,until:now+effects[e.effect]};
      if(e.effect==='return-gift') {
        if (!context.gift) continue;
        context.gift.returned=date;
        row.returned={gift:context.gift.id,name:context.gift.name,
          kind:context.gift.kind==='paper'?'小画':input.flowering?'山茶花枝':'松枝'};
        context.gift.returnedKind=row.returned.kind;
      }
      m.seen[e.id]=date;
      m.lastDate=date;
      m.current=row;
      m.chronicle.push(row);
      if (m.chronicle.length>48) m.chronicle.shift();
      const lines=row.returned?e.lines.map(([who,ja,zh])=>[who,
        ja.replace('{giftJa}',context.gift.kind==='paper'?'紙片':'花の枝'),
        zh.replace('{gift}',context.gift.name)]):e.lines;
      return {row,lines};
    }
    return null;
  }
  const api={release:RELEASE,offer,upgrade,settle};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.SanjoMeta=api;
})(globalThis);
