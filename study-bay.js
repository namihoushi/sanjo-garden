// A projection of the live household. Looking in never changes occupancy.
(function(root){
  function arrange(people,g){
    const here=people.filter(p=>p.zone==='study'&&!p.away);
    const papers=here.some(p=>p.id==='tada'&&['read','write'].includes(p.pose));
    const open=here.length>0&&g.sun.alt>2&&['clear','cloudy'].includes(g.weather.kind);
    const glare=open&&g.weather.kind==='clear'&&g.sun.alt>24;
    // Leave more of the garden in view when painting alone.
    const state={open,drop:glare?(papers?135:66):19,papers};
    // 窓の空 (Claude, 2026-12-19): the sky in the gap is the scene's own sky (env.js light.sky), so a low sun or a grey day
    // shows through the window as it does over the hills on the map; only kept when the panel is open.
    if(open&&g.light?.sky)state.sky=g.light.sky;
    // 出窓の暮色 (Claude, 2026-12-28): the far hills and the slope in the gap take the same dusk as the 炉端 and 小佛堂
    // lattice windows (map-light.js madoKure: 遠山 = tooyama, ground = irihi), so they no longer stay day 群青 and 緑青
    // under a rose sky. Only when map-light is loaded and only while there is something to tint (rounded, so the panel
    // is not redrawn for invisible steps).
    const kure=open&&root.SanjoMapLight?.madoKure?.(g);
    if(kure){
      const t=x=>({op:+(+x.op).toFixed(2),color:x.color});
      const yama=t(kure.yama),niwa=t(kure.niwa);
      if(yama.op>0||niwa.op>0)state.kure={yama,niwa};
    }
    // 書架の一輪 (Claude, 2026-12-30): the little vase on the shelf follows the same 花期 as the 小佛堂's 供花
    // (room-scroll.js kuge: 椿 / 山吹 / 桔梗, 菊 from 重陽 to the end of November). Only a key, so the bay is redrawn when
    // the season turns; absent (the old 菊) when room-scroll is not loaded or the date is unknown.
    const kuge=root.SanjoRooms?.kuge?.(g.date);
    if(kuge)state.kuge=kuge;
    return state;
  }
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function panel(x){
    return `<g transform="translate(${x} 0)" stroke="#69482e">
      <rect width="130" height="229" fill="#f5e9c8" stroke-width="5"/>
      <path d="M43 2v225M86 2v225${repeat(5,i=>'M2 '+38*(i+1)+'h126')}" fill="none" stroke-width="2"/>
      <path d="M6 4v220" stroke="#fff8dc" stroke-width="3"/></g>`;
  }
  function blind(h){
    return `<g fill="#394d42"><rect width="260" height="${h}" fill="#bc914d" opacity=".76"/>
      ${repeat(Math.floor(h/4),i=>`<path d="M0 ${4*i}h260" stroke="#735333" opacity=".75"/>`)}
      ${[3,40,216,253].map(x=>`<rect x="${x}" width="4" height="${h}"/>`).join('')}
      <rect y="${h-5}" width="260" height="6"/><path stroke="#dabb76" d="M0 ${h-3}h260"/>
      ${[40,216].map(x=>`<path transform="translate(${x} ${h})" d="M0 0q-10 11 0 6q10 5 0-6L-3 18h7Z" fill="#973e29"/>`).join('')}</g>`;
  }
  function chest(x,y,open){
    return `<g transform="translate(${x} ${y})" stroke="#492d23" stroke-linejoin="round">
      <ellipse cy="33" cx="49" rx="58" ry="6" fill="#54391e" opacity=".23"/>
      <path fill="#783c2b" d="M0 0h94v32H0Z"/><path fill="#402821" d="M0 0l9-9h94l-9 9Z"/>
      <path fill="#56291e" d="M94 0l9-9v32l-9 9Z"/>
      ${open?'<path fill="#eee1af" d="M9 0v-9l13-7h69v9l-10 7Z"/><path d="M9-9h72v9M49 0v-9l11-7" fill="none"/>':''}
      <g transform="translate(${open?'-22 35':'0 0'})"><path fill="#98513a" d="M-2 0l10-11h96L96 0v6H-2Z"/>
      <path stroke="#daa75c" d="M0 1h95"/></g>
      <path fill="#c59852" d="M42 8h10v10H42Z M1 23h5v8H1Z M88 23h5v8h-5Z"/></g>`;
  }
  // The paper and the view are two layers (Claude, 2026-12-17). paper() sits right on the scene art, under
  // map-light.js's 障子の日差し and tenni-ume.js's plum shadow, so the sun and the shadow land on the closed panels as they
  // did on study.svg's own shoji. render() sits over the light: the garden only where a panel has slid away, then the
  // blind, the frame, the shelf and the box. Both in stage coordinates; the window is study.svg's (WIN.study).
  const GAP=118;
  function paper({open}){
    return `<g transform="translate(50 26)">${panel(130)}${panel(open?GAP:0)}</g>`;
  }
  // a dusk wash multiplied onto one shape of the view (the 霞 and the pine are drawn after it and stay as they are)
  const tint=(t,d,cls)=>t&&t.op>0?`<path class="${cls}" d="${d}" fill="${t.color}" opacity="${t.op}" style="mix-blend-mode:multiply"/>`:'';
  // the view through the gap, in the やまと絵 manner of stream.svg: 群青-grey far hills (stream.svg's 遠山 gradient), a gold すやり霞, 緑青 ground,
  // a pine with needle-hatched crowns
  function niwa(sky,kure){
    const band=(x,y,w,r)=>`M${x+r} ${y}H${x+w-r}a${r} ${r} 0 0 1 0 ${2*r}H${x+r}a${r} ${r} 0 0 1 0 ${-2*r}Z`;
    const kasumi=band(-30,92,150,11)+band(30,150,120,9);
    const crown='M-30-52q12-11 21-8q10-3 18 4q-6 6-19 6q-10 3-20-2Zm10-14q9-10 20-10q14-3 22 6q-8 8-25 7q-11 1-17-3ZM0-48q13-10 26-9q9 0 17 6q-11 8-25 6q-11 1-18-3Z';
    return `<defs><linearGradient id="sbKin" x2="0" y2="1"><stop offset="0" stop-color="#efdfa6"/><stop offset=".5" stop-color="#e6cf86"/><stop offset="1" stop-color="#d8bb6a"/></linearGradient>
      <pattern id="sbSuna" width="19" height="13" patternUnits="userSpaceOnUse"><g fill="#fff6d2" opacity=".55"><circle cx="3" cy="4" r=".9"/><circle cx="12" cy="9" r=".7"/></g><g fill="#b8974a" opacity=".35"><circle cx="8" cy="2" r=".6"/></g></pattern>
      <pattern id="sbHari" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 4l3-3m1 3l3-3" stroke="#203a30" stroke-width=".8" opacity=".45"/></pattern>
      <linearGradient id="sbSora" x2="0" y2="1"><stop offset="0" stop-color="${sky||'#d9e0d6'}"/><stop offset=".75" stop-color="#ece6cf"/></linearGradient>
      <linearGradient id="sbToyama" x2="0" y2="1"><stop offset="0" stop-color="#8fa7ad"/><stop offset=".6" stop-color="#a9b8ae"/></linearGradient>
      <clipPath id="sbGap"><rect width="${GAP}" height="229"/></clipPath></defs>
      <g clip-path="url(#sbGap)">
      <rect width="${GAP}" height="229" fill="url(#sbSora)"/>
      <path d="M0 118Q40 62 80 100T160 84V229H0Z" fill="url(#sbToyama)"/><path d="M0 118Q40 62 80 100T160 84" fill="none" stroke="#6f8790" stroke-width="1.4"/>${tint(kure?.yama,'M0 118Q40 62 80 100T160 84V229H0Z','sb-kure')}
      <path d="${kasumi}" fill="url(#sbKin)" stroke="#b8954a" stroke-width="2"/><path d="${kasumi}" fill="url(#sbSuna)"/>
      <path d="M0 178Q50 146 160 170V229H0Z" fill="#a9bd86"/><path d="M0 178Q50 146 160 170" fill="none" stroke="#4f6a48" stroke-width="1.8"/>${tint(kure?.niwa,'M0 178Q50 146 160 170V229H0Z','sb-akane')}
      <path d="M0 178Q50 146 160 170" fill="none" stroke="#24402f" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 22" transform="translate(0 5)" opacity=".7"/>
      <g transform="translate(46 229) scale(1.45)" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 0Q-10-20-3-40q3-11 1-24m0 27q11-12 25-17m-27 17q-9-11-22-15" fill="none" stroke="#3e2f24" stroke-width="5"/>
        <path d="M0 0Q-10-20-3-40q3-11 1-24m0 27q11-12 25-17m-27 17q-9-11-22-15" fill="none" stroke="#8a5d3e" stroke-width="3"/>
        <g transform="translate(0 -14)"><path d="${crown}" fill="#2f5a47" stroke="#1f3a2f" stroke-width="1.3"/><path d="${crown}" fill="url(#sbHari)"/>
        <path d="M-26-54q11-5 19-3m-8-10q12-6 27-5M8-50q13-5 26-3" stroke="#7d9775" stroke-width="1.5" fill="none"/></g></g></g>`;
  }
  function render({open,drop,papers,sky,kure,kuge}){
    return `<g transform="translate(50 26)">
      ${open?niwa(sky,kure):''}${blind(drop)}
      <rect width="260" height="229" fill="none" stroke="#513927" stroke-width="6"/></g>
      <g stroke="#503523" stroke-width="2" fill="#855738">
        <rect x="553" y="89" width="232" height="90" fill="#dbc9a4" stroke="none"/>
        <path d="M561 135h10v103h-10zM768 135h10v103h-10zM555 125h229v10H555zM565 224h207v9H565z"/>
        <path d="M559 128h220" stroke="#c59c64"/>
        <path fill="#f2dfaf" d="M578 124v-7h54v7zM575 117v-7h54v7zM581 110v-6h54v6z"/>
        <path fill="#4b706c" d="M715 124q-13-9 0-21v-7h13v7q13 12 0 21Z"/>
        <path fill="#917554" d="M651 124l-5-13h27l-5 13Z"/>
      </g>
      ${root.SanjoRooms?.shelf(kuge)||''}
      <g transform="translate(52 349) scale(.62)">${chest(0,0,papers)}</g>`;
  }
  const api={arrange,render,paper,niwa,panel,blind,chest,GAP};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoBay=api;
})(globalThis);
