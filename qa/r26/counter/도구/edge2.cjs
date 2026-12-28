'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function load(dir){
 const read=p=>fs.readFileSync(dir+'/'+p,'utf8').replace(/\r/g,'');
 const src=read('index.html'),line=s=>{let t=src.split('\n').find(x=>x.startsWith(s));assert(t,s);return t},part=(s,e)=>{let a=src.indexOf(s),b=src.indexOf(e,a);assert(a>=0&&b>a,s);return src.slice(a,b)};
 const scripts=['mobsize.js','world/spacemeta.js','world/orca.js','world/flow24.js','world/space.js'].map(p=>new Function('window','location',read(p)));
 const code=[part('const MT={','/* a random free tile that passes the test'),part('const ABYSS=','/* 서리 왕국 monsters'),line('const MAXLV='),line('const xpNeed='),line('for(const k in MT){const t=MT[k];if(t.spd').split('MT.orcl.xp')[0],line('for(const k in MT)MT[k].hp=Math.round'), 'MOBSIZE(MT);',line('function mobSD('),line('const MELEE_STOP='),line('const BAL_RANGE='),line('const meleeF='),line('const dist='),part('const rangeP=m=>',',/* attack intervals'),';',part('function move(e,dx,dy,r,mob){','function zoneOf(x,y)'),part('function mobChase(m,dt,dp){','/* monster blows after'),line('if(window.SPACE)SPACE.init('),'function tick(dt){const safe=false;',part('const PLAY=DLAY','// drops'),'} return {MT,tick,rangeP,dist,meleeF,MELEE_STOP}'];
 const init=new Function('env','with(env){'+code.join('\n')+'}');
 return (seed,hz,size)=>{
 const w={location:{search:'?space=e12'+(size?'&r26size=1':'')+(process.env.FLAGS||'')},ORCA_DEFAULT:3,R15FX:true,CROWD:{on:false}};
 for(const script of scripts)script(w,w.location);
 const P={x:344,y:334,dead:false},mobs=[],S=w.SPACE;
 const env={...w,window:w,P,mobs,started:true,NEWDAWN:false,DLAY:0,HW:32,HH:16,HDIR:0,ZM:1,iso:(x,y)=>[(x-y)*32,(x+y)*16],free:()=>true,solid:()=>false,los:()=>true,tileScope13(){},NET:{list:()=>[]},nightUD:()=>false,RG:[],id:()=>0,MVIS:mobs,DIR:0,target:null,mobSkill:()=>false,time:0,SND:{play(){}},Math:Object.assign(Object.create(Math),{random:()=>.25}),parts:[],shake:0,wKind:()=>'sword',MARTH:{orc:54,ogre:92},M3MUL:{}};
 const {MT,tick}=init(env);
 assert(S.on&&S.mode==='e12'&&S.hybrid===3);
 let s=seed*7919;const rand=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const D=(m,q=P)=>Math.hypot(m.x-q.x,m.y-q.y), A=m=>Math.atan2(m.y-P.y,m.x-P.x);
 function put(type,a,d){const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d,i=mobs.length;
 mobs.push({id:i,type,x,y,hx:x,hy:y,t:MT[type],hp:MT[type].hp,st:'chase',aggro:true,dead:false,lay:0,ph:i,ak:0,am:0,cd:.5,face:1,lunge:0,fl:0})}
 for(let i=0;i<7;i++)put('orc',(i+.5)*2*Math.PI/7+rand()*.3,3);
 let f=0;const step=()=>{env.time=f/hz;tick(1/hz);f++};
 env.hurt=()=>{};
 while(f<5*hz)step();for(const t of ['orc','orc','ogre','ogre'])put(t,rand()*6.28,5);
 while(f<15*hz)step();
 const front=m=>m._sp.h===1&&D(m)<=1.35;
 const L=mobs.slice(0,7).filter(m=>D(m)<=1.35).sort((a,b)=>A(a)-A(b));
 const v=L[seed%L.length];if(!v)return {seed,hz,dir,skip:true};
 const start=mobs.map(m=>[m.id,m.type,m.x,m.y,m._sp.h,m._sp.g?.slice(),m.cd,m.ak,m._sp.big1]);
 const was=mobs.filter(front),early=mobs.slice(7).filter(front);
 const r={seed,hz,dir,start,v:v.id,valid:front(v),early:early.map(m=>m.id),entries:[],local:[],calls:[],far:[],end:[]};
 const entered=new Set(),at=new Set(),over=new Set();
 v.dead=true;v.hp=0;v.resp=1e9;v.die=.6;v.act=null;v.jz=0;S.fell(v,[],0);
 env.hurt=m=>{if(m.id>=7||!was.includes(m))r.calls.push([m.id,(f+1)/hz-15,D(m),D(m,v),m._sp.h,m._sp.big1,S.can(m)])};
 while(f<75*hz){
  step();for(const m of mobs){
   if(m.dead)continue;
   if(!was.includes(m)&&front(m)){
    if(!entered.has(m))r.entries.push([m.id,f/hz-15,D(m),D(m,v)]);entered.add(m);
    if(!at.has(m)&&D(m,v)<.6){r.local.push([m.id,f/hz-15,D(m),D(m,v)]);at.add(m)}
   }
   if(m.id>=7&&m._sp.h===1&&D(m)>1.35)over.add(m)
  }
 }
 r.end=mobs.map(m=>[m.id,m.type,m.x,m.y,m.dead||false,m._sp.h,m._sp.big1]);r.spots=[];
 for(const o of mobs.slice(9)){
   let events=r.calls.filter(c=>c[0]===o.id);
   let rec={id:o.id,count:events.length,late:events.filter(c=>c[1]>15).length};r.spots.push(rec);
   if(rec.late)continue;
   let m={...o,_sp:{...o._sp,big1:1}},best=null;
   for(let i=0;i<3600;i++){
    let a=i*Math.PI/1800,u=Math.cos(a),v=Math.sin(a);
    m.x=P.x+u;m.y=P.y+v;let rr=S.reach(m);
    for(let d=rr-.0001;d>.78;d-=.008){
     m.x=P.x+u*d;m.y=P.y+v*d;
     if(!S.fits(m,m.x,m.y)||S.heroBody(m)<1)continue;
     let q=10;for(let w of mobs)if(!w.dead&&w.id!=m.id){q=Math.min(q,S.sep(m,w)/S.need(m,w));if(q<1)break}
     if(q>=1&&S.can(m)&&(!best||q>best.q))best={deg:i/10,d,rr,q,x:m.x,y:m.y,hero:S.heroBody(m)};
    }
   }rec.best=best
 }
 delete r.calls;return r
 };
}
const play=load(process.env.DIR||'fixed');for(let seed=+process.argv[2];seed<=+process.argv[3];seed++)console.log(JSON.stringify(play(seed,30,1)))
