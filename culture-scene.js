(() => {
  const C=window.SanjoCulture;
  const svg=document.querySelector('main > svg');
  const backdrop=svg?.querySelector('image');
  const diary=document.getElementById('diary');
  if (!C || !backdrop || !diary) return;
  const layer=document.createElementNS(svg.namespaceURI,'g');
  layer.setAttribute('pointer-events','none');
  layer.id='cultureObjects';
  backdrop.after(layer);
  const shelf=document.createElement('details');
  shelf.id='cultureJournal';
  const summary=document.createElement('summary');
  summary.textContent='山居異事考・花と手習い';
  const pages=document.createElement('div');
  shelf.append(summary,pages);
  diary.before(shelf);
  let lastArt='', lastCopy='';

  const plum='<path d="M555 322q12-65-13-105m18 66q-8-32-46-41m43 16q18-18 36-39m-39 25q-4-42 17-66m-30 58q-14-18-35-22" fill="none" stroke="#655346" stroke-width="3" stroke-linecap="round"/>';
  const flower='<path d="M0 -2q-5-5-6 1q-5 1-2 5q2 3 6 1q3 5 7 1q3-3 0-5q1-6-5-3Z" fill="#eee6d0" stroke="#b8a58c" stroke-width=".5"/><circle r="1" fill="#ba8e5b"/>';
  const blossom=(x,y)=>'<g transform="translate('+x+' '+y+')">'+flower+'</g>';
  const packet='<path d="M172 364l25-6 14 10-28 8Z" fill="#e6dac0" stroke="#9a8164"/><path d="M177 364l23 3-17 8" fill="none" stroke="#baa689"/>';
  function recent(c,id,slot) {
    const k=c?.cases[id];
    if (!k) return false;
    return k.slot===slot || k.notes.at(-1)?.slot===slot;
  }
  function artwork(c,scene,slot,g) {
    const pieces=[];
    if (scene==='veranda' && c?.plum) {
      pieces.push(plum);
      if (c.plum.stage==='bloom')
        for (const [x,y] of [[541,215],[506,213],[512,242],[592,218],[571,178],[567,196],[557,242],[579,231]])
          pieces.push(blossom(x,y));
      if (c.plum.stage==='fall')
        for (const [x,y] of [[537,331],[561,334],[576,326],[552,324]]) pieces.push(blossom(x,y));
      if (c.plum.stage==='leaf') pieces.push('<path d="M506 214q12-8 13 6q-9 3-13-6m63-36q13-7 12 4q-7 5-12-4m10 54q11-11 13 1q-8 4-13-1" fill="#78906b"/>');
      if (c.packet) pieces.push(packet);
    }
    if (scene==='study' && c?.branch)
      pieces.push('<path d="M678 148q4-6 15 0l-3 11h-8Z" fill="#78817a" stroke="#606859"/><path d="M686 148q3-14 11-22" fill="none" stroke="#665746"/>'+blossom(696,125));
    if (scene==='study' && c?.leaf)
      pieces.push('<g transform="translate(425 -210)">'+packet+'</g>');
    if (scene==='study' && recent(c,'sutra',slot))
      pieces.push('<path d="M274 347l42-2 6 22-43 3Z" fill="#ded5bc" stroke="#8e795e"/><path d="M286 351l2 12m6-12l2 12m7-13l1 9" stroke="#7a6956"/>');
    if (scene==='study' && recent(c,'jizo',slot))
      pieces.push('<path d="M424 80l74 126h-64l-38-126Z" fill="#e6b77b" opacity=".16"/>');
    if (scene==='stream' && recent(c,'moon',slot) && g.moon.alt>0) {
      const resolved=c.cases.moon.notes.at(-1)?.slot===slot;
      pieces.push('<g fill="#eee0a9" opacity=".7"><ellipse cx="602" cy="318" rx="20" ry="'+(resolved?'5':'2')+'"/>'+
        (resolved?'':'<ellipse cx="610" cy="328" rx="12" ry="2"/>')+'</g>');
    }
    return pieces.join('');
  }
  function paragraph(el,text){
    const p=document.createElement('p');
    p.textContent=text;
    el.append(p);
  }
  function journal(c) {
    const lines=[];
    for (const [id,k] of Object.entries(c?.cases || {})) {
      const d=C.definitions[id];
      if (!d) continue;
      lines.push(d.title+' · '+k.kind+' · '+k.day, d.opening);
      if (k.notes.length) for (const n of k.notes) lines.push(n.date+' · '+n.text);
      else lines.push('尚待再看。');
    }
    if (c?.plum) lines.push(c.plum.planted+' · 慧源栽白梅。');
    for (const packet of Object.values(c?.packets || {}))
      lines.push(packet.date+' · 慧源收起一包落梅。'+(packet.shown?'后来打开给兄长看。':''));
    if (c?.branch) lines.push(c.branch.date+' · 慧源把一枝白梅留在尊氏案旁。');
    if (c?.leaf) lines.push(c.leaf.date+' · 尊氏包藏松径拾来的叶。');
    for (const [who,tastes] of Object.entries(c?.tastes || {}))
      for (const note of Object.values(tastes)) if (note.visits>1) lines.push(who+' · '+note.last+' · '+note.detail);
    for (const work of Object.values(c?.works || {})) {
      lines.push(work.author+' · '+work.draft+' · 和歌'+(work.status==='draft'?'草稿':'（游戏原创）'));
      if (work.verse) lines.push(work.verse.join('　'));
      if (work.reply) lines.push('答歌（游戏原创） · '+work.reply.join('　'));
    }
    const key=lines.join('\n');
    if (lastCopy===key) return;
    lastCopy=key;
    pages.replaceChildren();
    for (const line of lines) paragraph(pages,line);
  }
  paragraph(pages,'案上还留着空纸。');
  const previous=paint;
  paint=function(){
    previous();
    const c=s.livingHistory?.culture;
    const g=garden(),slot=Math.floor(simMs()/SanjoLife.SLOT);
    const drawn=artwork(c,svg.dataset.scene,slot,g);
    if (drawn!==lastArt) { lastArt=drawn; layer.innerHTML=drawn; }
    if (shelf.open) journal(c);
  };
  shelf.addEventListener('toggle',()=>{if(shelf.open)journal(s.livingHistory?.culture)});
})();
