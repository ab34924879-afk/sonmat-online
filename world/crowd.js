/* 손맛 온라인 · 여러 몬스터가 제 발로 걸어와 자리를 잡고 싸우게, 겹쳐도 하나씩 고를 수 있게 (world/crowd.js, 6차 보완 시안. 기본 꺼짐)
   켜기: ?crowd=1. 끄면 예전과 완전히 같음.
   원칙: 자리는 하나뿐이다(m.x, m.y). 그림, 주인공의 공격, 광역 판정, 선택이 모두 이 자리를 쓴다. 아무도 아무도 밀지 않는다.
   (1) 걷기: 가는 쪽을 보고 제 걸음 속도로만 걷는다. 앞이 막히면 옆으로 돌아가고, 돌아갈 틈이 없으면 멈춰 기다린다.
   (2) 자리 잡기: 때릴 수 있는 거리에 들어와 설 틈이 있으면 거기서 멈춘다. 먼저 선 몬스터가 임자이고, 늦게 온 몬스터가 빈틈을 찾아 돌아간다.
       멈추는 거리는 한 마리마다 조금씩 달라서, 다가온 방향대로 들쭉날쭉하게 둘러싼다.
   (3) 지키기: 자리를 잡은 몬스터는 주인공이 닿지 않는 곳으로 갈 때까지 움직이지 않는다. 때리는 동안에는 어떤 때에도 발을 떼지 않는다.
   (4) 기다리기: 설 틈이 없으면 바깥에 서서 틈이 나기를 기다린다. 틈이 나면 가까운 몬스터가 걸어 들어온다.
   (5) 선택: 화면에 보이는 부분을 기준으로 누른 곳의 몬스터를 고른다. */
(function(){'use strict';
const C=window.CROWD={on:/[?&]crowd=1\b/.test(location.search),rimk:/[?&]rim=1\b/.test(location.search)?1:.85};
let G=null,now=0,TG0=null;const ALL=[];
/* G: {P,target(),HW,HH,free,los,move,chase(m,dt,d) the old way of walking (finds the way round walls),stop(dx,dy) melee stopping distance,swing(m) the hero's reach,bodyR(m),height(m),iso,ZM(),speed(m)} */
C.init=g=>{G=g};
const K=C.K={near:.94,var:.34,far:1.6,rb:1,slack:.12,sp:.92,min:12,yk:1.35,body:.75,blow:.28,look:.42,late:.35,lcap:.25,rt:.06,keep:.25,mb:11,stop:.3,by:.35,big:62,wk:.7,lane:.35,lw:.95,fol:.92,yt:.6,go:.08,hs:.02,fx:.56,kb:.85,nf:1,gm:19,kn:.1,rw:.8,det:.9,lay:.3};
/* body width on screen (px at zoom 1): from the painted idle cell, which also holds weapon and tail, so a share of it */
const BW=new Map();
function bw(m){let w=BW.get(m.type);if(w)return w;const M=window.MOBART_META&&MOBART_META[m.type],h=G.height(m);
  w=M&&M.idle?M.idle[1]/M.h*h*.7:h*.52;w=Math.max(17,Math.min(h*1.1,88,w));BW.set(m.type,w);return w}
C.width=bw;
/* from how far a melee monster strikes: the old distance, longer by a share of its own width, never more than K.far tiles */
const reach=(m,dx,dy)=>{const r=G.stop(dx||.01,dy)+G.bodyR(m),d=Math.hypot(dx,dy)||.01,X=(dx-dy)*G.HW,Y=(dx+dy)*G.HH;return Math.max(r,Math.min(K.far,r+K.rb*bw(m)/(Math.hypot(X,Y)/d||1)))};
const RD=(m,dx,dy)=>m.t.ranged||reach(m,dx,dy);C.reach=m=>RD(m,m.x-G.P.x,m.y-G.P.y);
/* how far apart two places are on screen (px); depth counts a little more, since it is drawn half as long */
const gap=(ax,ay,bx,by)=>{const u=ax-bx,v=ay-by,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk;return Math.sqrt(X*X+Y*Y)};
const BIG=40;let KK=1;/* less than 1 in a large crowd: they stand closer */
/* the ground one body takes: an ordinary one up to BIG px, a large one (ogre, golem) more, up to K.big */
const body=m=>{const w=bw(m);return w<=BIG?w:Math.min(K.big,BIG+(w-BIG)*.6)};
const want=(a,b)=>Math.max(K.min,(body(a)+body(b))*.5*K.sp*(bw(a)>BIG&&bw(b)>BIG?Math.max(KK,K.kb):KK));
/* is there room to stand at (x,y)? Whoever stands keeps its place; of those on their way, whoever is nearer to a place has it */
function room(m,x,y,my,f){f=f||1;for(const o of ALL){if(o===m)continue;let ox=o.x,oy=o.y;const g=o._g;
    if(g&&!o._ho){if(Math.hypot(g[0]-ox,g[1]-oy)>my)continue;ox=g[0];oy=g[1]}else if(!o._ho&&o._cw)continue;
    if(gap(x,y,ox,oy)<want(m,o)*f)return false}return true}
/* the strip of ground right before the hero, where a body would cover the hero: taken last. Wider for a large one */
const front=(x,y,m)=>{const w=m?bw(m):0,L=w>BIG,u=x-G.P.x,v=y-G.P.y,X=Math.abs((u-v)*G.HW),Y=(u+v)*G.HH;return X<(L?w*K.fx:15)&&Y>0&&Y<(L?50:26)?L?2:.7:0};
/* its own distance to stop at, as a share of its reach */
const mine=(m,r)=>m.t.ranged?r*(.82+.14*m._cr):m===TG0?Math.max(.55,Math.min(r*.56,G.swing(m)-.1)):r*(K.near-K.var*m._cr);
/* a free place to strike from, the one with the shortest way round; null: none */
function place(m){const P=G.P,dx=m.x-P.x,dy=m.y-P.y,d=Math.hypot(dx,dy)||.01,a0=Math.atan2(dy,dx);let b=null,bc=1e9;
  for(let k=0;k<31;k++){const da=((k+1)>>1)*.205*(k&1?1:-1)*(m._cr<.5?1:-1);if(Math.abs(da)*.8>=bc)break;const cx=Math.cos(a0+da),cy=Math.sin(a0+da),R=RD(m,cx,cy),r0=mine(m,R);
    for(let j=0;j<3;j++){const r=j===0?r0:j===1?R*K.near:R*.7,x=P.x+cx*r,y=P.y+cy*r,w=Math.abs(da)*Math.min(d,r+.6)+Math.abs(d-r)*.8;
      const c=w+front(x,y,m)+(j?.45:0)+(m._v>.3?Math.abs(turn(Math.atan2(y-m.y,x-m.x),m._hd))*K.keep:0);if(c>=bc||K.nf&&bw(m)>BIG&&front(x,y,m)||m._no>now&&Math.hypot(P.x+m._nx-x,P.y+m._ny-y)<.7||!G.free(x,y,.3,true)||!room(m,x,y,w)||!G.los(x,y,P.x,P.y))continue;b=[x,y];bc=c}}
  return b}
/* no place left: somewhere behind the others, near where it is */
function waitAt(m){const P=G.P,dx=m.x-P.x,dy=m.y-P.y,d=Math.hypot(dx,dy)||.01,a0=Math.atan2(dy,dx);let b=null,bc=1e9;
  for(let k=0;k<25;k++){const da=((k+1)>>1)*.26*(k&1?1:-1),cx=Math.cos(a0+da),cy=Math.sin(a0+da),R=m.t.ranged||reach(m,cx,cy);
    for(let j=0;j<8;j++){const r=R+.25+j*.3,x=P.x+cx*r,y=P.y+cy*r,w=Math.hypot(x-m.x,y-m.y),c=w*.7+j*K.lay;if(c>=bc||K.nf&&bw(m)>BIG&&front(x,y,m)||!G.free(x,y,.3,true)||!room(m,x,y,w,Math.max(1,K.wk/KK))||!G.los(x,y,P.x,P.y))continue;b=[x,y];bc=c}}
  return b||[m.x,m.y]}
/* one step on its own feet towards (tx,ty), round whoever is in the way. false: no way for now, it stands */
const OFF=[0,.4,-.4,.8,-.8,1.2,-1.2,1.65,-1.65];
function step(m,tx,ty,dt,bd){const P=G.P,sp=G.speed(m),ex=tx-m.x,ey=ty-m.y,D=Math.hypot(ex,ey);if(D<.01)return true;if(m._st>now)return false;/* once stopped it stands a moment, no shuffling */const a0=Math.atan2(ey,ex),L=Math.min(K.look,D),hd=m._v>.05?m._hd:a0;let ba=null,bc=9;
  for(const o of OFF){const a=a0+o,t=Math.abs(o)*.6+Math.abs(turn(a,hd))*.35+(m._sd&&o*m._sd<0?.3:0);if(t>=bc)continue;const x=m.x+Math.cos(a)*L,y=m.y+Math.sin(a)*L;
    if(!G.free(m.x+Math.cos(a)*.12,m.y+Math.sin(a)*.12,.3,true))continue;
    {const h=Math.hypot(x-P.x,y-P.y);if(h<.55&&h<Math.hypot(m.x-P.x,m.y-P.y))continue}
    let ok=true;const gh=m._gh>now;for(const q of ALL){if(q===m||gh&&!q._ho)continue;const g1=gap(x,y,q.x,q.y);let n=want(m,q)*(m===TG0?.35:bd||K.body);if(n<K.mb&&m!==TG0)n=K.mb;if(gh)n=Math.min(n,K.gm);/* even one that squeezes past never goes in between those who stand *//* the one the hero fights gets through more easily */if(g1<n){const g0=gap(m.x,m.y,q.x,q.y);if(g1<g0){/* walking the same way: only keep behind it */ok=false;break}}}
    if(ok){ba=a;bc=t}}
  if(ba==null){m._v=0;m._st=now+K.stop;return false}
  const o=turn(ba,a0);m._sd=Math.abs(o)>.2?Math.sign(o):0;const e=turn(ba,hd),w=11*dt;m._hd=Math.abs(e)<=w?ba:hd+Math.sign(e)*w;
  m._v=Math.min(1,(m._v||0)+dt/.12);const v=sp*m._v*(Math.abs(e)>1?.35:1),s=Math.min(v*dt,D);G.move(m,Math.cos(m._hd)*s,Math.sin(m._hd)*s,.3,true);m._mvd=1;return true}
const turn=(a,b)=>{let e=a-b;while(e>Math.PI)e-=6.2832;while(e<-Math.PI)e+=6.2832;return e};
/* it stops farther out than it used to: its first blow waits as long as the rest of the way would have taken, so blows start no earlier than before */
const late=(m,d)=>{if(m.t.ranged)return;const w=(d-G.stop(m.x-G.P.x||.01,m.y-G.P.y))/G.speed(m);if(w>0)m.cd=Math.max(m.cd,Math.min(w*K.late,K.lcap))};
const settle=(m,h)=>{m._ho=h;m._ht=now;m._hx=G.P.x;m._hy=G.P.y;m._g=null;m._v=0;m._sd=0;m._bl=0;m._rt=0;m._ck=now+.35+m._cr*.4;m.stuck=0;m.path=null};
const leave=m=>{m._ho=0;m._g=null;m._gt=0;m._rt=0};
/* after a running hero each keeps to its own lane beside the others, so they come on as a loose group and not to one point */
function lane(m,dx,dy,t){const c=dx*-HV[4]+dy*HV[3],w=K.lane+K.lw*m._cr,k=Math.max(-w,Math.min(w,c)),x=-dx-HV[4]*k,y=-dy+HV[3]*k,l=Math.hypot(x,y);if(l>.3&&(x*-dx+y*-dy)>0){t[0]=x/l;t[1]=y/l}}
/* what a chasing monster does this moment. 0: it stands where it can strike. 2: anything else (it walks or waits), already done here */
C.go=function(m,dt,d){const P=G.P,dx=m.x-P.x,dy=m.y-P.y,R=RD(m,dx,dy);m._cw=1;m._mvd=0;if(m._cr==null){m._cr=((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1}
  /* the hero is running: a blow lands only from the old short distance, so running away works as before */const run=HV[2]>.12&&!m.t.ranged,by=run&&d<=G.stop(dx||.01,dy)+K.by;
  if(m._yu>now&&d<R+1.2){/* it has just stepped aside: it stays there for a moment */if(m._ho===1&&d<=R+K.slack&&(!run||by))return 0;m._v=0;return 2}
  if(m._ho){const see=d<=R+K.slack&&G.los(m.x,m.y,P.x,P.y);
    if(see&&m._ho===1&&!(m===TG0&&!m.t.ranged&&!(m.ak>0)&&d>G.swing(m)+.15&&!run&&Math.hypot(P.x-m._hx,P.y-m._hy)>.4)){/* its place: it stays, whoever comes (only the one the hero fights steps up when the hero has moved off) */if(run){if(by)return 0;if(m.ak>K.blow||(m===TG0?Math.hypot(P.x-m._hx,P.y-m._hy)<.08:d<=R+K.slack-K.hs))return 2;/* the hero runs off: after it, without waiting until it is far */m._rt+=dt;if(m!==TG0&&m._rt<.02+K.rt*m._cr)return 2;leave(m);return 2}m._rt=0;if(m.ak>0||!(now>m._ck))return 0;m._ck=now+.4;
      if(d<.4||squashed(m)){leave(m);return 2}
      /* a large one that has come to stand right before the hero because the hero was thrown back or stepped there: it walks once to a free place at the side, if there is one */
      if(K.kn&&bw(m)>BIG&&now>m._ht+.5&&front(m.x,m.y,m)&&(K.kn<.2||Math.hypot(P.x-m._hx,P.y-m._hy)>K.kn)){const g=place(m);if(g){leave(m);m.ak=0;m._g=g;m._gp=[P.x,P.y];m._gk=1;m._gt=now+.3;return 2}m._ck=now+1}return 0}
    if(m.ak>K.blow)return 2;/* the blow is finished first */
    if(see&&m._ho===2&&!run&&!(K.nf&&bw(m)>BIG&&front(m.x,m.y,m))){settle(m,1);return 0}
    if(m._ho===2){/* waiting behind the others */if(d<(m._wd||9)+.7&&!(now>m._ck))return 2;m._ck=now+.3+m._cr*.35;const g=!run&&d<R+4?place(m):null;if(!g&&d<(m._wd||9)+.7)return 2;leave(m);if(g){m._g=g;m._gp=[P.x,P.y];m._gk=1;m._gt=now+.3}}
    else{/* each sets off a little later than the next */m._rt+=dt;if(m._rt<.03+(m===TG0?0:K.go*m._cr))return 2;leave(m)}}
  m.ak=0;/* on its way: walks, no longer in the pose of its last blow */
  /* after a running hero: at the hero's heels it strikes when its turn has come (and stands for the blow), else it keeps up, without stopping and starting at every step */
  if(run){const q=d-G.stop(dx||.01,dy);if(by&&!(m.cd>0)&&G.los(m.x,m.y,P.x,P.y)){settle(m,1);return 0}if(q<.06)m._cl=1;else if(q>.4)m._cl=0;if(m._cl){m._v=0;return 2}}else m._cl=0;
  const see=!run&&d<R+2.6&&G.los(m.x,m.y,P.x,P.y);
  if(!see||m._by>now){/* still far, or round a corner: the old way of finding the way, walked with room between them */const x=m.x,y=m.y;m._g=null;G.chase(m,dt,d);const ux=m.x-x,uy=m.y-y,u=Math.hypot(ux,uy);if(u>.4)return 2;m.x=x;m.y=y;
    const t=u>1e-5?[ux/u,uy/u]:[-dx/d,-dy/d];if(run&&m!==TG0&&d<7&&u>1e-5&&t[0]*-dx/d+t[1]*-dy/d>.95)lane(m,dx,dy,t);if(!step(m,x+t[0],y+t[1],dt,m===TG0?0:K.fol)){m._bl=(m._bl||0)+dt;if(m._bl>.7){m._bl=0;m._gh=now+.5}}else m._bl=0;return 2}
  /* near: at the distance it likes, with room, it stops at once */
  if(d<=mine(m,R)+.02&&d>.5&&!front(m.x,m.y,m)&&room(m,m.x,m.y,0)){late(m,d);settle(m,1);return 0}
  if(!m._g||now>m._gt){const g=m._g,mv=g?Math.hypot(P.x-m._gp[0],P.y-m._gp[1]):9;
    if(mv>.25||m._gk!==1||!room(m,g[0],g[1],Math.hypot(g[0]-m.x,g[1]-m.y))){const n=place(m);m._gk=n?1:2;m._g=n||(g&&mv<.25&&m._gk===2&&room(m,g[0],g[1],9)?g:waitAt(m));m._gp=[P.x,P.y]}m._gt=now+.22+m._cr*.12}
  const g=m._g;if(Math.hypot(g[0]-m.x,g[1]-m.y)<.05){const k=m._gk;late(m,d);settle(m,k);m._wd=d;return k===1&&d<=R+K.slack?0:2}
  /* no nearer to it for a while: the others leave no way through. It gives that place up for some time and waits where it is */
  const gl=Math.hypot(g[0]-m.x,g[1]-m.y);if(!(m._pt>now-.2)||gl<m._pd-.12||Math.hypot(P.x-m._px,P.y-m._py)>.3){m._pd=gl;m._pn=now;m._px=P.x;m._py=P.y}m._pt=now;
  if(now-m._pn>1){m._pn=now;m._no=now+5;m._nx=g[0]-P.x;m._ny=g[1]-P.y;if(room(m,m.x,m.y,0)){settle(m,2);m._wd=d;m._ck=now+.8;return 2}m._g=null;m._gt=0;m._gh=now+.6;return 2}
  const w=round(m,g);if(!step(m,w[0],w[1],dt)){m._bl+=dt;m._gt=Math.min(m._gt,now+.12);if(m._bl>.45){m._bl=0;/* no way through: if it can stand here it waits here, else it squeezes past */if(room(m,m.x,m.y,0)){settle(m,2);m._wd=d}else m._gh=now+.6}}
  else m._bl=Math.max(0,(m._bl||0)-dt*2);
  return 2};
/* the way to a place on another side leads round the others, not through them */
function round(m,g){const P=G.P,dx=m.x-P.x,dy=m.y-P.y,a=Math.atan2(dy,dx),e=turn(Math.atan2(g[1]-P.y,g[0]-P.x),a);if(Math.abs(e)<K.det)return g;
  let r=Math.hypot(dx,dy);r=Math.max(r,RD(m,dx,dy)+(bw(m)>BIG?K.rw:.35));if(m.t.ranged)return g;const b=a+Math.sign(e)*K.det,x=P.x+Math.cos(b)*r,y=P.y+Math.sin(b)*r;return G.free(x,y,.3,true)?[x,y]:g}
/* set down on top of another (after a leap, a rush or a gale): the later one looks for a place of its own */
function squashed(m){for(const o of ALL)if(o!==m&&o._ho===1&&o._ht<=m._ht&&gap(m.x,m.y,o.x,o.y)<want(m,o)*.45)return true;return false}
C.begin=function(mobs,dt){now+=dt;ALL.length=0;const P=G.P;TG0=G.target();let S=0;
  for(const m of mobs){if(m.pk||m.dead||m.t.guard||Math.abs(m.x-P.x)+Math.abs(m.y-P.y)>30){if(m._cw){m._cw=0;leave(m)}continue}ALL.push(m);
    if(m.st!=='chase'||m.t.boss){if(m._cw){m._cw=0;leave(m)}continue}
    if(Math.abs(m.x-P.x)+Math.abs(m.y-P.y)<8&&!m.t.ranged){const w=Math.min(bw(m),BIG);S+=w*w}
    if(m._cw&&(m.act||m.x!==m._rx||m.y!==m._ry)){/* a skill or a gale takes it elsewhere: there it looks round anew */if(m.x!==m._rx||m.y!==m._ry)leave(m)}}
  const k=Math.max(K.kmin,Math.min(1,Math.sqrt(K.fit/(S/576||1))));KK+=(k-KK)*Math.min(1,dt*2)};
K.fit=9;K.kmin=.62;
C.end=function(dt){const P=G.P,vx=P.x-HV[0],vy=P.y-HV[1],v=Math.hypot(vx,vy);HV[0]=P.x;HV[1]=P.y;if(v>1e-4&&v<1){HV[3]=vx/v;HV[4]=vy/v}HV[2]=v/dt>.8&&v<1&&!P.pend/* not when stepping up to its target */?HV[2]+dt:0;
  if(HV[2]>.2)for(const m of ALL)if(m._cw&&!m.act&&!(m.ak>.62)&&m!==TG0)yield_(m,vx/v,vy/v,dt);
  for(const m of ALL)if(m._cw){if(m._mvd){const e=Math.cos(m._hd)-Math.sin(m._hd);if(Math.abs(e)>.1)m.face=e>=0?1:-1}m._rx=m.x;m._ry=m.y}};
/* the hero is never blocked. When the hero keeps running at a monster, it takes a step aside, square to the hero's course, and stays there */
const HV=[0,0,0,1,0],FEET=.42;
function yield_(m,ux,uy,dt){const P=G.P,px=m.x-P.x,py=m.y-P.y,a=px*ux+py*uy,c=px*-uy+py*ux;if(a<-.2||a>1.1||Math.abs(c)>=FEET)return;const k=(c||m._cr-.5)>0?1:-1,s=Math.min(FEET-Math.abs(c),Math.max(3,G.speed(m)*1.5)*dt);
  m.ak=0;m._yu=now+K.yt;m._ht=now;G.move(m,-uy*k*s,ux*k*s,.3,true);m._hd=Math.atan2(ux*k,-uy*k);m._mvd=1}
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
const TG=64,TP=1.4,PK={m:.45,cur:1.15,s:5,own:2,c:3.5,r:14},PM={m:.45,cur:1.15,s:2.5,own:12,c:12,r:2.5};let TK=null,TX=null;C.PK=PK;C.PM=PM;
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
