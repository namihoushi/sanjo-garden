// A reader and a transient caption. Neither advances the clock or speaks for the player.
(function(){
  'use strict'
  const motto='今日无事，哥弟甚好。'
  function report(pages){
    let leaves=0,cats=0
    for(const page of Object.values(pages||{})){
      if(page?.notes?.length)leaves++
      cats+=page?.cat?.length||0
    }
    return {leaves,cats}
  }
  function quiet(g,state,cast){
    return g.period==='dusk'&&!state.story&&!state.storyCaption&&!state.livingHistory?.invitation&&
      !Object.values(state.away||{}).some(Boolean)&&
      ['bro','tada'].every(id=>cast.some(p=>p.id===id&&!p.away&&['sit','read','paint'].includes(p.pose)))
  }
  if(typeof module!=='undefined'){module.exports={report,quiet};return}
  function el(tag,text){
    const n=document.createElement(tag)
    if(text!=null)n.textContent=text
    return n
  }
  const words={
    book:['漱玉殿，我只凑近那么一点，他就把书挪了半尺。你说，我的眼力有那么好么？','漱玉殿、ちと覗いたら、半尺も巻物を遠ざけおった。わしの目がそうよく見えるかのう。'],
    pat:['漱玉殿，你评评理。分明我是兄长，倒叫他摸了头。……再来一回也无妨。','漱玉殿、兄はわしじゃぞ。それが頭を撫でられてしもうた。……もう一度なら、まあよい。'],
    cat:['我要寻坐垫，他就指给我看那只猫。漱玉殿，这家里到底谁坐上座？','座布団を探したら、あれは猫を指さしおった。漱玉殿、うちの上座は誰のものじゃ。'],
    page:['我学他说话，他只翻了一页书。漱玉殿，那一页响得很。','口真似をしたら、ただ一枚、紙をめくりおった。漱玉殿、あれは大きな音じゃった。'],
    later:['漱玉殿，我来告一状。约他一道去，他有自己的事。……唔，这么一说，倒也没什么可告的。','漱玉殿、ひとつ訴えがある。誘うたら、あれには用があった。……はて、訴えることもないのう。'],
    draw:['漱玉殿，画他读书好呢，还是画他装作没听见我说话好呢？……怕是两张一模一样。','漱玉殿、本を読む姿と、わしの声が聞こえぬふりと、どちらを描こう。……同じ絵になるか。'],
    water:['漱玉殿，我说一句，这溪水就答十句。倒比我还要多话。','漱玉殿、わしが一言申せば、瀬は十言返す。わしより話好きじゃ。'],
    stone:['漱玉殿，借你这一角搁搁袖子。另一边么，留给猫。','漱玉殿、袖を置くのに端を貸しておくれ。向こうの端は猫に取っておこう。'],
    nap:['在你这里闭一会儿眼，算听水，还是算午睡？……就写听水罢。','ここで目を閉じたら、水音を聞くうちか、昼寝のうちか。……聞く方にしておこう。'],
    tea:['天意殿，两个人喝茶有个好处。捧着碗不说话，兄上也知道我愿意坐在那儿。','天意殿、二人で茶を飲むのはよいものです。黙って碗を抱えていても、ここにいたいと兄上には伝わります。'],
    fire:['同兄上看火时，我总盼那一根柴烧得慢些。……这话不必转告。','兄上と火を見ていると、あの薪が長くもてばと思うのです。……これはどうぞ、ご内聞に。'],
    willow:['那片柳叶，我夹进书里了。天意殿，若告诉兄上，明日怕要夹进一整枝。','あの柳の葉は本に挟みました。天意殿、兄上に知れたら明日は枝ごと届きましょう。'],
    read:['天意殿，读到好句时，我总要往旁边看一眼。想着兄上听了，会在哪个字上笑。','天意殿、よい句に出会うと、つい隣を見ます。兄上ならどの字で笑われるかと。'],
    listen:['若兄上问起，我只说来听水。……也确是在听水。','兄上に聞かれたら、水音を聞きに来たとだけ申します。……実際、聞いておりますし。'],
    slow:['有些页，我读得慢。倒也不是难解。……是想等兄上把话说完。','なかなかめくらぬ頁もあります。難しいのではなく……兄上のお話の続きを待っているのです。'],
    pray:['天意殿，有时念毕，尚想独坐片刻。连兄上也不必来。这样便好。','天意殿、勤めのあと、ひとり座っていたい時があります。兄上にも来ていただかず、そのままで。']
  }
  function whisper(row){
    const p=el('p'),[zh,ja]=words[row.id],sub=el('small',ja)
    sub.lang='ja'
    p.append(el('b',row.who),el('span',zh),sub)
    return p
  }
  function live(g){
    const h=s.livingHistory,row=h?.stoneWords?.at(-1),room=window.SanjoMountain?.indoor()
    if(!row||!Object.hasOwn(words,row.id)||row.slot!==h.cursor||row.slot!==Math.floor(Date.now()/900000)||
       row.date!==g.date||s.story||s.storyCaption||h.invitation||Object.keys(s.away||{}).length||
       (room&&room!=='stream')||['rain','snow'].includes(g.weather.kind))return
    const a=h.actors[row.who],other=h.actors[row.who==='尊氏'?'直义':'尊氏']
    if(a?.stoneVisit===row.slot&&a.status==='active'&&a.scene==='stream'&&a.id==='listen'&&
       other?.status==='active'&&other.scene!=='stream')return row
  }
  function mount(){
    const shelf=document.getElementById('gardenCollection')
    const shell=document.querySelector('.mountain-shell')
    const topics=window.SanjoChatTopics.filter(t=>t.id.startsWith('shuseki-'))
    const book=el('dialog'),header=el('header'),close=el('button','合上')
    book.id='stoneBook'
    book.setAttribute('aria-label','淑石小记')
    close.onclick=()=>book.close()
    header.append(el('h2','淑石小记'),close)
    const ledger=el('p'),privateLeaf=el('details')
    privateLeaf.id='stoneLetters'
    book.append(header,el('p','山外有客，名淑石。山中有石，名漱玉。尊氏常唤她漱玉殿，直义唤她天意殿。'),
      el('p','她爱替小院添些东西。添一盏灯，至于灯下读什么、何时吹熄，由屋里的人自己决定。'),
      el('blockquote',motto),privateLeaf,el('h3','山居小话 · 拟作'))
    for(const t of topics){
      const leaf=el('details')
      leaf.append(el('summary',t.title))
      for(const beat of t.beats){
        const elder=(beat.who==='A')===(t.opener==='尊氏')
        const line=el('p'),ja=el('small',beat.ja)
        ja.lang='ja'
        line.append(el('b',elder?'尊氏':'直义'),el('span',beat.zh),ja)
        leaf.append(line)
      }
      book.append(leaf)
    }
    book.append(el('h3','建设部 · 卷末小笺'),ledger,el('p','摸头之数　　不录。'),el('em','直义批曰「末项径删便是。」'))
    document.body.append(book)
    function entrance(){
      const b=el('button','漱玉 · 淑石小记')
      b.type='button';b.className='stone-open'
      b.onclick=e=>{
        e.stopPropagation()
        const {leaves,cats}=report(s.daybook?.pages)
        ledger.textContent='山居日记　'+leaves+' 日　／　猫咪小记　'+cats+' 则'
        const rows=(s.livingHistory?.stoneWords||[]).filter(r=>Object.hasOwn(words,r.id))
        privateLeaf.open=false
        privateLeaf.replaceChildren(el('summary','溪畔私语 · 只说给你听'))
        if(!rows.length)privateLeaf.append(el('i','溪水潺潺，尚无人留话。'))
        for(const row of rows.reverse()){
          const time=new Date((row.slot+36)*900000).toISOString().slice(11,16)
          privateLeaf.append(el('time',row.date+'　'+time),whisper(row))
        }
        book.showModal()
        book.scrollTop=0
      }
      return b
    }
    const link=entrance()
    if(shelf)shelf.querySelector('#openLetters')?.before(link)
    if(shelf&&!link.isConnected)shelf.append(link)
    window.addEventListener('sanjo-inspect',e=>{
      const note=document.getElementById('inspectionNote')
      if(e.detail?.name==='sougyoku'&&note&&!note.querySelector('.stone-open'))note.append(entrance())
    })
    if(!shell)return
    const line=el('div',motto)
    line.id='quietDusk';line.hidden=true;line.setAttribute('role','status')
    shell.append(line)
    const key='sanjo-shuseki-dusk-v1'
    let seen='',since=0,until=0
    try{seen=localStorage.getItem(key)}catch{}
    const bubble=el('aside')
    bubble.id='stoneWhisper';bubble.hidden=true;bubble.setAttribute('role','status')
    document.body.append(bubble)
    let arrival=0,lastSlot,shownAt=0,lastRoom
    function listen(g,now){
      const row=live(g)
      if(!row){bubble.hidden=true;lastSlot=null;return}
      const room=window.SanjoMountain?.indoor()
      if(lastSlot!==row.slot||lastRoom!==room){
        lastRoom=room;shownAt=0
        arrival=now;lastSlot=row.slot
        bubble.replaceChildren(el('strong','漱玉石畔 · 私语'),whisper(row))
      }
      bubble.hidden=(shownAt>0&&now-shownAt>=22000)||now-arrival<5000||document.hidden||
        Array.from(document.querySelectorAll('dialog[open],#gardenCollection[open],.mountain-context button,#inspectionNote')).some(n=>n.getClientRects().length)||
        !!speech?.textContent.trim()||!!speech?.querySelector('button')||
        !!window.SanjoFestivalPlaying?.()||!!window.SanjoHistoricalPlaying?.()||!!window.SanjoMetaPlaying?.()
      if(!bubble.hidden&&!shownAt)shownAt=now
    }
    function check(){
      const g=garden(),now=Date.now()
      listen(g,now)
      if(line.hidden&&seen===g.date)return
      const speech=document.getElementById('dialog')?.nextElementSibling
      const ready=g.period==='dusk'&&!document.hidden&&!shell.hidden&&
        !document.querySelector('dialog[open],#gardenCollection[open],.mountain-context:not([hidden]) button')&&
        !speech?.textContent.trim()&&!speech?.querySelector('button')&&
        !window.SanjoFestivalPlaying?.()&&!window.SanjoHistoricalPlaying?.()&&!window.SanjoMetaPlaying?.()&&
        quiet(g,s,window.SanjoMountainModel.cast(s,g))
      if(!ready||(!line.hidden&&now>=until)){
        line.hidden=true;since=0;return
      }
      if(!line.hidden)return
      if(!since)since=now
      if(now-since<2500)return
      seen=g.date;until=now+8000
      try{localStorage.setItem(key,seen)}catch{}
      line.hidden=false
    }
    const speech=document.getElementById('dialog')?.nextElementSibling
    if(speech)new MutationObserver(()=>{if(!bubble.hidden||!line.hidden||since)check()})
      .observe(speech,{subtree:true,childList:true,characterData:true})
    setInterval(check,1000)
    document.addEventListener('visibilitychange',check)
  }
  window.addEventListener('load',mount,{once:true})
})()
