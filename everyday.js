// Household routines are settled in JST slots. Views never decide who eats.
(function(root){
  'use strict';
  const Company=typeof module!=='undefined'?require('./companionship.js'):root.SanjoCompanionship;
  const names=['尊氏','直义'];
  const ids=['bro','tada'];
  const activities={
    breakfast:{id:'breakfast',scene:'veranda',name:'用朝膳'},
    supper:{id:'supper',scene:'veranda',name:'用夕膳'},
    nap:{id:'nap',scene:'veranda',name:'在廊下打盹'},
    airing:{id:'airing',scene:'veranda',name:'摊开书卷散潮'}
  };
  function begin(h,g,day,slot,random,blocked){
    let d=h.household;
    if(d?.date!==g.date){
      const yesterday=d?.day===day-1?d:null;
      const wet=['snow','rain'].includes(g.weather.kind);
      const damp=yesterday?.wetDays||0;
      d=h.household={date:g.date,day,weather:g.weather,wetDays:wet?damp+1:0,
        air:!wet&&g.weather.kind==='clear'&&damp>=2,
        events:[],persons:{},chestnutYear:d?.chestnutYear};
      for(const who of names){
        const r=k=>random(day,(h.seed||'')+who+k);
        const tired=yesterday?.persons[who].late===true;
        d.persons[who]={effort:tired?3:0,breakfastAt:465+15*Math.floor(r('朝')*4)+(tired?15:0),
          supperAt:915+15*Math.floor(r('夕')*4),restAt:735+15*Math.floor(r('昼')*5),
          restThreshold:4+r('倦')*8+(who==='直义'?1:0)};
      }
    }
    // Only retain a late evening actually witnessed by the sleep model.
    if(!blocked&&g.minutes===1320){
      const sleep=Company.current({livingHistory:h},g)?.sleep;
      if(sleep)names.forEach((who,i)=>d.persons[who].late=!sleep[ids[i]]);
    }
  }
  function next(h,who,g){
    const d=h.household,b=d.persons[who],m=g.minutes;
    if(!b.breakfast&&m>=b.breakfastAt&&m<660)return 'breakfast';
    if(!b.supper&&m>=b.supperAt&&m<1050)return 'supper';
    if(who==='直义'&&d.air&&!b.airing&&m>=585&&m<720)return 'airing';
    if(!b.nap&&m>=b.restAt&&m<870&&b.effort+(g.season.name==='夏'?2:0)>=b.restThreshold)return 'nap';
    return null;
  }
  function start(h,who,id,g,slot){
    const b=h.household.persons[who];
    b[id]=slot;
    const duration=id==='nap'&&b.effort<10?1:2;
    if(id==='nap')b.effort=0;
    return {id,scene:'veranda',status:'active',intent:'routine',since:slot,until:slot+duration};
  }
  function record(h,g,slot,entry,blocked){
    if(blocked)return;
    const d=h.household;
    const log=(id,text,participants)=>{
      d.events.push({id,text});
      entry(h,g,slot,{id,text,participants,scene:'veranda'});
    };
    const here=names.map(w=>h.actors[w]?.status==='active'?h.actors[w]:null);
    for(const [i,a] of here.entries()){
      if(!a)continue;
      const b=d.persons[names[i]];
      if(['walk','stones','stream','pine-watch','reading','sutra','jizo','airing','aka'].includes(a.id))b.effort+=.8;
      else if(['tea','rest','rain-listen'].includes(a.id))b.effort=Math.max(0,b.effort-.25);
      if(a.since!==slot)continue;
      if(a.id==='airing')log('dry-scrolls','连日阴湿后放晴，直义把书摊到廊下散潮。',['直义']);
      if(a.id==='nap'&&here[1-i]?.scene==='veranda'&&here[1-i].id!=='nap'&&!h.firstQuietNap){
        h.firstQuietNap=g.date;
        log(i?'quiet-tada':'quiet-bro',names[i]+'在廊下睡着了，'+names[1-i]+'放轻了手脚。',[names[1-i]]);
      }
    }
    const year=g.date.slice(0,4);
    if(g.season.name==='秋'&&['09','10'].includes(g.date.slice(5,7))&&d.chestnutYear!==year&&
        here.every(a=>a?.id==='supper')){
      d.chestnutYear=year;
      log('mountain-chestnuts','山下送来一包栗子。晚膳时，兄弟悄悄换过了大小。',names.slice());
    }
  }

  // A staggered meal can share a place without synchronising two routines.
  // A prior meal start is evidence of timing, not proof that the meal finished.
  function mealCompany(h,g,slot,entry){
    const d=h.household;
    if(d?.date!==g.date||!Number.isSafeInteger(slot)||d.events.some(e=>e.id==='meal-company'))return false;
    const quiet={rest:'歇息',look:'看庭院',tea:'沏茶'};
    const here=who=>{
      const a=h.actors[who];
      return a?.status==='active'&&a.scene==='veranda'&&a.since<=slot&&slot<a.until?a:null;
    };
    for(const eater of names){
      const other=names.find(w=>w!==eater),a=here(eater),b=here(other);
      if(!a||!b||!['breakfast','supper'].includes(a.id)||a.intent!=='routine'||
          b.intent!=='rest'||!Object.prototype.hasOwnProperty.call(quiet,b.id))continue;
      const earlier=d.persons[other]?.[a.id];
      if(!Number.isSafeInteger(earlier)||earlier+2>slot||d.persons[eater]?.[a.id]!==a.since)continue;
      const text=eater+'仍在'+activities[a.id].name+'，'+other+'在廊下'+quiet[b.id]+'。';
      const id='meal-company';
      d.events.push({id,text});
      entry(h,g,slot,{id,text,participants:[eater,other],scene:'veranda'});
      return true;
    }
    return false;
  }

  // Only retain witnessed changes, not every trip to the table.
  function leaf(h,date){
    const d=h.household;
    if(d?.date!==date)return {};
    const finished=h.recent.filter(e=>e.date===date&&e.done).map(e=>e.id);
    return {...keepsake(h,finished,d),finished,events:d.events,catSpot:h.depth?.catRestDay===d.day?d.catSpot:null};
  }
  function recap(pages,range){
    if(!range)return '';
    const missed=pages.filter(p=>p.date>=range.from&&p.date<=range.to);
    if(!missed.length)return '';
    const counts={},spots={};
    for(const p of missed){
      for(const id of p.home?.finished||[])counts[id]=(counts[id]||0)+1;
      const place=p.home?.catSpot;
      if(place)spots[place]=(spots[place]||0)+1;
    }
    const rain=missed.filter(p=>p.weather==='rain').length;
    const snow=missed.filter(p=>p.weather==='snow').length;
    const lines=[missed[0].date+' 至 '+missed.at(-1).date+'，案上添了'+missed.length*2+'篇手记。'];
    if(rain||snow)lines.push([rain&&rain+'日有雨',snow&&snow+'日落雪'].filter(Boolean).join('，')+'。');
    if(counts.jizo)lines.push('尊氏画完了'+counts.jizo+'幅地藏。');
    if(counts.reading)lines.push('直义读完了'+counts.reading+'卷书。');
    const event=missed.flatMap(p=>p.home?.events||[]).at(-1);
    if(event)lines.push(event.text);
    const spot=Object.keys(spots).sort((a,b)=>spots[b]-spots[a])[0];
    const name={veranda:'廊下',study:'书斋',robata:'炉边'}[spot];
    if(name&&spots[spot]>=2)lines.push('有'+spots[spot]+'天，猫在'+name+'睡过午觉。');
    return lines.join('');
  }
  const sides={春:['嫩菜','#809348'],夏:['瓜','#91a85f'],秋:['栗','#bf8038'],冬:['菘菜','#95a268']};
  function tray(x,y,season,phase,bro){
    const [label,color]=sides[season]||sides.冬;
    const lacquer=bro?'#8f3922':'#48302b';
    return `<g transform="translate(${x} ${y})" data-portion="${phase}" stroke="#472b20" stroke-linejoin="round">
      <title>饭、汁与${label}</title>
      <ellipse rx="58" ry="10" cy="10" stroke="none" fill="#402c26" opacity=".23"/>
      <path fill="#50271f" d="M-49 0h98v13h-7V8h-84v5h-7Z"/>
      <path fill="#98442a" d="M-55 3l7-22h96l7 22v6H-55Z"/>
      <path fill="#552b21" stroke="#cf8652" d="M-52 2l6-18h92l6 18Z"/>
      <g transform="translate(-32 -15)">
        <path d="M-15 0q2 11 10 11v3H5v-3q8 0 10-11Z" fill="${lacquer}"/>
        <ellipse rx="15" ry="5" fill="#321f19" stroke="#d59a68"/>
        ${phase<3?'<ellipse rx="'+(13-phase*3)+'" ry="'+(6-phase*1.6)+'" cy="'+(phase-2)+'" fill="#fff2ce" stroke="#e9cf99"/>':''}
      </g>
      <ellipse cy="-9" rx="15" ry="6" fill="#e5cb97"/>
      ${Array.from({length:3-phase},(_,i)=>'<path transform="translate('+(i*7-7)+' -9)" d="M-5 2Q-6-3 0-7Q6-4 5 2Q1 5-5 2Z" fill="'+color+'"/>').join('')}
      <g transform="translate(32 -15)">
        <path d="M-13 0Q-11 13 0 12Q11 13 13 0Z" fill="#88331f"/>
        <ellipse rx="13" ry="4.5" fill="${phase<3?'#b97941':'#482922'}" stroke="#de925a"/>
        ${phase<2?'<path d="M-4-6q-5-5 0-10t0-10M3-5q6-6 2-11" fill="none" stroke="#fff9df" opacity=".68"/>':''}
      </g>
      <path d="M-24 3h49m-47 2h47" stroke="#e8bb76" stroke-width="1.4"/>
    </g>`;
  }
  function veranda(cast,h,g){
    let svg='';
    for(const p of cast.people){
      if(!p.visible)continue;
      const actor=h?.actors?.[p.id==='bro'?'尊氏':'直义'];
      if(!actor||actor.status!=='active'||actor.scene!=='veranda')continue;
      if(p.pose==='eat'){
        const elapsed=(h.cursor-actor.since)*15+g.minutes%15;
        svg+=tray(p.x,p.y+13,g.season.name,Math.min(3,Math.max(0,Math.floor(elapsed/8))),p.id==='bro');
      }
      if(p.pose==='air')svg+='<g data-airing="" transform="translate(84 348)" stroke="#72543c"><path fill="#fcf0c9" d="M0 0h125l15 40H-15Z"/><path d="M0 0l-15 40M125 0l15 40" stroke-width="6"/>'+
        Array.from({length:13},(_,i)=>'<path d="M'+(i*9+8)+' 6v26" stroke-dasharray="2 1 4 2" stroke="#645547"/>').join('')+'</g>';
    }
    return svg;
  }
  // Artist's studies and reading notes are original interpretations of
  // completed projects. No real manuscript or quotation is attributed.
  const studies=['松间','渡水','溪石','山路','花下','雪衣'];
  const notes=[
    ['句读','句断在此处，话便是前一人的。挪后一字，竟换了一个人开口。'],
    ['先后','前后两事相接，书中只说了先后。我读得快，险些替它添了一个「故」字。'],
    ['异同','同一个字，在卷首说人，到此处说事。且两存之。'],
    ['阙文','此处似脱一行。暂留空白，比补上一句很像的稳妥。'],
    ['一例','若要说「皆然」，须再找一件乍看不合的事，试试讲不讲得通。'],
    ['卷尾','一卷读毕，最想再看的反是开头。原先以为那一句无关紧要。'],
    ['旁注','注很明白，可惜它所回答的，恰好不是我所疑的。'],
    ['反读','先假定我的解法全错，把这一段倒回去想。倒有两处因此通了。'],
    ['方向','自京往东，自东归京，分明是同一段路，所记的险处却各不同。'],
    ['姓名','此人前文只称官，后文只称名。合起来看，少了一个人，多出许多事。'],
    ['数日','上文说三日，下文说五日。若把来去的两日算上，正好。'],
    ['未答','问得极切，答得极远。隔了两页，那人才说到所问之事。'],
    ['旧点','旧时在这里点过一笔。今日重看，已不知当日何所取。'],
    ['地名','两处同名，一在水北，一在山后。须另画一图。'],
    ['闻见','写得如在眼前，末了才说得之传闻。这四字不可略读。'],
    ['一字','「能」与「肯」相去甚远。抄到此处，停了一停。'],
    ['留白','欲在行间补两句。试写在别纸上，才知两句也说不尽。'],
    ['久近','幼时听人讲这一段，觉得很长。原来不过七行。'],
    ['所省','来书抄得很全，回书只存一句。若能反过来，倒解我疑。'],
    ['轻重','初读重在末句。低声念了几遍，才觉要紧处在起首。'],
    ['同日','两条各系一日，细按时刻，不过隔了一更。'],
    ['记年','记得那年有大雪，翻到此卷，雪却在次年。'],
    ['歧路','依文中所指走下去，应当过桥。桥在何处，遍寻不见。'],
    ['两说','这两说我原偏爱其一。把人名掩去再读，便难决了。'],
    ['短句','最短的一句，抄了三回。每回省去一字，意思便薄一分。'],
    ['疑处','昨日所疑，今日已释。昨日以为明白处，反须再读。']
  ];
  function keepsake(h,finished,g){
    const works={};
    if(finished.includes('jizo')){
      const motif={snow:5,rain:1}[g.weather.kind]??
        (h.garden.plant.stage==='flower'&&h.traces.jizo%3===0?4:h.traces.jizo%4);
      works.art={motif,number:h.traces.jizo};
    }
    if(finished.includes('reading'))works.note=(h.traces.reading-1)%notes.length;
    return works;
  }
  function painting(art){
    const m=Number.isInteger(art.motif)&&studies[art.motif]?art.motif:0;
    const n=Number.isSafeInteger(art.number)?art.number:0;
    const x=96+(n*17%49), tilt=(n*11%13)-6;
    const branch=m===0||m===4||m===5;
    const sprigs=Array.from({length:6},(_,i)=>{
      const a=18+(i*37+n*13)%67,b=24+(i*29+n*7)%51;
      return `<path d="M25 72L${a} ${b}" stroke-width="1.2"/>
        <g transform="translate(${a} ${b})">${m===4?
        '<path fill="#b96148" stroke="none" d="M0 0q-12 3-6-5q-1-8 6-4q7-5 6 4q7 7-6 5"/><circle cy="-4" r="1.5" fill="#deb65b"/>':
        '<path d="M-14 1Q-4-12 12-3L17 0Z" fill="#47584a" stroke="none"/>'+(m===5?'<path d="M-11-3q10-6 20-2" stroke="#fff9e7" stroke-width="4"/>':'')}</g>`;
    }).join('');
    return `<svg viewBox="0 0 240 162" width="100%" role="img" aria-label="地藏小像 · ${studies[m]}" style="display:block;max-width:340px;margin:8px auto" fill="none" stroke="#514637" stroke-linecap="round">
      <path fill="#eee1c1" stroke="#c9b68b" d="M1 1H239V161H1Z"/>
      <path stroke="none" fill="#bcc0a4" opacity=".55" d="M1 71Q48 33 73 65T150 62Q195 14 239 44V101H1Z"/>
      <path fill="#9b9f7e" opacity=".45" stroke="none" d="M1 89Q56 64 103 97T239 64V112H1Z"/>
      ${branch?'<path d="M14 141Q42 96 25 72L54 39" stroke-width="5"/>'+sprigs:
        '<path d="M8 115Q30 96 60 109L85 128H6M173 114q20-33 52-9l14 14" fill="#91947d" stroke="#73745d"/>'}
      ${m===1?'<path d="M6 143q43-11 88-4t126-2M30 151q62-10 105 1M170 148h24" stroke="#678787"/>':
      '<path d="M8 141Q100 120 233 131M43 151Q99 130 183 138" stroke="#897451"/>'}
      <g transform="translate(${x} 57) rotate(${tilt})" stroke-width="1.5">
        <circle r="29" stroke="#bc9443" fill="#f6e4af"/>
        <path d="M-12 15Q-29 24-27 54L-35 73Q-2 83 29 72L24 28Q16 17 10 15Z" fill="#918571"/>
        <path d="M-17 21Q-13 39 19 55L10 74M-24 32Q-16 61 3 70M15 23L5 36M-20 62l13 14M19 57l-3 15"/>
        <ellipse rx="18" ry="20" fill="#f6e7c7"/>
        <path d="M-11-1q4 2 7 0M3-1q4 2 7 0M0 1l-2 5h3M-3 10q3 1 6 0"/>
        <path d="M-19 41L-1 32L16 43L-2 50Z" fill="#e3d4b3"/><circle cy="32" r="6" fill="#d8b768"/>
      </g>
      <path d="M207 130h14v17h-14zM210 133h7v10h-6v-6h9" stroke="#ad4933" stroke-width="2"/>
    </svg>`;
  }
  const api={notes,studies,painting,begin,next,start,record,mealCompany,leaf,recap,veranda,activities};
  if(typeof module!=='undefined')module.exports=api;else root.SanjoEveryday=api;
})(globalThis);
