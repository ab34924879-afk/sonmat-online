// Deterministic R3 vacancy benchmark using the actual space engine and mock terrain.
// node tools/space_wait_test.js [engine-root] [quick|full]
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
if(process.argv[2]==='--compare'){
 const assert=require('node:assert/strict');
 const read=p=>fs.readFileSync(p,'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
 const a=read(process.argv[3]),b=read(process.argv[4]);assert.equal(a.length,b.length);
 let improvements=0,worse=0,unfilled=0;
 for(let i=0;i<a.length;i++){const x=a[i],y=b[i],name=[x.kind,x.n,x.formation,x.seed,x.fps].join('/');
  for(const k of ['kind','n','formation','seed','fps','seconds'])assert.equal(y[k],x[k],name+' identity '+k);
  assert(y.badHits===0&&y.attackSlide===0&&y.minSep>=.895,name+' safety');
  for(const k of ['first','initialWait','waitTravel','frontTravel','waitLeaves','frontLeaves','peakAttack','meanAttack','stroll','settle','unsettle','moveup','close','plans'])assert.equal(y[k],x[k],name+' before vacancy '+k);
  assert(Math.abs(y.hits/x.hits-1)<=.05,name+' attacks vary >5%');
  if(x.kind!=='mix'){assert.equal(y.fill,x.fill,name+' pure melee unchanged');assert.equal(y.deathFill,0);}
  if(x.fill===null&&y.fill===null)unfilled++;
  if(x.fill!==null&&(y.fill===null||y.fill>x.fill+.5))worse++;
  if(y.fill!==null&&(x.fill===null||y.fill<x.fill-.5))improvements++;
 }
 assert(worse===0,'vacancy regression '+worse);assert(improvements>0,'no meaningful improvement');
 console.log(JSON.stringify({status:'PASS',scenarios:a.length,improvements,worse,unfilled}));process.exit(0)
}
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const mode=process.argv[3]||'full';
function boot(){
 const c={CROWD:{on:false,width:()=>30,pick:()=>null},location:{search:'?space=e12'},performance,Math,Map,console};c.window=c;vm.createContext(c);
 for(const n of ['world/spacemeta.js','world/space.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),c,{filename:n});
 const P={x:100,y:100},walls=[];let seq=0;
 const free=(x,y)=>!walls.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]);
 const move=(m,dx,dy)=>{if(free(m.x+dx,m.y))m.x+=dx;if(free(m.x,m.y+dy))m.y+=dy};
 const g={P,HW:32,HH:16,free,move,los:(a,b,x,y)=>{for(let i=1;i<=20;i++)if(!free(a+(x-a)*i/20,b+(y-b)*i/20))return false;return true},hwalk:(x,y)=>move(P,x,y),iso:(x,y)=>[(x-y)*32,(x+y)*16],ZM:()=>1,layer:()=>0,dir:a=>{const u=Math.cos(a),v=Math.sin(a);return(Math.round(Math.atan2((u+v)/2,u-v)/(Math.PI/4))+16)%8},speed:m=>m.t.spd,stop:(x,y)=>.5*(1+.9*Math.abs(Math.sin(2*Math.atan2(y,x)))),bodyR:()=>.2,swing:()=>1.1,height:()=>50,target:()=>null,chase:(m,dt)=>{const dx=P.x-m.x,dy=P.y-m.y,l=Math.hypot(dx,dy)||1;move(m,dx/l*m.t.spd*dt,dy/l*m.t.spd*dt)}};
 const S=c.SPACE;S.init(g);S.K.cpu=1e9;
 const mob=(type,x,y,t={})=>({type,x:P.x+x,y:P.y+y,hx:P.x+x,hy:P.y+y,ph:seq++,t:{spd:1.4,...t},st:'chase',cd:1,ak:0,face:1});
 return {S,P,walls,g,mob};
}
function rng(s){return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const round=x=>Number.isFinite(x)?+x.toFixed(4):null;
function scenario(kind,n,formation,seed,fps,seconds){
 const e=boot(),{S,P}=e,random=rng(seed),L=[];
 for(let i=0;i<n;i++){
  const r=3+Math.floor(i/8)*1.25+random()*.2;
  const a=formation==='side'?(i%8-3.5)*.19+random()*.09:2*Math.PI*(i%8)/8+Math.floor(i/8)*.22+random()*.09;
  const k=kind==='mix'?['orc','scorp','gwolf','ogre','orca'][i%5]:kind;
  L.push(e.mob(k,r*Math.cos(a),r*Math.sin(a),k==='orca'?{ranged:4}:{}))
 }
 const dt=1/fps;let hits=0,badHits=0,first=Infinity,attackSlide=0,minSep=Infinity,waitTravel=0,frontTravel=0,waitLeaves=0,frontLeaves=0,peakAttack=0,attackerSum=0,afterFrames=0,fill=null,removed=[],strollAt=0,initialWait=0,watch=null,killWatch=null,stroll=0,settle=0,unsettle=0,moveup=0,close=0,plans=0;
 const warm=seconds===48?20:25,kill=seconds-8;
 for(let f=0;f<seconds*fps;f++){
  const t=f*dt;
  if(f===warm*fps){initialWait=L.filter(m=>m._sp.h===2).length;strollAt=S.stat.stroll||0;watch=new Set(L.filter(m=>m._sp.h===2));}
  if(f===kill*fps){stroll=(S.stat.stroll||0)-strollAt;settle=S.stat.settle;unsettle=S.stat.unsettle;moveup=S.stat.moveup||0;close=S.stat.closed||0;plans=S.stat.plan;const a=L.filter(m=>m._sp.h===1&&!m.dead);killWatch=new Set(L.filter(m=>!m.dead&&m._sp.h===2));removed=a.slice(0,Math.min(2,a.length));for(const m of removed)m.dead=true;}
  const before=L.map(m=>({x:m.x,y:m.y,h:m._sp?.h||0,ak:m.ak}));
  S.begin(L,dt);
  for(let i=0;i<L.length;i++){
   const m=L[i];if(m.dead)continue;
   m.ak=Math.max(0,m.ak-dt*2);m.cd-=dt;
   const old=m.ak,k=S.go(m,dt);
   const d=Math.hypot(m.x-before[i].x,m.y-before[i].y);
   if(old>.3&&d>1e-7)attackSlide++;
   if(k===0&&m.cd<=0){if(!S.can(m))badHits++;m.cd=1.3;m.ak=1;hits++;first=Math.min(first,t)}
  }
  S.end(dt);
  if(t>=warm&&t<kill){const ac=L.filter(m=>m._sp.h===1).length;peakAttack=Math.max(peakAttack,ac);attackerSum+=ac;afterFrames++;
   for(let i=0;i<L.length;i++){const m=L[i],b=before[i],d=Math.hypot(m.x-b.x,m.y-b.y);if(watch.has(m)&&m._sp.h!==1)waitTravel+=d;if(b.h===1)frontTravel+=d;if(b.h===2&&!m._sp.h)waitLeaves++;if(b.h===1&&!m._sp.h)frontLeaves++;}
  }
  if(t>=2)for(let i=0;i<L.length;i++)if(!L[i].dead)for(let j=0;j<i;j++)if(!L[j].dead)minSep=Math.min(minSep,S.sep(L[i],L[j])/S.need(L[i],L[j]));
  if(t>=kill&&fill===null&&removed.length&&L.some(m=>!m.dead&&killWatch?.has(m)&&m._sp.h===1))fill=t-kill;
 }
 return {kind,n,formation,seed,fps,seconds,initialWait,first:round(first),hits,badHits,attackSlide,minSep:round(minSep),waitTravel:round(waitTravel),frontTravel:round(frontTravel),waitLeaves,frontLeaves,peakAttack,meanAttack:round(attackerSum/afterFrames),stroll,settle,unsettle,moveup,close,plans,deathFill:S.stat.deathFill||0,yieldStart:S.stat.yieldStart||0,yieldFill:S.stat.yieldFill||0,yieldSearch:S.stat.yieldSearch||0,fill:round(fill)};
}
const cases=mode==='extra'?[... [20,40].flatMap(n=>['side','ring'].flatMap((f,i)=>[23,37].map((seed,j)=>['mix',n,f,seed+i,j?60:30,48])))]:mode==='diag'?[['mix',40,'side',17,30,60],['mix',40,'ring',18,30,60]]:mode==='quick'?[['orc',40,'side',7,30,48],['scorp',40,'ring',11,30,48],['mix',40,'side',13,30,48]]:[...['orc','scorp','mix'].flatMap(k=>[20,40].flatMap(n=>['side','ring'].map((f,i)=>[k,n,f,17+i,30,60])))];
for(const args of cases){const t=performance.now();const r=scenario(...args);console.log(JSON.stringify({...r,elapsed:round(performance.now()-t)}))}
