// A projection of the live household. Looking in never changes occupancy.
(function(root){
  function arrange(people,g){
    const here=people.filter(p=>p.zone==='study'&&!p.away);
    const papers=here.some(p=>p.id==='tada'&&['read','write'].includes(p.pose));
    const open=here.length>0&&g.sun.alt>2&&['clear','cloudy'].includes(g.weather.kind);
    const glare=open&&g.weather.kind==='clear'&&g.sun.alt>24;
    // Leave more of the garden in view when painting alone.
    return {open,drop:glare?(papers?135:66):19,papers};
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
  function render({open,drop,papers}){
    return `<g transform="translate(50 26)">
      <rect width="260" height="229" fill="#e7e4c9"/>
      <path fill="#98af9b" d="M0 121Q39 65 73 94T153 90V229H0Z"/>
      <path fill="#718e79" d="M0 158Q63 100 145 140V229H0Z"/>
      <path fill="#b1b58a" d="M0 190Q70 159 145 175V229H0Z"/>
      <path stroke="#574335" stroke-width="6" fill="none" d="M14 229Q49 183 39 139T84 49M42 153L83 108L122 99"/>
      ${[[73,55],[43,78],[98,98],[16,135],[67,123]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path fill="#405f52" d="M-15 4q-2-12 9-12q11-19 22-3q17-2 17 13Z"/><path fill="#768c61" d="M-13 0Q1-23 26-5Z"/></g>`).join('')}
      ${panel(130)}${panel(open?118:0)}${blind(drop)}
      <rect width="260" height="229" fill="none" stroke="#513927" stroke-width="6"/></g>
      <g stroke="#503523" stroke-width="2" fill="#855738">
        <rect x="553" y="89" width="232" height="90" fill="#dbc9a4" stroke="none"/>
        <path d="M561 135h10v103h-10zM768 135h10v103h-10zM555 125h229v10H555zM565 224h207v9H565z"/>
        <path d="M559 128h220" stroke="#c59c64"/>
        <path fill="#f2dfaf" d="M578 124v-7h54v7zM575 117v-7h54v7zM581 110v-6h54v6z"/>
        <path fill="#4b706c" d="M715 124q-13-9 0-21v-7h13v7q13 12 0 21Z"/>
        <path fill="#917554" d="M651 124l-5-13h27l-5 13Z"/>
      </g>
      ${chest(45,336,papers)}`;
  }
  const api={arrange,render,panel,blind,chest};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoBay=api;
})(globalThis);
