/* 손맛 온라인 · 전투 공간 점유 엔진 (world/space.js, B-101 시안. 기본 꺼짐. 설계: docs/crowd-space-design.md)
   켜기: ?space=s (S안: 지금 사거리 그대로), ?space=e (E안: 중심 거리 1.4칸까지). 끄면 이 파일의 코드는 불리지 않는다. ?crowd=1 은 지난 안(crowd.js).
   몸 하나가 땅의 자리 하나를 차지한다. 위치는 m.x, m.y 하나뿐이고 그림, 공격, 광역기, 선택이 같은 값을 쓴다.
   우선순위: 1 캐릭터의 걸음은 막지 않는다  2 몬스터는 스스로 남의 자리에 들어가지 않는다  3 때리는 동안 발을 떼지 않는다  4 선 몬스터는 자리를 지킨다
   차례: 접근 -> 자리 맡음 -> 자리 잡음 -> 공격. 자리가 없으면 대기, 빈자리가 나면 가까운 몬스터부터 들어간다.
   능력치, 공격 속도, 피해, 그림은 건드리지 않는다. */
(function(){'use strict';
const C=window.CROWD;if(!C)return;
const Q0=(/[?&]space=([se])\b/.exec(location.search)||[])[1]||'';
const S=window.SPACE={on:!!Q0,mode:Q0||'s'};
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,hyp=Math.hypot,abs=Math.abs;
/* wf: how near one may walk past another (share of the full ground, never changes with numbers); plan: requests worked off per second; cpu: ms per frame for them */
const K=S.K={yk:1.35,wf:.9,wr:1,far:1.4,arm:.9,soft:.35,inn:.5,look:.55,hold:.9,give:.5,life:4,plan:120,cpu:.6,wait:3.4,shift:.35,lane:.35,lw:.95,blow:.28,late:.35,lcap:.25,
  s:{hero:12,fy:.36,near:.97,var:.1},e:{hero:20,fy:.5,near:.94,var:.25}};
const N0=()=>({plan:0,way:0,raster:0,settle:0,unsettle:0,expire:0,yield:0,over:0,loose:0,hero:0,fix:0,forced:{}});
S.stat=N0();S.reset=()=>{S.stat=N0()};S.log=null;/* a function(kind,m) for the overlay */
let G=null,now=0,TG=null,layer=null,ver=1,vac=1,ids=0;const ALL=[],MV=[];
S.init=g=>{G=g;if(S.on)C.on=true/* drawing and choosing by sight come from crowd.js */};S.all=ALL;
/* ---------- sizes ---------- */
const META=window.SPACEMETA||{},FT=new Map();
/* the ground a body takes: a capsule along the way it faces, r: half its width, c: half the length of its middle line. Those on two feet are round (c 0) */
const shp=m=>{let w=FT.get(m.type);if(w==null){const q=META[m.type],e=q&&q[4];w=e?{r:Math.max(7,e[0]/2),c:Math.max(0,(e[1]-e[0])/2)}:{r:Math.max(7,(q?q[0]:C.width(m)*.75)/2),c:0};FT.set(m.type,w)}return w};S.shape=shp;
const foot=m=>shp(m).r*2;S.foot=foot;
/* the picture's whole width when it stands at angle a and faces the hero */
const full=(m,a)=>{const q=META[m.type];return q?q[3][G.dir(a+Math.PI)]:foot(m)*1.2};
S.wide=m=>full(m,Math.atan2(m.y-G.P.y,m.x-G.P.x));
const tall=m=>{const q=META[m.type];return q?q[2]:G.height(m)};
const need=(a,b)=>shp(a).r+shp(b).r;S.need=need;
/* distance on the ground as it looks on screen (px); depth counts K.yk times */
const gap=(ax,ay,bx,by)=>{const u=ax-bx,v=ay-by,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk;return Math.sqrt(X*X+Y*Y)};S.gap=gap;
/* its middle line as a half vector on screen [VX,VY], when it faces along (u,v) on the ground */
let VX=0,VY=0;const vec=(m,u,v)=>{const c=shp(m).c;if(!c){VX=VY=0;return}const X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,l=Math.sqrt(X*X+Y*Y)||1;VX=X/l*c;VY=Y/l*c};
const pt2=(x,y,qx,qy)=>{const l=qx*qx+qy*qy,t=l?Math.max(-1,Math.min(1,(x*qx+y*qy)/l)):0,a=x-qx*t,b=y-qy*t;return a*a+b*b};
/* squared distance between two middle lines: one round 0 with half vector p, one round (X,Y) with half vector q */
function sd2(X,Y,px,py,qx,qy){const a=px||py,b=qx||qy;if(!a&&!b)return X*X+Y*Y;if(!a)return pt2(-X,-Y,qx,qy);if(!b)return pt2(X,Y,px,py);
  const D=px*qy-py*qx;if(D){const e=(X*qy-Y*qx)/D,t=(X*py-Y*px)/D;if(abs(e)<=1&&abs(t)<=1)return 0}
  return Math.min(pt2(X+qx,Y+qy,px,py),pt2(X-qx,Y-qy,px,py),pt2(px-X,py-Y,qx,qy),pt2(-px-X,-py-Y,qx,qy))}
/* how far apart the middle lines are (px): m at (x,y) with half vector p, the other at (ox,oy) with q. Less than need(): the bodies are in one another */
const sep=(x,y,px,py,ox,oy,qx,qy)=>{const u=ox-x,v=oy-y;return Math.sqrt(sd2((u-v)*G.HW,(u+v)*G.HH*K.yk,px,py,qx,qy))};
S.sep=(a,b)=>{const p=a._sp,q=b._sp;return sep(a.x,a.y,p.px,p.py,b.x,b.y,q.px,q.py)};
/* the same for any version of the game (for measuring): there everybody is taken to face the hero */
S.sepAny=(a,b)=>{if(a._sp&&b._sp)return S.sep(a,b);vec(a,G.P.x-a.x,G.P.y-a.y);const x=VX,y=VY;vec(b,G.P.x-b.x,G.P.y-b.y);return sep(a.x,a.y,x,y,b.x,b.y,VX,VY)};
const toHero=m=>{const s=m._sp;vec(m,G.P.x-m.x,G.P.y-m.y);s.px=VX;s.py=VY};
/* a long body turns towards (u,v) only as far as nobody is in the way; false: it keeps its side where it is */
const swing=(m,u,v)=>{const s=m._sp;vec(m,u,v);const x=VX,y=VY;if(x!==s.px||y!==s.py)for(const o of near(m.x,m.y,2.6,NQ)){if(o===m)continue;const q=o._sp,g=sep(m.x,m.y,x,y,o.x,o.y,q.px,q.py);if(g<need(m,o)*WF&&g<S.sep(m,o)-.01)return false}s.px=x;s.py=y;return true};
const turn=(a,b)=>{let e=a-b;while(e>Math.PI)e-=TAU;while(e<-Math.PI)e+=TAU;return e};
/* ---------- distances: the body radius is taken off once, in edge() ---------- */
const cdist=m=>hyp(m.x-G.P.x,m.y-G.P.y),edge=m=>cdist(m)-G.bodyR(m);
const reachS=(m,dx,dy)=>G.stop(dx||.001,dy);/* from the edge, exactly the game's own rule */
/* E: from the centre. The old distance plus the length of arm and weapon, never more than K.far (or the old distance where that is longer) */
const reachE=(m,dx,dy)=>{const b=G.stop(dx||.001,dy)+G.bodyR(m),d=hyp(dx,dy)||.001,X=(dx-dy)*G.HW,Y=(dx+dy)*G.HH,p=hyp(X,Y)/d||1,q=META[m.type],f=q?(q[3][0]+q[3][2]+q[3][4]+q[3][6])/4:foot(m)*1.2;return Math.max(b,Math.min(K.far,b+f*K.arm/p))};
/* farthest centre distance to strike from, at the bearing (dx,dy) */
const reachC=(m,dx,dy)=>m.t.ranged?m.t.ranged+G.bodyR(m):S.mode==='e'?reachE(m,dx,dy):reachS(m,dx,dy)+G.bodyR(m);S.reach=m=>reachC(m,m.x-G.P.x,m.y-G.P.y);
const can=m=>{const P=G.P,dx=m.x-P.x,dy=m.y-P.y;return(m.t.ranged?edge(m)<=m.t.ranged:S.mode==='e'?hyp(dx,dy)<=reachE(m,dx,dy):edge(m)<=reachS(m,dx,dy))&&G.los(m.x,m.y,P.x,P.y)};S.can=can;
/* ---------- state ---------- */
/* h: 0 on its way, 1 stands in its place, 2 waits behind, 3 stands for one blow at a running hero's heels */
const st=m=>m._sp||(m._sp={id:++ids,cr:((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1,on:0,h:0,g:null,k:0,way:null,exp:0,prog:0,pd:9,life:0,lay:0,v:0,hd:0,sd:0,stop:0,bl:0,ask:0,at:0,out:0,lg:null,ht:0,ov:0,idle:0,tw:0,lk:null,fa:0,hx:0,hy:0,wd:0,vc:0,ck:0,yu:0,no:0,nx:0,ny:0,cl:0,mvd:0,rx:0,ry:0,cell:0,since:0,px:0,py:0});
S.state=st;
/* ---------- who is where: ground squares of two tiles ---------- */
const HC=2,HN2=64,HS=Array.from({length:HN2*HN2},()=>[]),hk=(x,y)=>(Math.floor(x/HC)&63)*HN2+(Math.floor(y/HC)&63),USED=[];/* the table is 128 tiles wide and wraps round; all bodies are within 30 tiles of the hero */
function add(m){const k=hk(m.x,m.y),a=HS[k];if(!a.length)USED.push(k);a.push(m);m._sp.cell=k}
function sync(m){const s=m._sp;if(!s||!s.in)return;const k=hk(m.x,m.y);if(k===s.cell)return;const a=HS[s.cell],i=a.indexOf(m);if(i>=0){a[i]=a[a.length-1];a.pop()}add(m)}
function near(x,y,r,out){out.length=0;for(let i=Math.floor((x-r)/HC),I=Math.floor((x+r)/HC);i<=I;i++)for(let j=Math.floor((y-r)/HC),J=Math.floor((y+r)/HC);j<=J;j++){const a=HS[(i&63)*HN2+(j&63)];for(let q=0;q<a.length;q++)out.push(a[q])}return out}
const NB=[],NQ=[],NS=[];
const stands=o=>!o._sp.on||o._sp.h>0;/* whoever is not walking under this engine (idle ones, guards, bosses) counts as standing where it is */
/* ---------- every change of place goes through here ---------- */
const forced=(m,why)=>{const f=S.stat.forced;f[why]=(f[why]||0)+1;if(S.log)S.log(why,m)};
/* a walk of its own: along the ground first (walls), then nobody's ground may be entered. false: it stays where it was */
let WF=K.wf;/* while they run after the hero they keep the full ground between them, so that they can stand at once where it stops */
const AIR=[];/* those in the middle of a leap: nobody walks to where they are coming down */
function walk(m,dx,dy){const s=m._sp,x=m.x,y=m.y,Q=near(x,y,2.6,NQ);const n=Math.max(1,Math.ceil(hyp(dx,dy)/.08));
  for(let i=0;i<n;i++){const ox=m.x,oy=m.y;G.move(m,dx/n,dy/n);for(const o of Q){if(o===m)continue;const q=o._sp,g=sep(m.x,m.y,s.px,s.py,o.x,o.y,q.px,q.py);if(g<need(m,o)*WF-.05){const h=sep(ox,oy,s.px,s.py,o.x,o.y,q.px,q.py);if(!(g<h-1e-9||h<1&&gap(m.x,m.y,o.x,o.y)<gap(ox,oy,o.x,o.y)))continue;m.x=ox;m.y=oy;sync(m);return i>0}}
    for(const o of AIR){const g=o._sp.g;if(o!==m&&g&&gap(m.x,m.y,g[0],g[1])<need(m,o)*WF&&gap(m.x,m.y,g[0],g[1])<gap(ox,oy,g[0],g[1])){m.x=ox;m.y=oy;sync(m);return i>0}}}
  sync(m);return m.x!==x||m.y!==y}
/* the game's own movers. Roaming and going home look for a way round */
S.move=(m,dx,dy,why)=>{const s=m._sp;if(!s||!s.in){G.move(m,dx,dy);return}
  if((why==='roam'||why==='home')&&!m.t.boss){if(walk(m,dx,dy))return;const L=hyp(dx,dy),a=Math.atan2(dy,dx);for(const e of s.cr<.5?[.7,-.7,1.4,-1.4]:[-.7,.7,-1.4,1.4])if(walk(m,cos(a+e)*L,sin(a+e)*L))return;return}
  /* a rush and a blow that throws back: bodies stop them as a wall does (the game ends a rush that does not get on). A boss goes its old way and the others make room */
  if(m.t.boss)G.move(m,dx,dy);else walk(m,dx,dy);sync(m);if(!s.fc)forced(m,why);s.fc=2;free_(m)};
/* a leap comes down on free ground next to its mark, not on top of anybody. The mark, its circle and its damage stay as they are */
S.land=(m,a)=>{if(a.lx==null){a.lx=a.tx;a.ly=a.ty;const s=m._sp;if(s&&s.in&&!m.t.boss){let b=1e9;for(let r=0;r<=3.6&&r<b;r+=.2)for(let i=0,n=r?12:1;i<n;i++){const e=s.cr*6+i*.5236,x=a.tx+cos(e)*r,y=a.ty+sin(e)*r,c=r+hyp(x-m.x,y-m.y)*.2;if(c<b&&clear(m,x,y,1)&&open(m,x,y)&&G.free(x,y)&&G.los(x,y,a.tx,a.ty)&&!near(x,y,2.6,NQ).some(o=>o!==m&&gap(x,y,o.x,o.y)<need(m,o)*K.wf)){b=c;a.lx=x;a.ly=y}}if(b===1e9){a.lx=m.x;a.ly=m.y}else reserve(m,a.lx,a.ly,1)/* kept for it while it is in the air */}}return a};
/* set down by something else: respawn, stairs, a jump, the rescue out of a wall */
S.put=(m,why)=>{const s=m._sp;if(!s)return;forced(m,why);if(why==='fix')S.stat.fix++;if(why==='spawn'||why==='layer')s.life++;wipe(m);sync(m)};
/* ---------- places ---------- */
const mk=()=>K[S.mode];
/* the hero's ground. In front it keeps so far off that the hero's trunk stays in sight */
const front=(m,M)=>{const h=tall(m);return h>60?h-18:h*M.fy};/* px on screen: one much taller than the hero stays far enough down for the hero's upper body to be seen over its head */
function clear(m,x,y,f){const P=G.P,M=mk(),w=foot(m);vec(m,P.x-x,P.y-y);if(sep(x,y,VX,VY,P.x,P.y,0,0)<(w+M.hero)*.5*f)return false;const u=x-P.x,v=y-P.y,X=abs(u-v)*G.HW,Y=(u+v)*G.HH;return!(Y>0&&X<w*.5+5&&Y<front(m,M)*f)}
/* nobody stands here and nobody has it reserved. In place() one that is much nearer (K.give) may take a reservation over: the other loses it in the same moment (reserve), so a place never has two owners */
function open(m,x,y,f){f=f||1;vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY;for(const o of near(x,y,2.6,NB))if(o!==m&&stands(o)&&sep(x,y,px,py,o.x,o.y,o._sp.px,o._sp.py)<need(m,o)*f-.01)return false;
  for(const o of MV){const g=o._sp.g;if(o!==m&&g&&!o._sp.h&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)*f-.01)return false}return true}
let rel=0;/* counts every place given back */const FULL=new Map();/* kind of monster -> [rel, hero x, y] when there was no room at the front for it: until something is given back or the hero moves there is no use in looking again */
const free_=m=>{const s=m._sp;if(s.h||s.g)rel++;if(s.h===1)vac++;if(s.h||s.g)ver++;s.h=0;s.g=null;s.way=null;s.out=0};
const wipe=m=>{const s=m._sp;free_(m);s.no=0;s.stop=0;s.bl=0;s.yu=0;s.cl=0;s.v=0};
function reserve(m,x,y,k){const s=m._sp;vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY,z=s.lg;/* the same place again is no progress */const same=z&&s.lay===layer&&hyp(z[0]-x,z[1]-y)<.12&&now-s.prog<K.hold*.8;for(const o of MV){const g=o._sp.g;if(o!==m&&g&&!o._sp.h&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)-.01){free_(o);S.stat.over++;ask(o)}}s.g=[x,y,px,py];s.lg=s.g;s.k=k;if(!same){s.exp=now+K.life;s.prog=now;s.pd=99}s.lay=layer;s.hx=G.P.x;s.hy=G.P.y;s.vc=vac;s.at=now;ver++}
const lim=(m,x,y)=>{const P=G.P,r=reachC(m,x-P.x,y-P.y);return S.mode==='e'&&m===TG&&!m.t.ranged?Math.min(r*.985,Math.max(.75,G.swing(m)+G.bodyR(m)-.06)):r*.985};
const no=(m,x,y)=>{const s=m._sp;return s.no>now&&hyp(G.P.x+s.nx-x,G.P.y+s.ny-y)<.5};
/* candidate places in reused rows [cost,x,y] */
const CD=[];let cn=0;const cand=(w,x,y)=>{let r=CD[cn];if(!r)r=CD[cn]=[0,0,0];r[0]=w;r[1]=x;r[2]=y;cn++};
const SX=new Float64Array(400),SY=new Float64Array(400),SN=new Float64Array(400),SP=new Float64Array(400),SQ=new Float64Array(400),SO=[],BX=[],BY=[],BR=[],BP=[],BQ=[];
/* k 1: where it can strike from; 2: behind the others. Candidates: straight ahead, touching one body, fitting between two. No angles round the hero are ever listed */
const ONE=[1,-1];
function place(m,k){const P=G.P,s=m._sp,M=mk(),HW=G.HW,FY=G.HH*K.yk,dx=m.x-P.x,dy=m.y-P.y,d=hyp(dx,dy)||.01,a0=Math.atan2(dy,dx),cm=shp(m).c,sl=(k===2?1.08:s.h===2?1:1+.06*s.cr)*1.003/* who has waited fits into the narrowest gap */,rg=!!m.t.ranged,R=reachC(m,dx,dy),far=k===1?Math.max(R,K.far)+(rg?0:.3):K.wait+7,fn=k===2?1.05:1;cn=0;let bn=0,sn=0;
  /* is there room among those that stand and the places taken */
  const room=(x,y)=>{const X=(x-y)*HW,Y=(x+y)*FY;vec(m,P.x-x,P.y-y);const px=VX,py=VY;let ok=true,dg=-1;for(let i=0;i<sn;i++){const a=SX[i]-X,e=SY[i]-Y,n=SN[i]*fn-.01;if((a*a+e*e<n*n)||(cm||SP[i]||SQ[i])&&sd2(a,e,px,py,SP[i],SQ[i])<n*n){const o=SO[i]._sp;if(o.on&&!o.h&&(k<o.k||k===o.k&&(dg<0?dg=hyp(x-m.x,y-m.y)+K.give:dg)<hyp(o.g[0]-SO[i].x,o.g[1]-SO[i].y)))continue;ok=false;break}}return ok};
  const add1=(x,y)=>{const u=x-P.x,v=y-P.y,q=hyp(u,v);if(q>far||!room(x,y))return;cand(k===2?hyp(x-m.x,y-m.y)+q*1.1:abs(turn(Math.atan2(v,u),a0))*Math.min(d,q+.7)+abs(d-q)*.8+(rg?0:q*K.inn),x,y)};
  if(!rg||k===2){BX[0]=P.x;BY[0]=P.y;BR[0]=(foot(m)+M.hero)*.5*(1.01+.12*s.cr);BP[0]=BQ[0]=0;bn=1}
  /* the ground that is taken: whoever stands, and every reservation it may not take over (see open) */
  const bf=k===1&&!rg?far+1:k===2?3.2:3;
  for(const o of ALL){if(o===m)continue;const q=o._sp;const g=q.on&&!q.h?q.g:null;if(q.air&&!g)continue;if(q.on&&!q.h&&!g)continue;const x=g?g[0]:o.x,y=g?g[1]:o.y,n=need(m,o);
    if(hyp(x-P.x,y-P.y)<far+2.6){SP[sn]=g?g[2]:q.px;SQ[sn]=g?g[3]:q.py;SX[sn]=(x-y)*HW;SY[sn]=(x+y)*FY;SN[sn]=n;SO[sn]=o;sn++}
    const h=hyp(x-P.x,y-P.y);if((k===1&&!rg?h:hyp(x-m.x,y-m.y))<bf||k===2&&h<R+.6){BX[bn]=x;BY[bn]=y;BR[bn]=n*sl;BP[bn]=g?g[2]:q.px;BQ[bn]=g?g[3]:q.py;bn++}}
  /* how far out body i is touched in the direction (ex,ey): its own half length and m's (which faces the hero there) count as far as they lie that way */
  const rad=(i,ex,ey)=>{let q=BR[i]+abs(BP[i]*ex+BQ[i]*ey);if(cm){const X=(P.x-BX[i]-P.y+BY[i])*HW-ex*q,Y=(P.x-BX[i]+P.y-BY[i])*FY-ey*q,l=Math.sqrt(X*X+Y*Y)||1;q+=cm*abs(X*ex+Y*ey)/l}return q};
  if(k===1){for(const q of rg?[Math.min(d,R*(.82+.14*s.cr)),R*.98]:[R*(M.near-M.var*s.cr),R*.98])add1(P.x+dx/d*q,P.y+dy/d*q)}
  else for(let q=R+.25;q<d;q+=.45)add1(P.x+dx/d*q,P.y+dy/d*q);/* behind the others, but no further off than it must */
  add1(m.x,m.y);
  const w1=(X,Y,i)=>add1(BX[i]+(X/HW+Y/FY)/2,BY[i]+(Y/FY-X/HW)/2);
  for(let i=0;i<bn;i++){const u=m.x-BX[i],v=m.y-BY[i],t=Math.atan2((u+v)*FY,(u-v)*HW),q=k===2?3:7;for(let e=0;e<q;e++){const a=t+(e&1?1:-1)*((e+1)>>1)*(k===2?.7:.5),ex=cos(a),ey=sin(a),r=rad(i,ex,ey);w1(ex*r,ey*r,i)}}
  if(!rg&&k===1)for(let i=0;i<bn;i++)for(let j=0;j<i;j++){const u=BX[j]-BX[i],v=BY[j]-BY[i],X=(u-v)*HW,Y=(u+v)*FY,L2=X*X+Y*Y,li=abs(BP[i])+abs(BQ[i])+cm,lj=abs(BP[j])+abs(BQ[j])+cm,q=BR[i]+BR[j]+li+lj;if(L2<1||L2>q*q)continue;const L=Math.sqrt(L2);
    for(const e of ONE){let a=BR[i]+li*.5,b=BR[j]+lj*.5,x=0,y=0,ok=false;/* the radii depend on the direction: once more with those of the first answer */
      for(let n=li+lj?3:1;n--;){const p=(L2+a*a-b*b)/(2*L),h2=a*a-p*p;ok=h2>=0;if(!ok)break;const h=Math.sqrt(h2)*e;x=(X*p-Y*h)/L;y=(Y*p+X*h)/L;if(n){a=rad(i,x/a,y/a);b=rad(j,(x-X)/b,(y-Y)/b)}}
      if(ok)w1(x,y,i)}}
  /* cheapest first; a place where arms and weapons would cover a neighbour costs a little more */
  let b=null,bc=1e9;for(;;){let bi=-1,bw=bc;for(let i=0;i<cn;i++)if(CD[i][0]<bw){bw=CD[i][0];bi=i}if(bi<0)break;const x=CD[bi][1],y=CD[bi][2];CD[bi][0]=1e9;
    if(!clear(m,x,y,1)||k===1&&(hyp(x-P.x,y-P.y)>lim(m,x,y)||no(m,x,y))||!G.free(x,y)||!G.los(x,y,P.x,P.y))continue;
    let c=bw;if(k===1&&!rg){const X=(x-y)*HW,Y=(x+y)*FY,fa=full(m,Math.atan2(y-P.y,x-P.x));for(let i=0;i<sn;i++){const o=SO[i];if(!stands(o))continue;const a=SX[i]-X,e=SY[i]-Y,g2=a*a+e*e;if(g2>8000)continue;const n=SN[i],w=(fa+full(o,Math.atan2(o.y-P.y,o.x-P.x)))*.5,g=Math.sqrt(g2);if(g<w&&w>n)c+=K.soft*(w-g)/(w-n)}}
    if(c<bc){bc=c;b=[x,y]}}
  return b}
/* a spot within a short step where it has its full ground */
function beside(m,R){for(let r=.08;r<=R;r+=.08)for(let i=0;i<10;i++){const a=m._sp.cr*6+i*.628,x=m.x+cos(a)*r,y=m.y+sin(a)*r;if(clear(m,x,y,1)&&open(m,x,y)&&G.free(x,y)&&G.los(x,y,G.P.x,G.P.y)&&straight(m,x,y))return[x,y]}return null}
/* ---------- the way there ---------- */
/* one map of shut squares per body size (small, middle, large), shared by all and made anew only when someone has settled or left */
const CS=.4,GN=48,SZ=[24,34,64],RS=SZ.map(()=>({ver:-1,x:0,y:0,a:new Uint8Array(GN*GN)})),TER=new Map();let terT=0;
const ground=(i,j)=>{const k=i*65536+j;let v=TER.get(k);if(v==null){v=G.free((i+.5)*CS,(j+.5)*CS)?1:0;TER.set(k,v)}return v};
const cls=m=>{const w=foot(m)+shp(m).c*.6;return w<=SZ[0]?0:w<=SZ[1]?1:2};
function raster(c){const r=RS[c],P=G.P,X=Math.floor(P.x/CS)-GN/2,Y=Math.floor(P.y/CS)-GN/2;if(r.ver===ver&&r.x===X&&r.y===Y)return r;S.stat.raster++;r.ver=ver;r.x=X;r.y=Y;const A=r.a;A.fill(0);
  for(const o of ALL){if(o._sp.air||!stands(o))continue;const q=o._sp,n=(SZ[c]+foot(o))*.5*K.wf*.96,R=Math.ceil((n+shp(o).c)/22/CS*.75)+1,ci=Math.floor(o.x/CS)-X,cj=Math.floor(o.y/CS)-Y;for(let j=Math.max(0,cj-R);j<=Math.min(GN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(GN-1,ci+R);i++)if(sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)<n)A[j*GN+i]=1}
  {const ci=Math.floor(P.x/CS)-X,cj=Math.floor(P.y/CS)-Y;for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++)if(hyp((i+X+.5)*CS-P.x,(j+Y+.5)*CS-P.y)<.55)A[j*GN+i]=1}return r}
const QD=new Float32Array(GN*GN),QP=new Int16Array(GN*GN),QS=new Int32Array(GN*GN),QC=new Int32Array(GN*GN),HK=new Float32Array(8192),HI=new Int16Array(8192);let HN=0,stamp=0;
const D8=[1,0,1,-1,0,1,0,1,1,0,-1,1,1,1,1.42,-1,-1,1.42,1,-1,1.42,-1,1,1.42];
function hpush(d,k){if(HN>8190)return;let i=HN++;while(i){const p=(i-1)>>1;if(HK[p]<=d)break;HK[i]=HK[p];HI[i]=HI[p];i=p}HK[i]=d;HI[i]=k}
function hpop(){const r=HI[0],d=HK[--HN],k=HI[HN];let i=0;for(;;){let c=i*2+1;if(c>=HN)break;if(c+1<HN&&HK[c+1]<HK[c])c++;if(HK[c]>=d)break;HK[i]=HK[c];HI[i]=HI[c];i=c}HK[i]=d;HI[i]=k;return r}
/* first body met on a straight walk along (cx,cy) for L tiles, 1: none. only: those that stand */
/* what the lengths of two bodies add when one walks towards the other */
const along=(m,o,X,Y)=>{const c=shp(m).c,q=o._sp;if(!c&&!q.px&&!q.py)return 0;return(c*.7+abs(q.px*X+q.py*Y)/(Math.sqrt(X*X+Y*Y)||1))*.85};
function hit(m,cx,cy,L,Q,only){const X=(cx-cy)*G.HW,Y=(cx+cy)*G.HH*K.yk,v2=X*X+Y*Y;let b=1;for(const o of Q){if(o===m||only&&!stands(o))continue;const u=o.x-m.x,v=o.y-m.y,ox=(u-v)*G.HW,oy=(u+v)*G.HH*K.yk,n=need(m,o)*WF+along(m,o,ox,oy),t=(ox*X+oy*Y)/v2;if(t<=0)continue;const g2=ox*ox+oy*oy,c2=g2-t*t*v2;if(c2>=n*n)continue;if(g2<n*n)return 0;const e=(t-Math.sqrt((n*n-c2)/v2))/L;if(e<b)b=Math.max(0,e)}return b}
const straight=(m,x,y)=>{const u=x-m.x,v=y-m.y,L=hyp(u,v);if(L<.05)return true;const P=G.P,t=((P.x-m.x)*u+(P.y-m.y)*v)/(L*L);if(t>0&&t<1&&hyp(m.x+u*t-P.x,m.y+v*t-P.y)<.5&&hyp(x-P.x,y-P.y)>.4)return false;return hit(m,u/L,v/L,L,near(m.x+u/2,m.y+v/2,L/2+1.6,NS),true)>=1&&G.los(m.x,m.y,x,y)};
/* false: there is no way at all */
function way(m,g){const s=m._sp;s.way=null;if(straight(m,g[0],g[1]))return true;S.stat.way++;const r=raster(cls(m)),A=r.a,sx=Math.floor(m.x/CS)-r.x,sy=Math.floor(m.y/CS)-r.y,ex=Math.floor(g[0]/CS)-r.x,ey=Math.floor(g[1]/CS)-r.y;if(sx<0||sy<0||ex<0||ey<0||sx>=GN||sy>=GN||ex>=GN||ey>=GN)return true;
  stamp++;HN=0;const s0=sy*GN+sx,H=(i,j)=>{const a=abs(i-ex),b=abs(j-ey);return Math.max(a,b)+.42*Math.min(a,b)};QD[s0]=0;QS[s0]=stamp;QP[s0]=-1;hpush(H(sx,sy),s0);let e=-1,n=0;
  while(HN){const k=hpop();if(QC[k]===stamp)continue;QC[k]=stamp;const i=k%GN,j=(k/GN)|0;if(abs(i-ex)<=1&&abs(j-ey)<=1){e=k;break}if(++n>900)return false;
    for(let q=0;q<24;q+=3){const p=i+D8[q],w=j+D8[q+1];if(p<0||w<0||p>=GN||w>=GN)continue;const t=w*GN+p;if(QC[t]===stamp||A[t]&&abs(p-sx)+abs(w-sy)>1||!ground(p+r.x,w+r.y))continue;const nd=QD[k]+D8[q+2];if(QS[t]!==stamp||nd<QD[t]){QS[t]=stamp;QD[t]=nd;QP[t]=k;hpush(nd+H(p,w),t)}}}
  if(e<0)return false;const L=[g];for(let k=e;k>=0&&k!==s0;k=QP[k])L.push([(k%GN+r.x+.5)*CS,(((k/GN)|0)+r.y+.5)*CS]);L.reverse();s.way=L;return true}
/* ---------- requests: worked off by time, not by frames, so every device decides equally fast ---------- */
const RQ=[];let tok=0;
const ask=m=>{const s=m._sp;if(!s.ask){s.ask=1;s.at=now;RQ.push(m)}};
const fkey=m=>m.type+(Math.floor((Math.atan2(m.y-G.P.y,m.x-G.P.x)+TAU)/.7854)&7);/* those of a kind that come from the same side */
const nope=m=>{const q=!m.t.ranged&&m!==TG&&FULL.get(fkey(m));return q&&now<q[3]&&q[0]===rel&&q[1]===G.P.x&&q[2]===G.P.y};
function plan(m){const s=m._sp,P=G.P;S.stat.plan++;if(m.dead||!s.on||s.h===1||s.h===3)return;const old=s.g;s.g=null;const d=cdist(m);
  if(d<reachC(m,m.x-P.x,m.y-P.y)+5&&HV[2]<=.12&&!nope(m)){for(let i=0;i<2;i++){const g=place(m,1);if(!g){if(!i&&s.no<=now&&!m.t.ranged&&m!==TG)FULL.set(fkey(m),[rel,P.x,P.y,now+.8]);break}const w0=s.h;if(way(m,g)){if(s.h===2)leave(m);reserve(m,g[0],g[1],1);return}s.h=w0;s.no=now+2;s.nx=g[0]-P.x;s.ny=g[1]-P.y}}
  if(s.h===2){s.way=null;const g=d>s.wd+.45||d>reachC(m,m.x-P.x,m.y-P.y)+1.1?place(m,2):null;s.vc=vac;if(g&&hyp(g[0]-P.x,g[1]-P.y)<d-.45&&way(m,g)){leave(m);reserve(m,g[0],g[1],2)}return}
  if(old&&s.k===2&&hyp(P.x-s.hx,P.y-s.hy)<K.shift&&open(m,old[0],old[1])){s.g=old;s.vc=vac;return}
  const g=place(m,2);if(g&&way(m,g))reserve(m,g[0],g[1],2);else{s.way=null;ver++}}
function work(dt){tok=Math.min(8,tok+dt*K.plan);if(!RQ.length)return;const t0=performance.now();let n=0;
  while(RQ.length&&tok>=1){let b=0,bv=1e9;for(let i=0;i<RQ.length;i++){const m=RQ[i],s=m._sp,v=(m===TG?-9:0)+Math.floor(cdist(m)/.5)-Math.floor((now-s.at)/.2)-Math.min(3,(now-s.since)*.2)+s.id*1e-5;if(v<bv){bv=v;b=i}}
    const m=RQ[b];RQ[b]=RQ[RQ.length-1];RQ.pop();m._sp.ask=0;tok--;plan(m);if(++n>=1&&performance.now()-t0>K.cpu)break}}
/* ---------- walking ---------- */
const OFF=[0,.3,-.3,.6,-.6,.95,-.95,1.3,-1.3,1.7,-1.7,2.1,-2.1];
const TX=new Float64Array(400),TY=new Float64Array(400),TN=new Float64Array(400),TG2=new Float64Array(400);
function step(m,tx,ty,dt){const P=G.P,s=m._sp,ex=tx-m.x,ey=ty-m.y,D=hyp(ex,ey);if(D<.004)return true;if(s.stop>now){s.v=0;return false}
  const a0=Math.atan2(ey,ex),L=Math.min(K.look,D),hd=s.v>.05?s.hd:a0,h0=cdist(m);let ba=null,bc=-9;/* whoever is close enough to matter, seen from here */
  let qn=0;for(const o of near(m.x,m.y,2.6,NS)){if(o===m)continue;const u=o.x-m.x,v=o.y-m.y,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,n=need(m,o)*WF+along(m,o,X,Y),g2=X*X+Y*Y;if(g2<(n+47*L)*(n+47*L)){TX[qn]=X;TY[qn]=Y;TN[qn]=n*n;TG2[qn]=g2;qn++}}
 
  for(const o of OFF){const a=a0+o,cost=abs(o)*.55+abs(turn(a,hd))*.3+(s.sd&&o*s.sd<0?.35:0);if(1.1-cost<=bc)continue;const cx=cos(a),cy=sin(a);const h=hyp(m.x+cx*L-P.x,m.y+cy*L-P.y);if(h<.45&&h<h0)continue;
    let f=1;if(qn){const X=(cx-cy)*G.HW,Y=(cx+cy)*G.HH*K.yk,v2=X*X+Y*Y;for(let i=0;i<qn;i++){const t=(TX[i]*X+TY[i]*Y)/v2;if(t<=0)continue;const c2=TG2[i]-t*t*v2;if(c2>=TN[i])continue;if(TG2[i]<TN[i]){f=0;break}const e=(t-Math.sqrt((TN[i]-c2)/v2))/L;if(e<f)f=Math.max(0,e)}}if(f<.2)continue;const c=f*1.1-cost;if(c>bc&&G.free(m.x+cx*Math.min(.14,D),m.y+cy*Math.min(.14,D))){bc=c;ba=a}}
  /* the last steps into a gap between long bodies: the look ahead takes them for wider than they are, the step itself (walk) measures exactly */
  let tight=false;if(ba==null&&D<.7){ba=a0;tight=true}
  if(ba==null){s.v=0;s.stop=now+.2+.1*s.cr;return false}
  const o=turn(ba,a0);s.sd=abs(o)>.2?Math.sign(o):0;const e=turn(ba,hd),w=10*dt;s.hd=abs(e)<=w?ba:hd+Math.sign(e)*w;s.v=Math.min(1,s.v+dt/.12);
  if(shp(m).c)swing(m,cos(s.hd),sin(s.hd));const l=Math.min(G.speed(m)*s.v*(abs(e)>1?.35:1)*dt,D);if(walk(m,cos(s.hd)*l,sin(s.hd)*l)){s.mvd=1;return true}
  s.v*=.5;s.hd=ba;return!tight}
/* ---------- one moment of a chasing monster ---------- */
const HV=[0,0,0,1,0];/* the hero: place before, how long it has been running, its course */
const late=m=>{if(m.t.ranged)return;const w=(edge(m)-reachS(m,m.x-G.P.x,m.y-G.P.y))/G.speed(m);if(w>0)m.cd=Math.max(m.cd,Math.min(w*K.late,K.lcap))};/* E: no blow sooner than before */
function settle(m,h){const s=m._sp;s.h=h;s.ht=now;s.hx=G.P.x;s.hy=G.P.y;s.g=null;s.way=null;s.v=0;s.sd=0;s.bl=0;s.out=0;s.wd=cdist(m);s.vc=vac;s.ck=now+.3+s.cr*.4;if(h===1)s.since=now;m.stuck=0;m.path=null;s.tw=0;s.lk=null;s.fa=Math.atan2(G.P.y-m.y,G.P.x-m.x);if(h===1)toHero(m);else if(!swing(m,G.P.x-m.x,G.P.y-m.y))s.lk=s.hd;ver++;S.stat.settle++}
function leave(m){S.stat.unsettle++;free_(m)}
function lane(m,dx,dy,t){const s=m._sp,c=dx*-HV[4]+dy*HV[3],w=K.lane+K.lw*s.cr,k=Math.max(-w,Math.min(w,c)),x=-dx-HV[4]*k,y=-dy+HV[3]*k,l=hyp(x,y);if(l>.3&&(x*-dx+y*-dy)>0){t[0]=x/l;t[1]=y/l}}
/* what its place has become: 1 another stands in it (thrown there), 2 the hero has walked into it */
function over(m){const s=m._sp;for(const o of near(m.x,m.y,2.4,NB))if(o!==m&&!o._sp.air&&(!o._sp.on||o._sp.h&&(o._sp.ht<s.ht||o._sp.ht===s.ht&&o._sp.id<s.id))&&S.sep(m,o)<need(m,o)*.985)return 1;return clear(m,m.x,m.y,.75)?0:2}
const full1=m=>open(m,m.x,m.y)&&clear(m,m.x,m.y,.98);
/* its ground is no longer its own alone (someone turned, was thrown there, or it stopped too close): one or two small steps to where there is room */
function aside1(m,k){const b=beside(m,1);if(m._sp.h)leave(m);else free_(m);if(!b)return ask(m),false;reserve(m,b[0],b[1],hyp(b[0]-G.P.x,b[1]-G.P.y)<=lim(m,b[0],b[1])?1:2);return true}
const T=[0,0];
/* 0: it stands where it can strike now. 2: it walks or waits, done here */
S.go=(m,dt)=>{const P=G.P,s=st(m),dx=m.x-P.x,dy=m.y-P.y,d=hyp(dx,dy);if(!s.on){s.on=1;s.since=now;MV.push(m)}s.mvd=0;s.fc=0;
  const run=HV[2]>.12&&!m.t.ranged,R=reachC(m,dx,dy);
  if(s.yu>now&&d<R+1.2){s.v=0;return s.h===1&&can(m)?0:s.h?2:idle(m,dt,true)}
  if(s.h===3){if(m.ak>K.blow)return 2;s.h=0;ver++;if(!run&&can(m)&&full1(m)){settle(m,1);return 0}}
  if(s.h===1){if(can(m)){s.out=0;if(m.ak>0||now<s.ck)return 0;s.ck=now+.35;const o=over(m);if(o){if(o===2){S.stat.hero++;if(S.log)S.log('hero',m)}if(o===1){aside1(m,1);return 2}if(place(m,1))leave(m);else return 0;return 2}return 0}
    if(m.ak>K.blow)return 2;s.out+=dt;if(s.out<(run?.02:.05)+.12*s.cr)return 2;leave(m)}
  else if(s.h===2){if(now>=s.ov){s.ov=now+.3+s.cr*.1;const o=run?0:over(m);if(o===1||o===2&&tall(m)>60){aside1(m,2);return 2}}const c=can(m);if(c&&!run&&d<=lim(m,m.x,m.y)&&full1(m)){settle(m,1);return 0}
    if(d<=s.wd+.5||hyp(P.x-s.hx,P.y-s.hy)<K.shift&&d<R+K.wait){if(s.ask)return 2;if(s.vc!==vac){/* a place has come free: the nearest go first, each a moment after the other */s.vc=vac;s.ck=now+.08+s.cr*.2+Math.max(0,d-R)*.25;return 2}if(now>=s.ck){s.ck=now+.6+s.cr*.5;ask(m)}return 2}
    leave(m)}
  m.ak=0;/* on its way it is no longer in the pose of its last blow */
  if(run){if(can(m)&&!(m.cd>0)&&open(m,m.x,m.y,.92)&&(!shp(m).c||swing(m,-dx,-dy))){free_(m);s.h=3;s.v=0;ver++;return 0}const q=d-R;if(q<-.05)s.cl=1;else if(q>.25)s.cl=0;if(s.cl){s.v=0;if(s.g)free_(m);return 2}}else s.cl=0;
  if(run||d>=R+3.2||!G.los(m.x,m.y,P.x,P.y)){/* far, or round a corner: the game's own way finding gives the course, the step is ours */const x=m.x,y=m.y;if(s.g)free_(m);G.chase(m,dt);const ux=m.x-x,uy=m.y-y,u=hyp(ux,uy);if(u>.4){sync(m);return 2}/* lifted out of a wall by the game's rescue */m.x=x;m.y=y;
    T[0]=u>1e-5?ux/u:-dx/d;T[1]=u>1e-5?uy/u:-dy/d;if(run&&m!==TG&&d<7&&u>1e-5&&T[0]*-dx/d+T[1]*-dy/d>.95)lane(m,dx,dy,T);step(m,x+T[0],y+T[1],dt);return 2}
  const g=s.g;
  if(!g){ask(m);/* until its turn comes it goes on towards the hero, but not into the crowd */if(d>R+.9)step(m,m.x-dx/d,m.y-dy/d,dt);else s.v=0;return idle(m,dt,d<R+K.wait)}
  if(s.lay!==layer||now>s.exp&&now-s.prog>.5||hyp(P.x-s.hx,P.y-s.hy)>K.shift||s.k===1&&hyp(g[0]-P.x,g[1]-P.y)>lim(m,g[0],g[1])+.03||s.k===2&&s.vc!==vac&&now-s.at>.4)ask(m);
  const gl=hyp(g[0]-m.x,g[1]-m.y);
  if(gl<.012){/* there. Its full ground is looked at once more before it stands */
    if(!full1(m)){S.stat.loose++;const b=beside(m,.32);if(b){s.g=b;s.way=null;ver++}else{s.no=now+2;s.nx=g[0]-P.x;s.ny=g[1]-P.y;free_(m);ask(m)}return 2}
    if(shp(m).c&&(s.tw+=dt)<.6&&!swing(m,P.x-m.x,P.y-m.y))return 2;/* somebody is just walking past: it turns to the hero when there is room */
    const k=can(m)?1:s.k===1?0:2;if(!k){free_(m);ask(m);return 2}if(k===1)late(m);settle(m,k);return k===1?0:2}
  let rl=gl;if(s.way){let x=m.x,y=m.y;rl=0;for(const q of s.way){rl+=hyp(q[0]-x,q[1]-y);x=q[0];y=q[1]}}if(rl<s.pd-.12){s.pd=rl;s.prog=now;s.exp=now+K.life}
  if(now-s.prog>K.hold){/* no nearer for a while: the place goes back */S.stat.expire++;s.no=now+3;s.nx=g[0]-P.x;s.ny=g[1]-P.y;free_(m);if(full1(m)){const c=can(m);if(c||d<R+K.wait){settle(m,c?1:2);if(!c)s.ck=now+.6;return c?0:2}}stay(m);return 2}
  let tx=g[0],ty=g[1];if(s.way){const w=s.way;while(w.length>1&&hyp(w[0][0]-m.x,w[0][1]-m.y)<.25)w.shift();for(let i=Math.min(4,w.length-1);i>0;i--)if(straight(m,w[i][0],w[i][1])){w.splice(0,i);break}tx=w[0][0];ty=w[0][1]}
  if(step(m,tx,ty,dt))s.bl=Math.max(0,s.bl-dt);else{s.bl+=dt;if(s.bl>.5){/* two in each other's way: the one with the longer way left gives in */s.bl=0;let w=null;for(const o of near(m.x,m.y,1.8,NB))if(o!==m&&o._sp.on&&!o._sp.h&&o._sp.g&&S.sep(m,o)<need(m,o)*1.25){w=o;break}
      if(w){const wl=hyp(w._sp.g[0]-w.x,w._sp.g[1]-w.y);if(rl>wl+.05||abs(rl-wl)<=.05&&s.id>w._sp.id){S.stat.yield++;free_(m);if(full1(m)){settle(m,2);s.ck=now+.5}else{const b=beside(m,.8);if(b)reserve(m,b[0],b[1],2)}return 2}}
      else ask(m)}}
  return idle(m,dt,d<R+K.wait)};
/* it stands properly where it is; without its full ground it takes a step aside; shut in on all sides it stays, and those beside it whose ground it touches step away one by one (over) */
function stay(m){const s=m._sp;if(full1(m))settle(m,2);else if(!aside1(m,2)){settle(m,2);s.ht=-1;s.ck=now+1.2}}
/* a walker that has stood still for a moment (nowhere to go, or shut in) stands properly: where it is when it has its full ground there, else a step aside */
function idle(m,dt,close){const s=m._sp;if(s.mvd)s.idle=0;else if((s.idle+=dt)>.35&&close){s.idle=0;stay(m)}return 2}
/* the hero runs through: whoever is in the way takes a step to the freer side, if there is one. The hero is not held up either way */
const FEET=.42;
function aside(m,ux,uy,dt){const P=G.P,s=m._sp,x=m.x-P.x,y=m.y-P.y,a=x*ux+y*uy,c=x*-uy+y*ux;if(a<-.2||a>1.1||abs(c)>=FEET)return;const l=Math.min(FEET-abs(c),Math.max(3,G.speed(m)*1.5)*dt),k0=(c||s.cr-.5)>0?1:-1;
  const a0=m.ak;for(const k of abs(c)<.15?[k0,-k0]:[k0])if(walk(m,-uy*k*l,ux*k*l)){if(s.h||s.g)free_(m);m.ak=0;s.yu=now+.3;s.hd=Math.atan2(ux*k,-uy*k);s.mvd=1;return}m.ak=a0}
let mobs0=[];
S.begin=(mobs,dt)=>{mobs0=mobs;now+=dt;WF=HV[2]>.12?K.wr:K.wf;const P=G.P;TG=G.target();const l=G.layer();if(l!==layer){layer=l;FULL.clear();TER.clear();ver++}if((terT+=dt)>5){terT=0;TER.clear()}
  for(const k of USED)HS[k].length=0;USED.length=0;ALL.length=0;MV.length=0;TURN.length=AIR.length=0;
  for(const m of mobs){const s=m._sp;if(m.pk||m.dead||abs(m.x-P.x)+abs(m.y-P.y)>30){if(s&&s.in){s.in=0;if(s.on){wipe(m);s.on=0}if(m.dead)s.life++}continue}
    const q=s||st(m);q.air=!!(m.act&&m.act.k==='leap'&&m.act.t>=m.act.wind);if(!q.in){q.in=1;q.rx=m.x;q.ry=m.y;toHero(m);ver++}if(shp(m).c){if(q.on&&q.h===2)TURN.push(m);else if(q.on?q.h:m.st==='chase')toHero(m);else if(!q.on&&(m.x!==q.rx||m.y!==q.ry)){vec(m,m.x-q.rx,m.y-q.ry);q.px=VX;q.py=VY}}ALL.push(m);if(!q.air)add(m);else AIR.push(m);
    if(m.st!=='chase'||m.t.boss||m.t.guard){if(q.on){wipe(m);q.on=0}continue}
    if(q.on){if(!q.air&&(m.x!==q.rx||m.y!==q.ry)){if(m.act&&!q.fc)forced(m,m.act.k);q.fc=2;wipe(m)}MV.push(m)}}
  for(let i=RQ.length-1;i>=0;i--)if(!RQ[i]._sp.on||RQ[i].dead){RQ[i]._sp.ask=0;RQ.splice(i,1)}
  /* those who wait turn after the hero where there is room for it; the picture (S.look) shows the side the body really has */
  for(const m of TURN){const s=m._sp,u=P.x-m.x,v=P.y-m.y;s.lk=swing(m,u,v)?null:s.lk??s.fa;if(s.lk==null)s.fa=Math.atan2(v,u)}
  work(dt)};
S.look=m=>{const s=m._sp;return s&&s.on&&s.h===2&&s.lk!=null?s.lk:null};const TURN=[];
S.end=dt=>{const P=G.P,vx=P.x-HV[0],vy=P.y-HV[1],v=hyp(vx,vy);HV[0]=P.x;HV[1]=P.y;if(v>1e-4&&v<1){HV[3]=vx/v;HV[4]=vy/v}HV[2]=v/dt>.8&&v<1&&!P.pend?HV[2]+dt:0;
  if(HV[2]>.1)for(const m of ALL)if(m._sp.on&&!m.act&&!(m.ak>.62)&&m!==TG)aside(m,vx/v,vy/v,dt);
  for(const m of ALL){const s=m._sp;if(s.mvd&&s.on){const e=cos(s.hd)-sin(s.hd);if(abs(e)>.1)m.face=e>=0?1:-1}s.rx=m.x;s.ry=m.y}if(S.frame)S.frame(mobs0,dt)/* ?spacedbg=1 */};
/* off again: no trace is left */
S.dbg={place,way,clear,open,lim,straight,raster,full1};
S.set=mode=>{FULL.clear();S.on=!!mode;if(mode){S.mode=mode;C.on=true}for(const m of ALL)delete m._sp;ALL.length=MV.length=RQ.length=0;for(const k of USED)HS[k].length=0;USED.length=0;ver++;now=0;HV[2]=0};
})();
