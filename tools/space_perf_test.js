// Standalone Node VM performance check; times only game engine begin/go/end,
// not pairwise test assertions. Does not model browser render/audio/network.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
if(process.argv[2]==='--compare'){
  const read=p=>fs.readFileSync(p,'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
  const a=read(process.argv[3]),b=read(process.argv[4]);assert.equal(a.length,b.length);assert.equal(a.length,20);
  const sum=rows=>rows.reduce((n,x)=>n+x.yieldSearch,0);
  for(let i=0;i<a.length;i++){
    for(const k of Object.keys(a[i]))if(k!=='elapsed'&&k!=='yieldSearch')
      assert.deepEqual(b[i][k],a[i][k],i+' '+k);
    assert(b[i].yieldSearch<=a[i].yieldSearch,i+' search work grew');
    assert(b[i].badHits===0&&b[i].attackSlide===0&&b[i].minSep>=.895,i+' safety');
  }
  assert(sum(b)<sum(a));
  console.log(JSON.stringify({status:'PASS',cases:a.length,searchBefore:sum(a),searchAfter:sum(b),minSep:Math.min(...b.map(x=>x.minSep))}));
  process.exit(0);
}
let source=fs.readFileSync(path.join(__dirname,'space_vacancy_test.js'),'utf8');
const substitutions=[
 ["vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),c,{filename:n})",
 "vm.runInContext(n==='world/space.js'?instrument(fs.readFileSync(path.join(root,n),'utf8')):fs.readFileSync(path.join(root,n),'utf8'),c,{filename:n})"],
 ["const warm=seconds===48?20:25,kill=seconds-8;", "const durations=[],killDurations=[];const warm=seconds===48?20:25,kill=seconds-8;"],
 ["S.begin(L,dt);", "const timer=performance.now();S.begin(L,dt);"],
 ["S.end(dt);", "S.end(dt);const duration=performance.now()-timer;durations.push(duration);if(t>=kill&&t<kill+1)killDurations.push(duration);"],
 ["return {kind,n,formation,seed,fps,seconds,initialWait,first:", "const perf={frameP95:round(pct(durations,.95)),frameP99:round(pct(durations,.99)),frameMax:round(Math.max(...durations)),firstSecondAfterDeathMax:round(Math.max(...killDurations)),yieldMax:round(S.stat.yieldMax||0),framesOver16:durations.filter(v=>v>16.667).length,framesOver33:durations.filter(v=>v>33.333).length};return {...perf,kind,n,formation,seed,fps,seconds,initialWait,first:"]
];
for(const [a,b] of substitutions){assert.equal(source.split(a).length,2,'unexpected test schema: '+a);source=source.replace(a,b)}
function pct(a,q){const b=a.slice().sort((a,b)=>a-b);return b[Math.ceil(b.length*q)-1]}
function instrument(s){
 const a='function yieldVacancy(){',b='\n}\nfunction yieldGo(';
 assert.equal(s.split(a).length,2);assert.equal(s.split(b).length,2);
 return s.replace(a,a+'const __t=performance.now();try{').replace(b,'\n}finally{S.stat.yieldMax=Math.max(S.stat.yieldMax||0,performance.now()-__t)}}\nfunction yieldGo(')
}
// Keep ordinary tests intact: inject only timing probes into a transient copy.
const Module=require('node:module');const m=new Module(path.join(__dirname,'space_perf_runner.virtual.js'),module);
m.filename=path.join(__dirname,'space_perf_runner.virtual.js');m.paths=module.paths;
m._compile('const instrument='+instrument.toString()+';const pct='+pct.toString()+';const assert=require("node:assert/strict");\n'+source.replace("'use strict';",""),m.filename);
