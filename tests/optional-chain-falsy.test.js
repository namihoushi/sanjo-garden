'use strict';
// Regression for the #240 / #244 paint crash: `const x=cond&&...&&fn()` is `false`
// (not nullish) whenever cond fails, so `x?.list.includes(..)` reads `.includes`
// of undefined and throws.  The throw escaped presentation.paint() and stopped
// every later paint wrapper (map light, mountain, plum shadow ...) each frame.
// Any `name?.a.b` on such a gate must use `name?.a?.b`.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {statement}=require('./source-shape');
const root=path.join(__dirname,'..');
const files=fs.readdirSync(root).filter(f=>f.endsWith('.js'));
const bad=[];
for(const f of files){
  const src=fs.readFileSync(path.join(root,f),'utf8');
  const names=new Set();
  for(const m of src.matchAll(/\bconst ([A-Za-z_$][\w$]*)=/g)){
    let st;try{st=statement(src.slice(m.index),m[0]);}catch{continue;}
    // Files written without semicolons: a depth-0 line break ends the
    // declaration unless the expression visibly continues on either side.
    let body=st.slice(m[0].length),d=0;
    for(let i=0;i<body.length;i++){
      const c=body[i];
      if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;
      else if(c==='\n'&&d===0){
        const before=body.slice(0,i).trimEnd(),after=body.slice(i).trimStart();
        if(!/(&&|\|\||[?:,(=+\-*\/])$/.test(before)&&!/^(&&|\|\||[?:.+\-*\/])/.test(after)){body=body.slice(0,i);break;}
      }
    }
    // top-level && chain (not inside parentheses, brackets or a function body)
    let depth=0,chain=false;
    for(let i=0;i<body.length-1;i++){
      const c=body[i];
      if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;
      else if(depth===0&&c==='&'&&body[i+1]==='&'){chain=true;break;}
    }
    if(chain)names.add(m[1]);
  }
  for(const n of names){
    const re=new RegExp('\\b'+n.replace(/\$/g,'\\$')+'\\?\\.[\\w$]+\\.[\\w$]','g');
    for(const m of src.matchAll(re)){
      const line=src.slice(0,m.index).split('\n').length;
      bad.push(f+':'+line+' '+m[0]);
    }
  }
}
assert.deepEqual(bad,[],'falsy && gate dereferenced past ?.: '+bad.join(', '));
// The two original sites stay guarded.
const p=fs.readFileSync(path.join(root,'presentation.js'),'utf8');
assert.ok(p.includes('peerLook?.observers?.includes(p.id)'));
assert.ok(p.includes('sharedCat?.observers?.includes(p.id)'));
console.log('optional chains on && gates:',files.length,'files clean');
