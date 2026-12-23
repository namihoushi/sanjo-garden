'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const K=require('../keepsakes.js'), Inner=require('../inner-life.js');
const src=fs.readFileSync(path.join(__dirname,'../presentation.js'),'utf8');
// Execute the actual two presentation stages, not an independently copied condition.
const seat=src.split('\n').filter(l=>l.includes('const studyNapSeated=')||l.includes("if(scene==='study'&&cat.visible&&cat.x>=213")).join('\n');
const clearance=src.split('\n').find(l=>l.includes('if(daily&&!studyNapSeated'));
assert.ok(seat.includes('SanjoKeepsakes.seat')&&clearance);
const render=new Function('scene','s','story','cat','daily','SanjoLife','SanjoKeepsakes',seat+'\nconst verandaPaperClear=false,sharedCatPaperClear=false,studyVisitClear=false;\n'+clearance+'\nreturn cat;');
const slot=2000000;
function history(spot){return {cursor:slot+1,garden:{cat:{scene:'study',action:'sleep',changed:slot}},keepsakes:{nap:{since:slot,spot}},inner:{paper:{scene:'study',stage:'mark'}}};}
const life={visible:s=>s.visible};
for(const [spot,x,y] of [['reader',289,409],['painter',465,409],['sun',157,390],['shade',543,409]]){
  const h=history(spot),before=JSON.stringify(h);
  for(const stage of ['mark','written','blank']){
    h.inner.paper.stage=stage;
    const stable=JSON.stringify(h),daily=Inner.props(h,'study');
    if(stage!=='blank')assert.ok(daily);
    const cat=render('study',{visible:true},h,{visible:true,action:'sleep',x:350,y:390},daily,life,K);
    assert.equal(cat.x,x);assert.equal(cat.y,y);
    assert.equal(JSON.stringify(h),stable);
  }
  assert.equal(JSON.parse(before).keepsakes.nap.spot,spot);
}
const h=history('reader'),daily=Inner.props(h,'study');
for(const [scene,visible,action,mutate] of [
  ['veranda',true,'sleep',()=>{}],['study',false,'sleep',()=>{}],
  ['study',true,'near',()=>{}],['study',true,'sleep',h=>delete h.keepsakes],
  ['study',true,'sleep',h=>h.keepsakes.nap.since--],
  ['study',true,'sleep',h=>h.garden.cat.scene='veranda'],
  ['study',true,'sleep',h=>h.garden.cat.action='near']
]){
  const h=history('reader');mutate(h);
  const cat=render(scene,{visible},h,{visible:true,action,x:350,y:390},daily,life,K);
  assert.equal(cat.x,195);assert.equal(cat.y,402);
}
const hidden=render('study',{visible:true},h,{visible:false,action:'sleep',x:350,y:390},daily,life,K);
assert.equal(hidden.visible,false);assert.equal(hidden.x,350);
const old=history('unknown'),cat={visible:true,action:'sleep',x:350,y:390};
assert.equal(K.seat(old,cat),false);assert.equal(cat.x,530);
console.log('study nap anchor and daily prop clearance passed');
