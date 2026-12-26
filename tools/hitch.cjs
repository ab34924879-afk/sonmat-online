// Offline AI frame benchmark using a fresh native-V8 VM per scenario.
// SPACE_RUNTIME=chromium optionally uses standalone Playwright/Chromium.
// No game renderer, Firebase/network, or physical phone is included.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const vm=require('node:vm'),runtime=process.env.SPACE_RUNTIME||'node',countOps=process.env.SPACE_R9_COUNTS==='1',stages=process.env.SPACE_R10_STAGES==='1';
if(process.argv[2]==='--compare'){
 const read=p=>fs.readFileSync(p,'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
 const a=read(process.argv[3]),b=read(process.argv[4]);assert.equal(a.length,b.length);assert(a.length>0);
 const perf=new Set(['elapsed','runtime','frameP95','frameP99','warmP95','warmP99','frameMax','warmMax','deathMax','framesOver16','framesOver50','framesOver33','engineMs','top','cpuTotal','cpuP95','cpuP99','cpuMax','cpuOver16','cpuOver33','ops','stageProfile','r10Cache','r11Slice','r12Cache','r13Room','r16Geo']);
 const sum=(L,k)=>L.every(x=>Number.isFinite(x[k]))?L.reduce((n,x)=>n+x[k],0):null;
 for(let i=0;i<a.length;i++){
  for(const k of Object.keys(a[i]))if(!perf.has(k))assert.deepEqual(b[i][k],a[i][k],i+' '+k);
  assert.equal(b[i].runtime,a[i].runtime);
 }
 const metrics={};for(const k of ['cpuTotal','cpuOver16','cpuOver33','engineMs','framesOver16','framesOver50','framesOver33']){const x=sum(a,k),y=sum(b,k);if(x!==null&&y!==null)metrics[k]={r5:x,r6:y,deltaPct:x?100*(y/x-1):null}}
 console.log(JSON.stringify({status:'PASS',scenarios:a.length,exactTraces:a.filter(x=>x.trace!==undefined).length,metrics}));
 process.exit(0)
}
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const mode=process.argv[3]||'diag';
const fixture=fs.readFileSync(path.join(__dirname,'space_vacancy_test.js'),'utf8');
const start=fixture.indexOf('function boot(){'),body=fixture.indexOf(' const P={',start),rng=fixture.indexOf('function rng(',body),end=fixture.indexOf('const cases=',rng);
assert(start>=0&&body>start&&rng>body&&end>rng);
let script='function boot(){\n'+fixture.slice(body,rng).replace('const S=c.SPACE;','const S=window.SPACE;').replace('const g={P,HW:32','const g={reachStable:true,placeReachStable:true,terrainStable:true,P,HW:32')+fixture.slice(rng,end);
if(countOps){const a='stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x))))';assert(script.includes(a));script=script.replace(a,'stop:(x,y)=>{window.r9ops.stop++;return .5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x))))}') }
const replacements=[
 ['function scenario(kind,n,formation,seed,fps,seconds){','function scenario(kind,n,formation,seed,fps,seconds,variant="static"){'],
 ['const e=boot(),{S,P}=e,random=rng(seed),L=[];','const e=boot(),{S,P}=e,random=rng(seed),L=[];if(variant==="wall")e.walls.push([102.7,103.2,97.5,100.6],[102.7,103.2,102,104]);'],
 ['const warm=seconds===48?20:25,kill=seconds-8;',`const WORLD=L.concat(Array.from({length:window.worldN||0},(_,i)=>{const m=e.mob(i%2?"orc":"scorp",100+i%70,100+Math.floor(i/70));if(i%5===0)m.lay=1;if(i%7===0)m.dead=true;return m}));const durations=[],cpuFrames=[],warmFrames=[],killDurations=[],top=[];let trace=2166136261;
 const bits=new Float64Array(1),words=new Uint32Array(bits.buffer);
 const mix=v=>{bits[0]=v;trace=Math.imul(trace^words[0],16777619);trace=Math.imul(trace^words[1],16777619)};
 const warm=seconds===48?20:25,kill=seconds-8;`],
 ['S.begin(L,dt);','const cpu0=window.threadCpu?window.threadCpu():null,timer=performance.now();S.begin(WORLD,dt);if(variant!=="static"&&t>=4&&t%8<1.25){const a=Math.floor(t/8)*1.9;S.hero(Math.cos(a)*2.4*dt,Math.sin(a)*2.4*dt,.26,dt)}const begun=performance.now();'],
 ['S.end(dt);',`const moved=performance.now();S.end(dt);const ended=performance.now(),duration=ended-timer;
 durations.push(duration);if(cpu0!==null)cpuFrames.push((window.threadCpu()-cpu0)/1000);if(t>=2)warmFrames.push(duration);if(t>=kill&&t<kill+1)killDurations.push(duration);
 if(top.length<8||duration>top[top.length-1].ms){top.push({t,ms:duration,begin:begun-timer,go:moved-begun,end:ended-moved});top.sort((a,b)=>b.ms-a.ms);if(top.length>8)top.pop()}
 mix(P.x);mix(P.y);for(const m of L){const s=m._sp;for(const v of[m.x,m.y,m.ak,m.cd,m.dead?1:0,s.h,s.px,s.py,s.k,s.g?.[0]??NaN,s.g?.[1]??NaN,s.way?.length??0])mix(v);if(s.way)for(const q of s.way){mix(q[0]);mix(q[1])}}`],
 ['return {kind,n,formation,seed,fps,seconds,initialWait,first:',`const pct=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*q)-1];
 const cpu=cpuFrames.length?{cpuTotal:round(cpuFrames.reduce((a,b)=>a+b,0)),cpuP95:round(pct(cpuFrames,.95)),cpuP99:round(pct(cpuFrames,.99)),cpuMax:round(Math.max(...cpuFrames)),cpuOver16:cpuFrames.filter(v=>v>16).length,cpuOver33:cpuFrames.filter(v=>v>33.333).length}:{};
 const perf={...cpu,r10Cache:{hit:S.stat.r10CandHit||0,saved:S.stat.r10CandSaved||0,build:S.stat.r10CandBuild||0},r16Geo:{hit:S.stat.r16GeoHit||0,miss:S.stat.r16GeoMiss||0},r13Room:{queries:S.stat.r13RoomQueries||0,saved:S.stat.r13RoomSaved||0},r12Cache:{floodHit:S.stat.r12FloodHit||0,rasterDelta:S.stat.r12RasterDelta||0,rasterSaved:S.stat.r12RasterSaved||0},r11Slice:{floodHit:S.stat.r11FloodHit||0,fieldSlices:S.stat.r11FieldSlices||0,heapReuse:S.stat.r11HeapReuse||0,heapNew:S.stat.r11HeapNew||0,freeHit:S.stat.r11FreeHit||0,freeMiss:S.stat.r11FreeMiss||0,losHit:S.stat.r11LosHit||0,losMiss:S.stat.r11LosMiss||0},variant,frameP95:round(pct(durations,.95)),frameP99:round(pct(durations,.99)),warmP95:round(pct(warmFrames,.95)),warmP99:round(pct(warmFrames,.99)),frameMax:round(Math.max(...durations)),warmMax:round(Math.max(...warmFrames)),deathMax:round(Math.max(...killDurations)),framesOver16:durations.filter(v=>v>16).length,framesOver50:durations.filter(v=>v>50).length,framesOver33:durations.filter(v=>v>33.333).length,engineMs:round(durations.reduce((a,b)=>a+b,0)),top,trace:(trace>>>0).toString(16)};
 return {...perf,kind,n,formation,seed,fps,seconds,initialWait,first:`]
];
for(const [a,b] of replacements){assert.equal(script.split(a).length,2,'unexpected fixture: '+a);script=script.replace(a,b)}
const cases=mode==='target'?[['gwolf',40,'side',29,30,48],['scorp',40,'ring',28,60,48,'wall']]:mode==='r11-wall'?[['mix',40,'ring',18,60,48,'wall'],['scorp',40,'ring',28,60,48,'wall']]:mode==='r11-perf'?[['orc',40,'side',17,30,48],['scorp',40,'ring',18,30,48],['mix',40,'ring',18,30,48]]:mode==='r11-extra'?[['gwolf',40,'side',29,30,48],['ogre',40,'ring',31,30,48],['orca',40,'side',25,30,48],['scorp',40,'ring',28,60,48,'wall'],['mix',80,'side',17,30,48]]:mode==='orc-one'?[['orc',40,'side',17,30,60]]:mode==='orc-suite'?[['orc',40,'side',17,30,60],['orc',40,'ring',18,30,60],['orc',20,'side',17,60,48],['orc',40,'side',37,60,48,'moving'],['orc',40,'ring',38,60,48,'wall']]:mode==='small'?[['mix',20,'ring',18,30,60]]:mode==='diag'?[
 ['mix',40,'side',17,30,60],['mix',40,'ring',18,30,60]
]:mode==='stress'?[
 ['orc',40,'side',17,30,60],['scorp',40,'ring',18,30,60],['mix',40,'side',17,30,60],['mix',40,'ring',18,30,60],['mix',40,'side',37,60,48],['mix',40,'ring',38,60,48],['mix',20,'ring',18,30,60],['mix',40,'side',17,60,48,'moving'],['mix',40,'ring',18,60,48,'wall']
]:[['mix',40,'side',17,30,60],['mix',40,'ring',18,30,60]];
if(process.env.EXPORT_QA){module.exports={script,cases};return}
(async()=>{
 if(runtime==='node'){
  for(const args of cases){
   const c={worldN:Number(process.env.SPACE_WORLD||0),CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'+(process.env.SPACE_FLAGS||'')},performance,console,threadCpu:typeof process.threadCpuUsage==='function'?()=>{const t=process.threadCpuUsage();return t.user+t.system}:null};c.window=c;vm.createContext(c);
   // No host Math or Map injected: the engine uses the context's native V8 intrinsics.
   c.r9ops={hypot:0,shape:0,sep:0,full:0,stop:0};for(const n of ['world/spacemeta.js','world/space.js']){let src=fs.readFileSync(path.join(root,n),'utf8');if(countOps&&n==='world/space.js')for(const [a,b] of [['hyp=Math.hypot','hyp=(x,y)=>{window.r9ops.hypot++;return Math.hypot(x,y)}'],['const shp=m=>{','const shp=m=>{window.r9ops.shape++;'],['const sep=(x,y,px,py,ox,oy,qx,qy)=>{','const sep=(x,y,px,py,ox,oy,qx,qy)=>{window.r9ops.sep++;'],['const full=(m,a)=>{','const full=(m,a)=>{window.r9ops.full++;']]){assert(src.includes(a),a);src=src.replace(a,b)}if(stages&&n==='world/space.js'){const end='})();';assert(src.trimEnd().endsWith(end));src=src.trimEnd().slice(0,-end.length)+`
const q10={};window.q10=q10;const wr10=(name,fn)=>function(...args){const at=window.threadCpu(),v=fn(...args),d=(window.threadCpu()-at)/1000,z=q10[name]||(q10[name]={n:0,ms:0,max:0,over4:0,over8:0,over16:0});z.n++;z.ms+=d;if(d>z.max)z.max=d;if(d>4)z.over4++;if(d>8)z.over8++;if(d>16)z.over16++;return v};
place=wr10('place',place);if(typeof placeLater==='function')placeLater=wr10('placeLater',placeLater);flood=wr10('flood',flood);way=wr10('way',way);work=wr10('work',work);plan=wr10('plan',plan);field=wr10('field',field);closeup=wr10('closeup',closeup);yieldVacancy=wr10('yieldVacancy',yieldVacancy);spot=wr10('spot',spot);S.begin=wr10('begin',S.begin);S.go=wr10('go',S.go);S.end=wr10('end',S.end);
`+end}vm.runInContext(src,c,{filename:n})}
   c.args=args;vm.runInContext(script+'\nwindow.runScenario=scenario;',c);
   const t=performance.now(),r=vm.runInContext('runScenario(...args)',c);
   console.log(JSON.stringify({...r,runtime:'node-native-v8',...(countOps?{ops:c.r9ops}:{}),...(stages?{stageProfile:c.q10}:{}),elapsed:performance.now()-t}));
  }return
 }
 assert.equal(runtime,'chromium');const {chromium}=require('playwright');
 const exe=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  for(const args of cases){
   const page=await browser.newPage();await page.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Offline AI performance test</title>'}));await page.goto('http://sonmat.test/?space=e12'+(process.env.SPACE_FLAGS||''));
   await page.evaluate(n=>{window.worldN=n;window.CROWD={on:false,width:()=>30,pick:()=>null}},Number(process.env.SPACE_WORLD||0));
   for(const n of ['world/spacemeta.js','world/space.js'])await page.addScriptTag({content:fs.readFileSync(path.join(root,n),'utf8')});
   await page.addScriptTag({content:script+'\nwindow.runScenario=scenario;'});
   const out=await page.evaluate(args=>{const t=performance.now();const r=window.runScenario(...args);return {...r,elapsed:performance.now()-t}},args);
   console.log(JSON.stringify({...out,runtime:'chromium'}));await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
