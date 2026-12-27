'use strict';
const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8');
process.env.EXPORT_QA='1';
const [,,root,mode,rateS,target]=process.argv;
const rate=+rateS;
if(![1,4].includes(rate)||mode!=='target'||!['gwolf','scorp'].includes(target))throw Error('root target 1|4 gwolf|scorp');
const {script,cases}=require('./hitch.cjs');
function legacy(){
 const html=read(root+'/index.html'),line=s=>html.split('\n').find(l=>l.startsWith(s));
 const chase=html.slice(html.indexOf('function gridPath('),html.indexOf('/* monster blows after'));
 if(!chase.includes('function mobChase('))throw Error('legacy code missing');
 return `window.SPACE=(()=>{let P,move,free,los;const HW=32,HH=16,N=660,nightUD=()=>false,parts=[],R=()=>0,RG=[],id=(i,j)=>j*N+i,solid=(x,y)=>!free(x,y),town=()=>false;
 ${line('const MELEE_STOP=')}
 ${line('const BAL_RANGE=')}
 ${line('const meleeF=')}
 ${line('const tPass=')}
 ${chase}
 return {K:{},stat:{},init(g){({P,move,free,los}=g)},begin(){},end(){},hero(x,y){move(P,x,y)},can(){return true},sep(){return 1},need(){return 1},
 go(m,dt){const dp=Math.hypot(m.x-P.x,m.y-P.y);if(dp>MELEE_STOP*meleeF(m,P)||!los(m.x,m.y,P.x,P.y)){mobChase(m,dt,dp);return 1}m.stuck=0;return 0}}})();`;
}
(async()=>{
const [page]=await (await fetch('http://127.0.0.1:'+(process.env.QA_PORT||9321)+'/json/list')).json();
if(page.url!=='about:blank')throw Error('isolated blank browser required');
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;
function call(method,params){return new Promise((resolve,reject)=>{const num=++id;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id===num)m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)};ws.send(JSON.stringify({id:num,method,params}))})}
try{
await call('Emulation.setCPUThrottlingRate',{rate});
const events=[];let complete;
const finished=new Promise(r=>complete=r);
if(process.env.HITCH_TRACE){
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Tracing.dataCollected')events.push(...m.params.value);if(m.method==='Tracing.tracingComplete')complete()});
await call('Tracing.start',{categories:'v8,blink.user_timing,devtools.timeline,disabled-by-default-v8.compile',transferMode:'ReportEvents'});
}
const old=process.env.LEGACY==='1';
const src=old?legacy():read(root+'/world/spacemeta.js')+'\n'+read(root+'/world/space.js');
for(const args of cases.filter(x=>!target||target===x[0])){
let test=script.replace('function scenario(', 'async function scenario(').replace('const t=f*dt;', 'await new Promise(done=>setTimeout(done,0));const t=f*dt;').replace('return {...perf,kind','return {removedIds:removed.map(m=>L.indexOf(m)),...perf,kind');
if(old)test=test.replace('const dt=1/fps;', 'for(const m of L)m._sp={h:0,px:0,py:0,k:0};const dt=1/fps;').replace('const a=L.filter(m=>m._sp.h===1&&!m.dead)','const a=kind==="gwolf"?[L[0],L[1]]:[L[1],L[2]]');
if(process.env.HITCH_TRACE)test=test.replace('timer=performance.now();','timer=performance.now();performance.mark("start"+f);').replace('durations.push(duration);','performance.mark("end"+f);durations.push(duration);');
const expression=`(async()=>{const start19=performance.now();const location={search:'?space=e12'};window.CROWD={on:false,width:()=>30,pick:()=>null};\n${src}\n${test}\n
return {loadMs:performance.now()-start19,ua:navigator.userAgent,...await scenario(...${JSON.stringify(args)})}})()`;
if(process.env.PROFILE){await call('Profiler.enable',{});await call('Profiler.setSamplingInterval',{interval:400});await call('Profiler.start',{})}
const res=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||JSON.stringify(res.exceptionDetails));
if(process.env.PROFILE){const {profile}=await call('Profiler.stop',{});fs.writeFileSync(process.env.PROFILE+args[0]+'.json',JSON.stringify(profile))}
if(process.env.HITCH_TRACE){await call('Tracing.end',{});await finished;fs.writeFileSync(process.env.HITCH_TRACE,JSON.stringify(events))}
const d=res.result.value;if(old)for(const k of Object.keys(d))if(!/^(kind|n|variant|fps|seconds|frame|frames|engineMs|warm|top|ua|seed|formation)/.test(k))delete d[k];
console.log(JSON.stringify({root,rate,old,...d}))
}
}finally{await call('Emulation.setCPUThrottlingRate',{rate:1});ws.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
