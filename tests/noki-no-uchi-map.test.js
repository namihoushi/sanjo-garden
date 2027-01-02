'use strict';
// 軒の内・山居図 (Claude, 2027-01-02): the map follows the close-up (#629). In rain or snow a veranda garden look
// (look / flowers) is drawn seated at the veranda seat, not standing at the edge in the wet. On dry days the
// two stand at the veranda's edge side by side instead of on one shared spot. Presentation only.
const assert=require('node:assert/strict');
const M=require('../mountain-model.js');
const seat=[[591,490],[555,511]]; // sites.veranda.at + the usual per-person offsets
const cast=(b,t,kind,scene='veranda')=>{
  const s={pose:'rest',away:{},livingHistory:{actors:{尊氏:{status:'active',scene,id:b},直义:{status:'active',scene,id:t}}}};
  const before=JSON.stringify(s),people=M.cast(s,kind?{period:'afternoon',weather:{kind}}:{period:'afternoon'});
  assert.equal(JSON.stringify(s),before,'cast is read-only');
  return people;
};
for(const kind of ['rain','snow']){
  const [bro,tada]=cast('look','flowers',kind);
  assert.deepEqual([bro.zone,bro.pose,bro.action,bro.foot],['veranda','sit','檐下赏庭',seat[0]],kind+' bro');
  assert.deepEqual([tada.zone,tada.pose,tada.action,tada.foot],['veranda','sit','檐下看花',seat[1]],kind+' tada');
  // Other veranda activities are unchanged in the wet.
  const [b2,t2]=cast('tea','birds',kind);
  assert.deepEqual([b2.pose,b2.action,t2.pose,t2.action],['tea','饮茶','watch','观鸟']);
}
// Dry days (and callers without weather) keep the standing look at the edge, now on two separate spots.
for(const kind of ['clear','cloudy',null]){
  const [bro,tada]=cast('look','flowers',kind);
  assert.deepEqual([bro.pose,bro.action,bro.foot],['flowers','赏庭',[652,513]]);
  assert.deepEqual([tada.pose,tada.action,tada.foot],['flowers','看花',[620,522]]);
  assert.notDeepEqual(bro.foot,tada.foot);
}
// A look elsewhere (not the veranda) is never rewritten, even in rain.
const [pb]=cast('look','look','rain','pines');
assert.deepEqual([pb.zone,pb.pose,pb.action],['pines','flowers','赏庭']);
console.log('Noki no uchi (map): wet-weather veranda looks sit under the eaves; dry-day lookers stand apart');
