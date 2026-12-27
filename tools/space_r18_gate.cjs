// Standalone QA only. Fail on every overshoot, including cold start and repeat runs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8').trim().split(/\r?\n/).map(JSON.parse);
const refs=read('qa/r17/before.jsonl'),results=read(process.argv[2]||'qa/r18/browser.jsonl');
let failures=0;
for(const r of results){
 const b=refs.find(t=>t.kind===r.kind&&t.rate===r.rate);
 assert(b&&r.old===false&&/Chrome\//.test(r.ua));
 for(const k of ['n','seed','fps','formation','variant','seconds','trace','removedIds','first','hits','attackSlide','badHits','waitLeaves','frontLeaves','stroll','initialWait','fill','waitTravel','frontTravel','minSep'])
   assert.deepEqual(r[k],b[k],r.kind+' '+k);
 assert.equal(r.attackSlide+r.badHits,0);
 assert(r.top.length===8&&r.top.every(x=>Number.isFinite(x.ms)&&x.ms>0));
 const max=Math.max(...r.top.map(x=>x.ms));
 assert(Math.abs(max-r.frameMax)<.001&&r.frameP95>0&&r.frameP95<=r.frameMax);
 for(const k of ['framesOver16','framesOver50'])assert(Number.isInteger(r[k])&&r[k]>=0&&r[k]<=r.fps*r.seconds);
 assert(r.framesOver16>=r.framesOver50);
 console.log(r.kind,r.rate,r.frameMax,r.frameP95,r.framesOver16,r.framesOver50,r.trace);
 if(max>100){failures++;console.error('BLOCKED',r.kind,r.rate,max)}
}
for(const kind of ['gwolf','scorp'])for(const rate of [1,4]){
 const n=results.filter(r=>r.kind===kind&&r.rate===rate).length;
 assert(n>=(rate===4?2:1),'missing repeat '+kind+' '+rate);
}
assert.equal(failures,0,'AI frame exceeded 100ms');
