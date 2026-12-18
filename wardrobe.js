// Respect the life clock. No rendering or player input consumes a random draw.
(function(root){
  const colors=['丹枫','松青','藤紫','月白','鸦青','桃染'];
  const palette=[
    ['#984735','#72372b','#c27050'],['#39665b','#274a43','#759a7c'],
    ['#765b7d','#543c5c','#a389a7'],['#d1ddda','#9aaeb1','#82969b'],
    ['#343e59','#212940','#667493'],['#cc7b79','#a2555c','#f2ad94']
  ];
  const trims=['#ecd098','#96d2cc','#d95446'];
  function choose(h,g,random){
    const day=h.household.day;
    const roll=salt=>random(day,(h.seed||'')+'衣笥'+salt);
    const pick=(items,key)=>items[Math.floor(roll(key)*items.length)];
    const tired=h.household.persons.尊氏.effort>=3 && g.minutes<360;
    const painted=Date.parse(g.date)-Date.parse(h.completed.jizo)===86400000;
    const flower=h.garden?.plant?.stage==='flower';
    const wet=['rain','snow'].includes(g.weather.kind);
    const mood=tired?'慵懒':painted?'意足':flower&&roll('花')<.65?'欢喜':
      pick(wet?['沉静','沉静','随兴']:['随兴','沉静','欢喜','闲适'],'兴');
    const pools={慵懒:[3,4,1],意足:[2,0,3],欢喜:[5,0,5,2],沉静:[1,4,2],随兴:[0,1,2,3,4,5],闲适:[3,1,0]};
    const pool=pools[mood].filter(c=>c!==h.outfit?.v[0]);
    const color=pick(pool,'衣');
    const hair=pick(mood==='慵懒'?[1,2]:wet?[1,0]:[0,0,1],'冠');
    const motif=pick(mood==='欢喜'?[1,1,3]:wet?[2,4,5]:[0,1,2,3,4,5],'纹');
    const token=pick(g.season.name==='秋'?[0,1,2,2]:[0,0,1],'物');
    return {date:g.date,mood,v:[color,hair,motif,pick([0,1,2],'襟'),token]};
  }
  function settle(h,g,random){
    if(h.outfit?.date===g.date)return;
    // Keep yesterday's clothes through sleep. Never nest older outfits.
    const old=h.outfit;
    h.outfit=choose(h,g,random);
    if(old&&Date.parse(g.date)-Date.parse(old.date)===86400000)
      h.outfit.beforeDawn={v:old.v,mood:old.mood};
  }
  function current(h,g){
    const o=(g.minutes<450&&h?.outfit?.beforeDawn)||h?.outfit||{mood:'闲适',v:[0,0,0,0,0]};
    const v=o.v.slice(),a=h?.actors?.尊氏;
    const prayer=a?.status==='active'&&a.scene==='shrine';
    const night=g.minutes>=1200||g.minutes<450;
    if(prayer){v[1]=0;v[4]=1}
    else if(night){v[1]=2;v[4]=0}
    else if(v[1]===2&&a?.scene!=='veranda')v[1]=1;
    return {v,mood:o.mood,key:v.join(''),palette:palette[v[0]],trim:trims[v[3]],color:colors[v[0]]};
  }
  // 冠（Claude, 2026-12-17）: v[1] is always a cap, never a bare topknot — in the emaki even sleepers keep their 烏帽子,
  // and only the disgraced or mad go 露頂. 0 折烏帽子 is the one drawn in figures.js; 1 揉烏帽子 is soft, its tip
  // fallen to the back; 2 夜帽 is the same soft cap pushed back off the brow, a few loose strands at the 鬢.
  // Drawn in figures.js's coordinates for 尊氏's head (facing left, brow at x≈445–489, y≈248), for the close view
  // and the 试衣绘卷 alike. The fills are not the 折烏帽子's, so the code that hides that hat leaves these alone.
  function cap(n){
    if(n===1)return '<g data-cap="momi" stroke="#1f1b18" stroke-width="1.1" stroke-linejoin="round">'+
      '<path d="M445 249Q441 229 453 219Q467 209 482 213Q495 219 490 247Q468 240 445 249Z" fill="#232120"/>'+
      '<path d="M473 213Q491 203 502 214Q509 224 504 237Q499 226 489 221Z" fill="#2f2c29"/>'+
      '<path d="M452 236q16-5 33-3M461 220q10-5 19-1" fill="none" stroke="#57524b" stroke-width=".9"/></g>';
    if(n===2)return '<g data-cap="yo" stroke="#1f1b18" stroke-width="1.1" stroke-linejoin="round">'+
      '<path d="M446 250Q446 240 455 241Q457 245 452 247Z" fill="#1d1b19" stroke-width=".8"/>'+
      '<path d="M453 244Q451 226 464 219Q478 213 489 219Q497 229 490 247Q472 238 453 244Z" fill="#232120"/>'+
      '<path d="M485 218Q501 215 507 229Q509 243 501 253Q499 237 489 229Z" fill="#2f2c29"/>'+
      '<path d="M459 234q14-5 29-2" fill="none" stroke="#57524b" stroke-width=".9"/>'+
      '<path d="M479 246q-3 9-1 17M483 247q1 8 4 14M449 247q-3 5-2 10" fill="none" stroke="#1d1b19" stroke-width=".8"/></g>';
    return '';
  }
  const api={settle,current,cap};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoWardrobe=api;
})(globalThis);
