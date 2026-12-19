// Shared vector stage. Each instance owns its SVG nodes, clock and wardrobe.
(function(root){
'use strict'


  const skin='#ffdbaf',white='#fff4d4',ink='#402d2a';
  const path=(d,f='none',w=2)=>`<path d="${d}" fill="${f}" stroke-width="${w}"/>`;
  const oval=(x,y,rx,ry,c,w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke-width="${w}"/>`;
  const group=(a,body)=>'<g '+a+'>'+body+'</g>';
  const wrap=(body,t='')=>group(`class="dango" transform="${t}" stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`,body);
  // Faces taken from the original inkstone paper doll in the wardrobe.
  const bro='<path d="M391 146C381 92 446 58 514 75Q614 76 577 194L602 217Q572 216 562 199L582 226Q549 222 533 202L399 169Z" fill="#322936" stroke="#402d2a" stroke-width="4"/><path d="M398 120Q418 71 506 96Q535 101 549 157Q567 133 575 158Q577 185 550 184C539 231 459 258 420 223Q376 192 398 120" fill="#ffdbaf" stroke="#402d2a" stroke-width="4"/><path d="M393 138Q414 86 477 108Q522 98 546 165L557 142L533 93L425 85Z" fill="#372e36" stroke="#402d2a" stroke-width="0"/><path d="M387 131Q378 100 394 75L430 12Q469 3 532 31L537 77L511 73L538 104Q467 74 387 131Z" fill="#2e2a35" stroke="#402d2a" stroke-width="4"/><path d="M400 80L432 17L514 32L445 44Z" fill="#4e4550" stroke="#402d2a" stroke-width="0"/><path d="M386 113Q450 70 526 94M442 44L452 85" fill="none" stroke="#847078" stroke-width="2"/><path d="M397 145Q414 126 431 137Q417 132 397 145M464 133Q484 108 511 133Q481 119 464 133" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><path d="M399 162Q415 144 431 163Q414 153 399 162M460 158Q479 133 507 148Q485 145 460 158" fill="#402d2a" stroke="#402d2a" stroke-width="3"/><ellipse cx="412" cy="173" rx="13" ry="7" fill="#f29671" stroke="#402d2a" stroke-width="0"/><ellipse cx="502" cy="163" rx="19" ry="9" fill="#f29671" stroke="#402d2a" stroke-width="0"/><path d="M419 191Q444 200 474 179Q455 226 419 191" fill="#993932" stroke="#402d2a" stroke-width="3"/><path d="M426 194Q447 199 466 186" fill="none" stroke="#fff6db" stroke-width="5"/><path d="M411 188Q425 179 441 182Q454 173 477 175Q456 176 442 185Q427 182 411 188Z M442 228L448 237L452 231L458 238L470 222Q453 230 442 228" fill="#402d2a" stroke="#402d2a" stroke-width="2"/>';
  const tada='<path d="M210 192C166 44 409 28 401 193C402 232 353 266 317 266Q251 262 227 226C193 232 184 184 210 192Z" fill="#ffe0bb" stroke="#402d2a" stroke-width="4"/><path d="M221 138Q264 62 350 106Q281 86 221 138" fill="#fff0d2" stroke="#402d2a" stroke-width="0"/><path d="M207 204L218 212M338 201l4 6 -4 1" fill="none" stroke="#c98462" stroke-width="2"/><ellipse cx="267" cy="211" rx="16" ry="7" fill="#f6ab87" stroke="#402d2a" stroke-width="0"/><ellipse cx="375" cy="203" rx="13" ry="7" fill="#f6ab87" stroke="#402d2a" stroke-width="0"/><path d="M245 156Q248 150 260 154L307 167Q274 164 245 156M353 155Q384 136 392 144Q377 146 353 155" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><path d="M265 182q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="295" cy="190" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="297" cy="188" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M349 173q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="379" cy="181" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="381" cy="179" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M317 231Q336 231 346 225" fill="none" stroke="#402d2a" stroke-width="3"/>';
  const hat='<path d="M387 131Q378 100 394 75L430 12Q469 3 532 31L537 77L511 73L538 104Q467 74 387 131Z" fill="#2e2a35" stroke="#402d2a" stroke-width="4"/><path d="M400 80L432 17L514 32L445 44Z" fill="#4e4550" stroke="#402d2a" stroke-width="0"/><path d="M386 113Q450 70 526 94M442 44L452 85" fill="none" stroke="#847078" stroke-width="2"/>';
  const broEyes='<path d="M399 162Q415 144 431 163Q414 153 399 162M460 158Q479 133 507 148Q485 145 460 158" fill="#402d2a" stroke="#402d2a" stroke-width="3"/>';
  const tadaEyes='<path d="M265 182q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="295" cy="190" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="297" cy="188" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/><path d="M349 173q16 8 37 0q-15 8 -37 0" fill="#402d2a" stroke="#402d2a" stroke-width="2"/><ellipse cx="379" cy="181" rx="6" ry="8" fill="#402d2a" stroke="#402d2a" stroke-width="0"/><ellipse cx="381" cy="179" rx="1.7" ry="2" fill="#fff3cf" stroke="#402d2a" stroke-width="0"/>';
  const smile='<path d="M419 191Q444 200 474 179Q455 226 419 191" fill="#993932" stroke="#402d2a" stroke-width="3"/><path d="M426 194Q447 199 466 186" fill="none" stroke="#fff6db" stroke-width="5"/>';
  function head(b,h,closed,quiet){
    let face=b?bro.replace(hat,group('id="cap"',hat)):tada;
    if(b&&h)face=face.replace(hat,group('transform="translate(477 116) scale(3.95 2.45) translate(-467 -248)"',SanjoWardrobe.cap(h)));
    if(closed)face=face.replace(b?broEyes:tadaEyes,b?path('M399 160q14 12 30 0M461 155q22 12 44 -4','none',4):path('M268 183q17 12 34 0M355 175q14 10 30 -3','none',4));
    else face=face.replace(b?broEyes:tadaEyes,group('class="dg-blink"',b?broEyes:tadaEyes));
    if(b&&(quiet||closed))face=face.replace(smile,path('M430 197q12 3 23 -2','none',3));
    return group('transform="scale(.49) translate('+(b?'-482 -230':'-305 -264')+')"',face);
  }
  function cat(pose){
    const shut=pose==='sleep';
    return wrap(group('class="dg-breath"',
      path('M18 -9Q58 -5 42 -39Q37 -45 34 -38Q41 -20 20 -23','#bd7646')+
      oval(5,-18,34,18,'#fffaeb')+oval(16,-26,12,9,'#db8743',0)+
      path('M-39 -21L-41 -46L-27 -35L-10 -36L2 -46L1 -24C8 2 -46 2 -39 -21','#fff8e5')+
      path('M-38 -41L-23 -33L-35 -24Z','#d78336',0)+
      (shut?path('M-33 -21q4 4 8 0M-16 -21q4 4 8 0'):oval(-29,-21,2,3,ink)+oval(-12,-21,2,3,ink))+
      path('M-23 -16l3 2 3 -2')),'scale(1.16)');
  }
  function person(id,pose,look,dir=1,moment='',outdoor=false){
    const b=id==='bro', [cloth,shade]=b?look.palette:['#40424e','#272936'];
    const [,h,motif,,token]=look.v;
    const standing=outdoor||['walk','stand','gather'].includes(pose),walk=pose==='walk';
    const rest=['sleep','doze','recline'].includes(pose),pray=pose==='pray';
    const pen=['write','paint'].includes(pose),book=['read','air'].includes(pose);
    const reach=['offer','gather','pet','play','sleeve','flowers'].includes(pose);
    const drink=['tea','eat'].includes(pose);
    const hand=(x,y)=>oval(x,y,8,6,skin);
    let feet='';
    if(standing)for(const i of [-1,1])feet+=group('class="'+(walk?'dg-step':'')+(i<0?' reverse':'')+'"',
      oval(i*18,-6,13,6,white)+path('M'+(i*18-11)+' -36v26h23v-26Z',shade));
    let body=path('M-57 -8Q-54 -81 -18 -86H19Q54 -80 59 -10Q55 1 0 0Q-47 2 -57 -8Z',cloth,2.7)+
      path('M-54 -9Q-6 -27 43 -11L18 -9L37 -6Q-19 2 -54 -9',shade,0)+
      path('M-22 -85L0 -48L22 -85Z',white)+path('M-12 -86L2 -66L13 -86',skin);
    if(!b)body+=path('M20 -83Q4 -55 -32 -32L-13 -17Q23 -38 40 -67Z','#a18a72')+
      path('M30 -76Q17 -51 -25 -25M7 -64L23 -48M-13 -47L3 -31','none',1.3);
    else{
      body+=`<path d="M0 -52Q-26 -71 -22 -51Q-19 -44 0 -52Q19 -72 22 -54Q22 -45 0 -52L-8 -25M0 -52L8 -25" stroke="${look.trim}" stroke-width="3" fill="none"/>`;
      if(motif!==5)body+=group('transform="translate(-33 -61)" stroke="'+white+'" fill="none"',path(['M-6 -2h12M-6 2h12','M0 0C-16 -3 1 -15 0 0C5 -15 16 1 0 0C13 10 -6 14 0 0','M-7 3Q0 -10 7 3M-4 4Q0 -4 4 4','M-6 0L0 -6L6 0L0 6Z','M-4 0h1M0 3h1M4 -4h1'][motif]));
      if(token===2)body+=path('M12 -61l-7 -5 6 1 2 -9 3 8 7 -4 -4 8Z','#ed802b',1);
    }
    const sleeve=path('M-40 -52Q-70 -16 -38 -13L-10 -18L-14 -36Q-32 -30 -26 -46',cloth);
    body+=sleeve+path('M41 -50Q66 -19 35 -13L10 -17L15 -36Q32 -30 28 -47',cloth);
    if(walk)body+=group('class="dg-step"',path('M-44 -49Q-67 -15 -44 -13L-29 -19L-28 -44',cloth));
    const face=group(`transform="translate(${moment==='lean'?3:0} -80) rotate(${moment==='lean'?12:pen||book?6:0}) scale(${b?-1:1} 1)"`,head(b,h,rest||pray,pen||book));
    body+=group('class="'+(rest||pray||book||pen?'dg-nod':'dg-breath')+'"',face);
    if(book||pen)body+=path('M-27 -35Q7 -25 47 -38L54 -10Q17 0 -25 -8Z',white)+path('M-18 -28v13m7 -12v14m7 -13v12m7 -11v13m7 -13v13m7 -13v13','none',1)+hand(-25,-25);
    if(pose==='paint')body+=oval(5,-22,7,8,'#a94736',0)+path('M-7 -12Q0 -22 16 -15','none',1);
    if(pen)body+=group('class="dg-pen"',path('M39 -63L24 -18','none',4)+path('M24 -18l-2 6')+hand(35,-36));
    else if(book)body+=hand(49,-24);
    else if(drink)body+=group('class="dg-tea"',path('M-7 -34Q-4 -10 20 -16Q33 -17 33 -34Z',b?'#b8cfbd':'#ae5540')+oval(13,-34,20,4,pose==='tea'?'#9c854c':white)+hand(-7,-27)+hand(32,-27));
    else if(pray)body+=group('class="dg-nod"',oval(7,-50,6,14,skin)+oval(16,-50,5,14,skin));
    else if(reach)body+=group('class="dg-paw"',path('M31 -51Q56 -39 72 -34L69 -16Q30 -13 25 -32',cloth)+hand(74,-29)+(pose==='offer'?oval(78,-39,7,6,'#dc8990'):''));
    else body+=hand(-8,-25);
    if(pray||b&&token===1)for(let i=0;i<9;i++)body+=oval(12+8*Math.cos(i*.7),(pray?-37:-22)+9*Math.sin(i*.7),2,2,'#be9059',1);
    return wrap(feet+group(`transform="translate(0 ${standing?-28:0})"`,body),`scale(${dir} 1)`);
  }

const titles=['只许一下','乌帽子歪了','春 · 摘梅','夏 · 分风','秋 · 一叶','冬 · 听书','偷看半卷','最后一块','反摸脑袋','两盏茶','猫使者','雨中牵袖','晨茶','柳叶簪','学舌','装睡','先来后到']
const cloth=[['#905470','#63364e'],['#41685c','#27493e'],['#aa523d','#713629'],['#49557b','#333c5e']]
function create(root,act=0,outfit=null){
const caption={};
const el=id=>root.querySelector('#'+id)||caption,tr=(id,v)=>el(id).setAttribute('transform',v)
const look=outfit||{palette:['#905470','#63364e'],v:[0,0,1,0,0],trim:'#f8d796'}
el('little').innerHTML=person('tada','read',look)
el('big').innerHTML=person('bro','sit',look,-1)
for(const id of ['little','big']){
 const h=el(id).querySelector('.dg-nod,.dg-breath')
 h.id=id+'Face';el('heads').append(h)
}
el('kitten').innerHTML=cat(act===5?'sleep':'sit')
function frame(t,no=false,scene=act){
 act=scene
 if(act===8&&el('heads').previousElementSibling!==el('sleeves'))el('heads').before(el('sleeves'))
 else if(act!==8&&el('heads').previousElementSibling===el('sleeves'))el('heads').after(el('sleeves'))
 const spring=act===2,fan=act===3,leaf=act===4,sleep=act===5;
 const ease=(a,b)=>{let x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
 const span=(a,b,c,d)=>ease(a,b)-ease(c,d)
 const move=span(.2,1.4,7.35,8.8), reach=act<3?span(1.35,2.35,4.1,5.15):0
 const nod=act>2?0:span(2.3,2.65,4.05,4.6),rub=nod*Math.sin((t-2.3)*7)
 const ret=no?span(5.1,5.95,6.45,7.25):0
 const tilt=no?span(5.91,6.28,8,8.7):0
 const b=312-(fan?25:sleep?57:53)*move,y=222-4*Math.abs(Math.sin(move*2*Math.PI))
 const a=151,dy=nod*8+rub*1.4
 tr('little','translate(151 222)')
 tr('big',`translate(${b} ${y})`)
 tr('littleFace',`translate(151 ${222+dy}) rotate(${-8*move+nod*9+ret*5} 0 -80)`)
 tr('bigFace',`translate(${b} ${y-2*nod*Math.sin(t*11)}) rotate(${-9*reach+tilt*12} 0 -80) scale(-1 1)`)
 if(act<2)swap(0,t<1?4:t<2.4?0:t<4.3?3:no&&t>5.7?7:t<5.6?2:1)
 if(act<2)swap(1,t<1.4?4:t<2.3?7:t<4.6?0:no&&t>5.9?(t<7?2:3):1)
 tr('cap',`rotate(${tilt*24} 475 107)`)
 const sleeves=[],hands=[]
 function arm(x,y,u,v,k,d,c){
  const mid=x+(u-x)*.54+d*28*k,low=(y+v)*.5+12-50*k
  sleeves.push(path(`M${x-10} ${y} Q${mid-12} ${low+24*d*k} ${u-9} ${v+2}L${u+10} ${v+2}Q${mid+20} ${low-19*d*k+12} ${x+13} ${y+15}Z`,c))
  hands.push(oval(u,v+5,11,5,white)+oval(u,v,12,7,skin))
 }
 arm(b-35,y-52,b-15-(b-180)*reach+rub*9,y-25-(y-25-48)*reach+dy-28*Math.sin(reach*Math.PI),reach,1,look.palette[0])
 el('little').querySelector('ellipse:last-child').style.opacity=1-ret; if(ret>0)arm(186,171,199+35*ret,198-144*ret,ret,-1,'#40424e')
 const extra=[]
 const pose=(x,y,r,art)=>group(`transform="translate(${x} ${y}) rotate(${r})"`,art)
 if(spring||leaf){
  const drop=ease(.05,spring?1.8:2.6),take=spring?ease(4.08,5.15):0
  let x=(spring?166:153)+32*Math.sin(drop*6.28),v=-14+61*drop
  if(spring&&t>=2.34&&t<4.08){x=165+rub*9;v=47+dy}
  if(t>=4.08&&spring){x=b-15-(b-180)*reach+rub*9;v=y-25-(y-25-48)*reach+dy-28*Math.sin(reach*Math.PI)-1-9*take}
  extra.push(pose(x,v,drop*380+take*70,spring?'<use href="#dgPlum" transform="scale(.46)"/>':path('M0 6L-11 5L-6 1L-14-7L-4-4L0-16L5-4L14-8L8 1L13 4L1 6L0 10Z','#c4542c',1)))
  swap(0,t<2?4:t<4?0:spring?5:t<6?3:2)
  swap(1,t<2?1:t<5?0:spring?5:4)
  el('line').textContent=spring?(t<2?'梅花落了一朵。':t<5?'尊氏　「别动。」':'直义　「……原来真有花。」'):(t<3?'一叶落。':t<6?'尊氏　「嗯，倒很相衬。」':'直义　「兄上，你看了多久了？」')
 }
 if(fan){
  const cool=span(2.2,3.6,6.6,8),wave=Math.sin(t*7)
  const x=b-38-20*cool,v=162-7*wave
  sleeves.length=hands.length=0
  arm(b-32,175,x,v,.15,1,look.palette[0])
  extra.push(pose(x,v,12+wave*15-22*cool,path('M0 3V-52','none',3)+path('M0-12L-32-52Q0-77 32-52Z','#f4d694')+path('M0-12L-17-59M0-12V-64M0-12L17-59','none',1)+oval(0,0,8,6,skin)))
  if(cool>.5)extra.push(group('fill="none" stroke="#fffce9" opacity=".8"',path('M205 120q-12-6-21 0m19 7h-12','none',1.5)))
  swap(0,cool>.6?1:3);swap(1,cool>.6?0:6)
  el('line').textContent=t<3?'蝉声一阵紧过一阵。':t<6?'直义　「兄上不热了么？」':'尊氏　「扇子又不认人。」'
 }
 if(sleep){
  const lean=span(1.8,3.6,6.9,8.3)
  tr('bigFace',`translate(${b-8*lean} ${y+15*lean}) rotate(${-13*lean} 0 -80) scale(-1 1)`)
  swap(0,t<3?4:t<5?0:1);swap(1,lean>.4?6:1)
  el('line').textContent=t<3?'尊氏　「再读一行给我听……」':t<6?'直义　「这一行已经读了三遍。」':'猫也来听第四遍。'
 }
 if(act>=6){
  const beat=span(1.2,2.8,5,6.7),answer=span(3.4,4.6,7.4,8.7)
  const lean=act===6?beat*19:act===8?beat*21:act===15?20*(1-answer):0
  const shy=[9,10,11,12].includes(act)
  const gap=shy?48*(1-answer)*move:0
  const shift=act===6?-28*answer:0
  tr('little',`translate(${151+shift} 222)`)
  tr('littleFace',`translate(${151+shift} 222) rotate(${-10*answer} 0 -80)`)
  tr('big',`translate(${b+gap} 222)`)
  tr('bigFace',`translate(${b+gap-lean} ${222+lean}) rotate(${-lean} 0 -80) scale(-1 1)`)
  sleeves.length=hands.length=0
  swap(0,t<3?4:t<5?0:shy||act===8||act===15?1:2)
  swap(1,act===15&&t<4?6:t<3?shy?3:7:t<5?2:shy?0:3)
  const beats=[
   ['尊氏　「后来呢？」','直义把书移开了半尺。','尊氏　「……我等你读完。」'],
   ['还剩最后一块。','直义　「兄上。」','直义　「嘴角。另一边。」'],
   ['尊氏　「让我看看……」','直义先伸了手。','直义　「原来这样有趣。」'],
   ['尊氏　「茶搁在这里？」','直义把书箱往旁边挪了挪。','直义　「坐过来些。」'],
   ['尊氏　「它说它想你了。」','直义　「方才它一直在我这里。」','直义　「兄上也坐吧。」'],
   ['檐下的雨，落得正密。','尊氏牵了一下他的袖子。','直义没有走。'],
   ['清早，直义取出了那只旧碗。','直义　「兄上，茶要凉了。」','尊氏　「这就来。」'],
   ['尊氏　「今日添一根。」','直义　「……兄上。」','柳叶成了书签。'],
   ['尊氏　「兄上，须得静心。」','尊氏　「像不像你？」','直义翻了一页。'],
   ['直义　「兄上？兄上？」','直义　「那点心便由我……」','尊氏　「醒了！」'],
   ['尊氏　「我的坐垫呢？」','直义往旁边一指。','直义　「它先来的。」']
  ]
  el('line').textContent=beats[act-6][t<3?0:t<5?1:2]
  if(act===8||act===11||act===16){
   const p=act===8?span(1.6,2.8,4.4,5.5):answer
   const left=act===16
   arm(left?117:185,172,left?120-40*p:198+(act===8?44:34)*p,198-(act===8?139:20)*p,p*.24,left?-1:1,'#40424e')
  }
  if(act===7||act===15){
   extra.push(oval(237,232,28,7,'#8db1a5'))
   const eat=act===7?ease(1.5,2.8):0
   if(eat<1)extra.push(oval(237,225-eat*97,14,8,'#d2994a'))
   if(eat===1)extra.push(oval(b-15,129,3,3,'#db9945',1))
  }
  if(act===9||act===12){
   for(const x of [185,245]){
    const u=x+(act===9?50:-30)*(1-ease(.5,3))
    extra.push(pose(u,224,0,path('M-15 0Q-12 23 11 13L16 0Z',x===185?'#89b6a8':'#a94e35')+oval(0,0,15,4,'#ac9246')+path('M0-6q-7-6 0-13','none',1)))
   }
   if(act===9)extra.push(pose(202-100*answer,197-46*answer,0,path('M-24 0H24V20H-24Z','#86412c')+path('M-25 0H25V6H-25Z','#b86440')))
  }
  if(act===13){
   const pick=ease(4.1,5.7)
   const x=165+16*pick,y=48+146*pick
   if(t<4)arm(b-35,170,b-16-78*beat,195-147*beat,beat,1,look.palette[0])
   if(t>2.6)extra.push(pose(x,y,18+60*pick,path('M-20 0Q-1-16 21 0Q0 6-20 0','#85a260')))
  }
  if(act===14)extra.push(pose(151,202,-80*span(4,5,5,6),path('M0 0L44-11V13L0 16Z',white)))
 }
 el('extra').innerHTML=extra.join('')

 el('sleeves').innerHTML=sleeves.join('')
 el('hands').innerHTML=hands.join('')
 const paw=act>1?0:span(4.6,5.4,6.8,7.55)
 tr('kitten',`translate(${69+9*paw} 229) scale(-.82 .82)`)
 el('imitate').innerHTML=path(`M78 224q16 9 ${22+17*paw} ${-2-16*paw}l-5-7Q93 217 78 214`,'#fff8e5')+oval(97+17*paw,217-16*paw,6,5,'#fff8e5')
 if(act>1){el('imitate').innerHTML=''
  const p=sleep?ease(1.2,4.6):fan?span(2,4,6,8):leaf?span(3,4,5,7):span(4,5,7,8)
  tr('kitten',`translate(${69+(sleep?135:14)*p} ${229+13*p-5*Math.abs(Math.sin(p*12))}) scale(-.82 ${.82+.02*Math.sin(t*4)})`)
 }
 if(act===16)el('weather').innerHTML=oval(69,235,46,10,'#be8b69')
 if(act===10||act===16){
  const x=act===10?280-76*ease(1,5):69
  tr('kitten',`translate(${x} 238) scale(-.82 .82)`)
 }
 tr('joy',`translate(203 ${56-21*nod}) scale(${nod*.63})`)
 if(act<2)el('line').textContent=t<1.4?'尊氏　「直义，在看什么？」':t<2.5?'直义　「兄上……？」':t<4.55?'直义　「只许摸一下。」':no?(t<6?'直义　「那么，失礼了。」':'尊氏　「哎！我的乌帽子！」'):(t<5.4?'直义　「方才分明是两下。」':'直义　「……你也要摸？」')
}

const keep=[tada.split('<path d="M245 156')[0],bro.split('<path d="M397 145')[0]]
const beard=bro.slice(bro.indexOf('<path d="M411 188'))
function face(b,i){
 const x=b?449:326,y=b?156:184
 const line=(d,w=4)=>path(d,'none',w)
 const eye=(side)=>{
  const pupil=(r,dx=0)=>oval(dx,1,r,r*1.16,ink,0)+oval(dx-3,-3,2.7,2.7,white,0)
  const up=line('M-16 3Q0-16 16 3',5),sleep=line('M-16 0Q0 11 16 0')
  const flat=line('M-17 -3q16 5 34 0')+pupil(6,b?-7:8)
  const wide=oval(0,0,13,15,'#fff6dc',2.4)+pupil(5)
  const shy=line('M-15 -3L0 2 15-4')+line('M-12 15l-5 7m14-7-5 7m15-7-5 7',2)
  const sock=b?[up,pupil(12,-2),wide,pupil(10)+oval(0,11,12,4,'#91cfdf',1),flat,shy,sleep,side<0?up:pupil(10)]:[flat,up,line('M-17-4L16 1')+pupil(5),sleep,line('M-16 0h32',5),shy,sleep,side>0?flat:up]
  const a=(b?[0,8,-7,16,-13,5,7,-6]:[-9,1,-17,10,-2,9,4,-14])[i]*side
  return group(`transform="translate(${side*(b?35:42)} 0)"`,group(`transform="translate(0 ${i===2?-27:-22}) rotate(${a})"`,line(b?'M-17 2Q1-10 17 0':'M-20 0Q-7-3 18 0',4.8))+sock[i])
 }
 const lips=[line('M-14 0Q0 2 14-3'),line('M-15-2Q0 12 15-2'),path('M-13-3Q-3-12 14-3L12 8H-12Z','#b44a42',3),line('M-13 3Q0-5 13 2'),line('M-11 0H11'),line('M-10 2l6-4 6 4 7-4',3),oval(0,3,6,7,'#a84a40',3),line('M-14-2Q4 9 16-7')]
 const mouth=b?[smile,oval(444,198,6,5,'#ac5740',3),oval(445,201,12,14,'#aa443c',3),line('M429 204Q444 188 461 202'),line('M427 195Q452 211 468 187'),smile,oval(446,201,10,14,'#914737',3),smile][i]:group('transform="translate(332 229) rotate(-6)"',lips[i])
 const marks=i===2&&!b?'<path d="M251 124q12 1 12-12m7 0q0 11 12 12m-31 7q12 0 12 12m7 0q0-12 12-12" stroke="#bc4936" stroke-width="4" fill="none"/>':i===6?group(`transform="translate(${b?513:252} ${b?191:138})"`,line('M0-10h15L1 5h15',3)):i===3&&!b?path('M239 144Q222 167 239 168Q255 167 239 144','#95cad0',2):''
 return group(`transform="translate(${x} ${y}) rotate(-6)"`,eye(-1)+eye(1))+mouth+marks
}
function swap(b,i){
 const target=el(b?'bigFace':'littleFace').firstElementChild.firstElementChild
 if(target.dataset.mood==i)return
 target.dataset.mood=i
 target.innerHTML=keep[b].replace(hat,group('id="cap"',look.v[1]?group('transform="translate(477 116) scale(3.95 2.45) translate(-467 -248)"',SanjoWardrobe.cap(look.v[1])):hat))+face(b,i)+(b?beard:'')
}
return {frame,look,el}
}
function player(){
const {frame:draw,look,el}=create(document)
const paper=el('paper'),original=paper.innerHTML
let act=0,pos=0,last=0,running=true,bag=[]
function setup(){
 look.palette=cloth[el('color').selectedIndex-1]||cloth[[0,2,0,1,2,3][act]??act%4]
 el('big').innerHTML=person('bro','sit',look,-1)
 el('big').querySelector('.dg-breath').remove()
 const season=act===11?1:act>5?0:Math.max(0,act-2)
 paper.innerHTML=original
 if(season){
 const colors=[[],['#ebf2da','#ffdf90','#88b69a','#477f69','#d4bb88'],['#fce6bf','#f8bd72','#d49a54','#98523a','#dcb581'],['#e8edf1','#fff7d5','#b4c4cc','#7d9495','#edece6']][season]
 Array.from(paper.children).slice(0,5).forEach((n,i)=>n.setAttribute('fill',colors[i]))
 paper.querySelectorAll('use').forEach(n=>{
 const x=n.getAttribute('x'),y=n.getAttribute('y')
 n.insertAdjacentHTML('beforebegin',group('transform="translate('+x+' '+y+') rotate('+x+')"',season===3?oval(0,0,15,6,'#fff',0):path('M0 0Q-14-27 24-33Q28-7 0 0M0 0Q-22-20-35 1Q-19 16 0 0',season===2?'#bd512e':'#4a8564',0)))
 n.remove()
})
 paper.lastElementChild.setAttribute('fill',season===3?'white':season===2?'#b44a2a':'#67a36e')
 }
 el('kitten').innerHTML=cat(act===5?'sleep':'sit')
 el('count').textContent='第 '+(act+1)+' 幕　'+titles[act]
 document.querySelectorAll('nav button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===act))
}
function paintAt(t){
 pos=t;draw(t,act===1,act);el('seek').value=t
 if(act===16)return
 if(act===11){
  el('weather').innerHTML=Array.from({length:42},(_,i)=>path(`M${i*39%408} ${(i*47+t*95)%205}l-4 10`,'none',.65)).join('')
  return
 }
 el('weather').innerHTML=Array.from({length:act===5?32:7},(_,i)=>{
 const x=(47+i*91+13*Math.sin(t+i))%400,y=(i*67+t*(12+i%4))%270
 return act===5?oval(x,y,1.6,1.6,'white',0):group(`transform="translate(${x} ${y}) rotate(${t*62+i*8})"`,path('M0 0Q-6-4 0-9Q6-4 0 0',act===4?'#c8592d':act===3?'#60936a':'#f1b1a0',0))
 }).join('')
}
function run(on){running=on;last=performance.now();el('pause').textContent=on?'暂停':'播放'}
function select(i){act=i;setup();paintAt(0);run(true)}
function next(){
 bag=bag.filter(i=>i!==act)
 if(!bag.length)bag=titles.map((_,i)=>i).filter(i=>i!==act)
 select(bag.splice(Math.floor(Math.random()*bag.length),1)[0])
}
function animate(now){
 if(running&&now-last>33){
  paintAt(Math.min(9,pos+Math.min(.12,(now-last)/1000)));last=now
  if(pos>=9){if(el('auto').checked)next();else run(false)}
 }
 requestAnimationFrame(animate)
}
titles.forEach((name,i)=>{const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>select(i);document.querySelector('nav').append(btn)})
el('pause').onclick=()=>{if(pos===9)paintAt(0);run(!running)}
el('again').onclick=()=>select(act)
el('next').onclick=next
el('sub').onchange=()=>el('line').style.visibility=el('sub').checked?'visible':'hidden'
el('color').onchange=()=>{setup();paintAt(pos)}
el('seek').oninput=()=>{run(false);paintAt(+el('seek').value)}
select(0);requestAnimationFrame(animate)
if(matchMedia('(prefers-reduced-motion: reduce)').matches)run(false)
}

const layers=`<g id="weather" stroke="none"/><g id="little"/><g id="big"/><g id="heads"/><g id="sleeves"/><g id="hands"/><g id="kitten"/><g id="imitate"/><g id="extra"/><g id="joy" stroke="none" fill="#bb513e"><path d="M0 0C-27-19-5-27 0-16C10-33 25-17 0 0"/></g></g>`
const flowers='<defs><g id="dgPetal"><path d="M0 0Q-18-17-5-23L0-20L5-23Q18-17 0 0" fill="#fff9ec" stroke="#cf8d78" stroke-width="1.5"/></g><g id="dgPlum"><use xlink:href="#dgPetal"/><use xlink:href="#dgPetal" transform="rotate(72)"/><use xlink:href="#dgPetal" transform="rotate(144)"/><use xlink:href="#dgPetal" transform="rotate(216)"/><use xlink:href="#dgPetal" transform="rotate(288)"/><circle r="6" fill="#eaa54d"/></g></defs>'
// A visual aside only. Never move an actor, advance the clock or write a diary.
function choose(h,g){
 const a=h?.actors?.['尊氏'],b=h?.actors?.['直义']
 const memory=h?.banter
 const current=memory&&memory.slot===h.cursor&&memory.date===g.date
 if(memory?.pending&&!current&&h.cursor-memory.slot<=192)return -1
 const available=p=>p?.status==='active'&&p.scene==='veranda'&&(['rest','look','reading'].includes(p.id)||(current&&p.id==='tea'))
 if(!available(a)||!available(b)||h.invitation||!['morning','noon','afternoon'].includes(g.period))return -1
 if(current){
  // A recorded aside is not permission to interrupt a new activity.
  if(![a,b].every(p=>['rest','look','tea'].includes(p.id)))return -1
  const act=memory.act
  if(!Number.isInteger(act)||act<6||act>16)return -1
  const cat=h.garden?.cat
  if([10,16].includes(act)&&!(cat?.scene==='veranda'&&cat.action==='near'))return -1
  if(act===11&&g.weather.kind!=='rain')return -1
  if(act===12&&g.period!=='morning')return -1
  return act
 }
 const key=Math.max(a.since,b.since)
 if(!Number.isInteger(key))return -1
 const season=g.season.name, dry=!['rain','snow'].includes(g.weather.kind)
 if(key%3!==0){
  if(dry&&['bloom','fall'].includes(h.culture?.plum?.stage))return 2
  if(season==='夏'&&dry)return 3
  if(season==='秋'&&dry)return 4
  if(season==='冬')return 5
 }
 return key%5===0?1:0
}
function mount(box,stage,rigs){
 const shelf=document.createElement('details'),label=document.createElement('summary')
 shelf.id='dangoTheater'
 label.textContent='团子小剧场 · 四季与和好'
 const note=document.createElement('p')
 note.textContent='这里可以点播和试衣。院里的人照常过自己的日子。'
 const frame=document.createElement('iframe')
 frame.title='团子小剧场'
 frame.style.cssText='display:block;width:100%;height:min(850px,80vh);border:0'
 const link=document.createElement('a')
 link.href='theater.html?v=3';link.target='_blank';link.rel='noopener';link.textContent='单独打开小剧场'
 shelf.append(label,note,link);box.append(shelf)
 box.addEventListener("toggle",()=>{if(!box.open)shelf.open=false})
 shelf.ontoggle=()=>{
  if(box.open&&shelf.open){frame.src=link.href;shelf.append(frame)}
  else frame.remove()
 }
 const layer=document.createElementNS(stage.namespaceURI,'g')
 layer.id='dangoAside'
 layer.setAttribute('pointer-events','none')
 layer.setAttribute('transform','translate(174 196) scale(.8)')
 layer.setAttribute('stroke',ink)
 layer.setAttribute('stroke-width','2')
 layer.setAttribute('stroke-linejoin','round')
 layer.setAttribute('stroke-linecap','round')
 rigs.cat.actor.before(layer)
 let active=null,seen=null
 function stop(){
  if(!active)return
  cancelAnimationFrame(active.raf)
  for(const node of active.hidden)node.style.removeProperty('visibility')
  layer.replaceChildren();delete layer.dataset.act;active=null
 }
 return (allowed,h,g,catHere)=>{
  const id=allowed?choose(h,g):-1
  const key=id<0?null:g.date+'/'+id+'/'+(id>=6?h.cursor:Math.max(h.actors['尊氏'].since,h.actors['直义'].since))
  if(active&&(key!==active.key||active.cat!==catHere||document.hidden))stop()
  if(([10,16].includes(id)&&!catHere)||!key||active||seen===key||document.hidden)return
  seen=key
  const hidden=[rigs.bro.doll,rigs.tada.doll]
  if(catHere)hidden.push(rigs.cat.doll)
  layer.innerHTML=flowers+layers
  const view=create(layer,id,SanjoWardrobe.current(h,g))
  layer.dataset.act=id
  for(const name of ['kitten','imitate'])view.el(name).style.display=catHere?'':'none'
  // The close view has its own CSS for the main dolls.
  for(const n of layer.querySelectorAll('[class]'))n.removeAttribute('class')
  for(const node of hidden)node.style.visibility='hidden'
  const start=performance.now()
  active={key,cat:catHere,hidden}
  function step(now){
   if(now-start>=9000){stop();return}
   view.frame((now-start)/1000,id===1)
   active.raf=requestAnimationFrame(step)
  }
  step(start)
 }
}
const api={mount,choose,player}
if(typeof module!=='undefined')module.exports=api
else root.SanjoTheater=api

})(globalThis)
