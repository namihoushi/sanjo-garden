// 山居図 · wooded folds of the distant ridge. Fixed placements keep the trees
// rooted when leaves turn or the weather changes. No save state or life RNG.
(function(root){
  const colors={
    春:['#808f60','#668676','#d9b59c','#9da773','#537e70'],
    夏:['#426e65','#648763','#285c55','#4a806f','#779367'],
    秋:['#964f34','#bd743e','#70805b','#435f51','#a49752'],
    冬:['#566a60','#727969','#546461','#72624e','#485f56']
  };
  function paint(g){
    const snow=g.weather.kind==='snow';
    const palette=colors[g.season?.name]||colors.夏;
    let seed=1338;
    const dice=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
    const paths=[];
    function grove(x,y,count,rise,size){
      for(let i=0;i<count;i++){
        const k=(size*(65+dice(55))/100).toFixed(2);
        const px=x+i*size*24,py=y+rise*i+6*Math.sin(i)+dice(9);
        const tone=palette[dice(palette.length)];
        paths.push(`<use href="#hillCrown" transform="translate(${Math.round(px)} ${Math.round(py)}) scale(${k})" fill="${tone}"/>`);
      }
    }
    const ridge='M324 138Q456 128 548 165Q751 67 942 143L866 200Q673 163 538 222L391 237ZM1198 188Q1318 161 1400 155V231L1278 251ZM0 232Q204 203 373 278L212 338L0 321Z';
    grove(325,139,16,2,.65);
    grove(534,162,18,-3,.75);
    grove(805,113,9,4,.68);
    grove(355,168,20,1,.86);
    grove(556,190,15,-4,.88);
    grove(382,204,13,-1,1.08);
    grove(701,157,12,0,.92);
    grove(1200,190,12,-2,.81);
    grove(1211,211,10,-2,.96);
    grove(5,236,16,1,.89);
    grove(124,268,10,1,1);
    grove(3,302,10,-2,1.14);
    return `<defs><linearGradient id="hillWash" x2="0" y2="1"><stop stop-color="#456960"/><stop offset=".69" stop-color="#668373" stop-opacity=".7"/><stop offset="1" stop-color="#819774" stop-opacity="0"/></linearGradient><g id="hillCrown">
      <path d="M-23 3Q-24-9-17-10Q-19-17-10-18Q-4-26 4-21Q13-23 15-13Q22-14 23 1Q9 10-23 3" stroke="#384e43" stroke-width=".85"/>
      <path d="M-22-4Q-20-10-15-10Q-17-17-9-17Q0-25 6-20Q13-21 14-14Q20-14 22-5Q14-13 11-10Q9-19 5-16Q-3-21-7-13Q-13-15-13-7Z" fill="${snow?'#f5eedc':'#f7dd99'}" opacity="${snow?.96:.32}"/>
      <path d="M0 8l-2-23m2 16-12-11m12 7 10-11M-10-8l-1-6M4-8l1-7M-17-3l6 5m21-5 5-5" stroke="#263f3b" stroke-width="1" opacity=".72" fill="none"/>
    </g></defs><path d="${ridge}" fill="url(#hillWash)"/><g opacity=".85">${paths.join('')}</g>
    <path d="M318 175Q510 160 660 172T952 156Q805 184 634 182T318 175" fill="#e6dab1" opacity=".55"/>
    <g fill="none" stroke="#f2f1d6" stroke-linecap="round" stroke-width="2" stroke-dasharray="18 5 4 10" opacity=".78">
      <path d="M1388 303q-48 12-92 43t-134 53M885 608q-62 57-166 70T499 768M455 788l-56 56"/>
      ${root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'':'<animate attributeName="stroke-dashoffset" from="37" to="0" dur="7s" repeatCount="indefinite"/>'}
    </g>`;
  }
  root.SanjoHills={paint};
})(globalThis);
