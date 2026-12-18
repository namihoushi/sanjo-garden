// node tests/daybook.test.js [report-directory]
const assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../daybook'),L=require('../life'),E=require('../env');

// A visible trace belongs to its witness, not to its absent maker.
{
  const date='2027-01-01', slot=100;
  const initial=()=>({daybook:{start:date,last:'',pages:{}}});
  const history=recent=>({garden:{cat:{scene:'veranda',action:'sleep'}},actors:{},recent});
  const event=(id,who,n=slot)=>({id,participants:[who],date,slot:n,scene:'study'});
  const page=(state,rows,day=date,n=slot)=>{
    D.observe(state,history(rows),{date:day,weather:{kind:'clear'},minutes:1260},n);
    return state.daybook.pages[day];
  };
  const scroll=event('open-scroll','尊氏'), sketch=event('unfinished-jizo','直义');
  const state=initial(), h=history([scroll,sketch]);
  const before=JSON.stringify(h);
  D.observe(state,h,{date,weather:{kind:'clear'},minutes:1250},slot);
  assert.deepEqual(state.daybook.draft.seen,[{'open-scroll':1250},{'unfinished-jizo':1250}]);
  assert.equal(JSON.stringify(h),before);
  const p=page(state,[],date,slot+1);
  assert.deepEqual(p.notes[0].topics,['open-scroll']);
  assert.deepEqual(p.notes[1].topics,['unfinished-jizo']);
  assert.ok(p.notes[0].body.includes('半个直义'));
  assert.ok(p.notes[1].body.includes('留待执笔之人'));
  assert.ok(!p.annals.length);
  const frozen=JSON.stringify(state);
  page(state,[scroll,sketch]);
  assert.equal(JSON.stringify(state),frozen);
  const none=page(initial(),[]);
  assert.ok(none.notes.every(n=>!n.topics.includes('open-scroll')&&!n.topics.includes('unfinished-jizo')));
  const wrong=page(initial(),[event('open-scroll','直义'),event('unfinished-jizo','尊氏')]);
  assert.ok(wrong.notes.every(n=>!n.topics.includes('open-scroll')&&!n.topics.includes('unfinished-jizo')));
  const stale=page(initial(),[event('open-scroll','尊氏',slot-1)]);
  assert.ok(stale.notes.every(n=>!n.topics.includes('open-scroll')));
  const single=page(initial(),[scroll]);
  assert.deepEqual(single.notes[0].topics,['open-scroll']);
  assert.ok(!single.notes[1].topics.includes('open-scroll'));
  const restored=JSON.parse(JSON.stringify(state)), next='2027-01-08';
  const repeated=page(restored,[{...scroll,date:next,slot:slot+7},{...sketch,date:next,slot:slot+7}],next,slot+7);
  assert.ok(repeated.notes.every(n=>!n.topics.includes('open-scroll')&&!n.topics.includes('unfinished-jizo')));
  assert.deepEqual(restored.daybook.pages[date],p);
}

const day=86400000,t=Date.parse('2027-01-01T00:00:00+09:00');
const old={diaries:[{author:'直义',body:'旧稿',day:4}]};
const fresh=()=>{const s=structuredClone(old);D.enable(s,t,E.at);return s};
const s=fresh();
let from=t;
const start=Date.now();
for(const n of [1,7,30,90,365]){
  const to=t+n*day;
  L.advance(s,from,to,E.at);
  from=to;
  const pages=Object.values(s.daybook.pages);
  assert.equal(pages.length,n);
  assert.ok(pages.every((p,i)=>p.date===E.at(t+i*day).date&&p.notes.length===2));
  assert.deepEqual(s.diaries,old.diaries);
  console.log(n+' days OK');
}
const elapsed=Date.now()-start;
const snapshot=JSON.stringify(s);
for(let i=0;i<20;i++){
  const restored=JSON.parse(snapshot);
  D.enable(restored,from,E.at);
  L.advance(restored,from,from,E.at);
  assert.equal(JSON.stringify(restored),snapshot);
}
const other=fresh();
for(let i=0;i<365;i+=3)L.advance(other,t+i*day,t+Math.min(i+3,365)*day,E.at);
assert.deepEqual(other.daybook,s.daybook);
const oldState=structuredClone(old);
D.enable(oldState,t+60*day,E.at);
L.advance(oldState,t,t+61*day,E.at);
assert.deepEqual(Object.keys(oldState.daybook.pages),['2027-03-02']);
const pages=Object.values(s.daybook.pages),notes=pages.flatMap(p=>p.notes);
const bodies=notes.map(n=>n.body);
assert.equal(new Set(bodies).size,730);
assert.ok(notes.some(n=>n.step===4));
const grams=bodies.map(b=>{const a=b.replace(/[\s\p{P}]/gu,'');return new Set([...a.slice(1)].map((_,i)=>a.slice(i,i+2)))});
let similar=0,repeat=0,titles=0;
const used=new Map(),counts={},lineCounts={},starts={},topics={};
for(let i=0;i<notes.length;i++){
  const n=notes[i],d=i>>1;
  counts[n.title]=(counts[n.title]||0)+1;
  starts[n.body.slice(0,4)]=(starts[n.body.slice(0,4)]||0)+1;
  for(const topic of n.topics)topics[topic]=(topics[topic]||0)+1;
  for(const line of n.body.split(/\n+/)){
    if(d-used.get(line)<30)repeat++;
    used.set(line,d);
    lineCounts[line]=(lineCounts[line]||0)+1;
  }
  let near=false,same=false;
  for(let j=Math.max(0,(d-90)*2);j<i;j++){
    if(d-(j>>1)<=30&&notes[j].title===n.title)same=true;
    let overlap=0;
    for(const g of grams[i])if(grams[j].has(g))overlap++;
    if(2*overlap/(grams[i].size+grams[j].size)>=.75)near=true;
  }
  if(near)similar++;
  if(same)titles++;
}
const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,5);
const sizes=bodies.map(b=>b.replace(/\s/g,'').length);
const report={elapsedMs:elapsed,bookBytes:Buffer.byteLength(JSON.stringify(s.daybook)),saveBytes:Buffer.byteLength(snapshot),entries:notes.length,duplicates:0,similar,repeat,titles,min:Math.min(...sizes),max:Math.max(...sizes),mean:sizes.reduce((a,b)=>a+b)/sizes.length,threads:notes.filter(n=>n.step).length,topics,headings:top(counts),openings:top(starts),paragraphs:top(lineCounts)};
console.log(JSON.stringify(report));
if(process.argv[2]){
  const dir=process.argv[2];
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(dir+'/metrics.json',JSON.stringify(report,null,2)+'\n');
  fs.writeFileSync(dir+'/sample.md','# 三十日试读 · 模拟存档\n'+pages.slice(0,30).map(p=>'\n## '+p.date+'\n'+p.notes.map((n,i)=>'\n**'+D.writers[i]+'记 · '+n.title+'**\n\n'+n.body+'\n').join('')).join(''));
}
