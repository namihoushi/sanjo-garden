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
