// Pure correspondence. No network, storage or world mutations.
(function(root){
'use strict';
const personas=Object.freeze({
 takauji:'尊氏。称弟为直義。从眼前生命、风物和具体反例联想，随性有决断，喜欢画，也会误解。可邀请，尊重拒绝。',
 tadayoshi:'直义。称兄为兄上。独立自尊，好奇而有幽默感，从细节追问前提、秩序与代价。财用为自主，兼顾储备与趣味。可拒绝或承认不知。'
});
function create(){return {version:1,letters:[],memories:{takauji:[],tadayoshi:[]},results:[]};}
const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
function send(state,actor,id,body,world={}){
 if(!Object.hasOwn(personas,actor)||typeof actor!=='string'||!valid(id,100)||!valid(body,2000))throw Error('invalid letter');
 if(state.letters.some(x=>x.id===id))throw Error('duplicate letter');
 const observed={};
 if(Number.isSafeInteger(world.day)&&world.day>0)observed.day=world.day;
 if(typeof world.rain==='boolean')observed.rain=world.rain;
 return {...state,letters:[...state.letters,{id,actor,body,observed}]};
}
function context(state,actor,id){
 if(!Object.hasOwn(personas,actor))throw Error('invalid actor');
 const letter=state.letters.find(x=>x.id===id&&x.actor===actor);
 if(!letter)throw Error('letter not addressed to actor');
 return structuredClone({actor,persona:personas[actor],letter,memories:state.memories[actor].slice(-20)});
}
async function mock({actor,letter,memories}){
 const topic=letter.body.match(/白梅|落花|猫|画|茶|溪水|休沐/)?.[0];
 const again=topic&&memories.some(m=>m.kind==='received-letter'&&m.topic===topic);
 const elder=actor==='takauji';
 const greeting=letter.body.match(/生日快乐|生日快樂|生辰快乐|生辰快樂|生辰|誕生日おめでとう|happy birthday/i);
 if(greeting)return {reply:elder?'多谢天意殿！今日也请直義一同吃茶。':'承天意殿记得我的生辰，甚是欢喜。多谢。',reflection:'收到天意殿的生辰祝福。'};
 const thanks=/谢谢|謝謝|多谢|多謝|感谢|感謝|ありがとう|thank you/i.test(letter.body);
 // Letters come from 天意 and are addressed to the brothers, so allow a salutation before the greeting.
 const hello=/^(?:(?:天意殿|直[義义](?:殿|様|さま)?|尊氏(?:殿|様|さま)?|三条殿|足利殿)[，,、 ]*)?(?:你好|您好|早安|早上好|晚上好|晚安|こんにちは|おはよう(?:ございます)?|こんばんは|おやすみ(?:なさい)?|hello|hi|good morning|good night)[呀啊～~！!。．\s]*$/i.test(letter.body.trim());
 if(thanks&&!topic)return {reply:elder?'何须如此客气。':'天意殿客气了。',reflection:'收到天意殿的谢意。'};
 if(hello)return {reply:elder?'天意殿，今日也安好。':'天意殿安好。',reflection:'天意殿来问安。'};
 const answers={
  白梅:['画白梅，我倒想先磨一砚浓墨。','若记花期，头一朵与满树开花，须分作两笔。'],
  落花:['花落到水上，倒像游起来了。','花落之后，且看哪一枝结实。'],
  猫:['若画猫，纸角要多留一截，安放尾巴。','猫若肯照时辰来，便不必猜它的行踪了。'],
  休沐:['那便闲坐一会儿。','休沐之日，这笔账容我不算。']
 };
 const fallback=letter.observed.rain?['听这雨声，倒想画一张不着墨的山。','雨落多久，溪水才涨？我也还不知道。']:['漱玉殿，改日可愿替我看一幅画？','天意殿，此事且容我再想一想。'];
 const prefix=again?'又说起'+topic+'了。':topic&&!answers[topic]?'说到'+topic+'，':'';
 return {reply:prefix+(answers[topic]||fallback)[elder?0:1],reflection:elder?'想从眼前景物入画。':'尚有细节值得核对。'};
}
function output(out){
 if(!valid(out?.reply,2000)||!valid(out.reflection,1000))throw Error('invalid model output');
 return {reply:out.reply,reflection:out.reflection};
}
async function think(state,actor,id,provider=mock){
 const ctx=context(state,actor,id);
 if(state.results.some(x=>x.id===id))return state;
 const received={kind:'received-letter',id,topic:ctx.letter.body.match(/白梅|落花|猫|画|茶|溪水|休沐/)?.[0]||'',observed:ctx.letter.observed};
 const out=output(await provider(structuredClone(ctx)));
 const memories=[...state.memories[actor],received,{kind:'reflection',text:out.reflection}].slice(-40);
 return {...state,memories:{...state.memories,[actor]:memories},results:[...state.results,{id,actor,reply:out.reply}]};
}
const api={create,send,context,think,mock,output};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SanjoCognition=api;
})(typeof globalThis!=='undefined'?globalThis:this);
