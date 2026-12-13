// Optional local mailbox, deliberately outside game saves and backups.
(() => {
 'use strict';
 const core=window.SanjoCognition, key='sanjo-letters-v1';
 const local=window.SanjoLocal, engine=local.device();
 const world=()=>({day:s.day,rain:!!s.rain});
 const entry=document.createElement('button'), box=document.createElement('dialog');
 entry.textContent='漱玉 · 书信（实验）';
 entry.id='openLetters';
 document.getElementById('exportSave').parentElement.before(entry);
 box.style.cssText='width:min(92vw,32rem);color:#514b40;background:#faf6eb;border:1px solid #bea98b;border-radius:14px;line-height:1.7;overflow-wrap:anywhere';
 box.innerHTML=`<form method="dialog"><button style="float:right">合上</button></form>
 <h3>漱玉 · 山中赠答</h3>
 <p>默认离线模拟，刷新即忘。请勿填写隐私。</p>
 <button id="keep">开启或读取本机信箱</button> <button id="erase">清空并停用</button>
 <details><summary>無刀楽 · 设备内生成与山居所望帳</summary>
 <p>可选 Qwen2.5 0.5B · 首次约 542 MB，需较多内存与电量。建议 Wi-Fi。生成可能出错，只取笺首 400 字与同一人至多两则相关旧笺。失败改用模拟。</p>
 <button id="loadMind">加载本地模型</button> <button id="stopMind">卸载并清除模型缓存</button>
 <div id="mindState">未加载</div>
 <label><input id="study" type="checkbox">开匣或回到本页时自主研究（每人每游戏日最多一则）</label>
 <p>直义 · 认知经费与记忆　尊氏 · 画与和歌。经费上限 $0，所望仅供审阅。</p>
 <button id="brief">生成虚构题单</button> <button id="importNote">从笺文导入建设部 JSON</button>
 <pre style="white-space:pre-wrap" id="topic"></pre>
 <div id="notes" style="white-space:pre-wrap"></div>
 </details>
 <p><label>寄予 <select id="recipient"><option value="takauji">尊氏</option><option value="tadayoshi">直义</option></select></label></p>
 <textarea maxlength="2000" aria-label="笺文" autocomplete="off" rows="3" style="width:100%;font:inherit"></textarea>
 <button id="post">投笺</button> <span role="status"></span><section style="white-space:pre-wrap"></section>`;
 document.body.append(box);
 const find=q=>box.querySelector(q), actor=find('select'), draft=find('textarea'), status=find('span');
 let records=[],session=null,notes=[],attempts=[];
 function sync(data){
   records=data.records;session=data.session;
   notes=data.notes||[];attempts=data.attempts||[];
 }
 function save(){
   if(session)localStorage.setItem(key,JSON.stringify({version:1,session,records,notes,attempts}));
 }
 function reload(){
   if(!session)return;
   const data=read();
   if(data?.session!==session)throw Error();
   sync(data);
 }
 function mark(reason){find('#mindState').textContent=reason;}
 const names={takauji:'尊氏',tadayoshi:'直义'};
 function render(){
   const history=find('section');
   history.replaceChildren();
   find('#notes').textContent=notes.filter(x=>x.actor===actor.value).reverse().map(n=>
     '第'+n.world.day+'日 · '+n.source+' · '+names[n.actor]+(n.intent==='defer'?' · 暂缓':n.stage===2?' · 所望':'')+(n.world.stone?' · 漱玉题景「'+n.world.stone+'」':'')+'\n'+n.reply).join('\n\n');
   for(const row of records.filter(x=>x.actor===actor.value).reverse()){
     const p=document.createElement('p');
     p.textContent='第'+row.world.day+'日 · 天意\n'+row.body+'\n'+actor.selectedOptions[0].text+' · '+(row.source||'模拟回信')+'\n'+row.reply;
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
   status.textContent='处理中…';
   try{
     if(lock)await navigator.locks.request(key,action);
     else await action();
     render();
   }catch{
     status.textContent='未完成。请检查本机存储、浏览器锁支持或重新打开信箱。';
   }finally{busy=false;draft.disabled=actor.disabled=false;}
 }
 find('#keep').onclick=()=>{
   if(records.length||notes.length){status.textContent='请在投笺前开启。刷新会舍弃本页临时信件。';return;}
   if(!confirm('在此浏览器明文保留每人最近 20 封信、12 则札记及当日推理记录，直到清空。共用设备者也能读取。确定开启？'))return;
   run(async()=>{
     const data=read()||{version:1,session:crypto.randomUUID(),records:[]};
     await replay(data.records);
     localStorage.setItem(key,JSON.stringify(data));
     sync(data);
   },true);
 };
 // Attempts are independent of transcript eviction. Reserve under the mailbox
 // lock before inference. Temporary use has a page-local allowance.
 async function infer(ctx,rows,study=false){
   const {actor,letter:{body}}=ctx,now=Date.now();
   if(!engine.available())return null;
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body.trim()));
   const fingerprint=Array.from(new Uint8Array(digest)).join('.');
   const reason=local.check(attempts,actor,fingerprint,now);
   if(reason||!engine.available()){
     if(reason)mark(names[actor]+' · '+reason);
     return null;
   }
   attempts=attempts.filter(x=>Math.floor(x.at/86400000)===Math.floor(now/86400000));
   const slot={actor,body:fingerprint,at:now,kind:study?'研究':'书信'};
   attempts.push(slot);
   save();
   mark(names[actor]+' · 思索中…');
   try{
     const result=await local.generate(engine,ctx,rows,study);
     mark('设备内生成 · 已就绪');
     return result;
   }catch{
     slot.reason='生成失败，待复核，不申请付费';
     save();mark(slot.reason);
     return null;
   }
 }
 find('#post').onclick=()=>{
   if(!draft.value.trim()){status.textContent='请先写笺。';return;}
   run(async()=>{
     reload();
     const row={actor:actor.value,id:crypto.randomUUID(),body:draft.value,world:world()};
     const state=core.send(await replay(records),row.actor,row.id,row.body,row.world);
     const next=await core.think(state,row.actor,row.id,async ctx=>{
       const out=await infer(ctx,records);
       row.source=out?'设备内生成':'模拟回信';
       return out||core.mock(ctx);
     });
     row.reply=next.results.at(-1).reply;
     row.reflection=next.memories[row.actor].at(-1).text;
     const previous=records;
     records=[...records,row];
     if(records.filter(x=>x.actor===row.actor).length>20)records.splice(records.findIndex(x=>x.actor===row.actor),1);
     try{save();}catch(e){records=previous;throw e;}
     draft.value='';
   },!!session);
 };
 function addNote(n){
   const previous=notes;
   notes=[...notes,n];
   if(notes.filter(x=>x.actor===n.actor).length>12)notes.splice(notes.findIndex(x=>x.actor===n.actor),1);
   try{save();}catch(e){notes=previous;throw e;}
 }
 async function observe(){
   if(!find('#study').checked||document.hidden||!engine.available()||busy)return;
   for(const who of [actor.value,actor.value==='takauji'?'tadayoshi':'takauji']){
     if(!find('#study').checked||document.hidden||!engine.available()||busy)break;
     await run(async()=>{
       reload();
       const w={...world(),stone:local.stone(window.SanjoSougyoku?.now?.())},own=notes.filter(n=>n.source==='自主研究');
       const last=notes.filter(n=>n.actor===who).at(-1);
       // Imported intent may postpone or seed a note, never perform world actions.
       if(notes.some(n=>n.actor===who&&n.intent==='defer'&&n.world.day===w.day))return;
       const task=local.research(who,w,own);
       if(!task)return;
       if(last?.intent==='write'&&last.world.day===w.day&&last.world.rain===w.rain){
         task.body+='。可参考的虚构札记：'+last.reply.slice(0,60);
       }
       const id=crypto.randomUUID();
       const ctx=core.context(core.send(core.create(),who,id,task.body,w),who,id);
       const out=await infer(ctx,own,true);
       if(out&&find('#study').checked&&world().day===w.day)addNote({...task,world:w,actor:who,reply:out.reply,intent:out.intent,source:'自主研究'});
     },!!session);
   }
 }
 find('#loadMind').onclick=async()=>{
   if(!confirm('从 jsDelivr 和 Hugging Face 下载并缓存公开模型文件？约 542 MB，对方可见网络地址。旧笺与新信都只在本机处理。'))return;
   find('#loadMind').disabled=true;
   mark('加载并校验模型中…');
   try{await engine.load();mark('设备内生成 · 已就绪');observe();}
   catch{mark('未加载 · 继续模拟');}
   finally{find('#loadMind').disabled=false;}
 };
 find('#stopMind').onclick=async()=>{
   engine.stop();find('#study').checked=false;
   try{await caches.delete('sougyoku-int8-1');mark('已卸载 · 继续模拟');}
   catch{mark('已卸载，缓存清除失败');}
 };
 find('#study').onchange=observe;
 document.addEventListener('visibilitychange',observe);
 // Clear the shareable brief when the mailbox is closed.
 box.addEventListener('close',()=>{find('#topic').textContent='';});
 find('#brief').onclick=()=>{
   find('#topic').textContent=(actor.value==='takauji'?'尊氏 · 画与和歌的闲暇。':'直义 · 如何节省认知资源。')+'仅供手动分享，勿附私人内容。请以此人视角写虚构札记并返回 JSON，intent 可为 observe、write 或 defer。'+
     JSON.stringify({actor:actor.value,...world(),intent:'observe',text:'请替换为札记'});
 };
 find('#importNote').onclick=()=>run(()=>{
   reload();
   const n=local.imported(draft.value,actor.value,world());
   if(notes.some(x=>x.actor===n.actor&&x.reply===n.reply))throw Error();
   addNote(n);draft.value='';
   mark('已收录阶段札记，意图仅供审阅');
 },!!session);
 find('#erase').onclick=()=>{
   if(confirm('删除本机信箱、当前页的临时信件及草稿？'))run(()=>{
     find('#study').checked=false;find('#topic').textContent='';localStorage.removeItem(key);
     records=[];session=null;notes=[];attempts=[];draft.value='';
   },!!navigator.locks);
 };
 addEventListener('storage',e=>{
   if(session&&(e.key===key||e.key===null)){
     try{
       const data=read();
       if(data?.session===session&&Array.isArray(data.records)){
         sync(data);render();return;
       }
     }catch{}
     records=[];session=null;notes=[];attempts=[];render();
   }
 });
 actor.onchange=()=>{find('#topic').textContent='';render();};
 window.SanjoLetters={open(){render();box.showModal();observe();}};
 entry.onclick=window.SanjoLetters.open;
})();
