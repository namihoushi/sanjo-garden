(function(root){
'use strict';
function device(){
 let worker,ready=false,pending;
 function stop(){
   ready=false;
   worker?.terminate();
   worker=null;
   pending?.(new Error('stopped'));
 }
 function wait(start,ms){
   return new Promise((resolve,reject)=>{
     const timer=setTimeout(stop,ms);
     pending=err=>{clearTimeout(timer);pending=null;reject(err);};
     worker.onerror=stop;
     worker.onmessage=({data})=>{
       if(data.error)return stop();
       clearTimeout(timer);pending=null;resolve(data);
     };
     start();
   });
 }
 return {
   stop,available:()=>ready&&!pending,
   async load(){
     stop();
     worker=new Worker(new URL('cognition/device.js',document.baseURI),{type:'module'});
     ready=(await wait(()=>{},600000)).ready===true;
     if(!ready)throw Error();
   },
   async generate(messages){
     if(!ready||pending)throw Error();
     return (await wait(()=>worker.postMessage(messages),90000)).text;
   }
 };
}
const clean=s=>s.replace(/<\|[^|]{0,60}\|>/g,'').trim().slice(0,400);
function relevant(rows,actor,question){
 const terms=new Set(Array.from(question).filter(c=>/[\p{L}\p{N}]/u.test(c)));
 return rows.filter(r=>r.actor===actor).reverse().map(r=>({
   score:[...new Set(r.body)].filter(c=>terms.has(c)).length,
   text:clean(r.body).slice(0,35)+' → '+clean(r.reply).slice(0,55)
 })).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,2).map(x=>x.text);
}
function prompt(ctx,rows,study=false){
 const {actor,letter:{body}}=ctx;
 const elder=actor==='takauji';
 const voice=elder?'我是隐居山中的画家尊氏，爱画鸟兽，常由眼前景物想到一幅画。':'我是隐居山中的学者直义，喜欢细察事物，推敲原因，亲自验证。';
 const prior=relevant(rows,actor,body).join('；');
 const task=study?'写一则山居札记：':'天意来信：';
 const start=study?(elder?'我想画':'我想记下'):/会.*[？?]/.test(body)?'天意殿，我会':'天意殿，';
 return {messages:[{role:'system',content:voice+'用第一人称写两句自然简洁的中文，只写正文。'},
 {role:'user',content:'山里在下雨。你想做什么？'},
 {role:'assistant',content:elder?'我想画一只避雨的雀，屋檐只画半边。':'我想在阶前放一只碗，看看一夜能接多少雨。'},
 {role:'user',content:(prior?'旧札：'+prior+'。':'')+task+clean(body)}],start};
}
function stone(st){
 if(!st)return '';
 if(st.yuki>0)return '积雪';
 if(st.ochiba==='hana')return '山樱花瓣';
 if(['momiji','momiji-sukoshi'].includes(st.ochiba))return '红叶';
 if(st.shimo>0)return '霜';
 if(st.nure>0)return '水光';
 return '苔';
}
function research(actor,world,notes){
 const own=notes.filter(n=>n.actor===actor&&n.intent!=='defer');
 if(own.some(n=>n.world.day===world.day))return null;
 const scene=world.stone?'溪边的漱玉石上有'+world.stone+'。':world.rain?'山中落雨。':'山中无雨。';
 const angle=actor==='takauji'?'闲暇作画，不必计较用纸。':'为节省纸张与算力，只记山居的变化。';
 const stage=own.length?(own.at(-1).stage+1)%3:0;
 const step=['写一处值得留心的细节。','写一个可以验证上次想法的小实验。','用院里现有物件添一件东西，写下具体的所望。'][stage];
 const prior=stage?clean(own.at(-1).reply).slice(0,90):'';
 return {stage,body:scene+angle+(prior?'上回记下：'+prior:'')+step};
}
function imported(raw,actor,world){
 const n=JSON.parse(raw);
 if(n?.actor!==actor||n.day!==world.day||n.rain!==world.rain||
    !['observe','write','defer'].includes(n.intent)||typeof n.text!=='string'||
    !n.text.trim()||n.text.length>600)throw Error();
 return {actor,world,body:'建设部阶段札记',reply:n.text,source:'建设部代拟',intent:n.intent};
}
function check(rows,actor,body,now){
 const own=rows.filter(r=>r.actor===actor&&r.at);
 const today=own.filter(r=>Math.floor(r.at/86400000)===Math.floor(now/86400000));
 if(today.some(r=>r.body.trim()===body.trim()))return '重复，今日暂缓';
 if(today.length>=6)return '今日六次已用完，明日再议';
 if(own.some(r=>now-r.at<60000))return '歇息一分钟';
 return '';
}
async function generate(engine,ctx,rows,study=false){
 if(!engine.available())throw Error();
 const input=prompt(ctx,rows,study);
 const text=await engine.generate(input);
 if(typeof text!=='string'||!text.trim()||text.length>600||/<\||https?:\/\//i.test(text))throw Error();
 const sentences=text.trim().match(/[^。！？!?]*[。！？!?][」”]?/g);
 const reply=sentences?.slice(0,2).join('').trim();
 if(!reply||reply.length<input.start.length+4||/AI助手|语言模型|人工智能|作为助手|请咨询专业|<|https?:/i.test(reply))throw Error();
 const intent=study&&/需要.*时间.*思考|再想一想|暂缓|尚不清楚|以后再/.test(reply)?'defer':'observe';
 return {reply,reflection:'个人草稿：'+reply.slice(0,100),intent};
}
const api={stone,device,prompt,generate,relevant,research,imported,check};
if(typeof module!=='undefined')module.exports=api;else root.SanjoLocal=api;
})(globalThis);
