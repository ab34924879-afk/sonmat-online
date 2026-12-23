/* 손맛 온라인 · 여러 몬스터가 한곳에 겹치지 않게, 겹쳐도 하나씩 고를 수 있게 (world/crowd.js, 시안. 기본 꺼짐)
   켜기: ?crowd=1. 끄면 이동·판정·선택이 예전과 완전히 같음.
   (1) 자리: 쫓아온 몬스터마다 주인공 둘레의 빈자리를 하나씩 맡음. 몸 너비만큼 띄우고, 안쪽 줄이 차면 바로 뒷줄에 섬.
       자리는 주인공을 따라 움직이고, 자리에 닿으면 멈춤(밀고 당기는 떨림 없음). 주인공은 몬스터에 막히지 않음.
       벽 때문에 자리가 없으면 간격을 좁히고, 그래도 없으면 예전처럼 곧장 다가옴(좁은 통로에서 갇히지 않게).
   (2) 때리는 거리: 안쪽 줄은 예전 그대로. 뒷줄은 자기 자리에 도착해 서 있을 때만 그 자리에서 때림
       (안 그러면 동시에 때리는 수가 줄어 사냥이 쉬워짐). 공격 속도와 피해량은 건드리지 않음.
   (3) 선택: 화면에 실제로 보이는 그림을 기준으로 누른 곳에 가장 많이 보이는 몬스터를 고름. */
(function(){'use strict';
const C=window.CROWD={on:/[?&]crowd=1\b/.test(location.search)};
let G=null,ENG=new Set(),NEAR=[],NXT=[],now=0,seq=0,fr=0;
const ROWS=[.96,1.52,2.04],TIGHT=[1,.72,.52],NA=36;
/* G: {P,HW,HH,free,los,move,stop(m) reach rule of plain melee, bodyR(m), height(m), iso, ZM(), ctxW} */
C.init=g=>{G=g};
/* ---------- geometry: spacing is measured on the screen, where bodies overlap ---------- */
const ux=(x,y)=>(x-y)*G.HW,uy=(x,y)=>(x+y)*G.HH*1.05;
const wrap=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a};
/* body width on screen (px at zoom 1): from the painted idle cell, which also holds weapon and tail, so a share of it */
const BW=new Map();
function bw(m){let w=BW.get(m.type);if(w)return w;const M=window.MOBART_META&&MOBART_META[m.type],h=G.height(m);
  w=M&&M.idle?M.idle[1]/M.h*h*.68:h*.5;w=Math.max(15,Math.min(h*1.1,64,w));BW.set(m.type,w);return w}
C.width=bw;
/* unit world direction for a screen angle, and the reach (tiles, centre to centre) of a row there */
const cs=new Float64Array(NA),sn=new Float64Array(NA);for(let k=0;k<NA;k++){cs[k]=Math.cos(k/NA*2*Math.PI);sn[k]=Math.sin(k/NA*2*Math.PI)}
const at=[0,0];
function spot(m,a,row){const X=Math.cos(a)/G.HW,Y=Math.sin(a)/(G.HH*1.05);let dx=(X+Y)/2,dy=(Y-X)/2;const L=Math.hypot(dx,dy);dx/=L;dy/=L;
  const r=G.stop(dx,dy)*ROWS[row]+G.bodyR(m);at[0]=dx*r;at[1]=dy*r;return at}
/* ---------- places around the hero ---------- */
function clash(m,x,y,k){const X=ux(x,y),Y=uy(x,y),w=bw(m);for(const o of ENG){if(o===m||!o.sl)continue;const s=o.sl,n=(w+bw(o))*.5*k,a=X-s.X,b=Y-s.Y;if(a*a+b*b<n*n)return true}return false}
function choose(m,keep){const P=G.P,ax=ux(m.x-P.x,m.y-P.y),ay=uy(m.x-P.x,m.y-P.y),cur=Math.hypot(ax,ay)<2?(seq*2.4)%6.283:Math.atan2(ay,ax);let b=null,bc=1e9;
  for(let t=0;t<TIGHT.length&&!b;t++)for(let r=0;r<ROWS.length;r++){if(r*1.6>=bc)break;
    for(let k=0;k<NA;k++){const d=(k&1?1:-1)*((k+1)>>1)*2*Math.PI/NA,c=Math.abs(d)+r*1.6;if(c>=bc)continue;const a=cur+d,q=spot(m,a,r),x=q[0],y=q[1];
      if(clash(m,x,y,TIGHT[t])||!G.free(P.x+x,P.y+y,.3,true)||!G.los(P.x+x,P.y+y,P.x,P.y))continue;b={a:wrap(a),r,x,y,X:ux(x,y),Y:uy(x,y),t:now,k:t};bc=c}}
  if(b){seq++;m.sl=b;ENG.add(m)}else if(!keep)drop(m);return!!b}
function drop(m){m.sl=null;ENG.delete(m)}
/* once a frame, before the monsters move */
C.tick=dt=>{if(!C.on)return;now+=dt;fr++;for(const m of ENG)if(m._cf!==fr-1/* no longer in the world: a summoned helper whose master fell */||m.dead||m.st!=='chase'||G.P.dead||Math.hypot(m.x-G.P.x,m.y-G.P.y)>G.bodyR(m)+4)drop(m);const t=NEAR;NEAR=NXT;NXT=t;NXT.length=0};
C.seen=m=>{m._cf=fr;NXT.push(m)};
/* 0: no place (old rule) · 1: has a place, still walking to it · 2: close enough to its back-row place (or, while the hero runs, to any place) to strike from there */
C.place=function(m,dp,rr,see){
  if(m.t.ranged||m.slx>now)return 0;let s=m.sl;
  if(!s){if(!see||m.path&&m.path.length||dp>rr+1.7)return 0;if(!choose(m)){m.slx=now+.5;return 0}s=m.sl}
  const P=G.P;let age=now-s.t;
  /* the hero stepped or was knocked away: take the nearest free place again, seen from where this one stands now, so nobody runs a long way round */
  if(age>.2&&dp>rr&&!(s.r&&s.in)&&Math.hypot(P.x+s.x-m.x,P.y+s.y-m.y)>.35){const o=s;m.sl=null;if(!choose(m,true))m.sl=o;s=m.sl;s.t=now;age=0}
  /* the hero moved: a place whose spot is now in a wall or behind one is given up; a place on the far side is traded for a near one; someone at the back steps up when room opens */
  if(age>.45){s.t=now;const bad=!G.free(P.x+s.x,P.y+s.y,.3,true)||!G.los(P.x+s.x,P.y+s.y,P.x,P.y);
    if(bad){if(!choose(m)){m.slx=now+.5;return 0}s=m.sl}
    else if(!(m.ak>0)){const d=Math.abs(wrap(Math.atan2(uy(m.x-P.x,m.y-P.y),ux(m.x-P.x,m.y-P.y))-s.a));
      if(s.r||s.k||d>1.6){const o=s,k0=s.r*1.6+d+s.k*4;m.sl=null;if(choose(m,true)){const n=m.sl;const d2=Math.abs(wrap(Math.atan2(uy(m.x-P.x,m.y-P.y),ux(m.x-P.x,m.y-P.y))-n.a));if(n.r*1.6+d2+n.k*4>k0-.5)m.sl=o}else m.sl=o;s=m.sl}}}
  const e=Math.hypot(P.x+s.x-m.x,P.y+s.y-m.y);s.e=e;
  const back=s.r>0;
  if(s.in?e<.2&&(back||dp<=rr):e<.012){s.in=1;return back?2:1}s.in=0;return e<(P.moving||back?.12:0)?2:1};
/* walk to the place, around the hero rather than through them. sp: this frame's step at the monster's own speed */
C.go=function(m,sp,dt){const s=m.sl,P=G.P;if(!s||s.in)return;const ox=m.x,oy=m.y,a=Math.atan2(uy(ox-P.x,oy-P.y),ux(ox-P.x,oy-P.y)),d=wrap(s.a-a);let tx=P.x+s.x,ty=P.y+s.y;
  if(Math.abs(d)>.6){const q=spot(m,a+Math.sign(d)*.5,s.r);tx=P.x+q[0];ty=P.y+q[1]}
  const ex=tx-ox,ey=ty-oy,L=Math.hypot(ex,ey);if(L<1e-4)return;const st=Math.min(sp,L);G.move(m,ex/L*st,ey/L*st,.3,true);
  /* held up by a wall (hardly moving, or sliding along it without getting nearer): give the place up and come straight at the hero, the old way, for a while */
  if(Math.hypot(m.x-ox,m.y-oy)<st*.35||!P.moving&&s.e>(m._ce==null?1e9:m._ce)-sp*.1&&Math.abs(d)<.6)m._cb=(m._cb||0)+dt;else m._cb=Math.max(0,(m._cb||0)-dt);m._ce=s.e;if(m._cb>.4){m._cb=0;drop(m);m.slx=now+1.6}};
/* on the way, and archers and casters standing in range: two on top of each other drift apart sideways. Forward speed is never reduced */
C.spread=function(m,sp){if(m.path&&m.path.length||m.slide)return;const P=G.P,ex=P.x-m.x,ey=P.y-m.y,L=Math.hypot(ex,ey);if(L<.6)return;const nx=-ey/L,ny=ex/L,w=bw(m),X=ux(m.x,m.y),Y=uy(m.x,m.y);let f=0;
  for(const o of NEAR){if(o===m||o.dead||o.st!=='chase')continue;const a=X-ux(o.x,o.y),b=Y-uy(o.x,o.y),n=(w+bw(o))*.45,q=a*a+b*b;if(q>=n*n)continue;
    const sd=(m.x-o.x)*nx+(m.y-o.y)*ny;f+=(Math.abs(sd)>.02?Math.sign(sd):(m.hx+m.hy*1.7>o.hx+o.hy*1.7?1:-1))*(1-Math.sqrt(q)/n)}
  if(f){f=Math.max(-.6,Math.min(.6,f*1.4))*sp;G.move(m,nx*f,ny*f,.3,true)}};
/* a strolling monster does not pick a spot where another one stands or is heading */
C.taken=function(m,x,y){const X=ux(x,y),Y=uy(x,y),w=bw(m);for(const o of NEAR){if(o===m||o.dead||o.st==='chase')continue;const n=(w+bw(o))*.5;if(Math.hypot(X-ux(o.tx,o.ty),Y-uy(o.tx,o.ty))<n||Math.hypot(X-ux(o.x,o.y),Y-uy(o.x,o.y))<n)return true}return false};
/* the chosen monster: a thin solid gold line round its painted outline (no glow), so it is told apart inside a crowd. The picture itself is not changed */
let RC=null,RK='';
C.rim=function(ctx,A,dx,dy,dw,dh){if(!RC)RC=document.createElement('canvas');const T=ctx.getTransform(),z=dw/A.w,o=1.1*Math.min(3,window.devicePixelRatio||1)/(Math.hypot(T.a,T.b)||1)/z,p=Math.ceil(o)+1,w=A.w+p*2,h=A.h+p*2,k=A.im.src+A.sx+','+A.sy+','+o.toFixed(2);
  if(k!==RK){/* made once per picture frame, then drawn with a single call */RK=k;RC.width=w;RC.height=h;const g=RC.getContext('2d'),d=o*.7;for(const[x,y]of[[o,0],[-o,0],[0,o],[0,-o],[d,d],[-d,d],[d,-d],[-d,-d]])g.drawImage(A.im,A.sx,A.sy,A.w,A.h,p+x,p+y,A.w,A.h);g.globalCompositeOperation='source-in';g.fillStyle='#ffd45e';g.fillRect(0,0,w,h)}
  ctx.drawImage(RC,0,0,w,h,dx-p*z,dy-p*z,w*z,h*z)};
/* ---------- choosing by what is seen ---------- */
let K=null,KG=null;const D=26;
/* L: live monsters drawn this frame; (sx,sy) in game px. finger: reach of the pointer in game px. cur: current target.
   Each pixel under the pointer belongs to the monster drawn frontmost there; the one owning the most (centre counts more) wins.
   Nothing painted under it: the nearest body within the old reach */
C.pick=function(L,sx,sy,cur,touch){const z=G.ZM(),R=(touch?14:2.5)/z,A=[];
  for(const m of L){if(m.dead)continue;const[X,Y]=G.iso(m.x,m.y),h=G.height(m)+(m.jz||0),w=Math.max(bw(m),h*.8)*1.2;if(sx<X-w-R||sx>X+w+R||sy<Y-h*1.5-R||sy>Y+h*.4+R)continue;A.push([m,X,Y])}
  if(!A.length)return null;A.sort((a,b)=>b[0].x+b[0].y-a[0].x-a[0].y);
  if(!K){K=document.createElement('canvas');K.width=K.height=D;KG=K.getContext('2d',{willReadFrequently:true})}
  const own=new Uint8Array(D*D),k=D/2/R;let best=null,bs=0;
  for(const[m,X,Y]of A){const a=m._art;if(!a)continue;KG.setTransform(1,0,0,1,0,0);KG.clearRect(0,0,D,D);KG.setTransform(k,0,0,k,(X-sx)*k+D/2,(Y-(m.jz||0)-sy)*k+D/2);if(a.flip)KG.scale(-1,1);
    KG.drawImage(a.im,a.sx,a.sy,a.w,a.h,-a.fx*a.sc,-a.fy*a.sc,a.w*a.sc,a.h*a.sc);const p=KG.getImageData(0,0,D,D).data;let s=0;
    for(let i=0;i<D*D;i++)if(!own[i]&&p[i*4+3]>70){const r=Math.hypot(i%D-D/2+.5,(i/D|0)-D/2+.5)/(D/2);if(r>=1)continue;own[i]=1;s+=(1-r)*(1-r)}
    s/=G.height(m);/* a small one beside a big one is not drowned by its size */if(m===cur)s*=1.25;if(s>bs){bs=s;best=m}}
  if(best)return best;let bd=1;
  for(const[m,X,Y]of A){const h=G.height(m),d=Math.hypot((sx-X)/Math.max(18,bw(m)*.7),(sy-(Y-h*.5-(m.jz||0)))/Math.max(22,h*.65));if(d<bd){bd=d;best=m}}return best};
})();
