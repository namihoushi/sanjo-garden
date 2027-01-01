// Shared by the slot simulation and close-up art. Only settle() changes memory.
(function(root){
  'use strict';
  const names=['尊氏','直义'];
  const ids=['bro','tada'];
  const work=['jizo','reading','sutra'];
  function settle(h,g,slot,roll,entry,catAway){
    const active=names.map(w=>h.actors[w]).map(a=>a?.status==='active'?a:null);
    if(!active.some(Boolean))return;
    const q=h.quiet ||= {seats:{},visits:{},papers:{}};
    const cat=h.garden.cat;
    const wet=['rain','snow'].includes(g.weather.kind);
    const light=wet?'wet':g.period==='morning'?'early':'late';
    const choices=[];
    active.forEach((a,i)=>{
      if(!a)return;
      const id=ids[i];
      // Each person keeps a separate habit for each kind of light. Count
      // distinct days, not adjacent fifteen-minute slices of the same visit.
      if(a.scene==='veranda'&&['look','tea','rest','birds','flowers'].includes(a.id)){
        const seats=q.seats[id] ||= {};
        const seat=seats[light] ||= {days:0,offset:0};
        if(seat.date!==g.date){
          seat.date=g.date;
          seat.days++;
          if(seat.days<=4){
            const inward=i?1:-1;
            const base=wet?16:i?(a.id==='flowers'?-23:8):(a.id==='birds'?-32:4);
            const trial=inward*(base+Math.round(roll(slot,id+'-seat')*16)-8);
            seat.offset=Math.round((seat.offset*(seat.days-1)+trial)/seat.days);
          }
        }
      }
      if(!catAway&&a.scene===cat.scene&&cat.action==='near'){
        const visit=q.visits[id] ||= {days:0};
        const affinity=Math.min(.28,visit.days*.025);
        choices.push({id,visit,score:roll(cat.changed??slot,id+'-cat')+affinity+
          (['reading','rest'].includes(a.id) ? .15 : 0)});
      }
    });
    const pick=choices.find(c=>c.id===q.cat?.id&&q.cat.changed===cat.changed) ||
      choices.sort((a,b)=>b.score-a.score)[0];
    if(pick){
      q.cat={id:pick.id,changed:cat.changed,scene:cat.scene};
      if(pick.visit.date!==g.date){pick.visit.days++;pick.visit.date=g.date;}
    } else delete q.cat;
    for(const row of h.recent.slice(-12)){
      if(row.slot!==slot||!work.includes(row.id))continue;
      const who=row.participants[0], id=ids[names.indexOf(who)];
      if(!id)continue;
      // The last manuscript remains out until a different one takes its place.
      q.papers[id]={kind:row.id,step:row.done?0:(h.active[who]?.n||1),date:row.date,done:row.done};
    }
    // A manuscript can remain visible after its reader leaves. Only the
    // person actually in the study observes it, never the text or private notes.
    const [bro,tada]=active;
    const paper=q.papers.tada;
    if(bro?.scene==='study'&&bro.id==='jizo'&&tada&&tada.scene!=='study'&&
       paper?.kind==='reading'&&!paper.done&&paper.date===g.date&&
       (!q.paperNotice||Date.parse(g.date)-Date.parse(q.paperNotice)>=7*864e5)&&
       h.recent.some(row=>row.id==='reading'&&row.date===g.date&&row.slot<slot&&
         !row.done&&row.participants?.includes(names[1]))){
      q.paperNotice=g.date;
      entry(h,g,slot,{id:'open-scroll',participants:[names[0]],scene:'study',
        text:'尊氏见弟弟的书卷还摊着，便在自己的纸上继续落笔，没有动那卷书。'});
    }
    // The unfinished painting is likewise visible, without revealing its maker's thoughts.
    const sketch=q.papers.bro;
    if(tada?.scene==='study'&&tada.id==='reading'&&bro&&bro.scene!=='study'&&
       sketch?.kind==='jizo'&&!sketch.done&&sketch.date===g.date&&
       (!q.sketchNotice||Date.parse(g.date)-Date.parse(q.sketchNotice)>=7*864e5)&&
       h.recent.some(row=>row.id==='jizo'&&row.date===g.date&&row.slot<slot&&
         !row.done&&row.participants?.includes(names[0]))){
      q.sketchNotice=g.date;
      entry(h,g,slot,{id:'unfinished-jizo',participants:[names[1]],scene:'study',
        text:'直义见画板上的地藏尚未画完，便只在自己的案前展卷。'});
    }
    if(!active.every(a=>a?.scene==='study'&&work.includes(a.id)))return;
    if(q.sharedDate===g.date)return;
    q.sharedDate=g.date;
    q.shared=(q.shared||0)+1;
    if(q.shared===2||q.shared===5){
      const first=q.shared===2;
      entry(h,g,slot,{id:first?'leave-margin':'return-margin',participants:names.slice(),scene:'study',
        text:first?'尊氏把砚往自己这边挪了挪，给直义留出展卷的地方。':'直义把纸往里收了一掌，尊氏的画笔便有了落处。'});
      q.margin=first?'bro':'tada';
    }
  }

  function seats(cast,scene,g,q){
    if(scene!=='veranda'||!q)return;
    const light=['rain','snow'].includes(g.weather.kind)?'wet':g.period==='morning'?'early':'late';
    for(const p of cast.people){
      const seat=q.seats[p.id]?.[light];
      if(p.visible&&seat?.days>=2&&['sit','tea','watch'].includes(p.pose))p.x+=seat.offset;
    }
    // Occasionally settle a little closer to the sleeping cat between them.
    // The existing room renderer supplies actual visible actors; never change their
    // activities, the cat's position, or a scripted companionship pose.
    const [bro,tada]=['bro','tada'].map(id=>cast.people.find(p=>p.id===id));
    const cat=cast.cat;
    if(!cat?.visible||cat.action!=='sleep'||!Number.isFinite(cat.x)||
       ![bro,tada].every(p=>p?.visible&&!p.company&&['sit','watch'].includes(p.pose)&&Number.isSafeInteger(p.token)&&Number.isFinite(p.x)))return;
    if(!(tada.x<cat.x&&cat.x<bro.x)||bro.x-tada.x<126)return;
    const meeting=Math.max(bro.token,tada.token);
    if(meeting%3!==0)return;
    // Alternate who shifts first; leave room for the cat and keep both seat anchors.
    const first=meeting%2===0?bro:tada;
    const second=first===bro?tada:bro;
    for(const [p,step] of [[first,12],[second,6]]){
      const distance=Math.abs(cat.x-p.x);
      p.x+=Math.sign(cat.x-p.x)*Math.max(0,Math.min(step,distance-60));
    }
  }

  // A real veranda nap can claim the other, vacant round cushion.
  // The cat's own nap token selects it, not the resting person's attention.
  // Keep the choice through the nap while the seat remains free; if its
  // owner returns, use the ordinary floor anchor rather than displace anyone.
  function verandaNapSeat(h,cast,slot){
    const cat=cast?.cat,animal=h?.garden?.cat;
    if(!Number.isSafeInteger(slot)||h?.cursor!==slot||h.invitation||
       !cat?.visible||cat.action!=='sleep'||animal?.scene!=='veranda'||animal.action!=='sleep'||
       !Number.isSafeInteger(animal.changed)||animal.changed<=0||animal.changed>slot||
       animal.changed%3!==0||cast.people?.length!==2)return null;
    const here=cast.people.filter(p=>p.visible);
    if(here.length!==1)return null;
    const p=here[0],bro=p.id==='bro';
    if(!['bro','tada'].includes(p.id)||p.company||p.outdoor||
       !['sit','watch'].includes(p.pose)||![p.x,p.y].every(Number.isFinite))return null;
    const other=cast.people.find(q=>q.id===(bro?'tada':'bro'));
    const a=h.actors?.[bro?'尊氏':'直义'],peer=h.actors?.[bro?'直义':'尊氏'];
    if(!other||other.visible||peer?.status!=='active'||!peer.scene||peer.scene==='veranda'||
       !(peer.since<=slot&&peer.until>slot)||a?.status!=='active'||a.scene!=='veranda'||
       !['rest','birds'].includes(a.id)||!Number.isSafeInteger(a.since)||
       a.since>animal.changed||a.until<=slot||a.since!==p.token)return null;
    const seat={x:bro?291:440,y:bro?381:382};
    return Math.abs(p.x-seat.x)>=110&&Math.abs(p.y-seat.y)<=30?seat:null;
  }

  // Quietly change the silhouette of a real nap, without waking the cat
  // or moving its floor anchor. No memory or additional random draws.
  function catNapShape(h,cat,scene,slot,second,onCushion=false){
    const animal=h?.garden?.cat;
    if(!['veranda','study','robata'].includes(scene)||h?.cursor!==slot||
       !Number.isSafeInteger(slot)||!Number.isSafeInteger(second)||second<0||
       !cat?.visible||cat.action!=='sleep'||animal?.scene!==scene||animal.action!=='sleep'||
       !Number.isSafeInteger(animal.changed)||animal.changed<=0||animal.changed>slot)return '';
    const token=animal.changed;
    if(token%4===0)return '';
    const phase=(second%101+token%101)%101;
    if(phase<31||phase>=71)return '';
    // Cushions never gain a wider footprint. Some floor naps loosen the curl
    // after a neutral pause, without waking the cat or moving its anchor.
    if(token%4!==2||onCushion)return 'scale(.92 1)';
    if(phase<43)return 'scale(.92 1)';
    if(phase<51)return '';
    // At the hearth keep both axes within the ordinary sleeping footprint.
    return scene==='robata'?'scale(.97 .94)':'scale(1.04 .91)';
  }

  // A watching cat may turn one ear, without inventing a sound or changing its activity.
  function catWatchEar(h,cat,scene,slot,second,birdMoving=false){
    const animal=h?.garden?.cat;
    if(!['veranda','study','robata'].includes(scene)||h?.cursor!==slot||
       !Number.isSafeInteger(slot)||!Number.isSafeInteger(second)||second<0||
       !cat?.visible||animal?.scene!==scene||animal.action!==cat.action||
       !Number.isSafeInteger(animal.changed)||animal.changed<=0||animal.changed>slot)return 0;
    const token=animal.changed;
    // A study visitor can attend to something of its own, even after a human's
    // attention has returned to the desk. Separate from the 21–29s visit glance.
    if(cat.action==='near'){
      // A veranda visitor can also attend to the room of its own accord.
      // Use a later, separate beat; an invitation or a real paw beat takes precedence.
      if(h.invitation||token%3===0)return 0;
      // An awake hearth visitor has its own quiet beat, only while its real
      // visit is still current. It stays clear of the hearth and changes no state.
      if(scene==='robata'){
        const visit=h.quiet?.cat;
        const phase=(second%67+token%23+13)%67;
        if(visit?.scene===scene&&visit.changed===token&&['bro','tada'].includes(visit.id)&&
           phase>=46&&phase<49)return token%2===0?-1:1;
        return 0;
      }
      const phase=(second%67+token%23+13)%67;
      const start=scene==='veranda'?54:46;
      const side=token%2===0?-1:1;
      if(phase>=start&&phase<start+3)return side;
      // A nearby veranda cat may briefly attend in the other direction after
      // three quiet seconds. No sound, human response or intention is inferred.
      if(scene==='veranda'&&token%4===1&&phase>=60&&phase<63)return -side;
      // After the independent study lean (50–52), a real visitor may turn
      // the other ear. This is a pause in attention, not a claim it has left.
      const visit=h.quiet?.cat;
      if(scene==='study'&&token%4===1&&phase>=56&&phase<59&&
         visit?.scene===scene&&visit.changed===token&&['bro','tada'].includes(visit.id))return -side;
      return 0;
    }
    if(cat.action!=='watch')return 0;
    const phase=(second%79+token%79)%79;
    const side=token%2===0?-1:1;
    // One additional brief ear turn during a real bird episode. It does not
    // assert that the cat sees/hears the bird, or change its own activity.
    if(scene==='veranda'&&birdMoving===true&&!h.invitation&&phase>=52&&phase<55)return -side;
    if(token%3===0)return 0;
    if(phase>=26&&phase<30)return side;
    // Some watch sessions have a second, opposite ear turn after a quiet pause.
    // This is a visual detail, not evidence of a sound or a new intention.
    if(token%4===1&&phase>=36&&phase<39)return -side;
    return 0;
  }

  // A solitary sitter may notice the cat on the other cushion, but the
  // cat need not wake or receive any contact. No synchronized response.
  function verandaNapObserver(p,cat,second){
    if(!p?.visible||p.company||p.amused||p.outdoor||p.peerLook||p.gardenNod||p.sketchView||
       !['bro','tada'].includes(p.id)||!['sit','watch'].includes(p.pose)||
       !Number.isSafeInteger(p.token)||p.token<=0||p.token%2!==0||
       !Number.isSafeInteger(second)||second<0||cat?.action!=='sleep'||!cat.visible||
       ![p.x,p.y,cat.x,cat.y].every(Number.isFinite))return false;
    const bro=p.id==='bro',distance=(cat.x-p.x)*(bro?-1:1);
    if(cat.x!==(bro?291:440)||cat.y!==(bro?381:382)||distance<110||
       distance>200||Math.abs(p.y-cat.y)>30)return false;
    const phase=(second+p.token%23+(bro?0:13))%89;
    return phase>=49&&phase<55;
  }

  // A pure visual cue: no request, touch, position change or shared memory.
  function sleepingCatObserver(p,peer,cat,second){
    if(!cat?.visible||cat.action!=='sleep'||!Number.isFinite(cat.x)||!Number.isFinite(cat.y)||
       !Number.isSafeInteger(second)||second<0||
       ![p,peer].every(a=>a?.visible&&!a.company&&!a.amused&&!a.outdoor&&
         ['sit','watch'].includes(a.pose)&&Number.isSafeInteger(a.token)&&a.token>0&&
         Number.isFinite(a.x)&&Number.isFinite(a.y)))return false;
    if(!((p.id==='bro'&&peer.id==='tada')||(p.id==='tada'&&peer.id==='bro')))return false;
    const bro=p.id==='bro'?p:peer, tada=p.id==='tada'?p:peer;
    if(!(tada.x+48<=cat.x&&cat.x<=bro.x-48)||
       bro.x-tada.x>200||Math.abs(bro.y-tada.y)>30||
       [bro,tada].some(a=>Math.abs(cat.y-a.y)>35))return false;
    const meeting=Math.max(bro.token,tada.token);
    if(meeting%3!==0)return false;
    const first=meeting%2===0?'bro':'tada';
    const phase=(second+meeting%23)%109;
    const start=p.id===first?40:43;
    return phase>=start&&phase<start+6;
  }

  // The cat selected a real study nap anchor; only its current desk companion
  // may notice it. A brief glance never moves the cat or changes the work.
  function studyNapObserver(h,p,cat,second){
    if(!Number.isSafeInteger(second)||second<0||!p?.visible||p.company||p.amused||p.outdoor||
       !['bro','tada'].includes(p.id)||!['read','write','paint'].includes(p.pose)||
       !cat?.visible||cat.action!=='sleep'||![p.x,p.y,cat.x,cat.y].every(Number.isFinite))return false;
    const slot=Math.floor(second/900),animal=h?.garden?.cat,nap=h?.keepsakes?.nap;
    const bro=p.id==='bro',actor=h?.actors?.[bro?'尊氏':'直义'];
    if(h?.cursor!==slot||h.invitation||animal?.scene!=='study'||animal.action!=='sleep'||
       !Number.isSafeInteger(animal.changed)||animal.changed>slot||nap?.since!==animal.changed||
       nap.spot!==(bro?'painter':'reader')||actor?.status!=='active'||actor.scene!=='study'||
       actor.intent!=='project'||!['reading','sutra','jizo'].includes(actor.id)||
       !(actor.since<=slot&&actor.until>slot)||p.token!==actor.since||
       Math.abs(cat.x-p.x)>82||cat.y-p.y<0||cat.y-p.y>85)return false;
    const phase=(second+nap.since%23+(bro?0:13))%83;
    return phase>=34&&phase<44;
  }

  // An awake cat has chosen this particular reader, not merely the room.
  // The anchor belongs to the whole visit, not the brief attention window.
  function studyVisitAnchor(h,p,cat,slot){
    if(!Number.isSafeInteger(slot)||slot<0||p?.id!=='tada'||!p.visible||p.company||p.amused||p.outdoor||
       p.pose!=='read'||!Number.isSafeInteger(p.token)||p.token<=0||
       !cat?.visible||cat.action!=='near'||![p.x,p.y,cat.x,cat.y].every(Number.isFinite))return false;
    const animal=h?.garden?.cat,visit=h?.quiet?.cat,actor=h?.actors?.['直义'];
    if(h?.cursor!==slot||h.invitation||animal?.scene!=='study'||animal.action!=='near'||
       !Number.isSafeInteger(animal.changed)||animal.changed<0||animal.changed>slot||
       visit?.id!=='tada'||visit.scene!=='study'||visit.changed!==animal.changed||
       actor?.status!=='active'||actor.scene!=='study'||actor.intent!=='project'||actor.id!=='reading'||
       !(actor.since<=slot&&actor.until>slot)||p.token!==actor.since||
       cat.x-p.x<42||cat.x-p.x>72||cat.y-p.y<0||cat.y-p.y>85)return false;
    return true;
  }

  function studyVisitObserver(h,p,cat,second){
    // The painter may notice his own awake visitor without turning the desk
    // or offering a hand. The reader's anchor and timing remain unchanged.
    if(p?.id==='bro'){
      if(!Number.isSafeInteger(second)||second<0||!p.visible||p.company||p.amused||p.outdoor||
         p.pose!=='paint'||p.toward!==-1||p.peerLook||p.sleeveCare||p.sketchView||
         p.studyPaintShow||!Number.isSafeInteger(p.token)||p.token<=0||p.token%3!==1||
         !cat?.visible||cat.action!=='near'||![p.x,p.y,cat.x,cat.y].every(Number.isFinite)||
         cat.y!==409||cat.x-p.x<52||cat.x-p.x>60||cat.y-p.y<0||cat.y-p.y>85)return false;
      const slot=Math.floor(second/900),animal=h?.garden?.cat,visit=h?.quiet?.cat,actor=h?.actors?.['尊氏'];
      if(h?.cursor!==slot||h.invitation||animal?.scene!=='study'||animal.action!=='near'||
         !Number.isSafeInteger(animal.changed)||animal.changed<=0||animal.changed>slot||
         visit?.id!=='bro'||visit.scene!=='study'||visit.changed!==animal.changed||
         actor?.status!=='active'||actor.scene!=='study'||actor.intent!=='project'||actor.id!=='jizo'||
         actor.since!==p.token||actor.since>slot||!(actor.until>slot))return false;
      const phase=(second%67+animal.changed%23+13)%67;
      return phase>=32&&phase<38;
    }
    if(!Number.isSafeInteger(second)||second<0||p?.token%3!==0||
       !studyVisitAnchor(h,p,cat,Math.floor(second/900)))return false;
    const phase=(second+h.garden.cat.changed%23+13)%67;
    return phase>=21&&phase<29;
  }

  // An invitation, not a stroke: the cat can stay on the floor or leave.
  // A shorter, rarer beat within the live visitor glance, with no contact claim.
  function studyCatOffer(h,p,cat,second){
    if(!studyVisitObserver(h,p,cat,second)||p.token%6!==3||p.toward!==1||
       cat.y!==409||cat.x-p.x<52||cat.x-p.x>60)return false;
    const phase=(second+h.garden.cat.changed%23+13)%67;
    return phase>=24&&phase<27;
  }

  // The visitor may investigate the offered hand, or simply ignore it.
  // The cat's own activity token, not the reader's, selects the response.
  // A visual lean only: feet, activity, memory and contact stay unchanged.
  function studyCatCuriosity(h,p,cat,second,allowSelf=false){
    // An independent sniff/lean after the ear turn, even without an offered hand.
    // The same real visitor anchor is required; no claim of contact or a new event.
    if(allowSelf&&p?.studyCatOffer!==true&&studyVisitAnchor(h,p,cat,Math.floor(second/900))&&
       Number.isSafeInteger(second)&&second>=0&&p.toward===1&&cat.y===409&&
       cat.x-p.x>=52&&cat.x-p.x<=60){
      const token=h.garden.cat.changed,phase=(second%67+token%23+13)%67;
      if(token%4===1&&token%3!==0&&phase>=50&&phase<53)return true;
    }
    // A visitor that chose the painter may investigate from his right-hand
    // floor anchor. The painter need not turn around or pause his brush.
    if(allowSelf&&p?.id==='bro'&&Number.isSafeInteger(second)&&second>=0&&
       p.visible&&!p.company&&!p.amused&&!p.outdoor&&p.pose==='paint'&&p.toward===-1&&
       Number.isSafeInteger(p.token)&&p.token>0&&cat?.visible&&cat.action==='near'&&
       [p.x,p.y,cat.x,cat.y].every(Number.isFinite)&&cat.y===409&&
       cat.x-p.x>=52&&cat.x-p.x<=60&&cat.y-p.y>=0&&cat.y-p.y<=85){
      const slot=Math.floor(second/900),animal=h?.garden?.cat,visit=h?.quiet?.cat,actor=h?.actors?.['尊氏'];
      if(h?.cursor===slot&&!h.invitation&&animal?.scene==='study'&&animal.action==='near'&&
         Number.isSafeInteger(animal.changed)&&animal.changed>0&&animal.changed<=slot&&
         visit?.id==='bro'&&visit.scene==='study'&&visit.changed===animal.changed&&
         actor?.status==='active'&&actor.scene==='study'&&actor.intent==='project'&&actor.id==='jizo'&&
         actor.since===p.token&&actor.since<=slot&&actor.until>slot){
        const token=animal.changed,phase=(second%67+token%23+13)%67;
        if(token%4===1&&token%3!==0&&phase>=50&&phase<53)return true;
      }
    }
    if(p?.studyCatOffer!==true||!studyCatOffer(h,p,cat,second))return false;
    const visit=h.garden.cat.changed;
    if(visit%3===1)return false;
    const phase=(second+visit%23+13)%67;
    return phase>=25&&phase<27;
  }

  // Each pen worker may lift the brush for a moment, without finishing the work.
  // Use the actor's own project token; no synchronized break or new memory.
  function studyBrushRest(h,p,second){
    if(!Number.isSafeInteger(second)||second<0||!p?.visible||p.company||p.amused||p.outdoor||
       p.catWatch||p.peerLook||p.sleeveCare||p.sketchView||p.studyBookShow||p.studyPaintShow||
       !['bro','tada'].includes(p.id)||!Number.isSafeInteger(p.token)||p.token<=0||
       ![p.x,p.y].every(Number.isFinite))return false;
    const bro=p.id==='bro',slot=Math.floor(second/900),actor=h?.actors?.[bro?'尊氏':'直义'];
    if(h?.cursor!==slot||h.invitation||actor?.status!=='active'||actor.scene!=='study'||
       actor.intent!=='project'||actor.id!==(bro?'jizo':'sutra')||p.pose!==(bro?'paint':'write')||
       !(actor.since<=slot&&actor.until>slot)||p.token!==actor.since||
       p.token%5!==(bro?2:4))return false;
    const phase=(second+p.token%29+(bro?0:19))%113;
    // Some project tokens allow a longer independent rest before resuming.
    // In a few painting sessions he studies the unfinished image a little longer.
    // Window/peer glances still end at phase 82; the extra time is his own.
    const end=bro&&p.token%40===32?88:p.token%20>=10?85:82;
    return phase>=77&&phase<end;
  }

  // During some real brush rests, look toward the open left-hand study bay.
  // No new activity, movement, or recollection is inferred from a glance.
  function studyWindowLook(h,p,second,bay){
    if(bay?.open!==true||!studyBrushRest(h,p,second)||p.x<=168||
       Math.floor(p.token/5)%2!==0)return 0;
    const phase=(second+p.token%29+(p.id==='bro'?0:19))%113;
    // The extra rest is for the work itself, not a longer look outside.
    return phase>=79&&phase<82?-1:0;
  }

  // A quiet glance at the other worker during one's own brush rest.
  // No response, repositioning, reading of private text, or shared memory is inferred.
  function studyPeerGlance(h,p,peer,second){
    if(!studyBrushRest(h,p,second)||p.studyWindowLook||Math.floor(p.token/5)%2!==1||
       !peer?.visible||peer.company||peer.amused||peer.outdoor||
       ![peer.x,peer.y].every(Number.isFinite))return 0;
    const bro=p.id==='bro', other=bro?'tada':'bro';
    if(peer.id!==other||!Number.isSafeInteger(peer.token)||peer.token<=0)return 0;
    const a=h.actors?.[bro?'直义':'尊氏'],slot=Math.floor(second/900);
    const expected=bro?({reading:'read',sutra:'write'})[a?.id]:a?.id==='jizo'?'paint':null;
    if(!expected||peer.pose!==expected||a.status!=='active'||a.scene!=='study'||
       a.intent!=='project'||a.since!==peer.token||!(a.since<=slot&&a.until>slot))return 0;
    const dx=peer.x-p.x;
    if(Math.abs(dx)<90||Math.abs(dx)>235||Math.abs(peer.y-p.y)>45||
       Math.sign(dx)!==(bro?-1:1))return 0;
    const phase=(second+p.token%29+(bro?0:19))%113;
    return phase>=79&&phase<82?Math.sign(dx):0;
  }

  // A reader may rest the open manuscript lower for a few seconds, independently
  // of the cat or his brother. Keep the real project and page unchanged.
  function studyReadingRest(h,p,second){
    if(!Number.isSafeInteger(second)||second<0||p?.id!=='tada'||!p.visible||
       p.pose!=='read'||p.company||p.amused||p.outdoor||p.catWatch||p.peerLook||
       p.sleeveCare||p.sketchView||p.studyBookShow||p.studyPaintShow||
       !Number.isSafeInteger(p.token)||p.token<=0||(p.token%5!==1&&p.token%10!==2)||
       ![p.x,p.y].every(Number.isFinite))return false;
    const slot=Math.floor(second/900),actor=h?.actors?.['直义'];
    if(h?.cursor!==slot||h.invitation||actor?.status!=='active'||actor.scene!=='study'||
       actor.intent!=='project'||actor.id!=='reading'||actor.since!==p.token||
       !(actor.since<=slot&&actor.until>slot))return false;
    const phase=(second+p.token%31)%127;
    // In some sessions he lets the adjusted book settle before lifting it again.
    // The extra three seconds are neutral: no additional gaze or page turn.
    // Another independent, even-session pause includes a neutral settled tail.
    // This is the reader's own habit, whether or not the painter is present.
    return phase>=84&&phase<(p.token%25===21||p.token%10===2?93:90);
  }

  // Adjust the open book during his own reading rest. Some sessions settle it
  // back into the neutral lowered position before returning to reading.
  // A cat-directed pause or other shared action never borrows this gesture.
  function studyReadingAdjust(h,p,second){
    if(!studyReadingRest(h,p,second)||p.studyCatOffer)return false;
    const phase=(second+p.token%31)%127;
    return Math.floor(p.token/5)%2===1?phase>=85&&phase<88:phase>=87&&phase<90;
  }

  // In some independent reading rests, look through the actual open study bay.
  // Keep both hands on the book; return to adjusting it before reading resumes.
  function studyReadingWindowLook(h,p,second,bay){
    if(bay?.open!==true||!studyReadingRest(h,p,second)||p.studyCatOffer||
       p.x<=168||Math.floor(p.token/5)%2!==0)return 0;
    const phase=(second+p.token%31)%127;
    return phase>=85&&phase<87?-1:0;
  }

  // After settling his book, the reader can glance at his working brother.
  // Only the reader changes pose; neither project nor any memory is changed.
  function studyReadingPeerGlance(h,p,peer,second){
    if(!studyReadingRest(h,p,second)||p.studyCatOffer||p.studyWindowLook||
       !peer?.visible||peer.id!=='bro'||
       peer.pose!=='paint'||peer.company||peer.amused||peer.outdoor||
       ![peer.x,peer.y].every(Number.isFinite))return 0;
    const a=h.actors?.['尊氏'],slot=Math.floor(second/900);
    if(a?.status!=='active'||a.scene!=='study'||a.intent!=='project'||a.id!=='jizo'||
       !Number.isSafeInteger(peer.token)||peer.token<=0||a.since!==peer.token||
       !(a.since<=slot&&a.until>slot))return 0;
    const dx=peer.x-p.x;
    if(dx<90||dx>235||Math.abs(peer.y-p.y)>45)return 0;
    const phase=(second+p.token%31)%127;
    // Some longer rests end with a glance only after the book has settled.
    // Keep the original odd-session beat; the extra beat is never a request.
    const ordinary=Math.floor(p.token/5)%2===1;
    const settled=p.token%50===21&&!peer.catWatch&&!peer.peerLook&&!peer.studyPaintShow&&
      !peer.sketchView&&!peer.sleeveCare&&!peer.studyWindowLook;
    // In a few even reading sessions, a real, visible brush rest can catch
    // his attention before or after he adjusts the book. The open-window look still
    // takes precedence in presentation; no response or shared event is implied.
    // A second, naturally compatible token class looks after adjusting the book.
    // Both rests still have their own clocks; matching start slots are legal.
    const brushBeat=(p.token%50===1&&phase>=85&&phase<87)||
      (p.token%10===2&&phase>=90&&phase<92);
    const brushPause=brushBeat&&
      peer.studyBrushRest===true&&!peer.studyWindowLook&&!peer.peerLook&&
      !peer.studyPaintShow&&!peer.studyBookShow&&!peer.sketchView&&!peer.sleeveCare&&
      studyBrushRest(h,peer,second);
    return (ordinary&&phase>=88&&phase<90)||
      (settled&&phase>=90&&phase<92)||brushPause?1:0;
  }

  // A reader may lower the open book for a quiet look at a real cat companion.
  function studyReadingPause(h,p,cat,second){
    return p?.id==='tada'&&p.pose==='read'&&h?.actors?.['直义']?.id==='reading'&&
      p.token%3===0&&(studyNapObserver(h,p,cat,second)||studyVisitObserver(h,p,cat,second));
  }

  // A companion may notice the other's tea without asking for a response.
  // When both have tea, the second look is offset, rather than synchronized.
  // This is only a visual beat: no new drink, invitation, or shared memory.
  function teaCompanionObserver(p,peer,second){
    if(!Number.isSafeInteger(second)||second<0||
       ![p,peer].every(a=>a?.visible&&!a.company&&!a.amused&&!a.outdoor&&
         Number.isSafeInteger(a.token)&&a.token>0&&Number.isFinite(a.x)&&Number.isFinite(a.y)))return false;
    if(!((p.id==='bro'&&peer.id==='tada')||(p.id==='tada'&&peer.id==='bro')))return false;
    if(peer.pose!=='tea'||!['sit','watch','tea'].includes(p.pose))return false;
    const distance=p.id==='bro'?p.x-peer.x:peer.x-p.x;
    if(distance<70||distance>230||Math.abs(p.y-peer.y)>35)return false;
    const meeting=Math.max(p.token,peer.token);
    if(meeting%4!==0)return false;
    const phase=(second+meeting%31)%97;
    const first=meeting%8===0?'bro':'tada';
    const secondDrink=p.pose==='tea'&&p.id!==first;
    // A companion need not return a glance. In other encounters a second
    // drinker looks up after the first has already gone back to their tea.
    if(secondDrink&&meeting%16===8)return false;
    const start=secondDrink?(meeting%16===4?69:65):62;
    return phase>=start&&phase<start+5;
  }

  // The cat may be quietly watching something of its own. Each brother can
  // independently become interested in the cat, without interpreting its gaze.
  // The same visual cue feeds both the scroll and dango rigs.
  function watchingCatObserver(p,cat,second){
    if(!p?.visible||p.company||p.amused||p.outdoor||
       !['bro','tada'].includes(p.id)||!['sit','watch'].includes(p.pose)||
       !Number.isSafeInteger(p.token)||p.token<=0||
       !Number.isSafeInteger(second)||second<0||
       !cat?.visible||cat.action!=='watch'||
       ![p.x,p.y,cat.x,cat.y].every(Number.isFinite))return false;
    const bro=p.id==='bro';
    // Look only toward a cat within the seated figure's forward field.
    const distance=bro?p.x-cat.x:cat.x-p.x;
    if(distance<30||distance>110||Math.abs(p.y-cat.y)>35)return false;
    if(p.token%4!==(bro?0:1))return false;
    const phase=(second+p.token%23)%83;
    const start=bro?18:24;
    return phase>=start&&phase<start+(bro?4:8);
  }

  // A brief independent look at the hearth, not an invitation or an activity.
  // Clock slots work even after the daytime activity scheduler has stopped.
  function hearthGlance(p,second){
    if(!p?.visible||p.company||p.amused||p.outdoor||p.pose!=='sit'||
       !['bro','tada'].includes(p.id)||!Number.isSafeInteger(second)||second<0||
       ![p.x,p.y].every(Number.isFinite))return false;
    const bro=p.id==='bro',dx=400-p.x;
    if(Math.sign(dx)!==(bro?-1:1)||p.toward!==Math.sign(dx)||
       Math.abs(dx)<100||Math.abs(dx)>220||p.y<345||p.y>405)return false;
    const slot=Math.floor(second/900);
    if(slot%3===(bro?0:1))return false;
    const phase=(second+slot%29)%113;
    const start=bro?28:73;
    return phase>=start&&phase<start+(bro?5:7);
  }

  // A hand held briefly toward the fire; no contact, movement, or saved activity.
  // Use a different clock window from both hearth glances.
  function hearthWarm(p,second){
    if(!p?.visible||p.company||p.amused||p.outdoor||p.pose!=='sit'||
       !['bro','tada'].includes(p.id)||!Number.isSafeInteger(second)||second<0||
       ![p.x,p.y].every(Number.isFinite))return false;
    const bro=p.id==='bro',dx=400-p.x;
    if(Math.sign(dx)!==(bro?-1:1)||p.toward!==Math.sign(dx)||
       Math.abs(dx)<100||Math.abs(dx)>220||p.y<345||p.y>405)return false;
    const slot=Math.floor(second/900);
    if(slot%4!==(bro?1:3))return false;
    const phase=(second+slot%29)%113;
    const start=bro?43:88;
    return phase>=start&&phase<start+(bro?6:8);
  }

  // A glance between the two genuinely adjacent hearth seats. The reply is
  // optional; neither actor changes pose, floor anchor, or saved activity.
  function hearthPeerGlance(people,second){
    if(people?.length!==2||!Number.isSafeInteger(second)||second<0)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(![bro,tada].every(p=>p?.visible&&!p.company&&!p.amused&&!p.outdoor&&
       p.pose==='sit'&&p.toward===-1&&[p.x,p.y].every(Number.isFinite)))return null;
    if(bro.x<550||bro.x>610||tada.x<670||tada.x>730||
       tada.x-bro.x<110||tada.x-bro.x>160||Math.abs(tada.y-bro.y)>35)return null;
    const slot=Math.floor(second/900),clock=second+slot%29;
    const cycle=Math.floor(clock/113),phase=clock%113;
    if(cycle%3!==0)return null;
    const first=cycle%2===0?'tada':'bro',other=first==='bro'?'tada':'bro';
    const cue={};
    if(phase>=8&&phase<13)cue[first]=first==='bro'?1:-1;
    // Some replies come after the first glance has already ended. Let the
    // other person look up in their own time, without prolonging either gaze.
    const delayed=cycle%8===3||cycle%8===6;
    const replyStart=delayed?15:12;
    if(cycle%4!==0&&phase>=replyStart&&phase<replyStart+5)cue[other]=other==='bro'?1:-1;
    return Object.keys(cue).length?cue:null;
  }

  // A brief, independent adjustment of one's own cuff on the adjacent hearth seats.
  // No contact or response is requested; leave the peer and the cat in place.
  function hearthCuff(people,second){
    if(people?.length!==2||!Number.isSafeInteger(second)||second<0)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(![bro,tada].every(p=>p?.visible&&!p.company&&!p.amused&&!p.outdoor&&
       p.pose==='sit'&&p.toward===-1&&[p.x,p.y].every(Number.isFinite)))return null;
    if(bro.x<550||bro.x>610||tada.x<670||tada.x>730||
       tada.x-bro.x<110||tada.x-bro.x>160||Math.abs(tada.y-bro.y)>35)return null;
    const clock=second+Math.floor(second/900)%29;
    const cycle=Math.floor(clock/113),phase=clock%113;
    if(cycle%4!==1||phase<58||phase>=64)return null;
    return Math.floor(cycle/4)%2===0?'tada':'bro';
  }

  // A real floor nap catches one brother's attention; the other may follow.
  // Pure presentation cue, with no changes to the cat, their seats or history.
  function hearthCatAttention(people,cat,second){
    if(people?.length!==2||!Number.isSafeInteger(second)||second<0||
       !cat?.visible||cat.action!=='sleep'||cat.x!==632||cat.y!==412)return null;
    const bro=people.find(p=>p.id==='bro'),tada=people.find(p=>p.id==='tada');
    if(![bro,tada].every(p=>p?.visible&&!p.company&&!p.amused&&!p.outdoor&&
       p.pose==='sit'&&p.toward===-1&&[p.x,p.y].every(Number.isFinite)))return null;
    if(bro.x!==574||bro.y!==374||tada.x!==704||tada.y!==350)return null;
    const clock=second+Math.floor(second/900)%29,cycle=Math.floor(clock/113),phase=clock%113;
    if(cycle%3!==1)return null;
    const first=cycle%2===0?'tada':'bro',other=first==='bro'?'tada':'bro',cue={};
    if(phase>=99&&phase<105)cue[first]=first==='bro'?1:-1;
    if(cycle%4!==1&&phase>=103&&phase<110)cue[other]=other==='bro'?1:-1;
    return Object.keys(cue).length?cue:null;
  }

  function attention(p,peer,cat,second,speaker){
    if(!p.visible||p.company||['walk','recline','gather','flowers'].includes(p.pose))return 'still';
    const workPoses=['read','write','paint'];
    const busy=workPoses.includes(p.pose);
    if(peer?.visible&&speaker===peer.id)return 'listen';
    const bro=p.id==='bro';
    // Different meetings have different rhythms. A glance need not be returned.
    const encounter=Number.isFinite(peer?.token)&&Number.isFinite(p.token)?Math.max(peer.token,p.token):0;
    const beat=(second+encounter%29)%(67+encounter%53);
    // A cat that chooses to sit nearby sometimes earns a longer, private pause.
    // Its companion need not look up: use the worker's own activity token.
    // 'cat' also suspends the existing brush/read animation; no new activity or memory.
    if(busy&&!speaker&&cat.visible&&cat.action==='near'&&Math.abs(cat.x-p.x)<72&&
       Number.isSafeInteger(p.token)&&p.token>0&&p.token%5===0){
      const phase=(second+p.token%17+(bro?0:9))%59;
      if(phase>=20&&phase<26)return 'cat';
    }
    // A sleeping cat can draw a quiet look without being woken or followed.
    // Use the observer's own activity token, even when the other person is away.
    if(!speaker&&cat.visible&&cat.action==='sleep'&&Math.abs(cat.x-p.x)<82&&
       (busy||['sit','watch'].includes(p.pose))&&Number.isSafeInteger(p.token)&&p.token>0&&p.token%7===0){
      const phase=(second+p.token%19+(bro?0:11))%71;
      if(phase>=34&&phase<38)return 'cat';
    }
    if(cat.visible&&Math.abs(cat.x-p.x)<96&&['pounce','stretch','near'].includes(cat.action)
       &&second%(bro?13:19)<(bro?4:3))return 'cat';
    if(!speaker&&teaCompanionObserver(p,peer,second))return 'glance';
    // Resting beside someone at work can be a quiet pleasure in its own
    // right. The resting person may watch for a few seconds without asking
    // for attention; the worker's own rhythm remains unchanged.
    if(!speaker&&['sit','watch'].includes(p.pose)&&peer?.visible&&!peer.company&&
       workPoses.includes(peer.pose)&&Number.isSafeInteger(p.token)&&p.token>0&&
       Number.isSafeInteger(peer.token)&&peer.token>0&&p.token%5===0&&
       Number.isFinite(p.x)&&Number.isFinite(peer.x)&&
       (bro?p.x-peer.x:peer.x-p.x)>=70&&Math.abs(p.x-peer.x)<=230&&
       Number.isFinite(p.y)&&Number.isFinite(peer.y)&&Math.abs(p.y-peer.y)<=55){
      const phase=(second+p.token%23+(bro?0:13))%83;
      if(phase>=51&&phase<57)return 'glance';
    }
    // A rare shared glance while both remain absorbed in their own work.
    // One looks up first; the other may meet that gaze, then both return to work.
    if(busy&&!speaker&&peer?.visible&&!peer.company&&workPoses.includes(peer.pose)&&
       Number.isSafeInteger(p.token)&&Number.isSafeInteger(peer.token)&&encounter>0&&encounter%4===0){
      const firstBro=encounter%8===0;
      const start=bro===firstBro?24:26;
      if(beat>=start&&beat<start+4)return 'glance';
    }
    if(peer?.visible&&((bro&&beat>=8&&beat<13)||(!bro&&beat>=(encounter%3===1?37:11)&&beat<(encounter%3===1?41:15))))return 'glance';
    // An absorbed person may stop the brush or finger-tracing to inspect
    // their own work. This is a visual beat, not completion or a new memory.
    if(busy&&!speaker&&Number.isSafeInteger(p.token)&&p.token>0&&p.token%7===0){
      const phase=(second+p.token%31+(bro?0:17))%101;
      if(phase>=62&&phase<69)return 'inspect';
    }
    if(busy)return second%(bro?17:23)<3?'pause':'work';
    return 'quiet';
  }

  function detail(h){
    const q=h?.quiet, items=h?.depth?.items;
    const position=items?.stone?.position;
    return {position,slide:h?.keepsakes?.slide!=null&&h.keepsakes.slide===h.cursor,bro:q?.papers.bro,tada:q?.papers.tada,stone:items?.stone?.place==='study',
      margin:q?.margin,hung:!!items?.painting?.placed};
  }
  // Animate recorded desk courtesies only while live. Restored layouts
  // show the final positions without reenacting either brother's gesture.
  function deskMarginMotion(h,previous,next){
    if(!previous||!next||previous.slide||next.slide||h?.invitation||
       !Number.isSafeInteger(h?.cursor)||h.cursor<0||
       !names.every(name=>{
         const a=h.actors?.[name];
         return a?.status==='active'&&a.scene==='study'&&work.includes(a.id)&&
           a.since<=h.cursor&&a.until>h.cursor;
       }))return [];
    const recorded=id=>h.recent?.some(e=>e.id===id&&e.slot===h.cursor&&
      e.scene==='study'&&names.every(name=>e.participants?.includes(name)));
    // Base print inkstone x=478, y=350 (roomPrint shifts y by -10).
    // The existing lacquer tray covers it; the live inkstone ends at x=492.
    if(previous.margin==null&&next.margin==='bro'&&recorded('leave-margin'))
      return [{selector:'[data-inkstone]',dx:-14,dy:0}];
    if(previous.margin!=='bro'||next.margin!=='tada'||!previous.tada||!next.tada||
       previous.tada.kind!==next.tada.kind||!recorded('return-margin'))return [];
    const motion=[{selector:'[data-manuscript]',dx:12,dy:0}];
    if(previous.stone&&next.stone&&previous.position==='paper'&&next.position==='paper')
      motion.push({selector:'[data-paperweight]',dx:12,dy:0});
    return motion;
  }
  function desk({bro,tada,stone,margin,hung,position,slide}){
    // return-margin follows leave-margin; the second courtesy does not undo the first.
    const inkMoved=margin==='bro'||margin==='tada';
    const x=inkMoved?16:0, y=slide?36:margin==='tada'?-12:0;
    // Low desk, rolled sheets and a hanging work board on the side of the room.
    let out='';
    const dy=position==='paper'?3:-10;
    if(tada){
      const n=tada.done?1:Math.min(3,tada.step);
      out+='<g data-manuscript="'+(tada.kind==='sutra'?'sutra':'reading')+'" transform="translate('+y+' '+dy+')">';
      for(let i=0;i<n;i++)out+='<path transform="translate('+(-3*i)+' '+(-3*i)+')" fill="#f1e2b9" stroke="#836346" d="M257 350h84l9 11h-98Z"/>';
      out+='<g transform="translate(0 '+(-3*(n-1))+')"><path stroke="#625447" d="M272 353v5m4-6v5m5-4v4m5-5v6m15-6v5m4-5v4m4-4v5m5-4v4"/><path stroke="#b85138" stroke-width="2" d="M291 350l1 12"/></g></g>';
    }
    const spot=position==='floor'?'238 390':position==='brush'?'443 356':(331+y)+' '+(350+dy);
    if(stone)out+='<g data-paperweight="" transform="translate('+spot+')"><ellipse cy="4" rx="12" ry="4" opacity=".3"/><path fill="#687572" stroke="#394547" d="M-10 2Q-9-6 1-6Q10-6 10 1Q6 7-10 2Z"/><path d="M-6-2q3-3 9-1" stroke="#cfceaa" fill="none"/></g>';
    if(inkMoved){
      // The base study artwork also contains the inkstone. Place a lacquered tray
      // over its old footprint before moving it along the desk.
      out+='<path d="M475 339h52l7 11h-59Z" fill="#705037" stroke="#513821"/>'+
        '<g data-inkstone="" transform="translate(492 340)"><rect width="34" height="9" rx="2" fill="#302c29" stroke="#171617"/>'+
        '<path d="M4 2h12v5H4Z" fill="#545049"/></g>';
    }
    if(bro){
      out+='<g transform="translate('+x+' -10)"><path d="M401 355l24-4m-12 6 28-4" stroke="#5b3922" stroke-width="2.4"/><path d="M401 355l-9 4 6-5" fill="#292622"/></g>';
      if(!bro.done||!hung){
        const step=bro.done?4:bro.step;
        out+='<g data-sketch="'+step+'" transform="translate(661 340) rotate(6) skewX(-12) scale(1 .72)">'+
          '<path fill="#695137" opacity=".25" d="M-43 3h104v106H-43Z"/><path fill="#efdfb7" stroke="#93734b" d="M-48 0H54v103H-48Z"/>'+
          '<path fill="#a47a42" stroke="#5a3923" d="M-53-3h112v7H-53Z M-53 99h112v6H-53Z"/>'+
          '<g stroke="#54493b" stroke-linecap="round" stroke-width="1.6" fill="none"><circle cy="34" r="15"/>'+
          '<path d="M-8 34h5m6 0h4M0 35l-1 4m-2 4h5M-12 46Q-29 61-28 88"/>'+
          (step>=2?'<path d="M11 46Q29 52 27 88Q0 95-28 88M-4 54l-9 16 15 6 13-12"/>':'')+
          (step>=3?'<path d="M-15 50Q-8 64 12 74L5 90M-19 61q-1 12 14 25M12 49L2 60m15 9-6 19M-24 78l7 12"/>':'')+
          (step>=4?'<circle cy="34" r="24" stroke="#b5984b"/><rect x="34" y="77" width="10" height="12" stroke="#a54d36"/>':'')+'</g></g>';
      }
    }
    return out;
  }
  // Use the existing independent wake decisions. Each quilt rests at the
  // foot of its own mat for a while before it goes to the side of the room.
  function beddingState(g,company,away){
    if(g.minutes<300||g.minutes>=1260)return [];
    return ids.filter(id=>!away?.[id]&&!company?.sleep?.[id]).map(id=>({
      id,folded:g.minutes>=(id==='bro'?492:468)
    }));
  }
  function covers(state){
    return state.map(({id,folded})=>{
      const bro=id==='bro', x=folded?(bro?687:106):(bro?516:265);
      const color=bro?'#985744':'#595550', edge=bro?'#773526':'#35322f';
      return '<g data-quilt="'+id+'" transform="translate('+x+' '+(folded?367:391)+')" stroke-linejoin="round" stroke="'+edge+'">'+
        '<ellipse cy="12" rx="54" ry="8" fill="#594131" opacity=".2" stroke="none"/>'+
        (folded?'<rect x="-46" y="-8" rx="5" width="93" height="20" fill="'+edge+'"/><path d="M-42 7H42" stroke="#ddbb83" stroke-width="3"/>':'')+
        '<g transform="translate(0 '+(folded?-12:0)+')"><path d="M-48 7L-40-14Q-13-17 14-14L40-13L49 7Q26 13-8 9Q-44 7-48 7Z" fill="'+color+'"/>'+
        '<path d="M-46 4Q-20 2 0 5T47 4M-41-10Q-20-12 0-9T40-10" stroke="#e2c798" fill="none" stroke-width="2"/>'+
        '<path d="M-28-14L-32 2M12-13L16 4M30-8L32-2" fill="none"/>'+
        (folded?'':'<path d="M-44-9L-64 1L-57 13L-29 9Z" fill="'+color+'"/>')+'</g></g>';
    }).join('');
  }

  const api={beddingState,covers,settle,seats,attention,hearthGlance,hearthWarm,hearthPeerGlance,hearthCuff,hearthCatAttention,catWatchEar,catNapShape,verandaNapSeat,verandaNapObserver,sleepingCatObserver,studyNapObserver,studyVisitAnchor,studyVisitObserver,studyCatOffer,studyCatCuriosity,studyBrushRest,studyWindowLook,studyPeerGlance,studyReadingRest,studyReadingAdjust,studyReadingWindowLook,studyReadingPeerGlance,studyReadingPause,teaCompanionObserver,watchingCatObserver,detail,deskMarginMotion,desk};
  if(typeof module!=='undefined')module.exports=api;
  else root.SanjoQuiet=api;
})(globalThis);
