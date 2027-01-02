//# allFunctionsCalledOnLoad
/* the line above (R20): this file is compiled whole while it loads, away from the main thread, and not function by function in the first moments of the first fight. Nothing is run ahead of time. Browsers that do not know it pass over it */
/* 손맛 온라인 · 전투 공간 점유 엔진 (world/space.js, B-101 시안. 기본 꺼짐. 설계: docs/crowd-space-design.md)
   켜기: ?space=s (S안: 지금 사거리 그대로), ?space=e12, e13, e14 (E안: 중심 거리 1.2, 1.3, 1.4칸까지. e 는 e14). 네 가지는 근접 사거리만 다르고 나머지 규칙은 모두 같다.
   끄면 이 파일의 코드는 불리지 않는다. ?crowd=1 은 지난 안(crowd.js).
   몸 하나가 땅의 자리 하나를 차지한다. 위치는 m.x, m.y 하나뿐이고 그림, 공격, 광역기, 선택이 같은 값을 쓴다.
   우선순위: 1 캐릭터와 몬스터는 서로의 몸을 지나가지 못한다 (막히면 몸을 따라 돌아가고, 둘러싸이면 밀어서 틈을 낸다: S.hero)  2 몬스터는 스스로 남의 자리에 들어가지 않는다  3 때리는 동안 발을 떼지 않는다  4 선 몬스터는 자리를 지킨다
   차례: 접근 -> 자리 맡음 -> 자리 잡음 -> 공격. 자리가 없으면 대기, 빈자리가 나면 가까운 몬스터부터 들어간다.
   능력치, 공격 속도, 피해, 그림은 건드리지 않는다. */
(function(){'use strict';
const C=window.CROWD;if(!C)return;
const FAR=Object.freeze({s:0,e12:1.2,e13:1.3,e14:1.4}),nm=q=>q==='e'?'e14':FAR[q]!=null?q:'s';/* farthest centre distance of a melee blow, tiles; 0: exactly the game's own */
const Q0=/[?&]space=/.test(location.search)?(/[?&]space=(s|e1[234]|e)\b/.exec(location.search)||[])[1]||'':window.SPACE_DEFAULT||'';/* SPACE_DEFAULT: set by the page of the test build; ?space=0 is off */
const S=window.SPACE={on:!!Q0,mode:nm(Q0),far:FAR};
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,hyp=Math.hypot,abs=Math.abs;
/* wf: how near one may walk past another (share of the full ground, never changes with numbers); flow: squares of the shared map of ways made in a 60th of a second; plan: requests worked off per second; work: how much looking for places fits into a 60th of a second (bodies compared), the rest waits for the next frame */
const K=S.K={flow:1500,yk:1.15,wf:.9,wr:1,soft:.35,hide:16,seen:.2,hw:4,cov:.35,inn:.5,look:.55,hold:.9,give:.5,life:4,plan:120,work:600,cap:600,air:8,wait:3.4,side:.9,bw:1.5,throw:9,fly:12,over:6,shift:.35,lane:.35,lw:.95,blow:.28,late:.35,lcap:.25,rot:.12,minr:7,close:1,dead:.6,vent:1,gapt:2,exit:1,pick:1,leaps:2,casts:2,risk:0,mark:1.5,rest:1.6,ot:.9,jam:.9,gap:.2,quiet:.5,last:1.2,wait2:4.8,
  /* the same for S and every E: width of the hero's ground, how much of a low monster's height stays free in front of the hero, where on the way in it likes to stop */
  hero:22,spin:9,wgap:1.16,wvar:2,qw:1.3,qv:.45,row:1,rowd:.45,rowr:5,detour:0,again:1.5,back:6,next:2.4,hf:1,fh:.85,fmin:.6,fy:.5,near:.97,var:.2};
const N0=()=>({plan:0,way:0,raster:0,settle:0,unsettle:0,expire:0,yield:0,over:0,loose:0,hero:0,fix:0,jump:0,refused:{},tight:0,turnwait:0,held:0,forced:{}});
S.stat=N0();S.reset=()=>{S.stat=N0()};S.log=null;/* a function(kind,m) for the overlay */
let G=null,now=0,TG=null,layer=null,ver=1,vac=1,ids=0;const ALL=[],MV=[];
/* R11: exact-tag query memo, reset at each synchronous begin. No terrain
   result survives to the next frame or any externally driven S.go call.
   The adapter must explicitly guarantee pure terrain/LOS reads in begin. */
const R11MEMO=!/[?&]r11memo=0\b/.test(location.search),R11FIELD=!/[?&]r11field=0\b/.test(location.search),R11HEAP=!/[?&]r11heap=0\b/.test(location.search);
const Q11N=8192,Q11M=Q11N-1;
const QF11={x:new Float64Array(Q11N),y:new Float64Array(Q11N),tag:new Uint32Array(Q11N),v:new Uint8Array(Q11N)};
const QL11={x:new Float64Array(Q11N),y:new Float64Array(Q11N),bx:new Float64Array(Q11N),by:new Float64Array(Q11N),tag:new Uint32Array(Q11N),v:new Uint8Array(Q11N)};
let q11gen=0,q11free=null,q11los=null,q11fh=0,q11fm=0,q11lh=0,q11lm=0;
const hash11=(x,y)=>{const h=Math.imul((x*65536)|0,0x9e3779b1)^Math.imul((y*65536)|0,0x85ebca6b);return(h^(h>>>16))>>>0};
function free11(x,y){const q=QF11,i=hash11(x,y)&Q11M;if(q.tag[i]===q11gen&&Object.is(q.x[i],x)&&Object.is(q.y[i],y)){q11fh++;return !!q.v[i]}
  const v=q11free.call(G,x,y);q11fm++;q.x[i]=x;q.y[i]=y;q.v[i]=v?1:0;q.tag[i]=q11gen;return v}
function los11(x,y,bx,by){const q=QL11,i=(hash11(x,y)^Math.imul(hash11(bx,by),31))&Q11M;if(q.tag[i]===q11gen&&Object.is(q.x[i],x)&&Object.is(q.y[i],y)&&Object.is(q.bx[i],bx)&&Object.is(q.by[i],by)){q11lh++;return !!q.v[i]}
  const v=q11los.call(G,x,y,bx,by);q11lm++;q.x[i]=x;q.y[i]=y;q.bx[i]=bx;q.by[i]=by;q.v[i]=v?1:0;q.tag[i]=q11gen;return v}
function begin11(){if(++q11gen>=4294967295){QF11.tag.fill(0);QL11.tag.fill(0);q11gen=1}q11free=G.free;q11los=G.los;q11fh=q11fm=q11lh=q11lm=0;G.free=free11;G.los=los11}
function end11(){G.free=q11free;G.los=q11los;q11free=q11los=null;S.stat.r11FreeHit=(S.stat.r11FreeHit||0)+q11fh;S.stat.r11FreeMiss=(S.stat.r11FreeMiss||0)+q11fm;S.stat.r11LosHit=(S.stat.r11LosHit||0)+q11lh;S.stat.r11LosMiss=(S.stat.r11LosMiss||0)+q11lm}


let was=false;
S.init=g=>{G=g;was=C.on;if(S.on)C.on=true/* drawing and choosing by sight come from crowd.js */};S.all=ALL;
/* ---------- sizes ---------- */
const META={},FT=new Map();let META16=0;S.badMeta=[];S.noMeta=[];/* kinds met in the game without a line in the table: they get a round ground guessed from the picture, and that is said aloud */
/* one line of the table is used only if all of it makes sense */
S.checkMeta=(k,q)=>{const n=v=>typeof v==='number'&&v>0&&v<400,e=[];if(!q||typeof q!=='object')return['없음'];for(const f of['ground','trunk','tall','arm'])if(!n(q[f]))e.push(f);if(!Array.isArray(q.pic)||q.pic.length!==8||!q.pic.every(n))e.push('pic');if(q.long!=null&&(!Array.isArray(q.long)||q.long.length!==2||!q.long.every(n)||q.long[1]<q.long[0]))e.push('long');if(q.miss!=null&&(!Array.isArray(q.miss)||q.miss.length!==16||!q.miss.every(v=>v>=0&&v<100)))e.push('miss');if(q.tip!=null&&(!Array.isArray(q.tip)||q.tip.length!==16||!q.tip.every(n)))e.push('tip');for(const f in q)if(!['ground','trunk','tall','arm','pic','long','miss','tip'].includes(f))e.push('모르는 항목 '+f);return e};
S.meta=(k,q)=>{const e=S.checkMeta(k,q);if(e.length){S.badMeta.push(k+': '+e.join(', '));console.warn('spacemeta',k,e.join(', '));return false}META[k]=q;FT.delete(k);META16++;return true};
for(const k in window.SPACEMETA||{})S.meta(k,window.SPACEMETA[k]);
/* the ground a body takes: a capsule along the way it faces, r: half its width, c: half the length of its middle line. Those on two feet are round (c 0) */
const shp=m=>{let w=FT.get(m.type);if(w==null){const q=META[m.type],e=q&&q.long;if(!q&&S.on&&!S.noMeta.includes(m.type)){S.noMeta.push(m.type);console.warn('spacemeta',m.type,'표에 없음: 그림 폭으로 어림합니다')}w=e?{r:Math.max(K.minr,e[0]/2),c:Math.max(0,(e[1]-e[0])/2)}:{r:Math.max(K.minr,(q?q.ground:C.width(m)*.75)/2),c:0};FT.set(m.type,w)}return w};S.shape=shp;
const foot=m=>shp(m).r*2;S.foot=foot;
/* the picture's whole width when it stands at angle a and faces the hero */
const full=(m,a)=>{const q=META[m.type];return q?q.pic[G.dir(a+Math.PI)]:foot(m)*1.2};
S.wide=m=>full(m,Math.atan2(m.y-G.P.y,m.x-G.P.x));
/* other players near (G.folk): they stand in the table as bodies as wide as the hero's own, so that monsters go round them too. They come and go as the server says, so nothing here moves them, a monster that stands does not leave its place because one walks up to it, and the hero passes them freely */
META._folk={ground:K.hero,trunk:K.hero,tall:50,arm:1,pic:[30,30,30,30,30,30,30,30]};const FOLK=[];let folkN=0,folkT=0;
/* another player who stands in a narrow way (under 2.6 tiles) would keep a hero behind him out of every monster's reach. Whoever has stood right before him for 1.2 s, with no room to pass on either side, walks through that one player, as they all do in the game today, until it is past.
   It is a matter between one monster and one player: everybody else goes on meeting his body, and no monster ever takes ground inside it (open, wrong). In the open he is a body as ever. ?folkcork=0: always a body */
const CORK=!/[?&]folkcork=0\b/.test(location.search);let SKIP=null,SKM=null;/* whom the one that moves now walks through, and which one that is */
/* is it a narrow way he stands in: along the narrowest line through him there is a wall on BOTH sides, less than two tiles apart. A single wall beside open ground is none */
function strait0(o){o.nx=o.x;o.ny=o.y;let b=9;for(let k=0;k<16;k++){const a=k*Math.PI/16,c=cos(a),e=sin(a);let l=0,w=0;for(const q of ONE){let r=.1;while(r<=2&&G.free(o.x+c*q*r,o.y+e*q*r))r+=.1;if(r<=2)w++;l+=r-.1}if(w===2&&l<b-.01){b=l;o.nu=c;o.nv=e}}o.nw=b<2/* the way measured for the middle of a body: .3 on either side is the body's own */}
/* is there a way round him that nobody has shut? From where m stands, through every place it may stand on within three tiles of him, to the far side of him; those who have settled there are walls as well. The look costs little, because only one that has waited for more than a second asks, and the answer holds for a second */
const DG=.16,DN=41,DM=new Uint8Array(DN*DN),DQ=new Uint16Array(DN*DN),DB=[];
function detour(o,m){const h=(DN-1)/2,n=need(m,o)*K.wf,ax=-o.nv,ay=o.nu;let side=(m.x-o.x)*ax+(m.y-o.y)*ay;if(abs(side)<.25){const c=m.st==='return'?[m.hx,m.hy]:[G.P.x,G.P.y];side=-((c[0]-o.x)*ax+(c[1]-o.y)*ay)}side=side<0?-1:1;
  DM.fill(0);let H=0,T=0;const near_=near(o.x,o.y,4.5,DB).filter(q=>q!==m&&q!==o&&!q.dead&&!q.pk&&(q.folk||q._sp.h));
  const put=(i,j)=>{if(i<0||j<0||i>=DN||j>=DN)return;const c=j*DN+i;if(DM[c])return;DM[c]=1;const x=o.x+(i-h)*DG,y=o.y+(j-h)*DG;if(!G.free(x,y)||gap(x,y,o.x,o.y)<n)return;for(const q of near_)if(gap(x,y,q.x,q.y)<need(m,q)*K.wf&&gap(x,y,q.x,q.y)<S.sep(m,q))return;DM[c]=2;DQ[T++]=c};
  const si=Math.round((m.x-o.x)/DG+h),sj=Math.round((m.y-o.y)/DG+h);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)put(si+a,sj+b);
  while(H<T){const c=DQ[H++],i=c%DN,j=(c-i)/DN;if(-side*((i-h)*ax+(j-h)*ay)*DG>1.1)return true;put(i+1,j);put(i-1,j);put(i,j+1);put(i,j-1)}return false}
/* one on its way home is held up by somebody who has settled in the narrow way (an archer who shoots from there, one who waits): that one steps to the nearest ground from where it fights on as before and the way past it is open. Never during a blow or a shot, and only when the flood shows that the way really opens */
const HBL=[],HPT=[0,0],DF=new Int16Array(DN*DN);
function through(m,o,cx,cy,T){const h=(DN-1)/2,n=need(m,o)*K.wf;DM.fill(0);let H=0,E=0;const L=near(m.x,m.y,4.5,DB).filter(q=>q!==m&&q!==o&&!q.dead&&!q.pk&&(q.folk||q._sp.h));
  let F=-1;const put=(i,j)=>{if(i<0||j<0||i>=DN||j>=DN)return;const c=j*DN+i;if(DM[c])return;DM[c]=1;const x=m.x+(i-h)*DG,y=m.y+(j-h)*DG;if(!G.free(x,y)||gap(x,y,cx,cy)<n)return;for(const q of L)if(gap(x,y,q.x,q.y)<need(m,q)*K.wf&&gap(x,y,q.x,q.y)<S.sep(m,q))return;DM[c]=2;DF[c]=F;DQ[E++]=c};
  put(h,h);if(!E){DM[h*DN+h]=2;DF[h*DN+h]=-1;DQ[E++]=h*DN+h}while(H<E){const c=DQ[H++],i=c%DN,j=(c-i)/DN;if(hyp(m.x+(i-h)*DG-T[0],m.y+(j-h)*DG-T[1])<.3){const R=[];for(let k=c;k>=0;k=DF[k])R.push([m.x+(k%DN-h)*DG,m.y+((k-k%DN)/DN-h)*DG]);return R.reverse()}F=c;put(i+1,j);put(i-1,j);put(i,j+1);put(i,j-1)}return false}
function letpass(m,h){/* where it wants to be: two tiles and a half on along its way */let x=m.x,y=m.y,d=2.5;for(const q of h.L&&h.L.length?h.L:[[m.hx,m.hy]]){const a=q[0]-x,b=q[1]-y,l=hyp(a,b);if(l>=d){x+=a/l*d;y+=b/l*d;d=0;break}x=q[0];y=q[1];d-=l}const T=HPT;T[0]=x;T[1]=y;if(!G.free(x,y))return;const u=x-m.x,v=y-m.y,U=hyp(u,v)||1;
  let o=null,bd=1.7;for(const q of near(m.x,m.y,3,HBL)){const s=q._sp;if(q===m||q.folk||q.dead||q.pk||q.t.boss||q.act||q.ak>0||q.st!=='chase'||s.air||!(s.h===1&&q.t.ranged||s.h===2)||s.ls>now)continue;const e=S.sep(m,q)/need(m,q);if(e<bd&&((q.x-m.x)*u+(q.y-m.y)*v)/U>0){bd=e;o=q}}if(!o)return;const W=through(m,o,o.x,o.y,T);if(W){/* there is room beside him and it only pushes at the wrong shoulder: it is shown the way, step by step */if(W.length>2){const N=[];for(let i=2;i<W.length;i+=2)N.push(W[i]);const L=h.L||[];h.L=N.concat(L.filter(q=>hyp(q[0]-m.hx,q[1]-m.hy)<hyp(T[0]-m.hx,T[1]-m.hy)-.2));if(!h.L.length||hyp(h.L[h.L.length-1][0]-m.hx,h.L[h.L.length-1][1]-m.hy)>.01&&!L.length)h.L.push([m.hx,m.hy]);h.nt=now+N.length*DG*2/Math.max(.3,m.t.spd*1.4)+.6;h.as=h.nt;h.bt=now;h.b=1e9;S.stat.letway=(S.stat.letway||0)+1}return}
  const s=o._sp,R=G.P,rg=o.t.ranged;S.stat.letask=(S.stat.letask||0)+1;s.ls=now+2;const k0=s.h;for(let r=.3;r<=2.41;r+=.3)for(let k=0;k<12;k++){const a=(k+s.cr)*Math.PI/6,X=o.x+cos(a)*r,Y=o.y+sin(a)*r;if(!G.free(X,Y)||gap(X,Y,m.x,m.y)<need(m,o)*K.wf)continue;if(rg&&k0===1&&(hyp(X-R.x,Y-R.y)>rg-.15||!G.los(X,Y,R.x,R.y)))continue;s.h=0;const ok=open(o,X,Y)&&reach(o,[X,Y]);s.h=k0;if(!ok||!through(m,o,X,Y,T))continue;leave(o);take(o,[X,Y]);S.stat.letpass=(S.stat.letpass||0)+1;return}}
/* every pair has its own notes: where the monster stood when this player last looked, and how often it had not got on. Whoever dies, leaves or changes the floor is not in the next list */
function cork(o){if(now<(o.ct||0))return;o.ct=now+.3;if(o.nx==null||hyp(o.x-o.nx,o.y-o.ny)>.2){strait0(o);o.cw=null}
  const W=o.cw,N=new Map();for(const m of near(o.x,o.y,3.5,CB)){const s=m._sp;if(m.folk||m.pk||m.dead||s.air||m.t.boss||m.act||m.ak>0||m.st!=='chase'&&m.st!=='return')continue;const e=S.sep(m,o)/need(m,o),chase=m.st==='chase';let p=W&&W.get(m);if(!p||now-p.t>1)p={x:m.x,y:m.y,t:now,n:0,on:0};else{p.n=hyp(m.x-p.x,m.y-p.y)<.06?p.n+1:p.n*.5;if(!p.n)p.dt=0;p.x=m.x;p.y=m.y;p.t=now}N.set(m,p);
    /* he has walked onto one that stands: it takes a step aside between two blows */
    p.on=e<.75&&s.on&&(s.h===1||s.h===2)?p.on+1:0;if(p.on>1&&!(s.fa2>now)){p.on=0;s.fa2=now+1.5;S.stat.folkAside=(S.stat.folkAside||0)+1;aside1(m,s.h);continue}
    if(!CORK||!o.nw||s.h===1||s.h===3||chase&&hyp(m.x-G.P.x,m.y-G.P.y)<2||e>1.6||!(p.n>=4||p.n>=1&&o.ch>now)||s.ig&&s.ig.includes(o))continue;if(!(p.dt>now)){p.dt=now+1;p.dw=detour(o,m);if(p.dw)S.stat.detour=(S.stat.detour||0)+1}if(p.dw)continue;
    (s.ig||(s.ig=[])).push(o);(s.igt||(s.igt=new Map())).set(o,{x:o.x,y:o.y,in:false,t:now+1.5});o.ch=now+3;S.stat.cork=(S.stat.cork||0)+1}o.cw=N}
const CB=[];
/* it ends for this pair in the moment it is past (they have touched and are apart again), when he has moved on, or when a second and a half have gone by without a touch. Nothing of it is left on open ground */
function passing(m){const s=m._sp,L=s&&s.ig;if(!L)return null;if(m.dead||!s.in){s.ig=null;s.igt=null;return null}for(let i=L.length;i--;){const o=L[i],e=s.igt.get(o),t=o._sp.in&&FOLK.includes(o)&&S.sep(m,o)<need(m,o)*1.02;if(t)e.in=true;if(!o.nw||hyp(o.x-e.x,o.y-e.y)>.2||(e.in?!t:now>e.t)){L.splice(i,1);s.igt.delete(o)}}if(!L.length){s.ig=null;return null}return L}
function folk(){FOLK.length=0;if(!G.folk)return;let mv=false;for(const r of G.folk()){const x=r.dx,y=r.dy;if(!isFinite(x)||!isFinite(y)||r.v&&r.v.h<=0||abs(x-G.P.x)+abs(y-G.P.y)>24)continue;const o=r._sb||(r._sb={type:'_folk',folk:true,t:{boss:true,guard:true,spd:0},x,y,hx:0,hy:0,ph:0,ak:0,st:'idle'}),s=st(o);o.x=x;o.y=y;s.in=1;s.on=0;FOLK.push(o);add(o);if(hyp(x-s.rx,y-s.ry)>.25)mv=true}
  BIG=Math.max(BIG,FOLK.length?K.hero*.5:0);if(FOLK.length!==folkN||mv&&now-folkT>.3){folkN=FOLK.length;folkT=now;for(const o of FOLK){o._sp.rx=o.x;o._sp.ry=o.y}ver++}for(const o of FOLK)cork(o)}
const tall=m=>{const q=META[m.type];return q?q.tall:G.height(m)};
const need=(a,b)=>shp(a).r+shp(b).r;S.need=need;
/* distance on the ground as it looks on screen (px); depth counts K.yk times */
const gap=(ax,ay,bx,by)=>{const u=ax-bx,v=ay-by,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk;return Math.sqrt(X*X+Y*Y)};S.gap=gap;
/* its middle line as a half vector on screen [VX,VY], when it faces along (u,v) on the ground */
let VX=0,VY=0;const vec=(m,u,v)=>{const c=shp(m).c;if(!c){VX=VY=0;return}const X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,l=Math.sqrt(X*X+Y*Y)||1;VX=X/l*c;VY=Y/l*c};
/* R8: same clamp and floating point operations; reuse the line length for both endpoints. */
const pt2L=(x,y,qx,qy,l)=>{const u=l?(x*qx+y*qy)/l:0,t=u>1?1:u<-1?-1:u,a=x-qx*t,b=y-qy*t;return a*a+b*b};
const pt2=(x,y,qx,qy)=>pt2L(x,y,qx,qy,qx*qx+qy*qy);
/* squared distance between two middle lines: one round 0 with half vector p, one round (X,Y) with half vector q */
function sd2(X,Y,px,py,qx,qy){const a=px||py,b=qx||qy;if(!a&&!b)return X*X+Y*Y;if(!a)return pt2(-X,-Y,qx,qy);if(!b)return pt2(X,Y,px,py);
  const D=px*qy-py*qx;if(D){const e=(X*qy-Y*qx)/D,t=(X*py-Y*px)/D;if(abs(e)<=1&&abs(t)<=1)return 0}
  const p2=px*px+py*py,q2=qx*qx+qy*qy;return Math.min(pt2L(X+qx,Y+qy,px,py,p2),pt2L(X-qx,Y-qy,px,py,p2),pt2L(px-X,py-Y,qx,qy,q2),pt2L(-px-X,-py-Y,qx,qy,q2))}
/* how far apart the middle lines are (px): m at (x,y) with half vector p, the other at (ox,oy) with q. Less than need(): the bodies are in one another */
const sep=(x,y,px,py,ox,oy,qx,qy)=>{const u=ox-x,v=oy-y;return Math.sqrt(sd2((u-v)*G.HW,(u+v)*G.HH*K.yk,px,py,qx,qy))};
S.sep=(a,b)=>{const p=a._sp,q=b._sp;return sep(a.x,a.y,p.px,p.py,b.x,b.y,q.px,q.py)};
/* the same for any version of the game (for measuring): there everybody is taken to face the hero */
S.sepAny=(a,b)=>{if(a._sp&&b._sp)return S.sep(a,b);vec(a,G.P.x-a.x,G.P.y-a.y);const x=VX,y=VY;vec(b,G.P.x-b.x,G.P.y-b.y);return sep(a.x,a.y,x,y,b.x,b.y,VX,VY)};
/* the hero's own ground: a circle K.hero wide. hs: how far the hero's middle is from m's middle line, nh: how far it has to be. Neither walks further into the other than K.hf of it */
const nh=m=>shp(m).r+K.hero*.5;
/* one who is nearer to the viewer hides the hero's legs with its head and shoulders: on that side it has to be further off, by as much as it is tall (FQ: how much shorter the depth counts there) */
const FQ=new Map(),fq=m=>{if(m._sp&&m._sp.nar)return 1;let f=FQ.get(m.type);if(f==null)FQ.set(m.type,f=Math.max(K.fmin,Math.min(1,nh(m)/(front(m)*K.fh*K.yk))));return f};
const hsep=(m,x,y,px,py,hx,hy)=>{const u=hx-x,v=hy-y;let Y=(u+v)*G.HH*K.yk;if(Y<0)Y*=fq(m);const X=(u-v)*G.HW;return Math.sqrt(px||py?pt2(X,Y,px,py):X*X+Y*Y)};
const hs=m=>hsep(m,m.x,m.y,m._sp.px,m._sp.py,G.P.x,G.P.y);S.heroSep=m=>m._sp?hs(m):(vec(m,G.P.x-m.x,G.P.y-m.y),hsep(m,m.x,m.y,VX,VY,G.P.x,G.P.y));S.heroNeed=nh;S.heroBody=m=>h1(m,G.P.x,G.P.y)/(nh(m)*K.hf);
/* how near the hero's body is to that body itself, the taller-front rule (fq) left out */
const h1=(m,x,y)=>{const u=x-m.x,v=y-m.y;const X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,q=m._sp;return Math.sqrt(q.px||q.py?pt2(X,Y,q.px,q.py):X*X+Y*Y)};
/* body against body is within arm's reach, whatever the size: the distance to it then, else 0 (index.html, rangeP) */
/* R26. One rule for everybody: who can come no nearer because of the hero's body can strike. The engine keeps bodies apart, the game's own reach counts from middle to middle, and for four bosses the bodies met before that reach
   began: they stood against the hero and never struck. The hero's blade already counts a body that really touches as within reach (S.contact, rangeP). A boss goes by that very same test, so neither can strike where the other cannot.
   Two things stop a boss at the hero: the body itself, always and never further in than K.hf of it (h1), and the taller-front rule (hs), but that one only where the hero's blade reaches it already (reachB); until then it takes the last step.
   Everywhere else the game's own reach counts, as before. ?r26boss=0: as before R26. ?r26boss=1: the first try, by the middle distance, up to 1.2 (bodies pressed into each other, and a blow from where the blade did not reach) */
const BOSS26=+(/[?&]r26boss=([01])\b/.exec(location.search)||[0,2])[1];
const reachB=(m,x,y)=>{const u=x-G.P.x,v=y-G.P.y;return G.arm&&hyp(u,v)-(G.bodyR?G.bodyR(m):0)<=G.arm(u,v)-.06};
S.bossHit=m=>{const s=m._sp;if(!BOSS26||!(s&&s.in&&!s.air&&!s.fall)||m.t.ranged||!(FAR[S.mode]>0))return false;const t=hs(m)<nh(m)*K.hf*1.04+1;return BOSS26===1?cdist(m)<=FAR[S.mode]&&t:S.contact(m)>0||t&&reachB(m,m.x,m.y)||SIZE26&&foot(m)>=LARGE&&s.bt>0&&h1(m,G.P.x,G.P.y)<tipE(m,m.x-G.P.x,m.y-G.P.y)&&(!ROW27||!!S.barred(m))/* held up by the front row, which stands there still: over their heads */};
/* R27. Does a living body stand between this big one and the hero, in the lane its own width takes? s.bt only says that it has been held up at some time: with the front row dead it stayed a hair above nothing, and the boss struck from out there, where no blade reached it, and never came in. ?r27row=0: as before */
const ROW27=!/[?&]r27row=0\b/.test(location.search),QB27=[];S.barred=m=>{const P=G.P,d=cdist(m);if(d<.01)return null;const u=(P.x-m.x)/d,v=(P.y-m.y)/d;if(!ROW28){for(const o of near(m.x,m.y,d+.5,QB27))if(o!==m&&!o.dead&&!o.pk&&o._sp&&o._sp.in&&!o._sp.air&&hyp(o.x-P.x,o.y-P.y)<d&&inLane(o,m,u,v,d,K.wf))return o;return null}
  /* R28. Only a monster counts, never another player (folk): their bodies stop the boss, but they are not its front row. And only the stretch it still has to walk until it can strike as usual (reachB, or body against body) is looked at: an orc beside the hero, past that point, is in nobody's way. ?r28row=0: as in R27 */
  const s=m._sp,L=near(m.x,m.y,d+.5,QB27),n=Math.ceil(d/.06);for(let k=1;k<=n;k++){const t=d*k/n,x=m.x+u*t,y=m.y+v*t;for(const o of L){if(o===m||o.dead||o.pk||o.folk||!o._sp||!o._sp.in||o._sp.air||hyp(o.x-P.x,o.y-P.y)>=d)continue;const q=o._sp,g=sep(x,y,s.px,s.py,o.x,o.y,q.px,q.py);if(g<need(m,o)*K.wf&&g<S.sep(m,o)+1e-6)return o}
    if(reachB(m,x,y)||hsep(m,x,y,s.px,s.py,P.x,P.y)<nh(m)*K.hf)return null}return null};const ROW28=!/[?&]r28row=0\b/.test(location.search);
const inFar=(m,x,y)=>!BOSS26||!m.t.boss||m.t.ranged||!(FAR[S.mode]>0)||(BOSS26===1?hyp(x-G.P.x,y-G.P.y)<=FAR[S.mode]-.01:reachB(m,x,y)||h1(m,G.P.x,G.P.y)<nh(m)*K.hf);
S.contact=m=>{const s=m._sp;return s&&s.in&&!s.air&&h1(m,G.P.x,G.P.y)<nh(m)*1.05+1?hyp(m.x-G.P.x,m.y-G.P.y)+.12:0};
/* ---------- turning ----------
   The only place where a body on the ground changes its side. It turns little by little along the shorter way and stops at the last angle at which nobody is touched, so nothing is crossed half way either.
   false: it has not come round yet and keeps the side it has; it tries again. No body is ever turned by force */
function swing(m,u,v,only,full){const s=m._sp,c=shp(m).c;if(!c)return true;vec(m,u,v);let x=VX,y=VY;if(x*s.px+y*s.py<0){x=-x;y=-y}/* a line has no front: the picture's front is chosen in look() */if(abs(x-s.px)+abs(y-s.py)<.02)return true;
  const a0=Math.atan2(s.py,s.px),e=turn(Math.atan2(y,x),a0),Q=near(m.x,m.y,NR(m),NQ);for(let i=Q.length;i--;){const o=Q[i];if(o===m||only&&!only(o)||gap(m.x,m.y,o.x,o.y)>=need(m,o)+c+shp(o).c){Q[i]=Q[Q.length-1];Q.pop()}}
  const p0=s.px,q0=s.py,long=e-Math.sign(e)*Math.PI;
  if(only||full){/* only asking whether it could */if(sweep(m,Q,a0,e,x,y,c))return true;const p1=s.px,q1=s.py;/* the short way is shut: is the long way round open? */s.px=p0;s.py=q0;if(abs(e)>.35&&sweep(m,Q,a0,long,x,y,c))return true;s.px=p1;s.py=q1;return false}
  /* it comes round at K.spin radians a second, and its picture with it (look): what is seen is where the body lies */
  if(s.rf!==now){s.rf=now;s.rb=K.spin*DT}if(s.rb<1e-3){s.tg=now;return abs(e)<.3}const part=d=>{const f=abs(d)<=s.rb,w=f?d:Math.sign(d)*s.rb,X=f?x:cos(a0+w)*c,Y=f?y:sin(a0+w)*c;if(!sweep(m,Q,a0,w,X,Y,c))return 0;s.rb-=abs(w);if(f)return 1;s.tg=now;return abs(d-w)<.3?1:2};
  const lw=s.lgt>now;let k=part(lw?long:e);if(!k&&abs(e)>.35){const p1=s.px,q1=s.py;s.px=p0;s.py=q0;k=part(lw?e:long);if(!k){s.px=p1;s.py=q1}else s.lgt=lw?0:now+.6}return k===1}
function sweep(m,Q,a0,e,x,y,c){const s=m._sp,n=Math.max(1,Math.ceil(abs(e)/K.rot));for(let k=1;k<=n;k++){const a=a0+e*k/n,px=k===n?x:cos(a)*c,py=k===n?y:sin(a)*c;{const P=G.P,g=hsep(m,m.x,m.y,px,py,P.x,P.y);if(g<nh(m)*K.hf&&g<hs(m)-1e-6)return false}for(const o of Q){const q=o._sp,g=sep(m.x,m.y,px,py,o.x,o.y,q.px,q.py);if(g<need(m,o)*WF&&g<sep(m.x,m.y,s.px,s.py,o.x,o.y,q.px,q.py)-1e-6)return false}s.px=px;s.py=py}return true}
const toHero=m=>swing(m,G.P.x-m.x,G.P.y-m.y);
/* where its long side points on the ground, as an angle, the end that lies nearer to w */
const side=(m,w)=>{const s=m._sp,X=s.px/G.HW,Y=s.py/(G.HH*K.yk),a=Math.atan2(Y-X,X+Y);return abs(turn(a,w))<=Math.PI/2?a:a+Math.PI};
/* how far it still has to turn to look at the hero */
const off=m=>{if(!shp(m).c)return 0;const w=Math.atan2(G.P.y-m.y,G.P.x-m.x);return abs(turn(side(m,w),w))};
/* when it comes into the table its side is the one its picture shows */
const side0=m=>{const a=m._afa??(m.st==='chase'?Math.atan2(G.P.y-m.y,G.P.x-m.x):m.face<0?Math.PI*.75:Math.PI*.25);vec(m,cos(a),sin(a));m._sp.px=VX;m._sp.py=VY};
const turn=(a,b)=>{let e=a-b;while(e>Math.PI)e-=TAU;while(e<-Math.PI)e+=TAU;return e};
/* ---------- distances: the body radius is taken off once, in edge() ---------- */
const cdist=m=>hyp(m.x-G.P.x,m.y-G.P.y),edge=m=>cdist(m)-G.bodyR(m);
const reachS=(m,dx,dy)=>G.stop(dx||.001,dy);/* from the edge, exactly the game's own rule */
/* how far the painted weapon falls short of the hero's body when it strikes from 1.2 tiles (miss in the table, px, by the bearing it stands at: measured on the pictures, see docs/crowd-space-result.md). It comes closer by as much, less K.air px, but never closer than the game's own distance: what is seen to hit is what hits */
const short=(q,dx,dy)=>{if(!q||!q.miss)return 0;const a=(Math.atan2(dy,dx)+TAU)%TAU/.39269908,i=Math.floor(a),t=a-i;return Math.max(0,q.miss[i&15]*(1-t)+q.miss[(i+1)&15]*t-K.air)};
/* E: from the centre. The old distance plus the length of arm and weapon (arm in the table, not the width of the picture), never more than FAR (or the old distance where that is longer) */
/* SIZE26 (?r26size=1, off until the owner has seen the figures). The owner's rule of 2026-12-28: the size decides. A small one strikes from near (1.2 tiles, as before) and has to get into a gap to do so. A big one (LARGE px and more) strikes over the
   heads of the front row as far as its painted weapon really comes to that side (tip in the table: 16 sectors, and K.air more): an ogre's club does, a yeti's fist does not. Whoever is ringed in has to cut its way through to it; where nobody stands between, the hero just walks up to it. A club swung down the screen comes less far than one swung sideways */
const SIZE26=/[?&]r26size=1\b/.test(location.search),LARGE=45,tipE=(m,dx,dy)=>{const q=META[m.type],a=(Math.atan2(dy,dx)+TAU)%TAU/.39269908|0;return Math.max(nh(m)*K.hf*1.04,q&&q.tip?q.tip[a&15]+K.air:0)}/* px from middle to middle */,big26=m=>SIZE26&&!m.t.boss&&!m.t.ranged&&foot(m)>=LARGE,bodyE=(m,dx,dy,p)=>(m._sp&&m._sp.big1?tipE(m,dx,dy):nh(m)*K.hf*1.04)/p;
/* big1: it strikes over the heads. First it looks for a place right at the hero like everybody else; only who found none and waits reaches over. When nobody stands before it any more it comes in close, if there is room */
const front26=m=>{const P=G.P,u=m.x-P.x,v=m.y-P.y,l=hyp(u,v)||1;for(const o of near(P.x+u*.5,P.y+v*.5,l*.5+.6,QQ26)){if(o===m||o.dead||o.pk||o.folk||!o._sp||o._sp.air)continue;const a=o.x-P.x,b=o.y-P.y,t=(a*u+b*v)/l;if(t<.1||t>l-.1)continue;if(h1(o,P.x+u*t/l,P.y+v*t/l)<shp(o).r+4)return true}return false},QQ26=[];
const reachE=(m,dx,dy,d0)=>{const b=G.stop(dx||.001,dy)+G.bodyR(m),d=(d0===undefined?hyp(dx,dy):d0)||.001,X=(dx-dy)*G.HW,Y=(dx+dy)*G.HH,p=hyp(X,Y)/d||1,q=META[m.type];const g=big26(m),r=Math.max(b,Math.min(FAR[S.mode],b+(q?q.arm:foot(m))/p,(w=>w>0?1.2-w/p:9)(short(q,dx,dy))));return g?Math.max(r,bodyE(m,dx,dy,hyp(X,Y*K.yk)/d||1)):r};
/* farthest centre distance to strike from, at the bearing (dx,dy) */
const reachC=(m,dx,dy,d)=>m.t.ranged?m.t.ranged+G.bodyR(m):FAR[S.mode]?reachE(m,dx,dy,d):reachS(m,dx,dy)+G.bodyR(m);S.reach=m=>reachC(m,m.x-G.P.x,m.y-G.P.y);
/* the farthest it reaches at any bearing: no use in looking at places beyond */
const MO=new Map();const most=m=>{const k=m.type+S.mode+(m._sp&&m._sp.big1?1:0);let r=MO.get(k);if(r==null){r=0;for(let i=0;i<48;i++)r=Math.max(r,reachC(m,cos(i*.1309),sin(i*.1309)));MO.set(k,r*=1.002)}return r};
const can=m=>{const P=G.P,dx=m.x-P.x,dy=m.y-P.y;let ok;if(m.t.ranged)ok=edge(m)<=m.t.ranged;else if(FAR[S.mode]){const d=hyp(dx,dy);ok=d<=reachE(m,dx,dy,d)}else ok=edge(m)<=reachS(m,dx,dy);return ok&&G.los(m.x,m.y,P.x,P.y)};S.can=can;
/* Adapter opt-in: a mob's body radius and directional stop law are stable
   within one synchronous S.go. Reuse its reach only if the relative position
   is unchanged. All other adapters, ranged and S mode follow the old path. */
const canKnown=(m,dx,dy,d,R)=>G.reachStable&&!m.t.ranged&&FAR[S.mode]&&Object.is(m.x-G.P.x,dx)&&Object.is(m.y-G.P.y,dy)?d<=R&&G.los(m.x,m.y,G.P.x,G.P.y):can(m);
/* ---------- state ---------- */
/* h: 0 on its way, 1 stands in its place, 2 waits behind, 3 stands for one blow at a running hero's heels */
const st=m=>m._sp||(m._sp={id:++ids,cm:0,cx:0,cy:0,nb:1e9,na:0,cr:((m.hx*12.9898+m.hy*78.233+(m.ph||0)*3.7)%1+1)%1,on:0,h:0,g:null,k:0,way:null,exp:0,prog:0,pd:9,life:0,lay:0,v:0,hd:0,sd:0,stop:0,bl:0,ask:0,at:0,out:0,lg:null,ht:0,ov:0,idle:0,tw:0,lk:null,born:0,fa:0,hx:0,hy:0,wd:0,vc:0,ck:0,yu:0,no:0,nx:0,ny:0,cl:0,lt:0,ls:false,nt:0,wx:null,wy:0,rt:0,up:0,jam:0,bk:0,bx:0,by:0,re:0,ru:0,rw:0,rs:0,as:0,au:0,fu:0,fz:null,fw:0,hw:0,mk:0,mt:0,ax:0,ay:0,an:0,mx:1e9,my:0,dk:-1,dw:0,ds:0,dg:0,dc:-9,dl:0,dp:-1,df:0,mvd:0,rx:0,ry:0,cell:0,since:0,px:0,py:0,tight:0,tk:0,fx:0,miss:0,two:0,sh:0,bt:0,turned:0,air:false,fall:null,hop:null,la:null,jz:0,pt:-1,gave:-9,mvt:0,rf:-1,bf:0,mo:0,sl:0,rb:0,tg:-1,lgt:0,lz:0,gt:0,r1:0,r1t:-9,r1f:0,ou:0,kt:-9,kx:0,ky:0,ox:0,oy:0,fh:0,fl:-9,fkn:null,fno:null,fbw:1e9,ft:0,fn:0,fv:0,fpx:1e9,fpy:0,cut:0,lx:0,ly:0,lf:0,nw:0});
S.state=st;
/* ---------- who is where: ground squares of two tiles ---------- */
// R18. Allocate only occupied buckets. Retain them for future frames.
const HC=2,HN2=64,HS=new Array(HN2*HN2),hk=(x,y)=>(Math.floor(x/HC)&63)*HN2+(Math.floor(y/HC)&63),USED=[];/* the table is 128 tiles wide and wraps round; all bodies are within 30 tiles of the hero */
function add(m){const k=hk(m.x,m.y),a=HS[k]||(HS[k]=[]);if(!a.length)USED.push(k);a.push(m);m._sp.cell=k}
/* Remove even when the current position and the cached cell disagree (respawn/landing). */
function unhash(m){const a=HS[m._sp.cell];if(!a)return;const i=a.indexOf(m);if(i>=0){a[i]=a[a.length-1];a.pop()}}
function sync(m){const s=m._sp;if(!s||!s.in)return;const k=hk(m.x,m.y);if(k===s.cell)return;unhash(m);add(m)}
/* A newly grounded body must be visible to the very next mover, not only to begin() next frame. */
function groundNow(m){const s=m._sp;unhash(m);s.air=false;add(m);s.rx=m.x;s.ry=m.y;ver++}
function near(x,y,r,out){out.length=0;if(!(r<40))r=40;/* nobody the engine knows is further off (begin): never a walk over half the world */for(let i=Math.floor((x-r)/HC),I=Math.floor((x+r)/HC);i<=I;i++)for(let j=Math.floor((y-r)/HC),J=Math.floor((y+r)/HC);j<=J;j++){const a=HS[(i&63)*HN2+(j&63)];if(!a)continue;for(let q=0;q<a.length;q++)out.push(a[q])}if(SKIP)for(let i=out.length;i--;)if(out[i].folk&&SKIP.includes(out[i])){out[i]=out[out.length-1];out.pop()}return out}
const NB=[],NQ=[],NS=[];let GJ=null;/* opengap: the search under way, one waiter a frame, not all five in one */
/* how far away (tiles) somebody may stand and still touch m: from its own size and that of the largest one about. TD px is the least a tile measures on this ground */
let BIG=20;const TD=()=>K.yk*22.6,/* px a tile measures in depth, the least it does */NR=m=>{const q=shp(m);return(q.r+q.c+BIG)/TD()+.12};
const stands=o=>!o._sp.on||o._sp.h>0;/* whoever is not walking under this engine (idle ones, guards, bosses) counts as standing where it is */
/* ---------- every change of place goes through here ---------- */
const forced=(m,why)=>{const f=S.stat.forced;f[why]=(f[why]||0)+1;if(S.log)S.log(why,m)};
/* a walk of its own: along the ground first (walls), then nobody's ground may be entered. false: it stays where it was */
let DT=1/60,WF=K.wf;/* while they run after the hero they keep the full ground between them, so that they can stand at once where it stops */
const AIR=[];/* those in the middle of a leap: nobody walks to where they are coming down */
let HOME=false;/* a step on the way home. The game tries the one axis, then the other, and is caught beside a trunk where the step itself is free */const foot1=(m,u,v)=>{const x=m.x+u,y=m.y+v;if(G.free(x,y)&&!trunk(x,y)){m.x=x;m.y=y}else G.move(m,u,v)};
const trunk=(x,y)=>!!G.solid&&G.solid(x,y);
function walk(m,dx,dy){const s=m._sp,sw=shp(m),x=m.x,y=m.y,len=hyp(dx,dy),sk=SKIP;if(m!==SKM)SKIP=null;const Q=near(x,y,NR(m)+len,NQ);SKIP=sk;const n=Math.max(1,Math.ceil(len/.08));
  for(let i=0;i<n;i++){const ox=m.x,oy=m.y,h0=hs(m);if(HOME)foot1(m,dx/n,dy/n);else G.move(m,dx/n,dy/n);if((HOME||HYB)&&trunk(m.x,m.y)&&!trunk(ox,oy)){/* a thin trunk between the corners of the body: past it along the one axis or the other, else not at all */const e=hyp(dx/n,dy/n);let q=false;for(const[a,b]of abs(dx)>abs(dy)?[[Math.sign(dx)*e,0],[0,Math.sign(dy)*e]]:[[0,Math.sign(dy)*e],[Math.sign(dx)*e,0]]){m.x=ox;m.y=oy;G.move(m,a,b);if(hyp(m.x-ox,m.y-oy)>e*.3&&!trunk(m.x,m.y)){q=true;break}}if(!q){m.x=ox;m.y=oy;sync(m);return i>0}}{const h=hs(m);if(h<nh(m)*K.hf&&inFar(m,ox,oy)&&!(h>h0-1e-9)&&!(h0<1&&gap(m.x,m.y,G.P.x,G.P.y)>gap(ox,oy,G.P.x,G.P.y))){m.x=ox;m.y=oy;sync(m);return i>0}}for(const o of Q){if(o===m)continue;const u=o.x-m.x,v=o.y-m.y,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,sh=shp(o),e=(sw.r+sh.r)*WF+sw.c+sh.c;if(X*X+Y*Y>=e*e)continue;const q=o._sp,g=Math.sqrt(sd2(X,Y,s.px,s.py,q.px,q.py));if(g<(sw.r+sh.r)*WF-.05){const h=sep(ox,oy,s.px,s.py,o.x,o.y,q.px,q.py);if(!(g<h-1e-9||h<1&&gap(m.x,m.y,o.x,o.y)<gap(ox,oy,o.x,o.y)))continue;m.x=ox;m.y=oy;sync(m);return i>0}}
    for(const o of AIR){const g=o._sp.g;if(o===m||!g)continue;const e=sep(m.x,m.y,s.px,s.py,g[0],g[1],g[2],g[3]);if(e<need(m,o)*WF&&e<sep(ox,oy,s.px,s.py,g[0],g[1],g[2],g[3])){m.x=ox;m.y=oy;sync(m);return i>0}}}
  sync(m);return m.x!==x||m.y!==y}
/* the game's own movers. Roaming and going home look for a way round. A big one makes its men step aside as it walks (stride), on every walk alike.
   A rush: bodies stop it as a wall does (the game ends a rush that does not get on); only a boss throws its own men out of its lane (rush), and where they cannot get away it stops as well.
   A blow that throws back: bodies stop it. Nothing here ever sets a body into another one */
S.move=(m,dx,dy,why)=>{const s=m._sp;if(!s||!s.in){const x=m.x,y=m.y;if(why==='home')foot1(m,dx,dy);else G.move(m,dx,dy);if((why==='roam'||why==='home')&&trunk(m.x,m.y)&&!trunk(x,y)){m.x=x;m.y=y}return}if(s.fall)return;const L=hyp(dx,dy);if(L<1e-9)return;
  if(why==='roam'||why==='home'){HOME=true;try{return easy(m,dx,dy,why,L)}finally{HOME=false}}
  if(m.t.boss&&why==='charge')rush(m,dx/L,dy/L,DT);walk(m,dx,dy);if(!s.fc)forced(m,why);s.fc=2;free_(m)};
function easy(m,dx,dy,why,L){const s=m._sp;if(m.t.boss){stride(m,dx,dy,DT);return}const a=Math.atan2(dy,dx),go=e=>walk(m,cos(a+e)*L,sin(a+e)*L);
    /* the side it goes round is kept for a while, else it would start back every other moment. A stroll that leads nowhere is given up: it stands until it feels like another */
    if(s.rs>now){return}if(s.ru>now?go(s.re):walk(m,dx,dy)){if(s.ru<=now)s.rw=Math.max(0,s.rw-DT*.5);else s.rw+=DT}else{s.rw+=DT;let ok=false;const k=s.ru>now-.3&&s.re?Math.sign(s.re):s.cr<.5?1:-1;for(const e of[.7,1.4,2])if(go(e*k)){s.re=e*k;ok=true;break}if(!ok)for(const e of[.7,1.4])if(go(-e*k)){s.re=-e*k;ok=true;break}if(ok)s.ru=now+.4+s.cr*.2;else{s.ru=0;s.rs=now+.4+s.cr*.4}}
    if(s.rw>1.2&&why==='roam'){s.rw=0;s.ru=0;m.tx=m.x;m.ty=m.y}}
const PB=[],PD=[[],[],[],[]];
/* a step of a big one: whoever is in its way steps aside, else it goes round. false: neither was possible */
function stride(m,dx,dy,dt){const s=m._sp,l=hyp(dx,dy),ux=dx/l,uy=dy/l,x0=m.x,y0=m.y;swing(m,ux,uy);
  for(const o of near(x0,y0,NR(m)+.4,PB)){if(o===m)continue;const u=o.x-x0,v=o.y-y0;if(u*ux+v*uy>-.1&&S.sep(m,o)<need(m,o)*1.12)room4(o,m,ux,uy,Math.max(1.6,G.speed(o)*1.3)*dt,0)}
  if(walk(m,dx,dy))return true;const e0=s.cr<.5?1:-1,a=Math.atan2(uy,ux);for(const e of [.7*e0,-.7*e0,1.25*e0,-1.25*e0])if(walk(m,cos(a+e)*l,sin(a+e)*l))return true;return false}
/* the lane of a rush: those who still lie in it are thrown to the side, the nearest first, fast enough to be out of it when the big one gets there */
function rush(m,ux,uy,dt){swing(m,ux,uy);for(const o of near(m.x,m.y,NR(m)+1.4,PB).sort((a,b)=>hyp(a.x-m.x,a.y-m.y)-hyp(b.x-m.x,b.y-m.y)))if(o!==m&&inLane(o,m,ux,uy,1.4+NR(m)*.5,1))room4(o,m,ux,uy,K.throw*dt,0,true)}
/* does o lie where m comes through within the next L tiles? */
function inLane(o,m,ux,uy,L,f){const u=o.x-m.x,v=o.y-m.y,t=u*ux+v*uy;if(t<-.1||t>L)return false;const q=o._sp,s=m._sp;return sep(m.x+ux*t,m.y+uy*t,s.px,s.py,o.x,o.y,q.px,q.py)<need(m,o)*f}
/* o gives way to the big one m that comes along (ux,uy): a step of l tiles to the side it is on, or to the other. If somebody stands there, that one makes room first (three deep). Never in the middle of its own blow or skill; hard: thrown out of a rush, whatever it was doing with its weapon ends */
function room4(o,m,ux,uy,l,z,hard){const s=o._sp;if(o===m||o.act||o.ak>.62&&!hard||o.pk||o.dead||o.t.boss||o.t.guard||s.fall||s.pt===now)return false;s.pt=now;const u=o.x-m.x,v=o.y-m.y,k0=(u*-uy+v*ux||s.cr-.5)>0?1:-1;
  const go=()=>{for(const k of z?[k0]:[k0,-k0])for(const e of hard?[0,.6,1.2,-.5,1.6,-1]:[0,.6,1.2,-.5]){const a=Math.atan2(ux*k,-uy*k)-k*e;if(walk(o,cos(a)*l,sin(a)*l)){if(s.on){if(s.h||s.g)free_(o);s.yu=now+.6;s.mvd=hard?0:1;if(!hard)s.hd=a}else if(!hard)s.hd=a;o.ak=0;s.gave=now;return true}}return false};
  if(go())return true;if(z>=3)return false;let any=false;for(const w of near(o.x,o.y,NR(o),PD[z])){const a=w.x-o.x,b=w.y-o.y;if(w!==o&&w!==m&&(a*-uy+b*ux)*k0>-.05&&S.sep(o,w)<need(o,w)*1.05&&room4(w,m,ux,uy,l,z+1,hard))any=true}return any&&go()}
/* m has the right of way at a narrow way and walks along (ux,uy): those for whom f holds step aside (R24, world/flow24.js) */
S.part=(m,ux,uy,dt,f)=>{let n=0;for(const o of near(m.x,m.y,NR(m)+.4,PF))if(o!==m&&o._sp&&o._sp.in&&!o._sp.h&&!(o.ak>0)&&(o.x-m.x)*ux+(o.y-m.y)*uy>-.1&&S.sep(m,o)<need(m,o)*1.12&&f(o)&&room4(o,m,ux,uy,Math.max(1.6,G.speed(o)*1.1)*dt,0))n++;return n};const PF=[];
/* a boss on foot (its course is the game's own). (x0,y0): where it stood before the game moved it. When neither stepping aside nor going round helped for K.bw seconds it looks for a way through the whole crowd and follows it; it never walks through anybody */
S.heavy=(m,x0,y0,dt)=>{const s=m._sp;if(!s||!s.in||s.fx){if(s)s.fx=0;return}const dx=m.x-x0,dy=m.y-y0,l=hyp(dx,dy);if(s.fall){m.x=x0;m.y=y0;return}if(l<1e-6)return;m.x=x0;m.y=y0;const P=G.P,d0=cdist(m);
  if(s.bt>K.bw){if(now>=s.tk){s.tk=now+.8;S.stat.held++;s.way=null;const u=(x0-P.x)/d0,v=(y0-P.y)/d0;for(const a of[0,.8,-.8,1.6,-1.6,3.1]){let q=S.reach(m)*.9;const U=u*cos(a)-v*sin(a),V=u*sin(a)+v*cos(a);if(ROW28)for(let z=0;z<24&&!clear(m,P.x+U*q,P.y+V*q,1);z++)q+=.06;/* a boss wider than its reach never had room at that distance: no way round was ever found, not even on open ground */const g=[P.x+U*q,P.y+V*q];if(vacant(m,g[0],g[1])&&way(m,g)){if(ROW28&&!s.way)s.way=[g];/* the straight line there is open: it was thrown away as no way at all */break}s.way=null}}
    const w=s.way;if(w&&w.length){while(w.length>1&&hyp(w[0][0]-x0,w[0][1]-y0)<.25)w.shift();const a=w[0][0]-x0,b=w[0][1]-y0,q=hyp(a,b);if(q<.1){s.way=null;s.bt=0}else if(stride(m,a/q*l,b/q*l,dt)){m.stuck=0;return}}}
  if(stride(m,dx,dy,dt)){const c=cdist(m);if(c<d0-l*.3){s.bt=Math.max(0,s.bt-dt*2);if(!s.bt)s.way=null}else s.bt+=dt*.5}else s.bt+=dt;if(s.bt>0)m.stuck=0/* held up by bodies, not by a wall: no rescue is needed */};
/* is the ground at (x,y) wholly free for m: walls, the hero, whoever stands or walks there, whatever is reserved, wherever somebody in the air comes down */
function vacant(m,x,y){return G.free(x,y)&&clear(m,x,y,1)&&open(m,x,y)&&!touch(m,x,y)}
/* the first who stands or walks at (x,y) or comes down there, the hero left out */
function touch(m,x,y){vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY;for(const o of near(x,y,NR(m),NQ))if(o!==m&&sep(x,y,px,py,o.x,o.y,o._sp.px,o._sp.py)<need(m,o)*K.wf)return o;for(const o of AIR){const g=o._sp.g;if(o!==m&&g&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)*K.wf)return o}return null}
/* the nearest such place to (x,y), r tiles about at most; (fx,fy): where it comes from, nearer to there is better */
// R18. During initial separation with no active reservations, open and
// touch inspect the same cells. Test the stricter of their two limits once.
// Skip terrain queries for occupied positions only on stable terrain.
function clearSpawn18(m,x,y){
  const r=NR(m),w=shp(m).r;
  vec(m,G.P.x-x,G.P.y-y);
  const px=VX,py=VY,ax=abs(px),ay=abs(py);
  for(let i=Math.floor((x-r)/HC),I=Math.floor((x+r)/HC);i<=I;i++)
    for(let j=Math.floor((y-r)/HC),J=Math.floor((y+r)/HC);j<=J;j++){
      const a=HS[(i&63)*HN2+(j&63)];if(!a)continue;
      for(let q=0;q<a.length;q++){
        const o=a[q];if(o===m)continue;
        const p=o._sp,n=w+shp(o).r,limit=stands(o)?Math.max(n-.01,n*K.wf):n*K.wf;
        const u=o.x-x,v=o.y-y,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk;
        if(abs(X)>ax+abs(p.px)+limit+1e-8||abs(Y)>ay+abs(p.py)+limit+1e-8)continue;
        if(Math.sqrt(sd2(X,Y,px,py,p.px,p.py))<limit)return false;
      }
    }
  return clear(m,x,y,1)&&G.free(x,y)
}
function spot(m,x,y,R,fx,fy,any){
  const spawn=!any&&!AIR.length&&!MV.length&&G.terrainStable===true;
  let b=null,bc=1e9;for(let r=0;r<=R&&r<bc;r+=.2)for(let i=0,n=r?Math.max(12,Math.ceil(r*5)):1;i<n;i++){const a=m._sp.cr*6+i*TAU/n,X=x+cos(a)*r,Y=y+sin(a)*r,c=r+hyp(X-fx,Y-fy)*.2;if(c<bc&&(spawn?clearSpawn18(m,X,Y)&&G.los(X,Y,x,y)&&!trunk(X,Y):G.los(X,Y,x,y)&&!trunk(X,Y)&&(any?G.free(X,Y)&&!touch(m,X,Y):vacant(m,X,Y)))){bc=c;b=[X,Y]}}return b}
/* a leap comes down on free ground next to its mark, not on top of anybody (bosses too). The mark, its circle, its moment and its damage stay as they are.
   The place is kept for it from the moment it takes off and looked at in every moment of the flight, the last one included. If it is gone the flight bends from where it is, never faster than one and a half times K.fly, so there is no jump.
   No free place within reach: it leaps on the spot.
   The place is lost at the last moment and no other is near enough: it does not come down. It stays up, passes low over whoever stands there and lands on the nearest free ground (aloft, counted in stat.aloft). Nobody ever touches the ground on top of somebody. The blow still falls at the moment the mark on the ground promised (a.air0 in the game) */
const settled=(m,x,y)=>{if(touch(m,x,y))return false;vec(m,G.P.x-x,G.P.y-y);return hsep(m,x,y,VX,VY,G.P.x,G.P.y)>=nh(m)*K.hf};/* may it touch the ground at (x,y): nobody's body, not the hero's either */
const aloft=(m,a)=>{let b=null;for(const r of[1.8,3.6,6])if(b=spot(m,a.lx,a.ly,r,m.x,m.y))break;const T=Math.max(.15,b?hyp(b[0]-m.x,b[1]-m.y)/K.over:0);a.air0=a.air0||a.air;a.air=a.t-a.wind+T;a.z0=Math.max(m.jz||0,2);a.zt=a.t;a.zT=T;S.stat.aloft=(S.stat.aloft||0)+1;if(S.log)S.log('aloft',m);bend(m,a,(a.t-a.wind)/a.air,b?b[0]:a.lx,b?b[1]:a.ly)};
/* how high it is, once it has been held up. null: the game's own curve */
S.high=a=>{if(a.zT==null)return null;const v=Math.min(1,(a.t-a.zt)/a.zT);return v>=1?0:a.z0*(1-v)+14*sin(v*Math.PI)};
const bend=(m,a,u,x,y)=>{if(u>0&&u<1){a.sx=(m.x-x*u)/(1-u);a.sy=(m.y-y*u)/(1-u)}a.lx=x;a.ly=y;m._sp.la=a;return reserve(m,x,y,1,true)};
S.land=(m,a)=>{const s=m._sp,u=Math.max(0,(a.t-a.wind)/a.air);if(!s||!s.in){if(a.lx==null){a.lx=a.tx;a.ly=a.ty}return a}
  if(a.lx==null){if(s.h||s.g)free_(m);const b=s.lp&&vacant(m,s.lp[0],s.lp[1])?s.lp:spot(m,a.tx,a.ty,3.6,m.x,m.y);s.lp=null;bend(m,a,Math.min(u,.95),b?b[0]:m.x,b?b[1]:m.y);if(!b)S.stat.onspot=(S.stat.onspot||0)+1;if(!s.air){s.air=true;AIR.push(m)}return a}
  if(!s.g)reserve(m,a.lx,a.ly,1,true);
  if(u>=.5&&s.g&&s.g.length===4&&shp(m).c){s.px=s.g[2];s.py=s.g[3]}/* a long body comes round in the air: it lands lying the way its place was kept */
  if(vacant(m,a.lx,a.ly)){if(u>=1)a.down=true;return a}const left=Math.max(0,1-u)*a.air,b=u<1?spot(m,a.lx,a.ly,Math.min(1.8,left*K.fly),m.x,m.y):null;if(b&&hyp(b[0]-m.x,b[1]-m.y)<=left*K.fly*1.5/* else it would dart: better held up for a moment at the end (aloft) */){S.stat.reland=(S.stat.reland||0)+1;bend(m,a,u,b[0],b[1]);return a}
  /* somebody, or the hero, has walked there in the last moment */if(u>=1&&!settled(m,a.lx,a.ly)){aloft(m,a);return a}if(u>=1)a.down=true;return a};
/* the leap was broken off in the air (the hero fell, or went far away): it still comes down on free ground, in a short glide. true: still on its way down */
function fall(m,dt){const s=m._sp,f=s.fall;if(!vacant(m,f[0],f[1])){const b=spot(m,f[0],f[1],2,m.x,m.y)||(!f[2]?spot(m,f[0],f[1],6,m.x,m.y):null);if(b){f[0]=b[0];f[1]=b[1];reserve(m,b[0],b[1],1,true)}}const x=f[0]-m.x,y=f[1]-m.y,l=hyp(x,y),q=9*dt;f[2]=Math.max(0,f[2]-dt*160);m.jz=Math.max(3,f[2])/* it is not down before it stands on ground of its own */;if(l<=q){m.x=f[0];m.y=f[1]}else{m.x+=x/l*q;m.y+=y/l*q}if(l<=q&&!f[2]&&settled(m,f[0],f[1])){m.jz=0;s.fall=null;free_(m);vec(m,G.P.x-m.x,G.P.y-m.y);s.px=VX;s.py=VY;groundNow(m);return false}return true}
/* set down by something else: respawn, stairs, a jump, the rescue out of a wall. If somebody already stands there it is put on the nearest free ground */
/* Respawn happens inside the game's monster loop, AFTER begin().
   Register it immediately, even if this is its first time in the engine.
   Do not place two newborn bodies using a table that contains neither of them. */
function respawnNow(m,s){
  const P=G.P,sh=shp(m);BIG=Math.max(BIG,sh.r+sh.c);s.on=0;s.air=false;
  if(s.in){unhash(m);s.in=0;const i=ALL.indexOf(m);if(i>=0)ALL.splice(i,1);const j=MV.indexOf(m);if(j>=0)MV.splice(j,1)}
  if(layer!==G.layer()||m.lay!=null&&m.lay!==layer||abs(m.x-P.x)+abs(m.y-P.y)>30||m.pk||m.dead)return;
  /* Full standing ground first; when crowded, still require actual body clearance. */
  const x=m.x,y=m.y,ok=(X,Y)=>G.free(X,Y)&&!trunk(X,Y)&&settled(m,X,Y);
  let b=ok(x,y)?[x,y]:spot(m,x,y,3.2,x,y)||spot(m,x,y,5,x,y);
  if(!b){/* no ground at all: leave it dead, retry with the existing respawn loop */
    m.dead=true;m.resp=Math.max(.25,Number.isFinite(m.resp)?m.resp:0);S.stat.spawnWait=(S.stat.spawnWait||0)+1;return}
  m.x=b[0];m.y=b[1];vec(m,P.x-m.x,P.y-m.y);s.px=VX;s.py=VY;
  s.in=1;s.born=0;s.new=0;s.gen=gen;ALL.push(m);groundNow(m);
}
S.put=(m,why)=>{nlOff=true;const s=m._sp||(why==='spawn'?st(m):null);if(!s)return;forced(m,why);if(why==='fix'){S.stat.fix++;s.fx=1}if(why==='spawn'||why==='layer'){s.life++;s.born=1;/* not drawn yet */m.act=null;m.jz=0;s.fall=null;s.bt=0/* whatever skill it fell in is not gone on with */}wipe(m);if(why==='spawn'){respawnNow(m,s);return}sync(m);if(why==='fix'&&(hs(m)<nh(m)||near(m.x,m.y,NR(m),NQ).some(o=>o!==m&&S.sep(m,o)<need(m,o)*K.wf))){const b=spot(m,m.x,m.y,2,m.x,m.y);if(b){m.x=b[0];m.y=b[1];vec(m,G.P.x-m.x,G.P.y-m.y);s.px=VX;s.py=VY;sync(m)}}};
/* ---------- places ---------- */
/* the hero's ground. In front it keeps so far off that the hero's trunk stays in sight */
const front=m=>{if(m._sp&&m._sp.nar)return 0;const h=tall(m);return h>60?h-18:h*K.fy};/* px on screen: one much taller than the hero stays far enough down for the hero's upper body to be seen over its head */
function clear(m,x,y,f){const P=G.P,w=foot(m);vec(m,P.x-x,P.y-y);if(hsep(m,x,y,VX,VY,P.x,P.y)<(w+K.hero)*.5*f)return false;const u=x-P.x,v=y-P.y,X=abs(u-v)*G.HW,Y=(u+v)*G.HH;return!(Y>0&&X<w*.5+5&&Y<front(m)*f)}
/* nobody stands here and nobody has it reserved. In place() one that is much nearer (K.give) may take a reservation over: the other loses it in the same moment (reserve), so a place never has two owners */
/* the way out. The hero has struck down somebody of the ring and walks at the hole: as long as he goes on pushing that way nobody takes ground in it, and those who only stand or walk there
   step aside on their own feet. Whoever strikes keeps his place, and nobody walks through anybody. ?r22out=0 is off */
const LANE=!/[?&]r22out=0\b/.test(location.search);let LNT=-9,LN0=0,LNS=0,LU=0,LV=0,LND=0;
function laneAt(m,x,y){const P=G.P,a=x-P.x,b=y-P.y,X=(a-b)*G.HW,Y=(a+b)*G.HH*K.yk,f=X*LU+Y*LV;if(f<-4||f>130)return 0;const e=Y*LU-X*LV;return abs(e)<nh(m)*K.hf+shp(m).c*.6+2?(e<0?-1:1):0}
/* a skill is being announced on the ground the hero stands on: until when it can still be walked out of (0: none). While it is, those round about let him out the way he pushes, just as they do when one of the ring has fallen: whoever is in the middle of a blow keeps his place, the one who casts goes on, and what the skill does is not touched. ?r25tell=0 is off */
const TELL=!/[?&]r25tell=0\b/.test(location.search);
/* R26: only what the ground (or the caster) really shows and what one can walk out of. Calling men, a volley and a bite of poison have no mark to leave */
const MARK26=!/[?&]r26mark=0\b/.test(location.search),MARKED={charge:1,sting:1,leap:1,slam:1,mark:1,rock:1,nova:1};
function told(){const P=G.P;let t=0;for(const m of ALL){const a=m.act;if(!a||m.dead||m.st!=='chase'||a.hit||MARK26&&!MARKED[a.k]||m.lay!=null&&m.lay!==layer)continue;const e=(a.wind||0)+(a.air||0)+(a.fly||0)-a.t;if(!(e>.12))continue;let d;if(a.k==='charge'||a.k==='sting'){let u=a.dx,v=a.dy;if(u==null){const l=hyp(a.tx-a.sx,a.ty-a.sy)||1;u=(a.tx-a.sx)/l;v=(a.ty-a.sy)/l}const x=P.x-m.x,y=P.y-m.y,f=x*u+y*v;if(f<-.3||f>(a.len||7)+.3)continue;d=abs(x*v-y*u)-.95}else{const c=a.k==='slam'||a.k==='nova';d=hyp(P.x-(c?m.x:a.tx),P.y-(c?m.y:a.ty))-(a.r||1.3)-.15}if(d<0)t=Math.max(t,now+e)}return t}
function laneSet(ux,uy,moved){let X=(ux-uy)*G.HW,Y=(ux+uy)*G.HH*K.yk;const l=hyp(X,Y)||1;X/=l;Y/=l;if(LNT>now){if(X*LU+Y*LV<.75){LNT=-9;return}LU=X;LV=Y;if(LND?now<LND:now-LN0<(moved?9:6))LNT=Math.max(LNT,now+(LND?.25:.5));if(moved)LNS=now;else if(now-LNS>(LND?.3:.5))laneYield();return}
  for(const q of DEATH){if(now-q[2]+4>2.5)continue;const a=q[0]-G.P.x,b=q[1]-G.P.y,x=(a-b)*G.HW,y=(a+b)*G.HH*K.yk,d=hyp(x,y);if(d<130&&x*X+y*Y>d*.6){LU=X;LV=Y;LN0=LNS=now;LND=0;LNT=now+1;ver++;S.stat.lane=(S.stat.lane||0)+1;return}}
  const e=TELL&&!moved?told():0;if(e){LU=X;LV=Y;LN0=now;LNS=now-.31;LND=e;LNT=now+.25;ver++;S.stat.laneTell=(S.stat.laneTell||0)+1;laneYield()}}
/* the hole is there and still too narrow, the hero wedged between two of them: the one that is most in the way takes a step aside, between two blows, never during one. One at a time */
function laneYield(){const P=G.P;let b=null,bf=0;for(const m of near(P.x,P.y,2,LB)){const s=m._sp;if(m.dead||m.pk||m.folk||m.act||m.ak>0||!s.on||s.air||m.t.boss||s.h===3||s.bk>now)continue;const k=laneAt(m,m.x,m.y);if(!k||h1(m,P.x,P.y)>nh(m)*K.hf+4)continue;const a=m.x-P.x,c=m.y-P.y,f=((a-c)*G.HW*LU+(a+c)*G.HH*K.yk*LV)/h1(m,P.x,P.y);if(f>bf){bf=f;b=m}}if(!b||bf<.05)return;LNS=now-.2;laneOff(b,b._sp);S.stat.laneYield=(S.stat.laneYield||0)+1}
const LB=[];S.now=()=>now;S.laneOn=()=>LNT>now;/* for tests */
/* it stands in the way out: to the side it is nearer to, and a little further out */
function laneOff(m,s){const k=laneAt(m,m.x,m.y);if(!k)return;if(s.h)leave(m);const X=-LV*k+LU*.35,Y=LU*k+LV*.35,a=X/G.HW,b=Y/(G.HH*K.yk),x=(a+b)/2,y=(b-a)/2,l=hyp(x,y)||1;s.bk=now+.3;s.bx=x/l;s.by=y/l;s.jr=0;s.hw=0}
function open(m,x,y,f){if(LNT>now&&m._sp.h!==1&&laneAt(m,x,y))return false;f=f||1;vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY,sk=SKIP;SKIP=null;const Q=near(x,y,NR(m),NB);SKIP=sk;for(const o of Q)if(o!==m&&stands(o)&&sep(x,y,px,py,o.x,o.y,o._sp.px,o._sp.py)<need(m,o)*f-.01)return false;
  for(const o of MV){const g=o._sp.g;if(o!==m&&g&&!o._sp.h&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)*f-.01)return false}
  for(const o of AIR){const g=o._sp.g;if(o!==m&&g&&!o._sp.on&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)*f-.01)return false}/* a boss in the air */return true}
let rel=0;/* counts every place given back */const FULL=new Map();/* kind of monster -> [rel, hero x, y] when there was no room at the front for it: until something is given back or the hero moves there is no use in looking again */
const VACP=[0,0];/* the place at the front that was given up last */
/* where somebody last stood at the front: a gap that is just wide enough is found there at once, however the search happens to lie */
const LEFT=[],DEATH=[];
S.falls=0;/* how many of the ring have fallen: the way to a picked monster is looked at again (index.html, wayB) */
const free_=m=>{const s=m._sp;s.assist=null;if(s.h||s.g)rel++;if(s.h===1){vac++;VACP[0]=m.x;VACP[1]=m.y;if(m.dead&&!m.t.ranged&&!s.air&&(m.lay==null||m.lay===layer)){S.falls++;DEATH.push([m.x,m.y,now+4,layer,G.P.x,G.P.y,foot(m)]);if(DEATH.length>6)DEATH.shift()}if(!m.t.ranged){if(LEFT.length>5)LEFT.shift();LEFT.push([m.x,m.y,now+15])}}if(s.h||s.g)ver++;s.h=0;s.g=null;s.way=null;s.out=0;s.tight=0;s.calm=0};
const wipe=m=>{const s=m._sp;free_(m);s.no=0;s.stop=0;s.bl=0;s.yu=0;s.cl=0;s.v=0};
/* may m have the ground (px,py: its side there) at (x,y): on open ground, on nobody who stands, on no landing place. 0: yes, else what is wrong: 1 not a number, 2 wall, 3 a body, 4 a landing place */
function wrong(m,x,y,px,py){if(!(isFinite(x)&&isFinite(y)&&isFinite(px)&&isFinite(py)))return 1;if(!G.free(x,y))return 2;const sk=SKIP;SKIP=null;const Q=near(x,y,NR(m),NB);SKIP=sk;for(const o of Q)if(o!==m&&stands(o)&&sep(x,y,px,py,o.x,o.y,o._sp.px,o._sp.py)<need(m,o)-.05)return 3;for(const o of AIR){const g=o._sp.g;if(o!==m&&g&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)-.05)return 4}return 0}
/* the only place where s.g is written: always place and side together, always seen by everybody else, and looked at once more in the moment it is taken (wrong), whoever found it and however. false: refused, it has no place then.
   fly: the landing place of a leap. It goes before the claims of those who walk, but not before another landing place, and with nothing better it is kept all the same (see land) */
function reserve(m,x,y,k,fly){const s=m._sp;vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY,z=s.lg,e=wrong(m,x,y,px,py);if(e===1||e&&!fly){const b=S.stat.refused;b[e]=(b[e]||0)+1;if(S.log)S.log('refused',m);if(s.g)free_(m);return false}/* the same place again is no progress */const same=z&&s.lay===layer&&hyp(z[0]-x,z[1]-y)<.12&&now-s.prog<K.hold*.8;for(const o of MV){const g=o._sp.g;if(o!==m&&g&&!o._sp.h&&!o._sp.air&&sep(x,y,px,py,g[0],g[1],g[2],g[3])<need(m,o)-.01){free_(o);S.stat.over++;ask(o)}}s.g=[x,y,px,py];s.lg=s.g;s.k=k;if(!same){s.exp=now+K.life;s.prog=now;s.pd=99}s.lay=layer;s.hx=G.P.x;s.hy=G.P.y;s.vc=vac;s.at=now;s.sl=0;s.tw=0;s.sh=0;ver++;return true}
const take=(m,b)=>reserve(m,b[0],b[1],hyp(b[0]-G.P.x,b[1]-G.P.y)<=lim(m,b[0],b[1])?1:2);/* for a substitute place: what it is good for depends on where it is */
/* the same for every monster, chosen by the player or not */
const lim=(m,x,y,d)=>reachC(m,x-G.P.x,y-G.P.y,d)*.985;
const beyond13=(m,x,y,w)=>{const d=hyp(x-G.P.x,y-G.P.y);return d>lim(m,x,y,d)*(w?1.012:1)};
/* could m strike from (x,y), nobody else thought of (for measuring) */S.fits=(m,x,y)=>hyp(x-G.P.x,y-G.P.y)<=lim(m,x,y)&&clear(m,x,y,1)&&G.free(x,y)&&G.los(x,y,G.P.x,G.P.y);
const no=(m,x,y)=>{const s=m._sp;if(!(s.no>now))return false;for(const q of s.nl)if(q[2]>now&&(q[3]==null||q[3]===vac&&hyp(G.P.x-q[4],G.P.y-q[5])<.3)&&hyp(G.P.x+q[0]-x,G.P.y+q[1]-y)<(q[3]==null?.5:.3))return true;return false};
/* remembers for t seconds that it could not get to (x,y): the last few such places. tried: it has walked there and did not get through, so there is no use in trying again before one of those who strike there leaves or the hero moves */
const deny=(m,x,y,t,tried)=>{const s=m._sp;if(!(s.no>now))s.nl=[];else if(s.nl.length>7)s.nl.shift();s.nl.push(tried?[x-G.P.x,y-G.P.y,now+t,vac,G.P.x,G.P.y]:[x-G.P.x,y-G.P.y,now+t]);s.no=Math.max(s.no||0,now+t)};
/* candidate places in reused rows [cost,x,y] */
const CD=[];let cn=0;const cand=(w,x,y)=>{let r=CD[cn];if(!r)r=CD[cn]=[0,0,0,0];r[0]=w;r[1]=x;r[2]=y;r[3]=0;cn++};
/* the rows as a heap: the cheapest comes first, and only as many are looked at closely as are needed */
function down(i){const r=CD[i];for(;;){let c=i*2+1;if(c>=cn)break;if(c+1<cn&&CD[c+1][0]<CD[c][0])c++;if(CD[c][0]>=r[0])break;CD[i]=CD[c];i=c}CD[i]=r}
const EDGE27=!/[?&]r27edge=0\b/.test(location.search),EDGES=[.03,.5,.97];
const heap=()=>{for(let i=(cn>>1)-1;i>=0;i--)down(i)},cpop=()=>{const r=CD[0];cn--;CD[0]=CD[cn];CD[cn]=r;if(cn)down(0);return r};
let UN=0;/* work done, in bodies compared */
/* plain arrays: they grow with the crowd, there is no number beyond which somebody is forgotten */
const SX=[],SY=[],SN=[],SP=[],SQ=[],SO=[],SF=[],ST=[],SH=[],SS=[],SNN=[],SAX=[],SAY=[],BX=[],BY=[],BR=[],BP=[],BQ=[],BL=[],BHX=[],BHY=[];
/* k 1: where it can strike from; 2: behind the others. Candidates: straight ahead, touching one body, fitting between two. No angles round the hero are ever listed */
const ONE=[1,-1];
/* R13 exact broadphase candidate: preserve original first blocker, index
   order and logical UN. Memo is scoped to one synchronous place call.
   Default in the R13 test build after repeated exact trace/CPU checks; ?r13room=0 restores the previous search. */
const ROOM13=!/[?&]r13room=0\b/.test(location.search),R13_CELL=64,R13_DIM=64,R13_MASK=R13_DIM-1,R13_TAG=new Uint32Array(R13_DIM*R13_DIM),R13_POOL=new Array(R13_DIM*R13_DIM);let R13_GEN=0;
const roomKey13=(x,y)=>(x&R13_MASK)*R13_DIM+(y&R13_MASK);
function roomIndex13(sn,cm){if(++R13_GEN>=4294967295){R13_TAG.fill(0);R13_GEN=1}for(let i=0;i<sn;i++){
  const ax=SAX[i]+cm+1e-6,ay=SAY[i]+cm+1e-6,
    x0=Math.floor((SX[i]-ax)/R13_CELL),x1=Math.floor((SX[i]+ax)/R13_CELL),
    y0=Math.floor((SY[i]-ay)/R13_CELL),y1=Math.floor((SY[i]+ay)/R13_CELL);
  if(!Number.isFinite(x0+y0+x1+y1)||x1-x0>32||y1-y0>32)return false;
  /* Hash aliasing only adds conservative candidates; it cannot omit one.
     Exact original predicate/ordering still decides all collisions. */
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=roomKey13(x,y);let a=R13_POOL[k];if(R13_TAG[k]!==R13_GEN){R13_TAG[k]=R13_GEN;if(!a)a=R13_POOL[k]=[];else a.length=0}if(a[a.length-1]!==i)a.push(i)}}
  return true}
function roomList13(X,Y){const k=roomKey13(Math.floor(X/R13_CELL),Math.floor(Y/R13_CELL));return R13_TAG[k]===R13_GEN?R13_POOL[k]:ONE13}
const ONE13=[];
const R10CAND=!/[?&]r10cand=0\b/.test(location.search),CK10=[];
const R16GEOM=!/[?&]r16geom=0\b/.test(location.search),CK16=[];
function candidateKey(m,k,fl,rg,HW,FY,cm,d,R,far,wt,bn){if(!R10CAND||fl||bn<5||m._sp.h!==2)return null;
  const P=G.P,A=CK10;A.length=0;A.push(k,rg,HW,FY,cm,d,R,far,wt,bn,m.x,m.y,P.x,P.y,m._sp.cr,K.near,K.var,K.inn);
  for(let i=0;i<bn;i++)A.push(BX[i],BY[i],BR[i],BP[i],BQ[i]);
  if(k===1&&!rg)for(const q of LEFT)if(q[2]>now)A.push(q[0],q[1]);
  return A}
function heapReuse(m,k,key){if(!key)return null;const s=m._sp,slot=k-1,a=s.r10cand||(s.r10cand=[null,null]),z=a[slot]||(a[slot]={key:[],repeat:false,n:0,rows:null});let same=z.key.length===key.length;
  if(same)for(let i=0;i<key.length;i++)if(!Object.is(z.key[i],key[i])){same=false;break}
  if(!same){z.key.length=key.length;for(let i=0;i<key.length;i++)z.key[i]=key[i];z.repeat=false;z.n=0;z.sig16=null;return z}
  z.repeat=true;if(!z.n)return z;cn=z.n;if(!R11HEAP)for(let i=0;i<cn;i++){let r=CD[i];if(!r)r=CD[i]=[0,0,0,0];const q=i*4;r[0]=z.rows[q];r[1]=z.rows[q+1];r[2]=z.rows[q+2];r[3]=z.rows[q+3]}S.stat.r10CandHit=(S.stat.r10CandHit||0)+1;S.stat.r10CandSaved=(S.stat.r10CandSaved||0)+cn;return z}
function heapRemember(z){if(!z||!z.repeat||z.n||!cn||cn>1024)return;const n=cn*4;if(!z.rows||z.rows.length<n)z.rows=new Float64Array(n);for(let i=0;i<cn;i++){const a=CD[i],q=i*4;z.rows[q]=a[0];z.rows[q+1]=a[1];z.rows[q+2]=a[2];z.rows[q+3]=a[3]}z.n=cn;if(R11HEAP){if(!z.hi||z.hi.length<cn){z.hi=new Uint16Array(cn);z.order=new Uint16Array(cn)}for(let i=0;i<cn;i++)z.hi[i]=i;z.left=cn;z.ordered=0;z.row=z.row||[0,0,0,0]}S.stat.r10CandBuild=(S.stat.r10CandBuild||0)+1}
/* R11: lazy exact pop stream. Each cached heap owns immutable candidate
   rows and a cursor heap of row indices. Extend its pop sequence only as
   far as a live plan actually asks; future frames reuse the prefix. This
   distributes the expensive heap ordering over demand, without deferring
   any attack/place decision, copying the entire heap, or changing tie order. */
function cachedPop11(z){const p=z.n-cn;let row;if(p<z.ordered){row=z.order[p];S.stat.r11HeapReuse=(S.stat.r11HeapReuse||0)+1}
  else{const H=z.hi,R=z.rows;row=H[0];const n=--z.left,r=H[n],w=R[r*4];let i=0;while(i*2+1<n){let c=i*2+1;if(c+1<n&&R[H[c+1]*4]<R[H[c]*4])c++;if(R[H[c]*4]>=w)break;H[i]=H[c];i=c}if(n)H[i]=r;z.order[z.ordered++]=row;S.stat.r11HeapNew=(S.stat.r11HeapNew||0)+1}
  cn--;z.row16=row;const a=z.row,q=row*4;a[0]=z.rows[q];a[1]=z.rows[q+1];a[2]=z.rows[q+2];a[3]=z.rows[q+3];return a}
/* R16: the candidate heap is already exact and immutable when reused.
   Memoize only its body clearance and (explicit stable adapter) reach
   predicates. All dynamic forbidden places, collisions, terrain/LOS, scoring,
   ordering and logical work charges still run. Every dependent value is keyed. */
function geometry16(z,m,k,cm,mw,mf,mh,ff,hh){
  if(!R16GEOM||!R11HEAP||!z||cm&&G.placeReachStable!==true)return null;
  const reach=k===1&&G.placeReachStable===true&&G.reachStable===true;
  const a=CK16; a.length=0;a.push(mw,mf,mh,ff,hh,G.HW,K.yk,cm);if(cm)a.push(front(m),fq(m));
  if(reach)a.push(G,G.stop,G.bodyR,META16,m.type,m.t.ranged,G.bodyR(m),S.mode,K.air,m._sp.big1|0);
  let old=z.sig16,eq=old&&old.length===a.length;
  if(eq)for(let i=0;i<a.length;i++)if(!Object.is(a[i],old[i])){eq=false;break}
  if(!eq){z.sig16=a.slice();if(!z.geo16||z.geo16.length<z.n)z.geo16=new Uint8Array(z.n);else z.geo16.fill(0,0,z.n)}
  return z.geo16
}
// R18. Keep candidate order and work charges. Compile geometry and scoring independently.
function intersections18(bn,HW,FY,w1,rad){
  for(let i=0;i<bn;i++)for(let j=0;j<i;j++){const u=BX[j]-BX[i],v=BY[j]-BY[i],X=(u-v)*HW,Y=(u+v)*FY,L2=X*X+Y*Y,li=BL[i],lj=BL[j],q=BR[i]+BR[j]+li+lj;if(L2<1||L2>q*q)continue;const L=Math.sqrt(L2);
    /* For two circles the two mirror solutions use the same intersection
       length and height. Retain the original +/- order and every candidate. */
    if(!li&&!lj){const a=BR[i]+li*.5,b=BR[j]+lj*.5,p=(L2+a*a-b*b)/(2*L),h2=a*a-p*p;if(h2>=0){const h=Math.sqrt(h2);for(const e of ONE){const he=h*e;w1((X*p-Y*he)/L,(Y*p+X*he)/L,i)}}continue}
    for(const e of ONE){let a=BR[i]+li*.5,b=BR[j]+lj*.5,x=0,y=0,ok=false;/* the radii depend on the direction: once more with those of the first answer */
      for(let n=li+lj?3:1;n--;){const p=(L2+a*a-b*b)/(2*L),h2=a*a-p*p;ok=h2>=0;if(!ok)break;const h=Math.sqrt(h2)*e;x=(X*p-Y*h)/L;y=(Y*p+X*h)/L;if(n){a=rad(i,x/a,y/a);b=rad(j,(x-X)/b,(y-Y)/b)}}
      if(ok)w1(x,y,i)}}
}
function build18(m,k,fl,rg,HW,FY,cm,d,R,far,wt,bn,dx,dy,a0,cached){const P=G.P,s=m._sp;
  const far2=far*far,add1=(x,y)=>{const u=x-P.x,v=y-P.y,q2=u*u+v*v;if(q2>far2)return;const q=Math.sqrt(q2);let w;if(k===2)w=hyp(x-m.x,y-m.y)+q*wt;else if(!rg&&d<.75)w=hyp(x-m.x,y-m.y);else{let e=Math.atan2(v,u)-a0;if(e>Math.PI)e-=TAU;else if(e<-Math.PI)e+=TAU;w=abs(e)*Math.min(d,q+.7)+abs(d-q)*.8+(rg?0:q*K.inn)}cand(w,x,y)};

  /* R8: values shared by all candidate directions of this synchronous plan. */
  if(!rg&&k===1)for(let i=0;i<bn;i++)BL[i]=abs(BP[i])+abs(BQ[i])+cm;
  if(cm)for(let i=0;i<bn;i++){BHX[i]=(P.x-BX[i]-P.y+BY[i])*HW;BHY[i]=(P.x-BX[i]+P.y-BY[i])*FY}
  /* how far out body i is touched in the direction (ex,ey): its own half length and m's (which faces the hero there) count as far as they lie that way */
  const rad=(i,ex,ey)=>{if(!cm&&!BP[i]&&!BQ[i])return BR[i];let q=BR[i]+abs(BP[i]*ex+BQ[i]*ey);if(cm){const X=BHX[i]-ex*q,Y=BHY[i]-ey*q,l=Math.sqrt(X*X+Y*Y)||1;q+=cm*abs(X*ex+Y*ey)/l}return q};
  if(k===1){for(const q of rg?[Math.min(d,R*(.82+.14*s.cr)),R*.98]:[R*(K.near-K.var*s.cr),R*.98])add1(P.x+dx/d*q,P.y+dy/d*q)}
  else for(let q=R+.25;q<d;q+=.45)add1(P.x+dx/d*q,P.y+dy/d*q);/* behind the others, but no further off than it must */
  add1(m.x,m.y);
  if(k===1&&!rg)for(const q of LEFT)if(q[2]>now){const n0=cn;add1(q[0],q[1]);if(cn>n0)CD[n0][3]=1/* somebody of its size may have stood a hair further out than one plans to */}
  /* R27: a big one that strikes over the heads reaches further in one sector than in the next (tip). Where it can stand is then often a thin strip at the very edge of the better sector, which touches nobody, and no candidate above falls into it: with the place there, it stood and waited for a minute. ?r27edge=0: as before */
  if(EDGE27&&k===1&&!rg&&s.big1&&big26(m))for(let i=0;i<16;i++)for(const f of EDGES){const a=(i+f)*.39269908,x=cos(a),y=sin(a),q=lim(m,P.x+x,P.y+y,1)*.999;add1(P.x+x*q,P.y+y*q)}
  const w1=(X,Y,i)=>add1(BX[i]+(X/HW+Y/FY)/2,BY[i]+(Y/FY-X/HW)/2);
  for(let i=0;i<bn;i++){const u=m.x-BX[i],v=m.y-BY[i],t=Math.atan2((u+v)*FY,(u-v)*HW),q=k===2?5:7;for(let e=0;e<q;e++){const a=t+(e&1?1:-1)*((e+1)>>1)*.5,ex=cos(a),ey=sin(a),r=rad(i,ex,ey);w1(ex*r,ey*r,i)}}
  if(!rg&&k===1)intersections18(bn,HW,FY,w1,rad);
  /* nothing found that way, or no way to it: a wall may bound the room that is left, and then no body touches it. The ground about the hero is gone through square by square */
  if(fl&&rg)for(let i=0;i<W1.n;i++){const t=W1.q[i];add1((t%GN+W1.x+.5)*CS,(((t/GN)|0)+W1.y+.5)*CS)}
  if(fl&&!rg){const n=Math.ceil(R/.15);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(i*i+j*j<=n*n&&i*i+j*j>5)add1(P.x+i*.15,P.y+j*.15)}
  heap();heapRemember(cached)}
function score18(c,m,k,rg,HW,FY,HX,HY,hm,sn,x,y,bc){const P=G.P;
    {const X=(x-y)*HW,Y=(x+y)*FY,fa=full(m,Math.atan2(y-P.y,x-P.x)),hd=k===2&&!rg?hyp(X-HX,Y-HY):0;UN+=sn*.35;for(let i=0;i<sn&&c<bc;i++){const a=SX[i]-X,e=SY[i]-Y;if(abs(a)>90||abs(e)>150)continue;const o=SO[i],fo=SF[i],v=e/K.yk,ho=ST[i];
      /* how much of the one behind would be hidden by the one in front: share of its width x share of its height */
      const wb=v>0?fa:fo,wf=v>0?fo:fa,hb=v>0?hm:ho,hf=v>0?ho:hm,hx=Math.min(1,((wb+wf*.8)*.5-abs(a))/wb),hy=Math.min(1,(hf-abs(v))/hb);if(hx>0&&hy>0&&hx*hy>K.seen)c+=K.hide*(k===2?K.hw:1)*(hx*hy-K.seen);
      /* side by side with a neighbour, both as far from the hero: that is how a second and third ring come about. Half a body further back, or aslant behind the one in front, is just as good and costs nothing */
      if(k===2&&!rg&&SS[i]){const n=SN[i]*K.rowr/* not only the one it touches: all those about it. Looking at the nearest alone, they still stood in rows a few bodies apart */,g2=a*a+e*e;if(g2<n*n){const h=abs(SH[i]-hd)/(SN[i]*K.rowd);if(h<1)c+=K.row*(1-h)*(1.3-Math.sqrt(g2)/n)}}
      if(k===1&&!rg&&SS[i]){const g2=a*a+e*e;if(g2>8000)continue;const n=SN[i],w=(fa+fo)*.5,g=Math.sqrt(g2);if(g<w&&w>n)c+=K.soft*(w-g)/(w-n);/* a gap too narrow for anybody, for the next of them or for the hero to slip out: close up to it, or stand well clear */if(K.dead&&g>n+4&&g<n+K.hero+2)c+=K.dead}}}
  return c
}
/* R26: with big ones only two or three find room at the front, and whoever is next has a body's length and more to walk once a place comes free. So those behind close up as the queue before them empties, instead of standing on where
   they first stopped: NEXT weighs how near the hero a waiting place lies against the walk to it. Nobody walks faster and nobody reaches further. ?r26next=0: as before */
let NEXT=1;const NEXTON=!/[?&]r26next=0\b/.test(location.search);
function place(m,k,fl){const P=G.P,s=m._sp,HW=G.HW,FY=G.HH*K.yk,dx=m.x-P.x,dy=m.y-P.y,d0=hyp(dx,dy),d=d0||.01,a0=Math.atan2(dy,dx),cm=shp(m).c,gw=K.wgap+K.wvar*s.cr*Math.max(0,Math.min(1,(60-foot(m))/30))/* the big ones stand shoulder to shoulder *//* how much room it likes to have while it waits is its own, from close up to half a body and more, for those next in turn as well: they used to stop where they touched the front, all as far out, and that was the second ring */,sl=(k===2?gw+.03:s.h===2?1:1+.06*s.cr)*1.003/* who has waited fits into the narrowest gap */,rg=!!m.t.ranged,R=reachC(m,dx,dy,d0),far=k===1?rg?R:most(m):K.wait+7,fn=k===2?gw:1;cn=0;let bn=0,sn=0;
  /* R10: the round-body geometry is constant during this plan. */
  const mw=foot(m),mf=cm?0:front(m),mh=(mw+K.hero)*.5,ff=cm?0:fq(m),hh=G.HH;
  const clearHere=cm?(x,y)=>clear(m,x,y,1):(x,y)=>{VX=VY=0;const u=P.x-x,v=P.y-y,X=(u-v)*HW;let Y=(u+v)*hh*K.yk;if(Y<0)Y*=ff;if(Math.sqrt(X*X+Y*Y)<mh)return false;const a=x-P.x,b=y-P.y,xx=abs(a-b)*HW,yy=(a+b)*hh;return !(yy>0&&xx<mw*.5+5&&yy<mf)};
  /* is there room among those that stand and the places taken */
  let last=0,allRound=!cm,roomScans=0,indexed=0,roomQueries=0,roomSaved=0;/* whoever was in the way of the last candidate is asked first */
  const room=(x,y)=>{const X=(x-y)*HW,Y=(x+y)*FY;if(cm)vec(m,P.x-x,P.y-y);else VX=VY=0;const px=VX,py=VY,ax=abs(px),ay=abs(py);let ok=true,dg=-1;let L=null,at=0,prev=0;
    for(let z=-1;z<sn;z++){let i=z<0?last:z;
      if(z===0&&ROOM13&&sn>=16&&sn<=128){if(!indexed&&++roomScans>=8){indexed=roomIndex13(sn,cm)?1:-1}if(indexed===1){L=roomList13(X,Y);roomQueries++}}
      if(z>=0&&L){if(at>=L.length){const n=sn-prev;for(let q=0;q<n;q++)UN++;roomSaved+=n;break}i=L[at++];const n=i-prev;for(let q=0;q<n;q++)UN++;roomSaved+=n;prev=i+1;z=i}
      if(i>=sn)break;UN++;const a=SX[i]-X,e=SY[i]-Y;
      /* If either axis cannot reach the other capsule, the exact segment test cannot collide. Margin only admits extra tests, never rejects a close case. */
      if((a*a+e*e<SNN[i])||!allRound&&(cm||SP[i]||SQ[i])&&abs(a)<=SAX[i]+ax+1e-8&&abs(e)<=SAY[i]+ay+1e-8&&sd2(a,e,px,py,SP[i],SQ[i])<SNN[i]){const o=SO[i]._sp;if(o.on&&!o.h&&!o.air&&!firm5(o)&&(k<o.k||k===o.k&&(dg<0?dg=hyp(x-m.x,y-m.y)+K.give:dg)<hyp(o.g[0]-SO[i].x,o.g[1]-SO[i].y)))continue;last=i;ok=false;break}}
    return ok};
  const wt=(K.qw-K.qv*s.cr)*(k===2?NEXT:1);
  if(!rg||k===2){BX[0]=P.x;BY[0]=P.y;BR[0]=(foot(m)+K.hero)*.5*(1.01+.12*s.cr);BP[0]=BQ[0]=0;bn=1}
  /* the ground that is taken: whoever stands, and every reservation it may not take over (see open) */
  const bf=k===1&&!rg?far+1:k===2?3.2:3,HX=(P.x-P.y)*HW,HY=(P.x+P.y)*FY,hm=tall(m);
  for(const L of[ALL,FOLK])for(const o of L){if(o===m)continue;const q=o._sp;const g=q.air||q.on&&!q.h?q.g:null;if(q.air&&!g)continue;if(q.on&&!q.h&&!g)continue;const x=g?g[0]:o.x,y=g?g[1]:o.y,n=need(m,o),h=hyp(x-P.x,y-P.y);
    if(h<far+2.6){SP[sn]=g?g[2]:q.px;SQ[sn]=g?g[3]:q.py;if(SP[sn]||SQ[sn])allRound=false;SX[sn]=(x-y)*HW;SY[sn]=(x+y)*FY;SN[sn]=n;const nn=n*fn-.01;SNN[sn]=nn*nn;SAX[sn]=nn+abs(SP[sn]);SAY[sn]=nn+abs(SQ[sn]);SO[sn]=o;SF[sn]=full(o,Math.atan2(y-P.y,x-P.x));ST[sn]=tall(o);SS[sn]=stands(o);SH[sn]=k===2&&!rg&&SS[sn]?hyp(SX[sn]-HX,SY[sn]-HY):0;sn++}
    if((k===1&&!rg?h:hyp(x-m.x,y-m.y))<bf||k===2&&h<R+.6){BX[bn]=x;BY[bn]=y;BR[bn]=n*sl;BP[bn]=g?g[2]:q.px;BQ[bn]=g?g[3]:q.py;bn++}}
  /* SIZE26: a big one that strikes over the heads does not stand in the way of a small one that is on its way in, nor where a small one has just fallen (DEATH, four seconds) as long as another waits: the gap is too narrow for the big one, the small one goes in */
  let hole=null;if(SIZE26&&k===1&&s.big1&&big26(m)){const Q=[],R0=shp(m).r;let r=99;for(let i=0;i<sn;i++){const o=SO[i],q=o._sp;if(foot(o)<LARGE&&!o.t.ranged&&q.on&&!q.h&&!q.air&&q.k===1)Q.push([SX[i],SY[i],shp(o).r+R0])}
    if(DEATH.length)for(const o of ALL)if(!o.dead&&!o.t.ranged&&foot(o)<LARGE&&!o._sp.air&&o._sp.h!==1&&hyp(o.x-P.x,o.y-P.y)<R+K.wait+2)r=Math.min(r,shp(o).r);
    if(r<99)for(const q of DEATH){if(q[6]>=LARGE)continue;const X=(q[0]-q[1])*HW,Y=(q[0]+q[1])*FY;let ok=true;for(let i=0;i<sn&&ok;i++)ok=SO[i]._sp.on&&!SO[i]._sp.h||hyp(SX[i]-X,SY[i]-Y)>=(shp(SO[i]).r+r)*.9;if(ok)Q.push([X,Y,r+R0])}
    if(Q.length)hole=(x,y)=>{const X=(x-y)*HW,Y=(x+y)*FY;for(const q of Q)if(hyp(X-q[0],Y-q[1])<q[2])return true;return false}}
  /* R10: only an identical geometry key can reuse the exact old initial heap.
     Every live collision/terrain check and the same UN budget still runs. */
  const ck=candidateKey(m,k,fl,rg,HW,FY,cm,d,R,far,wt,bn),cached=heapReuse(m,k,ck),reuse=!!(cached&&cached.n),geo=reuse?geometry16(cached,m,k,cm,mw,mf,mh,ff,hh):null,reach16=geo&&k===1&&G.placeReachStable===true&&G.reachStable===true;let hit16=0,miss16=0;
  if(!reuse)build18(m,k,fl,rg,HW,FY,cm,d,R,far,wt,bn,dx,dy,a0,cached);
  /* cheapest first; a place where arms and weapons would cover a neighbour costs a little more */
  let b=null,bc=1e9;const u1=UN+K.cap;UN+=cn*.35+bn*4;while(cn){const w=reuse&&R11HEAP?cachedPop11(cached):cpop();if(w[0]>=bc||b&&UN>u1)break;/* the rest can only be dearer; or it has looked long enough and has a good one */const x=w[1],y=w[2];UN+=.25;
    if(geo){const i=cached.row16;let v=geo[i];
      if(v&3){hit16++;if(cm)vec(m,P.x-x,P.y-y);else VX=VY=0;if(v&2)continue}else{miss16++;const ok=clearHere(x,y);geo[i]=v| (ok?1:2);if(!ok)continue}
      if(no(m,x,y))continue;
      if(k===1){if(reach16){v=geo[i];if(v&12){hit16++;if(v&8)continue}else{miss16++;const bad=beyond13(m,x,y,w[3]);geo[i]=v|(bad?8:4);if(bad)continue}}else if(beyond13(m,x,y,w[3]))continue}
    }else if(!clearHere(x,y)||no(m,x,y)||k===1&&beyond13(m,x,y,w[3]))continue;
    if(!room(x,y)||hole&&hole(x,y)||!G.free(x,y)||!G.los(x,y,P.x,P.y)||fl&&!wet(m,x,y))continue;
    const c=score18(w[0],m,k,rg,HW,FY,HX,HY,hm,sn,x,y,bc);
    if(c<bc){bc=c;b=[x,y]}}
  if(hit16||miss16){S.stat.r16GeoHit=(S.stat.r16GeoHit||0)+hit16;S.stat.r16GeoMiss=(S.stat.r16GeoMiss||0)+miss16}
  if(roomQueries){S.stat.r13RoomQueries=(S.stat.r13RoomQueries||0)+roomQueries;S.stat.r13RoomSaved=(S.stat.r13RoomSaved||0)+roomSaved}
  return b}
/* a spot within a short step where it has its full ground */
function beside(m,R){for(let r=.08;r<=R;r+=.08)for(let i=0;i<10;i++){const a=m._sp.cr*6+i*.628,x=m.x+cos(a)*r,y=m.y+sin(a)*r;if(!no(m,x,y)&&clear(m,x,y,1)&&open(m,x,y)&&G.free(x,y)&&G.los(x,y,G.P.x,G.P.y)&&straight(m,x,y))return[x,y]}return null}
/* ---------- the way there ---------- */
/* one map of shut squares per body size (small, middle, big, huge), shared by all and made anew only when someone has settled or left */
/* R10: a small direct-index front cache for the original terrain maps.
   Tags store the exact key; aliasing falls back to the original Map, never
   an earlier or approximate terrain result. clear() invalidates both. */
const R10FAST=!/[?&]r10cache=0\b/.test(location.search);
function gridCacheR10(dirs){const M=new Map();if(!R10FAST)return M;const size=64*64*dirs,keys=new Float64Array(size),vals=new Uint8Array(size);
  return {epoch:0,get(k,t){const v=vals[t];if(v&&keys[t]===k)return v-1;const r=M.get(k);if(r!==undefined){keys[t]=k;vals[t]=r+1}return r},set(k,v,t){keys[t]=k;vals[t]=v+1;M.set(k,v);return this},clear(){this.epoch++;vals.fill(0);M.clear()}}}
/* R20: the same answers as a Map, kept in one open table of numbers. A Map of 28,000 entries was built and thrown away again every few seconds (it grows by copying itself, and leaves the old one to the garbage collector); here emptying is one number, and nothing is ever allocated unless the table is three quarters full. ?r20grid=0: as before */
const GRID20=R10FAST&&!/[?&]r20grid=0\b/.test(location.search);
function gridCache(dirs){if(!GRID20)return gridCacheR10(dirs);let bits=dirs>1?16:14,size=1<<bits,sh=32-bits,mask=size-1,keys=new Float64Array(size),tags=new Uint32Array(size),vals=new Uint8Array(size),gen=1,n=0;
  const put=(k,v)=>{let i=Math.imul(k|0,0x9e3779b1)>>>sh;while(tags[i]===gen){if(keys[i]===k){vals[i]=v;return}i=(i+1)&mask}tags[i]=gen;keys[i]=k;vals[i]=v;n++};
  const grow=()=>{const K0=keys,T0=tags,V0=vals,g=gen;bits++;size=1<<bits;sh=32-bits;mask=size-1;keys=new Float64Array(size);tags=new Uint32Array(size);vals=new Uint8Array(size);gen=1;n=0;for(let i=0;i<K0.length;i++)if(T0[i]===g)put(K0[i],V0[i])};
  return {epoch:0,get(k){let i=Math.imul(k|0,0x9e3779b1)>>>sh;while(tags[i]===gen){if(keys[i]===k)return vals[i];i=(i+1)&mask}return undefined},set(k,v){if(n>=size*.75)grow();put(k,v);return this},clear(){this.epoch++;n=0;if(++gen>=4294967295){tags.fill(0);gen=1}},get size(){return n}}}
/* Exact R12 AI candidates remain opt-in until repeated device tail-latency results are consistent. */
const R12RASTER=/[?&]r12raster=1\b/.test(location.search);
const CS=.4,GN=48,SZ=[24,34,45,64],RS=SZ.map(()=>{const a=new Uint8Array(GN*GN);return {ver:-1,x:0,y:0,a,words:new Uint32Array(a.buffer),count:R12RASTER?new Uint32Array(GN*GN):null,hero:R12RASTER?[]:null,ready:false,body:new Map(),tick:0}}),TER=gridCache(1);let terT=0;
const ground=(i,j)=>{const k=i*65536+j,t=(i&63)*64+(j&63);let v=TER.get(k,t);if(v==null){v=G.free((i+.5)*CS,(j+.5)*CS)?1:0;TER.set(k,v,t)}return v};
/* from one square to the next. Both middles may be free and a corner or a thin wall lie between them: then the maps showed a way that no foot could walk, and a monster pressed against that corner for good. 0: shut, 1: clear, 2: only a little to the side of the straight line */
const EDG=gridCache(4);
function gate(i,j,di,dj){if(di<0||!di&&dj<0){i+=di;j+=dj;di=-di;dj=-dj}const d=di?dj+1:3,k=(i*65536+j)*4+d,t=((i&63)*64+(j&63))*4+d;let v=EDG.get(k,t);if(v==null){v=0;const x=(i+.5+di*.5)*CS,y=(j+.5+dj*.5)*CS,l=di&&dj?.7071:1;for(const o of[0,.08,-.08,.16,-.16])if(G.free(x-dj*l*o,y+di*l*o)){v=o?2:1;break}EDG.set(k,v,t)}return v}
const cls=m=>{const w=foot(m)+shp(m).c*.6;return w<=SZ[0]?0:w<=SZ[1]?1:w<=SZ[2]?2:3};
function raster(c){const r=RS[c],P=G.P,X=Math.floor(P.x/CS)-GN/2,Y=Math.floor(P.y/CS)-GN/2;if(r.ver===ver&&r.x===X&&r.y===Y)return r;
  if(!R12RASTER)return rasterBase12(c);
  S.stat.raster++;UN+=250;
  /* The previous body counts are exact (not the saturated 0/1/2 map).
     Remove each changed footprint and add its new one. Unchanged footprints
     need no cell writes, even when a reservation bumped the version. Rebuild
     on an origin/adapter reset. A duplicated roster is handled conservatively
     and forces a complete rebuild on the next request. */
  const inc=r.ready&&r.g===G&&r.x===X&&r.y===Y,A=r.a,C=r.count,hero=r.hero;
  if(inc){S.stat.r12RasterDelta=(S.stat.r12RasterDelta||0)+1;for(const t of hero)A[t]=C[t]>1?2:C[t]}else{A.fill(0);C.fill(0)}
  hero.length=0;r.ver=ver;r.x=X;r.y=Y;r.g=G;
  const add=t=>{const n=++C[t];A[t]=n>1?2:n},sub=t=>{const n=--C[t];A[t]=n>1?2:n},hw=G.HW,hh=G.HH,yk=K.yk,tick=++r.tick;
  let skipped=0,dup=false;
  for(const L of[ALL,FOLK])for(const o of L){if(o._sp.air||!stands(o))continue;
    const q=o._sp,n=(SZ[c]+foot(o))*.5*K.wf*.96,R=Math.ceil((n+shp(o).c)/TD()/CS)+1;
    let z=r.body.get(o);
    if(z&&z.tick===tick){dup=true;for(const t of z.cells)add(t);continue}
    const changed=!z||z.x!==o.x||z.y!==o.y||z.px!==q.px||z.py!==q.py||z.n!==n||z.R!==R||z.X!==X||z.Y!==Y||z.hw!==hw||z.hh!==hh||z.yk!==yk;
    if(changed){
      if(inc&&z)for(const t of z.cells)sub(t);
      const cells=z?z.cells:[],ci=Math.floor(o.x/CS)-X,cj=Math.floor(o.y/CS)-Y;cells.length=0;
      for(let j=Math.max(0,cj-R);j<=Math.min(GN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(GN-1,ci+R);i++)
        if(sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)<n)cells.push(j*GN+i);
      if(!z){z={cells};r.body.set(o,z)}z.x=o.x;z.y=o.y;z.px=q.px;z.py=q.py;z.n=n;z.R=R;z.X=X;z.Y=Y;z.hw=hw;z.hh=hh;z.yk=yk;
    }
    z.tick=tick;if(!inc||changed)for(const t of z.cells)add(t);else skipped+=z.cells.length;
  }
  for(const [o,z] of r.body)if(z.tick!==tick){if(inc)for(const t of z.cells)sub(t);r.body.delete(o)}
  {const ci=Math.floor(P.x/CS)-X,cj=Math.floor(P.y/CS)-Y;for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++)if(gap((i+X+.5)*CS,(j+Y+.5)*CS,P.x,P.y)<(SZ[c]+K.hero)*.5*.92){const t=j*GN+i;A[t]=2;hero.push(t)}}
  r.ready=!dup;S.stat.r12RasterSaved=(S.stat.r12RasterSaved||0)+skipped;return r}

function rasterBase12(c){const r=RS[c],P=G.P,X=Math.floor(P.x/CS)-GN/2,Y=Math.floor(P.y/CS)-GN/2;if(r.ver===ver&&r.x===X&&r.y===Y)return r;S.stat.raster++;UN+=250;r.ver=ver;r.x=X;r.y=Y;const A=r.a;A.fill(0);
  /* The version also changes on reservations and unrelated planning work.
     Reuse each standing body's exact sparse footprint while its geometry
     and grid origin are unchanged; still rebuild the combined map and keep
     the old version/work semantics. No moving body or stale reservation is
     substituted for current collision geometry. */
  const hw=G.HW,hh=G.HH,yk=K.yk,tick=++r.tick;
  for(const L of[ALL,FOLK])for(const o of L){if(o._sp.air||!stands(o))continue;
    const q=o._sp,n=(SZ[c]+foot(o))*.5*K.wf*.96,R=Math.ceil((n+shp(o).c)/TD()/CS)+1;
    let z=r.body.get(o);
    if(!z||z.x!==o.x||z.y!==o.y||z.px!==q.px||z.py!==q.py||z.n!==n||z.R!==R||z.X!==X||z.Y!==Y||z.hw!==hw||z.hh!==hh||z.yk!==yk){
      const cells=z?z.cells:[],ci=Math.floor(o.x/CS)-X,cj=Math.floor(o.y/CS)-Y;cells.length=0;
      for(let j=Math.max(0,cj-R);j<=Math.min(GN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(GN-1,ci+R);i++)
        if(sep((i+X+.5)*CS,(j+Y+.5)*CS,0,0,o.x,o.y,q.px,q.py)<n)cells.push(j*GN+i);
      if(!z){z={cells};r.body.set(o,z)}z.x=o.x;z.y=o.y;z.px=q.px;z.py=q.py;z.n=n;z.R=R;z.X=X;z.Y=Y;z.hw=hw;z.hh=hh;z.yk=yk;
    }
    z.tick=tick;for(const t of z.cells)A[t]=A[t]?2:1;
  }
  for(const [o,z] of r.body)if(z.tick!==tick)r.body.delete(o);
  {const ci=Math.floor(P.x/CS)-X,cj=Math.floor(P.y/CS)-Y;for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++)if(gap((i+X+.5)*CS,(j+Y+.5)*CS,P.x,P.y)<(SZ[c]+K.hero)*.5*.92)A[j*GN+i]=2}return r}
/* who waits stands on the map itself, and a big one covers so many squares that it was shut in by its own body: it found no way round the hero, or round a wall, and waited two steps off for good. Its own squares do not count for it */
const own=(m,r,t)=>{if(r.a[t]!==1||!stands(m))return false;const q=m._sp;return sep((t%GN+r.x+.5)*CS,(((t/GN)|0)+r.y+.5)*CS,0,0,m.x,m.y,q.px,q.py)<(SZ[cls(m)]+foot(m))*.5*K.wf*.96},barred=(m,r,t)=>r.a[t]>0&&!own(m,r,t);
/* one much taller than the hero may not walk close before the hero (hsep). The shared map knows only the hero's round ground, so the way led straight through there, and a big one leaned on it, gave up and set out again, for good */
let HB=0;const tallway=m=>{HB=fq(m)<.999?Math.min(nh(m)*K.hf,hs(m)-.3):0},nearhero=(m,i,j)=>{if(!HB)return false;const x=(i+.5)*CS,y=(j+.5)*CS;return hyp(x-G.P.x,y-G.P.y)<3&&hsep(m,x,y,0,0,G.P.x,G.P.y)<HB};
const QD=new Float32Array(GN*GN),QP=new Int16Array(GN*GN),QS=new Int32Array(GN*GN),QC=new Int32Array(GN*GN),NMAX=600,HK=new Float32Array(NMAX*8+16),HI=new Int16Array(NMAX*8+16);let HN=0,stamp=0;/* a square opened adds eight at most, so the heap cannot run over */
const D8=[1,0,1,-1,0,1,0,1,1,0,-1,1,1,1,1.42,-1,-1,1.42,1,-1,1.42,-1,1,1.42];
function hpush(d,k){let i=HN++;while(i){const p=(i-1)>>1;if(HK[p]<=d)break;HK[i]=HK[p];HI[i]=HI[p];i=p}HK[i]=d;HI[i]=k}
function hpop(){const r=HI[0],d=HK[--HN],k=HI[HN];let i=0;for(;;){let c=i*2+1;if(c>=HN)break;if(c+1<HN&&HK[c+1]<HK[c])c++;if(HK[c]>=d)break;HK[i]=HK[c];HI[i]=HI[c];i=c}HK[i]=d;HI[i]=k;return r}
/* first body met on a straight walk along (cx,cy) for L tiles, 1: none. only: those that stand */
/* what the lengths of two bodies add when one walks towards the other */
const along=(m,o,X,Y)=>{const c=shp(m).c,q=o._sp;if(!c&&!q.px&&!q.py)return 0;return(c*.7+abs(q.px*X+q.py*Y)/(Math.sqrt(X*X+Y*Y)||1))*.85};
function hit(m,cx,cy,L,Q,only){const HW=G.HW,HH=G.HH,yk=K.yk,X=(cx-cy)*HW,Y=(cx+cy)*HH*yk,v2=X*X+Y*Y,ms=shp(m),r=ms.r,c=ms.c;let b=1;for(const o of Q){if(o===m||only&&!stands(o))continue;const u=o.x-m.x,v=o.y-m.y,ox=(u-v)*HW,oy=(u+v)*HH*yk,t=(ox*X+oy*Y)/v2;if(t<=0)continue;const q=o._sp,extra=!c&&!q.px&&!q.py?0:(c*.7+abs(q.px*ox+q.py*oy)/(Math.sqrt(ox*ox+oy*oy)||1))*.85,n=(r+shp(o).r)*WF+extra,n2=n*n,g2=ox*ox+oy*oy,c2=g2-t*t*v2;if(c2>=n2)continue;if(g2<n2)return 0;const e=(t-Math.sqrt((n2-c2)/v2))/L;if(e<b)b=Math.max(0,e)}return b}
/* how near its middle comes to the hero's on its way past, px: it goes round the hero, not through */
const hr=m=>(foot(m)+K.hero)*.5*K.hf*1.002;
/* nor through the ground before the hero where a tall one may not stand */
const round2=(m,x,y)=>{tallway(m);const P=G.P,L=hyp(x-m.x,y-m.y),n=Math.ceil(L/.12),h0=hsep(m,m.x,m.y,0,0,P.x,P.y)-.5;for(let i=1;i<n;i++){const h=hsep(m,m.x+(x-m.x)*i/n,m.y+(y-m.y)*i/n,0,0,P.x,P.y);if(h<HB-.5&&h<h0)return false}return true};
const straight=(m,x,y)=>{const u=x-m.x,v=y-m.y,L=hyp(u,v);if(L<.05)return true;const P=G.P,a=P.x-m.x,b=P.y-m.y,X=(u-v)*G.HW,Y=(u+v)*G.HH*K.yk,A=(a-b)*G.HW,B=(a+b)*G.HH*K.yk,t=(A*X+B*Y)/(X*X+Y*Y),h=hr(m);if(t>0&&t<1&&hyp(A-X*t,B-Y*t)<h&&A*A+B*B>h*h)return false;if(fq(m)<.999&&!round2(m,x,y))return false;return hit(m,u/L,v/L,L,near(m.x+u/2,m.y+v/2,L/2+NR(m),NS),true)>=1&&line(m.x,m.y,x,y,0)/* what one can see over (water, a low fence) one can not always walk over */};
/* is (x,y) a step out of those it was set down in, and into nobody else */
const out=(m,x,y)=>{const s=m._sp;for(const o of near(x,y,NR(m),PB)){if(o===m||!stands(o))continue;const q=o._sp,g=sep(x,y,s.px,s.py,o.x,o.y,q.px,q.py);if(g<need(m,o)*K.wf&&g<S.sep(m,o)+.5)return false}return true};
/* A place shut in by those that stand is mostly a small pocket: looked at from inside, that shows after a few squares, where the search from outside would go through hundreds */
const BQ1=new Int16Array(96);
function shut(m,r,ex,ey,sx,sy){const A=r.a;stamp++;let n=0,h=0;const add=(i,j)=>{if(i<0||j<0||i>=GN||j>=GN||abs(i-sx)<=1&&abs(j-sy)<=1)return true;const t=j*GN+i;if(QC[t]===stamp||barred(m,r,t)||!ground(i+r.x,j+r.y)||nearhero(m,i+r.x,j+r.y))return false;QC[t]=stamp;if(n>=96)return true;BQ1[n++]=t;return false};
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(add(ex+i,ey+j))return false;while(h<n){const t=BQ1[h++],i=t%GN,j=(t/GN)|0;for(let q=0;q<24;q+=3)if(add(i+D8[q],j+D8[q+1]))return false}UN+=n*.5;return true}
/* the last bit from the middle of a square to the place itself, past those that stand: the squares are too coarse for it */
function leg(m,x,y,gx,gy){const s=m._sp,u=gx-x,v=gy-y,l=hyp(u,v);if(l<.05)return true;const n=Math.ceil(l/.12),Q=near(gx,gy,NR(m)+l,NS);for(const o of Q){if(o===m||!stands(o))continue;const q=o._sp,w=need(m,o)*K.wf*.98;let z=sep(x,y,s.px,s.py,o.x,o.y,q.px,q.py);for(let i=1;i<=n;i++){const e=sep(x+u*i/n,y+v*i/n,s.px,s.py,o.x,o.y,q.px,q.py);if(e<w&&e<z-.01)return false;z=e}}return true}
/* All the ground m can walk to near the hero, between those that stand. When the cheapest place turned out to have no way, only places on this ground are compared (place with fl): else the same few behind a wall or a comrade would come up again and again and the one it can get to would never have its turn */
const FLD=SZ.map(()=>({t:new Uint8Array(GN*GN),q:new Int16Array(GN*GN),n:0,ver:-1,x:0,y:0,id:0,ht:1}));let W1=null,fids=0;const R11FLOOD=!/[?&]r11flood=0\b/.test(location.search)&&R10FAST,R12FLOOD=R11FLOOD&&/[?&]r12flood=1\b/.test(location.search),FM12=new Map(),FMAX12=48;
function floodSlot12(m){let z=FM12.get(m);if(z){FM12.delete(m);FM12.set(m,z);return z}
  if(FM12.size>=FMAX12){const a=FM12.keys().next().value;z=FM12.get(a);FM12.delete(a);z.key=null}else z={key:null,a:new Uint32Array(GN*GN/4),t:new Uint8Array(GN*GN),q:new Int16Array(GN*GN),n:0};
  FM12.set(m,z);return z}
const sameWords12=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true};const FWALK=new Uint8Array(GN*GN),FGR=new Uint8Array(GN*GN);/* the last flood per body size: whoever stands on the same ground uses it as well */
const inside=(m,f)=>{const i=Math.floor(m.x/CS)-f.x,j=Math.floor(m.y/CS)-f.y;return i>=0&&j>=0&&i<GN&&j<GN&&f.t[j*GN+i]===1};
function flood(m){const c=cls(m),r=raster(c),f=W1=FLD[c],A=r.a,P=G.P;tallway(m);const ht=fq(m);if(f.ver===r.ver&&f.x===r.x&&f.y===r.y&&abs(f.ht-ht)<.06&&inside(m,f))return true;f.ht=ht;const sx=Math.floor(m.x/CS)-r.x,sy=Math.floor(m.y/CS)-r.y;f.ver=-1;if(sx<0||sy<0||sx>=GN||sy>=GN)return false;f.ver=r.ver;f.id=++fids;f.x=r.x;f.y=r.y;const T=f.t,Q=f.q,L=Math.max(cdist(m),most(m)+1,5)+1.6;
  /* Reservation-only version bumps can rebuild the identical raster. The
     actual map bytes, start, mobility and terrain cache epochs must match.
     Preserve the original fresh flood id and logical work even on a hit. */
  const p=m._sp,key=R11FLOOD?[G,r.x,r.y,c,sx,sy,m.x,m.y,p.px,p.py,stands(m),foot(m),ht,HB,L,P.x,P.y,G.HW,G.HH,K.yk,K.wf,TER.epoch,EDG.epoch]:null;
  const memo12=key&&R12FLOOD?floodSlot12(m):null;
  /* A previous flood for this exact body and complete raster may have been
     displaced by a different body of the same size. Keep a bounded LRU of
     per-body traversals. Retain the original traversal result and new id. */
  if(memo12&&memo12.key&&key.every((v,i)=>Object.is(v,memo12.key[i]))&&sameWords12(r.words,memo12.a)){T.set(memo12.t);Q.set(memo12.q);f.n=memo12.n;UN+=f.n*.4;S.stat.flood=(S.stat.flood||0)+1;S.stat.r11FloodHit=(S.stat.r11FloodHit||0)+1;S.stat.r12FloodHit=(S.stat.r12FloodHit||0)+1;return true}
  if(!memo12&&key&&f.memo&&key.every((v,i)=>Object.is(v,f.memo[i]))&&f.memoA){let same=true;const words=new Uint32Array(A.buffer,A.byteOffset,A.byteLength/4);for(let i=0;i<words.length;i++)if(words[i]!==f.memoA[i]){same=false;break}
    if(same){UN+=f.n*.4;S.stat.flood=(S.stat.flood||0)+1;S.stat.r11FloodHit=(S.stat.r11FloodHit||0)+1;return true}}
  if(!memo12&&key){f.memo=key;const words=r.words;if(!f.memoA)f.memoA=new Uint32Array(words.length);f.memoA.set(words)}
  T.fill(0);let h=0,n=0;T[sy*GN+sx]=1;Q[n++]=sy*GN+sx;
  /* Eight neighbours can ask about the same cell. Geometry and terrain
     are fixed during this synchronous flood; remember only this search. */
  FWALK.fill(0);FGR.fill(0);const gr=(p,w)=>{const u=w*GN+p;let z=FGR[u];if(!z){z=ground(p+r.x,w+r.y)?1:2;FGR[u]=z}return z===1};
  const pass=(u,p,w)=>{let z=FWALK[u];if(!z){z=(!(abs(p-sx)+abs(w-sy)>1&&barred(m,r,u))&&gr(p,w)&&!nearhero(m,p+r.x,w+r.y))?1:2;FWALK[u]=z}return z===1};
  while(h<n){const t=Q[h++],i=t%GN,j=(t/GN)|0;for(let q=0;q<24;q+=3){const p=i+D8[q],w=j+D8[q+1];if(p<0||w<0||p>=GN||w>=GN)continue;const u=w*GN+p;if(T[u]||!pass(u,p,w))continue;if(p!==i&&w!==j&&(!gr(p,j)||!gr(i,w))||!gate(i+r.x,j+r.y,p-i,w-j))continue;const a=(p+r.x+.5)*CS-P.x,b=(w+r.y+.5)*CS-P.y;if(a*a+b*b>L*L)continue;T[u]=1;Q[n++]=u}}
  f.n=n;if(memo12){memo12.key=key;memo12.a.set(r.words);memo12.t.set(T);memo12.q.set(Q);memo12.n=n}UN+=n*.4;S.stat.flood=(S.stat.flood||0)+1;return true}
const AWALK=new Uint8Array(GN*GN),AGR=new Uint8Array(GN*GN);
const wet=(m,x,y)=>{const r=W1,i=Math.floor(x/CS)-r.x,j=Math.floor(y/CS)-r.y;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=i+a,w=j+b;if(p>=0&&w>=0&&p<GN&&w<GN&&r.t[w*GN+p]&&leg(m,(p+r.x+.5)*CS,(w+r.y+.5)*CS,x,y))return true}return false};
/* false: there is no way at all */
function way(m,g){const s=m._sp;s.way=null;if(straight(m,g[0],g[1]))return true;S.stat.way++;const r=raster(cls(m)),A=r.a,sx=Math.floor(m.x/CS)-r.x,sy=Math.floor(m.y/CS)-r.y,ex=Math.floor(g[0]/CS)-r.x,ey=Math.floor(g[1]/CS)-r.y;if(sx<0||sy<0||ex<0||ey<0||sx>=GN||sy>=GN||ex>=GN||ey>=GN)return true;
  tallway(m);if(!s.tight&&shut(m,r,ex,ey,sx,sy)){S.stat.shut=(S.stat.shut||0)+1;return false}
  const near0=s.tight?5:0;/* somebody was set down on it: it may work its way out of there (walk lets it move apart only) */stamp++;HN=0;const s0=sy*GN+sx,H=(i,j)=>{const a=abs(i-ex),b=abs(j-ey);return Math.max(a,b)+.42*Math.min(a,b)};QD[s0]=0;QS[s0]=stamp;QP[s0]=-1;hpush(H(sx,sy),s0);let e=-1,n=0;
  /* R8: a cell rejected for static geometry cannot become passable halfway through this synchronous search. */
  AWALK.fill(0);AGR.fill(0);const gr=(p,w)=>{const u=w*GN+p;let z=AGR[u];if(!z){z=ground(p+r.x,w+r.y)?1:2;AGR[u]=z}return z===1};
  const pass=(t,p,w)=>{let z=AWALK[t];if(!z){z=(!(A[t]&&(near0?abs(p-sx)+abs(w-sy)>near0||!out(m,(p+r.x+.5)*CS,(w+r.y+.5)*CS):abs(p-sx)+abs(w-sy)>1&&!own(m,r,t)))&&gr(p,w)&&!nearhero(m,p+r.x,w+r.y))?1:2;AWALK[t]=z}return z===1};
  while(HN){const k=hpop();if(QC[k]===stamp)continue;QC[k]=stamp;const i=k%GN,j=(k/GN)|0;if(abs(i-ex)<=1&&abs(j-ey)<=1&&(near0||leg(m,(i+r.x+.5)*CS,(j+r.y+.5)*CS,g[0],g[1]))){e=k;break}if(++n>NMAX){UN+=n;return false};
    for(let q=0;q<24;q+=3){const p=i+D8[q],w=j+D8[q+1];if(p<0||w<0||p>=GN||w>=GN)continue;const t=w*GN+p;if(QC[t]===stamp||!pass(t,p,w))continue;if(p!==i&&w!==j&&(!gr(p,j)||!gr(i,w)))continue;/* not across the corner of a wall */const eg=gate(i+r.x,j+r.y,p-i,w-j);if(!eg)continue;const nd=QD[k]+D8[q+2]+(eg>1?1:0);if(QS[t]!==stamp||nd<QD[t]){QS[t]=stamp;QD[t]=nd;QP[t]=k;hpush(nd+H(p,w),t)}}}
  UN+=n;if(e<0)return false;const L=[g];for(let k=e;k>=0&&k!==s0;k=QP[k])L.push([(k%GN+r.x+.5)*CS,(((k/GN)|0)+r.y+.5)*CS]);L.reverse();s.way=L;return true}
/* ---------- round the walls ---------- */
/* One map of walking distances from the hero over open ground, shared by all who are far off or have a wall between (Dijkstra from the hero, 8 directions, the same squares as above). It is made a part at a time and the last finished one serves until then. Bodies are not in it: those are walked round or waited for.
   Without it the way was looked for by each for itself with the game's own short search, whose rescue from a corner works by letting go of the ground: in narrow places those behind stood for a minute */
const FN=84,FD=[new Int16Array(FN*FN),new Int16Array(FN*FN)],FO=[{x:0,y:0,px:1e9,py:0,lay:-1,at:-9},{x:0,y:0,px:1e9,py:0,lay:-1,at:-9}],FBK=Array.from({length:16},()=>[]),FT2=gridCache(1),FC8=[1,0,5,-1,0,5,0,1,5,0,-1,5,1,1,7,-1,-1,7,1,-1,7,-1,1,7];let fi=0,fcur=-1,fneed=0,ftT=0,fleft=0;
const open2=(i,j)=>{const k=i*65536+j,t=(i&63)*64+(j&63);let v=FT2.get(k,t);if(v==null){v=G.free((i+.5)*CS,(j+.5)*CS)?1:0;FT2.set(k,v,t);fbud-=3}return v};let fbud=0;
function field(dt){const P=G.P;if((ftT+=dt)>30){ftT=0;FT2.clear();EDG.clear()}
  if(fcur<0){const f=FO[fi];if(!fneed||f.lay===layer&&hyp(P.x-f.px,P.y-f.py)<.5&&now-f.at<4)return;fneed=0;const q=FO[1-fi],A=FD[1-fi];q.lay=layer;q.px=P.x;q.py=P.y;q.x=Math.floor(P.x/CS)-FN/2;q.y=Math.floor(P.y/CS)-FN/2;q.obstacle=false;A.fill(32767);for(const b of FBK)b.length=0;fleft=0;
    const ci=FN/2,R=2;/* right up to the hero: a wall it leans on is no way. Only where that leaves nothing, .3 short of it */for(const z of[.04,.3]){if(fleft)break;for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const X=(q.x+ci+i+.5)*CS,Y=(q.y+ci+j+.5)*CS;if(hyp(X-P.x,Y-P.y)<.75&&open2(q.x+ci+i,q.y+ci+j)&&line(X,Y,P.x,P.y,z)){const k=(ci+j)*FN+ci+i;A[k]=0;FBK[0].push(k);fleft++}}}fcur=0}
  const q=FO[1-fi],A=FD[1-fi];fbud=K.flow*Math.min(dt,.05)*60;
  /* Refreshing an already valid stationary, obstacle-free shared field is background work.
     Complete initial/changed-player maps at the original rate. The previous
     complete map remains usable until the new one is published atomically. */
  if(R11FIELD&&MV.length>=16&&FO[fi].lay===layer&&FO[fi].obstacle===false&&q.obstacle===false&&Object.is(FO[fi].px,P.x)&&Object.is(FO[fi].py,P.y)&&HV[2]===0){const orig=fbud;fbud=Math.min(fbud,RQ.length?700:1100);if(fbud<orig)S.stat.r11FieldSlices=(S.stat.r11FieldSlices||0)+1}

  while(fleft>0&&fbud>0){const B=FBK[fcur&15];if(!B.length){fcur++;continue}const k=B.pop();fleft--;if(A[k]!==fcur)continue;fbud--;const i=k%FN,j=(k/FN)|0;
    for(let n=0;n<24;n+=3){const a=i+FC8[n],b=j+FC8[n+1];if(a<0||b<0||a>=FN||b>=FN)continue;const t=b*FN+a;let c=fcur+FC8[n+2];if(A[t]<=c)continue;if(!open2(a+q.x,b+q.y)||n>=12&&(!open2(a+q.x,j+q.y)||!open2(i+q.x,b+q.y))){q.obstacle=true;continue}const eg=gate(i+q.x,j+q.y,a-i,b-j);if(eg!==1)q.obstacle=true;if(!eg)continue;if(eg>1&&(c+=2,A[t]<=c))continue;A[t]=c;FBK[c&15].push(t);fleft++}}
  if(fleft<=0){q.at=now;fi=1-fi;fcur=-1;S.stat.field=(S.stat.field||0)+1}}
/* open ground all along from (x,y) to (tx,ty), stopping r short of it */
function line(x,y,tx,ty,r){const u=tx-x,v=ty-y,L=hyp(u,v)-r;if(L<=0)return true;const n=Math.ceil(L/.08),a=u/(L+r)*L/n,b=v/(L+r)*L/n;for(let i=1;i<=n;i++)if(!G.free(x+a*i,y+b*i))return false;return true}
/* straight to the hero without a wall between: looked at four times a second */
function sees(m,d){const s=m._sp;if(now>=s.lt){s.lt=now+.22+s.cr*.06;s.ls=d<14&&line(m.x,m.y,G.P.x,G.P.y,.55)}return s.ls}
/* The square it stands in has no way, a neighbour's has and is not to be seen in a straight line: is it round a bend, or behind a wall? Looked at by the small step, within a tile and a quarter */
const NW=new Uint8Array(441),NWQ=new Int16Array(441);
function nearway(m,f,A){NW.fill(0);let n=0,b=32767;NW[220]=1;NWQ[n++]=220;const i0=Math.floor(m.x/CS)-f.x,j0=Math.floor(m.y/CS)-f.y;for(let h=0;h<n;h++){const k=NWQ[h],i=k%21,j=(k/21)|0,x=m.x+(i-10)*.125,y=m.y+(j-10)*.125,p=Math.floor(x/CS)-f.x,q=Math.floor(y/CS)-f.y;if(abs(p-i0)<2&&abs(q-j0)<2&&A[q*FN+p]<b&&hyp((p+f.x+.5)*CS-x,(q+f.y+.5)*CS-y)<.12)b=A[q*FN+p];for(let d=0;d<4;d++){const a=i+(d<2?d*2-1:0),c=j+(d>1?d*2-5:0);if(a<0||c<0||a>20||c>20||NW[c*21+a])continue;NW[c*21+a]=1;if(G.free(m.x+(a-10)*.125,m.y+(c-10)*.125))NWQ[n++]=c*21+a}}S.stat.nearway=(S.stat.nearway||0)+1;return b}
/* the walk to the hero round the walls, in tiles. Unknown (no map yet, too far): -1. No way: 1e9 */
function round1(m){const f=FO[fi];fneed=1;if(f.lay!==layer||hyp(G.P.x-f.px,G.P.y-f.py)>5)return-1;const i=Math.floor(m.x/CS)-f.x,j=Math.floor(m.y/CS)-f.y;if(i<1||j<1||i>=FN-1||j>=FN-1)return-1;const A=FD[fi],s=m._sp,own=A[j*FN+i]<32767;if(!own&&now<s.r1t&&s.r1f===f.at)return s.r1;let b=32767,b2=32767;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const v=A[(j+c)*FN+i+a];if(v>=b)continue;/* from a square that has no way itself, a neighbour's way counts only if one can walk over there: it may lie behind a thin wall */if(own||line(m.x,m.y,(i+a+f.x+.5)*CS,(j+c+f.y+.5)*CS,0))b=v;else b2=Math.min(b2,v)}if(b>=32767&&b2<32767)b=nearway(m,f,A);const w=b>=32767?1e9:b*CS/5;if(!own){s.r1=w;s.r1t=now+.25;s.r1f=f.at}return w}
/* ---------- the way home ----------
   The game walks a monster home in a straight line, and gives up after 25 seconds wherever it is: behind a tree or a wall it stayed there for good. Here it looks for a way over the ground, at its own pace, round walls and bodies. Nothing is set anywhere.
   l: the length of this step. Returns how often it has got no nearer for two and a half seconds */
/* the game asks only at the four corners of a body, so a thin trunk between them goes unseen: the way home asks in the middle as well */
const open9=(x,y)=>G.free(x,y)&&!(G.solid&&(G.solid(x,y)||G.solid(x+.15,y)||G.solid(x-.15,y)||G.solid(x,y+.15)||G.solid(x,y-.15))),
  bare=(x,y,tx,ty,r)=>{const u=tx-x,v=ty-y,L=hyp(u,v)-r;if(L<=0)return true;const n=Math.ceil(L/.08),a=u/(L+r)*L/n,b=v/(L+r)*L/n;for(let i=1;i<=n;i++)if(!open9(x+a*i,y+b*i))return false;return true};
/* the same for one that stands right beside a trunk: away from it, never through it */
const off9=(x,y,tx,ty)=>{const u=tx-x,v=ty-y,L=hyp(u,v),n=Math.ceil(L/.05),i0=trunk(x,y)?5:1;for(let i=1;i<=n;i++){const X=x+u*i/n,Y=y+v*i/n;if(!G.free(X,Y)||i>=i0&&trunk(X,Y))return false}return true};
/* the search: over points half a tile apart (a quarter where that finds none), the nearest to home first, a piece in each frame and one monster at a time */
let HJ=null;const HW8=[],homeIn=(H,n)=>{let i=H.push(n)-1;while(i){const p=i-1>>1;if(H[p].f<=n.f)break;H[i]=H[p];i=p}H[i]=n},homeOut=H=>{const r=H[0],n=H.pop();if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1].f<H[c].f)c++;if(H[c].f>=n.f)break;H[i]=H[c];i=c}H[i]=n}return r};
const N8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.415],[1,-1,1.415],[-1,1,1.415],[-1,-1,1.415]];
/* R24: the short cut along the way home does not lead through the hero, nor through those the search has just gone round. (x,y): where it would walk to in a straight line */
const past24=(m,x,y,only)=>{if(!HOME24||!m._sp.in)return true;const h=only?null:m._sp.hm,L=hyp(x-m.x,y-m.y),n=Math.min(40,Math.ceil(L/.2)),B=h&&h.B&&h.Bt>now?h.B:null,H=!G.P.dead&&nh(m)*Math.max(K.hf,1)*1.01,f=fq(m);if(H&&hyp(G.P.x-m.x,G.P.y-m.y)<L+3){let d0=hero24(G.P.x-m.x,G.P.y-m.y,f);for(let i=1;i<=n;i++){const t=i*.2/L,d=hero24(G.P.x-m.x-(x-m.x)*Math.min(1,t),G.P.y-m.y-(y-m.y)*Math.min(1,t),f);if(d<H&&d<d0-.01)return false;d0=d}}
  if(B)for(const b of B){if(b[3])continue;let d0=gap(m.x,m.y,b[0],b[1]);for(let i=1;i<=n;i++){const t=Math.min(1,i*.2/L),d=gap(m.x+(x-m.x)*t,m.y+(y-m.y)*t,b[0],b[1]);if(d<b[2]&&d<d0-.01)return false;d0=d}}return true};
/* along the hero's side instead of against him: the smallest turn that comes no nearer than the bodies allow */
const round24=(m,u,v,L,l)=>{const P=G.P,f=fq(m),H=nh(m)*Math.max(K.hf,1),a=P.x-m.x,b=P.y-m.y,d=hero24(a,b,f);if(d>H*1.2+l*50)return[u,v];const w=Math.atan2(v,u);for(let i=0;i<9;i++)for(const k of i?[1,-1]:[1]){const e=w+i*k*.2,x=cos(e)*l,y=sin(e)*l;if(hero24(a-x,b-y,f)>=Math.min(H,d)+.02&&G.free(m.x+x,m.y+y))return[cos(e)*L,sin(e)*L]}return[u,v]};
S.heroAt=(m,x,y)=>hero24(G.P.x-x,G.P.y-y,fq(m))/(nh(m)*Math.max(K.hf,1));/* for the tests: 1 = touching */
/* how near the hero is on screen, seen from a body: less room is asked for behind it (fq), as in hsep */
const hero24=(u,v,f)=>{let Y=(u+v)*G.HH*K.yk;if(Y<0)Y*=f;return hyp((u-v)*G.HW,Y)};
const HOME24=!/[?&]r24home=0/.test(location.search);
const seek=(m,g)=>{const s=m._sp,J={m,g,x:m.x,y:m.y,hx:m.hx,hy:m.hy,H:[],V:new Map(),n:0,B:null};
  /* it has got no further for a while: whoever stands in the way (another player, a man at rest, one that comes the other way) counts as a wall this time */
  if(s.hm&&s.hm.fail%2&&s.in){J.B=[];for(const o of near(m.x,m.y,9,[])){if(o===m||!o.folk&&o.st==='return'&&(o._sp.id<s.id||hyp(o.x-m.x,o.y-m.y)>2))continue;if(hyp(o.x-m.hx,o.y-m.hy)>1)J.B.push([o.x,o.y,(shp(m).r+shp(m).c+shp(o).r+shp(o).c)*WF])}}
  if(HOME24&&s.in&&!G.P.dead)/* R24: the hero stands in the way as well. Without it a big one on its way home walked against him for good */(J.B=J.B||[]).push([G.P.x,G.P.y,nh(m)*Math.max(K.hf,1)*1.03,fq(m)]);
  const i0=Math.round(m.x/g),j0=Math.round(m.y/g);for(let r=0;r<3;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(abs(i),abs(j))===r&&open9((i0+i)*g,(j0+j)*g)&&(open9(m.x,m.y)?bare:off9)(m.x,m.y,(i0+i)*g,(j0+j)*g,0)&&past24(m,(i0+i)*g,(j0+j)*g,true)/* nor does the way begin on the far side of the hero */)put(J,i0+i,j0+j,hyp((i0+i)*g-m.x,(j0+j)*g-m.y),null);
  if(HOME24&&!J.H.length)/* in a crack between two walls hardly wider than nothing (the game asks at four corners only): straight back out along it, and on from there */for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){for(let r=.05;r<1.6;r+=.05){const x=m.x+u*r,y=m.y+v*r;if(!G.free(x,y))break;if(r<.15||!open9(x,y)||!past24(m,x,y,true))continue;const a=Math.round(x/g),b=Math.round(y/g);for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if(open9((a+i)*g,(b+j)*g)&&bare(x,y,(a+i)*g,(b+j)*g,0))put(J,a+i,b+j,r+hyp((a+i)*g-x,(b+j)*g-y),null);if(J.H.length){J.out=[x,y];break}}if(J.out)break}
  return J};
const put=(J,i,j,c,p)=>{const k=i*8192+j,o=J.V.get(k);if(o&&(o.c<=c+1e-6||o.shut))return;const n={i,j,c,p,f:c+hyp(i*J.g-J.hx,j*J.g-J.hy)*1.2,k,shut:false};J.V.set(k,n);homeIn(J.H,n)};
/* 0: not done yet, null: no way, else the points of the way */
const seekOn=(J,lim)=>{const g=J.g;while(lim-->0){if(!J.H.length||++J.n>(g<.5?26000:16000))return null;const n=homeOut(J.H);if(n.shut||J.V.get(n.k)!==n)continue;n.shut=true;const x=n.i*g,y=n.j*g,d=hyp(x-J.hx,y-J.hy);if(d<.8&&(bare(x,y,J.hx,J.hy,.3)||d<.5||g<.5)){const L=[[J.hx,J.hy]];for(let q=n;q;q=q.p)L.push([q.i*g,q.j*g]);return L.reverse()}
    for(const[a,b,w]of N8){const i=n.i+a,j=n.j+b,o=J.V.get(i*8192+j);if(o&&(o.shut||o.c<=n.c+w*g))continue;const X=i*g,Y=j*g;if(J.B&&J.B.some(q=>{const u=q[0]-X,v=q[1]-Y;return hero24(u,v,q[3]||1)<q[2]&&(q[3]?hero24(u,v,q[3])<hero24(q[0]-x,q[1]-y,q[3]):hyp(q[0]-X,q[1]-Y)<hyp(q[0]-x,q[1]-y))}))continue;if(abs(X-J.hx)+abs(Y-J.hy)>90||!open9(X,Y)||!open9(x+a*g/2,y+b*g/2)||a&&b&&(!open9(X,y)||!open9(x,Y)))continue;put(J,i,j,n.c+w*g,n)}}return 0};
S.seeks=()=>{while(HW8.length&&(!HJ)){const m=HW8.shift();if(m._sp)m._sp.hq=0;if(m._sp&&m.st==='return'&&!m.dead)HJ=seek(m,.5)}
  if(!HJ)return;const J=HJ,m=J.m,h=m._sp&&m._sp.hm;if(m.st!=='return'||m.dead||!h){HJ=null;return}
  const r=seekOn(J,160);if(r===0)return;if(!r&&J.g>.3){HJ=seek(m,.25);return}HJ=null;if(r&&J.out)r.unshift(J.out);h.B=J.B;h.Bt=now+4;S.stat.home=(S.stat.home||0)+1;h.ask=0;h.L=r;h.b=1e9;h.bt=now;h.nt=now+(r?0:4+m._sp.cr*2);
  if(r)/* it has walked on meanwhile: join where it can see */for(let i=Math.min(24,r.length-1);i>0;i--)if(bare(m.x,m.y,r[i][0],r[i][1],0)&&past24(m,r[i][0],r[i][1])){r.splice(0,i);break}};
/* is somebody standing on its home */
S.taken=m=>touch(m,m.hx,m.hy);
S.home=(m,l)=>{const L=passing(m);if(!L)return home18(m,l);SKIP=L;SKM=m;try{return home18(m,l)}finally{SKIP=null;SKM=null}};
const home18=(m,l)=>{const s=st(m);let h=s.hm;if(h&&h.rs>now&&h.hx===m.hx&&h.hy===m.hy){h.at=h.bt=now;return 0}if(S.flow&&h&&now-h.at<1&&!s.air){const w=S.flow.hold(m);if(w){h.at=h.bt=now;if(w!==true)S.move(m,w[0]*l*.7,w[1]*l*.7,'home');return 0}}/* it waits its turn before a narrow way */if(!h||now-h.at>1||h.hx!==m.hx||h.hy!==m.hy)h=s.hm={hx:m.hx,hy:m.hy,L:null,nt:now,b:1e9,bt:now,fail:0,ot:-9,ox:0,oy:0};h.at=now;
  if(h.L)while(h.L.length&&hyp(h.L[0][0]-m.x,h.L[0][1]-m.y)<.1)h.L.shift();
  if(now>=h.nt){if(bare(m.x,m.y,m.hx,m.hy,.3)&&past24(m,m.hx,m.hy)){h.L=null;h.nt=now+.6+s.cr*.4}else if(h.L&&h.L.length){for(let i=Math.min(6,h.L.length-1);i>0;i--)if(bare(m.x,m.y,h.L[i][0],h.L[i][1],0)&&past24(m,h.L[i][0],h.L[i][1])){h.L.splice(0,i);break}h.nt=now+.25+s.cr*.1}else if(!s.hq&&!(HJ&&HJ.m===m)){s.hq=1;HW8.push(m)}}
  if(HOME24&&s.in&&h.L&&h.L.length>24&&h.B&&h.Bt<now&&h.B.some(b=>!b[3])&&(h.back|0)<3&&!s.hq&&!(HJ&&HJ.m===m)){/* a long way round bodies that stood in the short one: they may have gone by now, so it asks for the plain way once more */h.back=(h.back|0)+1;h.fail&=~1;h.L=null;h.B=null;s.hq=1;HW8.push(m)}
  let tx=m.hx,ty=m.hy,w=0;if(h.L&&h.L.length){[tx,ty]=h.L[0];w=h.L.length}const r=hyp(tx-m.x,ty-m.y)+w;if(r<h.b-.12||w&&w<h.w){h.b=r;h.bt=now}h.w=w;
  if(now-h.bt>.5&&now>h.ot+.3&&walls(m)){const q=corner(m,tx,ty,true);if(q){h.ox=q[0];h.oy=q[1];h.ot=now+.6}else h.ot=now}
  if(HOME24&&s.in&&h.fail>1&&now-h.bt>.8&&!(h.et>now)&&!G.P.dead&&hero24(G.P.x-m.x,G.P.y-m.y,fq(m))<nh(m)*Math.max(K.hf,1)*1.35){/* wedged between the hero and a wall: a step or two away from him first, then it looks for a way anew */h.et=now+4;let b=null,bs=0;const f=fq(m);for(let k=0;k<16;k++){const u=cos(k*Math.PI/8),v=sin(k*Math.PI/8);let r=0;while(r<2&&open9(m.x+u*(r+.2),m.y+v*(r+.2))&&hero24(G.P.x-m.x-u*(r+.2),G.P.y-m.y-v*(r+.2),f)>=nh(m)*K.hf*.999)r+=.2;const d=r<.4?0:hero24(G.P.x-m.x-u*r,G.P.y-m.y-v*r,f)+s.cr*0;if(d>bs){bs=d;b=[m.x+u*r,m.y+v*r]}}if(b){h.ox=b[0];h.oy=b[1];h.ot=now+1.6;h.L=null;h.nt=h.ot}}
  if(CORK&&now-h.bt>.9&&!(h.as>now)&&s.in){h.as=now+1+s.cr*.4;letpass(m,h)}
  if(h.ot>now){if(hyp(h.ox-m.x,h.oy-m.y)<.015)h.ot=now;else{tx=h.ox;ty=h.oy}}
  if(now-h.bt>2.5){h.bt=now;h.b=1e9;h.L=null;h.nt=now;if(!s.hq&&!(HJ&&HJ.m===m))h.fail++}
  let u=tx-m.x,v=ty-m.y;const L=hyp(u,v);if(L>1e-6){if(HOME24&&s.in&&!G.P.dead)[u,v]=round24(m,u,v,L,Math.min(l,L));const k=Math.min(l,L)/L;if(S.flow&&S.flow.part)S.flow.part(m,u/L,v/L,DT);S.move(m,u*k,v*k,'home')}if(h.fail>11){/* no way for half a minute (somebody stands in the only passage): it rests where it is and tries again */h.fail=0;h.rs=now+2+2*s.cr}return h.fail};
/* is it coming round to the hero, and how many tiles has it to go. 0: it is not */
S.comes=m=>{const s=m._sp;if(!s||!s.on||m.t.ranged||m.st!=='chase')return 0;const w=round1(m);return w>=0&&w<1e9?w+.1:0};
/* where to walk next: as far down the map as can be walked in a straight line. false: the map does not help here */
function trail(m){const s=m._sp;if(now<s.nt&&s.wx!=null&&hyp(s.wx-m.x,s.wy-m.y)>.22)return true;s.wx=null;const w=round1(m);if(w<0||w>=1e9)return false;const f=FO[fi],A=FD[fi];let i=Math.floor(m.x/CS)-f.x,j=Math.floor(m.y/CS)-f.y;
  if(A[j*FN+i]>=32767){let b=32767,x=i,y=j;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const v=A[(j+c)*FN+i+a];const e=v<32767?v+(line(m.x,m.y,(i+a+f.x+.5)*CS,(j+c+f.y+.5)*CS,0)?0:900):v;if(e<b){b=e;x=i+a;y=j+c}}if(b>=32767)return false;i=x;j=y;s.wx=(i+f.x+.5)*CS;s.wy=(j+f.y+.5)*CS}
  let ax=null,ay=0;/* the first square downhill, for one that hugs a corner so closely that it sees none of them */
  for(let n=0;n<9;n++){let b=A[j*FN+i],x=-1,y=0;for(let q=0;q<24;q+=3){const a=i+D8[q],c=j+D8[q+1];if(a<0||c<0||a>=FN||c>=FN)continue;const v=A[c*FN+a];if(v<b&&(q<12||A[j*FN+a]<32767&&A[c*FN+i]<32767)&&gate(i+f.x,j+f.y,a-i,c-j)){b=v;x=a;y=c}}if(x<0)break;i=x;j=y;const X=(i+f.x+.5)*CS,Y=(j+f.y+.5)*CS;if(line(m.x,m.y,X,Y,0)){s.wx=X;s.wy=Y}else if(s.wx!=null)break;else if(ax==null){ax=X;ay=Y}}
  if(s.wx==null&&ax!=null){let bv=1e9;const I=Math.floor(m.x/CS),J=Math.floor(m.y/CS);for(let a=-2;a<3;a++)for(let c=-2;c<3;c++){const u=I+a-f.x,v=J+c-f.y;if(u<0||v<0||u>=FN||v>=FN)continue;const w=A[v*FN+u];if(w>=32767)continue;const X=(I+a+.5)*CS,Y=(J+c+.5)*CS,l=hyp(X-m.x,Y-m.y);if(l>.06&&w+l*12.5<bv&&line(m.x,m.y,X,Y,0)){bv=w+l*12.5;s.wx=X;s.wy=Y}}if(s.wx==null){s.wx=ax;s.wy=ay}}
  if(s.wx==null)return false;s.nt=now+.2+s.cr*.08;return true}
/* its foot is caught on the corner of a wall that the straight line just grazes: a hand's breadth to the side, from where the first part of the way is clear */
const walls=m=>{for(let i=0;i<8;i++)if(!G.free(m.x+cos(i*.785)*.06,m.y+sin(i*.785)*.06))return true;return false};
function corner(m,tx,ty,tk){const F=tk?(x,y)=>G.free(x,y)&&!trunk(x,y):G.free,ok=(x,y)=>{/* walked as the game walks: along the one axis, then along the other */const L=hyp(tx-x,ty-y)||1,l=Math.min(.5,L);for(let w=0;w<l;){const u=tx-x,v=ty-y,e=hyp(u,v)||1,q=w<.12?.008:.03,a=u/e*q,b=v/e*q;if(F(x+a,y))x+=a;if(F(x,y+b))y+=b;w+=q}return L-hyp(tx-x,ty-y)>l*.7};
  for(const r of[.04,.08,.14,.2,.28])for(let i=0;i<12;i++){const x=m.x+cos(i*.5236)*r,y=m.y+sin(i*.5236)*r;if(F(x,y)&&F((x+m.x)/2,(y+m.y)/2)&&ok(x,y))return[x,y]}return null}
/* is the next step of its way free of others */
const ahead=(m,x,y)=>{const u=x-m.x,v=y-m.y,l=hyp(u,v)||1;return hit(m,u/l,v/l,.45,near(m.x,m.y,NR(m)+.45,NS),false)>.7};
/* In a narrow place an archer that shoots from its distance is a cork: nobody gets past it. Whoever is held up behind it makes it walk further in while it shoots no more, until there is room */
function uncork(m,x,y){const u=x-m.x,v=y-m.y,l=hyp(u,v)||1;for(const o of near(m.x,m.y,NR(m)+.5,NS)){if(o===m||!o.t.ranged||!o._sp.on||!o._sp.h||o._sp.up>now||o.ak>K.blow)continue;const a=o.x-m.x,b=o.y-m.y,e=hyp(a,b)||1;if((a*u+b*v)/(e*l)>.35&&S.sep(m,o)<need(m,o)*1.5&&hyp(o.x-G.P.x,o.y-G.P.y)>2.2){o._sp.up=now+1.4;S.stat.uncork=(S.stat.uncork||0)+1}}}
/* Those who shoot stop as soon as the hero is in reach, one behind the other, and in a narrow place the last ones are left out of reach for good. When m finds no place, the shooters before it move up, those nearest the hero first (two at a time, each for a second or so, between two shots), and the row closes up behind them */
function moveon(m){const s=m._sp,P=G.P;if(s.mo>now)return;s.mo=now+.7+s.cr*.3;const d=cdist(m);let n=0;for(const o of near(m.x,m.y,3.6,PD[3]).filter(o=>o!==m&&o.t.ranged&&o._sp.on&&o._sp.h&&!(o._sp.up>now-1.2)&&!(o.ak>K.blow)&&!o.act&&cdist(o)>2.3&&cdist(o)<d-.05).sort((a,b)=>cdist(a)-cdist(b))){if(n>1)break;if(!sees(o,cdist(o))?!(trail(o)&&ahead(o,o._sp.wx,o._sp.wy)):!ahead(o,P.x,P.y))continue;o._sp.up=now+.8+o._sp.cr*.5;n++;S.stat.moveon=(S.stat.moveon||0)+1}}
/* Several come to a narrow place from different sides and hold each other fast there. Whoever has the shorter way left goes first: those who touch it and have the longer way, on their feet or waiting, take a step back, and so do those behind them */
/* open ground and a hero who stands: there is nothing to press through for */
const still=(m,wl)=>wl&&HV[2]===0&&!tightspot(m);
/* R30: it stands in the hero's way out and cannot step aside, because those next to it do not move: whoever strikes there kept his place even between two blows, and whoever is nearer to the hero was not asked at all. The hero pushed for six seconds and more. While a way out is kept open they make room as well, all but those in the middle of a blow or a skill, and bosses. ?r30out=0 is off */
const OUT30=!/[?&]r30out=0\b/.test(location.search);
function giveway(m,x,y,wide){const out=OUT30&&LNT>now&&laneAt(m,m.x,m.y),w=round1(m);for(const o of near(m.x,m.y,NR(m)+.3,NQ).slice()){const q=o._sp;if(o===m||!q.on||q.h===1&&!(out&&!o.act&&!o.t.boss)||q.h===3||o.ak>0||q.air||q.bk>now||S.sep(m,o)>need(m,o)*1.2)continue;const v=round1(o);if(!out&&(v<w-.01||v-w<.01&&q.id<m._sp.id)&&!(HYB&&q.h===2&&v>w-.9&&now-q.ht>.8)/* who only stands there has no right of way over one who walks */)continue;const a=o.x-m.x,b=o.y-m.y,e=hyp(a,b)||1;if(!wide&&(a*x+b*y)/e<.2)continue;/* wedged between a corner and somebody beside or behind it: that one goes back as well */if(q.h)leave(o);q.bk=now+.35+q.cr*.2;q.bx=a/e;q.by=b/e;S.stat.back=(S.stat.back||0)+1}}
const tightspot=m=>{for(let i=0;i<8;i++)if(!G.free(m.x+cos(i*.785)*.6,m.y+sin(i*.785)*.6))return true;return false};
/* its feet are inside a wall (thrown or set down there): it walks out to the nearest open ground, it is not lifted out */
function climb(m,dt){for(let r=.06;r<1.6;r+=.08)for(let i=0;i<16;i++){const a=i*.3927,x=m.x+cos(a)*r,y=m.y+sin(a)*r;if(!G.free(x,y)||r<.9&&touch(m,x,y)||gap(x,y,G.P.x,G.P.y)<nh(m)*K.hf&&gap(x,y,G.P.x,G.P.y)<hs(m))continue;const l=Math.min(1,G.speed(m)*dt/r);m.x+=(x-m.x)*l;m.y+=(y-m.y)*l;sync(m);m._sp.mvd=1;m._sp.hd=a;return true}return false}
/* ---------- requests: worked off by time, not by frames, so every device decides equally fast ---------- */
const RQ=[];let tok=0,bud=0;
const ask=m=>{if(FLOW31)return;const s=m._sp;if(!s.ask){s.ask=1;s.at=now;RQ.push(m)}};
const fkey=m=>m.type+(Math.floor((Math.atan2(m.y-G.P.y,m.x-G.P.x)+TAU)/.7854)&7);/* those of a kind that come from the same side */
const FZ=new Map();/* the same after the whole ground was gone through: then it holds for all of that kind who stand on the same ground, from whatever side */
const nope=m=>{const q=!m.t.ranged&&FULL.get(fkey(m));return q&&now<q[3]&&q[0]===rel&&q[1]===G.P.x&&q[2]===G.P.y&&same(m,q)};
/* what one found out holds for those on the same ground only. Another, further off and with a way of its own to the gap, looks for itself: it used to wait for seconds behind the answer of one that was shut in */
const same=(m,q)=>{const f=FLD[cls(m)];return f.id===q[4]&&inside(m,f)};
/* can a long body, arriving at g the way it will, still come round to face the hero there, between those that stand? Else it would lie across in a place it holds for nothing */
function turns(m,g){const s=m._sp;if(!shp(m).c)return true;const w=s.way,q=w&&w.length>1?w[w.length-2]:m,x0=m.x,y0=m.y,p0=s.px,q0=s.py;const ux=g[0]-(q===m?m.x:q[0]),uy=g[1]-(q===m?m.y:q[1]);if(hyp(ux,uy)>.12){vec(m,ux,uy);s.px=VX;s.py=VY}m.x=g[0];m.y=g[1];const ok=swing(m,G.P.x-g[0],G.P.y-g[1],stands);m.x=x0;m.y=y0;s.px=p0;s.py=q0;return ok}
/* There is room at the hero's side, but those who strike shut the way to it, as in the mouth of a nook. One of them that can get there moves up into it between two of its blows, and m gets the place it leaves. Not more than twice for one stand of the hero */
function moveup(m){const s=m._sp,P=G.P;if(s.mt>now)return;s.mt=now+1;const g=place(m,1);if(!g)return;const L=near((m.x+g[0])/2,(m.y+g[1])/2,3,PD[3]).filter(o=>{const q=o._sp;if(hyp(P.x-q.mx,P.y-q.my)>.3){q.mk=0;q.mx=P.x;q.my=P.y}return o!==m&&q.h===1&&!o.t.ranged&&!o.t.boss&&!o.act&&!(o.ak>0)&&q.mk<2&&hyp(o.x-g[0],o.y-g[1])<2.6&&hyp(o.x-m.x,o.y-m.y)<3}).sort((a,b)=>hyp(a.x-m.x,a.y-m.y)-hyp(b.x-m.x,b.y-m.y));
  for(const o of L){const q=o._sp;UN+=60;q.h=0;/* it is no longer in its own way */const c=place(o,1),ok=c&&hyp(c[0]-o.x,c[1]-o.y)>.3&&hyp(c[0]-g[0],c[1]-g[1])<.8&&hyp(c[0]-m.x,c[1]-m.y)>hyp(o.x-m.x,o.y-m.y)&&reach(o,c);q.h=1;if(!ok){q.way=null;continue}q.mk++;go2(o,c,1);s.fz=null;s.no=0;s.ck=now+.1;S.stat.moveup=(S.stat.moveup||0)+1;if(S.log)S.log('moveup',o);return}}
const reach=(m,g)=>way(m,g)&&turns(m,g);
/* it gives up what it had for the place g, and keeps the way just found */
const go2=(m,g,k)=>{const s=m._sp,w=s.way;if(s.h)leave(m);if(reserve(m,g[0],g[1],k))s.way=w;else{s.way=null;deny(m,g[0],g[1],.5);ask(m)}};
/* how much is hidden when m waits at (x,y): of the one it covers most, or of itself (0 to 1), as in place() */
function cover(m,x,y){const P=G.P,X=(x-y)*G.HW,Y=(x+y)*G.HH,fa=full(m,Math.atan2(y-P.y,x-P.x)),hm=tall(m);let w=0;for(const o of near(x,y,3,NQ)){const og=o._sp.g;if(o===m||!stands(o)&&!og)continue;const ox=stands(o)?o.x:og[0],oy=stands(o)?o.y:og[1],a=(ox-oy)*G.HW-X,v=(ox+oy)*G.HH-Y,fo=full(o,Math.atan2(oy-P.y,ox-P.x)),ho=tall(o),wb=v>0?fa:fo,wf=v>0?fo:fa,hx=Math.min(1,((wb+wf*.8)*.5-abs(a))/wb),hy=Math.min(1,((v>0?ho:hm)-abs(v))/(v>0?hm:ho));if(hx>0&&hy>0)w=Math.max(w,hx*hy)}return w}
/* Whoever waits is not a post. Every few seconds, one at a time, somebody walks a few unhurried steps round the hero to where there is more room and more of it is seen, if there is such a place; after a long while also to one that is merely as good. It never leaves for a place that is worse, never crosses anybody, and a place at the front is still taken the moment one comes free */
let strT=0;
const crowdAt=(m,x,y)=>{vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY;let w=0;for(const o of near(x,y,2.2,NQ)){if(o===m)continue;const q=o._sp,g=q.on&&!q.h?q.g:null,e=(g?sep(x,y,px,py,g[0],g[1],g[2],g[3]):sep(x,y,px,py,o.x,o.y,q.px,q.py))/need(m,o);if(e<1.8)w+=(1.8-e)*(1.8-e)}return w+cover(m,x,y)*2};
function strollLegacy(m,d,R){const s=m._sp,P=G.P;if(now<strT||s.ask)return false;strT=now+.12;const rn=(s.cr*97.3+now*3.7)%1;s.mvt=now+8+8*rn;const c0=crowdAt(m,m.x,m.y),a0=Math.atan2(m.y-P.y,m.x-P.x),bored=now-s.ht>24+20*s.cr;let b=null,bc=bored?c0+.12:c0-.45;UN+=60;
  for(let i=0;i<12;i++){const u=(rn*7+i*.618)%1,v=(rn*13+i*.382)%1,q=Math.max(R+.3,Math.min(R+K.wait,d+(m.t.ranged?0:-.45+.95*v))),a=a0+(i&1?1:-1)*(.35+.9*u)/Math.max(1,q);const x=P.x+cos(a)*q,y=P.y+sin(a)*q;if(!G.free(x,y)||!clear(m,x,y,1)||!open(m,x,y,1.08)||!G.los(x,y,P.x,P.y))continue;const c=crowdAt(m,x,y)+hyp(x-m.x,y-m.y)*.12;if(c<bc&&straight(m,x,y)){bc=c;b=[x,y]}}
  if(!b)return false;go2(m,b,2);s.sl=1;S.stat.stroll=(S.stat.stroll||0)+1;return true}
/* A settled melee waiter can stop moving once it has good ground. Preserve the
   old fine adjustments during approach, and in fights involving ranged units. */
function stroll(m,d,R){const s=m._sp,P=G.P;if(now<strT||s.ask)return false;
  if(now-s.ht<8||MV.some(o=>o.t.ranged&&!o.dead))return strollLegacy(m,d,R);
  if(s.vc!==vac||now>=s.ck)return false;
  strT=now+.12;const rn=(s.cr*97.3+now*3.7)%1;s.mvt=now+10+8*rn;const c0=crowdAt(m,m.x,m.y);let b=null,bc=c0-Math.max(.55,c0*.12);UN+=60;
  /* Local directions around its own feet, not points on a ring around the hero. */
  for(let i=0;i<12;i++){const a=rn*TAU+i*TAU/12,l=.45+.65*((rn*13+i*.382)%1),x=m.x+cos(a)*l,y=m.y+sin(a)*l,q=hyp(x-P.x,y-P.y);if(q<R+.25||q>Math.max(d+.15,R+K.wait)||!G.free(x,y)||!clear(m,x,y,1)||!open(m,x,y,1.08)||!G.los(x,y,P.x,P.y))continue;const c=crowdAt(m,x,y)+l*.18+Math.max(0,q-d)*.85;if(c<bc&&straight(m,x,y)){bc=c;b=[x,y]}}
  if(!b)return false;go2(m,b,2);if(!s.g)return true;s.sl=1;S.stat.stroll=(S.stat.stroll||0)+1;return true}
/* R3 candidate: when a melee front falls, try the actual newly freed ground
   before a broad replan. Prefer a direct unobstructed approach, never steal a
   reservation or shorten the player's escape window. */
/* R4: only a real vacancy can start a local yield. One waiting round body
   voluntarily walks aside; its neighbour follows a short checked path.
   No attack slots, attack ranges, body sizes or ordinary approach scores change. */
const YD=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
let yieldJob=null;
function yieldClear(m,x,y,skip,shift){
  const P=G.P;if(!G.free(x,y)||trunk(x,y)||hsep(m,x,y,0,0,P.x,P.y)<nh(m))return false;
  for(const o of ALL){if(o===m||o._sp.air||o.dead)continue;
    const s=o._sp,ox=o===skip?shift?.[0]:o.x,oy=o===skip?shift?.[1]:o.y;
    if(ox!=null&&hyp(x-ox,y-oy)<NR(m)+.4&&sep(x,y,0,0,ox,oy,s.px,s.py)<need(m,o)*.925)return false;
    const g=s.g;if(g&&o!==skip&&hyp(x-g[0],y-g[1])<NR(m)+.4&&sep(x,y,0,0,g[0],g[1],g[2],g[3])<need(m,o)*.925)return false;
  }
  for(const o of FOLK){if(hyp(x-o.x,y-o.y)<NR(m)+.4)return false}
  for(const o of AIR){const g=o._sp.g;if(g&&sep(x,y,0,0,g[0],g[1],g[2],g[3])<need(m,o)*.925)return false}
  return true
}
function yieldLine(m,x,y,gx,gy,skip,shift,clearFn){
  const n=Math.max(1,Math.ceil(hyp(gx-x,gy-y)/.065));for(let i=1;i<=n;i++)if(!(clearFn?clearFn(x+(gx-x)*i/n,y+(gy-y)*i/n):yieldClear(m,x+(gx-x)*i/n,y+(gy-y)*i/n,skip,shift)))return false;return true
}
/* A local immutable collision snapshot for a single synchronous search.
   The live movement still checks the original engine every step. */
function yieldSnapshot(m,skip,shift){
  const P=G.P,HW=G.HW,HH=G.HH*K.yk,R=NR(m)+.4,R2=R*R,r=shp(m).r,hero=nh(m),hf=fq(m),B=[],cells=new Map();
  const add=(x,y,px,py,rr,force=false)=>{if(x!=null&&y!=null)B.push({x,y,px,py,n:rr*rr,force})};
  for(const o of ALL){if(o===m||o._sp.air||o.dead)continue;const s=o._sp,n=(r+shp(o).r)*.925;
    if(o===skip){if(shift)add(shift[0],shift[1],s.px,s.py,n)}
    else {add(o.x,o.y,s.px,s.py,n);const g=s.g;if(g)add(g[0],g[1],g[2],g[3],n)}
  }
  for(const o of FOLK)add(o.x,o.y,0,0,0,true);
  for(const o of AIR){const g=o._sp.g;if(g)add(g[0],g[1],g[2],g[3],(r+shp(o).r)*.925,true)}
  /* Local search samples are adjacent. Cache a conservative broad phase
     per tile, keeping all possible collisions and all aerial reservations. */
  const local=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),key=i+','+j;let q=cells.get(key);
    if(!q){q=B.filter(b=>{
      if(b.force&&b.n)return true;
      const dx=Math.max(i-b.x,0,b.x-i-1),dy=Math.max(j-b.y,0,b.y-j-1);
      return dx*dx+dy*dy<=R2+1e-10
    });cells.set(key,q)}return q
  };
  return (x,y)=>{
    if(!G.free(x,y)||trunk(x,y))return false;
    const u=P.x-x,v=P.y-y,X=(u-v)*HW;let Y=(u+v)*HH;if(Y<0)Y*=hf;
    if(X*X+Y*Y<hero*hero)return false;
    for(const b of local(x,y)){const dx=b.x-x,dy=b.y-y,dd=dx*dx+dy*dy;if(!b.force&&dd>=R2)continue;if(b.force&&!b.n){if(dd<R2)return false;continue}
      const X=(dx-dy)*HW,Y=(dx+dy)*HH;
      if((b.px||b.py?pt2(-X,-Y,b.px,b.py):X*X+Y*Y)<b.n)return false
    }return true
  }
}

function yieldPath(m,g,skip){
  const Q=.14,N=61,C=30,sz=N*N,x0=m.x,y0=m.y,start=C*N+C;
  const hc=new Float64Array(sz).fill(-1),clearFn=yieldSnapshot(m,skip,null),xy=k=>[x0+(k%N-C)*Q,y0+(Math.floor(k/N)-C)*Q],H=k=>{if(hc[k]<0){const [x,y]=xy(k);hc[k]=hyp(x-g[0],y-g[1])}return hc[k]};
  const F=new Float64Array(sz).fill(Infinity),pr=new Int32Array(sz).fill(-1),done=new Uint8Array(sz),cache=new Int8Array(sz);
  const ok=k=>cache[k]===0?(cache[k]=clearFn(...xy(k))?1:-1)>0:cache[k]>0;
  F[start]=0;let pending=[start],end=-1,n=0;
  while(pending.length&&n<160){
    pending.sort((a,b)=>F[b]+H(b)-F[a]-H(a));const k=pending.pop();if(done[k])continue;done[k]=1;n++;
    const [x,y]=xy(k);if(F[k]+H(k)>4.2)continue;
    if(H(k)<=Q*1.6&&yieldLine(m,x,y,...g,skip,null,clearFn)){end=k;break}
    for(const [u,v] of YD){const i=k%N+u,j=Math.floor(k/N)+v;if(i<0||i>=N||j<0||j>=N)continue;
      const h=j*N+i,f=F[k]+hyp(u,v)*Q;if(done[h]||f>=F[h]||f+H(h)>4.2||!ok(h)||!clearFn(x+u*Q/2,y+v*Q/2))continue;
      F[h]=f;pr[h]=k;pending.push(h)
    }
  }
  S.stat.yieldSearch=(S.stat.yieldSearch||0)+n;
  if(end<0)return null;const p=[g];for(let k=end;k!==start;k=pr[k])p.push(xy(k));return p.reverse()
}
/* Static route checks are shared by all possible step-aside locations.
   Only the proposed location of the blocker changes between these trials. */
function yieldRouter(m,path,o){
  const points=[[m.x,m.y],...path],N=points.length,cache=new Int8Array(N*N),fixed=yieldSnapshot(m,o,null),
    R=NR(m)+.4,need0=need(m,o)*.925,px=o._sp.px,py=o._sp.py;
  return b=>{
    const shifted=(x,y)=>hyp(x-b[0],y-b[1])>=R||sep(x,y,0,0,b[0],b[1],px,py)>=need0;
    const route=[];let k=0;
    while(k<N-1){
      let i=N-1;
      for(;i>k;i--){
        const j=k*N+i,a=points[k],z=points[i];
        if(!cache[j])cache[j]=yieldLine(m,...a,...z,o,null,fixed)?1:-1;
        if(cache[j]>0&&yieldLine(m,...a,...z,o,b,shifted))break;
      }
      if(i===k)return null;route.push(points[i]);k=i;
    }return route
  }
}
const yieldWait=m=>m&&!m.dead&&m._sp.in&&m._sp.h===2&&!m._sp.tight&&!m._sp.air&&!m.t.boss&&!m.t.guard&&!m.t.ranged&&!m.act&&!(m.ak>0)&&!shp(m).c;
function yieldVacancy(){
  if(yieldJob){const j=yieldJob;if(j.m.dead||j.o.dead||!j.m._sp.assist||!j.o._sp.in||!j.done&&!j.o._sp.assist||now>j.until||now-hwant<.3||HV[2]>0||hyp(G.P.x-j.hx,G.P.y-j.hy)>=.25||layer!==j.layer){if(j.m._sp.assist)free_(j.m);if(j.o._sp.assist)free_(j.o);yieldJob=null}return}
  if(MV.length<28||HV[2]>0||!MV.some(o=>o.t.ranged)||!DEATH.length||now-hwant<.3)return;
  const fresh=DEATH.filter(q=>!q.yDone&&q[2]-now>3.65);if(!fresh.length)return;for(const q of fresh)q.yDone=true;
  /* If a normal direct fill exists, keep the R3 rule. */
  const waiters=MV.filter(yieldWait);
  /* Let the ordinary engine handle short paths, including long-bodied units. */
  for(const q of fresh)for(const m of MV){
    const t=m._sp;if(m.dead||t.h!==2||t.tight||m.t.ranged||m.act||m.ak>0||hyp(m.x-q[0],m.y-q[1])>3)continue;
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      const x=q[0]+u*.15,y=q[1]+v*.15;
      if(!S.fits(m,x,y)||!open(m,x,y))continue;
      if(straight(m,x,y)&&turns(m,[x,y]))return;
    }
  }
  const options=[];
  for(const q of fresh){
    for(const m of waiters.slice().sort((a,b)=>hyp(a.x-q[0],a.y-q[1])-hyp(b.x-q[0],b.y-q[1])).slice(0,2)){if(hyp(m.x-q[0],m.y-q[1])>3.8)continue;const c=yieldSnapshot(m,null,null);
      for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){
        const x=q[0]+u*.15,y=q[1]+v*.15,g=[x,y];
        if(!c(x,y)||!S.fits(m,x,y)||!open(m,x,y))continue;
        if(straight(m,x,y))return;
        options.push({m,g,d:hyp(m.x-x,m.y-y)})
      }
    }
  }
  options.sort((a,b)=>a.d-b.d);let tries=0;
  for(const {m,g} of options.slice(0,8)){
    const blockers=waiters.filter(o=>o!==m&&shp(o).r>=shp(m).r*1.15&&hyp(o.x-m.x,o.y-m.y)<2.9&&hyp(o.x-g[0],o.y-g[1])<3.4).sort((a,b)=>hyp(a.x-g[0],a.y-g[1])-hyp(b.x-g[0],b.y-g[1]));
    for(const o of blockers.slice(0,2)){if(++tries>1)return;
      const p=yieldPath(m,g,o);if(!p)continue;
      let len=0,px=m.x,py=m.y;for(const z of p){len+=hyp(z[0]-px,z[1]-py);px=z[0];py=z[1]}
      if(len<2.4)continue;const router=yieldRouter(m,p,o);
      for(const l of[.5,.7])for(let i=0;i<12;i++){
        const a=i*TAU/12,x=o.x+cos(a)*l,y=o.y+sin(a)*l,b=[x,y];
        if(!G.free(x,y)||!clear(o,x,y,1)||!open(o,x,y)||!straight(o,x,y)||!yieldLine(o,o.x,o.y,x,y)||hyp(x-G.P.x,y-G.P.y)<=reachC(o,x-G.P.x,y-G.P.y))continue;
        const route=router(b);if(!route)continue;
        go2(o,b,2);if(!o._sp.g)return;
        go2(m,g,1);if(!m._sp.g){free_(o);return}
        yieldJob={m,o,until:now+5.2,hx:G.P.x,hy:G.P.y,layer,done:false};
        o._sp.assist={job:yieldJob,path:[b],kind:2};m._sp.assist={job:yieldJob,path:route,kind:1};
        S.stat.yieldStart=(S.stat.yieldStart||0)+1;return
      }
    }
  }
}
function yieldGo(m,dt){const s=m._sp,a=s.assist;if(!a)return null;const j=a.job,P=G.P;
  if(!s.g||m.dead||m.act||m.ak>0||now>j.until||now-hwant<.3||HV[2]>0||hyp(P.x-j.hx,P.y-j.hy)>=.25||layer!==j.layer){free_(m);return null}
  if(a.kind===1&&!j.done){s.v=0;return 2}
  const q=a.path[0],dx=q[0]-m.x,dy=q[1]-m.y,d=hyp(dx,dy);
  if(d<.012){a.path.shift();if(a.path.length)return 2;
    if(!full1(m)||a.kind===1&&!can(m)){free_(m);return 2}
    const k=a.kind;s.assist=null;settle(m,k);if(k===2){j.done=true;s.mvt=now+5;s.nw=now+5}else S.stat.yieldFill=(S.stat.yieldFill||0)+1;
    return k===1?0:2
  }
  const h=Math.atan2(dy,dx),e=turn(h,s.hd);s.hd=abs(e)>10*dt?s.hd+Math.sign(e)*10*dt:h;
  if(abs(e)>.35){s.v=Math.max(0,s.v-dt/.12);return 2}
  s.v=Math.min(1,s.v+dt/.14);const l=Math.min(d,G.speed(m)*s.v*dt);
  if(!yieldLine(m,m.x,m.y,m.x+dx*l/d,m.y+dy*l/d)||!walk(m,dx*l/d,dy*l/d)){a.stuck=(a.stuck||0)+dt;if(a.stuck>.45)free_(m);return 2}
  a.stuck=0;s.mvd=1;return 2
}

function takeDeath(m){const s=m._sp,P=G.P;if(s.h!==2||s.tight||m.t.ranged||m.ak>0||m.act||HV[2]>0||!DEATH.length||!MV.some(o=>o.t.ranged&&!o.dead))return false;
  for(const q of DEATH.slice().sort((a,b)=>hyp(m.x-a[0],m.y-a[1])-hyp(m.x-b[0],m.y-b[1]))){
    if(q[2]<now||q[3]!==layer||hyp(P.x-q[4],P.y-q[5])>=K.shift||hyp(m.x-q[0],m.y-q[1])>4)continue;
    for(const [u,v] of [[0,0],[.15,0],[-.15,0],[0,.15],[0,-.15],[.15,.15],[-.15,.15],[.15,-.15],[-.15,-.15]]){
      const x=q[0]+u,y=q[1]+v;
      UN+=6;if(!S.fits(m,x,y)||no(m,x,y)||!open(m,x,y)||!straight(m,x,y))continue;
      s.way=null;if(!turns(m,[x,y]))continue;go2(m,[x,y],1);
      if(s.g){S.stat.deathFill=(S.stat.deathFill||0)+1;return true}
    }
  }
  return false}
const closer=(m,d)=>NEXTON&&!m.t.ranged&&foot(m)>=45&&d>reachC(m,m.x-G.P.x,m.y-G.P.y)+1.1,placeN=(m,d)=>{NEXT=closer(m,d)?K.next:1;try{return place(m,2)}finally{NEXT=1}};
function plan(m){const s=m._sp,P=G.P;S.stat.plan++;if(s.assist||yieldJob&&yieldJob.done&&yieldJob.o===m&&yieldJob.m._sp.assist)return;if(m.dead||!s.on||s.h===1||s.h===3){s.two=0;return}const old=s.g;s.g=null;const d=cdist(m);let f1=false,rp;
  /* somebody has fallen and the hero makes for the gap: for the first two seconds nobody new sets out to shut it again. Whoever is on his way already goes on */if(K.gapt&&s.h===2&&now-hwant<.3&&now-hwant0<K.gapt&&d>reachC(m,m.x-P.x,m.y-P.y)*.985){s.g=old;s.ck=now+.2+s.cr*.1;return}
  if(takeDeath(m))return;
  if(!s.two&&d<(rp=reachC(m,m.x-P.x,m.y-P.y))+5&&HV[2]<=.12&&(d<(G.reachStable?rp:reachC(m,m.x-P.x,m.y-P.y))+.2||!nope(m))){/* who stands right behind the front looks for itself: the gap may be a hand's breadth away */f1=true;const old1=z=>z&&now<z[3]&&z[0]===rel&&z[1]===P.x&&z[2]===P.y;if(!old1(s.fz)&&!(old1(FZ.get(m.type))&&same(m,FZ.get(m.type))))for(let i=0;i<2;i++){const fl=s.fu>now&&(i||s.fr===rel)/* since somebody left, the quick look comes first again: the squares of the flood are coarse and miss narrow gaps */&&flood(m),g=place(m,1,fl);if(!g){if(fl){s.fz=[rel,P.x,P.y,now+1.2,W1.id];if(s.no<=now)FZ.set(m.type,s.fz);if(!m.t.ranged){if(s.no<=now)FULL.set(fkey(m),[rel,P.x,P.y,now+.8,W1.id]);moveup(m)}}/* nothing to be had until somebody leaves or the hero moves */else{s.fu=now+4;s.fr=rel;if(UN<K.work*.6)continue}break}const w0=s.h;if(reach(m,g)){go2(m,g,1);return}s.h=w0;deny(m,g[0],g[1],1);s.fu=now+4;s.fr=rel;if(UN>K.work*.35)break/* the next one is tried another moment */}if(s.h===2)moveon(m)}
  if(s.h===2&&s.tight){/* no ground of its own: any place it can get to will do */s.way=null;s.vc=vac;for(const k of ONE){if(k>0&&(f1||s.two))continue;if(UN>K.work*.45&&s.two<2){s.two=s.two?2:1;ask(m);return}/* the rest another moment */const g=place(m,k<0?2:1);if(g&&(k<0?way:reach)(m,g)){s.two=0;go2(m,g,k<0?2:1);return}}if(UN>K.work*.45&&s.two<2){s.two=2;ask(m);return}s.two=0;const g=spot(m,m.x,m.y,3.4,m.x,m.y);UN+=300;if(g&&way(m,g))go2(m,g,hyp(g[0]-P.x,g[1]-P.y)<=lim(m,g[0],g[1])?1:2);return}
  if(s.h===2){s.way=null;if(UN>K.work*.45&&!s.two){s.two=1;ask(m);return}s.two=0;const nr=d>s.wd+.45||d>reachC(m,m.x-P.x,m.y-P.y)+1.1,cv=now>s.mvt?cover(m,m.x,m.y):0,g=(nr||cv>K.cov)&&now>=s.nw?placeN(m,d):null;s.vc=vac;if(!g)return;const e=hyp(g[0]-P.x,g[1]-P.y);
    if((nr&&e<d-.45||cv>K.cov&&e<d+1&&cover(m,g[0],g[1])<cv-.25)&&way(m,g)){s.mvt=now+3;s.lx=m.x;s.ly=m.y;s.lf=1;go2(m,g,2)}return}/* it waits right in front of a smaller one, or behind a large one: a few steps to where both are seen, not more often than every three seconds */
  if(UN>K.work*.45&&!s.two){/* that was much for one moment: where to wait is looked for the next time */s.two=1;if(old&&s.k===2&&open(m,old[0],old[1]))s.g=old;ask(m);return}s.two=0;
  if(old&&s.k===2&&hyp(P.x-s.hx,P.y-s.hy)<K.shift&&open(m,old[0],old[1])){s.g=old;s.vc=vac;return}
  if(HYB&&GOON&&d>2.4&&!m.t.ranged&&!s.h&&alone(m,d)){/* there is no queue to wait in: only somebody who has nothing to do with it stands in the way. It goes on walking, and he makes room */s.way=null;if(!(s.up>now)){s.up=now+1.4+s.cr;s.nb=d;s.na=now;S.stat.goup=(S.stat.goup||0)+1}return}
  const g=placeN(m,d);/* it already stands well, and the place found is no nearer to the hero: it waits where it is, without shuffling about */if(g&&!s.air&&s.v<.05&&HV[2]<=.12&&d<reachC(m,m.x-P.x,m.y-P.y)+K.back&&hyp(g[0]-P.x,g[1]-P.y)>d-.5&&G.los(m.x,m.y,P.x,P.y)&&full1(m)){s.way=null;settle(m,2);S.stat.here=(S.stat.here||0)+1;return}
  if(g&&way(m,g)&&reserve(m,g[0],g[1],2))return;s.way=null;ver++}
/* a place at the front has fallen free: those who stand nearest to it are asked first, one a frame, before all the others in the queue (with eighty about, the answer came more than a second late).
   What it costs is taken from the same purse. ?r22fill=0 is off */
function fillfirst(){for(const q of DEATH){const age=now-q[2]+4;if(q.fd||age>1.6||age<.05||q[3]!==layer)continue;if(q.fn==null){q.fn=0;q.ft=MV.filter(m=>m._sp.h===1||m._sp.g&&m._sp.k===1)}let b=null,bd=5;for(const m of MV){const s=m._sp;if(m.dead)continue;const d=hyp(m.x-q[0],m.y-q[1]);if((s.h===1?d<1.3:s.g&&s.k===1&&hyp(s.g[0]-q[0],s.g[1]-q[1])<1.3)&&!q.ft.includes(m)){q.fd=1;b=null;break}
      if(s.h!==2||m.t.ranged||m.ak>0||m.act||s.air||m.t.boss||d>=bd||q.ft.includes(m))continue;bd=d;b=m}
    if(q.fd)continue;if(!b||q.fn>=16){q.fd=1;continue}q.fn++;q.ft.push(b);const s=b._sp;UN=0;plan(b);bud-=UN;S.stat.work=(S.stat.work||0)+UN;S.stat.fill=(S.stat.fill||0)+1;if(s.g&&s.k===1&&!s.h||s.h===1){q.fd=1;S.stat.filled=(S.stat.filled||0)+1}return}}
/* the hero stands, they stand round him, and nobody strikes: one keeps a claim to a place he cannot get to, the others have asked and remember the refusal, and so it can stay for a minute. After a good second of it the claims that come no nearer are given back, the refusals forgotten, and the one whose turn it is looks first; the next time another one begins */
let rvT=0,rvN=0,rvX=1e9,rvY=1e9;
function revive(){const P=G.P;if(HV[2]>0||P.dead||hyp(P.x-rvX,P.y-rvY)>=K.shift){rvX=P.x;rvY=P.y;rvT=now;rvN=0;return}const Q=[];for(const m of MV){const s=m._sp;if(m.dead||m.t.ranged||!s.on||s.air||m.pk)continue;if(s.h===1||m.ak>0||m.act){rvT=now;rvN=0;return}const d=cdist(m);if(d<S.reach(m)+2.2)Q.push([d,m])}
  if(!Q.length){rvT=now;return}if(now-rvT<Math.min(9,1.3*Math.pow(1.4,Math.max(0,rvN-3)))/* where nobody can get there at all it is tried less and less often */)return;rvT=now;Q.sort((a,b)=>a[0]-b[0]);const f=Q[rvN%Math.min(4,Q.length)][1];for(const[,m]of Q){const s=m._sp;if(m!==f&&s.g&&s.k===1&&(now-s.prog>.6||rvN>1)){free_(m);s.no=0;s.fu=now+.5}s.jr=0;s.root=-9;s.fz=null}FULL.clear();FZ.clear();rel++;vac++;
  const s=f._sp;s.no=0;s.nl=[];s.fu=0;s.ck=now;s.calm=0;if(s.h===2||!s.g)ask(f);if(rvN%2)giveway(f,0,0,true);rvN++;S.stat.revive=(S.stat.revive||0)+1}
function work(dt){if(REVIVE)revive();if(FILL&&DEATH.length&&!(HV[2]>0))fillfirst();tok=Math.min(8,tok+dt*K.plan);if(!RQ.length)return;/* counted in work done, not in milliseconds: the same on a slow phone and a fast one */bud=Math.min(K.work,bud+K.work*Math.min(dt,.05)*60);
  while(RQ.length&&tok>=1&&bud>0){let b=0,bv=1e9;for(let i=0;i<RQ.length;i++){const m=RQ[i],s=m._sp,v=Math.floor(cdist(m)/.5)-Math.floor((now-s.at)/.2)-Math.min(3,(now-s.since)*.2)+s.id*1e-5;if(v<bv){bv=v;b=i}}
    const m=RQ[b];RQ[b]=RQ[RQ.length-1];RQ.pop();m._sp.ask=0;tok--;UN=0;plan(m);bud-=UN;S.stat.work=(S.stat.work||0)+UN;if(bud<=0)break}}
/* ---------- what the game asks ----------
   Bodies keep apart now, so one that falls at arm's length lies further off than the .65 tiles from which gold is picked up, and it lay there until the hero stepped forward. Gold of one that stood body to body with the hero, or within the reach of its own blow, is picked up from as far as it stood. One that was shot from further off keeps the old distance. Amounts and chances are not touched */
S.fell=(m,L,i)=>{if(!K.pick||m.act&&m.jz>0)return;const s=m._sp,P=G.P,d=cdist(m);if(!s||d<=.65)return;const c=h1(m,P.x,P.y),near1=c<=nh(m)*1.05+1||d<=Math.max(reachE1(m),G.arm?G.arm(m.x-P.x,m.y-P.y):0);if(!near1||d>2.4||!G.los(P.x,P.y,m.x,m.y))return;for(;i<L.length;i++)if(L[i].k==='gold'||K.pick>1){const q=hyp(L[i].x-m.x,L[i].y-m.y);L[i].rch=Math.max(.65,d+q+.05)}S.stat.pick=(S.stat.pick||0)+1};
const reachE1=m=>m.t.ranged?0:reachC(m,m.x-G.P.x,m.y-G.P.y);
/* More than five that can leap (or hurl rocks) are after the hero: no more than K.leaps of them crouch for a leap or are in the air at the same time, and no more than K.casts are at either of the two, the others wait for their turn. Five or fewer, and bosses, do as ever. What such a blow does is not touched. 0: no limit */
/* The circle on the ground says where it comes down. In a crowd the free ground was two to five tiles away from it: it leapt far behind the others and the hero was struck all the same. Now it leaps only if there is ground for it on which its body still reaches into the circle, not promised to another that is crouching; else it waits */
function comeDown(m,L){const s=m._sp;s.lp=null;if(!K.mark||!s.in)return true;const P=G.P,b=spot(m,P.x,P.y,K.mark+shp(m).r/45,m.x,m.y);let ok=!!b;if(ok){vec(m,P.x-b[0],P.y-b[1]);const px=VX,py=VY;for(const o of L){const q=o._sp&&o._sp.lp;if(o!==m&&q&&o.act&&o.act.k==='leap'&&!o.dead&&gap(b[0],b[1],q[0],q[1])<need(m,o)+shp(m).c+shp(o).c){ok=false;break}}}if(ok)s.lp=b;else S.stat.noground=(S.stat.noground||0)+1;return ok}
S.turn=(m,k,L,can1)=>{const c=K.casts,l=k==='leap'?K.leaps:0;if(m.t.boss)return true;let n=0,a=0,b=0;for(const o of L){if(o.dead||o.pk||o.st!=='chase'||o.t.boss||o.lay!=null&&o.lay!==layer||abs(o.x-G.P.x)+abs(o.y-G.P.y)>20||!can1(o))continue;n++;const q=o.act&&o.act.k;if(q==='leap')a++;if(q==='leap'||q==='rock')b++}if(n<=5||!(l&&a>=l)&&!(c&&b>=c))return k!=='leap'||comeDown(m,L);S.stat.turnskip=(S.stat.turnskip||0)+1;return false};
/* For comparing in the test version only, 0 in the game: an orc that strikes while another waits behind it strikes K.risk sooner again (.05 to .15). Its attack value stays */
S.pace=m=>{if(!K.risk||m.t.boss||m.type.slice(0,3)!=='orc')return 1;for(const o of MV)if(o._sp.h===2&&!o.t.ranged)return 1/(1+K.risk);return 1};
/* ---------- the front closes up ----------
   Whoever comes first stops where it suits him, and three stand where four would have room. While somebody waits behind, those who strike look now and then whether one of them, or two or three in turn, could move up round the hero so that a gap opens that is wide enough for him.
   They walk there between two blows, one after the other, on free ground, and nobody goes before it is certain that the gap will do. Nothing is pushed, reach and width stay as they are */
let QZ=null,qzT=0,qzI=0,hwant=-9,hwant0=-9;/* when the hero last tried to walk */const CF=[],CP=[];/* the front, and where each of them would stand */
const QR=[0,.06,-.06,.12,-.12,.2,-.2,.3,-.3,.42,-.42];
/* would m touch anybody at (x,y): i its own number in the front (-1: it waits), w: the one who waits is not in the way */
function qhit(m,x,y,i,w){vec(m,G.P.x-x,G.P.y-y);const px=VX,py=VY;for(let j=0;j<CF.length;j++)if(j!==i){const q=CP[j];UN++;if(sep(x,y,px,py,q[0],q[1],q[2],q[3])<need(m,CF[j]))return true}for(const o of near(x,y,NR(m),NB)){if(o===m||o===w||CF.includes(o)||!stands(o)&&!o._sp.g)continue;UN++;const g=stands(o)?null:o._sp.g;if((g?sep(x,y,px,py,g[0],g[1],g[2],g[3]):sep(x,y,px,py,o.x,o.y,o._sp.px,o._sp.py))<need(m,o))return true}return false}
/* the free ground at the bearing a that is nearest to the distance r */
function qat(m,a,r,i,w){for(const e of QR){const q=r+e;if(q<.4)continue;const x=G.P.x+cos(a)*q,y=G.P.y+sin(a)*q;if(S.fits(m,x,y)&&!qhit(m,x,y,i,w))return[x,y]}return null}
/* could the hero walk straight out at the bearing a, past those of the front as they would stand */
function hout(a){const P=G.P;for(const r of[.45,.75,1.05,1.35,1.65]){const x=P.x+cos(a)*r,y=P.y+sin(a)*r;if(!(G.hfree||G.free)(x,y,1))return false;for(let j=0;j<CF.length;j++){const o=CF[j],q=CP[j];UN++;if(hsep(o,q[0],q[1],q[2],q[3],x,y)<nh(o)*K.hf+1)return false}}return true}
/* R22: those who wait must not shut the front to one another. Big ones came to rest half a step before the hero, side by side, each in the way of the others: every place was free and nobody could get to one, and the hero stood there untouched among forty.
   When fewer strike than could a moment ago and nobody has set out for a place for K.gap seconds, the one who has to ask the fewest others to step back is looked for. They take a step or two back (giveway's way: at their own speed, on free ground), and it walks in */
let gpT=0,gpS=0,gpN=0,gpX=0,gpY=0;const GB=[],GW=[];
function opengap(){if(!GAPON)return;const P=G.P;if(HV[2]>0||P.dead||hyp(P.x-gpX,P.y-gpY)>=K.shift){gpX=P.x;gpY=P.y;gpN=0;gpS=frT=now;frN=0;GJ=null;return}let n=0,go=0;for(const o of MV){if(o.t.ranged||o.dead)continue;const s=o._sp;if(s.h===1)n++;else if(s.g&&s.k===1&&now-s.prog<.4||o.act)go++}if(n>gpN)gpN=n;frN=n;if(go||!n)frT=now;if(n>=Math.max(1,gpN)){gpS=now;GJ=null;return}if(now-gpS<(go?K.gap*4:K.gap)||yieldJob){GJ=null;return}
  if(!GJ){if(now<gpT)return;gpT=now+.35;const L=MV.filter(o=>{const s=o._sp;return !o.dead&&!o.t.ranged&&s.h===2&&!s.air&&!o.act&&!(o.ak>0)&&cdist(o)<S.reach(o)+3}).sort((a,b)=>cdist(a)-cdist(b));if(!L.length)return;GJ={L,w:0,best:null,bc:1e9}}
  const L=GJ.L;let best=GJ.best,bc=GJ.bc;const w=GJ.w++;{const m=L[w],a0=Math.atan2(m.y-P.y,m.x-P.x);if(!m.dead&&m._sp.on&&m._sp.h===2)for(let i=0;i<24;i++){const a=a0+(i&1?1:-1)*((i+1)>>1)*.2618;let r=0;for(let q=lim(m,P.x+cos(a)*1.2,P.y+sin(a)*1.2);q>.5;q-=.12){const x=P.x+cos(a)*q,y=P.y+sin(a)*q;if(q>lim(m,x,y))continue;if(!S.fits(m,x,y)||!G.los(x,y,P.x,P.y))continue;r=q;break}if(!r)continue;const x=P.x+cos(a)*r,y=P.y+sin(a)*r,D=hyp(x-m.x,y-m.y),N=Math.max(1,Math.ceil(D/.2));if(D>3.2)continue;let ok=true;GB.length=0;UN+=20;
      for(let k=1;k<=N&&ok;k++){const X=m.x+(x-m.x)*k/N,Y=m.y+(y-m.y)*k/N;if(!G.free(X,Y)||trunk(X,Y)||hsep(m,X,Y,0,0,P.x,P.y)<nh(m)*K.hf){ok=false;break}vec(m,P.x-X,P.y-Y);const px=VX,py=VY;for(const o of near(X,Y,NR(m),NB)){if(o===m||GB.includes(o))continue;const q=o._sp;if(sep(X,Y,px,py,o.x,o.y,q.px,q.py)>=need(m,o)*(k===N?1:K.wf))continue;if(q.h!==2||o.act||o.ak>0||GB.length>=3){ok=false;break}GB.push(o)}}
      if(!ok)continue;const c=GB.length*1.5+D+abs(i>>1)*.02;if(c<bc){bc=c;best=[m,x,y];GW.length=0;for(const o of GB)GW.push(o)}}}
  if(GJ.w<Math.min(5,L.length)){GJ.best=best;GJ.bc=bc;return}GJ=null;if(best&&(best[0].dead||!best[0]._sp.on||best[0]._sp.h!==2||GW.some(o=>o.dead||!o._sp.on||o._sp.h!==2)))return;
  if(!best){S.stat.gapno=(S.stat.gapno||0)+1;return}const[m,x,y]=best,s=m._sp;gpT=now+.9;S.stat.gap=(S.stat.gap||0)+1;for(const o of GW){const q=o._sp,u=o.x-(x+m.x)*.5,v=o.y-(y+m.y)*.5,a=o.x-P.x,b=o.y-P.y,e=hyp(u,v)||1,f=hyp(a,b)||1,X=u/e+a/f*.8,Y=v/e+b/f*.8,l=hyp(X,Y)||1;leave(o);q.bk=now+.7+q.cr*.2;q.gb=now+1.2;q.bx=X/l;q.by=Y/l;q.fu=now+4;q.jr=0}
  s.jr=0;s.tight=0;s.fz=null;s.fu=0;s.no=0;s.nl=[];s.gw=[x,y,now+1.6]}
/* it goes for the gap as soon as that is open */
function gapgo(m){const s=m._sp,g=s.gw;if(!g)return false;if(now>g[2]||HV[2]>0||s.h===1||s.g&&s.k===1){s.gw=null;return false}if(open(m,g[0],g[1])&&S.fits(m,g[0],g[1])&&reach(m,g)){s.gw=null;go2(m,[g[0],g[1]],1);if(s.g){S.stat.gapfill=(S.stat.gapfill||0)+1;return true}}return false}
function closeup(){if(!K.close)return;const P=G.P;
  if(QZ){const z=QZ,q=z.L[z.i],o=q&&q[0],s=o&&o._sp,end=t=>{QZ=null;qzT=now+t};if(now>z.t||hyp(P.x-z.hx,P.y-z.hy)>.2||HV[2]>0||z.w&&now-hwant<.5||z.w&&z.w.dead||z.L.some(u=>u[0].dead||!u[0]._sp.on))return end(.6);
    if(!q&&!z.w)return end(2);if(!q){/* the gap is there: he hears of it at once */const w=z.w._sp;LEFT.push([z.x,z.y,now+15]);if(LEFT.length>6)LEFT.shift();rel++;vac++;VACP[0]=z.x;VACP[1]=z.y;w.fz=null;w.no=0;w.ck=now;S.stat.closed=(S.stat.closed||0)+1;return end(1)}
    if(!z.go){if(s.h!==1)return end(.6);if(o.ak>0||o.act)return;const c=[q[1],q[2]];s.h=0;const ok=open(o,c[0],c[1])&&reach(o,c);s.h=1;if(!ok){s.way=null;return end(1)}go2(o,c,1);if(!s.g)return end(1);s.qt=now;z.go=1;return}
    if(s.h===1){z.i++;z.go=0}else if(!s.g||s.k!==1)end(.6);return}
  if(now<qzT||HV[2]>0||now-hwant<.8||P.dead)return;qzT=now+.12;
  let w=null,wd=1e9;CF.length=CP.length=0;for(const o of MV){const s=o._sp;if(o.t.ranged||s.air||s.fall)continue;if(s.h===1){CF.push(o);if(o.act)return}else if(s.k===1&&s.g)return;/* somebody is on his way there already */else if(s.h===2&&!s.ask){const d=cdist(o);if(d<wd){wd=d;w=o}}}
  const n=CF.length;if(!w||wd>most(w)+2.2){/* nobody waits: it is a small band. It does not stand spread so that every gap is a little too narrow: if there is ground enough for one the hero can walk out by, there is one */if(!K.exit||w&&wd<9||n<3||n>10)return;w=null}else if(n<2||n>12)return;CF.sort((a,b)=>Math.atan2(a.y-P.y,a.x-P.x)-Math.atan2(b.y-P.y,b.x-P.x));if(!w){CP.length=0;for(const o of CF)CP.push([o.x,o.y,o._sp.px,o._sp.py]);for(let e=0;e<48;e++)if(hout(e*.1309)){qzT=now+.7;return}}const c0=UN,t=qzI++%(n*2),i=t>>1,dir=t&1?1:-1,at=j=>((i+dir*j)%n+n)%n,L=[];
  for(let c=1;c<=Math.min(3,n-1);c++){CP.length=0;for(const o of CF)CP.push([o.x,o.y,o._sp.px,o._sp.py]);L.length=0;let ok=true;
    for(let j=c-1;j>=0&&ok;j--){const k=at(j),o=CF[k],a0=Math.atan2(o.y-P.y,o.x-P.x);if(now-(o._sp.qt||-9)<4){ok=false;break}let b=null,r=cdist(o);for(let e=1;e<15;e++){const g=qat(o,a0+dir*.08*e,r,k,w);if(!g)break;b=g;r=hyp(g[0]-P.x,g[1]-P.y)}if(!b||hyp(b[0]-o.x,b[1]-o.y)<.1){if(!j)ok=false;continue}vec(o,P.x-b[0],P.y-b[1]);CP[k]=[b[0],b[1],VX,VY];L.push([o,b[0],b[1]])}
    if(!ok)continue;const A=CP[at(0)],B=CP[at(-1)],a=Math.atan2(A[1]-P.y,A[0]-P.x);let v=(Math.atan2(B[1]-P.y,B[0]-P.x)-a)*-dir;v=((v%TAU)+TAU)%TAU||TAU;
    if(!w){for(let e=.15;e<v-.1;e+=.08)if(hout(a-dir*e)){QZ={L:L.slice(),i:0,go:0,w:null,x:0,y:0,hx:P.x,hy:P.y,t:now+7};S.stat.exit=(S.stat.exit||0)+1;if(S.log)S.log('exit',CF[at(0)]);return}continue}
    for(let e=.24;e<v-.2;e+=.1)for(const r of[1.12,1,.88,.76,.64]){const x=P.x+cos(a-dir*e)*r,y=P.y+sin(a-dir*e)*r;if(S.fits(w,x,y)&&!qhit(w,x,y,-1,w)){QZ={L:L.slice(),i:0,go:0,w,x,y,hx:P.x,hy:P.y,t:now+7};S.stat.close=(S.stat.close||0)+1;if(S.log)S.log('close',w);return}}}
  UN=c0}
/* ---------- walking ---------- */
const OFF=[0,.3,-.3,.6,-.6,.95,-.95,1.3,-1.3,1.7,-1.7,2.1,-2.1];
const TX=[],TY=[],TN=[],TG2=[],TU=[],TV=[];
/* R22: how it walks round others. ORCA (world/orca.js, after RVO2) finds the speed nearest to the wanted one that meets nobody within K.ot seconds, counting on the others to give way by half.
   It only steers: where to go (places, ways) stays with this engine, and no step may enter a body or a wall (walk). ?orca=0: the old thirteen courses (OFF) */
const HYB=window.ORCA?+((/[?&]orca=(\d)\b/.exec(location.search)||[0,window.ORCA_DEFAULT||0])[1]):0;S.hybrid=HYB;
/* somebody who has nothing to do with the hunt stands or strolls just where one has to come through: he steps aside, at his own walking speed, and strolls on later. Before, a whole pack stood behind him in a narrow way until he happened to walk off */
/* no room to its left or right (a corner, somebody beside it): then whichever way takes it off m, first of all the way m itself is going */
const OUT8=[0,.785,-.785,1.571,-1.571,2.356,-2.356];
function outof(o,m,l){const s=o._sp,u=(o.x-m.x-o.y+m.y)*G.HW,v=(o.x-m.x+o.y-m.y)*G.HH*K.yk,h=hyp(u,v)||1,x=u/h/G.HW,y=v/h/(G.HH*K.yk),a0=s.oa!=null&&now-s.oat<1.2?s.oa:Math.atan2(y-x,x+y);for(const e of OUT8){const a=a0+e;const x0=o.x,y0=o.y;if(walk(o,cos(a)*l,sin(a)*l)&&hyp(o.x-x0,o.y-y0)>l*.3){s.oa=a;s.oat=now;s.hd=a;s.gave=now;return true}}return false}
const IB=[];function idler(m,ux,uy,dt){const w=m._sp;if(now<w.idt)return;/* nobody of that kind about: it looks again a little later */w.idt=now+.2;for(const o of near(m.x,m.y,NR(m)+.35,IB)){if(o===m||o._sp.on||o.st!=='idle'||o.dead||o.t.boss||o.t.guard||o.folk||o.pk||o.act||o.ak>0)continue;const u=o.x-m.x,v=o.y-m.y;const f=G.HH*K.yk/G.HW;/* in its way: judged where the bodies are round. On the ground somebody half a step behind its shoulder is still what stops it when it walks across the picture */if((u-v)*(ux-uy)+(u+v)*(ux+uy)*f*f<=0||S.sep(m,o)>need(m,o)*1.25)continue;w.idt=0;const s=o._sp,x0=o.x,y0=o.y,l=G.speed(o)*dt;if(!(s.oat>now-1.2)&&room4(o,m,ux,uy,l,0)&&hyp(o.x-x0,o.y-y0)>l*.3||outof(o,m,l)){o.wt=Math.max(o.wt||0,1.5+o._sp.cr);o.tx=o.x;o.ty=o.y;S.stat.idler=(S.stat.idler||0)+1}}}
let AVC=false;const OV=[0,0],OB=[],OD=[],W8=[];for(let i=0;i<8;i++)W8.push([cos(i*.785398),sin(i*.785398)]);
let CLX=0,CLY=0;/* from the middle line of one body to the nearest point of the other's */
function nearest(X,Y,px,py,qx,qy){if(!px&&!py&&!qx&&!qy){CLX=X;CLY=Y;return}let b=1e18;const t=(x,y,k)=>{const d=x*x+y*y;if(d<b){b=d;CLX=x;CLY=y}},cl=(x,y,a,c)=>{const l=a*a+c*c;return l?Math.max(-1,Math.min(1,(x*a+y*c)/l)):0};
  for(const e of[1,-1]){const u=X+qx*e,v=Y+qy*e,a=cl(u,v,px,py);t(u-px*a,v-py*a);const w=X-px*e,z=Y-py*e,c=cl(-w,-z,qx,qy);t(w+qx*c,z+qy*c)}}
function avoid(m,ux,uy,D,dt){const s=m._sp,A=window.ORCA,hw=G.HW,hh=G.HH*K.yk,sp=G.speed(m)*(1-.08*((s.cr*7.3)%1)),ms=shp(m),P=G.P;
  /* it slows down only for the very last step */const v0=Math.min(sp*PACE,D/dt);
  /* a hair to its own side, so that two who meet head on do not stand face to face */const k=s.sd||(s.cr<.5?-1:1),e=.06*k,c=cos(e),q=sin(e),wx=(ux*c-uy*q)*v0,wy=(ux*q+uy*c)*v0;
  const px=(wx-wy)*hw,py=(wx+wy)*hh,lv=now-(s.ot||-9)<dt*2.5,cx=lv?s.ovx:0,cy=lv?s.ovy:0,vx=(cx-cy)*hw,vy=(cx+cy)*hh,T=K.ot;A.start();
  /* walls: only near them */let wall=false;if(HYB===1)for(const w of W8)if(!G.free(m.x+w[0]*.24,m.y+w[1]*.24)){wall=true;break}
  if(wall)for(const w of W8){let r=.24;if(G.free(m.x+w[0]*.24,m.y+w[1]*.24))continue;r=G.free(m.x+w[0]*.12,m.y+w[1]*.12)?.12:0;/* the course into the wall in body space: the normal of the same line on the ground */const X=(w[0]-w[1])*hw,Y=(w[0]+w[1])*hh,nx=w[0]/hw-w[1]/hw,ny=w[0]/hh+w[1]/hh,l=hyp(nx,ny);A.wall(nx/l,ny/l,Math.max(0,(X*nx+Y*ny)/l*r),.2)}
  OB.length=0;const rr=NR(m)+sp*T*1.2+.15;for(const o of m._sp.nls/* step0 has just asked for them */){if(o===m||o.dead||!o._sp.in||abs(o.x-m.x)>rr||abs(o.y-m.y)>rr)continue;const u=o.x-m.x,v=o.y-m.y,X=(u-v)*hw,Y=(u+v)*hh,d=X*X+Y*Y;let i=OB.length;if(i>=12){if(d>=OD[11])continue;i=11}while(i>0&&OD[i-1]>d){OD[i]=OD[i-1];OB[i]=OB[i-1];i--}OD[i]=d;OB[i]=o}
  if(HYB===3&&hyp(P.x-m.x,P.y-m.y)>NR(m)+sp*T*2+1){/* does it meet anybody within the time looked ahead, if both walk on as they do? If not, straight on: the planes need not be built */let meet=false;for(const o of OB){const p=o._sp,u=o.x-m.x,v=o.y-m.y;nearest((u-v)*hw,(u+v)*hh,s.px,s.py,p.px,p.py);const ol=!stands(o)&&!p.air&&!o.act&&now-(p.ot||-9)<dt*2.5,a=px-(ol?(p.ovx-p.ovy)*hw:0),b=py-(ol?(p.ovx+p.ovy)*hh:0),r=(ms.r+shp(o).r)*WF+1,d2=CLX*CLX+CLY*CLY,q2=a*a+b*b||1e-9,t=(CLX*a+CLY*b)/q2;if(d2<r*r?t>0:t>0&&d2-t*t*q2<r*r&&t-Math.sqrt((r*r-d2+t*t*q2)/q2)<T){meet=true;break}}if(!meet){AVC=true;return false}}
  for(const o of OB){const p=o._sp,u=o.x-m.x,v=o.y-m.y;nearest((u-v)*hw,(u+v)*hh,s.px,s.py,p.px,p.py);const st=stands(o)||p.air||o.act,ol=!st&&now-(p.ot||-9)<dt*2.5,ax=ol?p.ovx:0,ay=ol?p.ovy:0;A.body(CLX,CLY,vx,vy,(ax-ay)*hw,(ax+ay)*hh,(ms.r+shp(o).r)*WF+.4,T,dt,ol?.5:1)}
  {/* the hero never makes room */const u=P.x-m.x,v=P.y-m.y;let Y=(u+v)*hh;const X=(u-v)*hw;if(Y<0)Y*=fq(m);nearest(X,Y,s.px,s.py,0,0);if(hyp(CLX,CLY)<nh(m)*K.hf+sp*T*50)A.body(CLX,CLY,vx,vy,0,0,nh(m)*K.hf,T*.5,dt,1)}
  const max=hyp(px,py),R=A.solve(px,py,Math.max(max,1e-6)),a=R.x/hw,b=R.y/hh,gx=(a+b)*.5,gy=(b-a)*.5,l=hyp(gx,gy);S.stat.orca=(S.stat.orca||0)+1;if(A.failed)S.stat.orcaTight=(S.stat.orcaTight||0)+1;if(HYB===3){/* nobody in the way, or a wall, or no way on: the courses (OFF) know better */if(hyp(R.x-px,R.y-py)<max*.02||l<v0*.55||!G.free(m.x+gx/l*Math.min(.3,D),m.y+gy/l*Math.min(.3,D))||!G.free(m.x+gx/l*Math.min(.14,D),m.y+gy/l*Math.min(.14,D))||trunk(m.x+gx/l*Math.min(.14,D),m.y+gy/l*Math.min(.14,D)))return false}if(l<sp*.06)return false;OV[0]=Math.atan2(gy,gx);OV[1]=Math.min(1,l/sp);return true}
let PACE=1;/* 1: full speed, less: it keeps pace with a hero that runs just before it */
/* R22: the queue. On its feet for nearly a second and not a third of a tile further, the hero standing still and the front some way off: it stands for a moment, instead of treading to and fro behind the others' backs.
   When the hero moves, somebody behind has to come through (giveway) or a place falls free near it, it goes on at once */
const JAM=HYB&&!/[?&]r22jam=0\b/.test(location.search);
/* does the queue it stands in really end at the front? Only then it is worth resting: a knot in a narrow way with nobody at the hero yet has to come loose by itself */
let frN=0,frT=0;/* how many strike, and since when nobody is on his way to a place at the front: then all behind are a queue */
function rooted(m){if(frN>0&&now-frT>K.quiet)return true;const P=G.P,d=cdist(m),w=round1(m);for(const o of near(m.x,m.y,NR(m)+.45,NQ)){const q=o._sp;if(o===m||!q.on||!q.h||S.sep(m,o)>need(m,o)*1.4)continue;const v=round1(o);if(w>=0&&v>=0&&w<1e9?v>=w-.05:cdist(o)>=d-.05)continue;if(q.h===1||cdist(o)<S.reach(o)+K.rest||q.root>now-.7)return true}return false}
function jammed(m){const s=m._sp;if(!(s.jt>0)||now-s.ot>.2||hyp(m.x-s.jx,m.y-s.jy)>.3){s.jx=m.x;s.jy=m.y;s.jt=now;return}if(now-s.jt<K.jam||HV[2]>0||s.g&&s.k===1||s.bk>now||!calm(m)||!rooted(m))return;s.jt=0;free_(m);s.root=now;s.jc=now+.3;s.cm=1;s.cx=G.P.x;s.cy=G.P.y;settle(m,2);s.calm=now+3+4*s.cr;s.jr=now+1.2+1.8*s.cr;s.jv=vac;S.stat.jamrest=(S.stat.jamrest||0)+1}
/* R31. The owner, 2026-12-29: what cannot be borne is the stop-and-go, bodies that touch a little can be. Those on their feet may lean into one another by a part of their ground (SOFT31: the share they keep). Whoever stands, strikes or waits keeps the whole of it: places are given out as before.
   ?r31soft=.55 (0 or 1: off) */
const SOFT31=+(/[?&]r31soft=([\d.]+)/.exec(location.search)||[0,0])[1];
function step(m,tx,ty,dt){if(!(SOFT31>0&&SOFT31<1)||m._sp.h)return stepA(m,tx,ty,dt);const w=WF;WF=Math.min(w,SOFT31);try{return stepA(m,tx,ty,dt)}finally{WF=w}}
function stepA(m,tx,ty,dt){if(!HYB)return step0(m,tx,ty,dt);const s=m._sp,x=m.x,y=m.y;if(S.flow&&S.flow.part){const u=tx-x,v=ty-y,l=hyp(u,v);if(l>.02)S.flow.part(m,u/l,v/l,dt)}const r=step0(m,tx,ty,dt);if(JAM)jammed(m);s.ovx=(m.x-x)/dt;s.ovy=(m.y-y)/dt;s.ot=now;return r}
/* who is about, for choosing a course only: with ORCA the list reaches further (as far as one walks in the time looked ahead) and is kept for a tenth of a second, half a tile wider than needed.
   The step itself (walk) always asks anew, so nobody is ever walked into because a list was old */
function whoNear(m,L){if(!(HYB&1))return near(m.x,m.y,NR(m)+L*1.55+.1,NS);const s=m._sp;let l=s.nls;if(l&&now-s.nlt<.1&&now>=s.nlt&&hyp(m.x-s.nlx,m.y-s.nly)<.3)return l;if(!l)l=s.nls=[];s.nlt=now;s.nlx=m.x;s.nly=m.y;return near(m.x,m.y,NR(m)+Math.max(L*1.55+.1,G.speed(m)*K.ot*1.2+.15)+.4,l)}
const CREEP30=!/[?&]r30creep=0\b/.test(location.search);
function step0(m,tx,ty,dt){const P=G.P,s=m._sp;if(s.ou>now){if(hyp(s.ox-m.x,s.oy-m.y)<.012)s.ou=0;else{tx=s.ox;ty=s.oy}}else if(s.v>.1||now-s.kt>.6){/* it walks and gets no further, right at a wall: a hand's breadth to the side, clear of the corner */if(now-s.kt>.6||hyp(m.x-s.kx,m.y-s.ky)>.12){s.kx=m.x;s.ky=m.y;s.kt=now}else if(now-s.kt>.3&&hyp(tx-m.x,ty-m.y)>.12){s.kt=now;s.kx=m.x;s.ky=m.y;const q=walls(m)?corner(m,tx,ty):null;if(q){tx=s.ox=q[0];ty=s.oy=q[1];s.ou=now+.6;S.stat.corner=(S.stat.corner||0)+1}}}const ex=tx-m.x,ey=ty-m.y,D=hyp(ex,ey);if(D<.004)return true;if(s.stop>now){s.v=Math.max(0,s.v-dt/.1);return false}
  const a0=Math.atan2(ey,ex),L=Math.min(K.look,D),hd=s.v>.05?s.hd:a0,h0=hsep(m,m.x,m.y,0,0,P.x,P.y),hm=hr(m);let ba=null,bc=-9,bf=1;/* whoever is close enough to matter, seen from here */
  const hw=G.HW,hh=G.HH,yk=K.yk,ms=shp(m),r0=ms.r,c0=ms.c,margin=47*L;let qn=0;let ovk=0;AVC=false;/* 60 frames a second: the course chosen in the last frame holds for one more, as long as the step went well (half of the walkers choose, turn about) */const same=HYB===3&&s.c2t>0&&now-s.c2t<.02&&now>s.c2t&&s.v>.5&&!s.g===s.c2g&&abs(turn(a0,s.c2a))<.12&&D>.3;
  if(same){ba=a0+s.c2b;bf=s.c2f;ovk=s.c2k;s.c2t=-9}else{const NS=whoNear(m,L);
  if(HYB&1&&!(s.lz>now&&s.g)&&!(s.g&&hyp(s.g[0]-m.x,s.g[1]-m.y)<K.last)){const v=avoid(m,ex/D,ey/D,D,dt);if(v){ba=OV[0];bf=OV[1];ovk=1}}
  if(AVC){/* ORCA has looked: nobody comes near within the time looked ahead. Straight on, if the ground is free */const cx=cos(a0),cy=sin(a0),d1=Math.min(.14,D),d2=Math.min(.05,D);if(G.free(m.x+cx*d1,m.y+cy*d1)&&!trunk(m.x+cx*d1,m.y+cy*d1)&&!trunk(m.x+cx*d2,m.y+cy*d2)){ba=a0;ovk=2}}
  if(!ovk&&HYB!==1){for(const o of NS){if(o===m||o.dead||!o._sp.in)continue;const u=o.x-m.x,v=o.y-m.y,X=(u-v)*hw,Y=(u+v)*hh*yk,q=o._sp,extra=!c0&&!q.px&&!q.py?0:(c0*.7+abs(q.px*X+q.py*Y)/(Math.sqrt(X*X+Y*Y)||1))*.85,n=(r0+shp(o).r)*WF+extra,g2=X*X+Y*Y,nl=n+margin;if(g2<nl*nl){TX[qn]=X;TY[qn]=Y;TN[qn]=n*n;TG2[qn]=g2;if(HYB>1){const on=!stands(o)&&!o._sp.air&&!o.act&&now-(q.ot||-9)<dt*2.5;TU[qn]=on?(q.ovx-q.ovy)*hw:0;TV[qn]=on?(q.ovx+q.ovy)*hh*yk:0}qn++}}
  for(const o of OFF){const a=a0+o,cost=abs(o)*.55+abs(turn(a,hd))*.3+(s.sd&&o*s.sd<0?.35:0);if(1.1-cost<=bc)continue;const cx=cos(a),cy=sin(a);const lh=Math.min(L,.3),h=hsep(m,m.x+cx*lh,m.y+cy*lh,0,0,P.x,P.y);if(h<hm&&h<h0)continue;
    let f=1;if(qn&&HYB>1){/* velocity obstacles: when would the two meet, both walking on as they do */const spd=G.speed(m),X0=(cx-cy)*hw*spd,Y0=(cx+cy)*hh*yk*spd;for(let i=0;i<qn;i++){const X=X0-TU[i],Y=Y0-TV[i],v2=X*X+Y*Y||1e-9,t=(TX[i]*X+TY[i]*Y)/v2;if(t<=0)continue;const c2=TG2[i]-t*t*v2;if(c2>=TN[i])continue;if(TG2[i]<TN[i]){if(TX[i]*X0+TY[i]*Y0<=0)continue;f=0;break}const e=(t-Math.sqrt((TN[i]-c2)/v2))*spd/L;if(e<f)f=Math.max(0,e)}}else if(qn){const X=(cx-cy)*hw,Y=(cx+cy)*hh*yk,v2=X*X+Y*Y;for(let i=0;i<qn;i++){const t=(TX[i]*X+TY[i]*Y)/v2;if(t<=0)continue;const c2=TG2[i]-t*t*v2;if(c2>=TN[i])continue;if(TG2[i]<TN[i]){f=0;break}const e=(t-Math.sqrt((TN[i]-c2)/v2))/L;if(e<f)f=Math.max(0,e)}}if(f<.2)continue;const c=f*1.1-cost;if(c>bc&&G.free(m.x+cx*Math.min(.14,D),m.y+cy*Math.min(.14,D))&&!(HYB&&(trunk(m.x+cx*Math.min(.14,D),m.y+cy*Math.min(.14,D))||trunk(m.x+cx*Math.min(.05,D),m.y+cy*Math.min(.05,D))))){bc=c;ba=a;bf=f}}}
  s.c2t=-9;if(HYB===3&&ba!=null){s.c2n=now;s.c2a=a0;s.c2b=turn(ba,a0);s.c2f=bf;s.c2k=ovk;s.c2g=!s.g}else s.c2n=-9;}
  if(HYB&&(ba==null||bf<.4||abs(turn(ba,a0))>.9||s.jt>0&&now-s.jt>.45/* on its feet and no further */))idler(m,ex/D,ey/D,dt);
  /* the last steps into a gap between long bodies: the look ahead takes them for wider than they are, the step itself (walk) measures exactly */
  const gg=s.g,lat=s.lz>now&&gg;let tight=false;if(lat){ba=a0;bf=1;tight=true}else if(ba==null&&D<.7){ba=a0;tight=true}
  /* R30: no course is free for the next few steps. While the hero is walking those before it walk on as well: it closes up slowly as far as there is room, instead of stopping dead for a fifth of a second and setting off again, time after time. ?r30creep=0 is off */
  if(ba==null&&CREEP30&&HV[2]>.3&&!s.g&&cdist(m)>S.reach(m)+.5){s.v=Math.max(.35,s.v-dt/.16);const e=turn(a0,hd),w=6*dt,a=abs(e)<=w?a0:hd+Math.sign(e)*w,l=Math.min(G.speed(m)*s.v*dt,D);if(abs(e)<1.4&&walk(m,cos(a)*l,sin(a)*l)){s.hd=a;s.mvd=1;if(shp(m).c)swing(m,cos(a),sin(a));return true}}
  if(ba==null){s.v=Math.max(0,s.v-dt/.1);if(!s.v)s.stop=now+.12+.1*s.cr;return false}
  const o=turn(ba,a0);s.sd=abs(o)>.2?Math.sign(o):0;const e=turn(ba,hd),w=10*dt;s.hd=abs(e)<=w||s.ou>now/* a hand's breadth clear of a corner: straight there. Turning as it walks it went round and round that point */?ba:hd+Math.sign(e)*w;/* behind somebody it goes as fast as there is room, and does not run up to him, stop and start again */{const vt=ovk===1?Math.max(.05,Math.min(PACE,bf)):Math.min(PACE,bf<1?.12+bf*L/.3:1);s.v=s.v<vt?Math.min(vt,s.v+dt/.14):Math.max(vt,s.v-dt/.16)}
  if(shp(m).c&&!s.sh){if(lat)swing(m,P.x-gg[0],P.y-gg[1]);else swing(m,cos(s.hd),sin(s.hd))}/* a shuffle of half a step keeps its side */const l=Math.min(G.speed(m)*(1-.08*((s.cr*7.3)%1))/* no two walk alike; never faster than their kind */*s.v*(abs(e)>1?.35:1)*(now-s.dl<.1&&abs(turn(s.df,s.hd))>1.7?.04:1)/* it turns round before it walks the other way, never backwards */*dt,D);if(walk(m,cos(s.hd)*l,sin(s.hd)*l)){if(!same&&s.c2n===now)s.c2t=now;s.mvd=1;return true}
  /* it brushes against somebody: along him, on the side it is on, not a halt */if(!tight&&s.v>.3){const k=s.bs||(s.cr<.5?-1:1);for(const q of[.45*k,.9*k,-.45*k,-.9*k])if(walk(m,cos(s.hd+q)*l*.8,sin(s.hd+q)*l*.8)){s.bs=Math.sign(q);s.mvd=1;return true}}
    s.v*=.5;s.hd=ba;return!tight}
/* ---------- one moment of a chasing monster ---------- */
const HV=[0,0,0,1,0];/* the hero: place before, how long it has been running, its course */
const late=m=>{if(m.t.ranged)return;const w=(edge(m)-reachS(m,m.x-G.P.x,m.y-G.P.y))/G.speed(m);if(w>0)m.cd=Math.max(m.cd,Math.min(w*K.late,K.lcap))};/* E: no blow sooner than before */
function settle(m,h){const s=m._sp;if(s.lf){/* it set out for a better place to wait and got no further than a step: it lets that be for a while, instead of trying again and again */if(h===2&&hyp(m.x-s.lx,m.y-s.ly)<.5)s.nw=now+(closer(m,cdist(m))?1.2+s.cr:7+5*s.cr);s.lf=0}s.h=h;s.ht=now;s.hx=G.P.x;s.hy=G.P.y;s.g=null;s.way=null;s.v=0;s.sd=0;s.bl=0;s.out=0;s.tight=0;s.wd=cdist(m);s.vc=vac;s.ck=now+.3+s.cr*.4;if(h===1)s.since=now;m.stuck=0;m.path=null;s.tw=0;toHero(m);if(REVIVE&&!m.t.ranged&&!(FLOW31&&h===2))for(const o of MV){/* who stands has the ground: nobody still on his way keeps a claim to it */const g=o._sp.g;if(o!==m&&g&&!o._sp.h&&!o._sp.air&&abs(g[0]-m.x)+abs(g[1]-m.y)<4&&sep(m.x,m.y,s.px,s.py,g[0],g[1],g[2],g[3])<need(m,o)*.9){free_(o);S.stat.over++;ask(o)}}ver++;S.stat.settle++}
function leave(m){S.stat.unsettle++;free_(m)}
function lane(m,dx,dy,t){const s=m._sp,c=dx*-HV[4]+dy*HV[3],w=K.lane+K.lw*s.cr,k=Math.max(-w,Math.min(w,c)),x=-dx-HV[4]*k,y=-dy+HV[3]*k,l=hyp(x,y);if(l>.3&&(x*-dx+y*-dy)>0){t[0]=x/l;t[1]=y/l}}
/* what its place has become: 1 another stands in it (thrown there), 2 the hero has walked into it */
function over(m){const s=m._sp;for(const o of near(m.x,m.y,NR(m),NB))if(o!==m&&!o.folk&&!o._sp.air&&(!o._sp.on||o._sp.h&&(o._sp.ht<s.ht||o._sp.ht===s.ht&&o._sp.id<s.id))&&S.sep(m,o)<need(m,o)*.985)return 1;return clear(m,m.x,m.y,.75)?0:2}
/* may it stand here and strike: in reach, on ground of its own, and looking at the hero */
const post=m=>can(m)&&full1(m)&&toHero(m);
const full1=m=>open(m,m.x,m.y)&&clear(m,m.x,m.y,.98);
/* its ground is no longer its own alone (someone turned, was thrown there, or it stopped too close): one or two small steps to where there is room */
/* called up in the middle of others in this very moment: it appears on the nearest free ground, before it is ever drawn */
function enter(m){const s=st(m);if(shp(m).c){BIG=Math.max(BIG,shp(m).r+shp(m).c);vec(m,G.P.x-m.x,G.P.y-m.y);s.px=VX;s.py=VY}else BIG=Math.max(BIG,shp(m).r);if(!vacant(m,m.x,m.y)){/* in a dense crowd further off, or on ground that somebody is still on his way to: he finds another place */const b=spot(m,m.x,m.y,3.2,m.x,m.y)||spot(m,m.x,m.y,5,m.x,m.y,true);if(b){m.x=b[0];m.y=b[1];vec(m,G.P.x-m.x,G.P.y-m.y);s.px=VX;s.py=VY}}s.in=1;s.rx=m.x;s.ry=m.y;ALL.push(m);add(m);ver++}
function aside1(m,k){const b=beside(m,1);if(m._sp.h)leave(m);else free_(m);if(!b)return ask(m),false;return take(m,b)}
const T=[0,0];
/* 0: it stands where it can strike now. 2: it walks or waits, done here */
// R18. Split pursuit into synchronous stages to reduce compilation bursts.
// Pass the same snapshot through each stage, without yielding or resampling.
/* ---------- R31: the flow (?r31flow=1) ----------
   The owner, 2026-12-29: stop-and-go is what cannot be borne, a little overlap is. So whoever is on his feet is never stopped by another monster. He always has somewhere to go: a place at the front, else a place in a row behind it, both given out so that nobody who stands touches another.
   On the way he leans off those he meets (to the side only, never backwards) and may brush through them. The hero's body and the walls stop him as before. Strikes, reach, speed and the number at the front are the engine's own rules (reachC, clear, open, settle) */
let FLOW31=/[?&]r31flow=1\b/.test(location.search);const B31=[];S.flow31=v=>{if(v===FLOW31)return;FLOW31=v;S.flow=undefined;if(S.on)S.set(S.mode)}/* for the test page: over to the other way of walking while the game runs */;let n31=0,p31=0,f31=-1,run31t=-9;/* when the hero last walked: a stick that is caught for a moment is no halt */
const LG31=+(/[?&]r31l=([\d.]+)/.exec(location.search)||[0,4])[1],LS31=+(/[?&]r31s=([\d.]+)/.exec(location.search)||[0,.5])[1];let slow31=1;
function lean31(m,x,y,D){slow31=1;/* the course: straight on, bent off those he is in. Only the part across the course counts */const s=m._sp,l=hyp(x,y)||1;x/=l;y/=l;if(D>.45){let e=0;const L=near(m.x,m.y,NR(m)+.1,B31);for(const o of L){if(o===m||o.dead||!o._sp.in)continue;const n=need(m,o)*.95,g=S.sep(m,o);if(g>=n)continue;const u=m.x-o.x,v=m.y-o.y,h=hyp(u,v);let c=h>.02?(u*-y+v*x)/h:0;if(abs(c)<.15)c=(s.sd||(s.cr<.5?-1:1))*.35;e+=c*(1-g/n)*LG31*(stands(o)?1.4:1);if(LS31<1&&!stands(o)&&g<n*.75&&h>.02&&-(u*x+v*y)/h>.6)slow31=LS31/* he walks right before it: it lets him go ahead, still walking */}e=Math.max(-1.1,Math.min(1.1,e));s.l31=(s.l31||0)+(e-(s.l31||0))*Math.min(1,DT*7);s.sd=abs(s.l31)>.1?Math.sign(s.l31):0;const c=cos(s.l31),q=sin(s.l31);return Math.atan2(x*q+y*c,x*c-y*q)}s.l31=0;return Math.atan2(y,x)}
function run31(m,x,y,D,want,dt){/* one step along (x,y), D: how far it still is */const s=m._sp,a=lean31(m,x,y,D);// Keep heading across a short interruption. Do not swing around twice
  // inside the same walking step when a firing spot changes.
  const steer=followTrial && m.t.ranged && !m.t.boss && !(s.bk>now) && !(LNT>now);
  const recent=steer && now-s.steerAt<.2 && Number.isFinite(s.hd);
  if(s.v<.05 && !recent)s.hd=a;
  const e=turn(a,s.hd),w=(steer?7.5:11)*dt;
  s.hd=abs(e)<=w || D<.12?a:s.hd+Math.sign(e)*w;
  if(steer)s.steerAt=now;want*=slow31;s.v=s.v<want?Math.min(want,s.v+dt/.14):Math.max(want,s.v-dt/.18);
  if(shp(m).c)swing(m,cos(s.hd),sin(s.hd),FOLK31);const l=Math.min(G.speed(m)*(1-.08*((s.cr*7.3)%1))*s.v*(abs(e)>1.6?.4:1)*dt,D),x0=m.x,y0=m.y;if(l<1e-5)return false;m.ak=0;/* on its way it is no longer in the pose of its last blow */const w0=WF;WF=.02;try{if(!walk(m,cos(s.hd)*l,sin(s.hd)*l)){/* the hero's body or a wall: along it */const k=s.sd||(s.cr<.5?-1:1);for(const q of[.6*k,-.6*k,1.2*k,-1.2*k])if(walk(m,cos(s.hd+q)*l,sin(s.hd+q)*l))break}}finally{WF=w0}
  const g=hyp(m.x-x0,m.y-y0);s.mvd=g>l*.2?1:0;return s.mvd===1}
const FOLK31=o=>o.folk;
/* a place: row 0 strikes from there, the rows behind wait. The nearest by the way round the hero. Never through a wall */
const WT31=+(/[?&]r31wt=([\d.]+)/.exec(location.search)||[0,.98])[1];/* those who wait may stand a little into one another (the share they keep); whoever strikes has his ground whole */
const claim31=(m,b)=>{if(b[2]===1){
  const ok=reserve(m,b[0],b[1],1);
  if(ok&&b[3]===true){
    const s=m._sp;
    s.rim38=s.g;
    s.bend38=b.length>4?[b[4],b[5]]:null;
  }
  return ok;
}const s=m._sp;vec(m,G.P.x-b[0],G.P.y-b[1]);s.g=[b[0],b[1],VX,VY];s.lg=s.g;s.k=2;s.lay=layer;s.hx=G.P.x;s.hy=G.P.y;s.vc=vac;s.at=s.prog=now;s.exp=now+K.life;s.sl=s.tw=s.sh=0;ver++;return true};
// R31 only. A ranged unit outside its reach has no reason to queue for
// a melee opening when it can continue walking towards firing distance.
const followTrial=/[?&]palmfollow=1\b/.test(location.search);
// P5. Brief, revocable claims on a real fallen frontliner. Never move a body here.
const fill5=/[?&]palmfill=1\b/.test(location.search);
const firm5=s=>fill5 && FLOW31 && s.g && s.g===s.front5 && now<s.firmUntil5;
function send5(){
  const P=G.P;
  if(!DEATH.length || HV[2]>0 || now-run31t<.3 || LNT>now ||
     now-hwant<.3 || P.dead || P.pend || P.mv)return;
  // At most one opening per step even after a group kill.
  for(const q of DEATH){
    if(q.done5 || q.retry5>now || q[3]!==layer || q[2]-now<2.4 ||
       hyp(P.x-q[4],P.y-q[5])>.14)continue;
    const x=q[0],y=q[1],a=Math.atan2(y-P.y,x-P.x),D=hyp(x-P.x,y-P.y);
    q.retry5=now+.24;
    const list=[];
    for(const m of MV){
      const s=m._sp;
      if(!s.in||!s.on||s.air||s.fall||m.dead||m.st!=='chase'||m.t.ranged||
         m.t.boss||m.t.guard||m.act||m.ak>0||s.bk>now||s.h===1||s.h===3||
         (s.g&&s.k===1)||foot(m)>q[6]+.01)continue;
      const d=hyp(m.x-x,m.y-y),speed=G.speed(m);
      if(!(speed>.01) || d>5.5)continue;
      const angle=abs(turn(Math.atan2(m.y-P.y,m.x-P.x),a));
      if(angle>1.65)continue;
      list.push([m,(d+Math.max(0,angle-.45)*.85)/speed]);
    }
    list.sort((a,b)=>a[1]-b[1]);
    for(let i=0;i<Math.min(8,list.length);i++){
      const m=list[i][0],s=m._sp;
      for(const off of [0,-.1,.1,-.22,.22]){
        const u=cos(a+off),v=sin(a+off),r=Math.min(D,reachC(m,u,v,1)*.982);
        const X=P.x+r*u,Y=P.y+r*v;
        if(hyp(X-x,Y-y)>.65||no(m,X,Y)||trunk(X,Y)||!S.fits(m,X,Y)||
           !open(m,X,Y)||!line(m.x,m.y,X,Y,0))continue;
        if(s.h)leave(m);else if(s.g)free_(m);
        if(!reserve(m,X,Y,1))break;
        s.front5=s.g;s.firmUntil5=now+.48;
        s.best5=hyp(X-m.x,Y-m.y);s.sd=0;
        q.done5=true;
        return;
      }
    }
    return;
  }
}
const RG34=!/[?&]r34shot=0\b/.test(location.search);
const RG35=!/[?&]r35=0\b/.test(location.search),RG35A=[0,.1,.3,.6];
const RG37=!/[?&]r37=0\b/.test(location.search),RG37A=[.985,.965,.94,.9];
const GAP34=!/[?&]r34gap=0\b/.test(location.search);
const RD34=!/[?&]r34=0\b/.test(location.search),RD34A=[.4,-.4,.8,-.8,1.2,-1.2];
const RG33=!/[?&]r33=0\b/.test(location.search);
// R37 samples to .985 R. A stationary back row can still have space near
// the edge of actual reach. Only recheck a waiting shooter. Share the frame
// budget with slot31 and never displace an attacker or loosen collision.
const RG38=RG37 && !/[?&]r38=0\b/.test(location.search);
const DEPTH38=[.06,.005,.008,.021,.70,.90];
const TURN38=[[-.22,0],[-.45,0],[.06,0],[-.6,0],[.45,0],[-.22,.04],[.06,.04],[-.22,-.04],[.06,-.04]];
let last38=-1;
function rim38(m,R,d,a0){
  const s=m._sp,P=G.P;
  if(s.h!==2 || now-s.ht<1 || d>R+2.6 || HV[2]>.12 || LNT>now ||
     now<(s.next38||0) || last38===now || n31>740)return null;
  last38=now;
  s.next38=now+1.3+.4*s.cr;
  const phase=s.phase38=((s.phase38||0)+1)%6;
  const r=R-DEPTH38[phase];
  if(r<1)return null;
  let bends=0;
  for(let k=0;k<111;k++){
    const j=phase===5?110-k:k;
    const a=a0+((j%2?1:-1)*Math.ceil(j/2)+(phase===2?.5:0))*.006;
    const x=P.x+r*cos(a),y=P.y+r*sin(a);
    n31++;
    if(!G.free(x,y)||trunk(x,y)||no(m,x,y)||!clear(m,x,y,1)||
       !open(m,x,y,1)||!G.los(x,y,P.x,P.y))continue;
    if(straight(m,x,y))return [x,y,1,true];
    // A direct diagonal may clip the front row. Try a short sidestep.
    if(bends++>=3)continue;
    const ox=m.x,oy=m.y;
    for(const [dr,da] of TURN38){
      const X=P.x+(d+dr)*cos(a+da),Y=P.y+(d+dr)*sin(a+da);
      if(!G.free(X,Y)||trunk(X,Y)||!straight(m,X,Y))continue;
      let ok=false;
      try{m.x=X;m.y=Y;ok=straight(m,x,y)}finally{m.x=ox;m.y=oy}
      if(ok)return [x,y,1,true,X,Y];
    }
  }
  return null;
}
function slot31(m,R,d){const P=G.P,s=m._sp,a0=Math.atan2(m.y-P.y,m.x-P.x),rg=m.t.ranged;if(f31!==now){f31=now;n31=p31=0}if(n31>900||!rg&&p31>=4&&s.h)return null;let b=null,bc=1e9,own=null;
  if(RG38&&rg&&!m.t.boss){const p=rim38(m,R,d,a0);if(p)return p}
  /* the front: the engine's own search, which packs them shoulder to shoulder */if(!rg){p31++;const q=place(m,1);if(q){let e=abs(turn(Math.atan2(q[1]-P.y,q[0]-P.x),a0));const n=Math.ceil(e/.3),z=Math.sign(turn(Math.atan2(q[1]-P.y,q[0]-P.x),a0));let ok=true;for(let i=1;i<n&&ok;i++)ok=G.free(P.x+cos(a0+z*.3*i)*(R+.25),P.y+sin(a0+z*.3*i)*(R+.25));if(ok||way(m,q))return[q[0],q[1],1]}}
  /* where it is now, if it may stand there: nobody walks about behind the front for the look of it */if(d>R&&d<R+2.6&&open(m,m.x,m.y,WT31)&&clear(m,m.x,m.y,.98)&&(rg||G.los(m.x,m.y,P.x,P.y)))own=[m.x,m.y,2];/* an archer first looks for a place to shoot from: a hair out of reach is no place to wait */if(own&&!(RG33&&rg)){b=own;bc=.45+(d-R)*1.5}
  for(let j=rg?0:1;j<8;j++){if(j===1&&rg&&RG34&&b)break;/* a place to shoot from is never given up for one to wait in (GPT, R33 review) */if(j===1&&!b&&own){b=own;bc=.45+(d-R)*1.5}if(b&&bc<j*1.1)break;const wide=j===0?3.1:j<4?1.5:2.4;for(const e of[1,-1]){for(let k=e>0?0:1;k<27;k++){const o=k*.12*e;if(abs(o)>wide)break;const a=a0+o,c=cos(a),q=sin(a),r0=rg?Math.min(d,R*.94):reachC(m,c,q,1);
      const r=j===0?(rg?r0-.15*(s.cr*4%1):r0*.975):(rg?R:r0)+.15+j*.62+((s.id*7+j)%3)*.06,x=P.x+c*r,y=P.y+q*r,cost=abs(o)*Math.min(d,r+.4)*.9+abs(d-r)+j*1.1;if(cost>=bc)break;
      if(k%3===2&&!G.free(P.x+c*(r0+.3),P.y+q*(r0+.3)))break;/* a wall: no further round on this side */n31++;if(no(m,x,y)||!G.free(x,y)||trunk(x,y)||!clear(m,x,y,1)||!G.los(x,y,P.x,P.y)||!open(m,x,y,j?WT31:1)){
        /* an archer's own distance is taken there: a little nearer or further on the same bearing, still within its reach, before it thinks of waiting (GPT, R34 review) */if(j===0&&rg&&RG35&&!b)for(const f of RG35A){const r2=r0-f,X=P.x+c*r2,Y=P.y+q*r2;if(abs(r2-r)<.03||r2<1)continue;n31++;if(no(m,X,Y)||!G.free(X,Y)||trunk(X,Y)||!clear(m,X,Y,1)||!G.los(X,Y,P.x,P.y)||!open(m,X,Y,1))continue;b=[X,Y,1];bc=abs(o)*Math.min(d,r2+.4)*.9+abs(d-r2);break}
        if(b&&b[2]===1&&j===0&&rg)break;continue}b=[x,y,j?2:1];bc=cost;break}}}
  /* the bearings above are .12 apart, seen from where it stands now: in a passage the gap between a wall and the one in front can lie between two of them. Before it
     settles for waiting it looks closer, between those bearings and up to the full reach; one it can walk straight to comes first (GPT, R35 review) */
  if(RG37&&rg&&!m.t.boss&&!(b&&b[2]===1)&&d<R+3.4&&now>=(s.t37||0)){s.t37=now+.4+.2*s.cr;let far=null;for(let k=0;k<19;k++)for(const e of k?[1,-1]:[1]){const a=a0+k*.02*e,c=cos(a),q=sin(a);for(const f of RG37A){const X=P.x+c*R*f,Y=P.y+q*R*f;n31++;if(!G.free(X,Y)||no(m,X,Y)||trunk(X,Y)||!clear(m,X,Y,1)||!open(m,X,Y,1)||!G.los(X,Y,P.x,P.y))continue;if(straight(m,X,Y))return[X,Y,1];if(!far)far=[X,Y,1]}}if(far)return far}
  return b}
/* the last steps before a blow that is ready: the weapon goes up on the way in, so that nobody strikes out of a walk without a sign. Drawing only: m._wa (fieldfx/feel2.js) shows the raise the sheets have already, the blow itself falls when and where it did. ?r31up=seconds, 0: off */
const UP31=(/[?&]r31up=([\d.]+)/.exec(location.search)||[])[1]??.14;
const E31=!/[?&]r31early=0\b/.test(location.search);/* R32: how far outside its reach it will be t seconds from now, if both go on as they do. ?r32sign=0: as in R31 */
const SG32=!/[?&]r32sign=0\b/.test(location.search),HOLD32=.3;
function ahead32(m,s,t,R){const P=G.P,h=hvs>.3?hvs*t:0,l=G.speed(m)*Math.min(s.v,Math.max(.16,(cdist(m)-R+.25)/.45)/* it slows as it closes in */)*t,x=m.x-P.x-HV[3]*h,y=m.y-P.y-HV[4]*h,d=hyp(x,y);return Math.max(d-l,Math.min(d,R*.9))-R}
function raise32(m,s,q){if(!(UP31>0)||m.t.boss||m.cd>UP31||m.act)return;const on=now-(m._wa??-9)<.06;if(on){/* begun: it is carried through as long as the blow may still come of it */if(now-s.ra>HOLD32||q>.3)return}
  else{if(now<(s.r32||0)||q>.6)return;const R=S.reach(m);let t=9;for(const e of[0,.04,.08,.12])if(ahead32(m,s,e,R)<=-.02){t=e;break}if(t>UP31||ahead32(m,s,Math.max(t,m.cd)+.06,R)>0||!open(m,m.x,m.y,.6)||!toHero(m))return;s.wt=Math.max(t,m.cd,.07);s.w0=now;s.r32=now+.5}
  m._wa=now;m._wl=Math.max(0,1-(now-s.w0)/s.wt)}
function near31(m,s,q){if(SG32)return s.g?0/* it raises where it stands: sign31 */:raise32(m,s,q);if(!(UP31>0)||m.t.boss||m.cd>UP31||m.act||q>1.2)return;const e=now-(s.uq||0),v=e>0&&e<.1?((s.uf||0)-q)/e:0;/* how fast the gap really closes: the hero may be running from it */s.uv=e<.1?(s.uv||0)+(v-(s.uv||0))*.3:0;s.uq=now;s.uf=q;const t=q<=0?0:s.uv>.6?q/s.uv:9;if(t<=(now-(m._wa??-9)<.1?UP31*1.5:UP31)&&(s.k===1&&s.g||open(m,m.x,m.y,.6)&&toHero(m))){if(q<=0&&m.cd<=0){if((s.uz=(s.uz||0)+1)>4)return}else s.uz=0;m._wa=now;m._wl=Math.max(t,m.cd,0)/UP31}}
// R40: a stationary firing line can seal the entire corridor. Between
// shots, walk toward the target to make room for a waiting archer.
const row40=RG38&&!/[?&]r40=0\b/.test(location.search);
// The scene renderer can defer optional work without dropping simulation steps.
// A caster can start a skill before it takes its first movement step.
// Count those actors for presentation without adding them to the movers.
const skill42=!/[?&]r42=0\b/.test(location.search);
let engaged42=0;
S.group40=()=>row40&&FLOW31&&S.on&&(MV.length>=12||skill42&&engaged42>=12);
const feedback41=!/[?&]r41=0\b/.test(location.search);
S.combat41=()=>feedback41&&S.group40();
S.combat42=()=>skill42&&S.combat41();
// Rendering experiments are separately switchable; observations were
// mixed across devices. Leave the normal drawing budget alone by default.
const paint40=/[?&]r40paint=1\b/.test(location.search);
S.paint40=()=>paint40&&S.group40();
function advance40(m,s,dx,dy,d){
  if(MV.length<3 || d<2.45 || now<(s.try40||0) || now-hwant<.4 ||
     LNT>now || s.air || m.act || m.ak>0 || !(m.cd>.28))return;
  s.try40=now+.42+s.cr*.18;
  const ux=dx/d,uy=dy/d,P=G.P;
  let waiting=false,count=0;
  for(const o of MV){
    if(o===m||!o.t.ranged||o.t.boss||o.dead||o._sp.air||o.act)continue;
    const x=o.x-P.x,y=o.y-P.y,z=x*ux+y*uy;
    if(z<1||z>d+5.5||abs(x*uy-y*ux)>1.85)continue;
    count++;
    const t=o._sp;
    // A waiting reservation can oscillate along a wall without settling.
    if(z>d+.05 && ((t.h===2&&now-t.ht>.4)||
       (t.g&&now-t.at>.65)) && (!can(o)||!full1(o)))waiting=true;
    if(waiting&&count>=2)break;
  }
  if(!waiting||count<2)return;
  const step=Math.min(1.2,d-2.1,G.speed(m)*(m.cd-.14));
  for(let l=step;l>.22;l-=.26){
    const x=m.x-ux*l,y=m.y-uy*l;
    if(no(m,x,y)||!G.free(x,y)||trunk(x,y)||!clear(m,x,y,1)||
       !open(m,x,y,1)||!G.los(x,y,P.x,P.y)||!straight(m,x,y))continue;
    if(reserve(m,x,y,1)){
      s.h=0;s.sd=0;s.v=0;s.bl=0;
      s.try40=now+1;
      S.stat.advance40=(S.stat.advance40||0)+1;
    }
    return;
  }
}
function go31(m,dt){const P=G.P,s=st(m);if(!s.in)enter(m);const dx=m.x-P.x,dy=m.y-P.y,d=hyp(dx,dy)||.001;if(!s.on){s.on=1;s.since=now;MV.push(m);s.v=0;s.t31=0;s.l31=0}s.mvd=0;s.fc=0;
  if(SIZE26&&big26(m)){if(NAR27)narrow27(m,s,d);if(s.h===2)s.big1=1;else if(!s.h&&!s.g)s.big1=0}if(s.fall)return 2;
  const rg=m.t.ranged,R=reachC(m,dx,dy,d),run=HV[2]>.12||now-run31t<.3,wl=sees(m,d),hit=canKnown(m,dx,dy,d,R);
  if((!wl||G.arm&&!rg&&d>G.arm(dx,dy)+.02)&&!m.act&&!(rg&&hit)){const q=round1(m);if(q>=1e9){if((s.cut+=dt)>8&&!(m.ak>0)){s.cut=0;if(s.g||s.h)free_(m);S.stat.quit=(S.stat.quit||0)+1;return 3}}else if(q>=0)s.cut=0}else s.cut=0;
  if(!s.air&&!G.free(m.x,m.y)&&climb(m,dt)){if(s.h||s.g)free_(m);return 2}
  if(m.ak>K.blow&&(s.h===1||s.h===3))return hit?0:2;/* whoever strikes keeps his place */
  if(LNT>now&&s.h!==1&&s.h!==3&&!(m.ak>0)&&!s.air&&now-hwant<.3)laneOff(m,s);
  if(s.bk>now&&s.h!==1){if(s.h||s.g)free_(m);run31(m,s.bx,s.by,.6,1,dt);return 2}
  if(row40&&rg&&!m.t.boss&&s.h===1&&hit&&!run)advance40(m,s,dx,dy,d);
  if(s.h===1){if(hit){s.out=0;if(!(m.ak>0)&&off(m)>K.side){s.tw+=dt;if(s.tw>.5){leave(m)}return 2}s.tw=0;return 0}s.out+=dt;if(s.out<(run?.02+.13*s.cr:.05+.2*s.cr))return 2;leave(m)}
  else if(s.h===3)s.h=0;
  const mv=hyp(P.x-s.hx,P.y-s.hy);
  if(followTrial && rg && !m.t.boss && wl && !hit && d>R+.02 && d<R+3.4 &&
     !m.act && !(m.ak>0) && !s.air && !s.fall && !(LNT>now) &&
     (!s.g || s.k===2)){
    const step=Math.min(.55,d-R+.14),ux=-dx/d,uy=-dy/d;
    // Sight alone does not mean walkable. Require both terrain and body clearance.
    // When the player stops, finish the approach if a clear firing spot
    // lies directly ahead. Do not take another unit's firing position.
    const fx=P.x-ux*(R-.10),fy=P.y-uy*(R-.10);
    if((run || (!no(m,fx,fy) && S.fits(m,fx,fy) && open(m,fx,fy) && straight(m,fx,fy))) &&
       straight(m,m.x+ux*step,m.y+uy*step)){
      if(s.h===2)leave(m);
      if(s.g)free_(m);
      run31(m,ux,uy,d-R+.14,1,dt);
      s.t31=0;
      return 2;
    }
    /* somebody stands right before it while the hero walks on: round him, the side it has begun first, as melee does, instead of standing until he has gone */
    if(RD34&&run){const k=s.sd34&&now-s.at34<.6?s.sd34:s.cr<.5?-1:1;for(const e of RD34A){const q=e*k,c=cos(q),z=sin(q),x=ux*c-uy*z,y=ux*z+uy*c;if(straight(m,m.x+x*step,m.y+y*step)){if(s.h===2)leave(m);if(s.g)free_(m);s.sd34=Math.sign(q);s.at34=now;run31(m,x,y,d-R+.14,1,dt);s.t31=0;return 2}}}
  }
  if(s.h===2){if(hit&&full1(m)&&toHero(m)&&!(run&&!rg)){settle(m,1);return 0}/* the hero goes: after him, each a moment after the other */
    // A verified shooting spot can be less than .15 tiles away. Keep the jitter guard for ordinary waiting moves.
    if((mv>.3+.3*s.cr&&now-s.ht>.4)||mv>1||!wl){leave(m);s.t31=0}else{/* one at the front has fallen: it looks at once, the nearest first */if(s.v31!==vac){s.v31=vac;s.t31=Math.min(s.t31,Math.max(now,s.ht+.5)+.03+.12*s.cr+Math.min(.5,hyp(m.x-VACP[0],m.y-VACP[1])*.12))}if(now<s.t31||run&&!rg)return 2;s.t31=now+.5+.4*s.cr;const b=slot31(m,R,d);if(b&&(b[2]===1||now-s.ht>1.2&&hyp(b[0]-P.x,b[1]-P.y)<d-.6)&&hyp(b[0]-m.x,b[1]-m.y)>(rg&&!hit&&b[2]===1&&b[3] ? .005 : .15)){leave(m);if(!claim31(m,b))return 2;s.sd=0}else return 2}}
  if(run&&!rg){if(s.g)free_(m);if(hit&&!(m.cd>0)&&open(m,m.x,m.y,.6)&&toHero(m)){s.h=3;s.v=0;ver++;return 0}
    if(wl){T[0]=-dx/d;T[1]=-dy/d;if(m!==TG&&d<7)lane(m,dx,dy,T)}else if(trail(m)){T[0]=s.wx-m.x;T[1]=s.wy-m.y}else{T[0]=-dx/d;T[1]=-dy/d}
    /* right at him with the next blow still to come: it stands until he is off again. Else it keeps his pace, without a halt in between */{const q=d-R;if(q<-.3)s.cl=1;else if(q>0)s.cl=0;if(s.cl){s.v=0;s.t31=0;return 2}near31(m,s,q)}run31(m,T[0],T[1],Math.max(.3,d-R),wl?Math.max(.16,Math.min(1,(d-R+.3)/.45)):1,dt);s.t31=0;return 2}
  /* he halted while it had the weapon up: it strikes from where it is, then looks for its place */if(SG32&&hit&&!rg&&!s.h&&!(m.cd>0)&&now-(m._wa??-9)<.06&&open(m,m.x,m.y,.6)&&toHero(m)){if(s.g)free_(m);s.h=3;s.v=0;ver++;return 0}
  if(rg&&hit&&!s.g){if(full1(m)&&toHero(m)){settle(m,1);return 0}}
  const near1=wl&&d<R+(s.g?4.6:3.4);
  if(!near1){if(s.g)free_(m);if(wl){T[0]=-dx/d;T[1]=-dy/d}else if(trail(m)){T[0]=s.wx-m.x;T[1]=s.wy-m.y}else{/* no map of the way yet: the game's own way finding gives the course */const x=m.x,y=m.y;G.chase(m,dt);if(s.fx){s.fx=0;sync(m);return 2}const u=m.x-x,v=m.y-y,l=hyp(u,v);m.x=x;m.y=y;sync(m);T[0]=l>1e-5?u/l:-dx/d;T[1]=l>1e-5?v/l:-dy/d}run31(m,T[0],T[1],1,1,dt);return 2}
  /* near: it goes to its place */
  let g=s.g;if(g&&(mv>.3||s.lay!==layer||s.k===1&&hyp(g[0]-P.x,g[1]-P.y)>(rg&&s.rim38===g?R:lim(m,g[0],g[1])+.03))){free_(m);g=null;s.t31=0}
  if(g&&s.k===2&&now>=s.t31){/* on the way to a place behind: has one fallen free before it? */s.t31=now+.25+.15*s.cr;const h=slot31(m,R,d);if(h&&h[2]===1){free_(m);g=reserve(m,h[0],h[1],1)?s.g:null}}
  if(!g&&now>=s.t31){const b=slot31(m,R,d);if(b&&claim31(m,b))g=s.g;else if(n31<=900)s.t31=now+.12+.1*s.cr}
  if(!g){if(d>R+1.2)run31(m,-dx,-dy,d-R-1,1,dt);else if(open(m,m.x,m.y,.9)){settle(m,2);s.t31=now+.5+.4*s.cr;s.v31=vac}else run31(m,s.cr<.5?-dy:dy,s.cr<.5?dx:-dx,.6,.6,dt);return 2}
  /* the hero pushes that way and has not got off yet: nobody shuts the opening before him. It waits where it is until he is through or lets go. ?r34gap=0: off */
  if(GAP34&&ezP<.6&&!rg&&s.k===1&&!run&&!m.t.boss&&now-hwant<.12&&(g[0]-P.x)*ezU+(g[1]-P.y)*ezV>.55*hyp(g[0]-P.x,g[1]-P.y)){s.firmUntil5=now+.48;s.v=0;s.bl=0;return 2}
  let tx=g[0]-m.x,ty=g[1]-m.y;const gl=hyp(tx,ty);
  if(fill5 && g===s.front5){
    if(run||LNT>now||now-hwant<.3){s.front5=null}
    else if(gl<s.best5-.05){s.best5=gl;s.firmUntil5=now+.48}
    else if(!firm5(s)&&gl>.1){
      deny(m,g[0],g[1],.65,true);free_(m);s.t31=now+.12;return 2;
    }
  }
  // Do not reverse a ranged walk to correct a few pixels at a waiting
  // spot. An attack spot still needs the original exact checks.
  const closeWait=followTrial && rg && !m.t.boss && s.k===2 && gl<.12 &&
    !hit && s.v>.05 && abs(turn(Math.atan2(ty,tx),s.hd))>1.5 &&
    open(m,m.x,m.y,WT31-.05);
  if(gl<.012 || closeWait){if(s.k===1?!full1(m):!open(m,m.x,m.y,WT31-.05)){if(rg&&RG35&&s.k===1)deny(m,g[0],g[1],2,true);/* a hair too near another where it stands now: another place, not the same one again and again */free_(m);s.t31=0;return 2}const c=hit&&toHero(m);if(!c&&s.tg===now)return 2;const k=c?1:s.k===1?0:2;if(!k){deny(m,g[0],g[1],1);free_(m);s.t31=0;return 2}if(k===1)late(m);settle(m,k);s.t31=now+.7+.5*s.cr;s.v31=vac;return k===1?0:2}
  // A wall slide can move the feet without reducing the remaining distance.
  if(RG38 && rg && !m.t.boss && !run && s.k===1 && !hit && !s.air){
    if(s.track38!==g || gl<s.best38-.055){
      s.track38=g;s.best38=gl;s.until38=now+1.25;
    }else if(now>s.until38 && gl>.12){
      deny(m,g[0],g[1],2,true);free_(m);s.t31=0;return 2;
    }
  }
  if(g===s.rim38 && s.bend38){
    const [x,y]=s.bend38,dist=hyp(x-m.x,y-m.y);
    if(dist<.045||hit)s.bend38=null;
    else if(straight(m,x,y)&&now-s.at<1.3){
      run31(m,x-m.x,y-m.y,Math.min(.42,dist),1,dt);
      return 2;
    }else{s.bend38=null;free_(m);return 2}
  }
  /* round the hero, not through him */const a=Math.atan2(dy,dx),e=turn(Math.atan2(g[1]-P.y,g[0]-P.x),a);if(abs(e)>.45&&d<R+1.6&&gl>.5){const r=Math.max(R+.12,Math.min(d,R+.45)),q=a+Math.sign(e)*Math.min(.5,abs(e));tx=P.x+cos(q)*r-m.x;ty=P.y+sin(q)*r-m.y}
  if(s.k===1){/* in reach on its way, ready, and it can stand here: it strikes here */if(E31&&hit&&!(m.cd>0)&&full1(m)&&toHero(m)){free_(m);settle(m,1);s.t31=now+.7+.5*s.cr;s.v31=vac;return 0}if(!hit||now-(m._wa??-9)<.05)near31(m,s,gl)}const x0=m.x,y0=m.y;run31(m,tx,ty,gl,1,dt);if(hyp(m.x-x0,m.y-y0)<G.speed(m)*dt*.15&&gl>.02){if((s.bl+=dt)>.35){s.bl=0;deny(m,g[0],g[1],2);free_(m);s.t31=0}}else s.bl=Math.max(0,s.bl-dt);return 2}
/* no blow without a sign: one that has just come within reach with its blow ready, and was not seen to raise its weapon, raises it first (W31 s) while the hero stands. The time between two blows stays as it is. ?r31wind=seconds, 0: off */
const W31=+((/[?&]r31wind=([\d.]+)/.exec(location.search)||[])[1]??.1);
/* R34: the raise ends with the blow (it was drawn on for a moment over the blow itself). Nobody strikes without a raise, not even one the hero is just leaving (after GPT's palmcue5). ?r34sign=1: those may, 0: as in R33 */
const SG34=+((/[?&]r34sign=([012])/.exec(location.search)||[])[1]??2);
function sign31(m,r){const s=m._sp;if(m.t.boss||m.t.ranged||m.act)return r;let up=m._wa===now||r===0&&m.cd>0&&m.cd<=.2;const was=now-(s.rl??-9)<.06;if(r===0&&!(m.cd>0)){if(was&&now-s.ra>=(HV[2]>.12?.06:W31-.01)){if(SG34)m._wa=null;return 0}if(HV[2]>.12&&!(SG34===2)&&!(SG32&&s.h===3&&ahead32(m,s,.08,S.reach(m))<-.03)){if(SG34)m._wa=null;return 0}m._wa=now;s.w0=was?s.ra:now;s.wt=W31;/* one raise, one clock: raise32 carries this one on when the hero steps back out of reach */m._wl=1-Math.min(1,(now-s.w0)/W31);up=true;r=2}if(up){if(!was)s.ra=now;s.rl=now}return r}
function goF(m,dt){const r=go31(m,dt);return W31>0?sign31(m,r):r}
S.go=(m,dt)=>{const L=passing(m),go=FLOW31?goF:go18;if(!L)return go(m,dt);SKIP=L;SKM=m;try{return go(m,dt)}finally{SKIP=null;SKM=null}};
/* R27. In a passage one body wide that runs down the screen, a big one below the hero found no place at all: right before him it would hide his chest (clear, fq), and there is no beside him. It stood there for good and never struck. There, and only there (a wall on both
   sides of the line between them within a tile and a bit, nobody in between, two seconds without a place), it may come right up to him. ?r27nar=0: as before */
const NAR27=!/[?&]r27nar=0\b/.test(location.search);
const NAR28=!/[?&]r28nar=0\b/.test(location.search);
/* R28: how much ground is open across the line between them, both sides together, right at the hero and half a tile before him. Asked side by side (each wall within 1.2) a hero who stood off the middle of the same passage was not in a passage. ?r28nar=0: as in R27 */
const across28=(x,y,u,v)=>{let w=0;for(const k of ONE)for(let q=.05;q<=2.45;q+=.1){if(!G.free(x-v*k*q,y+u*k*q))break;w+=.1}return w};
const pinched=(m)=>{const P=G.P,d=cdist(m)||1,u=(m.x-P.x)/d,v=(m.y-P.y)/d;if(NAR28)return across28(P.x+u*.5,P.y+v*.5,u,v)<=2.4&&across28(P.x,P.y,u,v)<=2.4;for(const k of ONE){let w=false;for(let q=.3;q<=1.2&&!w;q+=.15)w=!G.free(P.x+u*.5-v*k*q,P.y+v*.5+u*k*q);if(!w)return false}return true};
const narrow27=(m,s,d)=>{if(s.nar){if(now>=(s.nat||0)){s.nat=now+.5;if(d>5||!pinched(m)||NAR28&&s.h!==1&&front26(m))s.nar=0}return}
  if(s.h===1||m.ak>0||d>4.5){s.nas=now;return}if(!(now-(s.nas||(s.nas=now))>2)||now<(s.nat||0))return;s.nat=now+.5;if(!front26(m)&&pinched(m)){s.nar=1;free_(m);s.nl=[];s.no=0}};
/* R28. The places at the reach limit are found by looking, not by three fixed bearings a sector: round the hero at the limit, each sector by itself, where the bodies about leave the most room, and from there to the very best point near by. Only for a big one that has waited for two seconds, one of them a frame, and each again after a second and a half. ?r28edge=0: off */
const EDGE28=!/[?&]r28edge=0\b/.test(location.search),Q28=[];let e28f=-1;
function strips28(m){const P=G.P,A=.39269908,L=Q28;L.length=0;for(const o of near(P.x,P.y,most(m)+NR(m),NB)){if(o===m)continue;const q=o._sp;if(stands(o))L.push([o.x,o.y,q.px,q.py,need(m,o)]);else if(q.g&&!q.h)L.push([q.g[0],q.g[1],q.g[2],q.g[3],need(m,o)])}
  const lm=a=>lim(m,P.x+cos(a),P.y+sin(a),1)*.9995,f=(a,d)=>{const x=P.x+cos(a)*d,y=P.y+sin(a)*d;if(!clear(m,x,y,1))return 0;vec(m,P.x-x,P.y-y);const px=VX,py=VY;let r=9;for(const o of L){const g=sep(x,y,px,py,o[0],o[1],o[2],o[3])/o[4];if(g<r){r=g;if(r<.8)break}}return r},out=[];
  for(let i=0;i<16;i++){const lo=i*A+1e-4,hi=(i+1)*A-1e-4,n=9,V=[];for(let k=0;k<n;k++){const a=lo+(hi-lo)*k/(n-1);V.push(f(a,lm(a)))}
    for(let k=0;k<n;k++){let r=V[k];if(r<.93||k&&V[k-1]>r||k<n-1&&V[k+1]>=r)continue;let a=lo+(hi-lo)*k/(n-1),d=lm(a),ha=A/n,hd=.04;
      for(let z=0;z<14&&r<1.02;z++){let b=null;for(const[p,q]of[[ha,0],[-ha,0],[0,-hd],[0,hd]]){const a1=Math.max(lo,Math.min(hi,a+p)),d1=Math.min(d+q,lm(a1)),r1=f(a1,d1);if(r1>r){r=r1;b=[a1,d1]}}if(b){a=b[0];d=b[1]}else{ha/=2;hd/=2}}
      if(r>=1.0003)out.push([P.x+cos(a)*d,P.y+sin(a)*d])}}
  return out.sort((p,q)=>hyp(p[0]-m.x,p[1]-m.y)-hyp(q[0]-m.x,q[1]-m.y))}
function edge28(m,s){if(s.h!==2||m.ak>0||m.act||s.air||HV[2]>0||now-s.ht<2||now<(s.e28||0)||e28f===now)return false;e28f=now;s.e28=now+1.5+s.cr*.5;S.stat.e28try=(S.stat.e28try||0)+1;
  for(const g of strips28(m)){if(DEATH.some(q=>q[6]<LARGE&&hyp(q[0]-g[0],q[1]-g[1])<.9)||no(m,g[0],g[1])||!S.fits(m,g[0],g[1])||!open(m,g[0],g[1])||!way(m,g))continue;go2(m,g,1);if(s.g){S.stat.e28=(S.stat.e28||0)+1;return true}}return false}
const go18=(m,dt)=>{const P=G.P,s=st(m);if(!s.in)enter(m);const dx=m.x-P.x,dy=m.y-P.y,d=hyp(dx,dy);if(!s.on){s.on=1;s.since=now;MV.push(m)}s.mvd=0;s.fc=0;if(SIZE26&&big26(m)){if(NAR27)narrow27(m,s,d);if(s.h===2){s.big1=1;if(EDGE28)edge28(m,s)}else if(!s.h&&!s.g)s.big1=0}/* while it uses a skill it is not asked. That time is none in which it got no further: a scorpion that stung on its way in used to lose its place for it */{const z=now-s.gt;if(s.gt&&z>.1){s.prog+=z;s.exp+=z;s.an+=z;s.na+=z}s.gt=now}if(s.fall)return 2;const yy=yieldGo(m,dt);if(yy!==null)return yy;if(yieldJob&&yieldJob.done&&yieldJob.o===m&&yieldJob.m._sp.assist&&s.h===2&&now-hwant>=.3&&HV[2]===0&&hyp(P.x-yieldJob.hx,P.y-yieldJob.hy)<.25)return 2;
  PACE=1;const run=HV[2]>.12&&!m.t.ranged,R=reachC(m,dx,dy,d);
  /* a wall between, or nothing but a long way round: the shared map of ways leads (trail) */
  const wl=sees(m,d),wa=!wl&&!(m.t.ranged&&d<=R&&G.los(m.x,m.y,P.x,P.y)),wall=wa&&!(s.g&&s.k===1&&hyp(P.x-s.hx,P.y-s.hy)<K.shift)/* it has a way round to a place of its own: it does not change over to the map's way, which may lead round the other end */&&(s.fw>now||!G.los(m.x,m.y,P.x,P.y)||round1(m)>d+1.2),corked=s.up>now&&d>2;if(s.cm){if(d>=R+K.back||!wl||hyp(P.x-s.cx,P.y-s.cy)>=K.shift)s.cm=0}else if(s.h===2&&wl&&d<R+K.back&&now-s.ht>.6&&!ahead(m,P.x,P.y)){s.cm=1;s.cx=P.x;s.cy=P.y}
  /* no way at all to the hero, and it has been so for eight seconds: it gives up and goes home (3), instead of standing at the wall for good */
  /* the same when it reaches the hero over the corner of a wall where neither can walk to the other and the hero's blade does not reach: it would strike for good and the hero could do nothing */
  if((!wl||G.arm&&!m.t.ranged&&d>G.arm(dx,dy)+.02)&&!m.t.boss&&!m.act&&!(m.t.ranged&&d<=R&&!wa)){const q=round1(m);if(q>=1e9){if((s.cut+=dt)>8&&!(m.ak>0)){s.cut=0;if(s.g||s.h)free_(m);S.stat.quit=(S.stat.quit||0)+1;return 3}}else if(q>=0)s.cut=0}else s.cut=0;
  const far=d>=R+3.2&&!s.cm||wall||corked;/* cm: it has come up behind the crowd round a hero who stands still. From then on it is one of those who wait and look for places, it does not walk up and down behind them */if(wall&&!(s.fw>now))s.fw=now+1.5;/* it keeps to the map for a while: the other way finding may know another way round, and at the edge of sight it would go to and fro between the two */if(corked&&s.h&&!(m.ak>K.blow))leave(m);if(!s.air&&!G.free(m.x,m.y)&&climb(m,dt)){if(s.h||s.g)free_(m);return 2}
  return engage18(m,dt,P,s,dx,dy,d,wl,wall,far,run,R)
}
function engage18(m,dt,P,s,dx,dy,d,wl,wall,far,run,R){
  if(LNT>now&&s.h!==1&&s.h!==3&&!(m.ak>0)&&!s.air&&now-hwant<.3)laneOff(m,s);
  /* the traffic of narrow ways, planned elsewhere (R23): S.flow={hold(m)} says who waits before a mouth. It only ever holds somebody who walks: never one who strikes or has his place. null: nothing changes */
  if(S.flow&&(!s.h||s.h===2&&S.flow.on)&&!(m.ak>0)&&!s.air){const w=S.flow.hold(m);if(w){if(s.h===2)leave(m);if(w!==true&&!(s.g&&s.k===1)){if(s.g)free_(m);step(m,m.x+w[0]*.6,m.y+w[1]*.6,dt)}else s.v=0;s.jt=0;s.nb=null;return 2}}
  if(s.gw&&gapgo(m))return 2;
  if(JAM&&s.jr>now){if(s.h!==2||run||hyp(P.x-s.hx,P.y-s.hy)>=K.shift||s.jv<vac&&d<R+K.wait)s.jr=0;else if(now>=s.jc){s.jc=now+.3;if(frN>0||rooted(m)){s.root=now;return 2}s.jr=0}else return 2}
  if(s.h===2&&far)s.fl=now;/* a rest on the way counts as well (held) */
  if(s.h===2&&far&&now>=s.rt&&!(s.fh>now&&(s.fv===vac||now-s.ht<1.5)&&hyp(P.x-s.fpx,P.y-s.fpy)<K.shift)){/* it stopped behind others on the way. As soon as they have moved on it follows */s.rt=now+.25+s.cr*.2;const ok=wl?ahead(m,P.x,P.y):trail(m)?ahead(m,s.wx,s.wy):round1(m)<0;if(!ok&&(wl||s.wx!=null))uncork(m,wl?P.x:s.wx,wl?P.y:s.wy);if(ok||now-s.ht>1+s.cr)leave(m)}
  if(s.bk>now){if(!s.h&&!(m.ak>0)){if(s.g)free_(m);const x0=m.x,y0=m.y;step(m,m.x+s.bx*.6,m.y+s.by*.6,dt);if(hyp(m.x-x0,m.y-y0)<G.speed(m)*dt*.3)giveway(m,s.bx,s.by,false);return 2}s.bk=0;if(!s.h)s.hw=now+.45/* and lets the other one pass */;if(HYB&&s.gb>now&&!s.h&&!s.g&&!(m.ak>0)){/* it made room at the front: it stays back for a while */s.gb=0;s.hw=0;s.cm=1;s.cx=P.x;s.cy=P.y;stay(m);if(s.h===2){s.jr=now+1.4+s.cr;s.jv=vac+1;s.jc=now+9}return 2}}
  if(s.hw>now&&!s.h&&!(m.ak>0)){s.v=0;s.idle=0;return 2}
  /* on its feet for long and yet on the same spot, going to and fro: what it was after is dropped, those who touch it make room */
  if(s.h||hyp(m.x-s.ax,m.y-s.ay)>.35){s.ax=m.x;s.ay=m.y;s.an=now}else if(now-s.an>2.5&&!run){s.an=now;S.stat.loop=(S.stat.loop||0)+1;if(s.g){deny(m,s.g[0],s.g[1],9,true);free_(m)}s.fu=now+4;s.fr=rel;s.nt=0;s.wx=null;if(!still(m,wl))giveway(m,0,0,true)}
  if(s.yu>now&&d<R+1.2){s.v=0;return s.h===1&&canKnown(m,dx,dy,d,R)?0:s.h?2:idle(m,dt,true)}
  if(s.h===3){if(m.ak>K.blow)return 2;s.h=0;ver++;if(!run&&canKnown(m,dx,dy,d,R)&&full1(m)&&toHero(m)){settle(m,1);return 0}}
  if(s.h===1){if(canKnown(m,dx,dy,d,R)){s.out=0;/* the hero has gone round it and there is no room to turn: it does not strike sideways */if(!(m.ak>0)&&off(m)>K.side){s.tw+=dt;S.stat.turnwait+=dt;if(s.tw>.5){leave(m);ask(m)}return 2}s.tw=0;if(m.ak>0||now<s.ck)return 0;s.ck=now+.35;if(s.big1&&now>=(s.bigT||0)){s.bigT=now+1+s.cr;if(!front26(m)){s.big1=0;if(place(m,1)){leave(m);return 2}s.big1=1}}const o=over(m);if(o){if(o===2){S.stat.hero++;if(S.log)S.log('hero',m)}if(o===1){aside1(m,1);return 2}if(place(m,1))leave(m);else return 0;return 2}return 0}
    if(m.ak>K.blow)return 2;s.out+=dt;if(s.out<(run?.03+.22*s.cr:.05+.25*s.cr))return 2;leave(m)}
  else if(s.h===2){if(now>=s.ov){s.ov=now+.3+s.cr*.1;const o=run||s.tight||s.calm>now?0:over(m);if(o===1||o===2&&tall(m)>60){aside1(m,2);return 2}}if(s.tight){S.stat.tight+=dt;/* it found no ground of its own. That is no proper waiting: it goes on looking */if(now>=s.tk){s.tk=now+.35;/* nobody has sat down or left since it last looked, and it has not moved: the answer would be the same */const old=HYB&&s.tv===ver&&s.tx0===m.x&&s.ty0===m.y&&now<s.tt,b=old?null:beside(m,1.2);if(!old){s.tv=ver;s.tx0=m.x;s.ty0=m.y;s.tt=now+1.5}if(b){leave(m);take(m,b);return 2}if(full1(m))s.tight=0;else{ask(m);/* wedged together at the hero's feet after a chase: each of them too close to the next to take a place, and none makes the first step, for a minute and more. Whoever is nearer asks those behind it to step back, and so on outwards */if(LOOSE&&!(HV[2]>0)&&now-s.ht>.7&&!(now<s.lt9)){s.lt9=now+.9+.5*s.cr;S.stat.loosen=(S.stat.loosen||0)+1;giveway(m,0,0,true)}}}}if(!run&&d<=R*.985){if(canKnown(m,dx,dy,d,R)&&full1(m)&&toHero(m)){settle(m,1);return 0}if(s.tg===now)return 2;/* it is just coming round */ /* everything is right but it lies across and cannot turn on the spot: it shuffles to where it can */if(shp(m).c&&now>=s.tk&&!s.tight&&canKnown(m,dx,dy,d,R)&&full1(m)){s.tk=now+.5+s.cr*.2;const b=pivot(m);if(b){leave(m);if(reserve(m,b[0],b[1],1))s.sh=1;return 2}}}
    if(!run&&!far&&!s.tight&&now>s.mvt&&now-s.ht>1.2&&HV[2]===0&&d>R&&stroll(m,d,R))return 2;
    if(d<=s.wd+.5||hyp(P.x-s.hx,P.y-s.hy)<K.shift&&d<R+(s.cm?K.back:K.wait)){if(s.ask)return 2;if(s.vc!==vac){/* a place has come free: those nearest to it go first, each a moment after the other */s.vc=vac;s.ck=Math.min(Math.max(s.ck,now),now+.04+s.cr*.1+Math.min(hyp(m.x-VACP[0],m.y-VACP[1])*.16,Math.max(.1,d-R)*.3));/* never later than it would have looked anyway: with much coming and going it would else wait forever */return 2}if(now>=s.ck){s.ck=now+(d<R+.2?.4:.6)+s.cr*.5;if(HYB&&GOON&&s.cm&&d>R+K.wait2&&wl&&!(s.jr>now)&&alone(m,d)){/* the crowd it stood behind is gone */s.cm=0;leave(m);s.hw=0;s.nb=d;s.na=now;S.stat.goon=(S.stat.goon||0)+1;return 2}if(HYB&&GOON&&d>2.4&&d<=R+K.wait2&&now-s.ht>1.5&&!(s.jr>now)&&!m.t.ranged&&alone(m,d)){/* no place to be had though nobody stands before it: somebody who has nothing to do with it is in the way. It walks up to him, and he makes room (idler) */s.up=now+1.4+s.cr;s.cm=0;s.nb=d;s.na=now;S.stat.goup=(S.stat.goup||0)+1;return 2}ask(m)}return 2}
    leave(m)}
  return pursue18(m,dt,P,s,dx,dy,d,wl,wall,far,run,R)
}
function pursue18(m,dt,P,s,dx,dy,d,wl,wall,far,run,R){
  /* up and down behind the crowd without coming nearer, the hero standing still: it stops and waits there */
  if(HV[2]===0&&wl&&d<R+K.back&&d>R+.4&&!(s.g&&s.k===1)&&!s.sl){if(d<s.nb-.3){s.nb=d;s.na=now}else if(now-s.na>2.2){s.nb=d;s.na=now;free_(m);s.cm=1;s.cx=P.x;s.cy=P.y;stay(m);if(s.h===2)s.ck=Math.max(s.ck,now+1.5+s.cr);S.stat.halt=(S.stat.halt||0)+1;return 2}}else{s.nb=1e9;s.na=now}
  m.ak=0;/* on its way it is no longer in the pose of its last blow */
  if(run){if(canKnown(m,dx,dy,d,R)&&!(m.cd>0)&&open(m,m.x,m.y,.92)&&toHero(m)){free_(m);s.h=3;s.v=0;ver++;return 0}const q=d-R;if(q<-.12)s.cl=1;else if(q>.02)s.cl=0;if(s.cl){s.v=Math.max(0,s.v-dt/.12);if(s.g)free_(m);return 2}PACE=Math.max(.25,Math.min(1,(q+.12)/.4))}else s.cl=0;
  if(far&&!run&&held(m,d)){if(s.g)free_(m);s.v=0;stay(m);return 2}
  if(run||far){if(s.g)free_(m);const fr=G.free(m.x,m.y);if(fr&&(wl||trail(m))){const X=wl?P.x-m.x:s.wx-m.x,Y=wl?P.y-m.y:s.wy-m.y,l=hyp(X,Y)||1;m.stuck=0;m.path=null;T[0]=X/l;T[1]=Y/l;if(run&&wl&&m!==TG&&d<7)lane(m,dx,dy,T);const q=wl?1:Math.min(1,Math.max(l,.05));const x0=m.x,y0=m.y,wf0=WF;if(!wl)WF=K.wf;step(m,m.x+T[0]*q,m.y+T[1]*q,dt);WF=wf0;PACE=1;if(hyp(m.x-x0,m.y-y0)<G.speed(m)*dt*.3){if((s.jam+=dt)>.5){s.jam=.2;if(still(m,wl)&&d<R+K.back+2){/* nobody who stands well is sent away for it: it waits where the crowd ends */s.cm=1;s.cx=P.x;s.cy=P.y;s.v=0;stay(m);return 2}uncork(m,m.x+T[0],m.y+T[1]);giveway(m,T[0],T[1],true)}}else s.jam=0;return run?2:idle(m,dt,d<R+K.wait+3,1.1)}
    /* far, or round a corner: the game's own way finding gives the course, the step is ours */const x=m.x,y=m.y;if(s.g)free_(m);G.chase(m,dt);if(s.fx){s.fx=0;sync(m);return 2}/* lifted out of a wall by the game's rescue, and set down on free ground (put) */const ux=m.x-x,uy=m.y-y,u=hyp(ux,uy);if(u>G.speed(m)*dt*2+.05)S.stat.jump++;/* whatever it was, only the direction is taken */m.x=x;m.y=y;sync(m);
    T[0]=u>1e-5?ux/u:-dx/d;T[1]=u>1e-5?uy/u:-dy/d;if(run&&m!==TG&&d<7&&u>1e-5&&T[0]*-dx/d+T[1]*-dy/d>.95)lane(m,dx,dy,T);step(m,x+T[0],y+T[1],dt);PACE=1;return run?2:idle(m,dt,d<R+K.wait+3)/* shut in on the way: it stands properly and looks for a place from there */}
  return approach18(m,dt,P,s,dx,dy,d,wl,R)
}
function approach18(m,dt,P,s,dx,dy,d,wl,R){
  const g=s.g;
  if(!g){ask(m);/* until its turn comes it goes on towards the hero, but not into the crowd */if(d>R+.03){PACE=Math.max(.3,Math.min(1,(d-R)/.6));step(m,m.x-dx/d,m.y-dy/d,dt);PACE=1}else s.v=Math.max(0,s.v-dt/.12);return idle(m,dt,d<R+K.wait+2)}
  if(s.lay!==layer||now>s.exp&&now-s.prog>.5||hyp(P.x-s.hx,P.y-s.hy)>K.shift||s.k===1&&hyp(g[0]-P.x,g[1]-P.y)>lim(m,g[0],g[1])+.03||s.k===2&&(s.vc!==vac&&now-s.at>.4||d<R+1.6&&now-s.at>1.5))ask(m);
  const gl=hyp(g[0]-m.x,g[1]-m.y);
  if(gl<.012){/* there. Its full ground is looked at once more before it stands */
    if(!(m.ak>0)&&!full1(m)&&walk(m,g[0]-m.x,g[1]-m.y))return 2;/* the last hair's breadth (under half a pixel) decides in a narrow gap */
    if(!full1(m)){S.stat.loose++;const b=beside(m,.32);if(b){take(m,b);s.way=null}else{deny(m,g[0],g[1],1);free_(m);ask(m)}return 2}
    const c=canKnown(m,dx,dy,d,R);if(c&&!toHero(m)){if(s.tg===now)return 2;/* no room to turn here */const b=s.tw>.3&&!s.sh?pivot(m):null;if(b){if(reserve(m,b[0],b[1],1))s.sh=1;return 2}/* somebody is just walking past: it turns when there is room, and gives the place back when there is none for long */s.tw+=dt;S.stat.turnwait+=dt;if(s.tw>1){s.tw=0;deny(m,g[0],g[1],1.5);free_(m);ask(m)}return 2}
    const k=c?1:s.k===1?0:2;if(!k){/* the hero has come to rest a hair further off than it looked: on it goes, without stopping to think */const u=Math.min(.3,d-R+.05)/d,x=m.x-dx*u,y=m.y-dy*u;if(u>0&&d-R<.25&&G.free(x,y)&&clear(m,x,y,1)&&open(m,x,y)&&reserve(m,x,y,1)){step(m,x,y,dt);return 2}free_(m);ask(m);return 2}if(k===1)late(m);settle(m,k);return k===1?0:2}
  let rl=gl;if(s.way){let x=m.x,y=m.y;rl=0;for(const q of s.way){rl+=hyp(q[0]-x,q[1]-y);x=q[0];y=q[1]}}if(rl<s.pd-.12){s.pd=rl;s.prog=now;s.exp=now+K.life}
  /* a long body stuck with its nose between two others just before its place: it comes round to the way it will lie there and goes the last bit sideways */
  if(rl<.8&&shp(m).c&&!s.sh&&now-s.prog>.25&&!(s.lz>now)){s.lz=now+.7;S.stat.side=(S.stat.side||0)+1}
  if(now-s.prog>K.hold){/* no nearer for a while: the place goes back */for(const o of near(m.x,m.y,NR(m),PB))if(o!==m&&o._sp.h&&!(o.ak>0)&&!o.act&&S.sep(m,o)<need(m,o)*.85){aside1(o,2);break}/* set down in one another and unable to get out: the one that stands makes room */S.stat.expire++;if(s.k===1&&d<R+3){deny(m,g[0],g[1],4,true);s.fu=now+4;s.fr=rel}else deny(m,g[0],g[1],1.5);free_(m);if(full1(m)){const c=canKnown(m,dx,dy,d,R)&&toHero(m);if(c||d<R+K.wait){settle(m,c?1:2);if(!c)s.ck=now+.6;return c?0:2}}stay(m);return 2}
  let tx=g[0],ty=g[1];if(s.way){const w=s.way;while(w.length>1&&hyp(w[0][0]-m.x,w[0][1]-m.y)<.25)w.shift();for(let i=Math.min(4,w.length-1);i>0;i--)if(straight(m,w[i][0],w[i][1])){w.splice(0,i);break}tx=w[0][0];ty=w[0][1]}
  if(s.sl&&s.k===2)PACE=.6;const ok=step(m,tx,ty,dt);PACE=1;if(ok)s.bl=Math.max(0,s.bl-dt);else{s.bl+=dt;if(s.bl>.5){/* two in each other's way: the one with the longer way left gives in */s.bl=0;let w=null;for(const o of near(m.x,m.y,NR(m)*1.25,NB))if(o!==m&&o._sp.on&&!o._sp.h&&o._sp.g&&S.sep(m,o)<need(m,o)*1.25){w=o;break}
      if(w){const wl=hyp(w._sp.g[0]-w.x,w._sp.g[1]-w.y);if(rl>wl+.05||abs(rl-wl)<=.05&&s.id>w._sp.id){S.stat.yield++;free_(m);if(full1(m)){settle(m,2);s.ck=now+.5}else{const b=beside(m,.8);if(b)reserve(m,b[0],b[1],2)}return 2}}
      else ask(m);if(tightspot(m))giveway(m,tx-m.x,ty-m.y,true)}}
  return idle(m,dt,d<R+K.wait)};
/* It has come no nearer for three seconds though the hero stands still (the queue before it does not move, or there is no way at all): it stops walking up and down, waits where it is and tries again later, each time after a longer while. As soon as somebody makes room or the hero moves it goes on */
function held(m,d){const s=m._sp,P=G.P,r=round1(m),no=r>=1e9,w=r>=0&&!no?r:d,kn=r>=0;if(!(s.fl>now-1)&&!(s.fh>now-1)||hyp(P.x-s.fpx,P.y-s.fpy)>=K.shift||no!==s.fno||kn!==s.fkn/* before the map of ways is there it goes by the straight distance. The two are not to be compared: whoever began behind a long wall never came 'nearer' again and rested every three seconds */){s.fkn=kn;s.fbw=1e9;s.fn=0;s.fpx=P.x;s.fpy=P.y;s.fno=no}s.fl=now;if(w<s.fbw-.3){s.fbw=w;s.ft=now;return false}if(now-s.ft<(no?1.2:3))return false;s.fn=Math.min(3,s.fn+1);s.fh=s.ft=now+2+2*s.fn;s.fv=vac;S.stat.held2=(S.stat.held2||0)+1;return true}
/* it stands properly where it is; without its full ground it takes a step aside; shut in on all sides it stays, and those beside it whose ground it touches step away one by one (over) */
/* the nearest ground within a short step where a long body has room to come round to the hero */
function pivot(m){const s=m._sp,P=G.P,x0=m.x,y0=m.y,p0=s.px,q0=s.py;let r1=null;for(let r=.08;r<=.5&&!r1;r+=.08)for(let i=0;i<10;i++){const a=s.cr*6+i*.628,x=x0+cos(a)*r,y=y0+sin(a)*r;if(hyp(x-P.x,y-P.y)>lim(m,x,y)||!clear(m,x,y,1)||!open(m,x,y)||!G.free(x,y)||!G.los(x,y,P.x,P.y))continue;m.x=x;m.y=y;const ok=swing(m,P.x-x,P.y-y,null,true);m.x=x0;m.y=y0;s.px=p0;s.py=q0;if(ok&&straight(m,x,y)){r1=[x,y];break}}return r1}
/* R21: far behind the crowd nobody needs a whole place of his own to wait. Where he touches no more than those who walk past each other do, he stops as he is,
   instead of taking a step aside, being shut in there and taking the next: big ones went to and fro on the same half tile for as long as the queue stood. He looks for room of his own now and then */
const REST=!/[?&]r21rest=0\b/.test(location.search);
const calm=m=>{const d=cdist(m);return REST&&rooted(m)&&d>S.reach(m)+K.rest&&!m.act&&!(m.ak>0)&&open(m,m.x,m.y,K.wf)&&clear(m,m.x,m.y,.98)};
/* Nobody stands between it and the hero for three paces: it does not wait behind a crowd, it stands about in an empty field (or, worse, in the mouth of a passage with others behind it). It never looked for a place at the front from there, being too far out, and so stood for good. ?r22goon=0: as before */
const GAPON=HYB&&!/[?&]r22gap=0\b/.test(location.search);
const FILL=HYB&&!/[?&]r22fill=0\b/.test(location.search);
const REVIVE=HYB&&!/[?&]r22rev=0\b/.test(location.search);
const LOOSE=HYB&&!/[?&]r22loose=0\b/.test(location.search);
const GOON=HYB&&!/[?&]r22goon=0\b/.test(location.search);
function alone(m,d){const P=G.P,s=m._sp;let u=(P.x-m.x)/d,v=(P.y-m.y)/d;if(!sees(m,d)&&trail(m)){/* round the corner: the way itself */const a=s.wx-m.x,b=s.wy-m.y,l=hyp(a,b);if(l>.05){u=a/l;v=b/l}}for(const o of near(m.x+u*1.8,m.y+v*1.8,NR(m)+2.4,NS)){if(o===m||!o._sp.on||!o._sp.h)continue;const a=o.x-m.x,b=o.y-m.y,f=a*u+b*v;if(f>.1&&f<3+NR(m)&&abs(a*v-b*u)<1.6)return false}return strait(m,u,v)}
/* only where the way itself is narrow (under three tiles) within the next few steps. In the open there is always a way round, and a crowd that presses on instead of waiting treads on its own feet */
const STR=!/[?&]r22open=1\b/.test(location.search);
function strait(m,u,v){if(!STR)return true;const s=m._sp;if(now-s.srt<.4&&hyp(m.x-s.srx,m.y-s.sry)<.5)return s.sr;s.srt=now;s.srx=m.x;s.sry=m.y;s.sr=false;for(let e=0;e<=4;e+=.8){const x=m.x+u*e,y=m.y+v*e;let w=0;for(const k of ONE){for(let q=.4;q<=2.4;q+=.4){if(!G.free(x-v*k*q,y+u*k*q))break;w+=.4}}if(w<3){s.sr=true;break}}return s.sr}
function stay(m){const s=m._sp;if(full1(m))settle(m,2);else if(calm(m)){settle(m,2);s.calm=now+3+4*s.cr;s.ck=now+1.2+s.cr;S.stat.rest=(S.stat.rest||0)+1}else if(!aside1(m,2)){settle(m,2);s.ht=-1;s.ck=now+1.2;s.tight=1;s.tk=now+.35}}
/* a walker that has stood still for a moment (nowhere to go, or shut in) stands properly: where it is when it has its full ground there, else a step aside */
function idle(m,dt,close,t){const s=m._sp;if(s.mvd)s.idle=0;else if((s.idle+=dt)>(t||.35)&&close){s.idle=0;stay(m)}return 2}
/* ---------- the hero's own walk ----------
   The only way the hero gets from one spot to another over the ground (index.html, move): walls first, then nobody's body may be entered. Held up it slides round the body, on the side it has begun with.
   Where there is no way round it stands: nobody is pushed or steps aside for it. The way on is over a dead one */
const HQ=[];let jt=-9,jx=0,jy=0,jl=0,jam=-9,stk=-9,lt=-9,lx=0,ly=0,lu=0,lv=0,jw=0,jux=0,juy=0,hk1=0,hkt=0,hks=-9;
/* R31, with the flow: how much of a body stops the hero. Whoever strikes or waits gives a little (HB31), whoever is on his feet more (HW31): the hero brushes past instead of standing before him with the stick pushed. ?r31hb=1&r31hw=1: whole bodies */
const HB31=+(/[?&]r31hb=([\d.]+)/.exec(location.search)||[0,.8])[1],HW31=+(/[?&]r31hw=([\d.]+)/.exec(location.search)||[0,.6])[1],hb31=o=>!FLOW31||o.t.boss?1:(stands(o)?HB31:HW31)-ez31;
/* he pushes and gets nowhere: the ring gives a little more from moment to moment, until he is through. ?r31ease=0: off */
const TAP35=!/[?&]r35tap=0\b/.test(location.search);
const EASE31=!/[?&]r31ease=0\b/.test(location.search);let ez31=0,ezP=1,ezU=0,ezV=0,ezL=0,ezX=0,ezY=0;function ease31(dt){const P=G.P,x=P.x-ezX,y=P.y-ezY;ezX=P.x;ezY=P.y;if(!FLOW31||!EASE31||now-hwant>.8/* a tap that ran out is tapped again */){ez31=0;ezP=1;ezL=0;return}if(!(ezL>1e-6))return;/* the share of the way he asked for that he really got, that way, over the last moments: sideways along the ring does not count */let eu=ezU,ev=ezV;/* a tap: towards the place he tapped, while that lies open before him. Led round the bodies he walks left and right behind the ring and it counted as getting on. ?r35tap=0: as before */if(TAP35&&P.mv&&P.mv.x>-1e9){const a=P.mv.x-P.x,b=P.mv.y-P.y,l=hyp(a,b);if(l>.5&&G.los(P.x,P.y,P.mv.x,P.mv.y)){eu=a/l;ev=b/l}}const k=Math.max(-.5,Math.min(1,(x*eu+y*ev)/ezL));ezL=0;ezP+=(k-ezP)*Math.min(1,dt/.7);ez31=ezP<.4?Math.min(.4,ez31+dt*.6):Math.max(0,ez31-dt*.25)}
const hbad=(x,y,x0,y0)=>{for(const o of HQ){const q=o._sp,n=nh(o)*K.hf*hb31(o),g=hsep(o,o.x,o.y,q.px,q.py,x,y);if(g<n){const b1=h1(o,x,y);if(b1<n&&b1<h1(o,x0,y0)-1e-7)return true;if(G.arm&&b1>=n){/* only its height asks for more room than its body: never so much that it cannot be struck */const a=o.x-x,b=o.y-y;if(hyp(a,b)>=G.arm(a,b)-.12)continue}const h=hsep(o,o.x,o.y,q.px,q.py,x0,y0);if(g<h-1e-7||h<1&&gap(o.x,o.y,x,y)<gap(o.x,o.y,x0,y0))return true}}return false};
const about=(L)=>{near(G.P.x,G.P.y,(K.hero*.5+BIG)/K.fmin/TD()+.12+L,HQ);for(let i=HQ.length;i--;)if(HQ[i].dead||HQ[i].pk||HQ[i].folk||HQ[i]._sp.air){HQ[i]=HQ[HQ.length-1];HQ.pop()}};
/* is there room for the hero at (x,y) (skills that go over the heads of others and come down there) */
S.room=(x,y)=>{about(0);near(x,y,(K.hero*.5+BIG)/K.fmin/TD()+.2,HQ);for(const o of HQ)if(!o.dead&&!o.pk&&!o.folk&&!o._sp.air&&hsep(o,o.x,o.y,o._sp.px,o._sp.py,x,y)<nh(o)*K.hf)return false;return true};
/* shut in by bodies: it wants to walk on and cannot */S.held=()=>now<stk+.7;
S.touches=m=>!!(m._sp&&m._sp.in)&&hs(m)<nh(m)*K.hf*1.12;
/* a way for the hero round the bodies to where it can strike m (rch: how near that is), as points to walk to. null: every way is shut, by bodies or walls. Squares of a quarter tile, eight tiles about (wide 1: walls only stand in the way, it takes narrow gaps too and counts its reach from where it would stand; 2: the same, sixteen tiles about, for a long wall; 3: squares of an eighth, eight tiles about, when a hand's breadth decides); when m is further off, any way out to the edge on m's side will do */
const HWM=129,HWC=.25,HWA=new Uint8Array(HWM*HWM),HWD=new Float32Array(HWM*HWM),HWP=new Int16Array(HWM*HWM),HWB=Array.from({length:32},()=>[]),HWX=new Uint8Array(HWM*HWM),HWF1=new Uint8Array(HWM*HWM),HWF2=new Uint8Array(HWM*HWM);
/* where a way of the hero's was shut on it a moment ago: [x, y, until]. Such a gap costs more, so the next way does not lead through the same one again */
const SHUT=[];S.shut=(x,y,t)=>{for(let i=SHUT.length;i--;)if(SHUT[i][2]<now||SHUT[i][2]>now+30)SHUT.splice(i,1);if(SHUT.length>7)SHUT.shift();SHUT.push([x,y,now+t])};S.unshut=()=>{SHUT.length=0};
/* the length of a way from where the hero stands, in tiles */
S.wayLen=L=>{let x=G.P.x,y=G.P.y,d=0;for(const q of L){d+=hyp(q[0]-x,q[1]-y);x=q[0];y=q[1]}return d};
/* has somebody settled on the way it is following? The place, or null. Those who only walk across do not count: the way is kept */
S.wayCut=(L,m)=>{const P=G.P,Q=near(P.x,P.y,5,PB);let x=P.x,y=P.y,d=0;for(const q of L){d+=hyp(q[0]-x,q[1]-y);x=q[0];y=q[1];if(d>4)break;for(const o of Q)if(o!==m&&!o.dead&&!o.pk&&!o.folk&&!o._sp.air&&stands(o)&&abs(o.x-x)<2&&abs(o.y-y)<2&&h1(o,x,y)<nh(o)*K.hf*.96)return[x,y]}return null};
/* who shuts the way to m: the bodies met first on the way the hero would walk if nobody were there (straight on, or round the walls), nearest first. Those behind it or beside it are none */
let BARE=false;S.blockers=(m,rch)=>{const P=G.P,hf=G.hfree||G.free,u=m.x-P.x,v=m.y-P.y,l=hyp(u,v)||1,out=[];let L=[[m.x,m.y]];for(let k=.15;k<l-rch;k+=.15)if(!hf(P.x+u/l*k,P.y+v/l*k,1)){BARE=true;let w;try{w=S.heroWay(m,rch)||S.heroWay(m,rch,1)}finally{BARE=false}if(!w||!w.length)return out;L=w;break}
  const Q=near(P.x,P.y,5,[]).filter(o=>o!==m&&!o.dead&&!o.pk&&!o.folk&&!o._sp.air);let x=P.x,y=P.y,d=0,end=3;for(const q of L){const a=q[0]-x,b=q[1]-y,z=hyp(a,b),n=Math.max(1,Math.ceil(z/.1));for(let i=1;i<=n;i++){const X=x+a*i/n,Y=y+b*i/n;d+=z/n;if(d>end)return out;for(const o of Q)if(!out.includes(o)&&h1(o,X,Y)<nh(o)*K.hf&&h1(o,X,Y)<h1(o,P.x,P.y)-1e-6){out.push(o);end=Math.min(end,d+.4)}}x=q[0];y=q[1]}return out};
K.lazy55=!/[?&]r55lazy=0\b/.test(location.search);
S.heroWay=(m,rch,wide)=>{const P=G.P,HWN=wide>1?HWM:65,h=HWN>>1,CL=wide===3?.125:HWC,hf0=G.hfree,hf=wide&&hf0,PS=wide===3?[.5]:[.5,.25,.75],pass=(x,y,X,Y)=>{for(const q of PS)if(!hf0(x+(X-x)*q,y+(Y-y)*q,1))return false;return true},big=wide&&m._sp&&m._sp.in&&foot(m)>=45,at=(i,j)=>[P.x+(i-h)*CL,P.y+(j-h)*CL];S.stat.hway=(S.stat.hway||0)+1;HWA.fill(0,0,HWN*HWN);HWD.fill(1e9,0,HWN*HWN);HWF1.fill(0,0,HWN*HWN);HWF2.fill(0,0,HWN*HWN);/* R8: cell-centre terrain rechecks only in this one hero route. */const canCell=(t,X,Y)=>{let z=HWF1[t];if(!z){z=(hf?hf(X,Y,1):G.free(X,Y))?1:2;HWF1[t]=z}return z===1},wideCell=(t,X,Y)=>{let z=HWF2[t];if(!z){z=hf(X,Y,0)?1:2;HWF2[t]=z}return z===1};let hx=false;for(const z of SHUT)if(z[2]>now&&z[2]<now+30){if(!hx){HWX.fill(0,0,HWN*HWN);hx=true}const ci=Math.round((z[0]-P.x)/CL)+h,cj=Math.round((z[1]-P.y)/CL)+h,R=Math.ceil(.5/CL);for(let j=Math.max(0,cj-R);j<=Math.min(HWN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(HWN-1,ci+R);i++)HWX[j*HWN+i]=1}const Q=near(P.x,P.y,wide===2?20:12,PB);
  /* 1: a body is there, 2: known to be open. The hero's own height rule counts as in its walk */
  for(const o of Q){if(BARE||o.dead||o.pk||o.folk||o._sp.air)continue;const q=o._sp,n=nh(o)*K.hf,R=Math.ceil(((n+shp(o).c)/K.fmin/TD()+.05)/CL)+1,ci=Math.round((o.x-P.x)/CL)+h,cj=Math.round((o.y-P.y)/CL)+h;for(let j=Math.max(0,cj-R);j<=Math.min(HWN-1,cj+R);j++)for(let i=Math.max(0,ci-R);i<=Math.min(HWN-1,ci+R);i++){const k=j*HWN+i;if(HWA[k])continue;const[x,y]=at(i,j);if(h1(o,x,y)<n){HWA[k]=1;continue}if(hsep(o,o.x,o.y,q.px,q.py,x,y)<n){const a=o.x-x,b=o.y-y;if(!(G.arm&&hyp(a,b)>=G.arm(a,b)-.12))HWA[k]=1}}}
  /* the blade does not reach as far to every side: measured from where it would stand */const rk=wide&&G.arm?(rch+.15)/G.arm(m.x-P.x,m.y-P.y):0,s0=h*HWN+h,far=hyp(m.x-P.x,m.y-P.y)>(wide===3?7.4:wide>1?15.4:7.4);let e=-1,left=0,c=0;/* R55. First with the bodies alone, walls left out: that is quick. No way then: there is none with walls either. A way that meets no wall: it is the shortest with walls too. Only a way that runs into a wall is looked for again square by square (a whole field of them took 15 to 40 ms on a PC, three times in one blow). ?r55lazy=0: as before */
  for(let lazy=K.lazy55?1:0;;lazy=0){HWD[s0]=0;HWP[s0]=-1;for(const b of HWB)b.length=0;HWB[0].push(s0);left=1;c=0;e=-1;
  while(left){const B=HWB[c&31];if(!B.length){c++;continue}const k=B.pop();left--;if(HWD[k]!==c)continue;const i=k%HWN,j=(k/HWN)|0,[x,y]=at(i,j);const d=hyp(m.x-x,m.y-y);
    if(k!==s0&&(far?(i===0||j===0||i===HWN-1||j===HWN-1)&&d<hyp(m.x-P.x,m.y-P.y)-3:(d<=(rk?rk*G.arm(m.x-x,m.y-y)-(wide===3?.03:.08):rch)||big&&h1(m,x,y)<nh(m)*1.05+9/* a big one is struck from its edge */)&&G.los(x,y,m.x,m.y))){e=k;break}
    for(let q=0;q<24;q+=3){const a=i+D8[q],b=j+D8[q+1];if(a<0||b<0||a>=HWN||b>=HWN)continue;const t=b*HWN+a;let n=c+(q<12?5:7);if(hx&&HWX[t])n+=wide===3?4:8;if(HWA[t]===1||HWD[t]<=n)continue;if(q>=12&&(HWA[j*HWN+a]===1||HWA[b*HWN+i]===1))continue;if(lazy);else if(!hf){const X=P.x+(a-h)*CL,Y=P.y+(b-h)*CL;if(!canCell(t,X,Y)||hf0&&!pass(x,y,X,Y)/* the corner of a wall between two open squares */)continue}else{/* the square, and half way to it: a thin wall that runs askew can pass between two open squares */const X=P.x+(a-h)*CL,Y=P.y+(b-h)*CL;if(!canCell(t,X,Y)||!pass(x,y,X,Y))continue;/* close along a wall it can catch on a corner: only where there is no wider way */if(!wideCell(t,X,Y)){n+=6;if(HWD[t]<=n)continue}}HWD[t]=n;HWP[t]=k;HWB[n&31].push(t);left++}}
  if(!lazy)break;if(e<0)return null;let ok=true;for(let k=e;ok&&k!==s0;k=HWP[k]){const w=HWP[k],[x,y]=at(w%HWN,(w/HWN)|0),[X,Y]=at(k%HWN,(k/HWN)|0);ok=canCell(k,X,Y)&&(!hf0||pass(x,y,X,Y))&&(!hf||wideCell(k,X,Y))}
  if(ok)break;S.stat.hwayWall=(S.stat.hwayWall||0)+1;HWD.fill(1e9,0,HWN*HWN)}
  if(e<0)return null;const L=[];for(let k=e;k>=0&&k!==s0;k=HWP[k])L.push(at(k%HWN,(k/HWN)|0));return L.reverse()};
/* does somebody stand on the straight line from the hero to m? Looked at before it runs into him: a way round is chosen while there still is one */
S.inway=(m,rch)=>{const P=G.P,u=m.x-P.x,v=m.y-P.y,L=hyp(u,v)-rch;if(L<=.1)return false;const l=L+rch,Q=near(P.x+u*.5,P.y+v*.5,l*.5+1,PB);for(const o of Q){if(o===m||o.dead||o.pk||o.folk||o._sp.air||!stands(o))continue;const a=o.x-P.x,b=o.y-P.y,t=(a*u+b*v)/l;if(t<.05||t>L+.3)continue;const k=Math.min(t,L)/l;if(h1(o,P.x+u*k,P.y+v*k)<nh(o)*K.hf)return true}return false};
/* a monster wedged in a hole between rocks that it cannot walk out of, where no blade reaches it: it is set down on the nearest open ground, as the game does with one that stands inside a wall */
const roomy=(x0,y0)=>{const D=new Set(['0,0']),q=[[0,0]];for(let i=0;i<q.length;i++){if(q.length>=60)return true;const[a,b]=q[i];for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(a+u)+','+(b+v);if(!D.has(k)&&G.free(x0+(a+u)*.125,y0+(b+v)*.125)){D.add(k);q.push([a+u,b+v])}}}return false};
S.unwedge=m=>{const s=m._sp;if(!s||!s.in||m.act||m.ak>0||roomy(m.x,m.y))return false;for(let r=.25;r<=3;r+=.125)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=m.x+cos(a)*r,y=m.y+sin(a)*r;if(!G.free(x,y)||!clear(m,x,y,1)||!open(m,x,y)||!roomy(x,y))continue;if(s.g||s.h)free_(m);m.x=x;m.y=y;sync(m);m.path=null;ver++;S.stat.fix++;return true}return false};
/* bodies are solid: the hero pushes nobody and nobody pushes the hero. It goes round one, through a gap that is wide enough, or it has to kill its way out (owner, 2026-12-25; only skills throw).
   dt>0: a walk of its own, it may go right round. 0: thrown back or a rush, bodies stop it but for a slight turn */
/* on its own way to a monster its foot is caught on the very tip of a wall, both ways of the step shut: it steps round the tip. A walk steered by hand is left as it was */
const slip=(dx,dy,r)=>{const P=G.P,x=P.x,y=P.y,l=hyp(dx,dy),u=dx/l,v=dy/l,F=(a,b)=>G.hfree?G.hfree(a,b,1):G.free(a,b);
  for(const d of[.02,.04,.07,.11,.16,.22,.3])for(const k of ONE2){const a=x-v*k*d,b=y+u*k*d;if(!F(a,b)||!F(a+u*.03,b+v*.03)||!F(a+u*.08,b+v*.08)||!F((x+a)/2,(y+b)/2))continue;const q=Math.min(l*.8,d);G.hwalk(-v*k*q,u*k*q,r);if(hyp(P.x-x,P.y-y)>q*.5)return true;P.x=x;P.y=y}return false},ONE2=[1,-1];
/* the hero leans on those about it and gets no further, but there is a gap: it goes along them to it and out, as long as the way asked for is kept to within a quarter turn. The way is looked for among the bodies as they stand, by squares, four times a second at most. Nobody is pushed and no body is entered: every step is still one of heroGo.
   Only for a walk by hand (keys, stick). A walk to a chosen monster has its own (heroWay) */
const VN=35,VH=17,VC=.12,VA=new Uint8Array(VN*VN),VB=new Int16Array(VN*VN),VQ=new Int16Array(VN*VN);let vw=null,vb=0,vt=-9,vu=0,vv=0;
function vent(ux,uy){const P=G.P,hf=G.hfree||G.free;VA.fill(0);S.stat.vent=(S.stat.vent||0)+1;for(const o of near(P.x,P.y,3.4,PB)){if(o.dead||o.pk||o.folk||o._sp.air)continue;const q=o._sp,n=nh(o)*K.hf*hb31(o)-.6,R=(nh(o)+shp(o).c)/K.fmin/TD()+.1,i0=Math.max(0,Math.floor((o.x-R-P.x)/VC)+VH),i1=Math.min(VN-1,Math.ceil((o.x+R-P.x)/VC)+VH),j0=Math.max(0,Math.floor((o.y-R-P.y)/VC)+VH),j1=Math.min(VN-1,Math.ceil((o.y+R-P.y)/VC)+VH);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*VN+i;if(!VA[k]&&hsep(o,o.x,o.y,q.px,q.py,P.x+(i-VH)*VC,P.y+(j-VH)*VC)<n)VA[k]=1}}
  const c0=VH*VN+VH;VB.fill(-1);VB[c0]=c0;let h=0,t=0,best=-1,bv=1e9;VQ[t++]=c0;const LN=VL;LN[c0]=0;
  while(h<t){const k=VQ[h++],i=k%VN,j=(k/VN)|0,x=(i-VH)*VC,y=(j-VH)*VC,d=hyp(x,y);if(LN[k]>5.5)continue;if(d>1.75){const w=(x*ux+y*uy)/d;if(w>=0){const v=LN[k]-w*1.6;if(v<bv){bv=v;best=k}}continue}
    for(let z=0;z<8;z++){const a=i+V8[z*2],b=j+V8[z*2+1];if(a<0||b<0||a>=VN||b>=VN)continue;const q=b*VN+a;if(VB[q]>=0||VA[q]&&d>.2||VA[q]&&VA[k]&&k!==c0)continue;if(z>3&&(VA[j*VN+a]||VA[b*VN+i])&&k!==c0)continue;if(!hf(P.x+(a-VH)*VC,P.y+(b-VH)*VC,1))continue;VB[q]=k;LN[q]=LN[k]+(z>3?VC*1.414:VC);VQ[t++]=q}}
  if(best<0)return null;const L=[];for(let k=best;k!==c0;k=VB[k])L.push([P.x+(k%VN-VH)*VC,P.y+(((k/VN)|0)-VH)*VC]);return L.reverse()}
const VL=new Float32Array(VN*VN),V8=[1,0,-1,0,0,1,0,-1,1,1,1,-1,-1,1,-1,-1];
/* a finger held on the ground, or one tap on it, is a walk by hand like the stick: it finds the same gaps and keeps the same way out open. Only the walk to a chosen monster has its own way. ?r25ground=0: as before */
const GROUND=!/[?&]r25ground=0\b/.test(location.search);let gw0=0,gwt=-9;
/* a tap is not given up in the moment somebody is in the way: only when it has got no further for a second */
/* a tap is kept while bodies hold the hero up, for a second at most, and never longer than two and a half seconds without having come nearer. A wall straight ahead ends it at once, as in the game today. The limit is its own: the way out kept open (laneSet) does not lengthen it */
/* R26: while a way out is being kept open (one of the ring has fallen, or a skill is announced) the tap that asked for it is kept as well: the way used to stay open for the better part of a second after the order had gone. Two and a half seconds at most, as before. ?r26tap=0 is off */
const TAP26=!/[?&]r26tap=0\b/.test(location.search);
S.tapHeld=dt=>{const P=G.P,q=P.mv;if(!GROUND||!q||!q.own)return false;order();const d=hyp(q.x-P.x,q.y-P.y);if(d<gwd-.3){gwd=d;gws=now}if(now-gwt>.3)gw0=0;gwt=now;gw0+=dt;if((TAP26&&LNT>now||ez31>0/* the ring is giving: the order to walk there stands */)&&HQ.length&&gw0<2.5&&now-gws<=2.5)return true;if(gw0>=1||now-gws>2.5||!HQ.length)return false;
  const hf=G.hfree||G.free,u=(q.x-P.x)/(d||1),v=(q.y-P.y)/(d||1);for(const a of[0,.5,-.5]){const c=cos(a),e=sin(a);if(hf(P.x+(u*c-v*e)*.3,P.y+(u*e+v*c)*.3,1))return true}return false};
/* every order has its own notes: what the last one had found (a gap to slip through, how long it was held up) is not carried over to the next */
let ordK=null,gwd=1e9,gws=0;function order(){const q=G.P.mv,k=q?G.P.pend?-1:q.own||-2:0;if(k!==ordK){ordK=k;vw=null;vb=0;vt=-9;gw0=0;gwt=-9;gwd=1e9;gws=now}return k}
S.hero=(dx,dy,r,dt)=>{const P=G.P,L=hyp(dx,dy);const od=order();if(!(dt>0)||!K.vent||P.mv&&(od<0||!GROUND)||L<1e-9){if(L>1e-9)vw=null;return heroGo(dx,dy,r,dt)}const ux=dx/L,uy=dy/L;if(ux*vu+uy*vv<.94){vw=null;vb=0;vt=-9}vu=ux;vv=uy;
  if(vw){while(vw.length&&hyp(vw[0][0]-P.x,vw[0][1]-P.y)<.13)vw.shift();if(!vw.length||now>vt+2.5)vw=null;else{const x=P.x,y=P.y,q=vw[0],a=q[0]-x,b=q[1]-y,l=hyp(a,b);heroGo(a/l*L,b/l*L,r,dt);if(hyp(P.x-x,P.y-y)<L*.3){if((vb+=dt)>.15){vw=null;vb=.1}}else vb=0;return}}
  const x=P.x,y=P.y;heroGo(dx,dy,r,dt);if(LANE&&(LNT>now||DEATH.length||TELL))laneSet(ux,uy,(P.x-x)*ux+(P.y-y)*uy>L*.3);if((P.x-x)*ux+(P.y-y)*uy<L*.3)vb+=dt;else vb=Math.max(0,vb-dt*2);if(vb>.12&&now>vt+.25&&HQ.length&&K.vent<2/* 2: the way out alone, without looking for gaps (tests) */){vt=now;vw=vent(ux,uy);if(vw)vb=0}};
const heroGo=(dx,dy,r,dt)=>{const P=G.P,L=hyp(dx,dy);if(L<1e-9)return;if(now-hwant>.6)hwant0=now;hwant=now;ezU=dx/L;ezV=dy/L;ezL=L;about(L);if(!HQ.length){const x=P.x,y=P.y;G.hwalk(dx,dy,r);if(dt>0&&P.mv&&hyp(P.x-x,P.y-y)<L*.1)slip(dx,dy,r);return}const X=P.x,Y=P.y,n=Math.max(1,Math.ceil(L/.08)),ux=dx/L,uy=dy/L,l=L/n;
  /* 1: gone, 0: a body is in the way, -1: a wall holds it back */
  const go=(e,w)=>{const x=P.x,y=P.y,c=cos(e),q=sin(e),v=l*(w||1)*(dt>0?Math.max(.45,c):c);G.hwalk((ux*c-uy*q)*v,(ux*q+uy*c)*v,r);if(hbad(P.x,P.y,x,y)){P.x=x;P.y=y;return 0}if(hyp(P.x-x,P.y-y)<v*.35){if(e){P.x=x;P.y=y}return-1}return 1},touching=()=>{for(const o of HQ)if(hs(o)<nh(o)*K.hf+2.5)return true;return false};
  if(now<jam&&ux*jux+uy*juy<.94){jam=-9;jw=0}/* another way: it tries anew */
  for(let i=0;i<n;i++){{const k=go(0);if(k>0||k<0&&!touching())continue}const x=P.x,y=P.y,M=dt>0?now<jam?.5:1.5:S.thrown?0:.5;let done=false;const k0=hkt>now?hk1:0;let ba=9,bk=0;
    /* the smallest turn that is free, on each side; the side it is on goes first */
    for(const k of k0?[k0,-k0]:ONE){let a=0;for(let e=.25;e<=M+.01;e+=.25)if(go(e*k)>0){let lo=e-.25,hi=e;P.x=x;P.y=y;for(let z=0;z<4;z++){const w=(lo+hi)/2;if(go(w*k)>0){hi=w;P.x=x;P.y=y}else lo=w}a=hi;break}if(a&&a<ba){ba=a;bk=k}if(a&&k===k0)break}
    /* to the other side and back again in a moment: it is a pocket. It stands rather than tremble */if(bk&&k0&&bk!==k0){if(now-hks<(jw?2:.6))break;hks=now}
    if(bk){done=go(ba*bk)>0;hk1=bk;hkt=now+(jw?1.5:.45)}if(!done&&dt>0)/* as much of the step as there is room for: it leans on them, it does not stop and start */for(const w of[.5,.25,.12])if(go(0,w)>0)break;if(!done)break}
  if(!(dt>0))return;if(P.mv&&hyp(P.x-X,P.y-Y)<L*.1&&!touching()&&slip(dx,dy,r)&&hbad(P.x,P.y,X,Y)){P.x=X;P.y=Y}
  /* shut in a moment ago, and the same way still wanted: it does not go back on the step it has just made */
  {const a=P.x-X,b=P.y-Y,l=hyp(a,b);if(l>1e-4){if((now<stk+1&&now<lt+.8||l<L*.6&&now<lt+.35/* squeezed between a body and a wall it slid a hair forward and a hair back, frame by frame */)&&ux*lu+uy*lv>.9&&a*lx+b*ly<-.3*l){P.x=X;P.y=Y}else{lx=a/l;ly=b/l;lu=ux;lv=uy;lt=now}}}
  /* walked for a third of a second and is where it was: shut in. It stands and does not go to and fro between them; now and then it looks again whether a gap has opened */
  if(now-jt>.6){jt=now;jx=X;jy=Y;jl=0}jl+=L;if(now-jt>=.33){if(hyp(P.x-jx,P.y-jy)<jl*.2){stk=now;if(now>=jam){jw=Math.min(1.2,jw+.4);jam=now+jw;jux=ux;juy=uy}}else if(now>=jam)jw=0;jt=now;jx=P.x;jy=P.y;jl=0}};
let mobs0=[];
/* R20. The world holds eight thousand monsters and the engine knows only those within thirty tiles. It used to look at every one of them in every frame, twice. Now the whole list is gone through four times a second, and in between only those within WIDE tiles, those already in, bosses and summoned ones, in the order of the list, so everything comes out the same.
   Nobody beyond can come within thirty unseen: those asleep do not move, no walk covers twelve tiles in a quarter of a second, one that rises again at its home is announced (S.put), and a leap of the hero, another floor, or any change of the list itself has it gone through at once. ?r20near=0: as before */
const NEAR20=!/[?&]r20near=0\b/.test(location.search),WIDE=42,NL=[];let nl=null,nlN=-1,nlA=null,nlZ=null,nlX=1e9,nlY=1e9,nlL=null,nlT=0,nlOff=true;
function near20(mobs,dt){const P=G.P,n=mobs.length;if(!NEAR20||n<256){nl=null;return mobs}
  if(nl===mobs&&!nlOff&&(nlT-=dt)>0&&nlN===n&&nlA===mobs[0]&&nlZ===mobs[n-1]&&nlL===layer&&abs(P.x-nlX)+abs(P.y-nlY)<4)return NL;
  nl=mobs;nlOff=false;nlT=.25;nlN=n;nlA=mobs[0];nlZ=mobs[n-1];nlL=layer;nlX=P.x;nlY=P.y;NL.length=0;S.stat.near20=(S.stat.near20||0)+1;
  for(let i=0;i<n;i++){const m=mobs[i];if(m.tmp||m.t.boss||m._sp&&m._sp.in||abs(m.x-nlX)+abs(m.y-nlY)<=WIDE)NL.push(m)}return NL}
// Place a simultaneous group together before the first visible frame.
// Only translate new actors on valid ground. The usual spot check still
// handles every residual overlap, teleport, summon or invalid tile.
function settle54(P){
 const cohort=[];
 for(const m of NEWS){
  if(!m._sp.activeEntry54||m._sp.air||m.t.guard||m.t.boss||m.tmp||m.pk)continue;
  const d=hyp(m.x-P.x,m.y-P.y);
  if(d<.3||d>4||!G.free(m.x,m.y)||trunk(m.x,m.y)||!G.los(m.x,m.y,P.x,P.y))continue;
  const s=m._sp;vec(m,P.x-m.x,P.y-m.y);s.px=VX;s.py=VY;
  cohort.push({m,x:m.x,y:m.y});if(cohort.length===32)break
 }
 if(cohort.length<2)return;
 for(let pass=0;pass<18;pass++){
  let changed=false;
  for(let i=cohort.length-1;i>=0;i--){const row=cohort[i];
   const m=row.m,s=m._sp;
   let u=0,v=0;
   const push=(x,y,g)=>{
    if(g<=0)return;
    const a=m.x-x,b=m.y-y,d=hyp((a-b)*G.HW,(a+b)*G.HH*K.yk);
    if(d>.01){u+=a*g/d;v+=b*g/d}
   };
   push(P.x,P.y,(nh(m)*1.01-hs(m))*1.15);
   for(const o of near(m.x,m.y,NR(m),NQ)){
    if(o===m||o._sp.air)continue;
    push(o.x,o.y,(need(m,o)*(K.wf+.007)-S.sep(m,o))*.88)
   }
   const rx=m.x-P.x,ry=m.y-P.y,rad=(u*rx+v*ry)/(rx*rx+ry*ry+.001);
   if(pass<12&&rad>0&&hs(m)>=nh(m)){u-=rx*rad*.87;v-=ry*rad*.87}
   const d=hyp(u,v);if(d<.001)continue;
   const f=Math.min(1,.16/d),x=m.x+u*f,y=m.y+v*f;
   if(hyp(x-row.x,y-row.y)>.8||!G.free(x,y)||trunk(x,y)||!G.los(x,y,row.x,row.y)||!G.los(x,y,P.x,P.y))continue;
   m.x=x;m.y=y;vec(m,P.x-x,P.y-y);s.px=VX;s.py=VY;sync(m);s.rx=x;s.ry=y;changed=true
  }
  if(!changed)break
 }
}
const NEWS=[],WAS=[],ROSTER14=[];const SCAN14=/[?&]r14scan=1\b/.test(location.search);let gen=0;let cold=false;/* switched on while the game runs: they are in sight already */
S.begin=(all,dt)=>{mobs0=all;now+=dt;DT=dt;WF=HV[2]>.12?K.wr:K.wf;const P=G.P;TG=G.target();const l=G.layer(),jump=l!==layer||hyp(P.x-HV[0],P.y-HV[1])>4;NEWS.length=0;for(let i=DEATH.length-1;i>=0;i--){const q=DEATH[i];if(q[2]<now||q[3]!==l||hyp(P.x-q[4],P.y-q[5])>=K.shift)DEATH.splice(i,1)}if(l!==layer){layer=l;DEATH.length=0;FULL.clear();FZ.clear();TER.clear();FT2.clear();EDG.clear();ftT=0;fcur=-1;FO[0].lay=FO[1].lay=-1;/* other ground: a map half made of the last one is thrown away */ver++}if((terT+=dt)>5){terT=0;TER.clear()}
  const mobs=near20(all,dt);WAS.length=0;for(const m of ALL)WAS.push(m);gen++;const scan=SCAN14&&mobs.length>=128,roster=scan?ROSTER14:mobs;if(scan){roster.length=0;for(const m of mobs){const s=m._sp;if(s)s.gen=gen;if(s&&s.in||!(m.pk||m.dead||m.lay!=null&&m.lay!==layer||abs(m.x-P.x)+abs(m.y-P.y)>30))roster.push(m)}}else for(const m of mobs)if(m._sp)m._sp.gen=gen;
  /* taken out of the game's list since (a summon that fades, a floor cleared): what it held goes back at once, and nothing it asked for is looked into any more */
  for(const m of WAS){const s=m._sp;if(s.gen!==gen&&s.in){s.in=0;wipe(m);s.on=0;s.air=false;s.fall=null}}
  for(const k of USED)HS[k].length=0;USED.length=0;ALL.length=0;MV.length=0;TURN.length=AIR.length=0;BIG=8;
  engaged42=0;
  for(const m of roster){const s=m._sp;if(m.pk||m.dead||m.lay!=null&&m.lay!==layer/* on another floor at the same spot of the map */||abs(m.x-P.x)+abs(m.y-P.y)>30){if(s&&s.in){s.in=0;wipe(m);s.on=0;s.air=false;if(s.fall){s.fall=null;m.jz=0}s.bt=0;if(m.dead){s.life++;s.born=1}}continue}
    const q=s||st(m),fl=!!(m.act&&m.act.k==='leap'&&m.act.t>=m.act.wind);if(q.air&&!fl&&!q.fall&&q.la&&!q.la.down)q.fall=[m.x,m.y,q.jz];/* broken off up there */q.air=fl||!!q.fall;q.jz=fl?m.jz||0:0;if(!fl)q.la=null;if(!q.in){q.in=1;q.rx=m.x;q.ry=m.y;side0(m);q.new=1;q.activeEntry54=!s&&!jump&&!q.born&&m.st==="chase"&&m.aggro;ver++;if(!cold&&!q.air&&!m.t.boss&&!m.t.guard&&(jump||!s||s.born||!(G.seen&&G.seen(m))))NEWS.push(m);q.born=0}if(shp(m).c){BIG=Math.max(BIG,shp(m).r+shp(m).c);if(!q.air&&(q.new||(q.on?q.h:m.st==='chase'||m.x!==q.rx||m.y!==q.ry)))TURN.push(m)}else{q.new=0;BIG=Math.max(BIG,shp(m).r)}ALL.push(m);if(!q.air)add(m);else AIR.push(m);
    if(m.st!=='chase'||m.t.boss||m.t.guard){if(q.on){wipe(m);q.on=0}else if(q.g&&!q.air)q.g=null;/* it has landed */continue}
    engaged42++;
    if(q.on){if(!q.air&&(m.x!==q.rx||m.y!==q.ry)){if(m.act&&!q.fc)forced(m,m.act.k);q.fc=2;wipe(m)}MV.push(m)}}
  if(scan)roster.length=0;folk();S.seeks();if(S.flow===undefined)S.flow=!FLOW31&&window.flow24&&!/[?&]r24flow=0\b/.test(location.search)?window.flow24(S,G):null;if(S.flow&&S.flow.step)S.flow.step(ALL,dt,now,layer);
  /* the game's map puts some monsters down on one another (their homes are drawn by lot). Before the hero sees them, out of sight or while a stairway or a leap across the map still hides them, each gets ground of its own. Once in sight nobody is ever set anywhere: they walk */
  if(jump)for(const m of ALL)if(hs(m)<nh(m)*K.hf&&!m._sp.air&&!NEWS.includes(m))NEWS.push(m);/* the hero has just come down there by a stairway or a scroll */
  if(!jump&&NEWS.length>=2&&S.combat42())settle54(P);
  for(const m of NEWS)if(hs(m)<nh(m)||touch(m,m.x,m.y)){const b=spot(m,m.x,m.y,5,m.x,m.y);if(b){m.x=b[0];m.y=b[1];/* the place was found free for a body that faces the hero: so it lies from the first moment, and not still askew across its neighbour */vec(m,P.x-m.x,P.y-m.y);m._sp.px=VX;m._sp.py=VY;sync(m);m._sp.rx=m.x;m._sp.ry=m.y;S.stat.apart=(S.stat.apart||0)+1}}cold=false;
  for(let i=RQ.length-1;i>=0;i--)if(!RQ[i]._sp.on||RQ[i].dead||RQ[i]._sp.gen!==gen&&!RQ[i]._sp.in){RQ[i]._sp.ask=0;RQ.splice(i,1)}
  /* every long body that does not walk turns here: after the hero, or the way it went when it only roams */
  for(const m of TURN){const s=m._sp,rx=m.x-s.rx,ry=m.y-s.ry;if(s.new){s.new=0;fit(m)}if(s.on||m.st==='chase'&&!m.t.boss)toHero(m);else if(rx||ry){swing(m,rx,ry);s.hd=Math.atan2(ry,rx)}}
  for(const m of AIR){const a=m.act;if(!m._sp.fall&&a&&a.lx!=null&&a.t+dt>=a.wind+a.air-1e-9&&!settled(m,a.lx,a.ly))aloft(m,a)/* the next step would set it down on somebody */}
  for(const m of AIR)if(m._sp.fall){if(!m._sp.g)reserve(m,m.x,m.y,1,true);fall(m,dt)}
  /* a boss draws breath for a rush: whoever stands in the lane that is marked on the ground walks out of it */
  for(const m of ALL){const a=m.act;if(m.t.boss&&a&&a.k==='charge'&&a.t<a.wind&&!(a.lg&&a.t<a.wind-.6)/* the aim still moves: nobody knows the lane yet */)for(const o of near(m.x+a.dx*a.len/2,m.y+a.dy*a.len/2,a.len/2+NR(m),PB))if(o!==m&&inLane(o,m,a.dx,a.dy,a.len+.3,1.2))room4(o,m,a.dx,a.dy,Math.max(1.8,G.speed(o)*1.4)*dt,0)}
  field(dt);if(FLOW31){if(fill5)send5();return}if(ORDER28&&S.mode==='e12')p2order();yieldVacancy();work(dt);opengap();closeup()};
const beginBase11=S.begin;S.begin=(mobs,dt)=>{const tile=G.terrainStable&&mobs.length>=12&&G.tileScope;if(tile)tile(true);try{if(!R11MEMO||!G.terrainStable||mobs.length<12)return beginBase11(mobs,dt);begin11();try{return beginBase11(mobs,dt)}finally{end11()}}finally{if(tile)tile(false)}};
/* it comes onto the map between others: the side on which it touches nobody, if its picture's own does */
function fit(m){const s=m._sp,Q=near(m.x,m.y,NR(m),NQ),w=(x,y)=>{let b=9;for(const o of Q)if(o!==m){const q=o._sp;b=Math.min(b,sep(m.x,m.y,x,y,o.x,o.y,q.px,q.py)/need(m,o))}return b};let b=w(s.px,s.py);if(b>=1)return;const c=shp(m).c,a0=Math.atan2(s.py,s.px);for(let i=1;i<8;i++){const a=a0+i*Math.PI/8,x=cos(a)*c,y=sin(a)*c,e=w(x,y);if(e>b+.01){b=e;s.px=x;s.py=y}}}
/* the way a long body really lies, for its picture: the two never differ. null: a round one, the game's own rule */
const want=m=>{const s=m._sp,w=Math.atan2(G.P.y-m.y,G.P.x-m.x);if(!shp(m).c)return s.on?s.mvd&&!s.sh&&!(m.ak>0)?s.hd:w:m._afa??null;return side(m,s.on&&(!s.mvd||s.sh)||m.st==='chase'&&!s.on?w:s.mvd?s.hd:m._afa??s.hd)};
/* The picture has eight sides. It goes over to the next only when that is clearly meant: ten degrees past the edge, or for a while, and back to the one before still later. The walk itself is not touched */
S.look=m=>{const s=m._sp;if(!s||!s.in)return null;const w=want(m);if(w==null)return null;const k=G.dir(w);if(s.dk<0||m.dead||now-s.dl>.5){s.dk=k;s.df=w;s.dg=0;s.dl=now;return w}s.dl=now;if(k===s.dk){s.df=w;s.dg=0;return w}
  if(!s.dg){s.dg=now||1e-6}if(s.dw!==k){s.dw=k;s.ds=now}const eg=shp(m).c?.09:.17/* a long body's picture may lie five degrees beside it, no more: what is seen must not touch where nobody touches */,edge=G.dir(w+eg)===s.dk||G.dir(w-eg)===s.dk,a=now-s.ds,b=now-s.dg;
  const back=abs(turn(s.df,w))>1.7;if(shp(m).c){/* head and tail change places a moment later, the line they lie on goes with the body all the same */if(!back)s.bf=0;else{if(!s.bf)s.bf=now||1e-6;if(!(m.ak>0)&&now-s.bf<(now-s.dc<.3?.12:.05)){const z=w+Math.PI;s.dk=G.dir(z);s.df=z;s.dg=0;return z}s.bf=0;s.dg=0;s.dc=now;s.dp=s.dk;s.dk=k;s.df=w;return w}}/* a long body comes round by itself step by step (swing): its picture goes with it at once */if(shp(m).c&&!back&&!edge||m.ak>0&&abs(turn(s.df,w))>.9/* nobody strikes with its back to the hero */||(back?a>=(now-s.dc<.3?.12:.05):k===s.dp&&now-s.dc<.7?a>=.3:edge?a>=.35:m.ak>.8?true:a>=.07)||b>=.45){s.dp=s.dk;s.dc=now;s.dk=k;s.df=w;s.dg=0;return w}if(shp(m).c&&!back)for(const e of[.05,-.05,.1,-.1])if(G.dir(w+e)===s.dk)return s.df=w+e;return s.df};const TURN=[];
let hvs=0;/* the hero's pace of the last moments */S.end=dt=>{const P=G.P,vx=P.x-HV[0],vy=P.y-HV[1],v=hyp(vx,vy);HV[0]=P.x;HV[1]=P.y;if(v>1e-4&&v<1){HV[3]=vx/v;HV[4]=vy/v}hvs+=((v<1?v/dt:0)-hvs)*Math.min(1,dt*15);HV[2]=v/dt>.8&&v<1&&!P.pend?HV[2]+dt:0;if(HV[2]>.12)run31t=now;ease31(dt);
  for(const m of nl===mobs0&&nlN===mobs0.length&&nlZ===mobs0[nlN-1]?NL:mobs0)if(m.tmp&&!m.dead&&!(m._sp&&m._sp.in)&&abs(m.x-P.x)+abs(m.y-P.y)<=30&&(m.lay==null||m.lay===layer))enter(m);
  for(const m of AIR){const s=m._sp;if(m.act||m.dead||!s.air||!s.la||s.fall)continue;if(s.la.down){/* the game has now written the final landing coordinates */
    if(settled(m,m.x,m.y)){free_(m);vec(m,P.x-m.x,P.y-m.y);s.px=VX;s.py=VY;m.jz=0;groundNow(m)}
    else{s.fall=[m.x,m.y,Math.max(3,s.jz)];m.jz=Math.max(3,s.jz)}/* a new body entered after land(), stay up and find ground */
  }else m.jz=Math.max(3,s.jz)}/* its leap was broken off in this very moment: it is still up there, also in the picture that is drawn now */
  for(const m of ALL){const s=m._sp;if(s.mvd&&s.on){const e=cos(s.hd)-sin(s.hd);if(abs(e)>.1)m.face=e>=0?1:-1}s.rx=m.x;s.ry=m.y}if(S.frame)S.frame(mobs0,dt)/* ?spacedbg=1 */};
/* off again: no trace is left */
S.dbg={ez:()=>ez31,next:v=>{NEXT=v},lane:()=>[LNT>now,LU,LV],laneAt:(m)=>laneAt(m,m.x,m.y),now:()=>now,ask,round1,trail,sees,line,ahead,fields:()=>({f:FO[fi],A:FD[fi],FN,CS,fcur,fleft}),touch,wrong,inLane,room4,place,way,clear,open,lim,straight,raster,full1,swing,reserve,vacant,spot,off,free_,need};
/* switching while the game runs. Off: every trace is taken away, and what was there before (off, or crowd.js) goes on from where the monsters stand */

/* 시제품 (?r28order=1): P2 의 대기 순서. 비켜 줄 몬스터의 뒷공간을 먼저 본다. 뒤가 막혔으면 옆으로, 옆도 막혔으면 부르지 않는다. 비키라고 했는데 못 움직인 몬스터는 8초 동안 다시 부르지 않는다 */
const ORDER28=/[?&]r28order=1\b/.test(location.search),SMALL28=40;let odT=0,odJ=null,odX=1e9,odY=1e9;
const p2free=m=>{const s=m._sp;return !!s&& !m.dead&&!m.pk&&!m.t.boss&&!m.t.guard&&!m.t.ranged&&!m.act&&!(m.ak>0)&&!s.air&&!s.fall&&s.on&&!s.assist&&!(s.bk>now)&&!(s.yu>now)&&!s.gw};
function p2blockers(m,x,y,max){const P=G.P,D=hyp(x-m.x,y-m.y),N=Math.max(1,Math.ceil(D/.2)),B=[];UN+=10;
  for(let k=1;k<=N;k++){const X=m.x+(x-m.x)*k/N,Y=m.y+(y-m.y)*k/N;if(!G.free(X,Y)||trunk(X,Y)||hsep(m,X,Y,0,0,P.x,P.y)<nh(m)*K.hf)return null;
    vec(m,P.x-X,P.y-Y);const px=VX,py=VY;for(const o of near(X,Y,NR(m),NB)){if(o===m||B.includes(o))continue;const q=o._sp;if(sep(X,Y,px,py,o.x,o.y,q.px,q.py)>=need(m,o)*(k===N?1:K.wf))continue;
      if(q.h!==2||!p2free(o)||B.length>=max)return null;B.push(o)}}
  return B}
function room28(B,m,x,y,go){const P=G.P;for(const o of B){const q=o._sp;if(q.o28t&&now-q.o28t>.9){if(hyp(o.x-q.o28x,o.y-q.o28y)<.15)q.o28n=q.o28t+8;q.o28t=0}if(q.o28n>now)return false;
  const u=o.x-(x+m.x)*.5,v=o.y-(y+m.y)*.5,a=o.x-P.x,b=o.y-P.y,e=hyp(u,v)||1,f=hyp(a,b)||1,A=Math.atan2(v/e+b/f*.8,u/e+a/f*.8);let hit=null;
  for(const d of[0,.5,-.5,1,-1,1.5,-1.5]){const X=cos(A+d),Y=sin(A+d);let ok=true;for(const r of[.2,.45])if(ok){const gx=o.x+X*r,gy=o.y+Y*r;if(!G.free(gx,gy)||trunk(gx,gy)||hsep(o,gx,gy,0,0,P.x,P.y)<nh(o)*K.hf){ok=false;break}UN+=3;
      vec(o,P.x-gx,P.y-gy);const px=VX,py=VY;for(const w of near(gx,gy,NR(o),NQ))if(w!==o&&w!==m&&!B.includes(w)){const z=w._sp;const n=sep(gx,gy,px,py,w.x,w.y,z.px,z.py);if(n<need(o,w)*K.wf&&n<S.sep(o,w)-1e-6){ok=false;break}}}
    if(ok){hit=[X,Y];break}}
  if(!hit)return false;q.o28=hit}
  if(go)for(const o of B){const q=o._sp;leave(o);q.bk=now+.7+q.cr*.2;q.gb=now+1.2;q.bx=q.o28[0];q.by=q.o28[1];q.fu=now+4;q.jr=0;q.o28t=now;q.o28x=o.x;q.o28y=o.y}return true}
/* a blow is announced on the ground (told), or a boss draws breath: nobody is sent about behind the front until it is over */
const calm28=()=>{if(told()>0)return false;for(const m of ALL)if(m.t.boss&&!m.dead&&m.act&&m.act.t<(m.act.wind||0))return false;return true};
/* in a passage there is no beside: the order gained nothing there and sent them against the walls. There everybody waits as before */
const strait28=()=>{const P=G.P;for(let i=0;i<4;i++){const a=i*Math.PI/4;if(across28(P.x,P.y,cos(a),sin(a))<=3.2)return true}return false};
function p2order(){const P=G.P;if(HV[2]>0||!calm28()||strait28()||P.dead||now-hwant<.5||hyp(P.x-odX,P.y-odY)>.1){odX=P.x;odY=P.y;odT=now+.6;odJ=null;return}
  if(odJ){const j=odJ,m=j.m,s=m._sp;if(!s||now>j.t||!p2free(m)||s.h===1||s.g&&s.k===1){odJ=null;return}if(s.h===2&&!j.go){if(open(m,j.x,j.y)&&way(m,[j.x,j.y])){go2(m,[j.x,j.y],2);j.go=1;if(s.g)S.stat.p2heir=(S.stat.p2heir||0)+1;else odJ=null}}else if(s.h===2)odJ=null;return}
  if(now<odT)return;odT=now+.5;let big=false;const F=[],W=[];for(const m of MV){if(m.dead||m.t.ranged||m.t.boss)continue;const s=m._sp,f=foot(m);if(f>=LARGE&&s.h===2)big=true;if(f<SMALL28){if(s.h===1)F.push(m);else if(s.h===2&&!s.g&&p2free(m))W.push(m)}}
  if(!big||!F.length||!W.length)return;const heir=new Set();const bare=[];for(const f of F){let b=null,bd=1.35;for(const w of W){const d=hyp(w.x-f.x,w.y-f.y);if(!heir.has(w)&&d<bd){bd=d;b=w}}if(b)heir.add(b);else bare.push(f)}
  let best=null,bc=1e9;UN=0;for(const f of bare){const C=W.filter(w=>!heir.has(w)&&hyp(w.x-f.x,w.y-f.y)<4.5).sort((a,b)=>hyp(a.x-f.x,a.y-f.y)-hyp(b.x-f.x,b.y-f.y)).slice(0,3),a0=Math.atan2(f.y-P.y,f.x-P.x),r0=cdist(f);
    for(const m of C)for(const e of[0,.3,-.3,.55,-.55])for(const t of[.55,.85,1.1]){const x=P.x+cos(a0+e)*(r0+t),y=P.y+sin(a0+e)*(r0+t);const d=hyp(x-f.x,y-f.y);if(d>1.25||hyp(x-m.x,y-m.y)<.3)continue;const D=hyp(x-m.x,y-m.y);if(D+d*.8>=bc)continue;if(UN>K.work*.4)break;const B=p2blockers(m,x,y,2);if(!B||B.length&&!room28(B,m,x,y))continue;const c=D+d*.8+B.length*.7;if(c<bc){bc=c;best=[m,x,y,B]}}}
  bud-=UN;S.stat.work=(S.stat.work||0)+UN;if(!best)return;const[m,x,y,B]=best;room28(B,m,x,y,1);odJ={m,x,y,t:now+2.2,go:0};odT=now+.8;S.stat.p2order=(S.stat.p2order||0)+1}
S.set=mode=>{odJ=null;odT=0;odX=odY=1e9;nlOff=true;rvX=1e9;rvN=0;GJ=null;FM12.clear();for(const r of RS){r.body.clear();r.ver=-1;r.ready=false}yieldJob=null;QZ=null;LNT=-9;strT=0;hwant=-9;qzT=0;jt=jam=stk=lt=hks=-9;jw=hkt=hk1=0;/* the clock may start again */FULL.clear();FT2.clear();EDG.clear();fcur=-1;FO[0].lay=FO[1].lay=-1;FZ.clear();for(const f of FLD)f.ver=-1;run31t=-9;ez31=0;ezP=1;const on=S.on;cold=!on&&!!mode;if(!on&&mode)was=C.on;S.on=!!mode;if(mode){S.mode=nm(mode);C.on=true}else if(on)C.on=was;/* one in the air flies on to its mark from where it is */for(const m of mobs0){const a=m.act;if(a&&a.lx!=null){const u=(a.t-a.wind)/a.air;if(u>0&&u<.98){a.sx=(m.x-a.tx*u)/(1-u);a.sy=(m.y-a.ty*u)/(1-u)}else{a.sx=m.x;a.sy=m.y;a.tx=u>=.98?m.x:a.tx;a.ty=u>=.98?m.y:a.ty}delete a.lx;delete a.ly}if(m._sp&&m._sp.fall)m.jz=0;delete m._sp}for(const m of ALL)delete m._sp;DEATH.length=LEFT.length=ALL.length=MV.length=RQ.length=FOLK.length=0;folkN=0;for(const k of USED)HS[k].length=0;USED.length=0;AIR.length=TURN.length=0;ver++;now=0;tok=bud=0;HV[2]=0;fcur=-1;fleft=0;FO[0].at=FO[1].at=-9;FO[0].lay=FO[1].lay=-1};
/* R20, only with ?r20warm=1 (a separate experiment, off by default). The first fight after loading is slow because the browser meets the busy loops for the first time; from the second fight on nothing is above 50 ms at a fourth of the speed. So, once, while the page still loads, a short fight is played out in memory: monsters and a hero made up for it, no picture, no sound, no chance, no save. Of the game it only asks about the ground (free, los, stop, bodyR ...), which changes nothing. A second engine of its own (R19) does not help: the browser learns for the functions that ran, and those are another set. Afterwards everything is put back as it was before the first frame. S.warm20: {steps, ms} */
if(S.on&&(window.SPACE_WARM?!/[?&]r20warm=0\b/.test(location.search):/[?&]r20warm=1\b/.test(location.search))){const init=S.init;S.init=g=>{init(g);S.init=init;const t0=performance.now(),T={steps:0,ms:0},was0=was,con=C.on,P={x:g.P.x,y:g.P.y},free=(x,y)=>g.free(x,y),KIND=['orc','gwolf','scorp','ogre','orca'],H=[48,40,34,76,50],move=(m,x,y)=>{if(free(m.x+x,m.y))m.x+=x;if(free(m.x,m.y+y))m.y+=y};
  try{G={...g,P,free,move,hwalk:(x,y)=>move(P,x,y),chase:()=>0,target:()=>null,layer:()=>0,folk:()=>[],seen:()=>true,ZM:()=>1,speed:m=>m.t.spd};
    for(let r=0;r<5;r++){S.set(S.mode);const L=Array.from({length:20},(_,i)=>{const a=i*2.4+r,d=2.5+i*.15,x=P.x+cos(a)*d,y=P.y+sin(a)*d,k=(i+r)%5;return{type:KIND[k],x,y,hx:x,hy:y,ph:i,t:{spd:1.8,hp:9,cd:1.4,h:H[k],ranged:k===4?5:0},hp:9,st:'chase',cd:.5,ak:0,am:0,face:1,lay:0,dead:false}}),dt=1/60;
      for(let f=0;f<(r<4?10:60);f++){S.begin(L,dt);if(f>40)S.hero(cos(f)*.04,sin(f)*.04,.26,dt);for(const m of L){m.cd-=dt;m.ak=Math.max(0,m.ak-dt/.5);if(S.go(m,dt,hyp(m.x-P.x,m.y-P.y))===0&&m.cd<=0){m.cd=1.4;m.ak=1}}S.end(dt);T.steps++}}
  }catch(e){T.error=String(e&&e.stack||e)}
  mobs0=[];S.set(S.mode);gpX=gpY=1e9;gpN=0;gpS=gpT=frN=frT=0;G=g;was=was0;C.on=con;TG=layer=null;ver=vac=1;ids=rel=gen=folkN=folkT=0;BIG=20;DT=1/60;WF=K.wf;cold=false;terT=ftT=fneed=fi=fids=0;W1=null;hwant0=-9;HV[0]=HV[1]=HV[2]=HV[4]=0;HV[3]=1;VACP[0]=VACP[1]=0;SHUT.length=NEWS.length=WAS.length=0;MO.clear();FQ.clear();FT.clear();S.reset();nl=null;nlOff=true;T.ms=performance.now()-t0;S.warm20=T}}
})();
