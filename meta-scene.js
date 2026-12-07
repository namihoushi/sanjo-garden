(() => {
  const svg=document.querySelector('main > svg');
  const group=document.createElementNS(svg.namespaceURI,'g');
  group.setAttribute('pointer-events','none');
  svg.querySelector('image')?.after(group);
  let visibleSince=performance.now();
  let playing=null;
  let lastProp='';
  document.addEventListener('visibilitychange',()=>{
    visibleSince=performance.now();
    if (playing) clear(playing);
  });
  const writer=()=>isLeader&&!readOnly&&ownLease();
  const idle=()=>!window.SanjoPresentation?.browsing() && !document.hidden && !s.story && !s.storyCaption && Date.now()>=manual &&
    !window.SanjoFestivalPlaying?.() && !window.SanjoHistoricalPlaying?.();
  const currentScene=()=>svg.dataset.scene;
  const box=()=>document.getElementById('dialog').nextElementSibling;
  function clear(active) {
    if (box()?.textContent===active.text) box().textContent='';
    if (playing===active) playing=null;
  }
  function play(event) {
    const active={text:''};
    playing=active;
    let i=0;
    function beat() {
      if (playing!==active) return;
      if (!idle() || !writer() || currentScene()!==event.row.scene ||
          !box() || (active.text && box().textContent!==active.text) || i>=event.lines.length) {
        clear(active);return;
      }
      const [who,ja,zh]=event.lines[i++];
      box().textContent=active.text=who+' · '+ja+' / '+zh;
      setTimeout(beat,5500);
    }
    beat();
  }
  setInterval(()=>{
    if (!writer() || !idle() || playing || box()?.textContent.trim() || !SanjoLife.visible(s)) return;
    const now=Date.now(),g=garden(),scene=currentScene();
    const event=SanjoMeta.settle(s,{visible:!document.hidden,visibleMinutes:(performance.now()-visibleSince)/60000,
      leader:true,idle:true,scene,now,date:g.date,weather:g.weather.kind,period:g.period,
      flowering:s.livingHistory?.garden.plant.stage==='flower',
      together:Object.values(s.livingHistory.actors).every(a=>a.scene===scene)});
    if(event){window.SanjoCulture?.guest(s,g,event.row);save();play(event);}
  },12000);

  const gifts=document.createElement('details');
  gifts.id='gardenGifts';
  gifts.innerHTML='<summary>给小院留点东西</summary><button type="button" data-kind="paper">留一张纸笺</button> <button type="button" data-kind="flowers">留一枝花</button><p aria-live="polite"></p>';
  const feedback=gifts.querySelector('p');
  document.getElementById('diary').before(gifts);
  gifts.addEventListener('click',event=>{
    const kind=event.target.dataset.kind;
    if (!kind || !writer()) return;
    const gift=SanjoMeta.offer(s,kind,garden().date);
    if(!gift){feedback.textContent='案上已有给他们的东西。';return;}
    save();feedback.textContent='把'+gift.name+'留在了廊下。';
  });

  const bowls=[[230,378],[302,371],[445,375]].map(([x,y])=>{
    return '<g transform="translate('+x+' '+y+')"><path d="M-15 0h30l-6 11h-18Z" fill="#a38761" stroke="#695644"/><ellipse rx="15" ry="4" fill="#ded2ab" stroke="#695644"/></g>';
  }).join('');
  const art={
    'third-bowl':bowls,
    'water-note':'<path d="M498 346l36 4-3 15-39-5Z" fill="#ecdeb4" stroke="#978364"/><path d="M501 351l19 2m-18 2 24 3" stroke="#917a59"/>',
    'noticed-path':'<path d="M634 375q31-16 67-8" fill="none" stroke="#ceb18b" stroke-width="4"/>',
    'works-paper':'<path d="M315 360h45v17h-45zM331 351h39v17h-39z" fill="#e7d7b1" stroke="#9c835f"/><path d="M335 356h18m-16 5h25" stroke="#806b50"/>',
    'shared-rest':'<ellipse cx="472" cy="379" rx="36" ry="6" fill="#caac78" opacity=".35"/>'
  };
  function returnArt(kind) {
    return kind==='小画' ? '<path d="M225 369l30-2 4 14-32 4Z" fill="#eee1b9" stroke="#a18561"/><path d="M236 377q8-7 15 0" fill="none" stroke="#72836b"/>' :
      '<path d="M221 381q20-13 39-15m-19 9q-7-6-14-5m18 3q7 2 12 1" fill="none" stroke="#61775d" stroke-width="2"/>';
  }
  const previous=paint;
  paint=function(){
    previous();
    const m=s.metaLife;
    const row=m?.current;
    const active=row && Date.now()>=row.at && row.until>Date.now() && row.scene===currentScene() && idle();
    const key=active?row.id+row.at:'';
    if(key!==lastProp){
      lastProp=key;
      group.innerHTML=active?(row.returned?returnArt(row.returned.kind):art[row.effect]||''):'';
    }
    for(const button of gifts.querySelectorAll('button'))button.disabled=!writer();
    if(document.activeElement!==feedback && m?.chronicle) {
      const gift=m.chronicle.findLast(e=>e.returned)?.returned;
      if(gift && !feedback.textContent)feedback.textContent='廊下曾留下回礼 · '+gift.kind;
    }
  };
  window.SanjoMetaPlaying=()=>Boolean(playing);
})();
