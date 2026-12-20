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
    // 炉端 (Claude): the two sit either side of the sunken hearth (assets/robata.svg), the cat by the warm ash
    robata:{name:'炉端',bro:[574,374,.75],tada:[228,376,.75],cat:[632,412,.58]},
    // 小佛堂 (Claude): the two kneel on the round 円座 either side of the incense table, facing the 厨子 (assets/shrine.svg)
    shrine:{name:'小佛堂',bro:[574,374,.75],tada:[228,376,.75],cat:[690,412,.58]}
  };
  const activities={
    breakfast:'eat',supper:'eat',nap:'doze',airing:'air',
    reading:'read',sutra:'write',jizo:'paint',flowers:'flowers',birds:'watch',stones:'gather',
    stream:'watch',listen:'watch',look:'flowers',tea:'tea',rest:'sit','pine-watch':'walk',hearth:'sit',incense:'sit'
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

  function layout(scene,state,{browse=false,speaker=null,cue=null}={}){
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
      let pose=autonomous?(activities[actor.id]||'sit'):(poseMap[state.pose]||'sit');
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
      const outdoor=scene==='pines'||scene==='stream'||scene==='veranda'&&pose==='flowers';
      if (outdoor && ['sit','talk','turn','watch'].includes(pose)) pose=pose==='sit'?'stand':pose;
      let toward=id==='bro'?-1:1;
      if(scene==='stream'&&visible&&autonomous&&!shared&&actor.stoneVisit!=null&&actor.id==='listen'&&actor.stoneVisit===h.cursor){
        x=space.stone[0]-130;y=space.stone[1]+44;toward=1;pose='talk';
      }
      if (pose==='flowers') toward=1;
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
  function sketchCue(scene,h,g,ms,people){
    if(scene!=='veranda'||!Number.isFinite(ms)||!['morning','noon','afternoon'].includes(g?.period)||
      !['clear','cloudy'].includes(g?.weather?.kind))return false;
    const slot=Math.floor(ms/900000);
    if(h?.cursor!==slot||ms-slot*900000>=45000)return false;
    const b=h.actors?.['尊氏'],t=h.actors?.['直义'];
    const seated=a=>a?.status==='active'&&a.scene===scene&&a.intent!=='routine';
    if(!seated(b)||!seated(t)||!['rest','birds'].includes(b.id)||t.id!=='rest')return false;
    if(people?.length!==2||!people.every(p=>p.visible&&!p.company&&!p.outdoor&&!p.amused&&
       ['sit','watch'].includes(p.pose)&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return false;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(!bro||!tada||bro.x-tada.x<90||bro.x-tada.x>200||Math.abs(bro.y-tada.y)>25)return false;
    return !!h.recent?.some(e=>e.id==='plant-sketch-seen'&&e.fact==='plant-sketch-view'&&
      e.source==='simulation'&&e.slot===slot&&e.date===g.date&&e.scene===scene&&
      e.participants?.length===2&&['尊氏','直义'].every(w=>e.participants.includes(w)));
  }
  const api={spaces,objectSites,labels,poses,layout,crop,shootCue,sketchCue};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SanjoStageModel=api;
})(globalThis);
