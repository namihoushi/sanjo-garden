// The album is a projection of signed journal pages. No additional simulation clock.
(function(){
'use strict'
const plants='松 梅 樱 藤 菖蒲 牡丹 萩 芒 菊 枫 柳 桐'.split(' ')
const scenes='初曜 雪中书 花间二盏 垂云 听雨 迟蝶 秋汀 月白 浮香 流红 同檐 桐雪'.split(' ')
const tracks='松间行 朱梅印 花径 藤影 湿迹 庭深 萩露 月下步 石阶 一叶 雨歇 踏雪'.split(' ')
const weather={clear:'晴',cloudy:'阴',rain:'雨',snow:'雪'}
const cards=plants.flatMap((p,m)=>[scenes[m],p+'短册',p+'与'+'鹤雁蝶蝶雁蝶雁雁蝶蝶鹤凤'[m],p+'影',tracks[m]].map((title,j)=>({
  title,m,j,light:j===0&&[0,2,7,10,11].includes(m),
  src:'assets/hanagoyomi/'+String(m+1).padStart(2,'0')+'-'+(j+1)+'.svg'
})))
function collect(pages){
  const album=cards.map(()=>[])
  for(const date of Object.keys(pages).sort()){
    if(!/^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(date))continue
    const page=pages[date],base=(+date.slice(5,7)-1)*5
    const notes=page.notes||[],annals=page.annals||[]
    const pair=annals.find(t=>/兄弟|两人|一同|尊氏.*直义|直义.*尊氏/.test(t))
    const cat=page.cat?.[0]||annals.find(t=>t.includes('猫'))||notes.find(n=>n.body?.includes('猫'))?.body
    const choices=[pair,notes[0]?.body,notes[1]?.body,annals[0],cat]
    // At most one impression per date. Prefer unseen motifs, then a new year.
    const ids=[4,0,3,1,2].filter(j=>choices[j])
    const year=date.slice(0,4)
    const j=ids.find(j=>!album[base+j].length)??ids.find(j=>album[base+j].at(-1).date.slice(0,4)!==year)
    if(j!=null)album[base+j].push({date,sky:weather[page.weather]||'',text:choices[j],author:['小院','尊氏记','直义记','小院','猫迹'][j]})
  }
  return album
}
if(typeof module!=='undefined'){module.exports={collect,cards};return}
function mount(){
  const box=document.getElementById('gardenCollection')
  if(!box)return
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag)
    if(cls)n.className=cls
    if(text!=null)n.textContent=text
    return n
  }
  function button(text,fn){
    const b=node('button','',text)
    b.type='button';b.onclick=fn
    return b
  }
  const shelf=node('details'),lid=node('summary'),albumTitle=node('span','','三条花札'),count=node('small')
  shelf.id='hana';lid.append(albumTitle,count)
  const cover=node('img','hana-cover');cover.alt=''
  box.firstElementChild.append(cover,node('small','','四季拾遗'))
  const panel=node('div','hana-panel'),grid=node('div','hana-grid'),picker=node('select')
  picker.setAttribute('aria-label','花札月份')
  const strip=node('nav'),hint=node('p')
  strip.append(button('‹ 上月',()=>month(-1)),picker,button('下月 ›',()=>month(1)))
  picker.onchange=()=>month(0)
  panel.append(strip,grid,hint)
  shelf.append(lid,panel)
  box.firstElementChild.after(shelf)
  const dlg=node('dialog'),head=node('header'),caption=node('b'),face=button('',flip),foot=node('footer')
  dlg.id='hanaReader';dlg.setAttribute('aria-label','花札细览')
  const mark=button('设为匣面',()=>{
    if(!isLeader||readOnly||pageInactive){mark.textContent='请在主窗口设置';return}
    s.hanaCover=index;save();cover.src=cards[index].src;mark.textContent='已作匣面'
  })
  head.append(caption,button('合上',()=>dlg.close()))
  const turn=button('翻面',flip)
  foot.append(button('‹ 前札',()=>step(-1)),turn,button('后札 ›',()=>step(1)))
  face.className='hana-face'
  dlg.append(head,face,foot,mark);document.body.append(dlg)
  let records,index=0,back=false
  function update(){
    records=collect(s.daybook?.pages||{})
    const n=records.filter(r=>r.length).length
    count.textContent=n+' / 60'
    cover.src=cards[records[s.hanaCover]?.length?s.hanaCover:35].src
    const selected=picker.value
    picker.replaceChildren()
    plants.forEach((p,m)=>picker.add(new Option((m+1)+' 月 · '+p+'　'+records.slice(5*m,5*m+5).filter(r=>r.length).length+'/5',m)))
    picker.value=selected||String(+garden().date.slice(5,7)-1)
    month(0)
  }
  function month(delta){
    picker.selectedIndex=(picker.selectedIndex+delta+12)%12
    grid.replaceChildren()
    const start=picker.selectedIndex*5
    for(let i=start;i<start+5;i++){
      const c=cards[i],art=node('img'),found=records[i].length
      const b=button('',()=>{show(i);dlg.showModal()})
      b.className=found?'found':'trace'
      art.alt='';art.src=c.src
      b.append(art,node('span','',found?c.title:['同游','兄记','弟记','小院','猫迹'][c.j]))
      grid.append(b)
    }
    hint.textContent='每晚收笔，取一段日记入札。淡影尚待相逢，点开可看缘由。'
  }
  function step(delta){
    show((index+delta+60)%60)
    picker.selectedIndex=Math.floor(index/5);month(0)
  }
  function flip(){back=!back;render()}
  function show(i){index=i;back=false;render()}
  function render(){
    const c=cards[index],rows=records[index],first=rows[0]
    caption.textContent=(c.m+1)+' 月　'+(first?c.title:'待拾')+(c.light?' · 光':'')
    face.replaceChildren()
    face.className='hana-face'+(first?'':' trace')+(first&&c.light&&!back?' foil':'')
    mark.hidden=!first
    mark.textContent=s.hanaCover===index?'已作匣面':'设为匣面'
    turn.textContent=back?'看画':first?'读札背':'看缘由'
    face.setAttribute('aria-label',turn.textContent)
    if(!back){
      const img=node('img');img.src=c.src;img.alt=first?c.title:'花札淡影';face.append(img)
    }else{
      const page=node('span','hana-back')
      page.append(node('b','',first?first.date+'　'+first.sky:'此月拾遗'))
      page.append(node('span','',first?first.text:['两人同游或共处的记事','尊氏亲笔的日记','直义亲笔的日记','小院里留下的记事','猫在日记里留下的足迹'][c.j]))
      if(first)page.append(node('small','',first.author),node('small','',rows.slice(1).map(r=>'重逢 · '+r.date).join('　')))
      face.append(page)
    }
  }
  dlg.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}
  // Do not cover the reader with the garden's mirrored speech.
  function reading(){
    document.body.classList.toggle('reading-shelf',box.open&&box.getBoundingClientRect().top<innerHeight*.65)
  }
  window.addEventListener('scroll',reading,{passive:true})
  window.addEventListener('resize',reading)
  box.addEventListener('toggle',()=>{reading();if(box.open)update()})
  shelf.ontoggle=()=>{if(shelf.open)update()}
  update()
  // The diary reader refreshes at sign-off and on snapshot replacement.
  const book=document.getElementById('daybook')
  let pages=s.daybook?.pages,last=s.daybook?.last
  if(book)new MutationObserver(()=>{
    if(pages===s.daybook?.pages&&last===s.daybook?.last)return
    pages=s.daybook?.pages;last=s.daybook?.last
    if(box.open){update();if(dlg.open)render()}
  }).observe(book,{childList:true,subtree:true})
}
window.addEventListener('load',mount,{once:true})
})()
