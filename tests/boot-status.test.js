'use strict';
// Run the actual inline boot guard with a small DOM/timer substitute.
// No browser storage is supplied: the diagnostic must not need it.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const source=html.match(/<script id="sanjoBootGuard">([\s\S]*?)<\/script>/)[1];
assert.ok(html.indexOf('id="bootStatus"')<html.indexOf('id="sanjoBootGuard"'));
assert.ok(html.indexOf('id="sanjoBootGuard"')<html.indexOf('src="env.js"'));
assert.ok(html.lastIndexOf('SanjoBootStatus?.complete()')>html.indexOf('src="presentation.js'));
function fixture(){
  const panel={hidden:false,style:{}},message={textContent:'initial'},time={textContent:'第 1 日 · 朝 · 晴れ'},stage={dataset:{}};
  const events={},timers=[],window={};
  window.addEventListener=(type,fn,capture)=>{assert.equal(capture,true);events[type]=fn};
  window.removeEventListener=(type,fn,capture)=>{assert.equal(events[type],fn);assert.equal(capture,true);delete events[type]};
  const document={getElementById:id=>({bootStatus:panel,bootMessage:message,time}[id]),querySelector:()=>stage};
  vm.runInNewContext(source,{window,document,setTimeout(fn,ms){assert.equal(ms,12000);timers.push(fn);return 1},clearTimeout(id){assert.equal(id,1)}});
  return {panel,message,time,stage,events,timers,window,live(){
    Object.assign(window,{Env:{},SanjoLife:{},SanjoSceneLive:{},SanjoPresentation:{}});
    stage.dataset.scene='study';time.textContent='12月29日';
  }};
}
let f=fixture();
assert.equal(f.panel.hidden,false);f.timers[0]();
assert.match(f.message.textContent,/并不表示存档已重置/);
assert.match(f.message.textContent,/不要清除网站数据/);
assert.equal(f.window.SanjoBootStatus.complete(),false);
assert.equal(f.panel.hidden,false);
f.live();assert.equal(f.window.SanjoBootStatus.complete(),true);
assert.equal(f.panel.hidden,true);assert.equal(f.panel.style.display,'none');
assert.equal(f.events.error,undefined);
const previous=f.message.textContent;f.timers[0]();assert.equal(f.message.textContent,previous);
f=fixture();f.events.error({target:{tagName:'IMG',src:'missing.png'}});assert.equal(f.message.textContent,'initial');
f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/life.js?v=2'}});
assert.match(f.message.textContent,/life\.js/);assert.doesNotMatch(f.message.textContent,/example\.test/);
f.events.error({target:f.window,message:'private details'});
assert.match(f.message.textContent,/life\.js/);assert.doesNotMatch(f.message.textContent,/private/);
f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/presentation.js'}});
assert.match(f.message.textContent,/life\.js/);assert.doesNotMatch(f.message.textContent,/presentation\.js/);
f.timers[0]();assert.match(f.message.textContent,/life\.js/);
f=fixture();f.events.error({target:f.window,message:'private details'});
assert.match(f.message.textContent,/脚本执行异常/);assert.doesNotMatch(f.message.textContent,/private/);
f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/private%20name.js'}});
assert.match(f.message.textContent,/脚本执行异常/);assert.doesNotMatch(f.message.textContent,/private/);
f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/env.js?v=9'}});
assert.match(f.message.textContent,/env\.js/);assert.doesNotMatch(f.message.textContent,/example\.test/);
f.events.error({target:f.window,message:'second private error'});assert.match(f.message.textContent,/env\.js/);
f=fixture();f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/private%20name.js'}});
assert.match(f.message.textContent,/脚本加载异常/);assert.doesNotMatch(f.message.textContent,/private/);
f.events.error({target:{tagName:'SCRIPT',src:'https://example.test/life.js'}});
assert.match(f.message.textContent,/life\.js/);
f.live();f.time.textContent='第 1 日 · 朝 · 晴れ';assert.equal(f.window.SanjoBootStatus.complete(),false);
f.time.textContent='12月29日';delete f.window.SanjoPresentation;assert.equal(f.window.SanjoBootStatus.complete(),false);
f.live();delete f.stage.dataset.scene;assert.equal(f.window.SanjoBootStatus.complete(),false);
console.log('boot status: initial, timeout, script errors, privacy, and actual scene readiness');
