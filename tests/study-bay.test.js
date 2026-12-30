const assert=require('node:assert/strict');
const {arrange}=require('../study-bay');
const bro={id:'bro',zone:'study',pose:'paint'};
const tada={id:'tada',zone:'study',pose:'write'};
const at=(people,alt=40,kind='clear')=>arrange(people,{sun:{alt},weather:{kind}});
assert.deepEqual(at([bro]),{open:true,drop:66,papers:false});
assert.deepEqual(at([tada]),{open:true,drop:135,papers:true});
assert.equal(at([bro,tada],10).drop,19);
assert.equal(at([bro,tada],40,'cloudy').drop,19);
for(const kind of ['rain','snow'])assert.equal(at([tada],30,kind).open,false);
assert.equal(at([bro],-5).open,false);
assert.deepEqual(at([{...tada,away:true}]),at([]));
// 障子 under the light (Claude, 2026-12-17): the paper panels are their own layer, the view only fills the slid-open gap
const bay=require('../study-bay');
const opened=bay.render({open:true,drop:19,papers:true}), shut=bay.render({open:false,drop:19,papers:false});
assert.ok(!opened.includes('#f5e9c8')&&!shut.includes('#f5e9c8'),'no paper in the layer over the light');
assert.ok(opened.includes('sbGap')&&opened.includes(`width="${bay.GAP}"`),'the garden only in the gap');
assert.ok(!shut.includes('sbGap')&&!shut.includes('sbToyama')&&!shut.includes('sbSora'),'no garden behind closed shoji');
assert.ok(bay.paper({open:true}).includes(`translate(${bay.GAP} 0)`)&&bay.paper({open:false}).includes('translate(0 0)'));
assert.equal((bay.paper({open:true}).match(/#f5e9c8/g)||[]).length,2);
assert.ok(opened.includes('scale(.62)'),'a 文箱 the size of a letter box');

// 窓の空 (Claude, 2026-12-19): the gap shows the scene's sky and stream.svg's far-hill gradient; no sky key when shut
const lit=(alt,kind,sky)=>arrange([tada],{sun:{alt},weather:{kind},light:{sky}});
assert.equal(lit(30,'clear','#bcd0d8').sky,'#bcd0d8');
assert.equal('sky' in lit(30,'rain','#969ba0'),false);
assert.equal('sky' in at([tada]),false);
const dusk=bay.render({open:true,drop:19,papers:true,sky:'#e8c48a'});
assert.ok(dusk.includes('stop-color="#e8c48a"')&&dusk.includes('url(#sbSora)')&&dusk.includes('url(#sbToyama)'));
assert.ok(opened.includes('#d9e0d6')&&!opened.includes('#9db1aa'),'paper-pale fallback sky, no flat old hill colour');
console.log('bay sky ok');

// 出窓の暮色 (Claude, 2026-12-28): the gap's far hills and slope take map-light's madoKure (tooyama / irihi), like the
// lattice windows; the 霞 and the pine are drawn after the wash, so they stay untinted. Real Env + map-light here.
{
  const Env=require('../env.js'),ML=require('../map-light.js');
  const JST=(h,mi=0)=>Date.UTC(2027,0,12,h-9,mi);
  const sky=(h,mi,kind='clear')=>{const g=Env.at(JST(h,mi));return {...g,weather:{...g.weather,kind}};};
  const prev=globalThis.SanjoMapLight;globalThis.SanjoMapLight=ML;
  try{
    const noon=sky(12,0),low=sky(16,10),cloud=sky(16,10,'cloudy');
    assert.ok(low.sun.alt>2&&low.sun.alt<8,'a low clear sun with the panel still open: '+low.sun.alt);
    assert.equal('kure' in arrange([tada],noon),false,'clear noon: no wash');
    assert.equal('kure' in arrange([tada],cloud),false,'cloudy: no wash (the grey veil is another layer)');
    assert.equal('kure' in arrange([],low),false,'nobody in the study: shut, no wash');
    const st=arrange([tada],low),k=ML.madoKure(low);
    assert.ok(st.open&&st.kure.yama.op>.1&&st.kure.niwa.op>.05,'low sun: both washes '+JSON.stringify(st.kure));
    assert.equal(st.kure.yama.color,k.yama.color);assert.equal(st.kure.niwa.color,k.niwa.color);
    assert.ok(Math.abs(st.kure.yama.op-k.yama.op)<.006&&Math.abs(st.kure.niwa.op-k.niwa.op)<.006,'same strength as the lattice windows');
    const html=bay.render(st),i=s=>html.indexOf(s);
    assert.ok(i('sb-kure')>i('url(#sbToyama)')&&i('sb-kure')<i('url(#sbKin)'),'far wash over the hills, under the 霞');
    assert.ok(i('sb-akane')>i('#a9bd86')&&i('sb-akane')<i('scale(1.45)'),'slope wash over the ground, under the pine');
    assert.equal((html.match(/mix-blend-mode:multiply/g)||[]).length,2);
    assert.ok(!bay.render(arrange([tada],noon)).includes('sb-kure'),'nothing drawn at noon');
    delete globalThis.SanjoMapLight;
    assert.equal('kure' in arrange([tada],low),false,'without map-light (Node, other pages) the bay is as before');
  }finally{if(prev)globalThis.SanjoMapLight=prev;else delete globalThis.SanjoMapLight;}
  console.log('bay dusk ok');
}
// 書架の一輪 (Claude, 2026-12-30): with room-scroll loaded the bay state carries the shelf's 花期, so the season redraws it.
{
  const prev=globalThis.SanjoRooms;
  require('../room-scroll');
  try{
    const on=date=>arrange([tada],{sun:{alt:30},weather:{kind:'clear'},date});
    assert.equal(on('2026-12-20').kuge,'tsubaki');
    assert.equal(on('2027-04-20').kuge,'yamabuki');
    assert.equal(on('2027-07-20').kuge,'kikyo');
    assert.equal('kuge' in on('2026-10-10'),false,'autumn keeps the old 菊 and the old key');
    assert.equal('kuge' in arrange([],{sun:{alt:30},weather:{kind:'clear'}}),false);
    const r=k=>bay.render({open:true,drop:19,papers:true,...(k?{kuge:k}:{})});
    assert.ok(r('tsubaki').includes('href="#rs-vase-tsubaki"')&&!r('tsubaki').includes('href="#rs-vase"'));
    assert.ok(r().includes('href="#rs-vase"'));
  }finally{if(prev===undefined)delete globalThis.SanjoRooms;else globalThis.SanjoRooms=prev;}
}
console.log('shelf kuge ok');
