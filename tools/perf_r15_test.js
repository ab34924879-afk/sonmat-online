// R15 exact placement / effect update tests. Usage: node tools/perf_r15_test.js <R14 directory> [R15 directory]
'use strict';
const fs=require('node:fs'),path=require('node:path');
const baseDir=process.argv[2],candidateDir=process.argv[3]||path.join(__dirname,'..');
if(!baseDir)throw Error('Supply a checked-out R14 directory');
const read=(p,f)=>fs.readFileSync(path.join(p,f),'utf8');
const baseIndex=read(baseDir,'index.html'),index=read(candidateDir,'index.html');
const extract=(s,a,b,start=0)=>{const i=s.indexOf(a,start),j=s.indexOf(b,i);if(i<0||j<i)throw Error(a);return s.slice(i,j)};
const fxOld=extract(baseIndex,'  for(let i=floats.length-1;i>=0;i--){','  if(clickFx){clickFx.t+=dt;',baseIndex.indexOf('function update(dt){try{skQTick'));
const fxNew=extract(index,'  /* R15: stable reverse compaction','  if(clickFx){clickFx.t+=dt;');
const harness=((base,candidate,gear,meta,fxOld,fxNew)=>{
 function eq(a,b,label){const A=JSON.stringify(a),B=JSON.stringify(b);if(A!==B)throw Error(label+" "+A.slice(0,200)+" != "+B.slice(0,200))}
 const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const makeScene=(id)=>{const r=rng(0x9e3779b9+id*7919),n=[12,40,80,160,300][id%5],dense=id%4===0,spread=[.45,1.2,2.5,7][id%4],x0=id%2?100:-300,y0=id%3?150:-500,kind=['sword','shield','helm','hpot','mpot','other','gold'];let a=[];
  for(let j=0;j<n;j++){const k=kind[j%kind.length],near=dense||j%3===0,rad=near?spread:20+r()*30,di={id:j,x:x0+(r()-.5)*2*rad,y:y0+(r()-.5)*2*rad,k:k==='hpot'?'pot':k==='mpot'?'mpot':k==='gold'?'gold':'item',it:k,gr:k==='sword'||k==='shield'||k==='helm'||k==='other'?1:0,t:r()*.8,lay:j%11===0?1:0};a.push(di)}
  const k=kind[id%kind.length],d={id:n,x:x0,y:y0,k:k==='hpot'?'pot':k==='mpot'?'mpot':k==='gold'?'gold':'item',it:k,gr:k==='sword'||k==='shield'||k==='helm'||k==='other'?1:0,t:.12,lay:0};a.push(d);
  return {a,x0,y0,id};
 };
 function run(src,sc,on,unknown=false){let count={ok:0,mark:0,box:0,it:0,rng:0},rnd=rng(991+sc.id*31),math=Object.create(Math);math.random=()=>{count.rng++;return rnd()};
  const w={};new Function("window",meta)(w);new Function("window","location","document",gear)(w,{search:""},null);
  const orig=w.GEARMK.over;w.GEARMK.over=(...args)=>{count.mark++;return orig(...args)};
  const loc={search:on?"":"?r15loot=0"},LS={getItem:()=>null,setItem:()=>{}},Image=function(){};
  src=src.replace("for(const b of B){const w=", "for(const b of B){count.box++;const w=");
  src=src.replace(/\}\)\(\);\s*$/, "window.qa=(d,drops,W,IT)=>{IT0=IT;place(d,drops,W)};})();");
  new Function("window","location","localStorage","Image","Math","GEARMK","count",src)(w,loc,LS,Image,math,w.GEARMK,count);
  const a=sc.a.map(o=>({...o})),d=a[a.length-1],IT=k=>{count.it++;return k==='sword'?{slot:'w',kind:'sword',hands:1}:k==='shield'?{slot:'sh'}:k==='helm'?{slot:'h'}:{slot:'body'}};
  const {id,x0,y0}=sc;const ok=(x,y)=>{count.ok++;if(id%7===0)return Math.abs(x-x0)<.02&&Math.abs(y-y0)<.02;if(id%7===1)return Math.abs(x-x0)<.6||Math.abs(y-y0)<.35;if(id%7===2)return y>=y0-.4;return true;};
  w.qa(d,a,{ok,okPure:!unknown},IT);
  return {d,others:a.slice(0,-1),count,next:math.random()}
 }
 let totals={base:{ok:0,mark:0,box:0,it:0},opt:{ok:0,mark:0,box:0,it:0}},checks=0,blocked=0,by={};
 for(let i=0;i<525;i++){const sc=makeScene(i),a=run(base,sc,false),b=run(candidate,sc,true),c=run(candidate,sc,true,true),off=run(candidate,sc,false);eq(a.d,off.d,"flag rollback "+i);eq(a.count,off.count,"rollback counts "+i);eq(a.d,b.d,"drop "+i);eq(a.others,b.others,"neighbors "+i);eq(a.next,b.next,"RNG "+i);eq(a.d,c.d,"non-pure "+i);eq(a.count,c.count,"non-pure count "+i);checks+=7;for(const k of Object.keys(totals.base)){totals.base[k]+=a.count[k];totals.opt[k]+=b.count[k]}if(i%7===0)blocked++;const key=sc.a.length-1;const q=by[key]||(by[key]={baseOk:0,optOk:0,baseMark:0,optMark:0,baseBox:0,optBox:0});q.baseOk+=a.count.ok;q.optOk+=b.count.ok;q.baseMark+=a.count.mark;q.optMark+=b.count.mark;q.baseBox+=a.count.box;q.optBox+=b.count.box}
 const old=new Function("floats","parts","dt","window",fxOld),now=new Function("floats","parts","dt","window",fxNew);
 let effectChecks=0,removed=0,shift=0;for(let scene=0;scene<200;scene++){const r=rng(scene+1),n=[0,24,47,48,80,160,300,1000][scene%8],p=Array.from({length:n},(_,i)=>({i,t:r()*1.5,x:r()*100,y:r()*100,z:r()*20,vx:r()-0.5,vy:r()-0.5,vz:i%5===0?0:r()*20-10,fl:i%3===0,life:r()*.9})),f=Array.from({length:n},(_,i)=>({i,t:r()*1.5,txt:"hit"})),p2=p.map(o=>({...o})),f2=f.map(o=>({...o})),dt=[1/60,1/30,.05][scene%3];for(let frame=0;frame<9;frame++){old(f,p,dt,{});now(f2,p2,dt,{R15FX:true});eq(f,f2,"floats "+scene+" "+frame);eq(p,p2,"parts "+scene+" "+frame);effectChecks+=2}removed+=n*2-p.length-f.length}
 return {checks,scenes:525,blocked,totals,by,effectChecks,removed}
});
const result=harness(read(baseDir,'fieldfx/drop2.js'),read(candidateDir,'fieldfx/drop2.js'),read(candidateDir,'fieldfx/gearmark.js'),read(candidateDir,'art/drops/meta.js'),fxOld,fxNew);
const get=s=>extract(s,'const rr=',';if(cw===3)',s.indexOf('function update(dt){try{skQTick'))+';return cw;';
const fn=x=>new Function('window','m','P','CW','dt','dp','MELEE_STOP','meleeF','los',x);
const A=fn(get(baseIndex)),B=fn(get(index));let calls=[0,0],checks=0;
for(let i=0;i<10000;i++){const m={t:{boss:i%7===0,ranged:i%5===0?4:0},x:i%13,y:i%17},P={x:8,y:9},CW=i%4?{go:()=>i%3}:null,dp=i%20/4,los=()=>i%6!==0;const args=[m,P,CW,.016,dp,.65];const c=k=>(a,b)=>{calls[k]++;return 1+Math.hypot(a.x-b.x,a.y-b.y)/20};if(A({},...args,c(0),los)!==B({R15FX:true},...args,c(1),los))throw Error('combat branch '+i);checks++}
console.log(JSON.stringify({...result,combatBranches:{checks,calls}}));
