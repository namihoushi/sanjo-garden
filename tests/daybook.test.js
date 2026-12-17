// node tests/daybook.test.js [report-directory]
const assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../daybook'),L=require('../life'),E=require('../env');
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
