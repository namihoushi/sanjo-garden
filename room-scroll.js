// Original small-scale interior paintings. Coordinates are relative to the
// 800 x 450 scene print. Never move the lamps, sleepers, actors or camera here.
(function(root){
  'use strict';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const use=(id,x,y,s=1)=>`<use href="#rs-${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
  const band=(x,y,w,h=10)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#rs-brocade)" stroke="#523d2e"/>`;
  // 季節の供花 (Claude, 2026-12-30): the two vases before the 地蔵 used to hold the same pale 菊 all year. They now hold
  // what a mountain hermitage would cut in that season: 椿 in winter (12/1–3/10, glossy dark leaves), 山吹 in spring
  // (3/11–5/31, arching sprays), 桔梗 in summer (6/1–9/8, with one balloon bud), and from 重陽 (9/9) to the end of
  // November the 菊 that was always there (rs-vase, unchanged). Same vases, same places; the red 幡 keep their pattern.
  const KUGE=[
    ['tsubaki','#24483a','#3b4a2c','M0 0Q6-30-16-52M0 0Q-2-28 22-41M1-12Q5-40 4-58'],
    ['yamabuki','#6f9a4a','#5c6b35','M0 0Q-6-30-26-46Q-31-50-34-44M0 0Q4-26 26-40Q31-44 34-38M1-10Q3-40-2-60'],
    ['kikyo','#55794c','#4a6539','M0 0Q4-36-12-56M0 0Q-1-30 18-46M1-12Q4-44 4-62']];
  const KUGE_LEAF={
    tsubaki:'M-2-20Q-20-20-22-34Q-8-34-2-20M3-22Q15-36 28-28Q19-17 3-22M-5-38Q-24-36-26-46Q-12-50-5-38M5-38Q14-55 21-50Q22-40 5-38',
    yamabuki:'M-8-24q-9-1-12-8q9 0 12 8M-18-36q-8 0-11-7q8 0 11 7M10-24q8-2 10-9q-8 1-10 9M20-33q8-1 10-8q-8 1-10 8M1-34q-6-6-4-13q5 6 4 13',
    kikyo:'M-3-20q-10-2-12-10q9 1 12 10M4-24q9-4 10-12q-8 3-10 12M-7-40q-9-1-11-8q8 1 11 8M8-36q8-4 8-11q-7 3-8 11'};
  const KUGE_AT={
    tsubaki:[[-16,-53,1],[22,-41,.9],[4,-59,.75]],
    yamabuki:[[-34,-45,.8],[-26,-47,.9],[34,-39,.8],[26,-41,.9],[-2,-61,.85],[3,-52,.7]],
    kikyo:[[-12,-57,1],[18,-47,.95],[4,-63,.85]]};
  function kuge(date){
    const t=md(date);
    if(!t)return '';
    if(t>=1201||t<311)return 'tsubaki';
    if(t<601)return 'yamabuki';
    if(t<909)return 'kikyo';
    return '';
  }
  // 衣更え (Claude, 2026-12-30): the 小袖 on the 寝所's 衣桁 used to be the same lined 袷 all year. It now follows the
  // 武家 rule as 『貞丈雑記』 records it, by the 旧暦 (garden().lunar, like 端午 and 重陽 in festivals.js): 4/1–5/4 and
  // 9/1–9/8 袷 (the old drawing, unchanged), 5/5–8月末 帷子 (unlined 麻: pale, a little see-through, 浅葱 water lines),
  // 9/9–3月末 綿入 (the same 小袖 padded, with the round 袘 of its red lining at hem and sleeve ends). A 閏月 counts as
  // the month it follows. Same rod, same place; only the cloth changes.
  function koromo(l){
    if(!l||!l.month)return '';
    const t=l.month*100+(l.leap?40:0)+l.day;
    if(t>=505&&t<901)return 'katabira';
    if((t>=401&&t<505)||(t>=901&&t<909))return '';
    return 'wata';
  }
  const KOSODE='M665 112H749L752 166Q747 176 729 170L731 226Q706 233 682 226L687 170Q660 174 664 159Z',
    EMON='M687 114l23 40 17-40m-43 102q24 5 45 0M710 154l-13 65m-4-77-6 27m40-30 2 31M667 119v42m79-42v46';
  function koromoArt(k){
    const rod='<path d="M658 113h103v4H658zM707 38v78h3V38" fill="#735237"/>';
    if(k==='katabira')return rod+
      `<path d="${KOSODE}" fill="#e3e1cc" fill-opacity=".86" stroke="#8c8d76" stroke-width="1.6"/>`+
      `<path d="${KOSODE}" fill="url(#rs-asa)" stroke="none"/>`+
      '<path d="M690 200q7-4 13 0t13 0t12 0M688 212q8-4 15 0t14 0t12 0M670 140q6-3 11 0t11 0M724 140q6-3 11 0t11 0" fill="none" stroke="#7fa59d" stroke-width="1.3" stroke-linecap="round"/>'+
      `<path d="${EMON}" stroke="#b8a77c" stroke-width="2" fill="none"/>`;
    const wata=k==='wata';
    return rod+`<path d="${KOSODE}" fill="#4b6262" stroke="#363e36" stroke-width="2"/>`+
      (wata?'<path d="M683 226Q706 232 730 226M665 160Q672 172 686 170M730 170Q745 174 751 167" fill="none" stroke="#8e3d2e" stroke-width="4.5" stroke-linecap="round"/>'+
        '<path d="M683 224Q706 230 730 224" fill="none" stroke="#363e36" stroke-width="1" opacity=".6"/>':'')+
      `<path d="${EMON}" stroke="#dabf84" stroke-width="3" fill="none"/>`;
  }
  const defs=`<defs>
    <pattern id="rs-brocade" width="20" height="10" patternUnits="userSpaceOnUse">
      <path fill="#253e3e" d="M0 0H20V10H0Z"/>
      <path fill="none" stroke="#c6a565" stroke-width=".8" d="M0 1H20M0 9H20M0 5l5-4 5 4-5 4ZM10 5l5-4 5 4-5 4Z"/>
      <circle cx="5" cy="5" r="1.6" fill="#e8cd92"/><circle cx="15" cy="5" r="1.6" fill="#b06342"/>
    </pattern>
    <linearGradient id="rs-silk" x2=".15" y2="1"><stop stop-color="#caac6a"/><stop offset=".46" stop-color="#efdb9f"/><stop offset="1" stop-color="#c5ac74"/></linearGradient>
    <linearGradient id="rs-jade" x2="0" y2="1"><stop stop-color="#27636a"/><stop offset=".53" stop-color="#448779"/><stop offset="1" stop-color="#93925c"/></linearGradient>
    <pattern id="rs-reed" width="14" height="5" patternUnits="userSpaceOnUse">
      <rect width="14" height="5" fill="#908249"/><path d="M0 1H14M0 3H14" stroke="#cbab6b"/><path d="M4 0V5" stroke="#474e39"/>
    </pattern>
    <pattern id="rs-asa" width="4" height="9" patternUnits="userSpaceOnUse">
      <path d="M1 0V9" stroke="#b7b59b" stroke-width=".6" opacity=".7"/><path d="M0 6H4" stroke="#c9c7ae" stroke-width=".4" opacity=".5"/>
    </pattern>
    <pattern id="rs-fleck" width="67" height="49" patternUnits="userSpaceOnUse">
      <path stroke="#fff1b6" stroke-width="1.6" d="M3 6h3m15 18h5m-14 9h2m32-21h1m9 25h4M32 30h1"/>
      <path stroke="#775231" opacity=".45" d="M11 44l7-1M47 25h3M20 9h4M34 39h6"/>
    </pattern>
    <g id="rs-spray">
      <path fill="#234f44" stroke="#233f39" d="M-31 1Q-30-5-23-4Q-22-11-14-8Q-10-15-3-11Q3-17 10-9Q19-12 21-6Q32-6 31 1Q19 7 10 4Q4 10-5 5Q-20 9-31 1Z"/>
      <path fill="#658259" d="M-26-2Q-23-7-15-5Q-9-13-2-8Q4-14 9-6Q19-10 25-2Q10-6 6 0Q-9-5-13-1Z"/>
      <path stroke="#baa764" stroke-width=".8" fill="none" d="M-22-3l5 5v-6m5 5 4-7m1-2 5 6 1-6m3 6 4-6m2 6 6 4v-6m3 6 5-5"/>
    </g>
    <g id="rs-pine">
      <path fill="#825638" stroke="#48362a" stroke-width="1.6" d="M-16 2Q-5-4-4-20L-17-51L-11-77L-22-103L-8-90L-6-114L-4-87L18-98L-6-80L-9-55Q5-74 38-71L13-66L-6-49L1-24L9-45L26-48L12-41L3-16L4-3L15 3L0 0Z"/>
      <path d="M-12-50l-20-10-16-20m20 20-10-4-20 3M2-25l-3 14M-11-56l3-17m-6 14 2-9" fill="none" stroke="#4d3b2b" stroke-width="2"/>
      ${use('spray',-47,-78,.74)}${use('spray',-55,-60,.58)}${use('spray',23,-97,.73)}${use('spray',-12,-111)}${use('spray',36,-72,1.12)}${use('spray',28,-48,.64)}
    </g>
    <g id="rs-flower">
      ${repeat(9,i=>`<ellipse transform="rotate(${40*i})" cy="-5" rx="2.4" ry="5" fill="#efe5c3" stroke="#966d42" stroke-width=".55"/>`)}
      <circle r="3" fill="#c48339"/>
    </g>
    <g id="rs-vase">
      <path stroke="#416040" stroke-width="2" fill="none" d="M0 0Q8-38-18-57M0 0Q-4-32 24-43M1-12Q6-43 4-61"/>
      <path fill="#426751" d="M1-14Q-21-16-24-37Q-10-36 1-14M2-18Q14-35 31-24Q19-14 2-18M-5-39Q-29-34-31-45Q-14-51-5-39M6-36Q17-56 21-52Q23-39 6-36"/>
      ${use('flower',-16,-55)}${use('flower',5,-61,.8)}${use('flower',25,-43,.9)}
      <path fill="#558580" stroke="#463f31" stroke-width="1.5" d="M-9-6H9L6 2C25 11 12 29 8 29H-8C-12 29-25 11-6 2Z"/>
      <path fill="none" stroke="#c6d2ad" stroke-width="2" d="M-6-3H6M-10 10Q-15 16-8 23M-9 26H9"/>
    </g>
    <g id="rs-tsubaki">
      ${repeat(5,i=>`<circle transform="rotate(${72*i})" cy="-3.6" r="3.9" fill="#b3302b" stroke="#6e2420" stroke-width=".55"/>`)}
      <circle r="2.3" fill="#f0dc8a" stroke="#c49a33" stroke-width=".6"/>
    </g>
    <g id="rs-yamabuki">
      ${repeat(5,i=>`<ellipse transform="rotate(${72*i})" cy="-3.4" rx="2.6" ry="3.4" fill="#e3ab1f" stroke="#a87014" stroke-width=".5"/>`)}
      <circle r="1.4" fill="#c27a12"/>
    </g>
    <g id="rs-kikyo">
      ${repeat(5,i=>`<path transform="rotate(${72*i})" d="M0 0L-2.7-3.6L0-7.4L2.7-3.6Z" fill="#6553a2" stroke="#3f3470" stroke-width=".55"/>`)}
      <path d="M0 0v-5.6M0 0l5.3-1.7M0 0l3.3 4.5M0 0l-3.3 4.5M0 0l-5.3-1.7" stroke="#c9c2e8" stroke-width=".5"/>
      <circle r="1.3" fill="#ece6f6"/>
    </g>
    ${KUGE.map(([k,leaf,stem,lines])=>`<g id="rs-vase-${k}">
      <path stroke="${stem}" stroke-width="2" fill="none" d="${lines}"/>
      <path fill="${leaf}" d="${KUGE_LEAF[k]}"/>
      ${KUGE_AT[k].map(([x,y,sc])=>use(k,x,y,sc)).join('')}${k==='kikyo'?'<ellipse cx="-4" cy="-47" rx="2.4" ry="3.6" fill="#7c6cb4" stroke="#3f3470" stroke-width=".5"/>':''}
      <path fill="#558580" stroke="#463f31" stroke-width="1.5" d="M-9-6H9L6 2C25 11 12 29 8 29H-8C-12 29-25 11-6 2Z"/>
      <path fill="none" stroke="#c6d2ad" stroke-width="2" d="M-6-3H6M-10 10Q-15 16-8 23M-9 26H9"/>
    </g>`).join('')}
  </defs>`;
  function blind(x,y,w,h){
    return `<g transform="translate(${x} ${y})"><path d="M0 0H${w}V${h}H0Z" fill="url(#rs-reed)" opacity=".9"/>
      ${band(0,h-10,w)}${[0,w-9].map(u=>`<rect x="${u}" width="9" height="${h}" fill="#334d42"/>`).join('')}
      ${[19,w-19].map(u=>`<path transform="translate(${u} ${h})" fill="#994930" stroke="#6e3b2d" d="M0-6q-7 7 0 10l-4 18h8L0 4q7-3 0-10Z"/>`).join('')}</g>`;
  }
  // 四季の屏風 (Claude, 2026-12-30): the 寝所's six-fold screen used to show the same moonlit pine hills all year. Like the
  // 四季絵 屏風 of the 絵巻 age it now turns with the 旧暦 season (garden().lunar, as for the 衣更え): 1–3月 山桜 on the
  // hills, 4–6月 the old green hills (unchanged), 7–9月 紅葉 and a line of 雁 under the moon, 10–12月 snow on the
  // peaks and on the pines. A 閏月 counts as the month it follows. Same frame, same folds, same moon.
  function byobu(l){
    const m=l&&l.month;
    if(!m)return '';
    return m<=3?'haru':m<=6?'':m<=9?'aki':'fuyu';
  }
  const puff=(x,y,r,c1,c2)=>`<g transform="translate(${x} ${y})">${[[0,0,1],[-.9,.35,.75],[.9,.3,.8],[.15,-.6,.7]].map(([a,b,k])=>
    `<circle cx="${(a*r).toFixed(1)}" cy="${(b*r).toFixed(1)}" r="${(k*r).toFixed(1)}" fill="${c1}"/>`).join('')}<path d="M${-r*.6} ${r*.2}h1M${r*.2} ${-r*.3}h1M${r*.5} ${r*.4}h1" stroke="${c2}" stroke-width="1.4" stroke-linecap="round"/></g>`;
  // where the 山桜 and 紅葉 stand: on the hillsides, clear of the two pines
  const HILLS=[[148,78,6],[166,88,7],[196,74,6],[236,66,6],[240,100,6],[30,128,5],[104,104,5],[132,92,4]];
  function shiki(k){
    if(k==='haru')return '<g class="rs-byobu-haru">'+HILLS.map(([x,y,r])=>puff(x,y,r,'#f2dcd6','#c98f8a')).join('')+'</g>';
    if(k==='aki')return '<g class="rs-byobu-aki">'+HILLS.map(([x,y,r],i)=>puff(x,y,r,['#b8452c','#d07a2e','#c9622f'][i%3],'#7a2e1e')).join('')+
      '<path d="M120 22l4 3 4-3M134 28l3 2.5 3-2.5M146 20l4 3 4-3M108 30l3 2.5 3-2.5M158 27l3 2.5 3-2.5" fill="none" stroke="#3d3a30" stroke-width="1.3" stroke-linecap="round"/></g>';
    if(k==='fuyu')return '<g class="rs-byobu-fuyu">'+
      '<path d="M95 58L103 39L122 34L131 54L124 50L117 55L110 48L102 56ZM160 56Q174 46 190 56L180 58L172 55L165 58ZM236 59L252 51V57L244 60ZM18 73Q30 66 44 71L36 73L28 71Z" fill="#f4f1e6"/>'+
      [[20,72,.8],[47,46,.8],[85,77,.8],[75,57,.75],[191,94,.55],[216,115,.55],[209,102,.5]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-14-5q14-8 28 0q-14 3-28 0ZM-6-22q8-6 16 0q-8 3-16 0Z" fill="#f4f1e6" opacity=".92"/>`).join('')+'</g>';
    return '';
  }
  function screen(x,y,w,h,night,season=''){
    const fold=w/6;
    // The central bay belongs to the two alternate Jizo scrolls.
    return `<g transform="translate(${x} ${y})">
      <rect data-landscape="" width="${w}" height="${h}" fill="url(#rs-silk)" stroke="#523b2b" stroke-width="5"/>
      <g transform="scale(${w/252} ${h/174})">
        <circle cx="${night?177:58}" cy="41" r="21" transform="${night?'':'translate(0 -22) scale(1 1.55)'}" fill="${night?'#faf0cb':'#b96341'}"/>
        <path d="M0 85Q31 61 59 74T134 65Q175 35 213 70L252 51V118H0Z" fill="#799488"/>
        <path d="M0 96L29 83L54 88L93 61L103 39L122 34L134 61L154 68L176 95L217 83L252 90V132H0Z" fill="url(#rs-jade)"/>
        <path d="M53 94L99 61L106 43L112 42L102 79L78 88L69 107M119 38L129 66L151 72L171 98L137 87L121 74Z" fill="#ba9759"/>
        <path d="M0 120Q88 99 163 124T252 107V174H0Z" fill="#789e93"/>
        <path fill="none" stroke="#f1deaf" stroke-width="2" d="M115 66q5 18-1 30t-3 22m7-50q4 25-3 39m-14 14h28m-54 6h47m14 5h24m-4 10h54M11 41h66m-43 4h65m58 18h85"/>
        <path fill="#a39659" d="M0 123Q48 108 80 134L140 149L76 155L0 152ZM252 130Q185 145 124 165L108 174H252Z"/>
        ${use('pine',57,136,night?.79:.61)}${use('pine',197,155,night?.53:.79)}
        <path stroke="#433e32" fill="none" stroke-width="1.7" d="M134 34q6-3 10 2q2-6 9-7m-13 17q5-4 9 0q2-5 6-6"/>${shiki(season)}
      </g>
      <rect width="${w}" height="${h}" fill="url(#rs-fleck)" opacity=".46"/>
      ${repeat(6,i=>`<rect x="${i*fold}" width="${fold}" height="${h}" fill="#482d20" fill-opacity="${i%2?.12:0}" stroke="#5b4530" stroke-width="1.4"/>`)}
      ${band(0,0,w)}${band(0,h-10,w)}
    </g>`;
  }
  // 吊るし柿 (Claude, 2026-12-30): the three strings of persimmons on the 炉端 wall used to hang all year, fresh orange in
  // June. Now they follow the tree behind the 炉端 (map-scenery.js kaki(): fruit 10/1–11/20): peeled and hung from 霜降
  // (10/25), plump and orange for a month; then shrunk, dark amber with a little white bloom (11/25 on); after New
  // Year a few have been eaten (1/1–1/31); from February to late October the wall is bare. Same strings, same places.
  const md=date=>{const m=/^\d{4}-(\d\d)-(\d\d)/.exec(date||'');return m?+m[1]*100+ +m[2]:0;};
  function hoshigaki(date){
    const t=md(date);
    if(t>=1025&&t<1125)return 'nama';
    if(t>=1125)return 'ame';
    if(t>=101&&t<201)return 'nokori';
    return '';
  }
  const KAKI=[[-5,60],[5,73],[-5,86],[5,99]],NOKORI=[2,3,1];
  function tsurushi(stage){
    if(!stage)return '';
    const dry=stage!=='nama';
    return `<g class="rs-kaki rs-kaki-${stage}">`+repeat(3,i=>`<g transform="translate(${313+28*i} 56)"><path d="M0 0v62m-7-8h14" stroke="#65492e" stroke-width="2"/>${
      KAKI.slice(0,stage==='nokori'?NOKORI[i]:4).map(([x,y])=>`<g transform="translate(${x} ${y})${dry?' scale(.84)':''}"><path d="M-7 0q7-5 14 0q4 13-7 14Q-10 13-7 0" fill="${dry?'#8f4a25':'#b05a2c'}" stroke="${dry?'#5c3420':'#75432b'}"/>${
        dry?'<path d="M-3 3q-2 4 0 8" fill="none" stroke="#efe2c4" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>':''}</g>`).join('')}</g>`)+'</g>';
  }
  // 薪の嵩 (Claude, 2026-12-30): the split logs by the 炉端's cupboard (robata.svg, three logs at x 702–790) used to be
  // the same three all year. Now the pile follows the fire it feeds: from mid-October (冬支度, a month before 炉開き)
  // one more log and a 柴束 of brushwood tied with straw lie on top; in deep winter (12/1–2月末) two more logs and the
  // bundle; in March's 余寒 one extra log is left; from April to mid-October only the three of the base art remain.
  // Drawn on the base logs in the same lean and colours; the art, the third 円座 and the seats are not moved.
  function maki(date){
    const t=md(date);
    if(!t)return '';
    if(t>=1201||t<301)return 'fuyu';
    if(t>=1015)return 'aki';
    if(t<401)return 'nagori';
    return '';
  }
  const LOGS=[['M712 268l72-4v16l-72 4Z','#93754f',712,276],['M716 252l66-4v16l-66 4Z','#8a6c4c',716,260]];
  function makiArt(k){
    if(!k)return '';
    const n=k==='fuyu'?2:1,top=k==='fuyu'?236:252,shiba=k!=='nagori';
    return `<g class="rs-maki rs-maki-${k}"><g stroke="#5e4a35" stroke-width="1.4">${LOGS.slice(0,n).map(([d,f])=>`<path d="${d}" fill="${f}"/>`).join('')}</g>`+
      `<g fill="#c9b28c" stroke="#5e4a35" stroke-width="1">${LOGS.slice(0,n).map(([,,x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="8"/>`).join('')}</g>`+
      (shiba?`<g transform="translate(0 ${top})"><path d="M718 9q32-9 66-6M716 12q34-6 70-3M720 15q30-3 64 0M722 6q30-8 58-9M719 13l-6 4M782 2l7-5M784 6l8-1" fill="none" stroke="#6b5136" stroke-width="1.5" stroke-linecap="round"/>`+
        `<path d="M744 2q-2 8 1 15M758 0q-2 9 1 16" fill="none" stroke="#c7ab6c" stroke-width="3"/></g>`:'')+'</g>';
  }
  // 柱の団扇 (Claude, 2026-12-30): in the heat (6/10, 入梅 – 9/15, 残暑) a round 団扇 hangs by its cord from a peg on
  // the 炉端's right hearth pillar (robata.svg x 505–515), just below the shelf: 胡粉 paper on split-bamboo ribs with
  // 群青 流水 and a 緑青 edge, as the fans in the 絵巻 are drawn. Outside the heat the pillar is bare (base art only).
  function uchiwa(date){
    const t=md(date);
    return t>=610&&t<916?'natsu':'';
  }
  function uchiwaArt(k){
    if(!k)return '';
    return '<g class="rs-uchiwa"><circle cx="513" cy="146" r="1.8" fill="#3e2f22"/>'+
      '<path d="M513 147q-3 7 6 12q6-4-6-12" fill="none" stroke="#8f3b2a" stroke-width="1.1"/>'+
      '<path d="M519 158l4 17" stroke="#7c6a3e" stroke-width="3" stroke-linecap="round"/><path d="M519.5 159l3.6 15" stroke="#c4ad6a" stroke-width="1"/>'+
      '<g transform="rotate(-9 527 192)"><ellipse cx="527" cy="192" rx="15" ry="16" fill="#3e2f22" opacity=".14" transform="translate(2 2)"/>'+
      '<ellipse cx="527" cy="192" rx="15" ry="16" fill="#f1e8d0" stroke="#3f6b5c" stroke-width="2"/>'+
      '<path d="M527 177v31M527 178l-9 27M527 178l9 27M527 178l-14 19M527 178l14 19" stroke="#b9a676" stroke-width=".6" opacity=".55"/>'+
      '<path d="M513 195q5-4 9 0t9 0t9 0M514 201q5-4 9 0t9 0t8 0" fill="none" stroke="#35557e" stroke-width="1.5" stroke-linecap="round"/>'+
      '<path d="M519 184q4-4 8-1q3-3 6 0" fill="none" stroke="#c6a565" stroke-width="1.2" stroke-linecap="round"/>'+
      '<ellipse cx="527" cy="192" rx="15" ry="16" fill="none" stroke="#2e231a" stroke-width=".7"/></g></g>';
  }
  // 蚊遣火 (Claude, 2026-12-31): on summer evenings (6/1–9/15, at dusk) a shallow 素焼き pot of smouldering 蓬 and
  // 杉の青葉 sits on the 炉端's boards between the water jar and the window-side seat (robata.svg jar x 58–120; tada sits at
  // x 222), its smoke curling up toward the lattice window, as 蚊遣火 has been a summer-evening sight since the 万葉集.
  // Night, other times of day and other seasons keep the base art. Nothing else in the room moves.
  function kayari(date,period){
    const t=md(date);
    return t>=601&&t<916&&period==='dusk'?'kayari':'';
  }
  function kayariArt(k){
    if(!k)return '';
    return '<g class="rs-kayari"><ellipse cx="146" cy="331" rx="17" ry="3.2" fill="#3e2f22" opacity=".18"/>'+
      '<g fill="none" stroke-linecap="round"><path d="M146 312q-7-14 2-26q9-12-1-26q-8-12 3-26q8-11 2-24" stroke="#ece6da" stroke-width="5" opacity=".28"/>'+
      '<path d="M147 312q-5-12 3-23q7-10-2-22q-6-10 4-21" stroke="#f4efe6" stroke-width="2.2" opacity=".45"/>'+
      '<path d="M143 313q-9-10-4-21q4-9-5-17q-7-7-3-16" stroke="#e4ddd0" stroke-width="1.6" opacity=".35"/></g>'+
      '<path d="M131 315q4 14 15 15q11-1 15-15Z" fill="#b27c55" stroke="#5e4232" stroke-width="1.3"/>'+
      '<path d="M129 315h34" stroke="#5e4232" stroke-width="2.2" stroke-linecap="round"/><path d="M134 321q12 3 24 0" fill="none" stroke="#8a5a3c" stroke-width=".8" opacity=".7"/>'+
      '<path d="M134 315q4-6 9-4q4-5 9-1q5-3 8 5Z" fill="#4f6b3e" stroke="#2f4628" stroke-width=".9"/>'+
      '<path d="M138 312l3-3M146 310l1-4M153 312l3-2" stroke="#3d5630" stroke-width="1.1" stroke-linecap="round"/>'+
      '<path d="M142 314q4-2 8 0" fill="none" stroke="#d8692e" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>';
  }
  // 仏前の鏡餅 (Claude, 2026-12-31): at the 年越し a pair of 鏡餅 (餅鏡, as 『源氏物語』初音 calls it) is offered before
  // the 地蔵, one on each side of the 香炉 on the low 前机 (shrine.svg, top y 318, 香炉 x 384–416; drawn at y 326 to undo #roomPrint's lift of 10). Two white rounds on
  // ゆずり葉 (red-stemmed, the 枕草子's 歯固め leaf) on an unpainted 白木 三方. Set out on 旧暦 12/28 (twenty-ninth is
  // 苦餅, avoided) and taken down for the 鏡開き of the 武家 on 1/20 (二十日正月; the 1/11 date is Edo's). By garden().lunar,
  // like 正月 in festivals.js (a 閏月 day counts by its day number; 閏正月 is past the 鏡開き). Nothing else on the table or altar moves.
  function kagami(l){
    if(!l||!l.month)return '';
    return (l.month===12&&l.day>=28)||(l.month===1&&!l.leap&&l.day<20)?'kagami':'';
  }
  function kagamiArt(k){
    if(!k)return '';
    return '<g class="rs-kagami">'+[364,436].map(x=>`<g transform="translate(${x} 326) scale(.86)">`+
      '<ellipse cx="1" cy="0" rx="13" ry="2.2" fill="#3e2f22" opacity=".16"/>'+
      '<path d="M-9 0h18l-2-9h-14Z" fill="#d7c29a" stroke="#8b7457" stroke-width=".9"/><path d="M-3 0q0-5 3-5q3 0 3 5Z" fill="#7d6748"/>'+
      '<path d="M-13-9h26v-3.5h-26Z" fill="#e6d5b0" stroke="#8b7457" stroke-width=".9"/>'+
      '<g stroke-width=".8"><path d="M-3-14q-12-1-16 3q8 3 16-1" fill="#3f6b5c" stroke="#2f4f44"/><path d="M3-14q12-1 16 3q-8 3-16-1" fill="#47705d" stroke="#2f4f44"/>'+
      '<path d="M-3-13.5l-5 1M3-13.5l5 1" stroke="#a33b2c" stroke-width="1.2"/></g>'+
      '<ellipse cx="0" cy="-17.5" rx="10" ry="5.2" fill="#f6f1e4" stroke="#9a8a6a" stroke-width=".9"/>'+
      '<ellipse cx="0" cy="-23" rx="7" ry="4.4" fill="#fbf7ec" stroke="#9a8a6a" stroke-width=".9"/>'+
      '<path d="M-5-25q2-2 5-2.2M-7-19q3-2 7-2.3" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".8"/></g>').join('')+'</g>';
  }
  // 閼伽棚の花 (Claude, 2026-12-31): on the 閼伽棚 by the 懸樋 (assets/kakei.svg, shelf top art y 238–252, the gap between
  // the pail and the jar of 樒 at x 212–262) lie a few flowers cut for the Buddha, by the same seasons as the 供花 above:
  // 椿, 山吹, 桔梗, and in autumn what 『徒然草』 第十一段 saw on a hermit's shelf, 菊 with 紅葉 —
  //   閼伽棚に菊・紅葉など折り散らしたる、さすがに住む人のあればなるべし。
  // A pure function of the date; laid flat (折り散らしたる), not stood in a vase.
  function akadana(date){
    if(!md(date))return '';
    return kuge(date)||'kiku';
  }
  const petals=(x,y,r,n,fill,stroke,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})">`+
    repeat(n,i=>`<ellipse cx="0" cy="${-r*.55}" rx="${r*.42}" ry="${r*.6}" transform="rotate(${i*360/n})" fill="${fill}" stroke="${stroke}" stroke-width=".6"/>`)+'</g>';
  const momiji=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 4L-1-1L-6 1L-3-2L-7-6L-2-5L0-10L2-5L7-6L3-2L6 1L1-1Z" fill="#b9452c" stroke="#6e2a1c" stroke-width=".6" stroke-linejoin="round"/>`;
  function akadanaArt(k){
    const stem=(d,c='#4a5b34')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`;
    const leaf=(x,y,r,c,s=1)=>`<ellipse cx="${x}" cy="${y}" rx="${4.6*s}" ry="${2*s}" transform="rotate(${r} ${x} ${y})" fill="${c}" stroke="#1d3a2e" stroke-width=".6"/>`;
    let a='';
    switch(k){
      case 'tsubaki':
        a=stem('M214 248Q232 244 254 241M222 247q8-6 16-7')+leaf(226,243,-20,'#24483a')+leaf(240,246,15,'#24483a')+leaf(250,238,-35,'#2c5240',.9)+
          petals(254,242,6,5,'#b8303a','#6e1f22',10)+'<circle cx="254" cy="242" r="1.8" fill="#e8c34a"/>'+
          '<ellipse cx="238" cy="239.5" rx="2.6" ry="3.4" transform="rotate(60 238 239.5)" fill="#a62d33" stroke="#6e1f22" stroke-width=".6"/>';
        break;
      case 'yamabuki':
        a=stem('M212 249Q234 240 262 243M218 248Q236 236 250 236','#5c6b35')+
          [[222,244,-25],[236,240,-10],[248,239,15],[244,236,-30],[258,242,5]].map(([x,y,r])=>leaf(x,y+2.6,r,'#6f9a4a',.7)).join('')+
          [[230,242],[246,238],[262,243],[250,235.5]].map(([x,y])=>petals(x,y,4.2,5,'#e8b520','#9a7412')+`<circle cx="${x}" cy="${y}" r="1" fill="#b98a10"/>`).join('');
        break;
      case 'kikyo':
        a=stem('M214 248Q236 243 258 238M226 246q6-6 14-8','#4a6539')+leaf(222,244,-30,'#55794c',.8)+leaf(236,246,20,'#55794c',.8)+leaf(246,240,-15,'#55794c',.7)+
          [[258,238,0],[240,237.5,20]].map(([x,y,r])=>petals(x,y,5.4,5,'#6a5fb0','#3e3770',r)+`<circle cx="${x}" cy="${y}" r="1.2" fill="#e8e2f0"/>`).join('')+
          '<ellipse cx="231" cy="243" rx="2.6" ry="3.2" fill="#8f86c8" stroke="#3e3770" stroke-width=".6"/>';
        break;
      case 'kiku':
        a=stem('M213 248Q232 245 252 240M224 247q4-6 10-9')+leaf(222,244,-25,'#5d7546',.8)+leaf(238,247,15,'#5d7546',.75)+
          petals(252,240,5.4,12,'#f4efdc','#9a8a6a')+'<circle cx="252" cy="240" r="1.7" fill="#e2b844"/>'+
          petals(234,237.5,4.4,12,'#e8c050','#9a7412',8)+'<circle cx="234" cy="237.5" r="1.4" fill="#b98a10"/>'+
          momiji(244,248,1,-20)+momiji(262,246,.85,35)+momiji(218,242,.75,70);
        break;
      default:return '';
    }
    // drawn a little larger than life about the middle of the gap, so the season reads at the close-up's distance
    return '<g data-akadana="'+k+'" transform="translate(238 244) scale(1.35) translate(-238 -244)">'+a+'</g>';
  }
  // 水鉢の花びら・木の葉 (Claude, 2027-01-01): the 懸樋's spring and autumn. The passage the close-up was drawn from opens
  // with the leaves — 木の葉に埋もるる懸樋の雫ならでは、つゆおとなふものなし (『徒然草』第十一段, in 神無月).
  //   hana    3/25–4/24  山桜 petals from up the slope (map-scenery.js sakura: hana, hazakura) float on the 水鉢 and
  //                      lie by its foot;
  //   momiji  11/5–12/5  red 楓 and yellow-brown 楢 leaves on the water, caught on the bamboo, heaped at the basin's
  //                      foot and under the shelf (Kamakura's maples turn late: map-scenery.js momiji);
  //   kuchiba 12/6–2/28  the same places, the leaves gone brown (朽葉) and lying through the winter, fewer on the water.
  // A pure function of the date. The water of the 水鉢 is the ellipse cx 430 cy 329 rx 44 ry 7.6 (art coords, like the
  // shelf); the drip falls at x 435, so nothing floats there. What floats drifts a little (rs-uki), and stops for
  // reduced motion. What lies on the ground is [data-konoha-ground], which map-light.js fades under lying snow.
  function konoha(date){
    const t=md(date);
    if(!t)return '';
    if(t>=325&&t<425)return 'hana';
    if(t>=1105&&t<1206)return 'momiji';
    if(t>=1206||t<301)return 'kuchiba';
    return '';
  }
  const KONOHA={
    hana:{float:[[404,327,20],[414,331,-30],[422,325.5,80],[452,326,60],[461,331,10],[447,333,-50],[396,331,40],[426,333.5,-10]],
      ground:[[352,381,10],[378,389,-40],[396,394,70],[470,393,-20],[508,385,40],[250,372,-60],[288,378,20]],pipe:[]},
    momiji:{float:[[404,328,-20,'m',0],[452,326.5,30,'n',1],[417,332,70,'m',2],[463,331,-40,'n',2],[444,332.5,10,'m',1]],
      ground:[[368,384,-30,'m',0],[380,391,40,'n',1],[396,395,10,'m',2],[414,397,-50,'n',0],[446,396,60,'m',1],[462,393,-60,'n',0],
        [478,388,20,'m',0],[490,381,-10,'n',2],[500,374,50,'m',1],[486,371,-20,'n',3],[510,366,-40,'n',1],[520,372,30,'m',2],
        [498,362,10,'m',0],[356,378,70,'n',2],[172,371,20,'m',0],[196,376,-70,'n',3],[224,379,-50,'n',1],[262,375,30,'m',2],[300,381,-20,'n',0],
        [330,392,40,'m',1],[548,392,-30,'n',2]],
      pipe:[[520,255,-10,'m',0],[536,251,40,'n',1],[612,227,20,'n',1],[704,198,-30,'m',2]]},
    kuchiba:{float:[[408,328,-20,'n',3],[456,331,40,'m',4],[422,332,60,'n',5]],
      ground:[[368,384,-30,'m',4],[380,391,40,'n',3],[396,395,10,'n',5],[414,397,-50,'n',3],[446,396,60,'m',5],[462,393,-60,'n',4],
        [478,388,20,'n',3],[490,381,-10,'n',5],[500,374,50,'m',4],[486,371,-20,'n',3],[510,366,-40,'n',5],[520,372,30,'n',4],
        [498,362,10,'n',3],[356,378,70,'n',4],[172,371,20,'m',3],[196,376,-70,'n',5],[224,379,-50,'n',4],[262,375,30,'n',3],[300,381,-20,'n',5],
        [330,392,40,'n',4],[548,392,-30,'n',3]],
      pipe:[[520,255,-10,'n',4],[536,251,40,'n',3],[612,227,20,'m',3]]}};
  // 紅・黄・朱 of the turning leaves, then the 朽葉 browns
  const KONOHA_IRO=[['#b9452c','#6e2a1c'],['#c98a3a','#7a5424'],['#a8532a','#5e2e18'],['#8a5a34','#4e3420'],['#9a5a36','#573120'],['#a0703c','#5a4024']];
  function konohaArt(k){
    const p=KONOHA[k];
    if(!p)return '';
    // laid flat: the water and the ground are seen from a little above, so everything is squashed to .6 in height
    const leaf=(x,y,r,s,kind,c)=>{
      const [fill,line]=KONOHA_IRO[c];
      const shape=kind==='m'?'<path d="M0 4L-1-1L-6 1L-3-2L-7-6L-2-5L0-10L2-5L7-6L3-2L6 1L1-1Z" fill="'+fill+'" stroke="'+line+'" stroke-width=".9" stroke-linejoin="round"/>'
        :'<path d="M-7 0Q-3-4.8 7 0Q-3 4.8-7 0Z" fill="'+fill+'" stroke="'+line+'" stroke-width=".9"/><path d="M-6 0H6" stroke="'+line+'" stroke-width=".6"/>';
      return `<g transform="translate(${x} ${y}) scale(${s} ${(s*.6).toFixed(2)}) rotate(${r})">${shape}</g>`;
    };
    const petal=(x,y,r,s)=>`<g transform="translate(${x} ${y}) scale(${s} ${(s*.6).toFixed(2)}) rotate(${r})">`+
      '<path d="M0 2.6Q-2.2 2.2-2.2 0Q-2-2.5-.5-2.6L0-1.8L.5-2.6Q2-2.5 2.2 0Q2.2 2.2 0 2.6Z" fill="#f6e4e2" stroke="#b98a88" stroke-width=".45"/></g>';
    const one=(a,s)=>k==='hana'?petal(a[0],a[1],a[2],s):leaf(a[0],a[1],a[2],s,a[3],a[4]);
    // floating: position on the outside, the drift on the inside (a CSS transform would replace the attribute)
    const float=p.float.map((a,i)=>`<g transform="translate(${a[0]} ${a[1]})"><g class="rs-uki" style="animation-delay:-${(i*4.3).toFixed(1)}s">`+
      one([0,0,a[2],a[3],a[4]],k==='hana'?1.3:.85)+'</g></g>').join('');
    return '<g data-konoha="'+k+'">'+
      '<style>.rs-uki{transform-box:fill-box;transform-origin:center;animation:rsUki 19s ease-in-out infinite alternate}'+
      '@keyframes rsUki{0%{transform:translate(-1.6px,0) rotate(-7deg)}100%{transform:translate(1.8px,.5px) rotate(8deg)}}'+
      '@media (prefers-reduced-motion:reduce){.rs-uki{animation:none}}</style>'+
      '<g data-konoha-ground="">'+p.ground.map(a=>one(a,k==='hana'?1.4:1.15)).join('')+'</g>'+
      // caught on the top of the bamboo (pipe top edge y ≈ 283 - .318 (x - 438))
      p.pipe.map(a=>one(a,1)).join('')+
      '<g data-konoha-float="">'+float+'</g></g>';
  }
  // 棚の閼伽桶 (Claude, 2027-01-01): the pail on the 閼伽棚 (left end of the shelf top, art x 174–208, y 204–246) was part of
  // assets/kakei.svg. It is drawn here instead, with the same lines, so presentation.js can hide it while 尊氏 or 直義 holds
  // the pail (p.akaBucket): there is one 閼伽桶, not one on the shelf and one in hand.
  const AKA_OKE='<g data-akadana-oke="">'+
    '<path d="M174 246L177 222H205L208 246Z" fill="#d2b27e" stroke="#3b2e24" stroke-width="1.6" stroke-linejoin="round"/><path d="M175.5 240H206.5M176.6 228H205.4" stroke="#4f5b34" stroke-width="2.6"/><path d="M184 222V204M198 222V204M182 206H200" stroke="#3b2e24" stroke-width="3.4" stroke-linecap="round"/><path d="M184 222V204M198 222V204M182 206H200" stroke="#c5a372" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="191" cy="222.5" rx="14" ry="2.6" fill="#33617a" stroke="#3b2e24" stroke-width="1.1"/>'+'</g>';
  function paint(scene,g){
    const rest=g.period==='night',rain=['rain','snow'].includes(g.weather.kind);
    let art='';
    switch(scene){
      case 'study':
        art=
          band(0,295,800)+band(0,411,800)+
          '<path d="M217 372H549L564 384H208Z" fill="#64492d" opacity=".17"/>';
        break;
      case 'bedroom':
        art=screen(369,114,256,175,true,byobu(g.lunar))+blind(53,41,222,rest?169:55)+band(0,401,800)+
          koromoArt(koromo(g.lunar));
        break;
      case 'shrine':{
        const k=kuge(g.date),vase=k?'vase-'+k:'vase';
        art=blind(59,66,193,36)+band(298,55,204)+use(vase,306,249,.82)+use(vase,493,249,.82)+
          [292,508].map(x=>`<g transform="translate(${x} 55)"><path d="M-11 0H11V91L0 80-11 91Z" fill="#904433" stroke="#56442b"/>${repeat(3,i=>use('flower',0,15+i*25,.72))}</g>`).join('')+
          '<path d="M298 261h204v9H298Z" fill="#863f2c"/>'+band(303,270,194)+kagamiArt(kagami(g.lunar));
        break;}
      case 'robata':
        art=blind(60,66,191,rain?87:42)+band(564,59,202)+
          tsurushi(hoshigaki(g.date))+makiArt(maki(g.date))+uchiwaArt(uchiwa(g.date))+kayariArt(kayari(g.date,g.period));
        break;
      case 'kakei':
        art=konohaArt(konoha(g.date))+AKA_OKE+akadanaArt(akadana(g.date));
        break;
      case 'veranda':
        art=blind(40,65,149,rain?95:32)+blind(197,65,230,rain?65:23)+use('pine',672,289,.85);
        break;
      default:return '';
    }
    return defs+art;
  }
    // The study shelf's vase takes a kuge key (not a date); unknown keys keep the old 菊.
  const shelf=k=>screen(583,143,174,78,false)+use(KUGE.some(([x])=>x===k)?'vase-'+k:'vase',722,102,.74);
  root.SanjoRooms={paint,hoshigaki,kuge,akadana,konoha,shelf,koromo,byobu,maki,uchiwa,kayari,kagami};
})(globalThis);
