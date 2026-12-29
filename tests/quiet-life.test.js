const assert=require('node:assert/strict');
const Q=require('../quiet-life'),L=require('../life'),E=require('../env'),D=require('../daybook');
const start=Date.parse('2027-01-01T00:00:00+09:00');
const state={};
D.enable(state,start,E.at);
L.advance(state,start,start+90*864e5,E.at);
const h=state.livingHistory, q=h.quiet;
const moments=Object.values(state.daybook.pages).filter(p=>p.notes.some(n=>n.topics[0].endsWith('margin')));
assert.deepEqual(moments.map(p=>p.notes[0].topics[0]),['leave-margin','return-margin']);
assert.equal(q.margin,'tada');
assert.ok(q.visits.tada.days>0&&q.visits.bro.days>0);
assert.ok(q.seats.bro.wet.days>1&&q.seats.tada.early.days>1);
assert.equal(q.papers.bro.kind,'jizo');
assert.deepEqual(Q.detail(JSON.parse(JSON.stringify(h))),Q.detail(h));
assert.ok(Q.desk(Q.detail(h)).includes('data-paperweight'));
assert.ok(!Q.desk({bro:{done:true},hung:true}).includes('data-sketch'));
assert.ok(Q.desk({bro:{done:false,step:3},hung:true}).includes('data-sketch="3"'));
assert.equal(Q.desk(Q.detail(null)),'');
const p={id:'bro',visible:true,x:437,pose:'paint'},peer={id:'tada',visible:true},cat={visible:true,x:420,action:'near'};
assert.equal(Q.attention(p,peer,cat,0),'cat');
assert.equal(Q.attention(p,peer,cat,11),'glance');
assert.equal(Q.attention(p,{...peer,visible:false},cat,11),'work');
assert.equal(Q.attention(p,peer,cat,6,'tada'),'listen');
assert.equal(Q.attention({...p,company:'lean'},peer,cat,11),'still');
assert.deepEqual(Q.beddingState({minutes:490},null,{}),[{id:'bro',folded:false},{id:'tada',folded:true}]);
assert.deepEqual(Q.beddingState({minutes:400},{sleep:{bro:true}},{tada:true}),[]);
assert.deepEqual(Q.beddingState({minutes:1260},null,{}),[]);
{

 // Two seated brothers may make small independent adjustments toward a sleeping cat.
 const seatCast=(token=12)=>({people:[{id:'bro',visible:true,pose:'sit',token,x:440},{id:'tada',visible:true,pose:'watch',token,x:291}],cat:{visible:true,action:'sleep',x:366}});
 const seatG={weather:{kind:'clear'},period:'noon'};
 const seated=cast=>{Q.seats(cast,'veranda',seatG,{seats:{}});return cast;};
 assert.deepEqual(seated(seatCast()).people.map(p=>p.x),[428,297]);
 assert.deepEqual(seated(seatCast(15)).people.map(p=>p.x),[434,303]);
 assert.deepEqual(seated(seatCast(13)),seatCast(13));
 for(const change of [c=>c.cat.action='near',c=>c.cat.visible=false,c=>c.people[0].visible=false,c=>c.people[1].company='lean',c=>c.people[0].pose='read',c=>c.people[1].pose='talk',c=>c.cat.x=500]){
   const cast=seatCast();change(cast);const before=JSON.stringify(cast);
   assert.equal(JSON.stringify(seated(cast)),before);
 }
 const close=seatCast();close.people[0].x=427;
 assert.equal(seated(close).people[0].x,426);
}
{
 // Independent work sometimes includes a brief exchanged glance, not a new activity.
 const cat={visible:false,x:0};
 const person=(id,token)=>({id,token,visible:true,pose:id==='bro'?'paint':'read',x:id==='bro'?440:290});
 const look=(id,token,beat,own={},other={},speaker,kitty=cat)=>{
   const peer=id==='bro'?'tada':'bro';
   return Q.attention({...person(id,token),...own},{...person(peer,token),...other},kitty,
     beat-token%29+67+token%53,speaker);
 };
 for(const [token,first,second] of [[8,'bro','tada'],[12,'tada','bro']]){
   assert.equal(look(first,token,24),'glance');
   assert.equal(look(second,token,26),'glance');
   assert.equal(look(first,token,26),'glance');
   assert.equal(look(second,token,29),'glance');
   assert.notEqual(look(first,token,31),'glance');
   assert.notEqual(look(second,token,31),'glance');
 }
 for(const [own,other,speaker] of [[{},{visible:false}],[{},{pose:'walk'}],[{},{company:'lean'}],[{company:'lean'},{}],[{token:undefined},{}],[{},{},'bro']]){
   assert.notEqual(look('bro',8,24,own,other,speaker),'glance');
 }
 assert.equal(look('bro',8,24,{}, {},'tada'),'listen');
 assert.equal(look('bro',8,24,{}, {},undefined,{visible:true,x:420,action:'near'}),'cat');
 assert.notEqual(look('bro',9,24),'glance');
}
{
 // A nearby cat can interrupt just one person's work, without moving anyone.
 const p={id:'bro',visible:true,x:437,pose:'paint',token:10};
 const peer={id:'tada',visible:true,x:281,pose:'read',token:11};
 const cat={visible:true,x:493,action:'near'};
 for(let second=10;second<16;second++)
   assert.equal(Q.attention(p,peer,cat,second),'cat');
 assert.notEqual(Q.attention(p,peer,cat,9),'cat');
 assert.notEqual(Q.attention(p,peer,cat,17),'cat');
 assert.notEqual(Q.attention(peer,p,cat,11),'cat');
 for(const change of [{visible:false},{action:'sleep'},{x:600}])
   assert.notEqual(Q.attention(p,peer,{...cat,...change},11),'cat');
 assert.notEqual(Q.attention({...p,token:11},peer,cat,11),'cat');
 assert.notEqual(Q.attention({...p,token:'study'},peer,cat,11),'cat');
 assert.equal(Q.attention(p,peer,cat,11,'tada'),'listen');
 assert.equal(Q.attention({...p,company:'lean'},peer,cat,11),'still');
 // Tadayoshi has his own rhythm; absence of his brother is no obstacle.
 const tada={...peer,token:15};
 const alone={...p,visible:false};
 const near={...cat,x:337};
 for(let second=55;second<61;second++)
   assert.equal(Q.attention(tada,alone,near,second),'cat');
 assert.notEqual(Q.attention(tada,alone,near,54),'cat');
 assert.equal(Q.attention(tada,alone,{...near,visible:false},60),'work');
}
console.log('90-day story, personal seats, desk, gaze, bedding and cat passed');

{
 // The open scroll is a visible trace, not knowledge of the reader's thoughts.
 const g={date:'2027-03-06',weather:{kind:'clear'},period:'noon'};
 const make=()=>({actors:{尊氏:{status:'active',scene:'study',id:'jizo'},
   直义:{status:'active',scene:'veranda',id:'rest'}},
   garden:{cat:{scene:'stream',action:'sleep'}},active:{},recent:[
     {id:'reading',date:g.date,slot:9,participants:['直义'],done:false}],
   quiet:{seats:{},visits:{},papers:{tada:{kind:'reading',date:g.date,step:2,done:false}}}});
 const run=(h,slot=10)=>{const rows=[];Q.settle(h,g,slot,()=>.5,(_h,_g,_s,e)=>rows.push(e),false);return rows;};
 const h=make(), before=JSON.stringify(h.quiet.papers);
 const events=run(h);assert.equal(events.length,1);
 assert.equal(events[0].id,'open-scroll');assert.deepEqual(events[0].participants,['尊氏']);
 assert.equal(events[0].scene,'study');assert.equal(JSON.stringify(h.quiet.papers),before);
 assert.equal(run(h,11).length,0);
 for(const change of [h=>h.actors.直义.scene='study',h=>delete h.actors.直义,
   h=>h.actors.直义.status='interrupted',h=>h.actors.尊氏.scene='veranda',
   h=>h.actors.尊氏.id='rest',h=>h.quiet.papers.tada.done=true,
   h=>h.quiet.papers.tada.kind='sutra',h=>h.quiet.papers.tada.date='2027-03-05',
   h=>h.recent=[],h=>h.recent[0].slot=10,h=>h.recent[0].done=true,
   h=>h.recent[0].participants=['尊氏'],h=>h.quiet.paperNotice='2027-03-01']){
   const h=make();change(h);assert.equal(run(h).filter(e=>e.id==='open-scroll').length,0);
 }
 const fresh=make();fresh.quiet.paperNotice='2027-02-27';assert.equal(run(fresh).length,1);
 const legacy=make();delete legacy.quiet;assert.equal(run(legacy).length,0);
}

{
 // An unfinished painting is visible to its observer, not a shared private memory.
 const g={date:'2027-03-06',weather:{kind:'clear'},period:'noon'};
 const make=()=>({actors:{尊氏:{status:'active',scene:'veranda',id:'rest'},
   直义:{status:'active',scene:'study',id:'reading'}},
   garden:{cat:{scene:'stream',action:'sleep'}},active:{},recent:[
     {id:'jizo',date:g.date,slot:9,participants:['尊氏'],done:false}],
   quiet:{seats:{},visits:{},papers:{bro:{kind:'jizo',date:g.date,step:2,done:false}}}});
 const run=(h,slot=10)=>{const rows=[];Q.settle(h,g,slot,()=>.5,(_h,_g,_s,e)=>rows.push(e),false);return rows;};
 const h=make(), before=JSON.stringify(h.quiet.papers), actors=JSON.stringify(h.actors);
 const events=run(h);assert.equal(events.length,1);
 assert.equal(events[0].id,'unfinished-jizo');assert.deepEqual(events[0].participants,['直义']);
 assert.equal(events[0].scene,'study');assert.equal(JSON.stringify(h.quiet.papers),before);
 assert.equal(JSON.stringify(h.actors),actors);
 assert.equal(h.quiet.sketchNotice,g.date);assert.equal(run(h,11).length,0);
 assert.ok(Q.desk(Q.detail(h)).includes('data-sketch="2"'));
 for(const change of [h=>h.actors.尊氏.scene='study',h=>delete h.actors.尊氏,
   h=>h.actors.尊氏.status='interrupted',h=>h.actors.直义.scene='veranda',
   h=>h.actors.直义.id='rest',h=>h.quiet.papers.bro.done=true,
   h=>h.quiet.papers.bro.kind='reading',h=>h.quiet.papers.bro.date='2027-03-05',
   h=>h.recent=[],h=>h.recent[0].slot=10,h=>h.recent[0].done=true,
   h=>h.recent[0].participants=['直义'],h=>h.quiet.sketchNotice='2027-03-01']){
   const h=make();change(h);assert.equal(run(h).filter(e=>e.id==='unfinished-jizo').length,0);
 }
 const fresh=make();fresh.quiet.sketchNotice='2027-02-27';assert.equal(run(fresh).length,1);
 const independent=make();independent.quiet.paperNotice=g.date;assert.equal(run(independent).length,1);
 const legacy=make();delete legacy.quiet;assert.equal(run(legacy).length,0);
}

{
 // A sleeping cat is observed briefly, without moving it or requiring a companion.
 const bro={id:'bro',visible:true,x:440,pose:'paint',token:14};
 const tada={id:'tada',visible:true,x:290,pose:'watch',token:14};
 const cat={visible:true,x:390,action:'sleep'};
 const absent={...tada,visible:false};
 const before=JSON.stringify({bro,tada,cat});
 for(let second=20;second<24;second++)assert.equal(Q.attention(bro,absent,cat,second),'cat');
 assert.notEqual(Q.attention(bro,absent,cat,19),'cat');
 assert.notEqual(Q.attention(bro,absent,cat,24),'cat');
 assert.equal(Q.attention({...bro,pose:'sit'},absent,cat,20),'cat');
 assert.equal(Q.attention(tada,{...bro,visible:false},{...cat,x:340},9),'cat');
 assert.notEqual(Q.attention(tada,bro,cat,20),'cat');
 for(const change of [{visible:false},{x:522},{action:'walk'}])
   assert.notEqual(Q.attention(bro,absent,{...cat,...change},20),'cat');
 for(const change of [{token:13},{token:'study'},{pose:'tea'},{company:'lean'},{visible:false}])
   assert.notEqual(Q.attention({...bro,...change},absent,cat,20),'cat');
 assert.notEqual(Q.attention(bro,absent,cat,20,'bro'),'cat');
 assert.equal(Q.attention(bro,tada,cat,20,'tada'),'listen');
 assert.equal(JSON.stringify({bro,tada,cat}),before);
}

{
 // The visitor may lean of its own accord, not just in response to the reader.
 const slot=100, token=97, actor={status:'active',scene:'study',intent:'project',id:'reading',since:99,until:102};
 const h={cursor:slot,actors:{直义:actor},garden:{cat:{scene:'study',action:'near',changed:token}},quiet:{cat:{id:'tada',scene:'study',changed:token}}};
 const p={id:'tada',visible:true,pose:'read',token:99,toward:1,x:280,y:375};
 const cat={visible:true,action:'near',x:336,y:409};
 const at=phase=>Array.from({length:67},(_,i)=>slot*900+i).find(t=>(t%67+token%23+13)%67===phase);
 const before=JSON.stringify(h);
 for(const phase of [50,51,52])assert.equal(Q.studyCatCuriosity(h,p,cat,at(phase),true),true);
 for(const phase of [46,49,53,60])assert.equal(Q.studyCatCuriosity(h,p,cat,at(phase),true),false);
 assert.equal(Q.studyCatCuriosity(h,p,cat,at(51)),false);
 for(const change of [{visible:false},{toward:-1},{pose:'write'},{token:98},{x:270}])assert.equal(Q.studyCatCuriosity(h,{...p,...change},cat,at(51),true),false);
 for(const change of [{visible:false},{action:'sleep'},{y:400},{x:350}])assert.equal(Q.studyCatCuriosity(h,p,{...cat,...change},at(51),true),false);
 for(const change of [{cursor:99},{invitation:{}},{quiet:{cat:{id:'bro',scene:'study',changed:token}}},{garden:{cat:{scene:'study',action:'near',changed:96}}}])assert.equal(Q.studyCatCuriosity({...h,...change},p,cat,at(51),true),false);
 assert.equal(JSON.stringify(h),before);
}
