'use strict';
// Only compare measurements with matched frames, modes, seeds and browser.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8').trim().split(/\r?\n/).map(JSON.parse);
const base=read('qa/r18/browser.jsonl'),test=read(process.argv[2]||'qa/r19/browser.jsonl');
assert.equal(base.length,6);assert.equal(test.length,base.length);
for(const [i,r] of test.entries()){
 const b=base[i];
 for(const k of ['rate','ua','kind','formation','seed','n','seconds','fps','variant','trace','hits','first','removedIds','minSep','waitTravel','frontTravel','waitLeaves','frontLeaves','stroll','attackSlide','badHits','fill'])
  assert.deepEqual(r[k],b[k],k+' run '+i);
 assert(!r.old&&r.attackSlide===0&&r.badHits===0);
 assert(r.loadMs>=0&&r.loadMs<=50,'script loading exceeded 50ms');
 assert(r.frameMax<=100&&r.top[0].ms<=100,'AI exceeded 100ms');
 assert(r.framesOver50>=0&&r.framesOver16>=r.framesOver50);
}
const sum=(a,k)=>a.filter(x=>x.rate===4).reduce((n,r)=>n+r[k],0);
for(const k of ['framesOver16','framesOver50'])console.log(k,sum(base,k),sum(test,k));
assert(sum(test,'framesOver50')<sum(base,'framesOver50'),'no overall 4x improvement');
