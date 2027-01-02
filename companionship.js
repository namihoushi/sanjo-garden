// Presentation of voluntary company, derived from the existing world clock.
(function(root){
  'use strict';
  const leisure = new Set(['rest','tea','look']);
  function roll(seed){
    let n=2166136261;
    for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619);
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function current(s,g){
    const minutes=g.minutes;
    if(s.story || s.storyCaption || s.away?.bro || s.away?.tada || !Number.isFinite(minutes))return null;
    const seed=s.livingHistory?.seed || '';
    if((g.period==='night'||g.period==='dawn') && (minutes>=21*60||minutes<450)){
      const day=Math.floor(Date.parse(g.date)/864e5)-(minutes<720?1:0);
      const n=key=>roll(seed+day+':'+key);
      const asleep=(id)=>minutes>=21*60?minutes>=1290+45*n('bed-'+id):minutes<(id==='tada'?410:425)+30*n('wake-'+id);
      const bro=asleep('bro'),tada=asleep('tada');
      // the cat comes in some time between 21:15 and 22:20, so on some nights it is there before both fall asleep
      const cat=!s.away?.cat && n('cat-room')<.64 && (minutes>=1275+65*n('cat-at')||minutes<430);
      const near=bro&&tada&&minutes<430&&minutes>=155 && n('bro-shift')<.38 && n('tada-shift')<.58;
      if(bro||tada||cat)return {room:'bedroom',sleep:{bro,tada,cat,near}};
      // From 21:00 until the first of them falls asleep, both are already in the bedroom and awake: this is when
      // the bedroom night talks can happen (Claude, 2026-12-13; before this the window did not exist at all).
      if(minutes>=21*60)return {room:'bedroom',sleep:{bro:false,tada:false,cat:false,near:false}};
    }
    const a=s.livingHistory?.actors;
    const bro=a?.['尊氏'],tada=a?.['直义'];
    if(!bro||!tada||bro.status!=='active'||tada.status!=='active'||bro.scene!==tada.scene)return null;
    const room=bro.scene, bucket=Math.floor(minutes/15);
    const cat=s.livingHistory?.garden?.cat;
    const joins=cat?.scene===room && cat.action==='near' && !s.away?.cat;
    if(!['study','veranda'].includes(room))return null;
    if(joins && [bro.id,tada.id].includes('reading'))return {room,kind:'page',cat:true};
    // A separate quiet beat: when both are already resting, Tada may lean
    // first, and Bro may return the gesture a minute later. No activity change.
    // Keep it outside the normal six-minute encounter window and skip any
    // bucket in which an ordinary encounter was already eligible.
    const quietKey=seed+g.date+':'+bucket;
    const quietMinute=minutes%15;
    if(room==='veranda' && bro.id==='rest' && tada.id==='rest' &&
       ['morning','noon','afternoon'].includes(g.period) &&
       !s.livingHistory?.invitation && (quietMinute===8||quietMinute===9) &&
       (roll(quietKey+'bro')>.24||roll(quietKey+'tada')>.34) &&
       roll(quietKey+'quiet-shoulder')<.045 &&
       (quietMinute===8||roll(quietKey+'quiet-answer')<.55))
      return {room,kind:'lean',by:quietMinute===8?'tada':'bro',cat:joins};
    // When a real cat sleeps beside two independently resting brothers, a
    // later, quiet shoulder gesture may occur. Never wake or move the cat,
    // interrupt another activity, or replay a previous encounter in this slot.
    if(room==='veranda' && bro.id==='rest' && tada.id==='rest' &&
       ['morning','noon','afternoon'].includes(g.period) &&
       !s.away?.cat && cat?.scene===room && cat.action==='sleep' &&
       !s.livingHistory?.invitation && (quietMinute===11||quietMinute===12) &&
       (roll(quietKey+'bro')>.24||roll(quietKey+'tada')>.34) &&
       roll(quietKey+'quiet-shoulder')>=.045 &&
       roll(quietKey+'sleeping-cat-shoulder')<.075){
      const first=roll(quietKey+'sleeping-cat-who')<.5?'bro':'tada';
      if(quietMinute===11)return {room,kind:'lean',by:first,cat:false};
      const other=first==='bro'?'tada':'bro';
      if(roll(quietKey+'sleeping-cat-answer-'+other)<.55)
        return {room,kind:'lean',by:other,cat:false};
    }
    // After ordinary shoulder company has ended, the other brother may
    // choose a brief lean of his own after a quiet minute. Same slot, no
    // new invitation, no activity or memory mutation.
    const restSlot=s.livingHistory?.cursor;
    if(room==='veranda' && quietMinute===7 &&
       ['morning','noon','afternoon'].includes(g.period) &&
       !s.livingHistory?.invitation && Number.isSafeInteger(restSlot) &&
       [bro,tada].every(a=>a.id==='rest'&&Number.isSafeInteger(a.since)&&
         Number.isSafeInteger(a.until)&&a.since<=restSlot&&a.until>restSlot) &&
       roll(quietKey+'bro')<=.24&&roll(quietKey+'tada')<=.34 &&
       Math.floor(roll(quietKey+'kind')*3)===0 &&
       roll(quietKey+'lean-return')<.40){
      const first=roll(quietKey+'who')<.5?'bro':'tada';
      return {room,kind:'lean',by:first==='bro'?'tada':'bro',cat:joins};
    }
    if(room!=='veranda'||!leisure.has(bro.id)||!leisure.has(tada.id)||minutes%15>=6)
      return joins?{room,kind:'nearby',cat:true}:null;
    const key=seed+g.date+':'+bucket;
    if(roll(key+'bro')>.24 || roll(key+'tada')>.34)return joins?{room,kind:'nearby',cat:true}:null;
    const kind=['lean','sleeve','play'][Math.floor(roll(key+'kind')*3)];
    const by=roll(key+'who')<.5?'bro':'tada';
    // A resting recipient may answer a brief sleeve touch with a shoulder lean,
    // after a minute of space. This is the same encounter, not a new draw per frame.
    // Require two still-current rest activities; never interrupt a pending invitation.
    const h=s.livingHistory,slot=h?.cursor;
    if(kind==='sleeve' && minutes%15===2 && ['morning','noon','afternoon'].includes(g.period) &&
       !h.invitation && Number.isSafeInteger(slot) &&
       [bro,tada].every(a=>a.id==='rest'&&Number.isSafeInteger(a.since)&&
          Number.isSafeInteger(a.until)&&a.since<=slot&&a.until>slot) &&
       roll(key+'sleeve-lean-answer')<.45)
      return {room,kind:'lean',by:by==='bro'?'tada':'bro',cat:joins};
    // A sleeve touch is a brief gesture, not a six-minute hold.
    // End without requiring a reply, and yield to a pending invitation.
    if(kind==='sleeve'&&(minutes%15>=1||s.livingHistory?.invitation))
      return joins?{room,kind:'nearby',cat:true}:null;
    if(kind==='play'){
      // A little tease is an exchange, not a six-minute held pose.
      // The other brother can answer in kind, or simply go back to resting.
      // Both beats are derived from the same encounter, not a new random draw
      // per frame, and do not change either actor's activity or memory.
      const minute=minutes%15;
      if(minute<1)return {room,kind,by,cat:joins};
      const other=by==='bro'?'tada':'bro';
      if(minute<2&&roll(key+'reply-'+other)<(other==='bro'?.68:.58))
        return {room,kind,by:other,cat:joins};
      return joins?{room,kind:'nearby',cat:true}:null;
    }
    return {room,kind,by,cat:joins};
  }
  // Derive a brief smile from the same reciprocal encounter; never persist it.
  function afterPlay(s,g){
    if(!Number.isFinite(g.minutes)||g.minutes%15<1||g.minutes%15>=3||
       s.livingHistory?.invitation||!['morning','noon','afternoon'].includes(g.period))return false;
    const start=g.minutes-g.minutes%15;
    const first=current(s,{...g,minutes:start});
    const reply=current(s,{...g,minutes:start+1});
    return first?.kind==='play'&&reply?.kind==='play'&&first.by!==reply.by;
  }
  // A playful tug need not be answered by another tug. A resting recipient
  // can briefly smile, or simply keep resting. No touch, movement or memory.
  function quietPlaySmile(s,g,ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isFinite(g?.minutes)||
       g.minutes%15!==1||!['morning','noon','afternoon'].includes(g.period)||
       s.story||s.storyCaption||s.away?.bro||s.away?.tada)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||age<65000||age>=83000)return null;
    const actors=['尊氏','直义'].map(w=>h.actors?.[w]);
    if(!actors.every(a=>a?.status==='active'&&a.scene==='veranda'&&a.id==='rest'&&
       Number.isSafeInteger(a.since)&&a.since<=slot&&a.until>slot))return null;
    const first=current(s,{...g,minutes:g.minutes-1});
    if(first?.kind!=='play'||current(s,g)?.kind==='play')return null;
    const recipient=first.by==='bro'?'tada':'bro';
    const key=(h.seed||'')+g.date+':'+Math.floor(g.minutes/15);
    return roll(key+'quiet-play-smile-'+recipient)<.48?recipient:null;
  }
  // After a brief sleeve touch, the resting recipient may smile, without
  // touching back or changing seats. Derive only from this same live slot.
  function quietSleeveSmile(s,g,ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isFinite(g?.minutes)||
       g.minutes%15!==1||!['morning','noon','afternoon'].includes(g.period)||
       s.story||s.storyCaption||s.away?.bro||s.away?.tada)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||age<65000||age>=83000)return null;
    const actors=['尊氏','直义'].map(w=>h.actors?.[w]);
    if(!actors.every(a=>a?.status==='active'&&a.scene==='veranda'&&a.id==='rest'&&
       Number.isSafeInteger(a.since)&&a.since<=slot&&Number.isSafeInteger(a.until)&&a.until>slot))return null;
    const first=current(s,{...g,minutes:g.minutes-1});
    if(first?.kind!=='sleeve'||!['nearby',undefined].includes(current(s,g)?.kind))return null;
    const recipient=first.by==='bro'?'tada':'bro';
    const key=(h.seed||'')+g.date+':'+Math.floor(g.minutes/15);
    return roll(key+'quiet-sleeve-smile-'+recipient)<.42?recipient:null;
  }
  // The cat has its own choice: only a real nearby cat may bat at the air
  // after a playful encounter or a finished sleeve touch. This is a visual beat, not a new activity.
  function catPaw(s,g){
    if(!Number.isFinite(g.minutes)||g.minutes%15!==3||
       !['morning','noon','afternoon'].includes(g.period)||
       s.story||s.storyCaption||s.away?.cat||s.livingHistory?.invitation)return false;
    const cat=s.livingHistory?.garden?.cat;
    if(cat?.scene!=='veranda'||cat.action!=='near')return false;
    const first=current(s,{...g,minutes:g.minutes-3});
    const now=current(s,g);
    if(now?.kind!=='nearby')return false;
    const key=(s.livingHistory?.seed||'')+g.date+':'+Math.floor(g.minutes/15);
    if(first?.kind==='play')return roll(key+'cat-paw')<.55;
    // A nearby cat can also make its own small paw gesture after a sleeve
    // touch has finished. Only two still-current resting brothers qualify;
    // this is independent of whether the recipient chose a shoulder reply.
    const h=s.livingHistory,slot=h?.cursor;
    if(first?.kind!=='sleeve'||!Number.isSafeInteger(slot)||
       !Number.isSafeInteger(cat.changed)||cat.changed>slot||
       !['尊氏','直义'].every(w=>{
         const a=h.actors?.[w];
         return a?.status==='active'&&a.scene==='veranda'&&a.id==='rest'&&
           Number.isSafeInteger(a.since)&&Number.isSafeInteger(a.until)&&a.since<=slot&&a.until>slot;
       }))return false;
    return roll(key+'sleeve-cat-paw')<.35;
  }
  // One brother notices a real watching or nearby cat; the other may follow his
  // attention, or carry on resting. Pure presentation, no invitation state.
  function sharedCatAttention(s,g,people,cat,ms){
    if(!Number.isSafeInteger(ms)||ms<0||g?.minutes%15!==7||
       !['morning','noon','afternoon'].includes(g.period)||
       s.story||s.storyCaption||s.away?.bro||s.away?.tada||s.away?.cat)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||age<420000||age>=438000)return null;
    const animal=h.garden?.cat;
    if(animal?.scene!=='veranda'||!['watch','near','stretch','pounce'].includes(animal.action)||
       !Number.isSafeInteger(animal.changed)||animal.changed>slot||
       !cat?.visible||cat.action!==animal.action||![cat.x,cat.y].every(Number.isFinite))return null;
    // A fresh pounce may catch one resting person's eye. The cat remains
    // autonomous; reuse the existing gaze only, without contact or a new event.
    // A real stretch may catch just one resting person's eye, even alone.
    // Use the final displayed anchor (including a held visit position), not
    // the previous visitor's identity or an inferred touch. No forced turn.
    if(animal.action==='stretch'||animal.action==='pounce'){
      const pounce=animal.action==='pounce';
      if(animal.changed!==slot||age>=(pounce?428000:431000))return null;
      const candidates=(people||[]).filter(p=>{
        const who=p.id==='bro'?'尊氏':p.id==='tada'?'直义':null;
        const a=who&&h.actors?.[who];
        const dx=(cat.x-p.x)*p.toward;
        return who&&p.visible&&!p.company&&!p.amused&&!p.outdoor&&p.pose==='sit'&&
          [1,-1].includes(p.toward)&&[p.x,p.y].every(Number.isFinite)&&
          a?.status==='active'&&a.scene==='veranda'&&a.id==='rest'&&a.intent==='rest'&&
          Number.isSafeInteger(a.since)&&a.since<=slot&&Number.isSafeInteger(a.until)&&
          a.until>slot&&p.token===a.since&&dx>=48&&dx<=110&&Math.abs(cat.y-p.y)<=35;
      });
      const key=(h.seed||'')+':'+slot+(pounce?':cat-pounce-attention':':cat-stretch-attention');
      if(!candidates.length||roll(key)>=(pounce?.5:.4))return null;
      const first=candidates[Math.floor(roll(key+':first')*candidates.length)].id;
      return {first,observers:[first]};
    }
    // A near-cat must actually have chosen the inward-facing seat beside Tada.
    // The renderer places near cats to the right of their chosen companion.
    const friend=h.quiet?.cat;
    if(animal.action==='near'&&(friend?.id!=='tada'||friend.scene!=='veranda'||friend.changed!==animal.changed))return null;
    if(people?.length!==2)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    for(const [p,name,dir] of [[bro,'尊氏',-1],[tada,'直义',1]]){
      const a=h.actors?.[name];
      if(!p?.visible||p.company||p.amused||p.outdoor||p.toward!==dir||
         ![p.x,p.y].every(Number.isFinite)||
         a?.status!=='active'||a.scene!=='veranda'||!['rest','birds'].includes(a.id)||
         !(a.intent==='rest'||(name==='尊氏'&&a.id==='birds'&&a.intent==='project'))||
         !Number.isSafeInteger(a.since)||a.since>slot||a.until<=slot||
         p.token!==a.since||p.pose!==(a.id==='rest'?'sit':'watch')||
         Math.abs(cat.y-p.y)>35)return null;
      const dx=(cat.x-p.x)*dir;
      if(dx<48||dx>110)return null;
      if(animal.action==='near'&&name==='直义'&&(dx!==56||cat.y!==p.y+14))return null;
    }
    const key=(h.seed||'')+':'+slot+':shared-cat-attention';
    if(roll(key)>=.35)return null;
    const first=roll(key+':first')<.5?'bro':'tada';
    const second=first==='bro'?'tada':'bro';
    const observers=[];
    if(age<431000)observers.push(first);
    if(age>=425000&&roll(key+':follow')<.55)observers.push(second);
    // Keep an empty cue in the tail to avoid replaying a generic cat glance.
    return {first,observers};
  }
  // A person who has just noticed a real stretch may soften into a smile.
  // This is the tail of that same attention cue, never a second observer.
  function stretchSmile(s,cue,ms){
    if(!Number.isSafeInteger(ms)||ms<0||!cue||!['bro','tada'].includes(cue.first)||
       cue.observers?.length!==1||cue.observers[0]!==cue.first)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    const cat=h?.garden?.cat;
    if(h?.cursor!==slot||h.invitation||s.story||s.storyCaption||
       s.away?.bro||s.away?.tada||s.away?.cat||age<427000||age>=431000||
       cat?.scene!=='veranda'||cat.action!=='stretch'||cat.changed!==slot)return null;
    const key=(h.seed||'')+':'+slot+':cat-stretch-smile:'+cue.first;
    return roll(key)<(cue.first==='bro'?.55:.4)?cue.first:null;
  }
  // A brief nod while both are actually standing in the garden. A response
  // is optional; neither person's activity, gaze target or foot anchor changes.
  function gardenPair(s,g,people,ms,minute){
    if(!Number.isSafeInteger(ms)||ms<0||g?.minutes%15!==minute||
       !['morning','noon','afternoon'].includes(g.period)||
       !['clear','cloudy'].includes(g.weather?.kind)||s.story||s.storyCaption||
       Object.keys(s.away||{}).length)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||people?.length!==2)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    for(const [p,who] of [[bro,'尊氏'],[tada,'直义']]){
      const a=h.actors?.[who];
      if(!p?.visible||!p.outdoor||p.pose!=='flowers'||p.toward!==1||p.company||p.amused||
         ![p.x,p.y].every(Number.isFinite)||a?.status!=='active'||a.scene!=='veranda'||a.id!=='look'||
         !['rest','share','join'].includes(a.intent)||!Number.isSafeInteger(a.since)||
         a.since>slot||!Number.isSafeInteger(a.until)||a.until<=slot||p.token!==a.since)return null;
    }
    if(bro.x-tada.x<100||bro.x-tada.x>160||Math.abs(bro.y-tada.y)>20)return null;
    return {slot,age,seed:h.seed||''};
  }
  function gardenNod(s,g,people,ms){
    const pair=gardenPair(s,g,people,ms,8);
    if(!pair||pair.age<480000||pair.age>=495000)return null;
    const {slot,age,seed}=pair;
    const key=seed+':'+slot+':garden-nod';
    if(roll(key)>=.22)return null;
    const first=roll(key+':first')<.5?'bro':'tada';
    if(age<486000)return first;
    if(age>=489000&&roll(key+':reply')<.6)return first==='bro'?'tada':'bro';
    return null;
  }
  // At a separate time from nodding, either brother may look toward the
  // other; a reply may overlap or follow a quiet pause. Neither changes body facing.
  function gardenPeerLook(s,g,people,ms){
    const pair=gardenPair(s,g,people,ms,10);
    if(!pair||pair.age<600000||pair.age>=622000)return null;
    const {slot,age,seed}=pair,key=seed+':'+slot+':garden-peer-look';
    if(roll(key)>=.18)return null;
    const first=roll(key+':first')<.5?'bro':'tada',second=first==='bro'?'tada':'bro';
    const reply=roll(key+':reply')<.55;
    const delayed=reply&&roll(key+':reply-timing')<.4;
    if(!delayed&&age>=614000)return null;
    const observers=[];
    if(age<610000)observers.push(first);
    // Delayed replies leave three seconds with neither looking at the other.
    if(reply&&(delayed?age>=613000:age>=604000))observers.push(second);
    return {first,observers};
  }
  // An unhurried adjustment of one's own sleeve, occasionally echoed by
  // the other brother. No inferred acceptance, cross-body reach or new memory.
  function gardenSleeve(s,g,people,ms){
    const pair=gardenPair(s,g,people,ms,12);
    if(!pair||pair.age<720000||pair.age>=740000)return null;
    const {slot,age,seed}=pair,key=seed+':'+slot+':garden-sleeve';
    if(roll(key)>=.24)return null;
    const first=roll(key+':first')<.5?'bro':'tada';
    if(age<728000)return first;
    if(age>=732000&&roll(key+':echo')<.4)return first==='bro'?'tada':'bro';
    return null;
  }
  // While one brother drinks, the other may adjust his own cuff.
  // Both must really be seated in their current activities; no cup is moved.
  function teaRestSleeve(s,g,people,ms){
    if(!Number.isSafeInteger(ms)||ms<0||g?.minutes%15!==11||
       !['morning','noon','afternoon'].includes(g.period)||s.story||s.storyCaption||
       Object.keys(s.away||{}).length||people?.length!==2)return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||age<660000||age>=666000)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    for(const [p,who] of [[bro,'尊氏'],[tada,'直义']]){
      const a=h.actors?.[who];
      if(!p?.visible||p.outdoor||p.company||p.amused||
         p.toward!==(p.id==='bro'?-1:1)||![p.x,p.y].every(Number.isFinite)||
         a?.status!=='active'||a.scene!=='veranda'||!Number.isSafeInteger(a.since)||
         a.since>slot||!Number.isSafeInteger(a.until)||a.until<=slot||p.token!==a.since||
         !((a.id==='rest'&&p.pose==='sit')||(a.id==='tea'&&p.pose==='tea')))return null;
    }
    if(bro.x-tada.x<100||bro.x-tada.x>180||Math.abs(bro.y-tada.y)>20||
       bro.pose===tada.pose)return null;
    const rest=bro.pose==='sit'?bro:tada;
    return roll((h.seed||'')+':'+slot+':tea-rest-sleeve')<.28?rest.id:null;
  }
  // Explicitly accepted help uses established close-seat anchors.
  // Never displace a cat or interfere with an existing activity.
  function sleeveHelp(s,g,people,cat,helper,phase='contact'){
    if(!['approach','contact','return'].includes(phase))return null;
    if(!['bro','tada'].includes(helper)||!['morning','noon','afternoon'].includes(g?.period)||
       s.story||s.storyCaption||Object.keys(s.away||{}).length||s.livingHistory?.invitation||
       people?.length!==2||!['bro','tada'].every(id=>people.some(p=>p.id===id))||
       (cat?.visible&&(!Number.isFinite(cat.x)||cat.x>=260&&cat.x<=520)))return null;
    for(const p of people){
      const a=s.livingHistory?.actors?.[p.id==='bro'?'尊氏':'直义'];
      if(!p.visible||p.outdoor||p.company||p.amused||!['sit','talk','turn'].includes(p.pose)||
         !Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.y-376)>18||
         a?.status!=='active'||a.scene!=='veranda'||a.id!=='rest'||p.token!==a.since)return null;
    }
    // No reaching arm while moving. The return phase uses the original cast anchors;
    // presentation's existing ground animation handles both moves without a new save field.
    if(phase==='return')return Object.fromEntries(people.map(p=>[p.id,{}]));
    return Object.fromEntries(people.map(p=>[p.id,{x:p.id==='bro'?438:353,pose:'turn',
      toward:p.id==='bro'?-1:1,...(phase==='contact'?{company:'sleeve',companyBy:helper}:{})}]));
  }
  // Presentation-only continuity: never reach after a missed approach, a
  // hidden tab, a conflicting scene, or a long gap between actual paints.
  // A regular one-second paint can follow the existing 740ms ground movement.
  function createSleeveHelpContinuity(){
    let run=null;
    return function(token,phase,now){
      if(token==null||!['approach','contact','return'].includes(phase)||!Number.isFinite(now)){
        run=null;return false;
      }
      if(run&&(run.token!==token||now<run.last||now-run.last>1500))run=null;
      if(phase==='approach'){
        if(run&&run.phase!=='approach'){run=null;return false;}
        if(!run)run={token,first:now,last:now,phase};
        run.last=now;return true;
      }
      if(!run||now-run.first<740||(phase==='contact'&&run.phase==='return')){
        run=null;return false;
      }
      run.last=now;run.phase=phase;return true;
    };
  }
  function townNews(seed,date){return roll((seed||'')+date+':two-cats')<.12;}
  // The nearest seated companion may notice the cat, or leave it to play.
  function catObserver(s,g,people,cat){
    if(!cat?.visible||cat.action!=='near'||!catPaw(s,g))return null;
    const near=people.filter(p=>p.visible&&!p.outdoor&&!p.company&&
      ['sit','watch','tea'].includes(p.pose)&&['bro','tada'].includes(p.id)&&
      cat.x-p.x>=42&&cat.x-p.x<=82&&Math.abs(cat.y-p.y)<=25)
      .sort((a,b)=>Math.abs(cat.x-a.x)-Math.abs(cat.x-b.x)||a.id.localeCompare(b.id))[0];
    if(!near)return null;
    const key=(s.livingHistory?.seed||'')+g.date+':'+Math.floor(g.minutes/15);
    return roll(key+'cat-observer-'+near.id)<(near.id==='bro'?.7:.5)?near.id:null;
  }
  // A cat that independently chose to sit beside a solitary brother can
  // bat at the air once on arrival. A response is optional and visual only.
  function soloCatCue(s,g,people,cat,ms){
    if(!Number.isSafeInteger(ms)||ms<0||s.story||s.storyCaption||
       Object.keys(s.away||{}).length||!['morning','noon','afternoon'].includes(g?.period))return null;
    const h=s.livingHistory,slot=Math.floor(ms/900000),age=ms-slot*900000;
    if(h?.cursor!==slot||h.invitation||age<75000||age>=105000)return null;
    const animal=h.garden?.cat,friend=h.quiet?.cat;
    if(animal?.scene!=='veranda'||animal.action!=='near'||animal.changed!==slot||
       friend?.scene!=='veranda'||friend.changed!==slot||!cat?.visible||cat.action!=='near')return null;
    if(!['bro','tada'].includes(friend.id))return null;
    const who=friend.id==='bro'?'尊氏':'直义',other=who==='尊氏'?'直义':'尊氏';
    const a=h.actors?.[who],b=h.actors?.[other];
    if(a?.status!=='active'||a.scene!=='veranda'||!['rest','birds'].includes(a.id)||
       !(a.since<=slot&&a.until>slot)||b?.status!=='active'||!b.scene||b.scene==='veranda')return null;
    if(people?.length!==2||people.filter(p=>p.visible).length!==1)return null;
    const p=people.find(p=>p.id===friend.id);
    if(!p?.visible||p.company||p.amused||p.outdoor||!['sit','watch'].includes(p.pose)||
       p.token!==a.since||![p.x,p.y,cat.x,cat.y].every(Number.isFinite)||
       cat.x-p.x<42||cat.x-p.x>82||Math.abs(cat.y-p.y)>25)return null;
    const key=(h.seed||'')+':'+slot+':solo-cat';
    if(roll(key)>=.5)return null;
    // A brief paw, then a longer optional glance, without occupying the
    // ordinary attention channel when the person has chosen not to respond.
    const paw=age<87000;
    const observer=age>=79000&&roll(key+':notice')<(p.id==='bro'?.65:.45)?p.id:null;
    return paw||observer?{paw,observer}:null;
  }
  const api={current,townNews,afterPlay,quietPlaySmile,quietSleeveSmile,catPaw,catObserver,soloCatCue,sharedCatAttention,stretchSmile,gardenNod,gardenPeerLook,gardenSleeve,teaRestSleeve,sleeveHelp,createSleeveHelpContinuity};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SanjoCompanionship=api;
})(globalThis);
