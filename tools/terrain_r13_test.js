// Exact R13 scoped terrain classification vs the R12 implementation.
// The synthetic map includes providers, fractional obstacles, town boundaries,
// layer swaps, aliasing and repeated points. Counts are not a live GPU benchmark.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const get=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j).trim()};
const args=process.argv.slice(2);
let F;if(args[0]&&args[0].endsWith('.json'))F=JSON.parse(fs.readFileSync(args[0],'utf8')).terrain;
else{const b=fs.readFileSync(path.join(args[0]||'../r12','index.html'),'utf8'),s=fs.readFileSync(path.join(args[1]||'.','index.html'),'utf8');
 F={base:{free:get(b,'function freeTile10(','\nconst POSTS='),los:get(b,'function los(','\n/* ?space=:')},candidate:{free:get(s,'const T13N=','\nconst POSTS='),los:get(s,'function sightTile13(','\n/* ?space=:')},solid:get(s,'function solid(x,y)','const town0='),sight:get(s,'function sightBlock(','function sightTile13('),town:get(s,'const town=(x,y)=>','\n')}}
const env=`
const N=480, WATER=1,LAVA=2,CAVE=3,T=new Uint8Array(N*N),O=new Uint8Array(N*N),SOL=new Uint8Array(50);
let TWM=new Uint8Array(N*N).fill(2),DLAY=false,NEWDAWN=true,phase=0,count={tile:0,solid:0,town:0,sight:0,provider:0,wall:0,cover:0};
const id=(i,j)=>{count.tile++;return j*N+i},townMask=()=>TWM,town0=(x,y)=>Math.hypot(x-Math.floor(x)-.5,y-Math.floor(y)-.5)<.3;
const DGATE={hit:(x,y,r)=>x<2&&r>.2},USTAIR={hit:(x,y,r)=>y<2&&r>.2,ok:(x,y)=>x>7&&x<8&&y>7&&y<8};
const mWallAt=(x,y)=>{count.wall++;return Math.abs(x-Math.floor(x)-.5)<.17};
const inTile=(x,y,i,j)=>Math.floor(x)===i&&Math.floor(y)===j;
const hit=(x,y)=>Math.hypot(x-Math.floor(x)-.5,y-Math.floor(y)-.5)<.23;
const marks=(i,j)=> (i*37+j*13+phase)%47;
const provider=(mark)=>({mayTile:(i,j)=>{count.provider++;return marks(i,j)===mark},solid:(x,y)=>{count.provider++;const i=Math.floor(x),j=Math.floor(y);return marks(i,j)===mark?(hit(x,y)?1:0):-1}});
const HOMES=provider(4),SHOPW=provider(8),SBRIDGE={mayTile:(i,j)=>{count.provider++;return !(i>150||j>400||j+1<360)},solid:(x,y)=>{count.provider++;if(y<360||y>400||x>150)return -1;return marks(Math.floor(x),Math.floor(y))===5?(hit(x,y)?1:0):-1}};
const NEWTOWN={cover:{mayTile:(i,j)=>i>=70&&i<=90&&j>=70&&j<=90,hit:(x,y,s)=>{count.cover++;return Math.floor(x)>=70&&Math.floor(x)<=90&&Math.floor(y)>=70&&Math.floor(y)<=90&&marks(Math.floor(x),Math.floor(y))===10&&hit(x,y)}}};
Object.assign(window,{HOMES,SHOPW,SBRIDGE});
SOL[12]=1;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,v=(i*71+j*131)%173;if(v<3)T[q]=1;if(v===3)T[q]=2;if(v===4)T[q]=3;O[q]=({5:1,6:20,7:23,8:35,9:34,10:24,11:26,12:9,13:10,14:12,15:27})[v]||0;if(v===16)TWM[q]=1;if(v===17)TWM[q]=3}
window.phase=n=>{phase=n;DLAY=n%7===1;NEWDAWN=n%5!==2;window.HOMES=n%11===3?null:HOMES;window.SHOPW=n%13===5?null:SHOPW;window.SBRIDGE=n%17===4?null:SBRIDGE;for(const [p,m] of [[HOMES,4],[SHOPW,8]]){if(n%19===7) delete p.mayTile;else p.mayTile=(i,j)=>{count.provider++;return marks(i,j)===m}}};
window.stats=()=>({...count});`;

function boot(candidate,on=true){const c={window:null,R8PERF:true,R10T:true,R13T:on};c.window=c;vm.createContext(c);const f=candidate?F.candidate:F.base;
 vm.runInContext(env+F.solid.replace('function solid(x,y){','function solid(x,y){count.solid++;')+'\n'+F.town.replace('const town=(x,y)=>{','const town=(x,y)=>{count.town++;')+'\n'+F.sight.replace('function sightBlock(x,y){','function sightBlock(x,y){count.sight++;')+'\n'+f.free+'\n'+f.los+'\nwindow.free=free;window.los=los;window.scope='+(candidate?'tileScope13':'()=>{}'),c);return c}
const a=boot(false),b=boot(true),off=boot(true,false);
let seed=71473;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);let free=0,los=0;
function query(args,kind){const v=a[kind](...args);assert.equal(b[kind](...args),v,kind+' '+args);assert.equal(off[kind](...args),v,'rollback');if(kind==='free')free++;else los++}
for(let n=0;n<40;n++){for(const c of [a,b,off]){c.phase(n);c.scope(true)}for(let j=0;j<2400;j++){
 const x=j%6===0?67+R()*26:j%6===1?120+R()*35:R()*484-2,y=j%6===0?67+R()*26:j%6===1?355+R()*50:R()*484-2,r=j%4===0?0:j%4===1?.26:R()*.9,mob=j%10!==0;query([x,y,r,mob],'free');
 if(j%2===0)query([x,y,x+(R()-.5)*14,y+(R()-.5)*14],'los');}
 for(const c of[a,b,off])c.scope(false);
 // State change between frames must be observed even when no scope is active.
 for(const c of[a,b,off])c.phase(n+100);for(let j=0;j<40;j++){const x=70+R()*10,y=70+R()*10;query([x,y,.3,true],'free');query([x,y,x+2,y+2],'los')}}
const before={base:a.stats(),candidate:b.stats(),rollback:off.stats()};
// Coherent combat queries around terrain: the same tiles are tested from many
// slightly different positions, with a 64-tile hash collision every third sample.
for(let n=0;n<40;n++){for(const c of[a,b,off]){c.phase(n);c.scope(true)}for(let j=0;j<800;j++){const x=71+(n%12)+R()*4+(j%3===0?64:0),y=72+(n%10)+R()*4+(j%5===0?64:0);query([x,y,.3,true],'free');query([x,y,x+(R()-.5)*6,y+(R()-.5)*6],'los')}for(const c of[a,b,off])c.scope(false)}
for(const args of[[70,70,0,true],[150,400,0,true],[-1,0,.26,true],[480,480,.26,true],[NaN,7,.26,true]])query(args,'free');
const res={};for(const [name,c] of[['base',a],['candidate',b],['rollback',off]]){const stats=c.stats();res[name]=Object.fromEntries(Object.keys(stats).map(k=>[k,stats[k]-before[name][k]]))}
assert(res.candidate.provider<res.base.provider,'coherent provider queries removed');
assert(res.candidate.tile<res.base.tile,'coherent tile reads reduced');
console.log(JSON.stringify({status:'PASS',free,los,coherent:res,providerSavedPct:100*(1-res.candidate.provider/res.base.provider),tileSavedPct:100*(1-res.candidate.tile/res.base.tile)}));
