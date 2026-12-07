// 兄弟の会話エンジン (Claude runtime; GPT owns characters and corpus in content/chat-topics.js).
// Local only: no network, no API keys, nothing uploaded.
//
// Corpus format (window.SanjoChatTopics = [...]):
//   { id, weight?: 1, cooldownDays?: 3,
//     when?: { scenes?: ['veranda'], periods?: ['night'], weather?: ['rain'], seasons?: ['冬'],
//              needs?: 'yearAgo' | 'moonUp' | 'item:河石' },
//     opener?: '尊氏' | '直義' | 'any',          // who starts; 'any' = picked by initiative
//     beats: [ { who: 'A'|'B', 尊氏?: [ja, zh], 直義?: [ja, zh], ja?, zh?, alt?: [[ja, zh], ...], end?: 0.3 } ] }
//   Each brother's own voice goes under 尊氏 / 直義; ja/zh is the fallback for lines either could say.
//   'A' is the opener, 'B' the other brother. A beat with `end` lets the talk stop there with that
//   probability (natural endings). `next: 'topic-id'` on a topic (or on the beat where it ended)
//   moves on to that topic after a short pause, if it fits; the brother who answered opens it. `alt` gives variants. Placeholders in ja/zh:
//   {moon} {sekki} {ko} {weatherJa} {lastYear} {item} {days}
// Priority: long stories, 年中行事, 尊直史料線 and scene-live's own dialogue all go first;
// the engine only talks into an empty dialogue box, and pauses 2–6 minutes between talks.
(() => {
  if (typeof garden !== 'function') return;
  const INIT = { '尊氏': 0.5, '直義': 0.5 }; // either may open (Character Protocol: no fixed initiative)
  const W = { clear: '晴れ', cloudy: '曇り', rain: '雨', snow: '雪' };
  let talking = false, nextAt = Date.now() + 90e3, timer = 0, mine = '';

  function box() { const d = document.getElementById('dialog'); return d && d.nextElementSibling; }
  function idle() {
    const b = box();
    if (!b || b.textContent.trim() || b.querySelector('button')) return false;
    if (s.story || (s.away && Object.keys(s.away).length)) return false;
    if (s.pose === 'sleep' && garden().period === 'night') return false;
    return true;
  }
  function ctx() {
    const g = garden(), l = g.lunar || {}, st = document.querySelector('main > svg');
    const A = window.SanjoAlmanac, M = window.SanjoMemory;
    const ya = M ? M.yearAgo().filter(m => m.kind === 'say' || m.kind === 'diary') : [];
    const items = Object.keys(s.items || {});
    return {
      g, scene: (st && st.dataset.scene) || 'veranda',
      moon: A ? A.moonName(l.day || 1) : '', ko: A ? A.ko(Date.now()) : '',
      sekki: g.season.sekki, weatherJa: W[g.weather.kind] || '',
      lastYear: ya.length ? ya[0].text : '', yearAgo: ya, items,
      item: items.length ? items[Math.floor(Math.random() * items.length)] : '',
      moonUp: g.moon.alt > 5 && g.weather.kind === 'clear' && (g.period === 'night' || g.period === 'dusk'),
    };
  }
  function fits(t, c) {
    const w = t.when || {};
    if (w.scenes && !w.scenes.includes(c.scene)) return false;
    if (w.periods && !w.periods.includes(c.g.period)) return false;
    if (w.weather && !w.weather.includes(c.g.weather.kind)) return false;
    if (w.seasons && !w.seasons.includes(c.g.season.name)) return false;
    if (w.needs === 'yearAgo' && !c.lastYear) return false;
    if (w.needs === 'moonUp' && !c.moonUp) return false;
    if (w.needs && w.needs.startsWith('item:') && !c.items.includes(w.needs.slice(5))) return false;
    const seen = (s.chatSeen || {})[t.id];
    if (seen && (Date.parse(c.g.date) - Date.parse(seen)) / 864e5 < (t.cooldownDays ?? 3)) return false;
    return true;
  }
  function pick(list) {
    const tot = list.reduce((a, t) => a + (t.weight || 1), 0);
    let r = Math.random() * tot;
    for (const t of list) { r -= t.weight || 1; if (r <= 0) return t; }
    return list[list.length - 1];
  }
  function fill(str, c) { return str.replace(/\{(\w+)\}/g, (_, k) => (c[k] ?? '')); }

  // Compositional dialogue: propositions and speech acts, not prewritten conversations.
  const subjects=[
    {id:'water',scenes:['stream'],sense:['水の音が違うな。','水声不一样了。'],question:['流れが変わったのでしょうか。','是水流变了吗？'],hyp:['石の向きによるのかもしれませぬ。','或许与石头的朝向有关。'],test:['あちらの石のそばでも聞いてみましょう。','去那边石头旁也听听吧。'],counter:['風のせいかもしれぬぞ。','也可能是风吧。'],share:['ここで少し聞いておらぬか。','在这里听一会儿吧。']},
    {id:'bird',scenes:['veranda','stream'],sense:['鳥が鳴いておる。','有鸟在叫。'],question:['先ほどの鳥と同じでしょうか。','和刚才的是同一只吗？'],hyp:['声だけでは分かりませぬ。','只凭声音还不能判断。'],test:['もう一度鳴くのを待ちましょう。','等它再叫一次吧。'],counter:['別の鳥が返事をしたのかもな。','也许是另一只鸟在回应。'],share:['しばらく聞いておろう。','再听一会儿吧。']},
    {id:'ink',scenes:['study'],sense:['墨の色が面白いな。','这墨色真有意思。'],question:['水の量を変えましたか。','兄长改变了水量吗？'],hyp:['水の量でも色は変わります。','水量也会影响墨色。'],test:['別の紙にも試してみましょう。','换张纸也试试看吧。'],counter:['紙のせいかもしれぬ。','也许是纸的缘故。'],share:['この色で描いてみよう。','就用这个颜色画画看。']}
  ];
  const voices={
    '尊氏':{ack:['そうか。','这样啊。'],unknown:['さあ、分からぬな。','唔，不知道呢。'],accept:['うむ、そうしよう。','嗯，就这样吧。'],decline:['今はここにおるよ。','我现在想待在这里。'],revise:['なるほど、それもあるな。','原来如此，也有可能。']},
    '直義':{ack:['なるほど。','原来如此。'],unknown:['まだ分かりませぬ。','尚不能确定。'],accept:['はい、兄上。','好，兄长。'],decline:['今は少し、ここにおります。','我现在想在这里再待一会儿。'],revise:['その可能性もありますね。','也有这种可能。']}
  };
  const transitions={
    sense:{'尊氏':[['share',2],['question',1]],'直義':[['question',3],['hyp',2],['ack',1]]},
    question:{'尊氏':[['counter',2],['unknown',2],['ack',1]],'直義':[['hyp',3],['unknown',1]]},
    hyp:{'尊氏':[['counter',3],['ack',1],['share',1]],'直義':[['test',3],['revise',1]]},
    counter:{'尊氏':[['revise',2],['share',1]],'直義':[['revise',2],['test',3],['unknown',1]]},
    revise:{'尊氏':[['share',2],['ack',1]],'直義':[['test',2],['ack',1]]},
    test:{'尊氏':[['accept',3],['decline',1]],'直義':[['accept',3],['decline',1]]},
    share:{'尊氏':[['accept',2],['decline',1]],'直義':[['accept',2],['decline',1]]}
  };
  function compose(c,rng=Math.random){
    const options=subjects.filter(x=>x.scenes.includes(c.scene));if(!options.length)return null;
    const topic=options[Math.floor(rng()*options.length)];
    const A=rng()<0.5?'尊氏':'直義',B=A==='尊氏'?'直義':'尊氏';
    let who=A,act=A==='尊氏'?'sense':'question',beats=[],used=new Set();
    for(let i=0;i<6;i++){
      const line=topic[act]||voices[who][act];if(!line)break;
      beats.push({who:who===A?'A':'B',ja:line[0],zh:line[1],act});used.add(act);
      who=who===A?B:A;
      const opts=((transitions[act]||{})[who]||[]).filter(([a])=>!used.has(a));
      if(!opts.length)break;
      let n=rng()*opts.reduce((sum,x)=>sum+x[1],0);act=opts[opts.length-1][0];for(const [a,w] of opts){n-=w;if(n<0){act=a;break;}}
    }
    return {id:'semantic-'+topic.id,opener:A,beats,cooldownDays:1};
  }

  function talk(t, c, starter) {
    talking = true; mine = '';
    let A = t.opener && t.opener !== 'any' ? t.opener : starter || (Math.random() < INIT['尊氏'] ? '尊氏' : '直義');
    const B = A === '尊氏' ? '直義' : '尊氏';
    s.chatSeen = s.chatSeen || {}; s.chatSeen[t.id] = c.g.date;
    if (window.SanjoMemory) SanjoMemory.record('chat', t.id);
    let i = 0, endedAt = null;
    (function step() {
      const b = box();
      if (!writable() || i >= t.beats.length || !b || s.story || (mine && b.textContent !== mine)) return finish(); // someone else took the box
      const beat = t.beats[i++], who = beat.who === 'A' ? A : B;
      let v = beat[who] || [beat.ja, beat.zh];
      if (beat.alt && Math.random() < 0.5) v = beat.alt[Math.floor(Math.random() * beat.alt.length)];
      b.textContent = mine = who + ' · ' + fill(v[0], c) + ' / ' + fill(v[1], c);
      if (beat.end && Math.random() < beat.end) { i = t.beats.length; endedAt = beat; }
      timer = setTimeout(step, 4200 + Math.random() * 2800);
    })();
    function finish() {
      talking = false; clearTimeout(timer);
      const last = mine; mine = '';
      setTimeout(() => { const b = box(); if (b && b.textContent === last) b.textContent = ''; }, 5000);
      nextAt = Date.now() + (120 + Math.random() * 240) * 1000;
      // 転題: a topic (or a beat that ended it) may name what comes next
      const nx = (endedAt && endedAt.next) || t.next, nt = nx && SanjoChatTopics.find(x => x.id === nx);
      if (nt) setTimeout(() => { if (writable() && !talking && idle()) { const c2 = ctx(); if (fits(nt, c2)) talk(nt, c2, B); } }, 6000);
    }
  }

  // Living history: additive state, advanced only by the writable leader.
  const projects = [
    {id:'flowers',who:'直义',name:'观察花期',scene:'veranda',steps:['观察植株与叶片','记录花苞的形状','再次查看花苞','记录本轮观察所得']},
    {id:'reading',who:'直义',name:'读书',scene:'study',steps:['翻开书卷','读过一段并思索','继续阅读','读完这一卷']},
    {id:'stream',who:'直义',name:'观察溪流',scene:'stream',steps:['观察岸边水流','比较两处水流','记录观察结果']},
    {id:'jizo',who:'尊氏',name:'画地藏',scene:'study',steps:['构思地藏的姿态','画出轮廓','添上衣纹','收笔']},
    {id:'stones',who:'尊氏',name:'寻找圆石',scene:'stream',steps:['沿溪寻找圆石','比较石头的形状','选出一块喜欢的石头']},
    {id:'birds',who:'尊氏',name:'观察鸟儿',scene:'veranda',steps:['留意鸟鸣','观察飞来的鸟','静静看了一会儿鸟']},
  ];
  function writable(){return typeof isLeader!=='undefined' && isLeader && !readOnly && ownLease();}
  function historyStep(c){
    if(!writable() || !['morning','noon','afternoon'].includes(c.g.period) || !window.SanjoMemory) return false;
    const h=s.livingHistory||(s.livingHistory={active:{},counts:{},recent:[],completed:{}});
    h.active=h.active||{};h.counts=h.counts||{};h.recent=h.recent||[];h.completed=h.completed||{};h.years=h.years||{};h.traces=h.traces||{};h.jokes=h.jokes||{};h.habits=h.habits||{};h.paused=h.paused||{};
    for(const [who,a] of Object.entries(h.active)){if(Date.parse(c.g.date)-Date.parse(a.date)>=7*864e5 && Math.random()<0.25){h.paused[a.id]=a;delete h.active[who];}}
    if(Math.random()<0.18 && sharedMoment(c,h))return true;
    const candidates=projects.filter(p=>p.scene===c.scene && (!h.active[p.who]||h.active[p.who].id===p.id) && h.completed[p.id]!==c.g.date && (!h.active[p.who]||h.active[p.who].date!==c.g.date));
    if(!candidates.length)return false;
    const p=pick(candidates.map(p=>({...p,weight:1+Math.min(2,(h.counts[p.id]||0)/5)})));
    const a=h.active[p.who]||h.paused[p.id]||{id:p.id,n:0};delete h.paused[p.id];
    if(!Number.isInteger(a.n)||a.n<0||a.n>=p.steps.length){delete h.active[p.who];return false;}
    const line=p.who+' · '+p.steps[a.n];a.n++;a.date=c.g.date;
    h.counts[p.id]=(h.counts[p.id]||0)+1;
    const done=a.n===p.steps.length;
    if(done){delete h.active[p.who];h.completed[p.id]=c.g.date;h.traces[p.id]=(h.traces[p.id]||0)+1;}else h.active[p.who]=a;
    rememberLife(h,c,line,p.id,done);
    SanjoMemory.record('project',line,{project:p.id,author:p.who,completed:done});
    const b=box();b.textContent=line;
    setTimeout(()=>{if(b.textContent===line)b.textContent='';},12000);
    nextAt=Date.now()+180000;save();return true;
  }
  function rememberLife(h,c,line,id,done){
    h.recent.push({date:c.g.date,text:line,id,done});h.recent=h.recent.slice(-120);
    const y=c.g.date.slice(0,4),season=c.g.season.name;
    const yr=h.years[y]||(h.years[y]={});const bucket=yr[season]||(yr[season]={});
    bucket[id]=(bucket[id]||0)+1;
  }
  function sharedMoment(c,h){
    if(h.sharedDate===c.g.date)return false;
    const events=[
      {id:'tea-care',scene:'veranda',text:'直义给哥哥沏茶，自己也倒了一杯。'},
      {id:'brush-care',scene:'study',text:'直义替哥哥磨墨，尊氏随后自己洗净了笔。'},
      {id:'quiet-water',scene:'stream',text:'兄弟在溪边坐了一会儿，听水声。'},
      {id:'horse-joke',scene:'study',text:'尊氏画了一匹马。直义端详片刻，说更像驴。尊氏笑了。'},
      {id:'horse-recall',scene:'study',text:'尊氏指着新画的马问：「这回不像驴了吧？」直义笑了。',needs:'horse-joke'},
      {id:'learn-brush',scene:'study',text:'尊氏记得直义洗笔的做法，自己照样洗了笔。',habit:'brush-care'},
      {id:'learn-rest',scene:'study',text:'直义写坏一字，看看纸，决定留下这一张。'},
      {id:'cat-cord',scene:'veranda',text:'猫挣脱红绳，钻到廊下。尊氏蹲下来等它自己出来，直义把绳收好。'},
      {id:'cat-recall',scene:'veranda',text:'直义见猫又往廊下钻，笑道：「这回倒不必解绳了。」',needs:'cat-cord'},
      {id:'tea-recall',scene:'veranda',text:'尊氏记得弟弟上回泡的茶，今日也照那个浓淡沏了一壶。',habit:'tea-care'},
      {id:'bird-nest',scene:'veranda',text:'尊氏发现松枝间有鸟衔草，便招呼直义远远看着。',trace:'birds'},
      {id:'flower-share',scene:'veranda',text:'直义请哥哥一同看看自己观察过的植株。',trace:'flowers'}
    ];
    const pool=events.filter(e=>e.scene===c.scene&&(!e.needs||(h.jokes[e.needs]&&h.jokes[e.needs]<c.g.date))&&(!e.habit||(h.habits[e.habit]||0)>=2)&&(!e.trace||h.traces[e.trace])&&(!['horse-joke','cat-cord'].includes(e.id)||!h.jokes[e.id]));
    if(!pool.length)return false;
    const e=pick(pool.map(e=>({...e,weight:1+Math.min(2,(h.habits[e.id]||0)/4)})));
    h.sharedDate=c.g.date;h.habits[e.id]=(h.habits[e.id]||0)+1;if(e.id==='horse-joke'||e.id==='cat-cord')h.jokes[e.id]=c.g.date;
    rememberLife(h,c,e.text,e.id,false);SanjoMemory.record('shared-life',e.text,{event:e.id});
    const b=box();b.textContent=e.text;setTimeout(()=>{if(b.textContent===e.text)b.textContent='';},12000);nextAt=Date.now()+180000;save();return true;
  }
  function historyPanel(){
    const anchor=document.getElementById('diary');if(!anchor)return;
    let panel=document.getElementById('livingHistoryPanel');
    if(!panel){panel=document.createElement('details');panel.id='livingHistoryPanel';const summary=document.createElement('summary');summary.textContent='山居杂记 · 自主生活';panel.append(summary,document.createElement('div'));anchor.before(panel);}
    const h=s.livingHistory||{}, lines=[];
    for(const p of projects){const a=(h.active||{})[p.who];if(a&&a.id===p.id)lines.push(p.who+' · '+p.name+'（'+a.n+'/'+p.steps.length+'）');}
    for(const p of projects){const n=(h.counts||{})[p.id]||0;if(n>=3)lines.push(p.who+' · '+p.name+'：已进行 '+n+' 次');}
    for(const e of (h.recent||[]).slice(-12).reverse())lines.push(e.date+' · '+e.text+(e.done?' · 本轮结束':''));
    for(const [id,n] of Object.entries(h.traces||{})){const p=projects.find(p=>p.id===id);if(p)lines.push('山居痕迹 · '+p.name+' · '+n+' 轮');}
    for(const [y,seasons] of Object.entries(h.years||{}).reverse()){lines.push(y+' 年 · 山居回顾');for(const [season,counts] of Object.entries(seasons))lines.push(season+' · '+Object.entries(counts).map(([id,n])=>(projects.find(p=>p.id===id)?.name||({'tea-care':'沏茶','brush-care':'磨墨洗笔','quiet-water':'听水','horse-joke':'画马趣事','horse-recall':'旧笑话','learn-brush':'洗笔','learn-rest':'留下字纸','flower-share':'同看植物','cat-cord':'猫脱绳','cat-recall':'猫的旧事','tea-recall':'学沏茶','bird-nest':'观鸟筑巢'}[id]||id))+' '+n+' 次').join('、'));}
    const recent=(h.recent||[]).slice(-30);
    if(recent.length){const first=recent[0],last=recent[recent.length-1];lines.push('近来 · '+first.date+' — '+last.date);const done=recent.filter(e=>e.done);if(done.length)lines.push('这些日子，'+done.map(e=>projects.find(p=>p.id===e.id)?.name||e.id).join('、')+'告一段落。');const shared=recent.filter(e=>!projects.some(p=>p.id===e.id));if(shared.length)lines.push('还记得：'+shared[shared.length-1].text);}
    const body=panel.lastElementChild;const value=lines.join('\n')||'尚无记录。日子会慢慢留下痕迹。';if(body.textContent!==value){body.textContent=value;body.style.whiteSpace='pre-line';}
  }
  function historyTraces(){
    const svg=document.querySelector('main > svg');if(!svg)return;
    const scene=svg.dataset.scene||'veranda',h=s.livingHistory||{},t=h.traces||{};
    const key=scene+':'+JSON.stringify(t);
    let group=svg.querySelector('#livingTraces');if(group&&group.getAttribute('data-key')===key)return;
    if(group)group.remove();
    const ns='http://www.w3.org/2000/svg';group=document.createElementNS(ns,'g');group.id='livingTraces';group.setAttribute('data-key',key);group.setAttribute('pointer-events','none');
    function shape(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);group.append(el);}
    // Keep visual traces in a small separate illustrated marginal vignette, away from characters.
    if(scene==='veranda'&&t.stones){for(let i=0;i<Math.min(6,t.stones);i++)shape('ellipse',{cx:28+i*12,cy:32-(i%2)*4,rx:7,ry:4,fill:'#9b9785',stroke:'#625e52','stroke-width':0.7});}
    if(scene==='study'&&t.reading){for(let i=0;i<Math.min(5,t.reading);i++)shape('rect',{x:22+i*3,y:22+i*5,width:29,height:4,rx:1,fill:'#d9c7a1',stroke:'#82745e','stroke-width':0.6});}
    if(scene==='study'&&t.jizo){shape('rect',{x:65,y:16,width:18,height:30,fill:'#e8dcc1',stroke:'#8d795c'});shape('circle',{cx:74,cy:24,r:3,fill:'none',stroke:'#716554'});shape('path',{d:'M74 27 Q66 36 69 40 L79 40 Q82 36 74 27',fill:'none',stroke:'#716554'});}
    svg.append(group);
  }
  setInterval(()=>{historyPanel();historyTraces();},5000);

  function tick() {
    if (!writable() || talking || Date.now() < nextAt || !window.SanjoChatTopics || !idle()) return;
    const c = ctx(); if(Math.random()<0.35 && historyStep(c)) return; const ok = SanjoChatTopics.filter(t => fits(t, c));
    if(Math.random()<0.35){const generated=compose(c);if(generated&&fits(generated,c)){talk(generated,c);return;}}
    if (Math.random() < 0.15 || !ok.length) { nextAt = Date.now() + 60e3; return; } // sometimes they just sit
    talk(pick(ok), c);
  }
  setInterval(tick, 5000);
  window.SanjoChat = { compose, tick, force: () => { nextAt = 0; talking = false; tick(); }, ctx, fits };
})();
