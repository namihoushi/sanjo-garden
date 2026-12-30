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
  assert.equal(at('2026-06-21'),at('2026-03-01'));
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
