/* 손맛 온라인 · 넓힌 솔빛 마을 (SOLBIG): 마을 반지름 10.5 → 21칸, 상점 4곳(건물, 문, 실내, 막힘)을 1.5배로.
   끄기 ?soltown=0 (예전 마을, 기억하지 않음).
   apply()는 몬스터를 모두 놓은 뒤에 불립니다: 지도와 몬스터 자리를 예전대로 다 만든 다음 마을 칸만 새 배치로 바꾸므로 다른 곳의 몬스터 자리와 수는 그대로이고,
   새 울타리 안이나 바로 밖에 있게 된 몇 마리만 가까운 바깥 풀밭으로 옮깁니다. 상점의 물건과 값, 저장, 전투는 건드리지 않습니다.
   좌표는 모닥불 칸(C,C)에서 잰 칸 수입니다. */
window.SOLBIG=(()=>{'use strict';
if(/[?&]soltown=0\b/.test(location.search))return null;
const R=21,Z=1.5,IM={};let E=null;
/* 상점: [종류, i, j, 한 변 칸 수, 지금까지의 배율]. 배율 1.4는 뒤로 한 칸 커져 있던 상점, 1은 커지지 못했던 현자의 집 */
const SHOPS=[['smith',-13,-6,5,1.4],['potion',-4,-13,5,1.4],['armor',-14,7,5,1.4],['sage',13,-7,4,1]];
/* 사람 크기 상점 (끄기 ?lowshop=0 = 607의 통째로 1.5배 키운 상점): 넓이만 넓히고 문, 창, 벽, 지붕은 캐릭터 키 기준으로 낮춤.
   네 곳 모두 문 50px, 벽 64px, 용마루 98px (캐릭터 약 44px). w: 문이 있는 벽의 길이, d: 깊이(칸), off: 문이 벽 가운데에서 앞 모서리 반대쪽으로 떨어진 칸 */
const LOWON=!/[?&]lowshop=0\b/.test(location.search),LOW={smith:{w:5.25,d:3.75,off:.6},armor:{w:5.25,d:3.75,off:.6},potion:{w:5.25,d:3.75,off:.6},sage:{w:3.75,d:3.25,off:.35}};
/* 살림집: 원래 있던 그림을 그대로 씀. [그림, i, j, 폭 px] */
const HOUSES=[['house1',15,5,182],['house2',-3,16,195]],COTTAGE=[5,15];
/* 길: 지나는 점들과 반폭 */
const ROADS=[
  [[[-2.5,5],[-4.5,10.5],[-9,14.8],[-15,15.5],[-18.5,16],[-22.5,14],[-25,12.3]],1.45],/* 남서문: 던전 길 */
  [[[4,4],[7.5,10.5],[12,15],[16,16],[21,15.6]],1.45],/* 남동문: 항구 길 */
  [[[3,-5],[5,-10],[5.6,-15],[5,-21],[3,-26]],1],/* 북쪽 뒷문: 호숫가 샛길 */
  [[[5.5,1],[13,1.6],[21,1.5],[27,2.5]],1.2],/* 동문: 이끼 들판 */
  [[[-7.6,-4],[-4.5,-3]],.95],[[[-1.9,-8],[-1,-5]],.95],[[[-9,9.6],[-5.5,8.6],[-3.5,6.5]],.95],[[[14.6,-3],[14,1.5]],.95]];/* 가게 문 앞 */
const LAMPS=[[-5,-5],[4,-5],[-5,4],[5,2],[-7,6],[3,-13],[11,-3],[11,4],[9,14],[-12,16],[-7,10],[3,-19],[8,-19],[19,-1],[19,4],[5,14]],
 TREES=[[-18,-7],[-15,-11],[-10,-16],[9,-18],[11,-14],[16,-12],[19,-5],[-19,1],[-7,17],[18,11],[10,-9],[10,8],[-17,5]],
 BUSH=[[-16,-8],[-11,-14],[9,-15],[14,-13],[18,-7],[-18,-3],[19,8],[3,19],[-19,5],[8,-14],[17,12]],THINGS=[[8,5,11],[8,-2,17],[9,-2,12],[13,8,17],[14,9,12]];
/* 매끄러운 길 (Catmull-Rom) */
function curve(P){const o=[];for(let k=0;k<P.length-1;k++){const a=P[k-1]||P[k],b=P[k],c=P[k+1],d=P[k+2]||c,n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*4);
  for(let m=0;m<=n;m++){const t=m/n,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t);o.push([f(0),f(1)])}}return o}
function apply(e){E=e;const{T,O,N,C,id,hash,noise,STONE,DIRT,GR,WATER,SAND,BLD,bldAt,NPCS,BACKGATE,mobs}=e,q0=(a,b)=>id(C+a,C+b);
  /* 예전 상점과 뒷문 표시 치우기 */
  for(let k=BLD.length-1;k>=0;k--){const b=BLD[k];if(Math.hypot(b.i-C,b.j-C)>12)continue;BLD.splice(k,1);delete bldAt[id(b.i+2,b.j+2)]}BACKGATE.clear();
  /* 땅 고르기: 새 울타리 안과 바로 바깥 두 칸을 풀밭으로. 그 바깥의 호수는 그대로 두어 마을이 물가에 안김 */
  for(let b=-26;b<=26;b++)for(let a=-26;a<=26;a++){const d=Math.hypot(a+.5,b+.5),q=q0(a,b);if(d>=23+(noise((a+C)/3,(b+C)/3,613)-.5)*2)continue;
    T[q]=d<6.6?STONE:GR;O[q]=0;if(d>7&&d<R-.5){const h=hash(a+91,b+17);O[q]=h<.05?6:h<.075?13:0}else if(d>R+1&&hash(a+9,b+4)<.12)O[q]=13}
  const lay=(x,y,w,back)=>{for(let j=Math.floor(y-w-1);j<=y+w+1;j++)for(let i=Math.floor(x-w-1);i<=x+w+1;i++){const d=Math.hypot(i+.5-x,j+.5-y),q=q0(i,j);if(d<w){if(T[q]!=STONE)T[q]=DIRT;O[q]=0;if(back)BACKGATE.add(q)}else if(d<w+1&&(T[q]==WATER||T[q]==SAND)){T[q]=GR;O[q]=0}}};
  ROADS.forEach(([P,w],k)=>{for(const[x,y]of curve(P))lay(x+.5,y+.5,w,k==2)});
  for(let b=-23;b<=23;b++)for(let a=-23;a<=23;a++){const d=Math.hypot(a+.5,b+.5),q=q0(a,b);if(d>=R&&d<R+1&&T[q]!=DIRT)O[q]=8}
  /* 땅을 고르고 남은 물웅덩이와 모래 조각(16칸 미만)은 풀밭으로 */
  const seen=new Set(),wet=q=>T[q]==WATER||T[q]==SAND;for(let b=-29;b<=29;b++)for(let a=-29;a<=29;a++){const s=q0(a,b);if(!wet(s)||seen.has(s))continue;const L=[s];seen.add(s);for(let k=0;k<L.length&&L.length<400;k++)for(const d of[1,-1,N,-N]){const n=L[k]+d;if(!seen.has(n)&&wet(n)){seen.add(n);L.push(n)}}
    if(L.length<16)for(const q of L){T[q]=GR;if(O[q]==14)O[q]=0}}
  /* 상점과 살림집 */
  const block=(i,j,n,m)=>{for(let y=j-m;y<j+n;y++)for(let x=i-m;x<i+n;x++){const q=q0(x,y);O[q]=10;T[q]=GR}},
   put=(o,n)=>{BLD.push(o);const q=id(o.i+n-1,o.j+n-1);O[q]=9;bldAt[q]=o;return o};
  for(const[k,i,j,n,k0]of SHOPS){const L=LOWON&&LOW[k],Rt=k=='smith'||k=='armor';
    if(L){const a=Math.ceil(L.d+.25),b=Math.ceil(L.w+.25),bw=Rt?a:b,bh=Rt?b:a;for(let y=j+n-bh;y<j+n;y++)for(let x=i+n-bw;x<i+n;x++){const q=q0(x,y);O[q]=10;T[q]=GR}}else block(i,j,n,n==5?1:0);
    const s=put({i:C+i,j:C+j,kind:k,n,k0,z:Z,low:L||null},n),x1=s.i+n-.25,y1=s.j+n-.25,h=L?L.w/2+L.off:1.25*k0*Z;
    s.door=Rt?{x:x1+.75,y:y1-h,ox:1,oy:0}:{x:x1-h,y:y1+.75,ox:0,oy:1};
const kd={smith:'weapon',sage:'skill'}[k]||k,p=NPCS.find(p=>p.kind==kd&&Math.hypot(p.x-C,p.y-C)<10);p.x=s.door.x;p.y=s.door.y}
  for(const[a,i,j]of HOUSES)block(i,j,3,0);block(COTTAGE[0],COTTAGE[1],3,0);put({i:C+COTTAGE[0],j:C+COTTAGE[1],kind:'house'},3);
  /* 소품: 길과 돌바닥을 비켜 놓음 */
  O[q0(0,0)]=4;const set=(a,b,o,pave)=>{const q=q0(a,b);if((T[q]==GR||pave&&T[q]==STONE)&&(!O[q]||O[q]==6||O[q]==13))O[q]=o};
  for(const[a,b]of LAMPS)set(a,b,7,1);for(const[a,b]of TREES)set(a,b,1);for(const[a,b]of BUSH)set(a,b,5);for(const[a,b,o]of THINGS)set(a,b,o);
  {const s=NPCS.find(p=>p.kind=='store'&&Math.hypot(p.x-C,p.y-C)<10);if(s){s.x=C+2.6;s.y=C+7.2;O[q0(2,7)]=0}}
  for(const h of['house1','house2']){const m=new Image();m.src=(window.RELIEF?RELIEF.src('art/town/'+h):'art/town/'+h)+'.webp?v=1';IM[h]=m}
  /* 새 울타리 안이나 문 바로 앞에 있게 된 몬스터만 바깥으로 */
  e.done(R);let n=0;for(const m of mobs){if(m.lay)continue;const x=m.hx-C,y=m.hy-C,d=Math.hypot(x,y);if(d>25)continue;const a0=Math.atan2(y,x);let ok=null;
    for(let r=25.5;r<36&&!ok;r+=.8)for(let k=0;k<=8&&!ok;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.09,u=C+Math.cos(a)*r,v=C+Math.sin(a)*r;if(e.free(u,v,.6,true))ok=[u,v]}
    if(ok){m.x=m.hx=m.tx=ok[0];m.y=m.hy=m.ty=ok[1];n++}}
  return SB.moved=n}
/* 살림집 뒤에 선 내 캐릭터가 가려지면 상점처럼 집을 옅게 */
function veil(i,j,x,y,w,h){const P=E.P(),[X,Y]=E.iso(P.x,P.y);return (P.x+P.y<i+j+5&&!(window.HOMES&&(P.y>j+2.7||P.x>i+2.7))&&X>x+8&&X<x+w-8&&Y>y+12&&Y-30<y+h-20?.45:1)*(1-(window.HOMES?HOMES.cut(i,j):0))}
/* 살림집 그림 */
function push(list,V){if(!E)return;const{C,iso}=E;for(const[k,i,j,w]of HOUSES){let m=IM[k];if(!m||!m.naturalWidth)continue;/* 문이 열린 그림 (world/homes.js) */const cu=window.HOMES?HOMES.cut(C+i,C+j):0;m=window.HOMES&&HOMES.open(C+i,C+j)||m;const[X,Y]=iso(C+i+3,C+j+3),h=w*m.naturalHeight/m.naturalWidth;if(X+w<0||X-w>V.W||Y-h>V.H||Y+40<0)continue;
  const c=V.look?V.look(m,C+i,C+j):m,a=veil(C+i,C+j,X-w/2,Y+5-h,w,h);list.push({d:C+i+C+j+2.9,k:9,f:g=>{const o=g.globalAlpha;g.globalAlpha=o*a;if(window.RELIEF?.binding)RELIEF.sill(g,c,X-w/2,Y+5-h,w,h,RELIEF.style('솔빛 마을 (초보자 마을)',0));g.drawImage(c,X-w/2,Y+5-h,w,h);if(window.RELIEF?.lightscape)RELIEF.facade(g,c,X-w/2,Y+5-h,w,h,V.NK);g.globalAlpha=o}});if(V.NK>.02&&cu<1)for(const s of[-40,40])V.lights.push([X+s,Y-45,60,'255,190,110',.28*V.NK*(1-cu)])}}
const SB={R,Z,HOUSES,apply,push,veil:(...a)=>E?veil(...a):1,moved:0};return SB})();
