// Optional local mailbox, deliberately outside game saves and backups.
(() => {
 'use strict';
 const core=window.SanjoCognition, key='sanjo-letters-v1';
 const entry=document.createElement('button'), box=document.createElement('dialog');
 entry.textContent='漱玉 · 书信（实验）';
 entry.id='openLetters';
 document.getElementById('exportSave').parentElement.before(entry);
 box.style.cssText='width:min(92vw,32rem);color:#514b40;background:#faf6eb;border:1px solid #bea98b;border-radius:14px;line-height:1.7;overflow-wrap:anywhere';
 box.innerHTML=`<form method="dialog"><button style="float:right">合上</button></form>
 <h3>漱玉 · 山中赠答</h3>
 <p>本地模拟回信，不联网。默认刷新即忘。请勿填写隐私。</p>
 <button id="keep">开启或读取本机信箱</button> <button id="erase">清空并停用</button>
 <p><label>寄予 <select id="recipient"><option value="takauji">尊氏</option><option value="tadayoshi">直义</option></select></label></p>
 <textarea maxlength="2000" aria-label="笺文" autocomplete="off" rows="3" style="width:100%;font:inherit"></textarea>
 <button id="post">投笺</button> <span role="status"></span><section style="white-space:pre-wrap"></section>`;
 document.body.append(box);
 const find=q=>box.querySelector(q), actor=find('select'), draft=find('textarea'), status=find('span');
 let records=[], session=null;
 function render(){
   const history=find('section');
   history.replaceChildren();
   for(const row of records.filter(x=>x.actor===actor.value).reverse()){
     const p=document.createElement('p');
     p.textContent='第'+row.world.day+'日 · 天意\n'+row.body+'\n'+actor.selectedOptions[0].text+' · 模拟回信\n'+row.reply;
     history.append(p);
   }
   status.textContent=session?'本机保存中':'仅本页';
   find('#keep').disabled=!!session;
 }
 async function replay(rows){
   if(!Array.isArray(rows)||rows.length>40)throw Error();
   let state=core.create();
   for(const r of rows){
     state=core.send(state,r.actor,r.id,r.body,r.world);
     state=await core.think(state,r.actor,r.id,()=>r);
   }
   return state;
 }
 function read(){
   const raw=localStorage.getItem(key);
   if(raw===null)return null;
   const data=JSON.parse(raw);
   if(data?.version!==1||typeof data.session!=='string'||!data.session)throw Error();
   return data;
 }
 let busy=false;
 async function run(action,lock){
   if(busy)return;
   busy=true;
   draft.disabled=actor.disabled=true;
   try{
     if(lock)await navigator.locks.request(key,action);
     else await action();
     render();
   }catch{
     status.textContent='未完成。请检查本机存储、浏览器锁支持或重新打开信箱。';
   }finally{busy=false;draft.disabled=actor.disabled=false;}
 }
 find('#keep').onclick=()=>{
   if(records.length){status.textContent='请在投笺前开启。刷新会舍弃本页临时信件。';return;}
   if(!confirm('在此浏览器明文保留每人最近 20 封信和记忆，直到清空。共用设备者也能读取。确定开启？'))return;
   run(async()=>{
     const data=read()||{version:1,session:crypto.randomUUID(),records:[]};
     await replay(data.records);
     localStorage.setItem(key,JSON.stringify(data));
     records=data.records;session=data.session;
   },true);
 };
 find('#post').onclick=()=>{
   if(!draft.value.trim()){status.textContent='请先写笺。';return;}
   run(async()=>{
     const data=session?read():null;
     if(session&&data?.session!==session)throw Error();
     const rows=data?data.records:records;
     const row={actor:actor.value,id:crypto.randomUUID(),body:draft.value,world:{day:s.day,rain:s.rain}};
     const state=core.send(await replay(rows),row.actor,row.id,row.body,row.world);
     const next=await core.think(state,row.actor,row.id);
     row.reply=next.results.at(-1).reply;
     row.reflection=next.memories[row.actor].at(-1).text;
     const updated=[...rows,row];
     if(updated.filter(x=>x.actor===row.actor).length>20)updated.splice(updated.findIndex(x=>x.actor===row.actor),1);
     if(data)localStorage.setItem(key,JSON.stringify({...data,records:updated}));
     records=updated;draft.value='';
   },!!session);
 };
 find('#erase').onclick=()=>{
   if(confirm('删除本机信箱、当前页的临时信件及草稿？'))run(()=>{
     localStorage.removeItem(key);
     records=[];session=null;draft.value='';
   },!!navigator.locks);
 };
 addEventListener('storage',e=>{
   if(session&&(e.key===key||e.key===null)){
     try{
       const data=read();
       if(data?.session===session&&Array.isArray(data.records)){
         records=data.records;render();return;
       }
     }catch{}
     records=[];session=null;render();
   }
 });
 actor.onchange=render;
 window.SanjoLetters={open(){render();box.showModal();}};
 entry.onclick=window.SanjoLetters.open;
})();
