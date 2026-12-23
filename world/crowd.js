/* 손맛 온라인 · 여러 몬스터가 한곳에 겹치지 않게, 겹쳐도 하나씩 고를 수 있게 (world/crowd.js, 4차 시안. 기본 꺼짐)
   켜기: ?crowd=1 (body와 같음). 끄면 예전과 완전히 같음. 비교용: ?crowd=b25, body
   원칙: 자리는 하나뿐이다(m.x, m.y). 그림, 주인공의 공격, 광역 판정, 선택이 모두 이 자리를 쓴다. 그림만 따로 옮기는 보정은 없다.
   (1) 길잡이(m._gx, m._gy): 예전 규칙대로 주인공에게 곧장 다가가는 보이지 않는 점. 몬스터가 언제 공격할 차례인지는 이 점이 정해,
       사냥의 박자가 예전과 같다. 몬스터의 몸은 길잡이 둘레의 빈자리로 스스로 걸어간다.
   (2) 자리: 공격 거리 안의 빈자리부터 채우고, 다 차면 바로 바깥에 선다. 간격은 몸집을 따르며, 많을수록 광역 범위에 다 들어오는 만큼만 좁힌다.
   (3) 때릴 때: 바깥에 선 몬스터는 차례 직전에 비어 있는 때리는 자리로 들어와 때리고 돌아간다. 몸이 공격 거리 안에 없으면 때리지 못한다(may).
       b25: 공격 거리는 예전 그대로. body: 이미 붙어 싸우는 몬스터의 몸이 제 몸 너비의 0.65배만큼 더 떨어져서도 닿는다(차례는 여전히 길잡이가 정함).
   (4) 기술(내려찍기, 도약, 독침 등)과 화살은 몸이 있는 실제 자리에서 나간다.
   (5) 선택: 화면에 보이는 부분을 기준으로 누른 곳의 몬스터를 고른다. */
(function(){'use strict';
const MODES={b25:{k:1.1,fit:5.1,rb:0,dt:7,bk:2.6,ki:.5,cap:12},body:{k:1.1,fit:5,few:.8,rb:.65,dt:6,bk:2.2,ki:.86,cap:30},wide:{k:1.3,fit:5,few:3,rb:1,dt:6,bk:2.2,ki:1,cap:30,inn:.8,far:1.75,kx:21,ky:27}},Q=(location.search.match(/[?&]crowd=(b25|body|wide|1)\b/)||[])[1];
const C=window.CROWD={on:!!Q,mode:MODES[Q]?Q:'body',MODES,rimk:/[?&]rim=1\b/.test(location.search)?1:.85};
let G=null,now=0,TG0=null,V=MODES.body,KK=1;const E=[],ALL=[];
/* G: {P,HW,HH,free,los,move,stop(dx,dy) melee stopping distance,bodyR(m),height(m),iso,ZM(),vis() monsters drawn last frame,speed(m)} */
C.init=g=>{G=g};
const YK=1.5,COV=.6,NA=14,NR=20,STEP=10,FLAT=.66;
const ux=(x,y)=>(x-y)*G.HW,uy=(x,y)=>(x+y)*G.HH*YK;
/* body width on screen (px at zoom 1): from the painted idle cell, which also holds weapon and tail, so a share of it. Big bodies ask for clearly more room than small ones */
const BW=new Map();
function bw(m){let w=BW.get(m.type);if(w)return w;const M=window.MOBART_META&&MOBART_META[m.type],h=G.height(m);
  w=M&&M.idle?M.idle[1]/M.h*h*.7:h*.52;w=Math.max(17,Math.min(h*1.1,88,w));BW.set(m.type,w);return w}
C.width=bw;C.dbg=()=>[KK,FEW];
/* the old stopping distance in that direction: a melee monster strikes from here or nearer */
const reach0=(m,dx,dy)=>G.stop(dx||.01,dy)+G.bodyR(m);
/* the reach of the body: the same, or (mode with V.rb) longer by a share of the monster's own width, but never out of the ground a spell round the hero covers */
const FARR=1.55;let FEW=1;/* 1 while the crowd is small, 0 once it is so large that the widest ring would leave the ground an area spell covers */
const reach=(m,dx,dy)=>{const r=reach0(m,dx,dy);if(m===TG0)/* the one the hero is fighting stands well inside the hero's own swing, so that the hero never has to keep stepping after it */return Math.min(V.kx?r+.3:r,G.swing(m)-.12);if(!V.rb)return r;const d=Math.hypot(dx,dy)||.01;return Math.max(r,Math.min(V.far?FARR+(V.far-FARR)*FEW:FARR,r+V.rb*bw(m)/(Math.hypot(ux(dx,dy),uy(dx,dy)/YK)/d||1)))};
/* places are kept relative to the guide point, so they move along with it */
/* very broad bodies need less than their full width between their feet: they stand one behind another without hiding each other */
const BIG=36;C.side=1;
const hx=m=>m._gx+m._tx,hy=m=>m._gy+m._ty;
/* how much of its wished-for room a monster would have there: 1 all of it, 0 on top of another */
const near=(m,x,y)=>{const dx=x-G.P.x,dy=y-G.P.y;return!m.t.ranged&&Math.abs(dx)+Math.abs(dy)<4&&Math.hypot(dx,dy)<=reach(m,dx,dy)*1.01};
function room(m,x,y,lo){const X=ux(x,y),Y=uy(x,y),w=bw(m),I=near(m,x,y);let g=1,hid=false;for(const o of ALL){if(o===m)continue;
    const ox=o._gx==null?o.x:hx(o),oy=o._gx==null?o.y:hy(o),a=X-ux(ox,oy);let b=Y-uy(ox,oy),n=(Math.min(w,BIG)+Math.min(bw(o),BIG))*.5*KK;const J=I&&near(o,ox,oy);if(J){/* both within striking distance, where there is little room: closer, but never on one another */b/=YK;n=Math.max(10.5,(w+bw(o))*.5*V.ki*KK)}
    const q=a*a+b*b;{const v=J?b:b/YK;if(a*a+v*v<(lo>.7?90:66))return 0}if(q<g*g*n*n){g=Math.sqrt(q)/n;if(g<lo)return 0}
    /* a tall body in front must not hide a short one behind it */
    if(!hid&&Math.abs(a)<(w+bw(o))*.5*COV*KK){const v=J?b:b/YK,f=v>0?m:o,k=v>0?o:m;if(Math.abs(v)<(G.height(f)-G.height(k)*.5)*KK*KK)hid=true}}return hid?Math.max(.05,g-HID):g}
/* where a monster stands or is going to stand */
const at=(o,k)=>o._gx==null?(k?o.y:o.x):o._sk?(k?o._sy:o._sx):(k?hy(o):hx(o));
function cost(m,x,y,ox,oy){const P=G.P,d=Math.hypot(x-P.x,y-P.y),q=m.t.ranged||reach(m,x-P.x,y-P.y),g=Math.hypot(m._gx-P.x,m._gy-P.y),w=!m.t.ranged&&g<q*1.15?Math.max(q*(inn()),Math.min(q,d)):Math.max(m.t.ranged?0:q,Math.min(m.t.ranged||99,g));
  /* as far from the hero as its guide: nobody arrives earlier than its own pace, archers keep their range */
  return(d>w?(d-w)*(m.t.ranged&&d>q?3:1.1)+(!m.t.ranged&&g<q*1.15&&d>q*1.01?.6:0):(w-d)*1.5)*(m===TG0?4:1)/* the one the hero is fighting stands up to the hero */+Math.hypot(ox,oy)*.45+Math.hypot(x-m.x,y-m.y)*.35+(Math.abs(ux(x-P.x,y-P.y))<15&&Math.abs(uy(x-P.x,y-P.y)+24)<20?.6:0)+(m.t.ranged?0:front(x,y))/* right behind the hero nobody could be seen */}
/* mode with V.kx: the strip of ground right before and behind the hero, where a body would cover the hero or be covered, is left free while there is room elsewhere */
const front=(x,y)=>{if(!V.kx)return 0;const a=Math.abs(ux(x-G.P.x,y-G.P.y)),b=Math.abs(uy(x-G.P.x,y-G.P.y));return a<V.kx&&b<V.ky?1.1*(1-a/V.kx*.5):0};
const stand=(m,x,y)=>G.free(x,y,.3,true)&&G.los(x,y,m._gx,m._gy);
/* how far in a melee monster may stand, as a share of its reach: never up to the middle of the hero */
const inn=()=>V.inn?INN+(V.inn-INN)*FEW:INN;
const HID=.6,INN=.62,ROOM=1.2,LOW=.75,BAD=.6,HOLD=.8;
/* how many others live inside the striking distance: a few places there are kept free for those who come in to strike */
function inside(m){const P=G.P;let n=0;for(const o of E)if(o!==m&&o._gx!=null&&!o.t.ranged){const dx=hx(o)-P.x,dy=hy(o)-P.y;if(Math.hypot(dx,dy)<reach(o,dx,dy))n++}return n}
function choose(m,better,far){const P=G.P,hd=Math.hypot(m._gx-P.x,m._gy-P.y)<8,full=hd&&!m.t.ranged&&m!==TG0&&inside(m)>=V.cap;let b=null,bc=better?cost(m,hx(m),hy(m),m._tx,m._ty)+(1-room(m,hx(m),hy(m),0))*ROOM-.35:1e9;
  for(let r=0;r<NR;r++)for(let k=0;k<(r?NA:1);k++){const a=m._ca+k/NA*6.283+r*.7,X=Math.cos(a)*r*STEP/G.HW,Y=Math.sin(a)*r*STEP*FLAT/G.HH,ox=(X+Y)/2,oy=(Y-X)/2;if(ox*ox+oy*oy>far*far)continue;const x=m._gx+ox,y=m._gy+oy;
      if(hd){const dx=x-P.x,dy=y-P.y;if(Math.hypot(dx,dy)<reach(m,dx,dy)*(full?1.02:inn()))continue}
      let c=cost(m,x,y,ox,oy);if(c>=bc)continue;const g=room(m,x,y,LOW);if(!g)continue;c+=(1-g)*ROOM;if(c>=bc||r&&!stand(m,x,y))continue;b=[ox,oy];bc=c}
  if(b){m._tx=b[0];m._ty=b[1];m._cs=now+.5+m._cr*.5;return true}
  if(!better)m._cs=now+.5;return false}
const drop=m=>{m._gx=m._gy=null;m._sk=0;m._fh=false};
/* before the monster loop: the loop runs its old rules on the guide points */
C.begin=function(mobs,dt){V=MODES[C.mode]||MODES.wide;now+=dt;E.length=ALL.length=0;const P=G.P;
  for(const m of mobs){if(m.pk||m.dead||m.t.guard||Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>30){if(m._gx!=null)drop(m);continue}ALL.push(m);
    if(m.st!=='chase'||m.t.boss){if(m._gx!=null)drop(m);continue}
    if(m._cr==null){m._cr=((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1;m._ca=m._cr*6.283}
    if(m._gx==null){m._gx=m.x;m._gy=m.y;m._tx=m._ty=0;m._cs=0;m._lag=0}
    else if(m.x!==m._rx||m.y!==m._ry){/* something moved the body (a gale, a stairway): the guide goes with it */m._gx+=m.x-m._rx;m._gy+=m.y-m._ry}
    m._rx=m.x;m._ry=m.y;m.x=m._gx;m.y=m._gy;m._in=0;E.push(m)}};
const body=m=>{m._gx=m.x;m._gy=m.y;m.x=m._rx;m.y=m._ry;m._in=1};
/* skills start and run where the body stands. A rush or a leap takes the guide along; after any other the guide waits where it was.
   a monster already at the hero's feet by its guide chooses its skill there too, not while waiting a step behind */
C.skill=function(m,f){if(m._gx==null||m._in)return f();
  if(!m.act&&m.skCd<=.02&&!m.t.ranged){const P=G.P,gx=m.x-P.x,gy=m.y-P.y,bx=m._rx-P.x,by=m._ry-P.y;if(Math.hypot(gx,gy)<=reach0(m,gx,gy)+.1){if(Math.hypot(bx,by)>reach(m,bx,by)+.25)return false;m._sn=now+1.2}}
  body(m);const k=m.act&&m.act.k;if(f()){if((m.act?m.act.k:k)in{charge:1,leap:1})m._in=2;return true}m.x=m._gx;m.y=m._gy;m._in=0;return false};
/* its turn has come: may it strike? A melee monster only when its body really is within reach */
C.may=function(m){if(m._gx==null||m._in)return true;const P=G.P,dx=m._rx-P.x,dy=m._ry-P.y,d=Math.hypot(dx,dy);
  if(!(m.t.ranged?d<=m.t.ranged+.3:d<=reach(m,dx,dy)+.04))return false;body(m);return true};
C.end=function(dt){const P=G.P;HV[2]=P.x-HV[0];HV[3]=P.y-HV[1];HV[0]=P.x;HV[1]=P.y;TG0=G.target();let n=6;
  for(const m of E){if(m._in===2){m._gx=m.x;m._gy=m.y;m._tx=m._ty=0}else if(m._in!==1){m._gx=m.x;m._gy=m.y;m.x=m._rx;m.y=m._ry}if(m.st!=='chase'||m.dead)drop(m)}
  const L=E.length;let BS=0;for(const m of E)BS+=bw(m)*bw(m)/576;/* the widest spacing with which this many bodies (counted by their area) still fit into the ground a spell round the hero covers */KK=Math.max(.45,Math.min(V.k,(V.fit+(V.few||0)*(FEW=Math.max(0,Math.min(1,(34-BS)/14))))/Math.sqrt(BS||1)));/* few: a little wider while the crowd is small */const far=2.2+.045*Math.min(40,L);
  for(const m of E){if(m._gx==null||m.act||now<m._cs||n<=0)continue;const x=hx(m),y=hy(m),dx=x-P.x,dy=y-P.y,d=Math.hypot(dx,dy),q=m.t.ranged||reach(m,dx,dy);
    const bad=!room(m,x,y,BAD)||d<reach(m,dx,dy)*(inn())*.85||(m._tx||m._ty)&&!stand(m,x,y);
    if(bad){n--;choose(m,false,far)}else if(d>q+(m===TG0?.05:.03)){n--;if(!choose(m,true,far))m._cs=now+.6+m._cr*.6}}
  for(const m of E){if(m._gx==null)continue;if(!m.act&&!(m.hs>0&&!(m.ak>0)))walk(m,dt);if(!m.act&&C.side)aside(m,dt);if(!m.act){const e=P.x-m.x-P.y+m.y;if(Math.abs(e)>.12)m.face=e>=0?1:-1}m._rx=m.x;m._ry=m.y}};
/* the hero is never blocked, so nobody can be boxed in. Instead a monster gives way: it steps aside, square to the hero's course, when the hero
   comes running at it, and nobody stays on or walks over the hero's own feet */
const HV=[0,0,0,0],FEET=.42,GIVE=5.5;
function aside(m,dt){const P=G.P,px=m.x-P.x,py=m.y-P.y,d=Math.hypot(px,py);if(d>1.6||!dt)return;const v=Math.hypot(HV[2],HV[3]);let sx=0,sy=0,w=0;
  if(m!==TG0&&v/dt>.8&&v<1){/* not the one the hero is walking up to: it would keep backing off for ever */const ux=HV[2]/v,uy=HV[3]/v,a=px*ux+py*uy,c=px*-uy+py*ux,s=c||m._cr-.5;if(a>-.25&&a<1.3&&Math.abs(c)<FEET){const k=s>0?1:-1;sx=-uy*k;sy=ux*k;w=FEET-Math.abs(c)}}
  if(!w&&d<FEET){const r=d||1;sx=px/r||.7;sy=py/r||.7;w=FEET-d}
  if(w>0){const st=Math.min(w,GIVE*dt);G.move(m,sx*st,sy*st,.3,true)}}
/* tiles a second: a quick leap in to strike, then a brisk step back to the place */
const dart=s=>Math.max(V.dt,s*1.8),back=s=>Math.max(2.6,s*V.bk);
function walk(m,dt){const P=G.P,sp=G.speed(m),gd=Math.hypot(m._gx-P.x,m._gy-P.y),gr=reach0(m,m._gx-P.x,m._gy-P.y);let X=hx(m),Y=hy(m),v=0;const px=m.x-P.x,py=m.y-P.y,d=Math.hypot(px,py)||.01,rr=reach(m,px,py);
  /* the blow: close in just before its turn, hold through the swing, then back to the place */
  m._fh=gd<(m.t.ranged||gr)+.3;/* in the fight: keep facing the hero, also while stepping back */
  if(!m.t.ranged&&!P.dead){const h=Math.hypot(X-P.x,Y-P.y)-reach(m,X-P.x,Y-P.y),T=Math.max(0,d-rr)/dart(sp)+.05;
    if(h>-.02&&(m.ak>HOLD||gd<gr+.6&&(m.cd<T||m.skCd<T&&!(m._sn>now)))){const q=strikeSpot(m,px,py);X=q[0];Y=q[1];v=dart(sp)}
    /* the one the hero is fighting stays up at the hero, so that the hero need not run after it */
    else if(m===TG0&&gd<gr+.6){const q=strikeSpot(m,px,py);X=q[0];Y=q[1];m._tx=X-m._gx;m._ty=Y-m._gy}
    else m._sk=0}
  let ex=X-m.x,ey=Y-m.y,D=Math.hypot(ex,ey);if(D<.004)return;if(!v)v=D>.25?back(sp):sp;
  /* walk round the hero, not through */
  let go=0;if(!(m._ns>now)&&d<rr*1.25&&(ex*px+ey*py)<0&&D>rr*.6){go=1;const s=px*(Y-P.y)-py*(X-P.x)>=0?1:-1,qx=-py/d*s,qy=px/d*s,k=d<rr*.9?.5:0;ex=(qx+px/d*k)*D;ey=(qy+py/d*k)*D;D=Math.hypot(ex,ey)}
  const st=Math.min(v*dt,D),x0=m.x,y0=m.y;G.move(m,ex/D*st,ey/D*st,.3,true);
  /* a wall between the body and its guide: straight to the guide; if that fails for a while the guide comes back to the body and finds the way again */
  if(go&&Math.hypot(m.x-x0,m.y-y0)<st*.6)m._ns=now+1;/* no way round because of a wall: straight on */
  if(D<.15||now-m._wt>.1||!(Math.hypot(m.x-m._ax,m.y-m._ay)<.15)){m._ax=m.x;m._ay=m.y;m._at=now}m._wt=now;/* also when it only paces to and fro on one spot */
  if(now-m._at>.5||Math.hypot(m.x-x0,m.y-y0)<st*.35||Math.hypot(m.x-m._gx,m.y-m._gy)>3.4)m._lag+=dt;else m._lag=Math.max(0,m._lag-dt*2);
  if(m._lag>.3)m._tx=m._ty=0;if(m._lag>.7){m._lag=0;m._gx=m.x;m._gy=m.y;m._at=now;m._cs=now+1;m.path=null}}
/* a place to strike from: any point within the old reach, not only on its edge, that nobody else stands on or is walking to.
   The one the hero is fighting keeps it as its place */
const RS=[.95,.78,.6],RW=[.98,.9,.82];
function crush(m,x,y){let c=0;for(const o of ALL){if(o===m)continue;const X=ux(at(o,0)-x,at(o,1)-y),Y=uy(at(o,0)-x,at(o,1)-y),w=(bw(m)+bw(o))*.5*Math.max(.45,KK*.9),q=X*X+Y*Y;if(q<w*w)c+=.25*(1-Math.sqrt(q)/w);const v=Y/YK,g2=X*X+v*v,gp=10*Math.max(1,(bw(m)+bw(o))/50);if(g2<gp*gp)c+=.3+1.2*(1-Math.sqrt(g2)/gp)}return c}
function strikeSpot(m,px,py){const P=G.P;
  if(!m._sk||m===TG0&&Math.hypot(m._ox,m._oy)>reach(m,m._ox,m._oy)+.02||m._skt<now&&crush(m,m._sx,m._sy)>.5){let b=null,bc=1e9;const a0=Math.atan2(py,px);
    for(let i=0;i<16;i++)for(const f of V.kx?RW:RS){const a=a0+(i&1?1:-1)*((i+1)>>1)*.393,cx=Math.cos(a),cy=Math.sin(a),r=reach(m,cx,cy)*f,x=P.x+cx*r,y=P.y+cy*r;let c=Math.hypot(x-m.x,y-m.y)*.5;if(c>=bc)continue;c+=crush(m,x,y)+front(x,y);if(c<bc&&G.free(x,y,.3,true)){bc=c;b=[x,y]}}
    if(!b)b=[P.x+Math.cos(a0)*reach(m,px,py)*.95,P.y+Math.sin(a0)*reach(m,px,py)*.95];
    m._sk=1;m._ox=b[0]-P.x;m._oy=b[1]-P.y;m._skt=now+.3}
  m._sx=P.x+m._ox;m._sy=P.y+m._oy;if(m===TG0){m._tx=m._sx-m._gx;m._ty=m._sy-m._gy}return[m._sx,m._sy]}
/* ---------- drawing ---------- */
let RG=1;C.ring=on=>RG+=((on?.35:1)-RG)*.12;
C.aside=(m,h,q,dt)=>{let w=0;if(h&&q[0]<h[2]&&q[2]>h[0]&&q[1]<h[3]&&q[3]>h[1]){const a=h[2]-q[0]+2,b=h[0]-q[2]-2;w=G.iso(m.x,m.y)[0]>=(h[0]+h[2])/2?a:b;if(Math.abs(w)>46)w=Math.sign(w)*46}const c=m._lpx||0,n=c+(w-c)*Math.min(1,dt*9);return Math.abs(n)<.05&&!w?0:n};
C.gold=()=>C.rimk<1?'#dfb94f':'#ffd45e';
/* the chosen monster: a thin solid gold line round its painted outline (no glow), so it is told apart inside a crowd. The picture itself is not changed */
let RC=null,RK='';
C.rim=function(ctx,A,dx,dy,dw,dh){if(!RC)RC=document.createElement('canvas');const T=ctx.getTransform(),z=dw/A.w,o=1.1*C.rimk*Math.min(3,window.devicePixelRatio||1)/(Math.hypot(T.a,T.b)||1)/z,p=Math.ceil(o)+1,w=A.w+p*2,h=A.h+p*2,k=A.im.src+A.sx+','+A.sy+','+o.toFixed(2)+C.rimk;
  if(k!==RK){/* made once per picture frame, then drawn with a single call */RK=k;RC.width=w;RC.height=h;const g=RC.getContext('2d'),d=o*.7;for(const[x,y]of[[o,0],[-o,0],[0,o],[0,-o],[d,d],[-d,d],[d,-d],[-d,-d]])g.drawImage(A.im,A.sx,A.sy,A.w,A.h,p+x,p+y,A.w,A.h);g.globalCompositeOperation='source-in';g.fillStyle=C.gold();g.fillRect(0,0,w,h)}
  ctx.drawImage(RC,0,0,w,h,dx-p*z,dy-p*z,w*z,h*z)};
/* ---------- choosing by what is seen ---------- */
/* a finger lands a few px off, and people aim at the part of a monster they can see, mostly at its middle. So each monster is asked:
   had it been the one aimed at, how likely is a finger exactly here? Its visible part (owned pixels, feet included) is what counts, never the hidden
   part, and a small visible part counts as much as a large one. A slim one between two big bodies or behind a big one stays choosable this way */
const TG=64,TP=1.4,PK={m:.45,cur:1.15,s:5,own:2.5,c:5,r:14},PM={m:.45,cur:1.15,s:2.5,own:12,c:12,r:2.5};let TK=null,TX=null;
function pickT(A,sx,sy,z,cur,PK){if(!TK){TK=document.createElement('canvas');TK.width=TK.height=TG;TX=TK.getContext('2d',{willReadFrequently:true})}
  const own=new Uint8Array(TG*TG),k=z/TP;let best=null,bs=0;
  for(const[m,X,Y]of A){const a=m._art;if(!a)continue;TX.setTransform(1,0,0,1,0,0);TX.clearRect(0,0,TG,TG);TX.setTransform(k,0,0,k,(X-sx)*k+TG/2+.5,(Y-(m.jz||0)-sy)*k+TG/2+.5);if(a.flip)TX.scale(-1,1);
    TX.drawImage(a.im,a.sx,a.sy,a.w,a.h,-a.fx*a.sc,-a.fy*a.sc,a.w*a.sc,a.h*a.sc);const p=TX.getImageData(0,0,TG,TG).data,V=[],MI=(TG/2)*TG+TG/2;let cx=0,cy=0,nr=1e9,ow=false;
    for(let i=0;i<TG*TG;i++)if(!own[i]&&p[i*4+3]>90){own[i]=1;if(i===MI)ow=true;const x=(i%TG-TG/2)*TP,y=((i/TG|0)-TG/2)*TP,d=x*x+y*y;V.push(x,y);cx+=x;cy+=y;if(d<nr)nr=d}
    const n=V.length/2;if(n<6||nr>PK.r*PK.r)continue;cx/=n;cy/=n;let w=0,l=0;const r2=2*Math.max(9,n*TP*TP*PK.m*PK.m),e2=2*PK.s*PK.s;
    for(let i=0;i<V.length;i+=2){const x=V[i],y=V[i+1],q=Math.exp(-((x-cx)*(x-cx)+(y-cy)*(y-cy))/r2);w+=q;l+=q*Math.exp(-(x*x+y*y)/e2)}
    l=l/w*Math.exp(-Math.hypot(cx,cy)/PK.c)*(m===cur?PK.cur:1)*(ow?PK.own:1);if(l>bs){bs=l;best=m}}
  return best}
/* L: live monsters drawn this frame; (sx,sy) in game px; cur: current target. PK for a finger, PM for a mouse, whose tip is exact.
   Nothing painted under it: the nearest body within the old reach */
C.pick=function(L,sx,sy,cur,touch){const z=G.ZM(),R=(touch?46:2.5)/z,A=[];
  for(const m of L){if(m.dead)continue;const[X,Y]=G.iso(m.x,m.y),h=G.height(m)+(m.jz||0),w=Math.max(bw(m),h*.8)*1.2;if(sx<X-w-R||sx>X+w+R||sy<Y-h*1.5-R||sy>Y+h*.4+R)continue;A.push([m,X,Y])}
  if(!A.length)return null;A.sort((a,b)=>b[2]-a[2]);
  {const r=pickT(A,sx,sy,z,cur,touch?PK:PM);if(r)return r}let best=null,bd=1;
  for(const[m,X,Y]of A){const h=G.height(m),d=Math.hypot((sx-X)/Math.max(18,bw(m)*.7),(sy-(Y-h*.5-(m.jz||0)))/Math.max(22,h*.65));if(d<bd){bd=d;best=m}}return best};
})();
