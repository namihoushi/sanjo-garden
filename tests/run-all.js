'use strict';
// Runs every tests/*.test.js in its own Node process and reports all failures
// (not only the first).  Used by .github/workflows/tests.yml and locally:
//   node tests/run-all.js
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=__dirname;
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.test.js')).sort();
const failed=[];
const started=Date.now();
for(const f of files){
  const t=Date.now();
  const r=spawnSync(process.execPath,[path.join(dir,f)],{cwd:path.join(dir,'..'),encoding:'utf8',timeout:300000});
  const ok=r.status===0;
  console.log((ok?'ok   ':'FAIL ')+f+' ('+((Date.now()-t)/1000).toFixed(1)+'s)');
  if(!ok){
    failed.push(f);
    const out=((r.stderr||'')+(r.error?String(r.error):'')).trim().split('\n').slice(0,12).join('\n');
    console.log(out.replace(/^/gm,'     '));
  }
}
console.log(`\n${files.length-failed.length}/${files.length} passed in ${((Date.now()-started)/1000).toFixed(0)}s`);
if(failed.length){console.log('failed: '+failed.join(', '));process.exit(1);}
