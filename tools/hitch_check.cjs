// Compare complete deterministic movement traces, including wait/stop, hits and reactions.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse);
const a=read(process.argv[2]),b=read(process.argv[3]);
assert.equal(a.length,9);assert.equal(b.length,9);
for(const [i,d] of b.entries()){
 for(const k of ['kind','n','fps','variant','seed','formation','seconds','trace','first','hits','minSep','initialWait','waitLeaves','frontLeaves','waitTravel','frontTravel','stroll','fill','badHits','attackSlide'])assert.deepEqual(d[k],a[i][k],d.kind+' '+k);
 assert.equal(d.badHits+d.attackSlide,0);console.log(d.kind,d.n,d.variant,d.trace,d.first,d.hits)
}
