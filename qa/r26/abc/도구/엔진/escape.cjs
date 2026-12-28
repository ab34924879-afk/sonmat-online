'use strict';
/* ChatGPT 의 R24 재검수 escape.cjs 를 이어 쓴다. 더한 것 (환경 변수):
   VAR=novent 틈 찾기 끔 · nolane 퇴로 보호 끔 · noground 찍기 유예와 바닥 이동의 틈 찾기 끔 (여럿은 + 로)
   FILL=1 처치 직후 같은 자리에 다른 몬스터가 들어와 완전히 막힌다 (비켜서지 않는 큰 몬스터) · TWICE=1 첫 명령이 끝난 뒤 같은 곳을 다시 찍는다 · AUTO=1 상점 자동 걷기처럼 게임이 낸 이동
   mvEnd: 찍은 명령이 사라진 때(초). R25 는 직접 찍은 이동에 번호(own)를 붙이므로 여기서도 붙인다 */
const VAR=(process.env.VAR||'').split('+'),FILL=!!process.env.FILL,TWICE=!!process.env.TWICE,AUTO=!!process.env.AUTO;
// Read-only offline component test on trusted R24 b689 69f8db9. No network, no writes.
// node escape.cjs <R24 directory> [fps=30] [population=20] [number of rotations=8] [on/off] [kill/wait] [delay=0] hold,pulse:1,stick [ring|jitter]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,h='30',n='20',num='8',lane='on',kill='kill']=process.argv.slice(2);
const read=f=>fs.readFileSync(path.resolve(dir,f),'utf8').replace(/\r/g,'');
const html=read('index.html'),line=re=>{let m=html.match(re);assert(m,String(re));return m[0]};
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)};
const parts=[
 line(/^function mobSD\(fa\).+$/m),line(/^const MELEE_STOP=.+$/m),line(/^const BAL_RANGE=.+$/m),line(/^const BASE_SPEED=.+$/m),
 line(/^const meleeF=.+$/m),line(/^const dist=.+$/m),cut('function move(e,dx,dy,r,mob){','function zoneOf(x,y)'),
 cut('function mobChase(m,dt,dp){','/* monster blows after the classic formula:'),
 line(/^if\(window.SPACE\)SPACE.init\(.+$/m),
 line(/^function toWorld\(sx,sy\).+$/m),
 'function follow(frameDt){',line(/^\s*const\[pX,pY\]=\[\(P.x-P.y\)\*HW,\(P.x\+P.y\)\*HH\];\{const tx=pX-W.+$/m),'}',
 'function moveInput(sx,sy,groundHold,dt){let dx=0,dy=0;',
 cut('if(groundHold&&!mobHold&&!blockUI()){P.mv=toWorld','/* b408: with drawn heroes'),'}}}',
 'function monsters(dt){const safe=false;',cut('const PLAY=DLAY','// drops'),'}',
 'return {moveInput,monsters,meleeF,dist,follow,toWorld};'
];
const init=new Function('env','with(env){'+parts.join('\n')+'}');
const type=new Function('return ('+line(/^\s*orc:\{name:'오크'.+?\},/m).trim().slice(4,-1)+')')();
assert(html.includes('t.spd*=(1/.64)/(3.3*.85)')&&html.includes('MT[k].hp=Math.round(MT[k].hp*1.8)'));
type.spd*=(1/.64)/(3.3*.85); type.hp=Math.round(type.hp*1.8);
const scripts=['mobsize.js','world/spacemeta.js','world/orca.js','world/flow24.js','world/space.js'].map(f=>new Function('window','location',read(f)));
const layout=process.argv[10]||'ring';
const hz=+h,N=+n,dt=1/hz,round=v=>+v.toFixed(5),hyp=Math.hypot;
function run(seed,input){
 const P={x:50,y:50,vx:0,vy:0,spdMul:1,mvMul:1,dead:false,mv:null,pend:null},mobs=[];
 const w={ORCA_DEFAULT:3,R15FX:true,CROWD:{on:false},location:{search:'?space=e12'+(lane==='off'||VAR.includes('nolane')?'&r22out=0':'')+(VAR.includes('noground')?'&r25ground=0':'')}};
 for(const s of scripts)s(w,w.location);
 w.MOBSIZE({orc:type});const S=w.SPACE;if(VAR.includes('novent'))S.K.vent=2;assert(S.on&&S.mode==='e12'&&S.hybrid===3);
 let state=4101+seed;
 const rng=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const offset=(z)=>layout==='jitter'?(rng()-.5)*2*z:0;
 for(let i=0;i<N;i++){
  const a=(i%20+seed/8+(i>=20?.5:0))*Math.PI/10+offset(.038),d=(i>=20?6.5:4.5)+offset(.20),x=50+Math.cos(a)*d,y=50+Math.sin(a)*d;
  mobs.push({i,x,y,hx:x,hy:y,t:{...type},type:'orc',hp:type.hp,st:'chase',aggro:true,dead:false,lay:0,ph:i,ak:0,am:0,cd:.5,face:1,lunge:0,fl:0});
 }
 let u=0,v=0,blows=0;
 const env={MVN:1,...w,window:w,P,mobs,started:true,NEWDAWN:false,DLAY:0,HW:32,HH:16,HDIR:0,ZM:1,iso:(x,y)=>[(x-y)*32,(x+y)*16],
  free:()=>true,solid:()=>false,los:()=>true,tileScope13(){},NET:{list:()=>[]},nightUD:()=>false,RG:[],id:()=>0,
  MVIS:mobs,DIR:0,target:null,mobSkill:()=>false,hurt:()=>blows++,time:0,
  DKWAY:{way:()=>null,slow:()=>false},dk1On:()=>false,dk1Edge:()=>false,dk1Rock:()=>false,dk1Open:()=>false,DGATE:{way:()=>null,ease:()=>0},postNear:()=>false,KN:{step(){},busy:()=>false},DASH:{busy:()=>false},WAYT:0,
  mobHold:null,blockUI:()=>false,holdPos:{x:0,y:0},camFX:null,camFY:null,gJump:0,camX:0,camY:0,CRISP:false,CLP:false,clT:()=>false,W:1024,H:600,dockPx:0,parts:[],shake:0,SND:{play(){}},
  Math:Object.assign(Object.create(Math),{random:()=>.25})};
 const {moveInput,monsters,meleeF,dist,follow,toWorld}=init(env);
 function step(){env.time+=dt;monsters(dt);follow(dt)}
 for(let f=0;f<hz*12;f++)step();
 assert(S.flow);const prev=mobs.map(m=>[m.x,m.y,m._sp.h,m.cd,m.ak]);const A=mobs.filter(m=>m._sp.h===1).sort((a,b)=>dist(a,P)-dist(b,P));
 const m=A.find(o=>dist(o,P)<=Math.max(.78*meleeF(P,o),S.contact(o))-.05);if(!m)return {seed,input,initial:prev,canReach:false,skipped:true};assert(hyp(P.x-50,P.y-50)<1e-8);
 const canReach=dist(m,P)<=Math.max(.78*meleeF(P,m),S.contact(m))-.05;
 const d=hyp(m.x-50,m.y-50);u=(m.x-50)/d;v=(m.y-50)/d;
 if(kill==='kill'){m.dead=true;m.die=.6;m.resp=7;m.act=null;m.jz=0}
 const sx=(u-v)*32,sy=(u+v)*16,len=hyp(sx,sy);
 env.holdPos.x=(P.x-P.y)*32-env.camX+5*sx;
 env.holdPos.y=(P.x+P.y)*16-env.camY+5*sy;
 const pos=toWorld(env.holdPos.x,env.holdPos.y);
 assert(hyp(pos.x-P.x-5*u,pos.y-P.y-5*v)<1e-9);
 let first=blows;const trace=[];
 const wind=+(process.argv[8]||0);
 for(let f=0;f<Math.round(wind*hz);f++)step();first=blows;let exit=null,peak=0,along=0,cleared=0,least=1e6;
 const [kind,far]=input.split(':');const ends=[],lasts=[];let t0=0,on=false;
 const interval=Number(far),events=[],firstPositions=[];
 let lastActive=false,maxSlide=0,firstNew=null,earlyHits=0,dirExit=null,post=null,expired=null;
 const occupied=()=>mobs.filter(o=>o!==m&&!o.dead&&(o._sp.h===1||o._sp.g&&o._sp.k===1)&&hyp(o.x-m.x,o.y-m.y)<.8).length;
 for(let f=0;f<hz*5;f++){
  const stick=kind==='stick'||(kind==='pulse'&&f===interval)||(kind==='switch'&&far.split('+').map(Number).includes(f));
  const hold=!stick&&kind!=='tap';
  if(kind==='tap'&&(!f||TWICE&&ends.length===1&&f===Math.round((ends[0]+.5)*hz))){P.mv={...pos};if(!AUTO)P.mv.own=++env.MVN;t0=f;on=true}
  if(FILL&&f===2&&m.dead){const e={...m,i:N,dead:false,hp:type.hp,t:{...type,boss:true},ak:0,die:0,_sp:undefined};mobs.push(e)}
  moveInput(stick?sx/len:0,stick?sy/len:0,hold,dt);
  if(!stick&&!P.mv)cleared++;if(kind==='tap'&&on&&!P.mv){on=false;ends.push(round(f/hz));lasts.push(round((f-t0)/hz))}
  const active=S.dbg.lane()[0];
  if(active!==lastActive){events.push([f,active]);lastActive=active}
  const poses=mobs.map(o=>!o.dead&&o.ak>.05?[o.x,o.y,o.ak]:null);
  step();
  for(let i=0;i<mobs.length;i++){
   const o=mobs[i],b=poses[i];
   if(b&&o.ak>.05&&o.ak<=b[2]+1e-9)maxSlide=Math.max(maxSlide,hyp(o.x-b[0],o.y-b[1]));
  }
  if(firstNew===null&&occupied())firstNew=f;
  if(f<Math.round(hz*.5))firstPositions.push([+(P.x-50).toFixed(9),+(P.y-50).toFixed(9)]);
  if(f===hz-1)earlyHits=blows-first;
  for (const o of mobs)if(!o.dead&&o._sp.in)least=Math.min(least,S.heroBody(o));
  const x=P.x-50,y=P.y-50,D=hyp(x,y);peak=Math.max(peak,D);along=Math.max(along,x*u+y*v);
  if((f+1)%(hz/2)===0)trace.push([round(x),round(y)]);
  if(exit===null&&D>3)exit=round((f+1)/hz);
  if(dirExit===null&&x*u+y*v>3)dirExit=round((f+1)/hz);
  if(expired===null&&D>=S.K.shift)expired=f;
  post={distance:round(D),forward:round(x*u+y*v),attackers:mobs.filter(o=>!o.dead&&o._sp.h===1).length};
 }
 return {seed,input,mvEnd:ends,mvLast:lasts,wind,firstPositions,events,maxSlide,firstNew,earlyHits,dirExit,expired,post,distance:round(d),killed:kill==='kill',canReach,front:A.length,id:m.i,initial:prev,dir:[round(u),round(v)],exit,peak:round(peak),along:round(along),lane:S.stat.lane||0,yield:S.stat.laneYield||0,vent:S.stat.vent||0,cleared,least:round(least),blows:blows-first,trace};
}
const trials=[];
for(let seed=0;seed<+num;seed++){
 const group=process.argv[9].split(',').map(k=>run(seed,k));
 for(const r of group)assert.deepEqual(r.initial,group[0].initial);
 const initial=group[0].initial; for(const r of group){assert(!r.skipped&&r.id===group[0].id);}
 for(const r of group)delete r.initial;
 trials.push({seed,initial,group});
}
console.log(JSON.stringify({N,hz,lane,kill,layout,speed:type.spd,hybrid:3,trials},null,1));
