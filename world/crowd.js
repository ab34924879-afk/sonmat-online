/* 손맛 온라인 · 여러 몬스터가 한곳에 겹쳐 보이지 않게, 겹쳐도 하나씩 고를 수 있게 (world/crowd.js, 2차 시안. 기본 꺼짐)
   켜기: ?crowd=1. 끄면 예전과 완전히 같음.
   원칙: 몬스터의 실제 위치(m.x, m.y)와 이동, 공격 거리, 때리는 때, 광역 판정은 한 줄도 바꾸지 않는다.
         그래서 켜도 꺼도 전투 결과가 같다. 바뀌는 것은 "그려지는 자리"와 "고르는 자리"뿐이다.
   (1) 자리: 몬스터마다 실제 위치에서 조금 비켜난 자리(m._cx, m._cy 칸)를 정해 그 자리에 그린다. 몸 너비만큼 띄우고, 정해진 줄이나 원은 없다.
       한 번 정한 자리는 겹치지 않는 한 바꾸지 않아 떨리지 않는다. 앞쪽에 자리가 나면 뒤에 있던 몬스터가 다가와 채운다.
       뒤쪽 몬스터는 때릴 때 한 걸음 다가섰다가 돌아간다. 벽 속이나 벽 너머에는 세우지 않고, 자리가 좁으면 간격을 줄인다.
   (2) 보스와 기술을 쓰는 몬스터는 실제 위치에 그대로 그린다(바닥의 공격 범위와 어긋나지 않게).
   (3) 선택: 화면에 실제로 보이는 그림을 기준으로 누른 곳에 가장 많이 보이는 몬스터를 고른다.
   그리는 동안만 위치를 바꿔 끼우고(begin) 끝나면 되돌린다(end). */
(function(){'use strict';
const C=window.CROWD={on:/[?&]crowd=1\b/.test(location.search),rimk:/[?&]rim=1\b/.test(location.search)?1:.85/* 선택 윤곽: 1차 시안의 85% 밝기와 두께. 1차 그대로는 ?rim=1 */};
let G=null,now=0,NEAR=[];
/* G: {P,HW,HH,free,los,stop(dx,dy) melee stopping distance,bodyR(m),height(m),iso,ZM(),vis() monsters drawn last frame,lay(m),fx() lists of short effects,shots(),eshots(),drops()} */
C.init=g=>{G=g};
let REACH=3;/* how far (tiles) a body may be drawn from where it is: grows with the crowd, 2.6 for ten, 4 for forty */
const YK=1.5,HID=.6,COV=.6;const KEEP=.85,TIGHT=[1.15,.95,.78,.62,.48],NA=14,NR=24,STEP=12,FLAT=.66;
const ux=(x,y)=>(x-y)*G.HW,uy=(x,y)=>(x+y)*G.HH*YK;
/* body width on screen (px at zoom 1): from the painted idle cell, which also holds weapon and tail, so a share of it. Big bodies ask for clearly more room than small ones */
const BW=new Map();
function bw(m){let w=BW.get(m.type);if(w)return w;const M=window.MOBART_META&&MOBART_META[m.type],h=G.height(m);
  w=M&&M.idle?M.idle[1]/M.h*h*.7:h*.52;w=Math.max(17,Math.min(h*1.1,88,w));BW.set(m.type,w);return w}
C.width=bw;
const fixed=m=>m.t.boss||m.act||m.jz>0;
/* smallest distance to the hero at which a body may be drawn in that direction */
const near0=(m,dx,dy)=>G.stop(dx,dy)*.96+G.bodyR(m);
function clash(m,x,y,k){const X=ux(x,y),Y=uy(x,y),w=bw(m);for(const o of NEAR){if(o===m)continue;const n=(w+bw(o))*.5*k,a=X-ux(o.x+o._tx,o.y+o._ty),b=Y-uy(o.x+o._tx,o.y+o._ty);if(a*a+b*b<n*n)return true;
    /* a tall body in front must not hide a short one behind it */
    if(Math.abs(a)<n*COV){const v=b/YK,f=v>0?m:o,q=v>0?o:m;if(Math.abs(v)<(G.height(f)-G.height(q)*.5)*k*k)return true}}return false}
function cost(m,x,y,ox,oy){const P=G.P,d=Math.hypot(x-P.x,y-P.y);return Math.max(0,d-near0(m,x-P.x||.01,y-P.y))*.9+Math.hypot(ox,oy)*.45+Math.hypot(x-m.x-m._cx,y-m.y-m._cy)*.35+(HID&&Math.abs(ux(x-P.x,y-P.y))<15&&Math.abs(uy(x-P.x,y-P.y)+24)<20?HID:0)/* right behind the hero nobody could be seen */}
const stand=(m,x,y)=>G.free(x,y,.3,true)&&G.los(x,y,m.x,m.y);
/* the best free place near where the monster really is. better: move only if clearly nearer the hero than now */
function choose(m,better){const P=G.P,hd=Math.hypot(m.x-P.x,m.y-P.y)<8;let b=null,bc=better?cost(m,m.x+m._tx,m.y+m._ty,m._tx,m._ty)-.3:1e9,bt=0;
  for(let t=0;t<(better?1:TIGHT.length)&&!b;t++)for(let r=0;r<NR;r++)for(let k=0;k<(r?NA:1);k++){const a=m._ca+k/NA*6.283+r*.7,X=Math.cos(a)*r*STEP/G.HW,Y=Math.sin(a)*r*STEP*FLAT/G.HH,ox=(X+Y)/2,oy=(Y-X)/2;if(ox*ox+oy*oy>REACH*REACH)continue;const x=m.x+ox,y=m.y+oy;
      if(hd){const dx=x-P.x,dy=y-P.y;if(Math.hypot(dx,dy)<near0(m,dx||.01,dy))continue}
      const c=cost(m,x,y,ox,oy);if(c>=bc||clash(m,x,y,TIGHT[t])||r&&!stand(m,x,y))continue;b=[ox,oy];bc=c;bt=t}
  if(b){m._tx=b[0];m._ty=b[1];m._tk=TIGHT[bt];m._cs=now+.5+m._cr*.5;return true}
  if(!better){m._cs=now+.5}return false}
/* once a frame, before drawing. Uses no game dice and writes nothing the game reads */
function step(dt){now+=dt;const P=G.P;NEAR.length=0;
  for(const m of G.vis()){if(m.t.guard)continue;
    if(m._cx==null){m._cx=m._cy=m._tx=m._ty=0;m._tk=1;m._cs=0;m._cr=((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1;m._ca=m._cr*6.283}
    if(m.dead){m._cw=1;continue}
    if(m._cw){m._cw=0;m._cx=m._cy=m._tx=m._ty=0}
    NEAR.push(m)}
  REACH=2.2+.045*Math.min(40,NEAR.length);let n=5;
  for(const m of NEAR){
    if(m.st!=='chase'||fixed(m)||P.dead){m._tx=m._ty=0;continue}
    const x=m.x+m._tx,y=m.y+m._ty,dx=x-P.x,dy=y-P.y;
    if(now<m._cs||n<=0)continue;
    const bad=clash(m,x,y,KEEP*m._tk)||Math.hypot(dx,dy)<near0(m,dx||.01,dy)*.72||(m._tx||m._ty)&&!stand(m,x,y);
    if(bad){n--;choose(m)}else if(m._tk<1||Math.hypot(dx,dy)>near0(m,dx||.01,dy)+.25){n--;if(!choose(m,true))m._cs=now+.6+m._cr*.6}}
  for(const m of NEAR){let tx=m._tx,ty=m._ty;const fx=fixed(m);
    if(!fx&&m.st==='chase'&&!m.t.ranged){/* the blow: a step in from the back, then back to the place */
      const x=m.x+tx-P.x,y=m.y+ty-P.y,L=Math.hypot(x,y),g=L-near0(m,x||.01,y);if(g>.3&&(m.ak>.4||m.cd<.2&&Math.hypot(m.x-P.x,m.y-P.y)<G.stop(m.x-P.x||.01,m.y-P.y)+G.bodyR(m)+.1)){const q=Math.min(.9,g*.45)/L;tx-=x*q;ty-=y*q}}
    const ex=tx-m._cx,ey=ty-m._cy,L=Math.hypot(ex,ey);if(L<1e-4)continue;
    const v=Math.min(L,Math.min(fx?7:Math.max(1.6,m.t.spd*1.15),L*7+.05)*dt);let nx=m._cx+ex/L*v,ny=m._cy+ey/L*v;
    /* walk round the hero, not through */
    if(!fx){const hx=m.x+nx-P.x,hy=m.y+ny-P.y,h=Math.hypot(hx,hy),q=near0(m,hx||.01,hy)*.85;if(h<q&&h>.01&&m.st==='chase'){const s=Math.min(q-h,v*1.2),t=(hx*(m.y+ty-P.y)-hy*(m.x+tx-P.x)>=0?1:-1)*v*.8;nx+=hx/h*s-hy/h*t;ny+=hy/h*s+hx/h*t}}
    m._cx=nx;m._cy=ny}}
const off=m=>m&&m._cx!=null&&(m._cx||m._cy);
/* where the hero looks while striking: at the monster as it is drawn */
let AIM=null;
function aim(T){const P=G.P;if(T&&!T.dead&&off(T)){const dx=T.x-P.x,dy=T.y-P.y,a=dx-dy,b=(dx+dy)/2;if(Math.hypot(a,b)>.01&&Math.abs(Math.atan2(P.fx*b-P.fy*a,P.fx*a+P.fy*b))<.35){const x=dx+T._cx,y=dy+T._cy;AIM={fx:P.fx,fy:P.fy,x:x-y,y:(x+y)/2}}}
  return AIM&&AIM.fx===P.fx&&AIM.fy===P.fy&&!P.moving?AIM:(AIM=null)}
const SW=[],SQ=[];let HF=null;
/* put the drawn places in for the length of one drawing, and take them out again */
C.begin=function(dt,T){if(!C.on||!G)return;if(SW.length)C.end();step(dt);const P=G.P;
  /* short effects (sparks, bursts) that were just laid exactly on a monster go with its picture */
  const M=new Map(),HI=[],DY=[];for(const m of G.vis())if(off(m)){M.set(m.x+','+m.y,m);if(m.fl>.08)HI.push(m);if(m.dead&&m.die>.5)DY.push(m)}
  for(const A of G.fx())for(let i=A.length-1;i>=0;i--){const e=A[i];if(e._cv)break;e._cv=1;let m=M.get(e.x+','+e.y);if(!m&&A===G.sparks&&HI.length)m=HI.find(h=>Math.abs(h.x-e.x)<.14&&Math.abs(h.y-e.y)<.14);if(m){e.x+=m._cx;e.y+=m._cy}}
  /* loot springs from the body as it is drawn and lands where it always did */
  for(let i=G.drops().length-1;i>=0;i--){const d=G.drops()[i];if(d._cv)break;d._cv=1;let b=null,bd=1.1;for(const m of DY){const q=Math.hypot(m.x-d.x,m.y-d.y);if(q<bd){bd=q;b=m}}if(b){d._cq=[b._cx,b._cy];d._ct=now}}
  for(const q of G.shots())if(q.m&&off(q.m)&&!q.m.dead){const d=Math.hypot(q.m.x-q.x,q.m.y-q.y);if(q._cl==null)q._cl=Math.max(d,.5);const u=1-Math.min(1,d/q._cl);SQ.push([q,q.x,q.y]);q.x+=q.m._cx*u;q.y+=q.m._cy*u}
  for(const q of G.eshots())if(q.m&&q.m._cx!=null){const d=Math.hypot(P.x-q.x,P.y-q.y);if(q._cl==null){q._cl=Math.max(d,.5);q._cq=[q.m._cx,q.m._cy]}const u=q.fx!=null?Math.max(0,1-q.t*3):Math.min(1,d/q._cl);SQ.push([q,q.x,q.y]);q.x+=q._cq[0]*u;q.y+=q._cq[1]*u}
  for(const d of G.drops())if(d._cq){const u=1-(now-d._ct)/.45;if(u<=0){d._cq=null;continue}SQ.push([d,d.x,d.y]);d.x+=d._cq[0]*u*u;d.y+=d._cq[1]*u*u}
  const a=aim(T);if(a){HF=[P.fx,P.fy];P.fx=a.x;P.fy=a.y}
  for(const m of G.vis())if(off(m)){SW.push(m,m.x,m.y,m.face);m.x+=m._cx;m.y+=m._cy;if(m.st==='chase'&&!m.dead)m.face=P.x-m.x-P.y+m.y>=0?1:-1}};
C.end=function(){const P=G.P;for(let i=0;i<SW.length;i+=4){const m=SW[i];m.x=SW[i+1];m.y=SW[i+2];m.face=SW[i+3]}SW.length=0;for(const q of SQ){q[0].x=q[1];q[0].y=q[2]}SQ.length=0;if(HF){P.fx=HF[0];P.fy=HF[1];HF=null}};
/* run a drawing-only call (hit sparks, falling body) with the monster at its drawn place */
C.at=function(m,f){if(!C.on||!off(m)||SW.length)return f();const x=m.x,y=m.y;m.x+=m._cx;m.y+=m._cy;try{return f()}finally{m.x=x;m.y=y}};
let RG=1;C.ring=on=>RG+=((on?.35:1)-RG)*.12;
C.aside=(m,h,q,dt)=>{let w=0;if(h&&q[0]<h[2]&&q[2]>h[0]&&q[1]<h[3]&&q[3]>h[1]){const a=h[2]-q[0]+2,b=h[0]-q[2]-2;w=G.iso(m.x,m.y)[0]>=(h[0]+h[2])/2?a:b;if(Math.abs(w)>46)w=Math.sign(w)*46}const c=m._lpx||0,n=c+(w-c)*Math.min(1,dt*9);return Math.abs(n)<.05&&!w?0:n};
C.gold=()=>C.rimk<1?'#dfb94f':'#ffd45e';
/* the chosen monster: a thin solid gold line round its painted outline (no glow), so it is told apart inside a crowd. The picture itself is not changed */
let RC=null,RK='';
C.rim=function(ctx,A,dx,dy,dw,dh){if(!RC)RC=document.createElement('canvas');const T=ctx.getTransform(),z=dw/A.w,o=1.1*C.rimk*Math.min(3,window.devicePixelRatio||1)/(Math.hypot(T.a,T.b)||1)/z,p=Math.ceil(o)+1,w=A.w+p*2,h=A.h+p*2,k=A.im.src+A.sx+','+A.sy+','+o.toFixed(2)+C.rimk;
  if(k!==RK){/* made once per picture frame, then drawn with a single call */RK=k;RC.width=w;RC.height=h;const g=RC.getContext('2d'),d=o*.7;for(const[x,y]of[[o,0],[-o,0],[0,o],[0,-o],[d,d],[-d,d],[d,-d],[-d,-d]])g.drawImage(A.im,A.sx,A.sy,A.w,A.h,p+x,p+y,A.w,A.h);g.globalCompositeOperation='source-in';g.fillStyle=C.gold();g.fillRect(0,0,w,h)}
  ctx.drawImage(RC,0,0,w,h,dx-p*z,dy-p*z,w*z,h*z)};
/* ---------- choosing by what is seen ---------- */
let K=null,KG=null;const D=26;
/* a finger is wide and people aim at the middle of the part they can see: for each monster take its visible part near the finger,
   and choose the one whose visible middle is closest for its size. A sliver between two big bodies stays choosable this way */
const TG=64,TP=1.4;let TK=null,TX=null;
function pickT(A,sx,sy,z,cur){if(!TK){TK=document.createElement('canvas');TK.width=TK.height=TG;TX=TK.getContext('2d',{willReadFrequently:true})}
  const own=new Uint8Array(TG*TG),k=z/TP;let best=null,bs=1e9;
  for(const[m,X,Y]of A){const a=m._art;if(!a)continue;TX.setTransform(1,0,0,1,0,0);TX.clearRect(0,0,TG,TG);TX.setTransform(k,0,0,k,(X-sx)*k+TG/2,(Y-(m.jz||0)-sy)*k+TG/2);if(a.flip)TX.scale(-1,1);
    TX.drawImage(a.im,a.sx,a.sy,a.w,a.h,-a.fx*a.sc,-a.fy*a.sc,a.w*a.sc,a.h*a.sc);const p=TX.getImageData(0,0,TG,TG).data;let n=0,cx=0,cy=0,nr=1e9;
    for(let i=0;i<TG*TG;i++)if(!own[i]&&p[i*4+3]>90){own[i]=1;const x=i%TG-TG/2+.5,y=(i/TG|0)-TG/2+.5,d=x*x+y*y;n++;cx+=x;cy+=y;if(d<nr)nr=d}
    if(n<6)continue;nr=Math.sqrt(nr)*TP;if(nr>13)continue;const d=Math.hypot(cx/n,cy/n)*TP,s=(d/(Math.sqrt(n)*TP*.1+12)+nr/30)*(m===cur?.85:1);if(s<bs){bs=s;best=m}}
  return best}
/* L: live monsters drawn this frame; (sx,sy) in game px. finger: reach of the pointer in game px. cur: current target.
   Each pixel under the pointer belongs to the monster drawn frontmost there; the one owning the most (centre counts more) wins.
   Nothing painted under it: the nearest body within the old reach */
C.pick=function(L,sx,sy,cur,touch){const z=G.ZM(),R=(touch?46:2.5)/z,A=[];
  for(const m of L){if(m.dead)continue;const[X,Y]=G.iso(m.x+(m._cx||0),m.y+(m._cy||0)),h=G.height(m)+(m.jz||0),w=Math.max(bw(m),h*.8)*1.2;if(sx<X-w-R||sx>X+w+R||sy<Y-h*1.5-R||sy>Y+h*.4+R)continue;A.push([m,X,Y])}
  if(!A.length)return null;A.sort((a,b)=>b[2]-a[2]);
  if(touch){const r=pickT(A,sx,sy,z,cur);if(r)return r}const R0=(touch?14:2.5)/z;
  if(!K){K=document.createElement('canvas');K.width=K.height=D;KG=K.getContext('2d',{willReadFrequently:true})}
  const own=new Uint8Array(D*D),k=D/2/R0;let best=null,bs=0;
  for(const[m,X,Y]of A){const a=m._art;if(!a)continue;KG.setTransform(1,0,0,1,0,0);KG.clearRect(0,0,D,D);KG.setTransform(k,0,0,k,(X-sx)*k+D/2,(Y-(m.jz||0)-sy)*k+D/2);if(a.flip)KG.scale(-1,1);
    KG.drawImage(a.im,a.sx,a.sy,a.w,a.h,-a.fx*a.sc,-a.fy*a.sc,a.w*a.sc,a.h*a.sc);const p=KG.getImageData(0,0,D,D).data;let s=0;
    for(let i=0;i<D*D;i++)if(!own[i]&&p[i*4+3]>70){const r=Math.hypot(i%D-D/2+.5,(i/D|0)-D/2+.5)/(D/2);if(r>=1)continue;own[i]=1;s+=(1-r)*(1-r)}
    s/=G.height(m);/* a small one beside a big one is not drowned by its size */if(m===cur)s*=1.25;if(s>bs){bs=s;best=m}}
  if(best)return best;let bd=1;
  for(const[m,X,Y]of A){const h=G.height(m),d=Math.hypot((sx-X)/Math.max(18,bw(m)*.7),(sy-(Y-h*.5-(m.jz||0)))/Math.max(22,h*.65));if(d<bd){bd=d;best=m}}return best};
})();
