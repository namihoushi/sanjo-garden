'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../presentation.js'),'utf8');
const shape=require('./source-shape');
const browse=shape.statement(source,'  const isBrowsing=');
const paw=shape.statement(source,'    const pawBeat=');
const self=shape.statement(source,'    const selfCatCuriosity=');
const curious=shape.statement(source,'    const studyCatCurious=');
const check=new Function('manualScene','liveRoom','active','scene','eligible','blocked',`
 const s={away:blocked==='bro'?{bro:true}:blocked==='tada'?{tada:true}:blocked==='cat'?{cat:true}:{},story:blocked==='story'},calm=true,reduced={matches:blocked==='motion'},document={hidden:blocked==='hidden'},water=false,SanjoLife={visible:()=>active},daily=false,winterReading=false,voice=null,light={},story={},quietSecond=0,catPawBeat=false;
 const cat={visible:true,x:350,y:400},cast={people:[{visible:true,x:290,y:400}]};
 const window={SanjoCompanionship:{catPaw:()=>eligible},SanjoQuiet:{studyCatCuriosity:()=>eligible}};
 `+browse+paw+self+curious+'return [isBrowsing(),!!pawBeat,!!studyCatCurious,!!selfCatCuriosity];');
for(const scene of ['veranda','study'])for(const fixed of [false,true])for(const follow of [false,true])for(const active of [false,true])for(const eligible of [false,true]){
 const browsing=fixed&&(!follow||!active);
 const [actual,paw,curious]=check(fixed?scene:'',follow,active,scene,eligible);
 assert.equal(actual,browsing);
 assert.equal(paw,scene==='veranda'&&active&&eligible&&!browsing);
 assert.equal(curious,scene==='study'&&active&&eligible&&!browsing);
}
for(const blocked of ['bro','tada','cat','story','motion','hidden'])
 assert.equal(check('',false,true,'study',true,blocked)[3],false);
assert.equal(check('',false,true,'study',true)[3],true);
console.log('Live room cat gesture gates passed');
