'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../quiet-life'),Depth=require('../life-depth');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const slot=124,cat={visible:true,action:'watch'};
for(const stage of ['building','nesting','empty',undefined]){
  for(const period of ['morning','afternoon']){
    for(const weather of ['clear','cloudy','rain','snow']){
      for(const token of [120,121,122]){
        const h={cursor:slot,garden:{cat:{scene:'veranda',action:'watch',changed:token},bird:{stage}}};
        const g={period,weather:{kind:weather}},before=JSON.stringify({h,g,cat});
        const active=['building','nesting'].includes(stage)&&['clear','cloudy'].includes(weather);
        assert.equal(Depth.birdMotion(h,g,slot),active);
        let extra=0;
        for(let second=0;second<79;second++){
          const phase=(second+token%79)%79;
          const baseline=Q.catWatchEar(h,cat,'veranda',slot,second);
          const ear=Q.catWatchEar(h,cat,'veranda',slot,second,Depth.birdMotion(h,g,slot));
          const special=active&&phase>=52&&phase<55;
          assert.equal(ear,special?(token%2===0?1:-1):baseline);
          if(ear!==baseline)extra++;
        }
        assert.equal(extra,active?3:0);
        assert.equal(JSON.stringify({h,g,cat}),before);
        const second=(131-token%79)%79;
        assert.equal(Q.catWatchEar({...h,invitation:{}},cat,'veranda',slot,second,true),0);
        assert.equal(Q.catWatchEar(h,{...cat,visible:false},'veranda',slot,second,true),0);
        assert.equal(Q.catWatchEar(h,{...cat,action:'sleep'},'veranda',slot,second,true),0);
      }
    }
  }
}
const h={cursor:126,garden:{bird:{stage:'building'},cat:{scene:'veranda',action:'watch',changed:120}}};
assert.equal(Depth.birdMotion(h,{period:'afternoon',weather:{kind:'clear'}},126),false);
assert.equal(Depth.birdMotion(h,{period:'morning',weather:{kind:'clear'}},126),true);
assert.equal(Depth.birdMotion(h,{period:'morning',weather:{kind:'clear'}},125),false);
assert.equal(Depth.birdMotion({cursor:126,garden:{}},{period:'morning',weather:{kind:'clear'}},126),false);
assert.equal(Depth.birdMotion(h,{},126),false);
const p=read('presentation.js');
assert.ok(p.includes("scene==='veranda'&&window.SanjoDepth?.birdMotion?.(story,light,Math.floor(simMs()/900000))"));
assert.ok(p.includes('catWatchEar=calm&&!isBrowsing()&&!reduced.matches&&!document.hidden&&!catPawBeat'));
const html=read('index.html'),sw=read('sw.js');
for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g))if(!url.includes('://'))assert.ok(sw.includes("'"+url+"'"),url);
console.log('bird episode ear cue: existing behavior preserved, no state mutation');
