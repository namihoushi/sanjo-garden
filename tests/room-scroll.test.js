const assert=require('node:assert/strict');
require('../room-scroll');
const draw=(scene,period='morning',kind='clear')=>SanjoRooms.paint(scene,{period,weather:{kind}});
for(const scene of ['bedroom','veranda','study','shrine','robata']){
  for(const kind of ['clear','snow','rain']){
    for(const hour of ['morning','night']){
      const svg=draw(scene,hour,kind);
      assert.ok(svg&&!/NaN|undefined/.test(svg));
      for(const [,id] of svg.matchAll(/href="#([^"]+)"/g))assert.ok(svg.includes('id="'+id+'"'));
    }
  }
}
assert.notEqual(draw('bedroom'),draw('bedroom','night'));
assert.notEqual(draw('veranda'),draw('veranda','morning','rain'));
assert.equal(draw('stream'),'');
assert.equal(draw('pines'),'');
// 吊るし柿 (Claude, 2026-12-30): the 炉端's hanging persimmons follow the season.
{
  const H=SanjoRooms.hoshigaki,at=date=>SanjoRooms.paint('robata',{period:'morning',weather:{kind:'clear'},date});
  const count=svg=>(svg.match(/q7-5 14 0q4 13-7 14/g)||[]).length;
  for(const [date,stage] of [['2026-06-21',''],['2026-10-24',''],['2026-10-25','nama'],['2026-11-24','nama'],['2026-11-25','ame'],
    ['2026-12-31','ame'],['2027-01-01','nokori'],['2027-01-31','nokori'],['2027-02-01',''],['2027-09-30','']])assert.equal(H(date),stage,date);
  assert.equal(H(undefined),'');
  assert.equal(count(at('2026-06-21')),0,'no persimmons in summer');
  assert.ok(!at('2026-06-21').includes('rs-kaki'));
  assert.equal(count(at('2026-11-01')),12,'three strings of four, fresh');
  assert.ok(at('2026-11-01').includes('#b05a2c')&&!at('2026-11-01').includes('#8f4a25'));
  assert.equal(count(at('2026-12-20')),12,'still twelve, dried');
  assert.ok(at('2026-12-20').includes('#8f4a25')&&at('2026-12-20').includes('#efe2c4'));
  assert.equal(count(at('2027-01-10')),6,'some eaten after New Year');
  for(const d of ['2026-11-01','2026-12-20','2027-01-10'])assert.ok(!/NaN|undefined/.test(at(d)));
  // the window, blind and brocade band are unchanged by the season
  assert.equal(at('2026-06-21').replace(/<g class="rs-uchiwa">.*?<\/g><\/g>/,''),at('2026-05-01'));
  assert.ok(at('2026-06-21').length>0);
}
// 季節の供花 (Claude, 2026-12-30): the 地蔵's two vases follow the season; autumn keeps the old 菊 vase unchanged.
{
  const K=SanjoRooms.kuge,at=date=>SanjoRooms.paint('shrine',{period:'morning',weather:{kind:'clear'},date});
  for(const [date,k] of [['2026-12-01','tsubaki'],['2027-01-15','tsubaki'],['2027-03-10','tsubaki'],['2027-03-11','yamabuki'],
    ['2027-05-31','yamabuki'],['2027-06-01','kikyo'],['2027-09-08','kikyo'],['2027-09-09',''],['2027-11-30',''],['2026-12-31','tsubaki']])
    assert.equal(K(date),k,date);
  assert.equal(K(undefined),'');
  for(const [date,k] of [['2026-12-20','tsubaki'],['2027-04-20','yamabuki'],['2027-07-20','kikyo']]){
    const svg=at(date);
    assert.equal((svg.match(new RegExp('href="#rs-vase-'+k+'"','g'))||[]).length,2,'two '+k+' vases');
    assert.ok(!svg.includes('href="#rs-vase"'),'no 菊 vase in '+date);
    assert.ok(!/NaN|undefined/.test(svg));
    for(const [,id] of svg.matchAll(/href="#([^"]+)"/g))assert.ok(svg.includes('id="'+id+'"'),id);
  }
  // 重陽 to November, and an undated paint, are exactly the old shrine
  assert.equal(at('2026-10-10'),at(undefined));
  assert.equal((at('2026-10-10').match(/href="#rs-vase"/g)||[]).length,2);
  // the red 幡 keep their 菊 pattern in every season
  for(const d of ['2026-12-20','2027-04-20','2027-07-20','2026-10-10'])assert.equal((at(d).match(/href="#rs-flower"/g)||[]).length,(at("2026-10-10").match(/href="#rs-flower"/g)||[]).length);
}
// 書架の一輪 (Claude, 2026-12-30): the study shelf's vase takes the same 花期 key; no key (or ''/unknown) is the old 菊 shelf.
{
  const old=SanjoRooms.shelf();
  assert.equal(SanjoRooms.shelf(''),old);
  assert.equal(SanjoRooms.shelf('nope'),old);
  assert.ok(old.includes('href="#rs-vase"'));
  const study=SanjoRooms.paint('study',{period:'morning',weather:{kind:'clear'}});
  for(const k of ['tsubaki','yamabuki','kikyo']){
    const svg=SanjoRooms.shelf(k);
    assert.equal((svg.match(new RegExp('href="#rs-vase-'+k+'"','g'))||[]).length,1,k);
    assert.ok(!svg.includes('href="#rs-vase"')&&!/NaN|undefined/.test(svg));
    // the study's own panels carry the defs the shelf points at
    assert.ok(study.includes('id="rs-vase-'+k+'"'),k+' defs in the study print');
    // same screen, same place: only the flowers change
    assert.equal(svg.replace('#rs-vase-'+k,'#rs-vase'),old);
  }
}
// 衣更え (Claude, 2026-12-30): the 寝所's 衣桁 follows the 武家 衣更え by the 旧暦; 袷 keeps the old drawing unchanged.
{
  const K=SanjoRooms.koromo,at=lunar=>SanjoRooms.paint('bedroom',{period:'morning',weather:{kind:'clear'},lunar});
  for(const [m,d,leap,k] of [[4,1,0,''],[5,4,0,''],[5,5,0,'katabira'],[6,15,0,'katabira'],[8,30,0,'katabira'],[9,1,0,''],[9,8,0,''],
    [9,9,0,'wata'],[11,20,0,'wata'],[1,1,0,'wata'],[3,30,0,'wata'],[4,29,1,''],[5,2,1,'katabira'],[8,10,1,'katabira'],[9,3,1,'wata'],[3,15,1,'wata']])
    assert.equal(K({month:m,day:d,leap:!!leap}),k,`${leap?'閏':''}${m}/${d}`);
  assert.equal(K(undefined),'');assert.equal(K(null),'');
  const awase=at({month:4,day:10}),kata=at({month:6,day:1}),wata=at({month:11,day:1});
  // the old 袷 drawing, byte for byte
  assert.ok(awase.includes('<path d="M665 112H749L752 166Q747 176 729 170L731 226Q706 233 682 226L687 170Q660 174 664 159Z" fill="#4b6262" stroke="#363e36" stroke-width="2"/>'));
  assert.equal(at(undefined),awase,'no calendar → 袷 as before');
  assert.ok(!awase.includes('#8e3d2e')&&!awase.includes('url(#rs-asa)'));
  assert.ok(kata.includes('url(#rs-asa)')&&kata.includes('fill-opacity=".86"')&&!kata.includes('#4b6262'),'帷子: pale unlined hemp');
  assert.ok(wata.includes('#4b6262')&&wata.includes('#8e3d2e'),'綿入: same 小袖 with 袘');
  for(const svg of [awase,kata,wata]){
    assert.ok(!/NaN|undefined/.test(svg));
    for(const [,id] of svg.matchAll(/href="#([^"]+)"|url\(#([^)]+)\)/g))if(id)assert.ok(svg.includes('id="'+id+'"'),id);
    assert.equal((svg.match(/M658 113h103v4H658z/g)||[]).length,1,'one rod, same place');
  }
  // other rooms do not change with the 衣更え
  for(const scene of ['veranda','study','shrine','robata'])
    assert.equal(SanjoRooms.paint(scene,{period:'morning',weather:{kind:'clear'},lunar:{month:6,day:1}}),SanjoRooms.paint(scene,{period:'morning',weather:{kind:'clear'},lunar:{month:11,day:1}}));
}
// 四季の屏風 (Claude, 2026-12-30): the 寝所 screen turns with the 旧暦 season; 4–6月 (and no calendar) is the old screen.
{
  const B=SanjoRooms.byobu,at=(lunar,period='night')=>SanjoRooms.paint('bedroom',{period,weather:{kind:'clear'},lunar});
  for(const [m,leap,k] of [[1,0,'haru'],[3,0,'haru'],[3,1,'haru'],[4,0,''],[6,0,''],[6,1,''],[7,0,'aki'],[9,0,'aki'],[10,0,'fuyu'],[12,0,'fuyu']])
    assert.equal(B({month:m,day:1,leap:!!leap}),k,`${leap?'閏':''}${m}月`);
  assert.equal(B(undefined),'');assert.equal(B(null),'');
  // summer is byte for byte the screen as it was (with the same 衣桁)
  const strip=svg=>svg.replace(/<g class="rs-byobu-.*?(?=\n\s*<\/g>\n\s*<rect width=)/s,'');
  for(const m of [2,8,11]){
    const k=B({month:m,day:1}),svg=at({month:m,day:1});
    assert.ok(svg.includes('class="rs-byobu-'+k+'"'),k);
    assert.ok(!/NaN|undefined/.test(svg));
    for(const [,id] of svg.matchAll(/href="#([^"]+)"/g))assert.ok(svg.includes('id="'+id+'"'),id);
    assert.equal((svg.match(/class="rs-byobu-/g)||[]).length,1,'one season at a time');
  }
  assert.ok(!at({month:5,day:1}).includes('rs-byobu'));
  assert.equal(at(undefined),at({month:4,day:10}),'no calendar → the old screen and 袷');
  // only the screen changes: same 衣桁 for months in the same 衣更え band
  for(const m of [1,2,11])assert.equal(strip(at({month:m,day:1})),strip(at({month:12,day:20})),m+'月: 綿入, only the screen differs');
  assert.equal(strip(at({month:7,day:1})),at({month:5,day:20}),'autumn without its overlay is the summer screen in 帷子');
  assert.notEqual(at({month:7,day:1}),at({month:5,day:20}));
  // the study shelf's small screen keeps the plain landscape
  assert.ok(!SanjoRooms.shelf().includes('rs-byobu'));
}
// 薪の嵩 (Claude, 2026-12-30): the 炉端 woodpile grows for winter and shrinks back; summer adds nothing to the base art.
{
  const M=SanjoRooms.maki,at=date=>SanjoRooms.paint('robata',{period:'morning',weather:{kind:'clear'},date});
  for(const [date,k] of [['2026-04-01',''],['2026-10-14',''],['2026-10-15','aki'],['2026-11-30','aki'],['2026-12-01','fuyu'],
    ['2027-01-15','fuyu'],['2027-02-28','fuyu'],['2028-02-29','fuyu'],['2027-03-01','nagori'],['2027-03-31','nagori'],['2027-07-20','']])assert.equal(M(date),k,date);
  assert.equal(M(undefined),'');
  const logs=svg=>(svg.match(/rx="4" ry="8"/g)||[]).length,shiba=svg=>svg.includes('#c7ab6c');
  assert.ok(!at('2027-07-20').includes('rs-maki'),'summer: base art only');
  assert.equal(logs(at('2026-10-20')),1);assert.ok(shiba(at('2026-10-20')));
  assert.equal(logs(at('2027-01-15')),2);assert.ok(shiba(at('2027-01-15')));
  assert.equal(logs(at('2027-03-10')),1);assert.ok(!shiba(at('2027-03-10')));
  for(const d of ['2026-10-20','2027-01-15','2027-03-10'])assert.ok(!/NaN|undefined/.test(at(d)));
  // only the pile differs between two winter-free dates with the same persimmon stage
  assert.equal(at('2026-05-01'),at('2026-10-01'));
  assert.notEqual(at('2026-10-01'),at('2026-10-15'));
}
// 柱の団扇 (Claude, 2026-12-30): a fan on the 炉端 pillar in the heat only; other seasons keep the base art.
{
  const U=SanjoRooms.uchiwa,at=date=>SanjoRooms.paint('robata',{period:'morning',weather:{kind:'clear'},date});
  for(const [date,k] of [['2027-06-09',''],['2027-06-10','natsu'],['2027-08-01','natsu'],['2027-09-15','natsu'],['2027-09-16',''],
    ['2027-01-15',''],['2027-04-20','']])assert.equal(U(date),k,date);
  assert.equal(U(undefined),'');
  assert.ok(at('2027-07-20').includes('rs-uchiwa'));assert.ok(!at('2027-05-20').includes('rs-uchiwa'));
  assert.ok(!/NaN|undefined/.test(at('2027-07-20')));
  // only the fan differs from early June, same persimmon (none) and woodpile (none)
  assert.equal(at('2027-07-20').replace(/<g class="rs-uchiwa">.*?<\/g><\/g>/,''),at('2027-06-01'));
}
// 蚊遣火 (Claude, 2026-12-31): a smoking pot on the 炉端 boards on summer evenings only.
{
  const Y=SanjoRooms.kayari,at=(date,period='dusk')=>SanjoRooms.paint('robata',{period,weather:{kind:'clear'},date});
  for(const [date,period,k] of [['2027-05-31','dusk',''],['2027-06-01','dusk','kayari'],['2027-08-01','dusk','kayari'],['2027-09-15','dusk','kayari'],
    ['2027-09-16','dusk',''],['2027-07-20','afternoon',''],['2027-07-20','night',''],['2027-07-20','dawn',''],['2027-01-15','dusk','']])assert.equal(Y(date,period),k,date+' '+period);
  assert.equal(Y(undefined,'dusk'),'');
  assert.ok(at('2027-07-20').includes('rs-kayari'));assert.ok(!at('2027-07-20','night').includes('rs-kayari'));
  assert.ok(!/NaN|undefined/.test(at('2027-07-20')));
  // only the pot differs from the same evening's base: the daytime print is unchanged
  assert.equal(at('2027-07-20').replace(/<g class="rs-kayari">(?:(?!<g class="rs-).)*$/,''),at('2027-07-20','afternoon'));
}
// 仏前の鏡餅 (Claude, 2026-12-31): a pair of 鏡餅 before the 地蔵 from 旧暦 12/28 until the 鏡開き on 1/20.
{
  const K=SanjoRooms.kagami,L=(month,day,leap=false)=>({month,day,leap});
  const at=(lunar,date='2027-02-10')=>SanjoRooms.paint('shrine',{period:'morning',weather:{kind:'clear'},date,lunar});
  for(const [l,k] of [[L(12,27),''],[L(12,28),'kagami'],[L(12,30),'kagami'],[L(1,1),'kagami'],[L(1,19),'kagami'],[L(1,20),''],
    [L(1,5,true),''],[L(11,29),''],[L(6,1),''],[L(12,28,true),'kagami']])assert.equal(K(l),k,JSON.stringify(l));
  assert.equal(K(undefined),'');assert.equal(K({}),'');
  const on=at(L(1,3)),off=at(L(1,20));
  assert.equal((on.match(/<g transform="translate\((364|436) 326\) scale\(.86\)">/g)||[]).length,2,'one on each side of the 香炉');
  assert.ok(on.includes('rs-kagami')&&!off.includes('rs-kagami'));
  assert.ok(!/NaN|undefined/.test(on));
  // outside the season the shrine is exactly as before (the flowers still follow the solar date)
  assert.equal(off,at(undefined));
  assert.equal(on.replace(/<g class="rs-kagami">.*$/,''),off,'only the 鏡餅 are added');
}
