// All decisions use the life clock. Opening an album never advances a story.
(function(root){
  'use strict';
  const names=['尊氏','直义'];
  const peer=who=>who===names[0]?names[1]:names[0];
  const awake=a=>a?.status==='active'&&a.id!=='nap';
  const clamp=x=>Math.min(1,Math.max(0,x));
  function begin(h,g,slot,random){
    const world=h.inner||={seed:String(h.seed||slot),people:{},paper:{scene:'study',stage:'blank'}};
    if(world.date===g.date)return;
    world.date=g.date;
    world.notes={};
    for(const who of names){
      const p=world.people[who]||={company:.4,habits:{},memories:[]};
      p.quiet=random(h.household.day,world.seed+who+'silence')*(who==='直义'?.8:.55);
      for(const id in p.habits)p.habits[id]*=.85;
    }
  }
  function social(h,who){
    const p=h.inner.people[who];
    return p.company-p.quiet;
  }
  function bias(h,who,a){
    const w=h.inner,p=w.people[who],other=h.actors[peer(who)];
    let value=(p.habits[a.id]||0)*.04;
    if(awake(other)&&other.scene===a.scene)value+=social(h,who)*.075;
    if(a.id==='rest')value+=Math.min(.1,h.household.persons[who].effort*.008);
    if(a.id==='jizo'&&p.sight&&w.paper.stage==='blank')value+=.065;
    if(a.id==='reading'&&(p.pair||w.paper.stage==='dry'))value+=.065;
    if(a.id==='look'&&w.paper.stage==='ink')value+=.045;
    return value;
  }
  function remember(h,who,title,body){
    const w=h.inner,other=peer(who),a=h.actors[other];
    const together=awake(a)&&a.scene===h.actors[who].scene;
    const fact={date:w.date,who,title,scene:h.actors[who].scene,together};
    for(const name of together?[who,other]:[who]){
      const list=w.people[name].memories;
      list.push(fact);
      if(list.length>18)list.shift();
    }
    w.notes[who]={title,body,topics:['paper-'+title]};
  }
  function water(h,p,a){
    const d=h.household;
    if(a.scene==='stream'&&!p.pair){
      const high=d.day-(h.depth?.wetDay??-Infinity)<=1;
      if(p.bank&&p.bank.date!==d.date&&p.bank.high!==high){
        p.pair=[p.bank,{date:d.date,high}];
        delete p.bank;
      }else p.bank={date:d.date,high};
    }
    if(a.id==='reading'&&p.pair&&p.pair[1].date<d.date){
      d.banks=p.pair;
      delete p.pair;
      const rising=d.banks[1].high;
      remember(h,'直义',rising?'没石':'石出',rising?'上回露出水面的石头，再去便不见了。今日翻书，想起那一处。':'先前只见水，后来才见石。两次所见若只记一次，便要记错。');
    }
  }
  function settle(h,g,slot,random,catAway){
    const w=h.inner,d=h.household,r=w.paper;
    for(const who of names){
      const a=h.actors[who],other=h.actors[peer(who)],p=w.people[who];
      if(!awake(a))continue;
      const shared=awake(other)&&other.scene===a.scene;
      p.company=clamp(p.company+(shared?-.12:who==='尊氏'?.065:.035));
      if(a.since===slot&&['rest','project','share'].includes(a.intent))
        p.habits[a.id]=clamp((p.habits[a.id]||0)+(shared?.06:.025));
      if(who==='直义')water(h,p,a);
      else if(['stream','pines'].includes(a.scene)&&!p.sight){
        // Keep the light of the actual outing, not the weather on painting day.
        const light=g.weather?.kind==='cloudy'?'overcast':
          g.weather?.kind==='clear'&&['morning','afternoon'].includes(g.period)?g.period:null;
        p.sight={scene:a.scene,date:g.date,...(light?{light}:{})};
      }
      if(!['rest','project','share'].includes(a.intent)||r.changed===g.date)continue;
      if(who==='尊氏'&&a.scene==='study'&&a.id==='jizo'&&p.sight&&r.stage==='blank'){
        const cat=!catAway&&h.garden.cat?.scene==='study';
        d.landscape={...p.sight,cat,variant:Math.floor(random(slot,w.seed+'wash')*1024)};
        const pine=p.sight.scene==='pines';
        const days=Math.round((Date.parse(g.date)-Date.parse(p.sight.date))/86400000);
        const when=days===0?'今日':days===1?'昨日':'前些日子';
        const opening=when+(pine?'在松径上，光顾着仰头。':'去溪边，回来还记得水声。');
        const lightNote={morning:'想起早晨的光，便把日轮画得浅些。',afternoon:'记得午后的光，便在山后添了一点暖色。',overcast:'记得那日云多，索性把天留得淡淡的。'}[p.sight.light]||'';
        remember(h,who,pine?'松外':'水纹',opening+lightNote+(cat?'本想画景，留白处倒先添了一只猫。':pine?'试把松梢画出纸外。树倒像比方才高了。':'溪水难画。画了几块石头，空下的地方便像水了。'));
        delete p.sight;
        Object.assign(r,{stage:'ink',changed:g.date});
      }else if(r.stage==='ink'&&a.scene==='veranda'&&g.weather.kind==='clear'){
        Object.assign(r,{stage:'dry',scene:'veranda',changed:g.date});
        remember(h,who,'晒纸',who==='尊氏'?'把小画带到廊下晒。日头移过去，墨也干了。':'移画就日。纸角略翘，待干透再收。');
      }else if(r.stage==='dry'&&who==='直义'&&a.id==='reading'&&a.scene==='study'){
        const seen=p.memories.findLast(x=>x.title==='晒纸'&&x.date===r.changed);
        remember(h,who,'夹卷',seen?.who==='尊氏'?'那日看兄长在廊下晒的画，今日取来夹在卷中。':'廊下那页纸已干，取来夹书，画的一面朝里。');
        Object.assign(r,{stage:'mark',scene:'study',changed:g.date});
      }else if(r.stage==='mark'&&a.id==='reading'&&a.scene==='study'){
        remember(h,who,'旧处','翻到小画，恰是上回停读处。读毕收起，另裁了纸。');
        Object.assign(r,{stage:'blank',changed:g.date});
      }
    }
  }
  function props(h,scene){
    const r=h?.inner?.paper;
    if(!r||r.scene!==scene||r.stage==='blank')return '';
    const mark=r.stage==='mark';
    return '<g transform="translate('+(scene==='study'?'452 354':'150 365')+') skewX(-24)" stroke="#674f39" stroke-width=".65">'+
      (mark?'<rect width="26" height="13" fill="#678680"/>':'')+
      '<path fill="#fff1cb" d="'+(mark?'M5 0v-6h5v6Z':'M0 0h24v12H0Z')+'"/>'+
      (mark?'':'<path fill="none" d="M2 9q3-6 6-3t6-3m0 5h7m-11 2h7"/>')+'</g>';
  }
  function painting(a){
    const n=(a.variant|0)&1023,pine=a.scene==='pines';
    let ink='';
    for(let i=0;i<5;i++){
      const x=18+i*53+((n>>(i*2))&3)*6,y=86+(i*19+n)%26;
      ink+='<g transform="translate('+x+' '+y+') scale('+(0.55+((n>>i)%7)*.09)+')">'+
        (pine?'<path d="M0 0Q12-40 -5-68M5-30l18-16M2-45l-21-8" fill="none" stroke="#504739" stroke-width="3"/><path fill="#45685a" d="M-24-66q-1-7 8-7q6-12 16-6q12-2 13 10q-7 4-37 3M-35-51q0-7 7-6q6-9 15-3q10 0 9 7q-14 5-31 2M4-44q2-9 10-6q8-12 16-4q10-2 12 9q-14 4-38 1"/>':
        '<path fill="#77857a" d="M-12 0q6-24 23-6l6 6Z"/><path stroke="#558485" fill="none" d="M-20 2q32 4 48-1m-32 6h20"/>')+'</g>';
    }
    const sky=a.light==='morning'?'#f8efd9':a.light==='afternoon'?'#f4e2c4':a.light==='overcast'?'#e8e8dc':'#f6ebce';
    const sun=a.light==='overcast'?'':('<circle cx="'+(40+n%210)+'" cy="32" r="14" fill="'+(a.light==='morning'?'#dfae7e':a.light==='afternoon'?'#c98b61':'#c77352')+'"/>');
    return '<svg viewBox="0 0 300 140" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="140" fill="'+sky+'"/>'+sun+'<path fill="#b3bba1" d="M0 73Q71 10 122 58T300 40V81H0Z"/>'+ink+
      (a.cat?'<path fill="#403d36" d="M134 121q-6-17 2-21l-1-8 6 5h6l6-5-2 10q7 8 4 16q17 4 20-6q1 13-41 9"/>':'')+'</svg>';
  }
  const api={begin,bias,social,settle,props,painting};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoInner=api;
})(globalThis);
