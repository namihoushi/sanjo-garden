'use strict';
// Shape checks for source-level assertions.  Older tests compared exact
// argument lists such as "p.a,p.b].join" and broke every time a later change
// appended one more field.  These helpers keep the intent (the field is part of
// the cache key / passed to the renderer / the call exists) without pinning the
// whole list or its order.
const assert=require('node:assert/strict');

function listAt(src,start,open,close){
  let depth=0;
  for(let i=start;i<src.length;i++){
    const c=src[i];
    if(c===open)depth++;
    else if(c===close&&--depth===0)return src.slice(start+1,i);
  }
  return null;
}
const items=list=>{
  const out=[];let depth=0,cur='';
  for(const c of list){
    if('([{'.includes(c))depth++;
    if(')]}'.includes(c))depth--;
    if(c===','&&depth===0){out.push(cur.trim());cur='';}else cur+=c;
  }
  if(cur.trim())out.push(cur.trim());
  return out;
};
// Arguments of the first call that starts with `head` (e.g. "D.person(").
function callArgs(src,head){
  const i=src.indexOf(head);
  assert.ok(i>=0,'missing call '+head);
  const list=listAt(src,i+head.length-1,'(',')');
  assert.ok(list!==null,'unclosed call '+head);
  return items(list);
}
// Elements of the array literal assigned by `head` (e.g. "const key=[").
function arrayItems(src,head){
  const i=src.indexOf(head);
  assert.ok(i>=0,'missing array '+head);
  const list=listAt(src,i+head.length-1,'[',']');
  assert.ok(list!==null,'unclosed array '+head);
  return items(list);
}
function includesAll(list,names,label){
  for(const n of names)assert.ok(list.includes(n),(label||'list')+' lacks '+n);
}
// The cached version of `name` in index.html is the one sw.js precaches.
function versionInSync(html,sw,name){
  const v=html.match(new RegExp(name.replace(/[.\/]/g,'\\$&')+'\\?v=\\d+'))?.[0];
  assert.ok(v&&sw.includes(v),name+' version not in sync');
  return v;
}
// One whole declaration statement, from `head` to its top-level `;`.
// Slicing up to "the next declaration" broke whenever unrelated lines moved.
function statement(src,head){
  const i=src.indexOf(head);
  assert.ok(i>=0,'missing statement '+head);
  let depth=0,quote='';
  for(let j=i;j<src.length;j++){
    const c=src[j];
    if(quote){if(c==='\\')j++;else if(c===quote)quote='';continue;}
    if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
    if('([{'.includes(c))depth++;
    else if(')]}'.includes(c))depth--;
    else if(c===';'&&depth===0)return src.slice(i,j+1);
  }
  assert.fail('unterminated statement '+head);
}
module.exports={callArgs,arrayItems,includesAll,versionInSync,statement};
