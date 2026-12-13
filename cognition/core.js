// Experimental pure mock cognition. No network, storage, or game mutation.
(function(root){
'use strict';
const actors=['takauji','tadayoshi'];
const valid=a=>actors.includes(a);
function create(){return {version:1,letters:[],memories:{takauji:[],tadayoshi:[]},results:[]};}
function send(state,actor,id,body){
 if(!valid(actor)||typeof id!=='string'||!id||id.length>100||typeof body!=='string'||!body.trim()||body.length>2000)throw Error('invalid letter');
 if(state.letters.some(x=>x.id===id))throw Error('duplicate letter');
 return {...state,letters:[...state.letters,{id,actor,body}]};
}
function context(state,actor,id){
 if(!valid(actor))throw Error('invalid actor');
 const letter=state.letters.find(x=>x.id===id&&x.actor===actor);
 if(!letter)throw Error('letter not addressed to actor');
 return {actor,letter:{...letter},memories:state.memories[actor].slice(-20).map(x=>({...x}))};
}
async function mock(ctx){return {reply:ctx.actor==='tadayoshi'?'来信已阅。容吾细思。':'来信已阅。愿与君共赏山色。',reflection:'收到天意来信。'};}
async function think(state,actor,id,provider=mock){
 const ctx=context(state,actor,id);
 if(state.results.some(x=>x.id===id))return state;
 const out=await provider(ctx);
 if(!out||typeof out.reply!=='string'||!out.reply.trim()||out.reply.length>2000||typeof out.reflection!=='string'||out.reflection.length>1000)throw Error('invalid model output');
 return {...state,memories:{...state.memories,[actor]:[...state.memories[actor],{kind:'received-letter',id},{kind:'reflection',text:out.reflection}]},results:[...state.results,{id,actor,reply:out.reply}]};
}
const api={create,send,context,think,mock};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SanjoCognition=api;
})(typeof globalThis!=='undefined'?globalThis:this);
