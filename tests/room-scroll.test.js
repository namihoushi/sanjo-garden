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
