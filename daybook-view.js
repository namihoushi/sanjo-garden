// Reader state belongs to this view. Browsing cannot advance the simulation.
(()=>{
  const box=document.getElementById('daybook');
  window.addEventListener('load',()=>{for(const id of ['gardenGifts','cultureJournal']){const n=document.getElementById(id);if(n)document.getElementById('daybookExtras').append(n)}});
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
  const button=(label,fn)=>{const n=el('button',label);n.onclick=fn;return n};
  const heading=el('div'), page=el('div'), nav=el('nav'), extra=el('div');
  const month=el('select'),date=el('select'),by=el('select');
  const option=(n,v,t)=>n.append(new Option(t,v));
  const weather={clear:'晴',cloudy:'阴',snow:'雪',rain:'雨'};
  const writers=SanjoDaybook.writers;
  [month,date,by].forEach((n,i)=>n.setAttribute('aria-label',['月份','日期','作者'][i]));
  ['兄弟合读',...writers].forEach((a,i)=>option(by,String(i),a));
  let pages=[],index=-1,key='',legacy=null;
  const prev=button('‹ 前一日',()=>show(index-1));
  const next=button('后一日 ›',()=>show(index+1));
  const latest=button('最近',()=>show(pages.length-1));
  const bookmark=button('从上次读处',()=>{
    try{const i=pages.findIndex(p=>p.date===localStorage.getItem('sanjo-bookmark'));show(i<0?0:i)}
    catch{show(0)}
  });
  heading.append(month,date,by);
  nav.append(prev,latest,next);
  const recap=el('details');
  recap.id='absenceSummary';
  const summary=el('summary','小院近况'),copy=el('p');
  const firstMissed=button('从第一篇读起',()=>{
    by.value='0';
    show(pages.findIndex(p=>p.date>=recap.dataset.from));
  });
  recap.append(summary,copy,firstMissed);
  recap.hidden=true;
  box.append(recap,heading,page,nav,bookmark,extra);
  month.onchange=()=>show(pages.findIndex(p=>p.date.startsWith(month.value)));
  date.onchange=()=>show(+date.value);
  by.onchange=()=>show(index);
  function show(i){
    index=i;
    const p=pages[i];
    page.replaceChildren();
    heading.hidden=nav.hidden=bookmark.hidden=!p;
    if(!p){
      page.append(el('p','每晚亥时初（日本时间 21 时）收笔。往日的手记收在下方。'));
      return;
    }
    const m=p.date.slice(0,7);
    month.value=m;
    date.replaceChildren();
    pages.forEach((q,k)=>{if(q.date.startsWith(m))option(date,k,q.date.slice(-2)+'日 · '+weather[q.weather])});
    date.value=String(i);
    prev.disabled=i===0;
    latest.disabled=next.disabled=i===pages.length-1;
    p.notes.forEach((n,j)=>{
      if(+by.value&&+by.value!==j+1)return;
      const art=el('article');
      art.append(el('strong',writers[j]+'记　·　'+n.title),el('p',n.body));
      page.append(art);
    });
    if(i!==pages.length-1)bookmark.textContent='记住此页';
    else bookmark.textContent='从上次读处';
    bookmark.onclick=i===pages.length-1?resume:()=>{
      try{localStorage.setItem('sanjo-bookmark',p.date);bookmark.textContent='已夹书签'}
      catch{bookmark.textContent='书签未能保存'}
    };
  }
  const resume=bookmark.onclick;
  function section(title,lines){
    const d=el('details');
    d.append(el('summary',title));
    const body=el('div');
    d.ontoggle=()=>{
      if(!d.open||body.childElementCount)return;
      for(const line of lines)body.append(el('p',line));
      if(!lines.length)body.append(el('p','尚无记录。'));
    };
    d.append(body);
    extra.append(d);
  }
  function album(art,extraWork=false,field=false){
    const d=el('details'),list=pages.filter(p=>field?p.home?.[art?'landscape':'banks']:extraWork?(art?p.home?.sketch:Number.isInteger(p.home?.inquiry)):art?p.home?.art:Number.isInteger(p.home?.note));
    d.append(el('summary',field?(art?'尊氏 · 写生小册':'直义 · 溪边对读'):extraWork?(art?'尊氏随笔 · 余纸小像':'直义重读 · 一字三记'):art?'尊氏画册 · 地藏小像':'直义读书札记'));
    extra.append(d);
    if(!list.length){d.append(el('p',extraWork?'待下一页。':art?'待下一幅收笔。':'待下一卷读完。'));return}
    const select=el('select'),content=el('div');
    select.setAttribute('aria-label',field?(art?'写生日期':'对读日期'):extraWork?(art?'小像日期':'重读日期'):art?'画作日期':'读毕日期');
    list.reverse().forEach((p,i)=>option(select,i,p.date));
    const draw=()=>{
      const p=list[+select.value],a=p.home.art;
      content.replaceChildren();
      if(field&&art){
        const work=p.home.landscape,picture=el('div');
        picture.innerHTML=SanjoInner.painting(work);
        content.append(el('p',work.date+(work.scene==='pines'?' 松径':' 溪畔')+'所见'+(work.cat?' · 作画时猫也在书斋':'')),picture);
      }else if(field){
        for(const visit of p.home.banks)content.append(el('p',visit.date+(visit.high?' 水高，石没。':' 水浅，石出。')));
        content.append(el('strong',p.home.banks[1].high?'重读时想起涨水前的石头。':'退水以后，才看清那一处。'));
      }else if(art){
        const picture=el('div');
        picture.innerHTML=extraWork?SanjoKeepsakes.sketch(p.home.sketch):SanjoEveryday.painting(a);
        content.append(el('strong',extraWork?(p.home.sketch==='cat'?'一团':'眉间'):SanjoEveryday.studies[a.motif]||'小像'),picture);
      }else{
        const n=extraWork?SanjoKeepsakes.notes[p.home.inquiry]:SanjoEveryday.notes[p.home.note];
        if(n)content.append(el('strong',n[0]),el('p',n[1]));
      }
      content.append(button('看当日手记',()=>{
        by.value='0';show(pages.indexOf(p));box.scrollIntoView({block:'start'});
      }));
    };
    select.onchange=draw;
    d.append(select,content);
    draw();
  }
  function plantAlbum(){
    const d=el('details'),list=pages.filter(p=>SanjoDaybook.plantSketch(p.home?.plantSketch)).reverse();
    d.append(el('summary','直义 · 草木小图'));
    extra.append(d);
    if(!list.length){d.append(el('p','待他哪日兴起，描几笔草木。'));return}
    const select=el('select'),content=el('div');
    select.setAttribute('aria-label','草木小图日期');
    list.forEach((p,i)=>option(select,i,p.date));
    const draw=()=>{
      const p=list[+select.value],work=SanjoDaybook.plantSketch(p.home.plantSketch),picture=el('div');
      picture.innerHTML=work.svg;
      content.replaceChildren(el('strong',work.title+' · 淡墨小记'),picture,el('p','只记形态，不据此判定草木的来历。'),button('看当日手记',()=>{
        by.value='2';show(pages.indexOf(p));box.scrollIntoView({block:'start'});
      }));
    };
    select.onchange=draw;
    d.append(select,content);draw();
  }
  function hatAlbum(){
    const d=el('details'),page=pages.find(p=>p.home?.hatSketch==='hat');
    d.append(el('summary','直义 · 乌帽子小图'));
    extra.append(d);
    if(!page){d.append(el('p','待他哪日兴起，随手描几笔。'));return}
    const picture=el('div');
    picture.innerHTML=SanjoKeepsakes.sketch('hat');
    d.append(el('p',page.date),el('strong','一正一斜'),picture,button('看当日手记',()=>{
      by.value='2';show(pages.indexOf(page));box.scrollIntoView({block:'start'});
    }));
  }
  window.renderDaybook=state=>{
    const h=state.livingHistory||{}, items=h.depth?.items||{};
    const revision=[state.daybook?.start,state.daybook?.last,JSON.stringify(items),state.returnRange?.until].join('/');
    if(revision!==key){
      key=revision;
      const follow=index===pages.length-1, old=pages[index]?.date;
      pages=Object.values(state.daybook?.pages||{}).sort((a,b)=>a.date.localeCompare(b.date));
      const range=state.returnRange, text=SanjoEveryday.recap(pages,range);
      recap.hidden=!text;
      if(text){
        if(recap.dataset.from!==range.from)recap.open=true;
        recap.dataset.from=range.from;
        copy.textContent=text;
      }
      month.replaceChildren();
      for(const m of new Set(pages.map(p=>p.date.slice(0,7))))option(month,m,m.replace('-','年')+'月');
      show(follow?pages.length-1:Math.max(0,pages.findIndex(p=>p.date===old)));
      const open=[...extra.children].map(d=>d.open);
      extra.replaceChildren();
      const dated=field=>pages.slice().reverse().flatMap(p=>p[field].length?[p.date+'　'+p[field].join('　')]:[]);
      section('小院岁时记',dated('annals'));
      const stories=[];
      for(const [id,item] of Object.entries(items)){
        const name={stone:'圆石',painting:'地藏画',sutra:'经卷'}[id];
        if(!name)continue;
        const use=id==='stone'&&item.firstUse?'，后来压在直义的书卷上':id==='painting'&&item.placed?'，后来一道挂到书斋墙上':'';
        stories.push(item.date+'　'+name+' · '+item.author+(id==='stone'?'拾于':'作于')+SanjoLife.depth.places[item.source]+use+'。');
      }
      const stone=items.stone;
      if(stone?.fell)stories.push(stone.fell+'　猫把圆石拨到了书案脚下。');
      if(stone?.found)stories.push(stone.found+'　尊氏拾回，搁在笔架旁。');
      if(stone?.returned)stories.push(stone.returned+'　圆石回到直义的卷角。');
      for(const year of Object.values(h.depth?.years||{}).reverse())
        for(const r of Object.values(year))if(r.date<state.daybook?.start)stories.push(r.date+'　'+r.text);
      section('旧事与物语',stories);
      section('猫咪小记',dated('cat'));
      album(true);album(false);album(true,true);album(false,true);album(true,false,true);album(false,false,true);plantAlbum();hatAlbum();
      open.forEach((v,j)=>extra.children[j].open=v);
    }
    // Original story manuscripts keep their own game-day calendar.
    const first=state.diaries?.[0];
    if(legacy===first)return;
    legacy=first;
    const old=document.getElementById('diary');
    old.replaceChildren();
    for(const n of state.diaries||[]){
      const article=el('article');
      article.append(el('strong',(n.legacy?'旧日 · ':'')+'第 '+n.day+' 日 · '+n.author+'记 · '+n.title),el('p',n.body));
      old.append(article);
    }
    if(!first)old.textContent='尚无旧稿。';
  };
})();
