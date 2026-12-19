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
  function mount(){
    const shelf=document.getElementById('gardenCollection')
    const shell=document.querySelector('.mountain-shell')
    const topics=window.SanjoChatTopics.filter(t=>t.id.startsWith('shuseki-'))
    const book=el('dialog'),header=el('header'),close=el('button','合上')
    book.id='stoneBook'
    book.setAttribute('aria-label','淑石小记')
    close.onclick=()=>book.close()
    header.append(el('h2','淑石小记'),close)
    const ledger=el('p')
    book.append(header,el('p','山外有客，名淑石。山中有石，名漱玉。尊氏常唤她漱玉殿，直义唤她天意殿。'),
      el('p','她爱替小院添些东西。添一盏灯，至于灯下读什么、何时吹熄，由屋里的人自己决定。'),
      el('blockquote',motto),el('h3','山居小话 · 拟作'))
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
    function check(){
      const g=garden(),now=Date.now()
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
    if(speech)new MutationObserver(()=>{if(!line.hidden||since)check()})
      .observe(speech,{subtree:true,childList:true,characterData:true})
    setInterval(check,1000)
    document.addEventListener('visibilitychange',check)
  }
  window.addEventListener('load',mount,{once:true})
})()
