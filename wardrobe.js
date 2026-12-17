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
  const api={settle,current};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoWardrobe=api;
})(globalThis);
