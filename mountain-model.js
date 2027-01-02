(function(root){
  'use strict';
  const Company=typeof module!=='undefined'&&module.exports?require('./companionship.js'):root.SanjoCompanionship;
  const W=1400,H=860;
  const sites={
    veranda:{label:'廊下',at:[574,497],via:[628,527]},
    study:{label:'书斋',at:[542,422],via:[580,479]},
    bedroom:{label:'寝所',at:[724,363],via:[687,459]},
    // 炉端 (Claude): the small board-floored hut with the sunken hearth, uphill behind the study
    robata:{label:'炉端',at:[514,304],via:[556,356]},
    pines:{label:'松径',at:[902,366],via:[834,436]},
    stream:{label:'溪边',at:[989,555],via:[1027,591]},
    shrine:{label:'小佛堂',at:[1049,259],via:[988,309]},
    // 懸樋 (Claude, 2026-12-31): east of the 小佛堂, past the pine by its steps; the bamboo pipe comes down from the wooded
    // rise to the right (mountain.js draws it)
    kakei:{label:'懸樋',at:[1206,286],via:[1128,300]},
    road:{label:'山下道',at:[1150,700],via:[1086,635]}
  };
  const junction=[710,519], bridge=[922,510], ridge=[793,472];
  const routes={
    veranda:[junction,[650,542],sites.veranda.via,sites.veranda.at],
    study:[junction,[650,542],sites.veranda.via,sites.study.via,sites.study.at],
    bedroom:[junction,[710,474],sites.bedroom.via,sites.bedroom.at],
    robata:[junction,[650,542],sites.veranda.via,sites.study.via,sites.robata.via,sites.robata.at],
    pines:[junction,ridge,sites.pines.via,sites.pines.at],
    stream:[junction,[801,555],[862,540],bridge,sites.stream.via,sites.stream.at],
    shrine:[junction,ridge,sites.pines.via,sites.pines.at,sites.shrine.via,sites.shrine.at],
    kakei:[junction,ridge,sites.pines.via,sites.pines.at,sites.shrine.via,sites.shrine.at,sites.kakei.via,sites.kakei.at],
    road:[junction,[801,555],[862,540],bridge,[1030,551],sites.road.via,sites.road.at]
  };
  const actions={breakfast:['sit','用朝膳'],supper:['sit','用夕膳'],nap:['sit','午睡'],airing:['sit','晾书'],reading:['read','读书'],sutra:['write','抄经'],jizo:['paint','作画'],
    flowers:['flowers','看花'],birds:['watch','观鸟'],stones:['gather','拾石'],stream:['watch','察看溪水'],
    listen:['watch','听水'],look:['flowers','赏庭'],tea:['tea','饮茶'],rest:['sit','闲坐'],
    'pine-watch':['walk','沿松径行走'],hearth:['sit','围炉'],incense:['sit','焚香'],aka:['stand','汲閼伽水']};
  function route(from,to){
    const a=routes[from],b=routes[to];
    if(!a||!b||from===to) return [];
    let i=0;
    while(i+1<Math.min(a.length,b.length)&&a[i+1][0]===b[i+1][0]&&a[i+1][1]===b[i+1][1])i++;
    return [...a.slice(i).reverse(),...b.slice(i+1)];
  }
  function travel(from,to,start,end) {
    const nodes=[start,...route(from,to).slice(1,-1),end];
    let length=0;
    return nodes.slice(1).flatMap((point,i)=>{
      const prev=nodes[i], distance=Math.hypot(point[0]-prev[0],point[1]-prev[1]);
      if(!distance)return [];
      const segment={from:prev,to:point,start:length,end:length+distance};
      length+=distance;
      return [segment];
    });
  }
  function sample(segments,distance) {
    const segment=segments.find(p=>distance<p.end)||segments.at(-1);
    if(!segment)return null;
    const t=Math.max(0,Math.min(1,(distance-segment.start)/(segment.end-segment.start)));
    const dx=segment.to[0]-segment.from[0],dy=segment.to[1]-segment.from[1];
    return {point:[segment.from[0]+dx*t,segment.from[1]+dy*t],facing:dx<0?-1:1};
  }
  function camera(x,y,width,height){
    const w=Math.max(326,Math.min(W,width)),h=Math.max(200,Math.min(H,height));
    return {x:Math.max(0,Math.min(W-w,x)),y:Math.max(0,Math.min(H-h,y)),w,h};
  }
  // A cold evening is not yet bedtime. Keep this derived from the clock,
  // not from a new saved activity; preserve the story and the 21:00 bedroom.
  function winterNight(s,g){
    return !s.story && !s.storyCaption && !s.away?.bro && !s.away?.tada &&
      g.period==='night' &&
      Number.isFinite(g.minutes) && g.minutes>=12*60 && g.minutes<21*60 &&
      (g.season?.name==='冬'||['立春','雨水','啓蟄'].includes(g.season?.sekki));
  }
  // An ordinary proposed walk is deferred on cold, wet evenings.
  // Also project old saves with a walk pose safely, without rewriting their history.
  function winterWalkShelter(s,g){
    return winterNight(s,g) && ['rain','snow'].includes(g.weather?.kind);
  }
  function winterEvening(s,g){
    return winterNight(s,g) && (['rest','sleep'].includes(s.pose) ||
      (['walk','hug','pat','tea'].includes(s.pose) && winterWalkShelter(s,g)));
  }
  // Adapt only the spontaneous ambient text, before it becomes a memory.
  // Never rewrite old logs, story text, or the cat's independent location.
  function hearthAmbientRow(row,s,g){
    if(!winterWalkShelter(s,g))return row;
    const text={
      '直义把哥哥的手拢在袖中，两个人一起看山茶。':'直义把哥哥的手拢在袖中，两人坐在炉边暖手。',
      '哥哥和直义坐在廊下听雨，猫缩在两人之间。':'哥哥和直义坐在炉边听雨，偶尔听见柴火轻响。',
      '直义伸手接住一片雪，哥哥把他的手拉回袖中。':'直义望了望外面的雪，哥哥将手往炉火旁伸了伸。'
    }[row[1]];
    return text?[row[0],text,...row.slice(2)]:row;
  }
  function cast(s,g){
    const actors=s.livingHistory?.actors;
    const company=Company.current(s,g);
    // The clock can enter dusk between 15-minute life ticks. The close-up
    // still displays both active actors until the scheduler interrupts them.
    // Follow that same live cast during this short interval, not into night.
    const liveDusk=g.period==='dusk' && g.minutes<21*60 && !s.story && !s.storyCaption &&
      !Object.keys(s.away||{}).length &&
      ['尊氏','直义'].every(who=>actors?.[who]?.status==='active');
    const awake=['morning','noon','afternoon'].includes(g.period)||liveDusk;
    return [['bro','尊氏'],['tada','直义']].map(([id,who],i)=>{
      const actor=actors?.[who];
      let zone='veranda',pose='sit',action='在廊下';
      const away=s.away?.[id];
      if (away){zone='road';pose='walk';action='出门途中';}
      else if (s.story){zone='veranda';action='在廊下相伴';}
      else if(company?.sleep?.[id]){zone='bedroom';pose='sleep';action='歇息';}
      else if(company?.room==='bedroom' && company.sleep && g.minutes>=21*60){zone='bedroom';pose='sit';action='就寝前';}
      else if (winterEvening(s,g)){zone='robata';pose='sit';action='围炉';}
      else if (s.pose==='sleep' && !company?.sleep && g.period==='night'){zone='bedroom';pose='sleep';action='歇息';}
      else if (awake && actor?.status==='active' && sites[actor.scene]){
        zone=actor.scene;
        [pose,action]=actions[actor.id]||['sit','歇息'];
      }
      else if(s.pose==='study'){zone='study';[pose,action]=i?['read','读书']:['paint','作画'];}
      else if(s.pose==='walk'){zone='stream';pose='walk';action='沿溪散步';}
      const [x,y]=sites[zone].at;
      // 軒の内 on the map too: in rain or snow a garden look stays seated under the eaves (as in the close-up).
      // On dry days the two stand side by side at the veranda's edge, not on the same spot.
      if(zone==='veranda'&&pose==='flowers'&&['rain','snow'].includes(g?.weather?.kind)){
        pose='sit';action=actor?.id==='flowers'?'檐下看花':'檐下赏庭';
      }
      let foot=zone==='veranda'&&pose==='flowers'?(i?[620,522]:[652,513]):[x+(i? -19:17),y+(i?14:-7)];
      if(awake&&zone==='stream'&&actor?.stoneVisit!=null&&actor.stoneVisit===s.livingHistory?.cursor){
        foot=[1000,560];action='在漱玉旁说话';
      }
      if(zone==='shrine'&&actor?.rite){
        const rite=root.SanjoLife?.observance(actor,Date.now());
        if(rite){action=rite.action;pose=rite.pose}
      }
      if(company?.sleep?.near && pose==='sleep')foot=[x+(i?-8:12),y+(i?11:2)];
      if(['lean','sleeve','play'].includes(company?.kind) && zone===company.room)
        foot=[x+(i?-12:12),y+(i?13:-3)];
      return {id,who:i?'直义':'尊氏',zone,pose,action,foot,away:Boolean(away)};
    });
  }
  const api={W,H,sites,routes,route,travel,sample,camera,cast,winterEvening,winterWalkShelter,hearthAmbientRow};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SanjoMountainModel=api;
})(globalThis);
