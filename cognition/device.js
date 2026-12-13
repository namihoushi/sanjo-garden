// Dedicated worker. No player data arrives until assets pass verification.
const hashes={
  "config.json": "777e01f0fbb3346eb229cb6fb278ed6533c1e4dcb9ebf4bed0f6e94ef17fa1b5",
  "tokenizer_config.json": "6a14243f0ae04884e597b3f032c05e15de9f417318fdcac24ab4e2680e691430",
  "tokenizer.json": "a8506e7111b80c6d8635951a02eab0f4e1a8e4e5772da83846579e97b16f61bf",
  "generation_config.json": "f7e7ce458658b2d40d9eb213b91b77a8bf698845ab89360976722d7ac46928a3",
  "onnx/model_int8.onnx": "41834041ab1b29eff9fc592f1a29a1844133aea35832ea9fa91682be13016100",
  "transformers.min.js": "aa5002b70e789798da263f5f99c62bd3e8fcd0c119258a493c40c180648365fa",
  "ort-wasm-simd-threaded.jsep.wasm": "c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39"
};
const model='https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e/';
const dist='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
const download=self.fetch.bind(self);
async function asset(name){
 const url=(name.endsWith('.js')||name.endsWith('.wasm')?dist:model)+name;
 const cache=await caches.open('shogyoku-int8-1');
 const saved=await cache.match(url);
 // One retry for a transient failure of a small manifest, never for weights.
 let r=saved;
 if(!r){
   const get=()=>download(url,{credentials:'omit',referrerPolicy:'no-referrer'});
   try{r=await get();}
   catch(e){
     if(!['config.json','tokenizer_config.json','generation_config.json'].includes(name))throw e;
     await new Promise(resolve=>setTimeout(resolve,1000));
     r=await get();
   }
 }
 if(!r.ok)throw Error('asset');
 const bytes=await r.arrayBuffer();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==hashes[name]){
   await cache.delete(url);
   throw Error('digest');
 }
 if(!saved)await cache.put(url,new Response(bytes)).catch(()=>{});
 return bytes;
}
async function init(){
 const script=await asset('transformers.min.js');
 const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
 const {pipeline,env}=await import(url);
 URL.revokeObjectURL(url);
 env.allowRemoteModels=false;
 env.allowLocalModels=true;
 env.useBrowserCache=false;
 env.localModelPath='/models/';
 const wasm=env.backends.onnx.wasm;
 wasm.numThreads=1;
 wasm.wasmBinary=await asset('ort-wasm-simd-threaded.jsep.wasm');
 // Only fixed, verified files can be read by the runtime.
 self.fetch=async path=>{
   const name=String(path).split('/models/qwen/')[1];
   if(!Object.hasOwn(hashes,name))return new Response(null,{status:404});
   return new Response(await asset(name));
 };
 const generate=await pipeline('text-generation','qwen',{device:'wasm',dtype:'int8'});
 self.fetch=async()=>{throw Error('offline')};
 self.onmessage=async({data})=>{
   try{
     const input=generate.tokenizer.apply_chat_template(data.messages,{tokenize:false,add_generation_prompt:true})+data.start;
     const [out]=await generate(input,{max_new_tokens:88,repetition_penalty:1.12,do_sample:false,return_full_text:false});
     postMessage({text:data.start+out.generated_text});
   }catch{postMessage({error:true});}
 };
 postMessage({ready:true});
}
init().catch(()=>postMessage({error:true}));
