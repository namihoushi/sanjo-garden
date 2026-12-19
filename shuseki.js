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
  // Interpret only this visit and this message. Never search the other visitor's notes.
  function answer(row,input){
    const text=input.normalize('NFKC').replace(/\s+/gu,'')
    const elder=row.who==='尊氏'
    const voice=(a,b)=>elder?a:b
    if(/^(bro|tada)Recall$/.test(row.id)&&/好多了|好些了|睡好了|没事了/.test(text))
      return voice('好。那我便放心说自己的烦恼了。','那便好。今晚也请早些歇息。')
    if(/我.{0,6}(好累|很累|累了|疲惫|难过|不开心|委屈|想哭|心烦|好烦|好累|不舒服|失眠)/.test(text))
      return voice('今日换我听你说。若连说话也累，就一同坐坐。','您也有难熬的时候。今日不必哄我，我陪您听一会儿水。')
    if(/不想说|别说了|不想听|想静静|让我静|别理我|安静一会/.test(text))
      return voice('好，今日这张状纸，我先揣回袖里。','直义点了点头，往上游走了几步。')
    if(/保密|不.{0,3}(告诉|说出去|转告|告诉他)|秘密|天知地知|只有.{0,3}知道/.test(text))
      return voice('那就你知我知。猫若问起，也只说听水。','嗯。说给您听，到这里便够了。')
    if(/别摸|不摸|不许摸|别抱|不要抱|不想抱/.test(text))
      return voice('好好，手收进袖里。这样总成了罢？','好。隔着这点水声说话，也很自在。')
    const joke=/哈哈|哈哈哈|🤣|😂|嘿嘿|活该|告状精|逗你|笑死/.test(text)
    const comfort=/抱抱|抱一下|抱你|摸摸|揉揉|心疼|哄哄|辛苦|没事的|别怕|别难过|不委屈|不哭|没关系/.test(text)
    const subject={
      book:[/半尺|挪|偷看|凑近|眼力/,'我算了算，再挪半尺，我就得坐到他对面，倒着读了。'],
      pat:[/再|还想|喜欢|摸|揉|享受|明明|得意|心里美|偷着乐/,'若我自己开口讨，便少了他忽然伸手的那点好处。'],
      cat:[/猫|上座|坐垫|让座|猫主子/,'那就请它上座。可它坐我膝上时，这座次又怎么算？'],
      page:[/翻|纸|学他|模仿|生气/,'我若学得像，他总该笑一声才是。莫非太像了？'],
      later:[/忙|等他|撤|驳回|不受理|自己去/,'也好。我先去走一圈，回来若还想邀他，再问一声。'],
      draw:[/两张|都画|全画|一起画|画两|都要/,'那就各画一张，藏起题字来，叫他自己认。'],
      water:[/溪|水|话多|话痨|啰嗦/,'那咱们一同住口，听听它独个儿能说多久。'],
      stone:[/猫|袖|石头|留给/,'猫若肯挪一寸，我倒想借它的尾巴暖一暖手。'],
      nap:[/睡|鼾|打呼|闭眼|歇/,'那我只闭一只眼。另一只替你看着溪水。'],
      tea:[/茶|陪|坐|沉默|不说话/,'两只茶碗碰在一处，轻轻一响，就算答过话了。'],
      fire:[/柴|火|慢|久|再坐|多坐/,'下回挑根粗些的柴。……总比开口留人容易。'],
      willow:[/柳|叶|书签|树枝|整棵/,'若真送来一枝，就插在水里。书中留这一片足矣。'],
      read:[/哪.{0,3}字|笑|读给|念给|好句|诗句/,'我猜是末一个字。兄上若早笑了，便是猜着了下句。'],
      portraitGlad:[/画|小像|眉|明日|喜欢|高兴/,'平日读书的模样，原来也值得画下来。下回我也想看看兄上落笔。'],
      listen:[/水|听见|没听|听着/,'那便再听一会儿。方才那一阵，连石下的细响都听得清。'],
      slow:[/慢|翻|等他|听他|读书|打断/,'其实有一回，兄上说完了，我还在等他接着说。'],
      pray:[/独处|自己|一个人|清静|独自|安静|静一静/,'嗯。待我自己坐够了，自会回去。']
    }[row.id]
    if(subject&&subject[0].test(text)&&!/(不喜欢|不想|讨厌|不要再)/.test(text))
      return (joke&&elder?'漱玉殿，你且别笑。':'')+subject[1]
    if(comfort)return voice('好，容我在你这里委屈一小会儿。……就一小会儿。','多谢您。方才还想着要说清楚，眼下倒觉得，不说完也无妨。')
    if(/不喜欢|讨厌|不对|才不是|不同意/.test(text))return voice('咦，你也有异议？那我再想想。','原来您是这样看的。容我再想一想。')
    if(/喜欢|爱你|想你|可爱|小面包|豆沙包|乖乖|🥺/.test(text))
      return voice('漱玉殿，这话好听。可否容我在这儿多听一遍？','……您说得这样直白，倒叫我不知该往哪里看了。')
    if(/兄上|哥哥|弟弟|直义|尊氏|兄长/.test(text))
      return voice('你也惦着他呀。唔，这一回我就不替他答了。','兄上的心思，还是让他自己同您说罢。我的这一点，您已知道了。')
    if(joke)return voice('你笑得石头都要颤了。我这状还告得下去么？','……您一笑，我也有些忍不住了。')
    if(/晚安|再见|先走|回头见|拜拜/.test(text))return voice('好，回见。我再听一会儿水。','您慢走。溪边的事，我自会照看。')
    if(/[?？]|为什么|怎么|吗|如何/.test(text))return voice('这倒把我问住了。待我想个说得通的答复。','此事我还想不明白，暂且不敢答您。')
    return voice('尊氏侧过头听了听，拨开石边一片浮叶。','直义听罢，朝石畔轻轻颔首。')
  }
  if(typeof module!=='undefined'){module.exports={report,quiet,answer};return}
  function el(tag,text){
    const n=document.createElement(tag)
    if(text!=null)n.textContent=text
    return n
  }
  const words={
    broNote:['漱玉殿，我拆了你的笺。','漱玉殿、文を読んだぞ。'],
    tadaNote:['天意殿，您的信我读了。','天意殿、お手紙を拝見しました。'],
    broRecall:['漱玉殿，上回你说日子不好过。今日可松快些了？','漱玉殿、この前は難儀じゃったな。今日は少し楽か。'],
    tadaRecall:['天意殿，上回您说的难处，我还记着。近来可歇得好些？','天意殿、先日のお話、覚えております。少しは休めましたか。'],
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
    portraitGlad:['天意殿，兄上画了我平日读书的模样。原来那样寻常的一刻，也值得留在纸上。……明日，我也还想读书。','天意殿、兄上がいつもの読書の姿を描いてくださいました。あのような何気ないひとときも、紙に留めてよいのですね。……明日もまた、書を読みとうございます。'],
    listen:['若兄上问起，我只说来听水。……也确是在听水。','兄上に聞かれたら、水音を聞きに来たとだけ申します。……まことに、聞いてもおりますゆえ。'],
    slow:['有些页，我读得慢。倒也不是难解。……是想等兄上把话说完。','なかなかめくらぬ頁もあります。難しいのではなく……兄上のお話の続きを待っているのです。'],
    pray:['天意殿，有时念毕，尚想独坐片刻。连兄上也不必来。这样便好。','天意殿、勤めのあと、ひとり座っていたい時があります。兄上にも来ていただかず、そのままで。']
  }
  // Stable choice order: old saves reference these pairs by index.
  const replies={
    broNote:[],tadaNote:[],broRecall:[],tadaRecall:[],
    book:[['你再挪半尺试试？','再挪，怕就要替他翻页了。'],['给你留半尺坐着。','嗯。并肩坐，就不必伸长脖子了。']],
    pat:[['状纸上怎么写着「再来一回」？','……那一行，也叫你瞧见了？'],['好啦，兄长也可以被摸摸头。','这话好。烦你写个凭据给我。']],
    cat:[['猫上座，足利殿候补。','候补也好。它一见鱼就要离席。'],['我这儿还有个位置。','那就借我坐坐。别叫猫知道。']],
    page:[['看来你还得学他翻书。','这一下最难。得翻得叫人心虚。'],['我倒想听你本来的声音。','那我就用自己的声音，给你讲下半段。']],
    later:[['准你撤状，罚你陪我听水。','这等好事，明日还能再告么？'],['他忙他的，你在这儿歇会儿。','嗯。我也有我的事了。']],
    draw:[['差别在耳朵尖上吧？','对了！那一笔得用点朱。'],['那就画你最喜欢的那一眼。','那得等他抬头。']],
    water:[['溪水说它甘拜下风。','你瞧，它还要托你添一句。'],['慢慢说，我听得过来。','好。咱们让它先说完。']],
    stone:[['猫说两边都要。','好大的领地。那我只搁一截袖口。'],['给你留了向阳的一角。','袖子晒暖了，倒舍不得走。']],
    nap:[['记作「闭目听水，鼾声相和」。','末四字，劳你刮掉。'],['睡吧，我替你听着。','那就有劳了。听到好听的，醒来讲给我。']],
    tea:[['嗯，愿意坐着就够了。','是。茶凉了也不急着起身。'],['那我也陪你静静坐一会儿。','直义把衣袖收了收，在石旁留出一小块空处。']],
    fire:[['好，只说给我听。','那我就不必想，该怎样向兄上解释了。'],['舍不得那一刻，就多坐一会儿吧。','……下回，我也可以添一根。']],
    willow:[['放心，我连柳树都不告诉。','那便好。它枝条多，实在难防。'],['那一页，慢慢读。','有了这片叶子，往后总能翻回去。']],
    read:[['你先笑也没关系呀。','……有时，倒真是我先笑了。'],['下回读给我听，好不好？','好。让我挑一句，您和兄上会在不同处笑的。']],
    portraitGlad:[['这样的日子，本来就很好。','是。今日并无大事，倒也值得记得。'],['明日也慢慢读吧。','嗯。读到哪里，便是哪里。']],
    listen:[['嗯，我也只听见了水声。','直义低下头，嘴角悄悄弯了一下。'],['你愿意说多少，就说多少。','今日说到这里，便很自在了。']],
    slow:[['那一页不用急着翻。','嗯。书里的话，明日还在。'],['偷偷告诉你，我也舍不得打断你。','……那么，容我再说一句。多谢您。']],
    pray:[['好，我也安静一会儿。','直义轻轻一礼。溪上只余水声。'],['想自己待着，不必觉得抱歉。','是。今日这片清静，我想留给自己。']]
  }
  function writable(){
    return isLeader&&!readOnly&&!pageInactive&&!document.hidden&&ownLease()
  }
  function exchange(row){
    const box=el('div'),pair=row.reply==='ink'&&typeof row.ink==='string'&&typeof row.answer==='string'
      ?[row.ink,row.answer]:replies[row.id]?.[row.reply]
    box.className='stone-exchange'
    if(Array.isArray(pair)){
      for(const [i,text] of pair.entries()){
        const p=el('p')
        p.append(el('b',i?row.who:'淑石'),el('span',text))
        box.append(p)
      }
    }else if(replies[row.id]&&live(garden())===row&&writable()){
      box.classList.add('stone-choices')
      box.dataset.slot=String(row.slot)
      box.append(el('small','悄悄回话 · 也可以只听'))
      function send(choice,text){
        if(!writable()||live(garden())!==row||row.reply!=null){box.remove();return}
        if(choice==='ink'){
          if(!text||text.length>160)return
          row.ink=text
          row.answer=answer(row,text)
        }
        row.reply=choice
        save()
        box.replaceWith(exchange(row))
      }
      const write=el('details'),field=el('textarea'),submit=el('button','悄悄说给他听')
      write.className='stone-write'
      field.rows=2;field.maxLength=160
      field.placeholder='想对'+row.who+'说什么？'
      field.setAttribute('aria-label',field.placeholder)
      submit.type='button';submit.disabled=true
      field.oninput=()=>{submit.disabled=!field.value.trim()}
      submit.onclick=e=>{e.stopPropagation();send('ink',field.value.trim())}
      write.append(el('summary','自己写一句'),field,submit,el('small','本地按话意接话 · 随存档保存和导出'))
      box.append(write)
      replies[row.id].forEach(([text],i)=>{
        const button=el('button',text)
        button.type='button'
        button.onclick=e=>{e.stopPropagation();send(i)}
        box.append(button)
      })
    }
    return box
  }
  function whisper(row){
    const p=el('p'),[zh,ja]=words[row.id],sub=el('small',ja)
    if(typeof row.letter==='string'){
      const wrap=el('div'),letter=el('p')
      letter.append(el('b','淑石'),el('span',row.letter))
      p.append(el('b',row.who),el('span',zh+answer(row,row.letter)))
      wrap.append(letter,p)
      return wrap
    }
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
  function folio(){
    const pages=el('section')
    pages.className='hall-pages'
    const h=s.livingHistory
    const notes=h?.practice?.notes||[]
    if(notes.length){
      const journal=el('details')
      journal.id='hallDays'
      journal.append(el('summary','山居日课 · 堂前小事'))
      journal.append(el('i','诵经已至第 '+(h.practice.readings||0)+' 段　·　抄经收卷 '+(h.traces?.sutra||0)+' 次'))
      for(const note of notes.slice().reverse()){
        const page=el('article')
        page.append(el('time',note.date+'　'+({shrine:'小佛堂',veranda:'廊下',study:'书斋',bedroom:'寝所'})[note.scene]))
        for(const line of note.lines)page.append(el('div',line))
        journal.append(page)
      }
      pages.append(journal)
    }
    const rows=h?.hallLeaves||[]
    pages.append(el('h3','佛堂拾遗 · 香灯小笺'))
    if(!rows.length)pages.append(el('p','还没有小笺。待有人上山，再来翻翻。'))
    for(const r of rows.slice().reverse()){
      const rite=SanjoLife.rites[r.id]
      if(!Array.isArray(rite))continue
      const leaf=el('details')
      leaf.append(el('summary',r.date+'　'+r.who+' · '+rite[0]+(r.paired?'　同堂':'')))
      const ink=el('div')
      ink.className='hall-ink'
      const hue={春:'#a65342',夏:'#477472',秋:'#9b512d',冬:'#555973'}[r.season]||'#477472'
      const shift=Number(r.slot)%21
      const marks={
        bloom:'<path d="M94 138Q99 60 54 38M94 110Q95 72 124 60"/><path fill="#516c51" d="M90 97Q48 99 43 77Q75 73 90 97M96 110Q112 83 136 88Q127 110 96 110"/>',
        road:'<path d="M20 92Q63 32 97 66T174 49M5 114Q54 90 98 94T186 81M90 93Q149 104 88 117T57 151M97 94Q165 107 104 124T93 152"/>',
        lamp:'<path fill="#6d6852" d="M49 80Q94 125 139 80L100 84L99 127L127 137H59L89 127V84Z"/><path fill="#c67938" d="M92 80Q72 69 97 25Q92 44 105 59Q110 78 92 80"/>',
        beads:Array.from({length:18},(_,i)=>'<circle cx="'+(95+50*Math.cos(i*.349))+'" cy="'+(84+38*Math.sin(i*.349))+'" r="6" fill="#b98c53"/>').join(''),
        sutra:'<path d="M26 48L81 55L155 32V104L81 131L26 119ZM81 55V131M49 59V99M62 63V108M99 63V104M112 57V101M125 52V95M138 46V86"/>',
        still:'<path d="M28 144Q105 131 106 29M78 140Q110 109 111 72M55 80Q89 88 107 49M99 89L150 80"/><path fill="#556c57" d="M26 78Q39 47 94 68Q75 84 26 78M86 43Q106 14 141 40Q120 49 86 43M112 79Q146 49 170 78Z"/>'
      }
      ink.innerHTML='<svg viewBox="0 0 190 165" aria-hidden="true"><circle cx="'+(122+shift)+'" cy="48" r="30" fill="#d7b773" opacity=".38"/><g stroke="'+hue+'" stroke-width="2" stroke-linecap="round" fill="none">'+marks[r.id]+(r.id==='bloom'?'<circle cx="54" cy="38" r="13" fill="#bc6556"/><circle cx="124" cy="60" r="10" fill="#eee4d3"/>':'')+'</g></svg>'
      ink.append(el('span',rite[2]))
      leaf.append(ink,el('i','据当日行止拟绘 · '+r.season))
      pages.append(leaf)
    }
    return pages
  }
  function correspondence(){
    const node=el('section')
    node.className='stone-mail'
    node.append(el('h3','给他留句话'),el('small','等他独自来听水时再读。私信随存档保存及导出。'))
    const h=s.livingHistory
    if(!h||!writable()){node.append(el('p','请待小院开始运行，在主标签页留笺。'));return node}
    for(const who of ['尊氏','直义']){
      const entry=el('details'),pending=h.stoneInbox?.[who]
      entry.append(el('summary','致'+who+(pending?' · 尚未拆阅':'')))
      const button=el('button',pending?'取回这张笺':'留在漱玉旁')
      const field=el('textarea')
      field.maxLength=160;field.rows=2;field.placeholder='想对'+who+'说什么？'
      field.setAttribute('aria-label',field.placeholder)
      if(pending)entry.append(el('p',pending.text))
      else{
        button.disabled=true
        field.oninput=()=>{button.disabled=!field.value.trim()}
        entry.append(field)
      }
      button.type='button'
      button.onclick=()=>{
        if(!writable()||s.livingHistory!==h||pending!==h.stoneInbox?.[who]){
          node.replaceWith(correspondence());return
        }
        if(pending)delete h.stoneInbox[who]
        else{
          if(!field.value.trim())return
          h.stoneInbox||={}
          h.stoneInbox[who]={text:field.value.trim(),slot:Math.floor(Date.now()/900000)}
        }
        save()
        node.replaceWith(correspondence())
      }
      entry.append(button)
      node.append(entry)
    }
    return node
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
    const extras=el('div')
    const ledger=el('p'),privateLeaf=el('details')
    privateLeaf.id='stoneLetters'
    book.append(header,el('p','山外有客，名淑石。山中有石，名漱玉。尊氏常唤她漱玉殿，直义唤她天意殿。'),
      el('p','她爱替小院添些东西。添一盏灯，至于灯下读什么、何时吹熄，由屋里的人自己决定。'),
      el('blockquote',motto),privateLeaf,extras,el('h3','山居小话 · 拟作'))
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
        extras.replaceChildren(correspondence(),folio())
        privateLeaf.open=false
        privateLeaf.replaceChildren(el('summary','溪畔私语 · 只说给你听'))
        if(!rows.length)privateLeaf.append(el('i','溪水潺潺，尚无人留话。'))
        for(const row of rows.reverse()){
          const time=new Date((row.slot+36)*900000).toISOString().slice(11,16)
          privateLeaf.append(el('time',row.date+'　'+time),whisper(row),exchange(row))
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
    let dismissedSlot
    const dismiss=el('button','收起')
    dismiss.type='button';dismiss.className='stone-dismiss'
    dismiss.onclick=()=>{dismissedSlot=lastRow?.slot;bubble.hidden=true}
    document.body.append(bubble)
    let arrival=0,lastRow,shownAt=0,lastRoom,lastReply,canReply
    function listen(g,now){
      const row=live(g)
      const enabled=!!row&&writable()
      const choices=book.open&&privateLeaf.querySelector('.stone-choices')
      if(choices&&(!enabled||choices.dataset.slot!==String(row.slot)))choices.remove()
      if(!row){bubble.hidden=true;lastRow=null;return}
      const room=window.SanjoMountain?.indoor()
      if(lastRow!==row||lastRoom!==room){
        lastRoom=room;shownAt=0
        arrival=now;lastRow=row;lastReply=null
      }
      if(lastReply!==row.reply||canReply!==enabled||lastReply===null){
        lastReply=row.reply;canReply=enabled;shownAt=0
        bubble.replaceChildren(dismiss,el('strong','漱玉石畔 · 私语'),whisper(row),exchange(row))
      }
      if(bubble.querySelector(".stone-write[open]"))shownAt=now
      bubble.hidden=dismissedSlot===row.slot||(shownAt>0&&now-shownAt>=32000)||now-arrival<5000||document.hidden||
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
