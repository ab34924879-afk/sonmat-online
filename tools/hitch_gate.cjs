// Offline QA gate. Compare CDP output for the same full, cold-start-inclusive scenes.
const fs=require('node:fs'),assert=require('node:assert/strict');
const files=process.argv.slice(2);
assert.equal(files.length,3,'expected b651.jsonl before.jsonl candidate.jsonl');
const sets=files.map(f=>fs.readFileSync(f,'utf8').trim().split(/\r?\n/).map(JSON.parse));
const ua=sets[0][0].ua;
assert.match(ua,/Chrome\//);
for(const s of sets)assert.equal(s.length,4);
let blocked=false;
for(const rate of [1,4])for(const kind of ['gwolf','scorp']){
 const rows=sets.map(s=>s.find(r=>r.rate===rate&&r.kind===kind));
 const wolf=kind==='gwolf';
 for(const [i,r] of rows.entries()){
  assert(r,'missing '+rate+'x '+kind);
  assert.deepEqual([r.ua,r.old,r.n,r.seed,r.formation,r.fps,r.seconds,r.variant],
   [ua,i===0,40,wolf?29:28,wolf?'side':'ring',wolf?30:60,48,wolf?'static':'wall']);
  assert(Number.isFinite(r.frameMax)&&r.frameMax>0&&r.frameP95>=0&&r.frameP95<=r.frameMax);
  assert(Number.isInteger(r.framesOver16)&&Number.isInteger(r.framesOver50)&&r.framesOver16>=r.framesOver50&&r.framesOver50>=0);
  assert(Math.abs(r.frameMax-r.top[0].ms)<.001);
  console.log(rate,kind,['651','before','candidate'][i],r.frameMax,r.frameP95,r.framesOver16,r.framesOver50);
 }
 const [,a,b]=rows;
 assert(a.trace&&b.trace);
 for(const k of ['trace','removedIds','first','hits','waitLeaves','frontLeaves','stroll'])assert.deepEqual(b[k],a[k],k);
 assert.equal(b.attackSlide+b.badHits,0);
 if(b.top[0].ms>100){console.error('BLOCKED',rate,kind,b.top[0]);blocked=true}
}
if(blocked)process.exitCode=1;
