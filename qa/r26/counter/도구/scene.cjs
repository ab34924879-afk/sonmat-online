'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function load(dir){
 const read=p=>fs.readFileSync(dir+'/'+p,'utf8').replace(/\r/g,'');
 const src=read('index.html'),line=s=>{let t=src.split('\n').find(x=>x.startsWith(s));assert(t,s);return t},part=(s,e)=>{let a=src.indexOf(s),b=src.indexOf(e,a);assert(a>=0&&b>a,s);return src.slice(a,b)};
 const scripts=['mobsize.js','world/spacemeta.js','world/orca.js','world/flow24.js','world/space.js'].map(p=>new Function('window','location',read(p==='world/space.js'?(process.env.ENGINE||'fix.js'):p)));
 const code=[part('const MT={','/* a random free tile that passes the test'),part('const ABYSS=','const PKD=1e5'),line('const MAXLV='),line('const xpNeed='),line('for(const k in MT){const t=MT[k];if(t.spd').split('MT.orcl.xp')[0],line('for(const k in MT)MT[k].hp=Math.round'), 'MOBSIZE(MT);',line('function mobSD('),line('const MELEE_STOP='),line('const BAL_RANGE='),line('const meleeF='),line('const dist='),part('const rangeP=m=>',',/* attack intervals'),';',part('function move(e,dx,dy,r,mob){','function zoneOf(x,y)'),part('function mobChase(m,dt,dp){','/* monster blows after'),line('if(window.SPACE)SPACE.init('),'function tick(dt){const safe=false;',part('const PLAY=DLAY','// drops'),'} return {MT,tick,rangeP,dist,meleeF,MELEE_STOP}'];
 const init=new Function('env','with(env){'+code.join('\n')+'}');
 return (seed,hz,size,flags="",free=()=>true)=>{
 const w={location:{search:'?space=e12'+(size?'&r26size=1':'')+flags},ORCA_DEFAULT:3,R15FX:true,CROWD:{on:false}};
 for(const script of scripts)script(w,w.location);
 const P={x:344,y:334,dead:false},mobs=[],S=w.SPACE;
 const env={...w,window:w,P,mobs,started:true,NEWDAWN:false,DLAY:0,HW:32,HH:16,HDIR:0,ZM:1,iso:(x,y)=>[(x-y)*32,(x+y)*16],free,solid:(x,y)=>!free(x,y),los:(x,y,u,v)=>{let n=Math.ceil(Math.hypot(u-x,v-y)/.08);for(let i=0;i<=n;i++)if(!free(x+(u-x)*i/n,y+(v-y)*i/n))return false;return true},eproj:[],tileScope13(){},NET:{list:()=>[]},nightUD:()=>false,RG:[],id:()=>0,MVIS:mobs,DIR:0,target:null,mobSkill:()=>false,time:0,SND:{play(){}},Math:Object.assign(Object.create(Math),{random:()=>.25}),parts:[],shake:0,wKind:()=>'sword',MARTH:JSON.parse(fs.readFileSync('tools/r26/heights.json','utf8')),M3MUL:{}};
 const {MT,tick,dist,rangeP}=init(env);
 assert(S.on&&S.mode==='e12'&&S.hybrid===3);
 let s=seed*7919;const rand=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const D=(m,q=P)=>Math.hypot(m.x-q.x,m.y-q.y), A=m=>Math.atan2(m.y-P.y,m.x-P.x);
 function put(type,a,d){const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d,i=mobs.length;
 mobs.push({id:i,type,x,y,hx:x,hy:y,t:MT[type],hp:MT[type].hp,st:'chase',aggro:true,dead:false,lay:0,ph:i,ak:0,am:0,cd:.5,face:1,lunge:0,fl:0})}
 let frame=0;function step(){env.time=frame++/hz;tick(1/hz)}
 function kill(v){v.dead=true;v.hp=0;v.resp=1e9;v.die=.6;v.act=null;v.jz=0;S.fell(v,[],0)}
 return {env,P,mobs,put,S,MT,D,A,step,kill,dist,rangeP,rand}
 }}
module.exports=load('.');
