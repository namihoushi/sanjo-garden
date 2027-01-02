// Coordinates are in the 800 × 450 stage. Anchors mark contact with the floor,
// not the top of a sprite. The camera never changes a simulation location.
(function(root){
  'use strict';
  const spaces={
    // 廊下 (Claude): both sit on the 円座 of assets/veranda.svg; the boards end on the diagonal x 470→540 (art y 320→450, stage y −10)
    veranda:{name:'廊下',bro:[440,376,.79],tada:[291,375,.79],cat:[366,393,.64]},
    study:{name:'书斋',bro:[437,348,.74],tada:[281,353,.77],cat:[530,381,.62]},
    stream:{name:'溪边',bro:[266,369,.64],tada:[147,374,.62],cat:[92,402,.58],
      // 漱玉 (Claude): the flat of the stone's top in assets/stream.svg, for whoever sits or lies on it later (sougyoku.js)
      stone:[472,328,.5]},
    pines:{name:'松径',bro:[406,355,.63],tada:[280,377,.70],cat:[493,389,.57]},
    bedroom:{name:'寝所',bro:[482,390,.73],tada:[286,390,.73],cat:[540,414,.57]},
    // 炉端 (Claude): the two sit either side of the sunken hearth (assets/robata.svg), the cat by the warm ash.
    // 炉端の座 (Claude, 2026-12-24): tada 228→222 so the やまと絵 robe clears the hearth frame's lower-left corner (tests/robata-seki.py)
    robata:{name:'炉端',bro:[574,374,.75],tada:[222,376,.75],cat:[632,412,.58]},
    // 小佛堂 (Claude): the two kneel on the round 円座 either side of the incense table, facing the 厨子 (assets/shrine.svg)
    shrine:{name:'小佛堂',bro:[574,374,.75],tada:[228,376,.75],cat:[690,412,.58]},
    // 懸樋 (Claude, 2026-12-31): behind the 小佛堂, where the bamboo pipe drips into the stone 水鉢 (assets/kakei.svg:
    // 水鉢 x 364–496, 閼伽棚 x 140–310). Standing places either side of the 水鉢, clear of the shelf; the cat by its wet foot.
    // Autonomous water outings use these standing anchors; no stone-gathering prop.
    kakei:{name:'懸樋',bro:[566,384,.64],tada:[330,388,.66],cat:[470,414,.56]}
  };
  const activities={
    breakfast:'eat',supper:'eat',nap:'doze',airing:'air',
    reading:'read',sutra:'write',jizo:'paint',flowers:'flowers',birds:'watch',stones:'gather',
    stream:'watch',listen:'watch',look:'flowers',tea:'tea',rest:'sit','rain-listen':'watch','pine-watch':'walk',hearth:'sit',incense:'sit',aka:'stand'
  };
  const objectSites={
    veranda:{tea:[323,392,91,35],flowers:[586,139,194,186]},
    study:{scroll:[575,120,112,60],shoji:[51,47,250,212],hanging:[372,63,112,142]},
    bedroom:{shoji:[51,45,217,203],lamp:[637,221,76,108]},
    robata:{irori:[278,324,244,64],pot:[364,262,72,78],lattice:[56,58,198,160]},
    shrine:{zushi:[322,76,156,172],tomyo:[240,150,44,110],koro:[338,290,124,64],kyozukue:[644,284,132,66]},
    stream:{sougyoku:[396,318,148,72]}
  };
  const labels={cat:'猫',tea:'茶具',scroll:'书卷',flowers:'庭前花木',shoji:'明障子',lamp:'灯火',hanging:'地藏挂轴',gift:'廊下的赠物',irori:'地炉',pot:'吊锅',lattice:'连子窗',zushi:'厨子与地藏',tomyo:'常灯明',koro:'香炉',kyozukue:'经案',sougyoku:'漱玉'};
  const poses=['eat','doze','air','stand','walk','sit','recline','read','write','paint','tea','flowers','watch','gather','turn','talk','offer','pet'];

  // 軒の内 (Claude, 2027-01-02): in rain or snow, looking at the garden (look / flowers) is done from one's own 円座
  // under the eaves, facing out like 'rain-listen', not standing down in the wet garden. Display only; activities unchanged.
  function wetVeranda(scene,g){return scene==='veranda'&&['rain','snow'].includes(g?.weather?.kind);}
  function activityPose(id,scene,g){const pose=activities[id];return pose==='flowers'&&wetVeranda(scene,g)?'watch':pose;}
  function layout(scene,state,opts={}){
    const {browse=false,speaker=null,cue=null}=opts;
    const g=opts.g!==undefined?opts.g:(typeof root.garden==='function'?root.garden():null);
    const space=spaces[scene] || spaces.veranda;
    const h=state.livingHistory;
    const actors=h?.actors;
    const cast=[['尊氏','bro'],['直义','tada']];
    const autonomous=!state.story&&!(state.storyCaption)&&!Object.keys(state.away || {}).length &&
      cast.every(([who])=>actors?.[who]?.status==='active');
    const shared=autonomous&&cast.every(([who])=>actors[who].scene===scene);
    const poseMap={sleep:'recline',walk:'walk',study:'read',pat:'pet',tea:'tea',hug:'sit'};
    const people=cast.map(([who,id],i)=>{
      const actor=actors?.[who];
      const visible=autonomous?actor.scene===scene:!browse&&!state.away?.[id];
      let pose=autonomous?(activityPose(actor.id,scene,g)||'sit'):(poseMap[state.pose]||'sit');
      const eaves=autonomous&&pose==='watch'&&activities[actor.id]==='flowers';
      let [x,y,scale]=space[id];
      if (!autonomous && scene==='bedroom') pose='recline';
      const free=!autonomous || ['sit','watch'].includes(pose);
      if (cue===id && shared && free) pose='offer';
      else if (speaker===id && free && (shared || !autonomous) && pose!=='recline') pose='talk';
      else if (speaker && speaker!==id && free && (shared || !autonomous) && pose!=='recline') pose='turn';
      if (scene==='veranda' && pose==='flowers') {
        const peer=actors?.[cast[1-i][0]];
        const keepsCompany=shared && activities[peer?.id]==='flowers';
        // 庭に降りて: looking at the camellia they step down into the garden and stand there, clear of the boards' edge
        x=keepsCompany?(id==='bro'?684:562):(id==='bro'?640:612);
        y=id==='bro'?384:392;
      }
      if (scene==='study' && !autonomous && pose==='read' && i===0) pose='write';
      if (scene==='veranda' && !autonomous && state.pose==='hug') x+=i===0?-19:19;
      if (scene==='bedroom') y=373+i*4;
      const outdoor=scene==='pines'||scene==='stream'||scene==='kakei'||scene==='veranda'&&pose==='flowers';
      if (outdoor && ['sit','talk','turn','watch'].includes(pose)) pose=pose==='sit'?'stand':pose;
      let toward=id==='bro'?-1:1;
      if(scene==='stream'&&visible&&autonomous&&!shared&&actor.stoneVisit!=null&&actor.id==='listen'&&actor.stoneVisit===h.cursor){
        x=space.stone[0]-130;y=space.stone[1]+44;toward=1;pose='talk';
      }
      if (pose==='flowers'||(eaves&&pose==='watch')||(autonomous&&actor.id==='rain-listen'&&pose==='watch')) toward=1;
      if (outdoor && pose==='walk') {
        toward=1;
        x+=actor ? (actor.since%3)*15 : 0;
      }
      return {id,pose,visible,x,y,scale,toward,outdoor,token:actor?.since ?? state.pose};
    });
    const [cx,cy,scale]=space.cat;
    const cat=h?.garden?.cat;
    return {people,cat:{visible:autonomous?cat?.scene===scene:!browse&&!state.away?.cat,
      action:autonomous?cat?.action:'sleep',x:cx,y:cy,scale},shared};
  }

  // A short alternate seating arrangement on wet winter evenings. The inner
  // seat is the existing, browser-checked brother's cushion; the outer seat
  // is deliberately well clear of the fire and the other seated figure.
  // This is a projection only: no actor, cat, activity or save is modified.
  // .72: the outer 円座 sits further back (y 350) than the inner one (y 374).
  const hearthOuterSeat=Object.freeze([704,350,.72]);
  function hearthSideSeats(g,cast){
    if(g?.period!=='night'||!Number.isFinite(g.minutes)||g.minutes<1170||g.minutes>=1185||
       !['rain','snow'].includes(g.weather?.kind)||cast?.people?.length!==2)return null;
    const bro=cast.people.find(p=>p.id==='bro'),tada=cast.people.find(p=>p.id==='tada');
    if(![bro,tada].every(p=>p?.visible&&!p.company&&!p.outdoor&&
       ['sit','talk','turn'].includes(p.pose)))return null;
    // Keep the normal arrangement if a cat is active or seeking someone's
    // side. A sleeping cat at the original floor anchor stays untouched.
    const cat=cast.cat;
    if(cat?.visible&&(cat.action!=='sleep'||cat.x!==spaces.robata.cat[0]||cat.y!==spaces.robata.cat[1]))return null;
    if(bro.x!==spaces.robata.bro[0]||bro.y!==spaces.robata.bro[1]||
       tada.x!==spaces.robata.tada[0]||tada.y!==spaces.robata.tada[1])return null;
    return {tada:{x:hearthOuterSeat[0],y:hearthOuterSeat[1],scale:hearthOuterSeat[2],toward:-1}};
  }
  // Do not interpolate a seating change across the hot hearth.
  function hearthSeatCrossing(scene,old,p){
    return scene==='robata'&&p?.id==='tada'&&Number.isFinite(old?.x)&&Number.isFinite(p.x)&&
      (old.x<278&&p.x>522||old.x>522&&p.x<278);
  }

  // A one-off visual greeting when two independent walks actually overlap.
  // No event, invitation, movement of the anchors or memory is manufactured.
  function pathGreeting(scene,h,g,ms,people){
    if(scene!=='pines'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000), elapsed=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||elapsed<8000||elapsed>=24000)return null;
    const actors=['尊氏','直义'].map(w=>h.actors?.[w]);
    // Require independent starts this slot; accepted or pending invitations are not chance encounters.
    if(!actors.every(a=>a?.id==='pine-watch'&&a.scene===scene&&a.status==='active'&&
       a.intent==='rest'&&a.since===slot&&a.until>slot))return null;
    if(people?.length!==2||!people.every(p=>p.visible&&p.outdoor&&!p.company&&!p.amused&&
       p.pose==='walk'&&p.token===slot&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(!bro||!tada||bro.x-tada.x<100||bro.x-tada.x>210||Math.abs(bro.y-tada.y)>35)return null;
    // Alternate the initiator. Stand facing one another, nod in turn, then the
    // next render naturally restores the original walking poses and direction.
    const first=slot%2===0?'bro':'tada',second=first==='bro'?'tada':'bro';
    const bow=elapsed>=10000&&elapsed<14000?first:elapsed>=16000&&elapsed<20000?second:null;
    return {bro:{pose:'stand',toward:-1,bow:bow==='bro'},tada:{pose:'stand',toward:1,bow:bow==='tada'}};
  }

  // An independent walk can include a brief stop. Do not move the feet,
  // interrupt the other walker, or turn this observation into a saved event.
  function pathPause(scene,h,g,ms,people){
    if(scene!=='pines'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||elapsed<270000||elapsed>=282000||
       people?.length!==2)return null;
    const id=slot%2===0?'tada':'bro',who=id==='tada'?'直义':'尊氏';
    const a=h.actors?.[who],p=people.find(p=>p.id===id);
    if(a?.id!=='pine-watch'||a.scene!==scene||a.status!=='active'||
       a.intent!=='rest'||a.since!==slot||!(a.until>slot)||
       !p?.visible||!p.outdoor||p.company||p.amused||p.pose!=='walk'||
       p.token!==slot||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
    // Settle first, then incline the head without moving the feet or claiming a discovery.
    const pathLook=elapsed>=273000&&elapsed<280000?(id==='tada'?14:-10):0;
    return {[id]:{pose:'stand',...(pathLook?{pathLook}:{})}};
  }

  // An independent flower study can include a brief second look at the
  // plant. No movement, new discovery, sketch, or saved memory is implied.
  function flowerLook(scene,h,g,ms,people){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||elapsed<330000||elapsed>=338000)return null;
    const a=h.actors?.['直义'],p=people?.find(p=>p.id==='tada');
    if(a?.id!=='flowers'||a.scene!==scene||a.status!=='active'||
       a.intent!=='project'||a.since!==slot-1||!(a.until>slot)||
       !p?.visible||!p.outdoor||p.company||p.amused||p.pose!=='flowers'||
       p.token!==a.since||p.toward!==1||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
    return {tada:{pathLook:12}};
  }

  // Listening to rain is an independent rest, not a sighting or a social event.
  // A momentary change of head angle follows the existing indoor watch pose.
  function quietRainTilt(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||g?.weather?.kind!=='rain'||
       !['bro','tada'].includes(p?.id)||peer?.id!==(p.id==='bro'?'tada':'bro'))return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?460000:480000;
    const a=h?.actors?.[bro?'尊氏':'直义'],other=h?.actors?.[bro?'直义':'尊氏'];
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+7000||
       a?.id!=='rain-listen'||a.scene!==scene||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||a.until!==slot+1||
       other?.status!=='active'||!spaces[other.scene]||
       !Number.isSafeInteger(other.since)||other.since>slot||
       !Number.isSafeInteger(other.until)||other.until<=slot||
       !p.visible||p.outdoor||p.pose!=='watch'||p.token!==slot||p.toward!==1||
       ![p.x,p.y].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch].some(Boolean))return null;
    // Being in the same place need not mean sharing an activity.
    // Permit only a genuine, independent neighbouring rest, tea or garden look.
    if(other.scene===scene){
      if(peer.visible!==true||other.intent!=='rest'||!['rest','tea','look'].includes(other.id)||
         peer.pose!==activityPose(other.id,scene,g)||peer.token!==other.since||
         ![peer.x,peer.y].every(Number.isFinite)||
         [peer.company,peer.amused,peer.catWatch,peer.peerLook,peer.pathLook,peer.peek,
          peer.bow,peer.gassho,peer.gardenNod,peer.sleeveCare,peer.sketchView,peer.shootWatch].some(Boolean))return null;
    }else if(peer.visible!==false)return null;
    return {pathLook:bro?8:12};
  }

  // Quiet bird-watching is worthwhile even when the nesting site is empty.
  // A brief head tilt only; no claimed sighting, movement, or new memory.
  function quietBirdTilt(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),age=ms-slot*900000;
    const a=h?.actors?.['尊氏'],other=h?.actors?.['直义'];
    if(h?.cursor!==slot||h.invitation||age<410000||age>=417000||
       a?.id!=='birds'||a.scene!==scene||a.status!=='active'||a.intent!=='project'||
       a.since!==slot-1||!Number.isSafeInteger(a.until)||a.until<=slot||
       !['away','empty'].includes(a.observed)||h.garden?.bird?.stage!==a.observed||
       other?.status!=='active'||!other.scene||other.scene===scene||
       !Number.isSafeInteger(other.since)||other.since>slot||
       !Number.isSafeInteger(other.until)||other.until<=slot||
       peer?.id!=='tada'||peer.visible!==false||
       p?.id!=='bro'||!p.visible||p.outdoor||p.pose!=='watch'||p.token!==a.since||
       p.toward!==-1||![p.x,p.y].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch].some(Boolean))return null;
    return {pathLook:-8};
  }

  // A second look at the stream during Tadayoshi's real observation project.
  // Head only: no new discovery, physical contact, or change to either activity.
  function streamSecondLook(scene,h,g,ms,p){
    if(scene!=='stream'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000;
    // An unaccompanied rest by the stream has its own quiet listening beat.
    // No new observation is claimed; the stone conversation keeps priority.
    if(h?.cursor===slot&&!h.invitation&&elapsed>=510000&&elapsed<518000){
      const who=p?.id==='bro'?'尊氏':p?.id==='tada'?'直义':null;
      const a=h.actors?.[who],peer=h.actors?.[who==='尊氏'?'直义':'尊氏'];
      if(who&&a?.id==='listen'&&a.scene===scene&&a.status==='active'&&
         a.intent==='rest'&&a.since===slot&&a.until===slot+1&&a.stoneVisit!==slot&&
         peer?.status==='active'&&peer.scene&&peer.scene!==scene&&
         p.visible&&p.outdoor&&!p.company&&!p.amused&&p.pose==='watch'&&
         p.token===slot&&p.toward===(p.id==='bro'?-1:1)&&
         Number.isFinite(p.x)&&Number.isFinite(p.y)&&
         ![p.pathLook,p.catWatch,p.peerLook,p.peek,p.bow,p.gassho,p.gardenNod,p.sleeveCare].some(Boolean))
        return {pathLook:p.id==='bro'?8:12};
    }
    if(h?.cursor!==slot||h.invitation||elapsed<350000||elapsed>=358000)return null;
    const a=h.actors?.['直义'];
    if(a?.id!=='stream'||a.scene!==scene||a.status!=='active'||
       a.intent!=='project'||a.since!==slot-1||!(a.until>slot)||
       p?.id!=='tada'||!p.visible||!p.outdoor||p.company||p.amused||p.pose!=='watch'||
       p.token!==a.since||p.toward!==1||!Number.isFinite(p.x)||!Number.isFinite(p.y)||
       p.pathLook||p.catWatch||p.peerLook||p.peek||p.bow||p.gassho||p.gardenNod)return null;
    return {pathLook:12};
  }

  // While comparing stones, Takauji dips his gaze a little further.
  // This only changes the head rig; the project alone records a collected stone.
  function streamStoneCompare(scene,h,g,ms,p){
    if(scene!=='stream'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||elapsed<420000||elapsed>=428000)return null;
    const a=h.actors?.['尊氏'];
    if(a?.id!=='stones'||a.scene!==scene||a.status!=='active'||
       a.intent!=='project'||a.since!==slot-1||!(a.until>slot)||
       p?.id!=='bro'||!p.visible||!p.outdoor||p.company||p.amused||p.pose!=='gather'||
       p.token!==a.since||p.toward!==-1||!Number.isFinite(p.x)||!Number.isFinite(p.y)||
       p.pathLook||p.catWatch||p.peerLook||p.peek||p.bow||p.gassho||p.gardenNod)return null;
    return {pathLook:24};
  }

  // A guest may look toward the inviter during a genuinely accepted stream visit.
  // The later return glance is optional presentation, not a new shared memory.
  function sharedStreamGlance(scene,h,g,ms,p,peer){
    if(scene!=='stream'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000,r=h?.response;
    if(h?.cursor!==slot||h.invitation||r?.slot!==slot||r.accepted!==true||
       !['尊氏','直义'].includes(r.from)||!['尊氏','直义'].includes(r.to)||r.from===r.to)return null;
    const who=elapsed>=610000&&elapsed<616000?r.from:elapsed>=620000&&elapsed<626000?r.to:null;
    if(!who)return null;
    const id=who==='尊氏'?'bro':'tada',other=id==='bro'?'tada':'bro';
    if(p?.id!==id||peer?.id!==other)return null;
    const valid=(name,intent)=>{
      const a=h.actors?.[name];
      return a?.id==='listen'&&a.scene===scene&&a.status==='active'&&
        a.intent===intent&&a.since===slot-1&&a.until===slot+1;
    };
    if(!valid(r.from,'join')||!valid(r.to,'share'))return null;
    if(![p,peer].every(q=>q.visible&&q.outdoor&&q.pose==='watch'&&q.token===slot-1&&
       q.toward===(q.id==='bro'?-1:1)&&[q.x,q.y].every(Number.isFinite)&&
       ![q.company,q.amused,q.catWatch,q.peerLook,q.pathLook,q.peek,q.bow,q.gassho,q.gardenNod,q.sleeveCare].some(Boolean)))return null;
    const b=id==='bro'?p:peer,t=id==='bro'?peer:p;
    if(b.x-t.x<90||b.x-t.x>200||Math.abs(b.y-t.y)>30)return null;
    return {peerLook:Math.sign(peer.x-p.x)};
  }

  // Two independently chosen rests can briefly intersect, without an invitation
  // or a new memory. A glance is not evidence that the other person noticed.
  function independentStreamGlance(scene,h,g,ms,p,peer){
    if(scene!=='stream'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind)||
       !['bro','tada'].includes(p?.id)||peer?.id!==(p.id==='bro'?'tada':'bro'))return null;
    const slot=Math.floor(ms/900000),age=ms-slot*900000;
    // Alternate who looks first between slots; neither actor is obliged to respond.
    const first=slot%2===0?'tada':'bro',start=p.id===first?540000:550000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+6000)return null;
    if(!['尊氏','直义'].every(who=>{
      const a=h.actors?.[who];
      return a?.id==='listen'&&a.scene===scene&&a.status==='active'&&
        a.intent==='rest'&&a.since===slot&&a.until===slot+1&&a.stoneVisit!==slot;
    }))return null;
    if(![p,peer].every(q=>q.visible&&q.outdoor&&q.pose==='watch'&&q.token===slot&&
       q.toward===(q.id==='bro'?-1:1)&&[q.x,q.y].every(Number.isFinite)&&
       ![q.company,q.amused,q.catWatch,q.peerLook,q.pathLook,q.peek,q.bow,q.gassho,
        q.gardenNod,q.sleeveCare,q.sketchView,q.shootWatch].some(Boolean)))return null;
    const b=p.id==='bro'?p:peer,t=p.id==='tada'?p:peer;
    if(b.x-t.x<90||b.x-t.x>200||Math.abs(b.y-t.y)>30)return null;
    return {peerLook:Math.sign(peer.x-p.x)};
  }

  // Two-height pail gesture during an actual water outing. No inventory or ritual state.
  function akaBucket(scene,h,g,ms,p){
    if(scene!=='kakei'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind)||
       !['bro','tada'].includes(p?.id))return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?120000:150000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+18000)return null;
    const a=h.actors?.[bro?'尊氏':'直义'];
    if(a?.id!=='aka'||a.scene!==scene||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||a.until!==slot+1||!p.visible||!p.outdoor||p.pose!=='stand'||
       p.token!==slot||p.toward!==(bro?-1:1)||
       ![p.x,p.y,p.scale].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch].some(Boolean))return null;
    return age>=start+6000&&age<start+12000?'raised':'low';
  }

  // A quiet look at the water after putting the pail down. No observation is
  // stored and no extra visit, ritual, or shared activity is manufactured.
  function akaWaterLook(scene,h,g,ms,p,peer){
    if(scene!=='kakei'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind)||
       !['bro','tada'].includes(p?.id))return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?390000:450000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+8000)return null;
    const a=h.actors?.[bro?'尊氏':'直义'],b=h.actors?.[bro?'直义':'尊氏'];
    if(a?.id!=='aka'||a.scene!==scene||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||a.until!==slot+1||
       b?.status!=='active'||!spaces[b.scene]||b.scene===scene||
       !Number.isSafeInteger(b.since)||b.since>slot||!Number.isSafeInteger(b.until)||b.until<=slot||
       peer?.id!==(bro?'tada':'bro')||peer.visible!==false||
       !p.visible||!p.outdoor||p.pose!=='stand'||p.token!==slot||p.toward!==(bro?-1:1)||
       ![p.x,p.y,p.scale].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch,p.akaBucket].some(Boolean))return null;
    return {pathLook:bro?10:14};
  }

  // A tea drinker notices a genuinely awake cat without putting down the bowl.
  // A fresh stretch can also draw a brief glance, then an unforced smile.
  // Each observer has a separate brief window; no cat or actor state is changed.
  function teaCatGlance(scene,h,g,ms,p,cat){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['bro','tada'].includes(p?.id))return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?300000:330000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+7000)return null;
    const a=h.actors?.[bro?'尊氏':'直义'],live=h.garden?.cat;
    const stretching=live?.action==='stretch'&&live.changed===slot;
    // A cat may play for its own pleasure; only a fresh pounce draws this gaze.
    const playing=live?.action==='pounce'&&live.changed===slot;
    if(a?.id!=='tea'||a.scene!==scene||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||!Number.isSafeInteger(a.until)||a.until<=slot||
       live?.scene!==scene||!cat?.visible||cat.action!==live.action||
       !(live.action==='watch'||stretching||playing)||
       !p.visible||p.outdoor||p.pose!=='tea'||p.token!==a.since||p.toward!==(bro?-1:1)||
       ![p.x,p.y,cat.x,cat.y].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch].some(Boolean))return null;
    const distance=(cat.x-p.x)*p.toward;
    if(distance<30||distance>110||Math.abs(cat.y-p.y)>35)return null;
    // The last three seconds of the fresh stretch cue soften into a smile.
    // The tea pose, actual cat action and both actors' activities remain intact.
    return stretching&&age>=start+4000?{amused:true}:{catWatch:true};
  }

  // Independent tea gestures: Tadayoshi studies his bowl; Takauji lifts his
  // gaze briefly at a different time. Pure projection, no saved event.
  function teaBowlLook(scene,h,g,ms,p){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period))return null;
    const slot=Math.floor(ms/900000),elapsed=ms-slot*900000;
    const bro=p?.id==='bro';
    if(!bro&&p?.id!=='tada')return null;
    const start=bro?180000:90000,end=bro?188000:98000;
    if(h?.cursor!==slot||h.invitation||elapsed<start||elapsed>=end)return null;
    const a=h.actors?.[bro?'尊氏':'直义'];
    if(a?.id!=='tea'||a.scene!==scene||a.status!=='active'||
       a.intent!=='rest'||a.since!==slot||!(a.until>slot)||
       !p.visible||p.outdoor||p.company||p.amused||p.pose!=='tea'||
       p.token!==a.since||p.toward!==(bro?-1:1)||p.catWatch||p.peerLook||p.sleeveCare||
       p.peek||p.bow||p.gassho||p.pathLook||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
    return {pathLook:bro?-6:8};
  }

  // The final moments of an independent tea break need not predict the next activity.
  // Lift the gaze from the bowl before the slot ends; no cup, memory or actor changes.
  function teaClosingLook(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['bro','tada'].includes(p?.id)||peer?.id!==(p.id==='bro'?'tada':'bro')||
       typeof peer.visible!=='boolean')return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?876000:884000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+6000)return null;
    const a=h.actors?.[bro?'尊氏':'直义'],b=h.actors?.[bro?'直义':'尊氏'];
    if(a?.id!=='tea'||a.scene!==scene||a.status!=='active'||a.intent!=='rest'||
       a.since!==slot||a.until!==slot+1||
       b?.status!=='active'||!spaces[b.scene]||
       !Number.isSafeInteger(b.since)||b.since>slot||!Number.isSafeInteger(b.until)||b.until<=slot||
       !p.visible||p.outdoor||p.pose!=='tea'||p.token!==slot||p.toward!==(bro?-1:1)||
       ![p.x,p.y].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.pathLook,p.peek,p.bow,p.gassho,
        p.gardenNod,p.sleeveCare,p.sketchView,p.shootWatch].some(Boolean))return null;
    if(!peer.visible)return b.scene!==scene?{pathLook:bro?-9:-6}:null;
    // A tea break may end with a glance toward a real, independently seated brother.
    // No invitation, cup transfer, reciprocal response or next activity is implied.
    if(b.scene!==scene||b.intent!=='rest'||!['rest','tea'].includes(b.id)||
       peer.pose!==activities[b.id]||peer.outdoor||peer.token!==b.since||
       peer.toward!==(bro?1:-1)||![peer.x,peer.y].every(Number.isFinite)||
       [peer.company,peer.amused,peer.catWatch,peer.peerLook,peer.pathLook,peer.peek,
        peer.bow,peer.gassho,peer.gardenNod,peer.sleeveCare,peer.sketchView,peer.shootWatch].some(Boolean)||
       (peer.x-p.x)*p.toward<90||(peer.x-p.x)*p.toward>200||
       Math.abs(peer.y-p.y)>30)return null;
    return {peerLook:p.toward};
  }

  // A seated person can straighten his own cuff even when nobody is watching.
  // Pure display projection: no activity, memory, position or shared event changes.
  function soloVerandaCuff(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['bro','tada'].includes(p?.id)||!peer||peer.id!==(p.id==='bro'?'tada':'bro')||
       typeof peer.visible!=='boolean')return false;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    // Two people independently at rest need not sit motionless in company.
    // A neighbour may be drinking tea; only the seated non-drinker adjusts his own cuff.
    if(peer.visible){
      const start=bro?450000:540000;
      if(h?.cursor!==slot||h.invitation||slot%3!==(bro?0:1)||age<start||age>=start+8000)return false;
      const valid=(q,neighbour=false)=>{
        const a=h.actors?.[q.id==='bro'?'尊氏':'直义'];
        const activity=a?.id;
        return (activity==='rest'||neighbour&&activity==='tea')&&a.intent==='rest'&&a.status==='active'&&a.scene===scene&&
          Number.isSafeInteger(a.since)&&a.since<=slot&&Number.isSafeInteger(a.until)&&a.until>slot&&
          q.visible&&!q.outdoor&&q.pose===activities[activity]&&q.token===a.since&&q.toward===(q.id==='bro'?-1:1)&&
          [q.x,q.y].every(Number.isFinite)&&
          ![q.company,q.amused,q.catWatch,q.peerLook,q.sleeveCare,q.peek,q.bow,q.gassho,
            q.pathLook,q.gardenNod,q.sketchView,q.shootWatch].some(Boolean);
      };
      return valid(p)&&valid(peer,true)&&Math.abs(p.x-peer.x)>=90&&Math.abs(p.y-peer.y)<=30;
    }
    const start=bro?420000:510000;
    if(h?.cursor!==slot||h.invitation||slot%3!==(bro?0:1)||age<start||age>=start+8000)return false;
    const a=h.actors?.[bro?'尊氏':'直义'],b=h.actors?.[bro?'直义':'尊氏'];
    if(a?.id!=='rest'||a.intent!=='rest'||a.status!=='active'||a.scene!==scene||
       a.since!==slot||!Number.isSafeInteger(a.until)||a.until<=slot||
       b?.status!=='active'||!spaces[b.scene]||b.scene===scene||
       !Number.isSafeInteger(b.since)||b.since>slot||!Number.isSafeInteger(b.until)||b.until<=slot||
       !p.visible||p.outdoor||p.pose!=='sit'||p.token!==a.since||p.toward!==(bro?-1:1)||
       ![p.x,p.y].every(Number.isFinite))return false;
    return ![p.company,p.amused,p.catWatch,p.peerLook,p.sleeveCare,p.peek,p.bow,p.gassho,
      p.pathLook,p.gardenNod,p.sketchView,p.shootWatch].some(Boolean);
  }

  // A quiet gaze during an independent veranda rest, even without company.
  // Pure projection; it does not claim that a particular object was seen.
  function soloRestTilt(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['bro','tada'].includes(p?.id)||peer?.id!==(p.id==='bro'?'tada':'bro')||
       peer.visible!==false)return null;
    const bro=p.id==='bro',slot=Math.floor(ms/900000),age=ms-slot*900000;
    const start=bro?580000:620000;
    if(h?.cursor!==slot||h.invitation||slot%3!==(bro?1:2)||age<start||age>=start+8000)return null;
    const a=h.actors?.[bro?'尊氏':'直义'],b=h.actors?.[bro?'直义':'尊氏'];
    if(a?.id!=='rest'||a.intent!=='rest'||a.status!=='active'||a.scene!==scene||
       !Number.isSafeInteger(a.since)||a.since>slot||!Number.isSafeInteger(a.until)||a.until<=slot||
       b?.status!=='active'||!spaces[b.scene]||b.scene===scene||
       !Number.isSafeInteger(b.since)||b.since>slot||!Number.isSafeInteger(b.until)||b.until<=slot||
       !p.visible||p.outdoor||p.pose!=='sit'||p.token!==a.since||p.toward!==(bro?-1:1)||
       ![p.x,p.y].every(Number.isFinite)||
       [p.company,p.amused,p.catWatch,p.peerLook,p.sleeveCare,p.peek,p.bow,p.gassho,
        p.pathLook,p.gardenNod,p.sketchView,p.shootWatch].some(Boolean))return null;
    return {pathLook:bro?-6:8};
  }

  // Even when resting together, each person may quietly change his own gaze.
  // No claim that the other noticed; no activity or memory is written.
  function sharedRestTilt(scene,h,g,ms,p,peer){
    if(scene!=='veranda'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period))return null;
    // An independently resting person can notice the other one's tea.
    // Head-only glance, not an invitation, a drink, or a shared memory.
    const mixedSlot=Math.floor(ms/900000),mixedAge=ms-mixedSlot*900000;
    const mixedStart=p?.id==='bro'?760000:780000;
    if(mixedAge>=mixedStart&&mixedAge<mixedStart+6000){
      if(h?.cursor!==mixedSlot||h.invitation||!['bro','tada'].includes(p?.id)||
         peer?.id!==(p.id==='bro'?'tada':'bro'))return null;
      const validMixed=(q,activity,pose)=>{
        const a=h.actors?.[q.id==='bro'?'尊氏':'直义'];
        return a?.id===activity&&a.scene===scene&&a.status==='active'&&a.intent==='rest'&&
          Number.isSafeInteger(a.since)&&a.since<=mixedSlot&&
          Number.isSafeInteger(a.until)&&a.until>mixedSlot&&q.visible&&!q.outdoor&&
          q.pose===pose&&q.token===a.since&&q.toward===(q.id==='bro'?-1:1)&&
          [q.x,q.y].every(Number.isFinite)&&
          ![q.company,q.amused,q.catWatch,q.peerLook,q.pathLook,q.peek,q.bow,q.gassho,
            q.gardenNod,q.sleeveCare,q.sketchView,q.shootWatch].some(Boolean);
      };
      if(!validMixed(p,'rest','sit')||!validMixed(peer,'tea','tea')||
         Math.abs(peer.x-p.x)<90||Math.abs(peer.x-p.x)>200||
         Math.abs(peer.y-p.y)>30||Math.sign(peer.x-p.x)!==p.toward)return null;
      return {peerLook:Math.sign(peer.x-p.x)};
    }
    const slot=Math.floor(ms/900000),age=ms-slot*900000,id=slot%2?'tada':'bro';
    const start=id==='bro'?670000:700000;
    if(h?.cursor!==slot||h.invitation||age<start||age>=start+8000||
       p?.id!==id||peer?.id!==(id==='bro'?'tada':'bro'))return null;
    const valid=q=>{
      const a=h.actors?.[q.id==='bro'?'尊氏':'直义'];
      return a?.id==='rest'&&a.scene===scene&&a.status==='active'&&a.intent==='rest'&&
        Number.isSafeInteger(a.since)&&a.since<=slot&&Number.isSafeInteger(a.until)&&a.until>slot&&
        q.visible&&!q.outdoor&&q.pose==='sit'&&q.token===a.since&&q.toward===(q.id==='bro'?-1:1)&&
        [q.x,q.y].every(Number.isFinite)&&
        ![q.company,q.amused,q.catWatch,q.peerLook,q.pathLook,q.peek,q.bow,q.gassho,q.gardenNod,
          q.sleeveCare,q.sketchView,q.shootWatch].some(Boolean);
    };
    if(![p,peer].every(valid))return null;
    return {pathLook:id==='bro'?-6:8};
  }

  // Close an accepted shared walk without predicting the next activity.
  // This is presentation only: the scheduler remains free to keep them together.
  function pathFarewell(scene,h,g,ms,people){
    if(scene!=='pines'||!Number.isSafeInteger(ms)||ms<0||
       !['morning','noon','afternoon'].includes(g?.period)||
       !['clear','cloudy'].includes(g?.weather?.kind))return null;
    const slot=Math.floor(ms/900000), elapsed=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||elapsed<880000||elapsed>=896000)return null;
    const response=h.response;
    if(response?.accepted!==true||response.slot!==slot||
       !['尊氏','直义'].includes(response.from)||!['尊氏','直义'].includes(response.to)||
       response.from===response.to)return null;
    const valid=(who,intent)=>{
      const a=h.actors?.[who];
      return a?.id==='pine-watch'&&a.scene===scene&&a.status==='active'&&
        a.intent===intent&&a.since===slot-1&&a.until===slot+1;
    };
    if(!valid(response.to,'share')||!valid(response.from,'join'))return null;
    if(people?.length!==2||!people.every(p=>p.visible&&p.outdoor&&!p.company&&!p.amused&&
       p.pose==='walk'&&p.token===slot-1&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(!bro||!tada||bro.x-tada.x<100||bro.x-tada.x>210||Math.abs(bro.y-tada.y)>35)return null;
    // The guest acknowledges the walk first; the inviter returns the nod.
    const first=response.from==='尊氏'?'bro':'tada',second=first==='bro'?'tada':'bro';
    const bow=elapsed>=882000&&elapsed<886000?first:elapsed>=888000&&elapsed<892000?second:null;
    return {bro:{pose:'stand',toward:-1,bow:bow==='bro'},tada:{pose:'stand',toward:1,bow:bow==='tada'}};
  }

  function crop(rect){
    const [x,y,w,h]=rect;
    const width=Math.min(800,Math.max(230,w*1.75,h*1.75*16/9));
    const height=width*9/16;
    const clamp=(value,max)=>Math.max(0,Math.min(max,value));
    return [clamp(x+w/2-width/2,800-width),clamp(y+h/2-height/2,450-height),width,height].map(Math.round);
  }
  // A live shared observation is a visual cue, never a replay of the day's memory.
  function shootCue(scene,h,g,caption,people){
    if(scene!=='veranda'||!caption||h?.garden?.plant?.stage!=='shoot'||
      !['morning','noon','afternoon'].includes(g?.period)||!['clear','cloudy'].includes(g?.weather?.kind))return false;
    const bro=h.actors?.['尊氏'],tada=h.actors?.['直义'];
    if(bro?.status!=='active'||bro.scene!==scene||!['rest','look'].includes(bro.id)||
      tada?.status!=='active'||tada.scene!==scene||tada.id!=='flowers')return false;
    if(people?.length!==2||!people.every(p=>p.visible&&!p.company))return false;
    if(!people.some(p=>p.id==='bro'&&['sit','flowers'].includes(p.pose))||
      !people.some(p=>p.id==='tada'&&p.pose==='flowers'))return false;
    return !!h.recent?.some(e=>e.id==='shoot-guess'&&e.date===g.date&&e.text===caption);
  }
  // A short present-time glimpse of a real accepted offer, never the declined or private sketch.
  function sketchEvent(scene,h,g,ms,people,liveSubject=null){
    if(scene!=='veranda'||!Number.isFinite(ms)||!['morning','noon','afternoon'].includes(g?.period)||
      !['clear','cloudy'].includes(g?.weather?.kind))return false;
    const slot=Math.floor(ms/900000);
    if(h?.cursor!==slot||(!liveSubject&&ms-slot*900000>=45000))return false;
    const b=h.actors?.['尊氏'],t=h.actors?.['直义'];
    const seated=a=>a?.status==='active'&&a.scene===scene&&a.intent!=='routine';
    if(!seated(b)||!seated(t)||!['rest','birds'].includes(b.id)||t.id!=='rest')return false;
    if(people?.length!==2||!people.every(p=>p.visible&&!p.company&&!p.outdoor&&!p.amused&&
       ['sit','watch'].includes(p.pose)&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return false;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(!bro||!tada||bro.x-tada.x<90||bro.x-tada.x>200||Math.abs(bro.y-tada.y)>25)return false;
    return h.recent?.findLast(e=>e.id==='plant-sketch-seen'&&e.fact==='plant-sketch-view'&&
      e.source==='simulation'&&e.slot===slot&&e.date===g.date&&e.scene===scene&&
      e.participants?.length===2&&['尊氏','直义'].every(w=>e.participants.includes(w))&&
      (!liveSubject||(Object.hasOwn(inkMotifs,liveSubject)&&e.sketchSubject===liveSubject)));
  }
  // Head-only acknowledgment of the present desk stone. No reaching or movement.
  function roundStoneGlance(scene,h,people,live){
    if(!live||scene!=='study'||h?.depth?.items?.stone?.place!==scene||
       h.depth.items.stone.position==='floor'||people?.length!==2)return false;
    const b=people.find(p=>p.id==='bro'),t=people.find(p=>p.id==='tada');
    if(![b,t].every(p=>p?.visible&&!p.company&&!p.outdoor&&!p.amused&&
       !p.peek&&!p.bow&&!p.gassho&&[p.x,p.y].every(Number.isFinite)))return false;
    return b.pose==='paint'&&['read','write'].includes(t.pose)&&b.toward===-1&&t.toward===1&&
      b.x-t.x>=90&&b.x-t.x<=220&&Math.abs(b.y-t.y)<=30;
  }
  // Only the witnessed accepted hat offer can raise this sheet in the study.
  function hatSketchCue(scene,people,live){
    if(!live||scene!=='study'||people?.length!==2)return false;
    const b=people.find(p=>p.id==='bro'),t=people.find(p=>p.id==='tada');
    if(![b,t].every(p=>p?.visible&&!p.company&&!p.outdoor&&!p.amused&&
       !p.peek&&!p.bow&&!p.gassho&&[p.x,p.y].every(Number.isFinite)))return false;
    return b.pose==='paint'&&t.pose==='read'&&b.toward===-1&&t.toward===1&&
      b.x-t.x>=90&&b.x-t.x<=220&&Math.abs(b.y-t.y)<=30;
  }
  function sketchCue(...args){return !!sketchEvent(...args)}
  // The displayed subject belongs to the accepted drawing, never today's plant.
  // Old accepted events have no subject: keep the original generic ink motif.
  const inkMotifs=Object.freeze({
    shoot:'M-13 9Q0 6 13 9M0 8Q-1 2 1-6M0 1Q-10-6-8-3Q-5 1 0 1M1-3Q9-9 10-6Q6-2 1-3',
    leaf:'M-12 9Q-1 3 9-9M-5 5Q-15-4-13-5Q-6-4-5 5M1 0Q-5-10-2-9Q3-7 1 0M3-2Q14-7 13-3Q9 0 3-2M-11-3L-5 5M4-2L11-4',
    flower:'M-5 9Q-3 3 0-2M-3 5Q-14-2-12 3Q-8 7-3 5M0-2C-9-2-9-9-3-7C-2-13 4-12 5-7C12-8 14-2 7 1C5 8-2 7 0-2ZM1-3l4 1m-3 1l2-3',
    fruit:'M-12 9Q-1 1 11-9M1 0Q6 0 7 2M7 2C1 1 0 8 6 9C12 10 14 3 7 2ZM6 2l2 1 2-2M-3 4Q-15-3-12-4Q-5-3-3 4M5-4Q15-10 13-6Q10-2 5-4',
    dormant:'M-13 9Q-2 3 11-9M-4 4L-8-6M3-2L13 1M-8-6Q-15-11-13-7Q-11-3-8-6M10 0Q15-3 15 0Q14 4 10 0'
  });
  function sketchSubject(...args){
    const subject=sketchEvent(...args)?.sketchSubject;
    return typeof subject==='string'&&Object.hasOwn(inkMotifs,subject)?subject:'';
  }
  function sketchInk(subject){
    // Two eboshi, one straight and one leaning. Not a botanical subject.
    if(subject==='hat-pair')return 'M-15 7Q-16 1-13-4L-12-9L-7-8L-6-2Q-4 2-4 7ZM-15 4Q-9 2-4 4M2 7Q0 1 5-3L9-9L13-6L10 0Q15 3 15 7ZM2 4Q8 2 15 4';
    return typeof subject==='string'&&Object.hasOwn(inkMotifs,subject)?inkMotifs[subject]:
      'M0 9Q-3 0 2-7M0 3Q-13-7-12-2Q-9 3 0 3M1-1Q13-11 13-5Q11 0 1-1';
  }
  // Inspect the displayed cat, not an inferred sound, object or intention.
  // No clock, random draw, interaction or save mutation is involved.
  function catInspectionNote(cat){
    if(!cat?.visible)return '这会儿猫不在眼前。';
    switch(cat.pose){
      case 'sleep':
        if(cat.catNapShape==='scale(.92 1)')return '猫蜷成一团，仍睡得安稳。';
        if(cat.catNapShape==='scale(1.04 .91)')return '猫睡得舒展，身子伏得低低的。';
        return cat.scene==='robata'?'猫在炉旁睡着，尾巴拢在身边。':'猫把尾巴拢在身旁，正睡得安稳。';
      case 'watch':return cat.catWatchEar?'猫伏着，一只耳朵微微转了转。':'猫伏着，静静望着前方。';
      case 'stretch':return '猫把前爪往前伸了伸。';
      case 'pounce':return '猫身子压低，微微向前倾。';
      case 'near':return cat.catWatchEar?'猫坐着，一只耳朵微微转了转。':'猫在这里坐着，尚未起身。';
      case 'paw':return '猫自己伸出前爪，拨了拨身边的空气。';
      default:return '白底黑褐斑的猫系着红首綱。';
    }
  }

  // Claude 2026-12-31: drawings on the sheet Takauji raises in the study (paint-show), in sheet
  // coordinates (46 × 34, centre 0 0), shared by the 絵巻 rig (presentation.js) and 団子 (dango.js).
  // hand: Jizo's left hand, palm up and fingers lightly curled, holding the 宝珠 (wish-granting jewel).
  const studySheets={hand:'M1 -13Q6 -8 6 -4Q6 1 1 1Q-4 1 -4 -4Q-4 -8 1 -13ZM-1 -7q2 -2 3 1M-9 -2Q-12 -5 -8 -7M-9 -2Q-6 2 1 2Q8 2 12 -2M12 -2Q15 -5 12 -7M12 1Q16 -1 15 -4M11 4Q15 3 15 0M-9 -2Q-10 4 -4 7Q4 9 11 4M-3 7L-5 15M7 6L9 15M-12 16Q2 12 15 16'};
  root.SanjoStudySheets=studySheets;
  const api={studySheets,hearthOuterSeat,hearthSideSeats,hearthSeatCrossing,catInspectionNote,spaces,objectSites,labels,poses,layout,pathGreeting,pathFarewell,pathPause,flowerLook,quietRainTilt,quietBirdTilt,streamSecondLook,streamStoneCompare,sharedStreamGlance,independentStreamGlance,akaBucket,akaWaterLook,teaCatGlance,teaBowlLook,teaClosingLook,soloVerandaCuff,soloRestTilt,sharedRestTilt,crop,shootCue,roundStoneGlance,hatSketchCue,sketchCue,sketchSubject,sketchInk};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SanjoStageModel=api;
})(globalThis);
