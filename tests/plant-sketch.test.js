'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const life=fs.readFileSync(require.resolve('../life.js'),'utf8').replace('const api = {advance,','const api = {finish,advance,');
const daybook=fs.readFileSync(require.resolve('../daybook.js'),'utf8');
const root={SanjoDepth:{memorial(){},made(){}},SanjoEveryday:{activities:{},leaf(){return {}}},SanjoKeepsakes:{essays:{}}};
vm.runInNewContext(life,root);vm.runInNewContext(daybook,root);
const L=root.SanjoLife,D=root.SanjoDaybook,date='2027-10-15',g={date,season:{name:'秋'},weather:{kind:'clear'},minutes:1250};
function make(stage,slot,n=1,scene='veranda',recent=[]){
  const who='直义',h={active:{[who]:{id:'flowers',n}},worked:{},counts:{},completed:{},years:{},traces:{},objects:{},recent:structuredClone(recent),garden:{cat:{scene:'veranda',action:'sleep'}},actors:{}};
  L.finish(h,who,{id:'flowers',scene,observed:stage},g,slot);return h;
}
function page(h,slot){
  const state={daybook:{start:date,last:'',pages:{}}},before=JSON.stringify(h);
  D.observe(state,h,g,slot);
  assert.equal(JSON.stringify(h),before);
  // The day's sketch survives until binding even if the recent row is no longer retained.
  const later={...h,recent:[],active:{},counts:{}};
  D.observe(state,later,{...g,minutes:1260},slot+1);
  const p=state.daybook.pages[date],frozen=JSON.stringify(state);
  D.observe(state,h,{...g,minutes:1260},slot);
  assert.equal(JSON.stringify(state),frozen);
  return p;
}
const motifs=new Set();
for(const stage of ['shoot','leaf','flower','fruit','dormant']){
  let drawn=0,quiet=0;
  for(let slot=1;slot<=60;slot++){
    const h=make(stage,slot),row=h.recent[0];
    assert.equal(row.fact,stage);
    if(row.plantSketch){
      drawn++;assert.equal(row.plantSketch,stage);assert.ok(row.text.includes('淡墨'));
      assert.equal(page(h,slot).home.plantSketch,stage);
    }else{
      quiet++;assert.ok(!row.text.includes('淡墨'));assert.equal(page(h,slot).home.plantSketch,undefined);
    }
  }
  assert.ok(drawn&&quiet);
  const work=D.plantSketch(stage);assert.ok(work.svg.includes('<path'));motifs.add(work.svg);
}
assert.equal(motifs.size,5);
for(const stage of [undefined,null,'unknown','toString','<script>'])assert.equal(D.plantSketch(stage),null);
for(const [n,scene] of [[0,'veranda'],[2,'veranda'],[3,'veranda'],[1,'study']])
  assert.ok(!make('shoot',1,n,scene).recent[0].plantSketch);
for(const variant of [{participants:['尊氏']},{participants:['直义','尊氏']},{source:'import'},{date:'2027-10-14'},{fact:'leaf'},{plantSketch:'unknown'}]){
  const h=make('shoot',1);h.recent[0]={...h.recent[0],plantSketch:'shoot',...variant};
  assert.equal(page(h,1).home.plantSketch,undefined);
}
console.log('plant sketch: witnessed drawing, optional choice, evening binding, unknown stages and old rows OK');

 // Returning to an actual earlier sketch is optional, even if the plant changed.
const prior={id:'flowers',source:'simulation',participants:['直义'],fact:'shoot',plantSketch:'shoot',date:'2027-10-14',slot:1};
const last=h=>h.recent.at(-1);
for(const stage of ['shoot','leaf']){
  let drawn=0,quiet=0;
  for(let slot=2;slot<=240;slot++){
    const h=make(stage,slot,2,'veranda',[prior]), row=last(h);
    if(row.plantSketch){
      drawn++;
      assert.equal(row.plantSketch,stage);
      assert.ok(row.text.includes('又以淡墨'));
      assert.equal(page(h,slot).home.plantSketch,stage);
      assert.equal(h.counts.flowers,1);
      assert.equal(h.active['直义'].n,3);
    }else{
      quiet++;
      assert.ok(!row.text.includes('又以淡墨描下'));
    }
    assert.equal(JSON.stringify(last(make(stage,slot,2,'veranda',[prior]))),JSON.stringify(row));
    assert.equal(JSON.stringify(h.recent[0]),JSON.stringify(prior));
  }
  assert.ok(drawn>0&&quiet>0);
  console.log('return ink study '+stage+': '+drawn+'/239');
}
for(const patch of [{source:'import'},{participants:['尊氏']},{participants:['直义','尊氏']},{plantSketch:null},{fact:'leaf'},{date},{date:'2027-10-16'},{date:'2027-10-07'},{slot:500},{slot:undefined},{id:'look'},{fact:'unknown',plantSketch:'unknown'}]){
  for(let slot=2;slot<=60;slot++)assert.equal(last(make('leaf',slot,2,'veranda',[{...prior,...patch}])).plantSketch,undefined);
}
for(const [n,scene] of [[0,'veranda'],[3,'veranda'],[2,'study']])
  for(let slot=2;slot<=60;slot++)assert.equal(last(make('leaf',slot,n,scene,[prior])).plantSketch,undefined);
console.log('return ink study: witnessed prior, optional repetition, exact stage, daybook, old rows and deterministic replay OK');


// Reviewing an actual private drawing is optional and is not a new artwork.
for(const stage of ['shoot','leaf']){
  let reviews=0,draws=0,ordinary=0;
  for(let slot=2;slot<=240;slot++){
    const h=make(stage,slot,2,'veranda',[prior]),row=last(h);
    if(row.text.includes('取出旧日淡墨小图')){
      reviews++;
      assert.equal(row.plantSketch,undefined);
      assert.equal(row.fact,stage);
      assert.equal(row.participants.length,1);
      assert.equal(row.participants[0],'直义');
      assert.ok(row.text.includes(stage==='shoot'?'今日只看不添笔':'暂且不添笔'));
      assert.equal(page(h,slot).home.plantSketch,undefined);
      assert.equal(h.active['直义'].n,3);
      assert.equal(JSON.stringify(h.recent[0]),JSON.stringify(prior));
    }else if(row.plantSketch)draws++;else ordinary++;
  }
  assert.ok(reviews>0&&draws>0&&ordinary>0);
  console.log('private sketch review '+stage+': '+reviews+' review, '+draws+' draw, '+ordinary+' ordinary');
}
for(const patch of [{source:'import'},{participants:['尊氏']},{participants:['直义','尊氏']},{plantSketch:null},{fact:'leaf'},{date},{date:'2027-10-16'},{date:'2027-10-07'},{slot:500},{slot:undefined},{id:'look'},{fact:'unknown',plantSketch:'unknown'}]){
  for(let slot=2;slot<=60;slot++)assert.ok(!last(make('leaf',slot,2,'veranda',[{...prior,...patch}])).text.includes('取出旧日淡墨小图'));
}
for(const [n,scene] of [[0,'veranda'],[1,'veranda'],[3,'veranda'],[2,'study']])
  for(let slot=2;slot<=60;slot++)assert.ok(!last(make('leaf',slot,n,scene,[prior])).text.includes('取出旧日淡墨小图'));
console.log('private sketch review: no new art, no fabricated memory, optional and deterministic');
