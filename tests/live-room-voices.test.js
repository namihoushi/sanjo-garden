'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(source, assert) {
  const sceneNames={study:'Study',robata:'Hearth',veranda:'Veranda'};
  let count=0;
  function check(value,expected,msg){assert(value===expected,msg+' got '+value+' expected '+expected);count++}
  function setup() {
    const el=()=>({children:[],dataset:{},setAttribute(){},addEventListener(){},append(x){this.children.push(x)},after(){},querySelector(){return null},textContent:''});
    const svg=el(), dialog=el(), status=el();
    const document={querySelector:()=>svg,createElement:el,createElementNS:el,getElementById:id=>id==='dialog'?dialog:status};
    const s={scene:[],livingHistory:{actors:{'尊氏':{scene:'study',id:'rest'},'直义':{scene:'study',id:'rest'}}}};
    let browse=false, visible=true, time=100000;
    const window={SanjoPresentation:{browsing:()=>browse,follow:()=> 'study'}};
    const SanjoLife={visible:()=>visible,depth:{places:sceneNames},SLOT:100000,projects:[],ordinary:{rest:{name:'rest'}}};
    const paint=new Function('document','SanjoLife','s','window','manual','simMs','paint',source+'\nreturn paint;')(document,SanjoLife,s,window,0,()=>time,()=>{dialog.textContent=s.scene.join('\n')});
    return {s,svg,dialog,paint,setBrowse:v=>browse=v,setVisible:v=>visible=v,setTime:v=>time=v};
  }
  for(const from of ['尊氏','直义'])for(const accepted of [undefined,true,false]){
    const f=setup(), h=f.s.livingHistory;
    h[accepted===undefined?'invitation':'response']={from,accepted,id:'tea',slot:1};
    const prefix=from==='尊氏'?'尊氏 ·':'直義 ·';
    for(const room of ['study','robata','veranda']){
      f.svg.dataset.scene=room; f.paint();
      check(f.dialog.textContent.startsWith(prefix),room==='study',from+' '+accepted+' '+room);
    }
    h.actors[from].scene='robata';f.svg.dataset.scene='study';f.paint();
    check(f.dialog.textContent.startsWith(prefix),false,'other brother alone');
    f.svg.dataset.scene='robata';f.paint();
    check(f.dialog.textContent.startsWith(prefix),true,'speaker present after moving');
    f.setBrowse(true);f.paint();check(f.dialog.textContent,'','static browse');
    f.setBrowse(false);f.setVisible(false);f.paint();check(f.dialog.textContent,'','paused');
    f.setVisible(true);f.setTime(145000);f.paint();check(f.dialog.textContent,'','expired');
    f.setTime(100000);f.s.scene=['story'];f.paint();check(f.dialog.textContent,'story','existing caption');
    f.s.scene=[];delete h.actors[from];f.paint();check(f.dialog.textContent,'','missing actor');
  }
  return count;
}
console.log(run(fs.readFileSync(path.join(__dirname,'../life-scene.js'),'utf8'),assert.ok)+' invitation/response room checks passed');
