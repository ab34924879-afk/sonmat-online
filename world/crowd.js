/* 손맛 온라인 · 여러 몬스터가 한곳에 겹치지 않게, 겹쳐도 하나씩 고를 수 있게 (world/crowd.js, 3차 시안. 기본 꺼짐)
   켜기: ?crowd=1. 끄면 예전과 완전히 같음. 비교용: ?crowd=a, b25, b50, c
   원칙: 보이는 자리 = 실제 자리(m.x, m.y). 주인공의 공격, 광역 판정, 선택, 그림이 모두 같은 자리를 쓴다.
   (1) 길잡이(m._gx, m._gy): 예전 규칙대로 주인공에게 곧장 다가가는 보이지 않는 점. 몬스터가 언제 공격할 차례인지는 이 점이 정해,
       사냥의 박자가 예전과 같다. 몬스터의 몸은 길잡이 둘레의 빈자리로 스스로 걸어간다.
   (2) 때릴 때: 차례가 가까워지면 실제로 주인공 앞까지 다가와 때리고 자리로 돌아간다. 몸이 공격 거리 안에 없으면 때리지 못한다(may).
   (3) 기술(내려찍기, 도약, 독침 등)과 화살은 몸이 있는 실제 자리에서 나간다.
   (4) 보이는 보정(b25, b50): 겹친 그림만 최대 0.25칸, 0.5칸 더 벌린다. 판정에는 쓰지 않는다.
   (5) 선택: 화면에 보이는 그림을 기준으로 누른 곳의 몬스터를 고른다. */
(function(){'use strict';
const MODES={a:{k:1.15,k40:1.15,vis:0},b25:{k:1.1,k40:.58,vis:.25},b50:{k:1.1,k40:.58,vis:.5},c:{k:.6,k40:.6,vis:0}},Q=(location.search.match(/[?&]crowd=(a|b25|b50|c|1)\b/)||[])[1];
const C=window.CROWD={on:!!Q,mode:MODES[Q]?Q:'b25',MODES,rimk:/[?&]rim=1\b/.test(location.search)?1:.85};
let G=null,now=0,TG0=null,V=MODES.b25,KK=1;const E=[],ALL=[];
/* G: {P,HW,HH,free,los,move,stop(dx,dy) melee stopping distance,bodyR(m),height(m),iso,ZM(),vis() monsters drawn last frame,speed(m)} */
C.init=g=>{G=g};
const YK=1.5,COV=.6,NA=14,NR=20,STEP=10,FLAT=.66;
const ux=(x,y)=>(x-y)*G.HW,uy=(x,y)=>(x+y)*G.HH*YK;
/* body width on screen (px at zoom 1): from the painted idle cell, which also holds weapon and tail, so a share of it. Big bodies ask for clearly more room than small ones */
const BW=new Map();
function bw(m){let w=BW.get(m.type);if(w)return w;const M=window.MOBART_META&&MOBART_META[m.type],h=G.height(m);
  w=M&&M.idle?M.idle[1]/M.h*h*.7:h*.52;w=Math.max(17,Math.min(h*1.1,88,w));BW.set(m.type,w);return w}
C.width=bw;
/* the old stopping distance in that direction: a melee monster strikes from here or nearer */
const reach=(m,dx,dy)=>G.stop(dx||.01,dy)+G.bodyR(m);
/* places are kept relative to the guide point, so they move along with it */
const hx=m=>m._gx+m._tx,hy=m=>m._gy+m._ty;
function clash(m,x,y,k){const X=ux(x,y),Y=uy(x,y),w=bw(m);for(const o of ALL){if(o===m)continue;const e=o._gx!=null,n=(w+bw(o))*.5*k,a=X-ux(e?hx(o):o.x,e?hy(o):o.y),b=Y-uy(e?hx(o):o.x,e?hy(o):o.y);if(a*a+b*b<n*n)return true;
    /* a tall body in front must not hide a short one behind it */
    if(Math.abs(a)<n*COV){const v=b/YK,f=v>0?m:o,q=v>0?o:m;if(Math.abs(v)<(G.height(f)-G.height(q)*.5)*k*k)return true}}return false}
function cost(m,x,y,ox,oy){const P=G.P,d=Math.hypot(x-P.x,y-P.y),q=m.t.ranged||reach(m,x-P.x,y-P.y),w=Math.max(m.t.ranged?0:q,Math.min(m.t.ranged||99,Math.hypot(m._gx-P.x,m._gy-P.y)));
  /* as far from the hero as its guide: nobody arrives earlier than its own pace, archers keep their range */
  return(d>w?(d-w)*(m.t.ranged&&d>q?3:1.1):(w-d)*1.5)*(m===TG0?4:1)/* the one the hero is fighting stands up to the hero */+Math.hypot(ox,oy)*.45+Math.hypot(x-m.x,y-m.y)*.35+(Math.abs(ux(x-P.x,y-P.y))<15&&Math.abs(uy(x-P.x,y-P.y)+24)<20?.6:0)/* right behind the hero nobody could be seen */}
const stand=(m,x,y)=>G.free(x,y,.3,true)&&G.los(x,y,m._gx,m._gy);
const TIGHT=[1,.82,.66,.5];
function choose(m,better,far){const P=G.P,hd=Math.hypot(m._gx-P.x,m._gy-P.y)<8;let b=null,bc=better?cost(m,hx(m),hy(m),m._tx,m._ty)-.3:1e9,bt=0;
  for(let t=0;t<(better?1:TIGHT.length)&&!b;t++)for(let r=0;r<NR;r++)for(let k=0;k<(r?NA:1);k++){const a=m._ca+k/NA*6.283+r*.7,X=Math.cos(a)*r*STEP/G.HW,Y=Math.sin(a)*r*STEP*FLAT/G.HH,ox=(X+Y)/2,oy=(Y-X)/2;if(ox*ox+oy*oy>far*far)continue;const x=m._gx+ox,y=m._gy+oy;
      if(hd){const dx=x-P.x,dy=y-P.y;if(Math.hypot(dx,dy)<reach(m,dx,dy)*.93)continue}
      const c=cost(m,x,y,ox,oy);if(c>=bc||clash(m,x,y,TIGHT[t]*KK)||r&&!stand(m,x,y))continue;b=[ox,oy];bc=c;bt=t}
  if(b){m._tx=b[0];m._ty=b[1];m._tk=TIGHT[bt];m._cs=now+.5+m._cr*.5;return true}
  if(!better)m._cs=now+.5;return false}
const drop=m=>{m._gx=m._gy=null;m._sk=0;m._fh=false};
/* before the monster loop: the loop runs its old rules on the guide points */
C.begin=function(mobs,dt){V=MODES[C.mode];now+=dt;E.length=ALL.length=0;const P=G.P;
  for(const m of mobs){if(m.pk||m.dead||m.t.guard||Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>30){if(m._gx!=null)drop(m);continue}ALL.push(m);
    if(m.st!=='chase'||m.t.boss){if(m._gx!=null)drop(m);continue}
    if(m._cr==null){m._cr=((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1;m._ca=m._cr*6.283}
    if(m._gx==null){m._gx=m.x;m._gy=m.y;m._tx=m._ty=0;m._tk=1;m._cs=0;m._lag=0}
    else if(m.x!==m._rx||m.y!==m._ry){/* something moved the body (a gale, a stairway): the guide goes with it */m._gx+=m.x-m._rx;m._gy+=m.y-m._ry}
    m._rx=m.x;m._ry=m.y;m.x=m._gx;m.y=m._gy;m._in=0;E.push(m)}};
const body=m=>{m._gx=m.x;m._gy=m.y;m.x=m._rx;m.y=m._ry;m._in=1};
/* skills start and run where the body stands. A rush or a leap takes the guide along; after any other the guide waits where it was.
   a monster already at the hero's feet by its guide chooses its skill there too, not while waiting a step behind */
C.skill=function(m,f){if(m._gx==null||m._in)return f();
  if(!m.act&&m.skCd<=.02&&!m.t.ranged){const P=G.P,gx=m.x-P.x,gy=m.y-P.y,bx=m._rx-P.x,by=m._ry-P.y;if(Math.hypot(gx,gy)<=reach(m,gx,gy)+.1){if(Math.hypot(bx,by)>reach(m,bx,by)+.25)return false;m._sn=now+1.2}}
  body(m);const k=m.act&&m.act.k;if(f()){if((m.act?m.act.k:k)in{charge:1,leap:1})m._in=2;return true}m.x=m._gx;m.y=m._gy;m._in=0;return false};
/* its turn has come: may it strike? A melee monster only when its body really is within the old reach */
C.may=function(m){if(m._gx==null||m._in)return true;const P=G.P,dx=m._rx-P.x,dy=m._ry-P.y,d=Math.hypot(dx,dy);
  if(!(m.t.ranged?d<=m.t.ranged+.3:d<=reach(m,dx,dy)+.04))return false;body(m);return true};
C.end=function(dt){const P=G.P;TG0=G.target();let n=6;
  for(const m of E){if(m._in===2){m._gx=m.x;m._gy=m.y;m._tx=m._ty=0}else if(m._in!==1){m._gx=m.x;m._gy=m.y;m.x=m._rx;m.y=m._ry}if(m.st!=='chase'||m.dead)drop(m)}
  const L=E.length;let BS=0;for(const m of E)BS+=bw(m)*bw(m)/576;/* spacing asked for: bigger crowds (counted by body area) stand closer, so that a spell reaches as many as it used to */KK=V.k+(V.k40-V.k)*Math.max(0,Math.min(1,(BS-9)/30));const far=2.2+.045*Math.min(40,L);
  for(const m of E){if(m._gx==null||m.act||now<m._cs||n<=0)continue;const x=hx(m),y=hy(m),dx=x-P.x,dy=y-P.y,d=Math.hypot(dx,dy),q=m.t.ranged||reach(m,dx,dy);
    const bad=clash(m,x,y,.85*m._tk*KK)||d<reach(m,dx,dy)*.7||(m._tx||m._ty)&&!stand(m,x,y);
    if(bad){n--;choose(m,false,far)}else if(m._tk<1||d>q+(m===TG0?.05:.25)){n--;if(!choose(m,true,far))m._cs=now+.6+m._cr*.6}}
  for(const m of E){if(m._gx==null)continue;if(!m.act&&!(m.hs>0&&!(m.ak>0)))walk(m,dt);if(!m.act){const e=P.x-m.x-P.y+m.y;if(Math.abs(e)>.12)m.face=e>=0?1:-1}m._rx=m.x;m._ry=m.y}};
/* tiles a second: a quick leap in to strike, then a brisk step back to the place */
const dart=s=>Math.max(4.8,s*1.8),back=s=>Math.max(2.6,s*1.7);
function walk(m,dt){const P=G.P,sp=G.speed(m),gd=Math.hypot(m._gx-P.x,m._gy-P.y),gr=reach(m,m._gx-P.x,m._gy-P.y);let X=hx(m),Y=hy(m),v=0;const px=m.x-P.x,py=m.y-P.y,d=Math.hypot(px,py)||.01,rr=reach(m,px,py);
  /* the blow: close in just before its turn, hold through the swing, then back to the place */
  m._fh=gd<(m.t.ranged||gr)+.3;/* in the fight: keep facing the hero, also while stepping back */
  if(!m.t.ranged&&!P.dead){const h=Math.hypot(X-P.x,Y-P.y)-reach(m,X-P.x,Y-P.y),T=Math.max(0,d-rr)/dart(sp)+.12;
    if(h>-.02&&(m.ak>.66||gd<gr+.6&&(m.cd<T||m.skCd<T&&!(m._sn>now)))){const q=strikeSpot(m,px,py);X=q[0];Y=q[1];v=dart(sp)}
    /* the one the hero is fighting stays up at the hero, so that the hero need not run after it */
    else if(m===TG0&&gd<gr+.6){const q=strikeSpot(m,px,py);X=q[0];Y=q[1];m._tx=X-m._gx;m._ty=Y-m._gy;m._tk=1}
    else m._sk=0}
  let ex=X-m.x,ey=Y-m.y,D=Math.hypot(ex,ey);if(D<.004)return;if(!v)v=D>.25?back(sp):sp;
  /* walk round the hero, not through */
  if(d<rr*1.25&&(ex*px+ey*py)<0&&D>rr*.6){const s=px*(Y-P.y)-py*(X-P.x)>=0?1:-1;const qx=-py/d*s,qy=px/d*s,k=d<rr*.9?.5:0;ex=(qx+px/d*k)*D;ey=(qy+py/d*k)*D;D=Math.hypot(ex,ey)}
  const st=Math.min(v*dt,D),x0=m.x,y0=m.y;G.move(m,ex/D*st,ey/D*st,.3,true);
  /* a wall between the body and its guide: straight to the guide; if that fails for a while the guide comes back to the body and finds the way again */
  if(Math.hypot(m.x-x0,m.y-y0)<st*.35||Math.hypot(m.x-m._gx,m.y-m._gy)>3.4)m._lag+=dt;else m._lag=Math.max(0,m._lag-dt*2);
  if(m._lag>.3)m._tx=m._ty=0;if(m._lag>.7){m._lag=0;m._gx=m.x;m._gy=m.y;m._cs=now+1;m.path=null}}
/* a free spot at striking distance, as near as possible to where the body already is */
function strikeSpot(m,px,py){const P=G.P;if(!m._sk||m._skt<now){let b=0,bc=1e9;const a0=Math.atan2(py,px);for(let i=0;i<9;i++){const a=a0+(i&1?1:-1)*((i+1)>>1)*.36,cx=Math.cos(a),cy=Math.sin(a),r=reach(m,cx,cy)*.95,x=P.x+cx*r,y=P.y+cy*r;let c=((i+1)>>1)*.36*r;if(c>=bc)continue;
      for(const o of ALL)if(o!==m){/* those on their way in count where they are going, those stepping back where they came from no longer */const e=o._gx!=null,ox=e?(o._sk?o._sx:hx(o)):o.x,oy=e?(o._sk?o._sy:hy(o)):o.y,X=ux(ox-x,oy-y),Y=uy(ox-x,oy-y),w=(bw(m)+bw(o))*.45,q=Math.hypot(X,Y);if(q<w)c+=.8*(1-q/w)}if(c<bc&&G.free(x,y,.3,true)){bc=c;b=[a]}}
    m._sk=b||[a0];m._skt=now+.25}
  const a=m._sk[0],r=reach(m,Math.cos(a),Math.sin(a))*.95;m._sx=P.x+Math.cos(a)*r;m._sy=P.y+Math.sin(a)*r;return[m._sx,m._sy]}
/* ---------- drawing: b25 and b50 only. Overlapping pictures part a little further, never more than V.vis tiles ---------- */
const SW=[];
C.show=function(dt){if(!C.on||!G)return;if(SW.length)C.hide();const vis=V.vis;if(!vis){for(const m of G.vis())if(m._cx)m._cx=m._cy=0;return}
  const L=G.vis(),T=G.target();for(const m of L){let fx=0,fy=0;if(!m.dead&&!m.t.boss&&!m.act&&m.st==='chase'&&!m.t.guard&&!m._sk/* at the blow the picture stands exactly where the body is */){const w=bw(m);for(const o of L){if(o===m||o.dead)continue;let a=ux(m.x-o.x,m.y-o.y),b=uy(m.x-o.x,m.y-o.y),q=Math.hypot(a,b);const n=(w+bw(o))*.55;if(q>=n)continue;if(q<1){a=Math.cos(m._ca||0);b=Math.sin(m._ca||0);q=1}const f=(1-q/n)/q;fx+=a*f;fy+=b*f}}
    let q=Math.hypot(fx,fy),x=0,y=0;if(q>.02){const X=fx/G.HW,Y=fy/G.HH;x=(X+Y)/2;y=(Y-X)/2;const s0=Math.min(vis,q*vis*1.6);
      /* pushed only round the centre of an area spell (the target, or the hero), not away from it: whoever is drawn inside the circle is inside it */
      const c=T&&!T.dead?T:G.P,ax=m.x-c.x,ay=m.y-c.y,D=ax*ax+ay*ay;if(m===T)x=y=0;else if(D>.09&&D<16){const u=(x*ax+y*ay)/D;x-=ax*u;y-=ay*u}
      const l=Math.hypot(x,y);if(l>1e-4){const s=s0/l;x*=s;y*=s}else x=y=0}
    if(m._cx==null)m._cx=m._cy=0;if(m.dead)continue;const u=Math.min(1,dt*(m._sk?16:5));m._cx+=(x-m._cx)*u;m._cy+=(y-m._cy)*u}
  for(const m of L)if(m._cx||m._cy){SW.push(m,m.x,m.y);m.x+=m._cx;m.y+=m._cy}};
C.hide=function(){for(let i=0;i<SW.length;i+=3){const m=SW[i];m.x=SW[i+1];m.y=SW[i+2]}SW.length=0};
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
