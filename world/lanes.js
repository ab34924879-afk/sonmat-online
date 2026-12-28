/* 손맛 온라인 · 길 정리와 마을 꾸밈 (LANES)
   1) 필드 전체: 울타리·물가·벽 사이 외길을 바위·나무·통 하나가 막고 있으면 그것을 치우고, 그래도 갇힌 작은 자리는 아예 막습니다.
      캐릭터가 어쩌다(돌진·밀려남) 갇히거나 벽에 걸치면 가장 가까운 넓은 바닥으로 옮겨 줍니다.
   2) 솔빛 마을: 빈 풀밭에 꽃밭·텃밭·벤치·화분 같은 작은 정원을 놓습니다. 꽃밭과 텃밭은 밟고 지나갈 수 있고,
      막는 것(벤치·화분·허수아비·건초)은 둘레 한 칸을 비워 둬서 길이 좁아지지 않습니다.
   그림은 모두 이 파일의 코드로 그린 게임 고유 그림이고, 조각마다 한 번만 그려 두고 다시 씁니다(폰 부담 없음).
   index.html은 LANES.fix(...)와 LANES.push(...) 두 줄만 부릅니다. 이 파일이 없으면 예전 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,HW=32,HH=16,S2=2;
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
let E=null,N=0,S=null,SEAL=null,COMP=null,CSIZE=null;const DEC=[],SOLID=new Map();/* tile -> radius for solid decor */
const REM=new Set([1,2,12,15,16,17,20,23,35]);/* trees, rocks, logs, barrels, anvils, crates: things that can go */
const stats={codes:{},opened:0,widened:0,sealed:0,pocketsOpened:0,decor:0};

/* ---------- 1) lanes ---------- */
function blocked(i,j){return i<0||j<0||i>=N||j>=N||S[j*N+i]===1}
function reach(a,b,lim){/* can tile a reach tile b over free tiles within lim steps */if(a===b)return true;const seen=new Map([[a,0]]),q=[a];let h=0;while(h<q.length){const c=q[h++],d=seen.get(c);if(d>=lim)continue;const i=c%N,j=c/N|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,y=j+dj;if(blocked(x,y))continue;const n=y*N+x;if(seen.has(n))continue;if(n===b)return true;seen.set(n,d+1);q.push(n)}}return false}
function clear(q){stats.codes[E.O[q]]=(stats.codes[E.O[q]]||0)+1;E.O[q]=0;S[q]=E.solid(q%N+.5,(q/N|0)+.5)?1:0}
function comps(){COMP=new Int32Array(N*N);CSIZE=[0];let L=0;const q=new Int32Array(N*N);for(let s=0;s<N*N;s++){if(S[s]||COMP[s])continue;L++;let h=0,t=0;q[t++]=s;COMP[s]=L;while(h<t){const c=q[h++],i=c%N,j=c/N|0;for(const n of[i>0?c-1:-1,i<N-1?c+1:-1,j>0?c-N:-1,j<N-1?c+N:-1]){if(n<0||S[n]||COMP[n])continue;COMP[n]=L;q[t++]=n}}CSIZE.push(t)}}
function fixLanes(){const O=E.O,own=(i,j)=>window.SHOPW&&SHOPW.owns&&SHOPW.owns(i,j);
  S=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)S[j*N+i]=E.solid(i+.5,j+.5)?1:0;
  const hard=(i,j)=>blocked(i,j)&&!REM.has(O[j*N+i]);
  for(let pass=0;pass<2;pass++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=j*N+i;if(own(i,j))continue;
    if(S[q]&&REM.has(O[q])){/* a removable blocker between two open tiles that are otherwise far apart */
      for(const[di,dj]of[[1,0],[0,1]]){const a=(j-dj)*N+i-di,b=(j+dj)*N+i+di;if(!blocked(i-di,j-dj)&&!blocked(i+di,j+dj)&&!reach(a,b,12)){clear(q);stats.opened++;break}}}
    else if(!S[q]){/* one-tile lane against a fence, wall or water: the tree or rock on the other side goes */
      for(const[di,dj]of[[1,0],[0,1]]){const A=[i-di,j-dj],B=[i+di,j+dj];if(!blocked(...A)||!blocked(...B))continue;const ra=REM.has(O[A[1]*N+A[0]])&&!own(...A),rb=REM.has(O[B[1]*N+B[0]])&&!own(...B);
        if(ra&&hard(...B)){clear(A[1]*N+A[0]);stats.widened++}else if(rb&&hard(...A)){clear(B[1]*N+B[0]);stats.widened++}}}}
  /* small enclosed pockets: open them to the open ground next door if a removable thing is in the way, otherwise close them */
  comps();const BIG=40;
  for(let s=0;s<N*N;s++){const c=COMP[s];if(!c||CSIZE[c]>=BIG||CSIZE[c]<0)continue;const i=s%N,j=s/N|0;if(own(i,j)){CSIZE[c]=-1;continue}
    let done=false;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,y=j+dj,n=y*N+x;if(x<1||y<1||x>=N-1||y>=N-1||!REM.has(O[n])||own(x,y))continue;
      for(const[ei,ej]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=(y+ej)*N+x+ei,cm=COMP[m];if(cm&&cm!==c&&CSIZE[cm]>=BIG){clear(n);stats.pocketsOpened++;done=true;break}}if(done)break}
    if(done){comps();continue}}
  SEAL=new Uint8Array(N*N);for(let s=0;s<N*N;s++){const c=COMP[s];if(c&&CSIZE[c]>0&&CSIZE[c]<8&&!own(s%N,s/N|0)){SEAL[s]=1;stats.sealed++}}}

/* stuck watch: standing inside something, or pushing against walls in a tiny pocket, moves the player to open ground */
let stuckT=0,lx=0,ly=0;
function pocketArea(x,y){const st=.125,R=12,seen=new Set(),q=[[0,0]];seen.add('0,0');let n=0;while(q.length&&n<120){const[a,b]=q.pop();n++;for(const[da,db]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=a+da,v=b+db,k=u+','+v;if(seen.has(k)||Math.abs(u)>R||Math.abs(v)>R)continue;seen.add(k);if(E.free(x+u*st,y+v*st,.26,false))q.push([u,v])}}return n}
function rescue(P){for(let r=.25;r<=6;r+=.25)for(let k=0;k<24;k++){const t=k/24*TAU,x=P.x+Math.cos(t)*r,y=P.y+Math.sin(t)*r,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=N||j>=N)continue;const c=COMP[j*N+i];if(!c||CSIZE[c]<BIGC)continue;if(E.free(x,y,.26,false)&&!(window.SPACE&&SPACE.on&&!SPACE.room(x,y))/* ?space=: not into a monster's body */&&pocketArea(x,y)>=120){P.x=x;P.y=y;P.mv=null;P.vx=P.vy=0;return true}}return false}
const BIGC=40;
function tick(dt){if(!E||!COMP)return;const P=E.P();if(!P||P.dead||P.voy||E.busy&&E.busy())return;
  if(!E.free(P.x,P.y,.26,false)){stuckT+=dt;if(stuckT>.25){rescue(P);stuckT=0}return}
  const sp=Math.hypot(P.vx||0,P.vy||0),mv=Math.hypot(P.x-lx,P.y-ly);
  if(sp>.8&&mv<.02*Math.max(1,dt*60)){stuckT+=dt;if(stuckT>1.2){stuckT=0;if(pocketArea(P.x,P.y)<60)rescue(P)}}else stuckT=Math.max(0,stuckT-dt);lx=P.x;ly=P.y}
function solid(x,y){if(!SEAL&&!SOLID.size)return -1;const i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=N||j>=N)return -1;const q=j*N+i;if(SEAL&&SEAL[q])return 1;const r=SOLID.get(q);if(r!==undefined)return Math.hypot(x-i-.5,y-j-.5)<r?1:0;return -1}

/* ---------- 2) 솔빛 village gardens ---------- */
const cache={};
function piece(key,w,h,ax,ay,fn){if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=w*S2;c.height=h*S2;const g=c.getContext('2d');g.scale(S2,S2);g.translate(ax,ay);g.lineJoin='round';g.lineCap='round';fn(g);return cache[key]={c,w,h,ax,ay}}
const P2=(g,p,f,s,lw)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const isoL=(x,y,z=0)=>[(x-y)*HW,(x+y)*HH-z];/* local tile space -> sprite px, origin at the patch's back corner */
const FLOW=[['#ff6a8a','#d83a5e'],['#ffd24a','#d89a1a'],['#b88aff','#7a4ad0'],['#ffffff','#c8c8d8'],['#ff8a3a','#c8501a'],['#6ac8ff','#2a7ac8']];
function bedArt(w,h,seed){/* raised flower bed: stone kerb, dark soil, flower clumps */return piece('bed'+w+'x'+h+'_'+seed,(w+h)*HW+20,(w+h)*HH+40,h*HW+10,30,g=>{const r=rng(seed);
  const z=4,wood=seed%3==1,lav=seed%3==2,K=wood?['#7a5030','#9a6a40','#b88454']:['#7a7266','#9a9284','#b8b0a2'];
  P2(g,[isoL(0,h),isoL(w,h),isoL(w,h,z),isoL(0,h,z)],K[0],'#3a2a1c',.7);P2(g,[isoL(w,0),isoL(w,h),isoL(w,h,z),isoL(w,0,z)],K[1],'#3a2a1c',.7);
  P2(g,[isoL(0,0,z),isoL(w,0,z),isoL(w,h,z),isoL(0,h,z)],K[2],'#3a2a1c',.7);
  if(wood){g.strokeStyle='rgba(50,30,14,.6)';g.lineWidth=.6;for(let m=1;m<w*3;m++){const[X,Y]=isoL(m/3,h,0);g.beginPath();g.moveTo(X,Y);g.lineTo(X,Y-z);g.stroke()}for(let m=1;m<h*3;m++){const[X,Y]=isoL(w,m/3,0);g.beginPath();g.moveTo(X,Y);g.lineTo(X,Y-z);g.stroke()}}
  const e=.14;P2(g,[isoL(e,e,z),isoL(w-e,e,z),isoL(w-e,h-e,z),isoL(e,h-e,z)],LG(g,0,0,0,(w+h)*HH,['#3a2618','#5a3a22']));
  if(lav){/* rows of lavender with a hum of bees' colour */const along=w>=h,n=(along?h:w)*3;for(let k=0;k<n;k++){const t=(k+.5)/n,m=Math.round((along?w:h)*5);for(let u=0;u<m;u++){const f=(u+.5)/m,[X,Y]=along?isoL(e+f*(w-2*e),e+t*(h-2*e),z):isoL(e+t*(w-2*e),e+f*(h-2*e),z);
      g.fillStyle='#4a7a3a';g.beginPath();g.ellipse(X,Y-2,3,1.6,0,0,TAU);g.fill();for(let q=0;q<4;q++){const sx=X+(q-1.5)*1.2;g.strokeStyle='#5a8a4a';g.lineWidth=.6;g.beginPath();g.moveTo(sx,Y-2);g.lineTo(sx+(q-1.5)*.4,Y-9);g.stroke();g.fillStyle=q%2?'#9a7ad8':'#b89aee';g.fillRect(sx+(q-1.5)*.4-.7,Y-12-r()*1.5,1.4,4)}}}return}
  for(let k=0;k<(w*h)*14;k++){const x=e+.08+r()*(w-2*e-.16),y=e+.08+r()*(h-2*e-.16),[X,Y]=isoL(x,y,z),c=FLOW[(r()*FLOW.length)|0];
    g.strokeStyle=r()<.5?'#3a7a32':'#4a9a3a';g.lineWidth=1;g.beginPath();g.moveTo(X,Y);g.lineTo(X+(r()-.5)*2,Y-5-r()*4);g.stroke();
    for(let m=0;m<3;m++){g.fillStyle=m?c[0]:c[1];g.beginPath();g.arc(X+(r()-.5)*3,Y-7-r()*4,1.4+r()*.8,0,TAU);g.fill()}}})}
function plotArt(w,h,seed){/* vegetable plot: low wattle edge, furrows, cabbages and leeks */return piece('plot'+w+'x'+h+'_'+seed,(w+h)*HW+20,(w+h)*HH+40,h*HW+10,30,g=>{const r=rng(seed);
  P2(g,[isoL(0,0),isoL(w,0),isoL(w,h),isoL(0,h)],LG(g,0,0,0,(w+h)*HH,['#4a3220','#6a4a2c']),'#2a1a0c',.8);
  const along=w>=h;for(let k=0;k<(along?h:w)*3;k++){const t=(k+.5)/((along?h:w)*3),a=along?[isoL(.15,t*h),isoL(w-.15,t*h)]:[isoL(t*w,.15),isoL(t*w,h-.15)];g.strokeStyle='rgba(30,18,8,.55)';g.lineWidth=2.2;g.beginPath();g.moveTo(...a[0]);g.lineTo(...a[1]);g.stroke();g.strokeStyle='rgba(140,100,60,.35)';g.lineWidth=.8;g.beginPath();g.moveTo(a[0][0],a[0][1]-1);g.lineTo(a[1][0],a[1][1]-1);g.stroke();
    const n=Math.round((along?w:h)*3);for(let m=0;m<n;m++){const u=(m+.5)/n,[X,Y]=along?isoL(.15+u*(w-.3),t*h):isoL(t*w,.15+u*(h-.3));if(k%3==1){g.fillStyle=RG(g,X-1,Y-4,5,['#c8f0a0','#6ab04a','#2a6a2a']);g.beginPath();g.ellipse(X,Y-3,4,3,0,0,TAU);g.fill();g.strokeStyle='rgba(20,60,20,.6)';g.lineWidth=.5;g.stroke()}
      else if(k%3==0){g.strokeStyle='#5aa84a';g.lineWidth=1.2;for(let s=-1;s<=1;s++){g.beginPath();g.moveTo(X,Y);g.lineTo(X+s*2,Y-7-r()*2);g.stroke()}}else{g.fillStyle='#e86a2a';g.fillRect(X-.8,Y-2,1.6,2);g.strokeStyle='#4a9a3a';g.lineWidth=1;g.beginPath();g.moveTo(X,Y-2);g.lineTo(X-1.5,Y-6);g.moveTo(X,Y-2);g.lineTo(X+1.5,Y-6);g.stroke()}}}
  /* wattle edge on the two front sides */for(const[a,b]of[[[0,h],[w,h]],[[w,0],[w,h]]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1])*4;for(let m=0;m<=L;m++){const t=m/L,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,[X,Y]=isoL(x,y);g.strokeStyle='#5a3a1c';g.lineWidth=1.4;g.beginPath();g.moveTo(X,Y+1);g.lineTo(X,Y-6);g.stroke()}
    for(const z of[2,4.5]){g.strokeStyle='#8a6038';g.lineWidth=1.1;g.beginPath();g.moveTo(...isoL(a[0],a[1],z));g.lineTo(...isoL(b[0],b[1],z));g.stroke()}}})}
function benchArt(ax){/* oak bench, iron ends; ax: runs along x */return piece('bench'+ax,90,60,45,44,g=>{const d=ax?[1,0]:[0,1],o=ax?[0,1]:[1,0];const Q=(s,t,z)=>isoL(d[0]*s+o[0]*t,d[1]*s+o[1]*t,z);
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(0,0,24,9,0,0,TAU);g.fill();
  for(const s of[-.55,.55]){g.strokeStyle='#26221e';g.lineWidth=1.8;g.beginPath();g.moveTo(...Q(s,-.12,0));g.lineTo(...Q(s,-.12,9));g.moveTo(...Q(s,.12,0));g.lineTo(...Q(s,.12,9));g.moveTo(...Q(s,-.15,9));g.lineTo(...Q(s,-.15,19));g.stroke()}
  for(const t of[-.12,0,.12])P2(g,[Q(-.7,t-.05,9),Q(.7,t-.05,9),Q(.7,t+.05,9),Q(-.7,t+.05,9)],LG(g,0,-14,0,4,['#c08a52','#7a4e2a']),'#3a2412',.6);
  for(const z of[13,17])P2(g,[Q(-.7,-.17,z),Q(.7,-.17,z),Q(.7,-.17,z+2.6),Q(-.7,-.17,z+2.6)],LG(g,0,-20,0,-8,['#c08a52','#7a4e2a']),'#3a2412',.6)})}
function potArt(seed){/* clipped box shrub in a stone planter */return piece('pot'+seed,50,60,25,48,g=>{const r=rng(seed);g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(0,0,12,5,0,0,TAU);g.fill();
  P2(g,[[-8,0],[8,0],[9,-10],[-9,-10]],LG(g,-9,0,9,0,['#8a8274','#c8c0b0','#7a7264']),'#3a342c',.8);P2(g,[[-10,-10],[10,-10],[10,-12.5],[-10,-12.5]],'#d8d0c0','#3a342c',.7);
  const big=r()<.5;g.fillStyle=RG(g,-3,-26,14,['#9ad86a','#4a9a3a','#1e5a22']);g.beginPath();if(big){g.ellipse(0,-22,10,10,0,0,TAU)}else{g.ellipse(0,-19,8,7,0,0,TAU);g.ellipse(0,-30,5.5,5,0,0,TAU)}g.fill();g.strokeStyle='rgba(20,50,20,.6)';g.lineWidth=.7;g.stroke();
  for(let m=0;m<14;m++){g.fillStyle=`rgba(200,255,170,${.25+r()*.3})`;g.beginPath();g.arc(-6+r()*9,-28+r()*12,1,0,TAU);g.fill()}if(r()<.6){const c=FLOW[(r()*FLOW.length)|0];for(let m=0;m<5;m++){g.fillStyle=c[0];g.beginPath();g.arc(-7+r()*14,-27+r()*14,1.3,0,TAU);g.fill()}}})}
function scareArt(){return piece('scare',60,80,30,70,g=>{g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,0,9,4,0,0,TAU);g.fill();g.strokeStyle='#5a3a1c';g.lineWidth=2.2;g.beginPath();g.moveTo(0,0);g.lineTo(0,-46);g.moveTo(-15,-34);g.lineTo(15,-34);g.stroke();
  P2(g,[[-8,-36],[8,-36],[10,-16],[-10,-16]],LG(g,-10,0,10,0,['#a85a3a','#c87a4a','#7a3a22']),'#2a1a0c',.8);g.strokeStyle='#e8c860';g.lineWidth=1.2;for(const x of[-14,14,-6,6]){g.beginPath();g.moveTo(x,-34);g.lineTo(x+(x<0?-2:2),-30);g.stroke()}
  g.fillStyle='#e8d8a8';g.beginPath();g.arc(0,-42,5.5,0,TAU);g.fill();g.strokeStyle='#2a1a0c';g.lineWidth=.7;g.stroke();g.fillStyle='#2a1a0c';g.fillRect(-2.6,-43,1.3,1.3);g.fillRect(1.3,-43,1.3,1.3);
  P2(g,[[-9,-45],[9,-45],[4,-48],[0,-56],[-4,-48]],'#6a4a24','#2a1a0c',.7);g.fillStyle='#8a6a34';g.fillRect(-10,-46,20,2)})}
function hayArt(){return piece('hay',60,50,30,40,g=>{g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(0,0,15,6,0,0,TAU);g.fill();g.fillStyle=LG(g,-14,0,14,0,['#b8902a','#f0d070','#a8801e']);g.beginPath();g.moveTo(-14,0);g.quadraticCurveTo(-15,-18,0,-22);g.quadraticCurveTo(15,-18,14,0);g.closePath();g.fill();g.strokeStyle='#6a4a10';g.lineWidth=.8;g.stroke();
  g.strokeStyle='rgba(120,80,10,.5)';g.lineWidth=.6;for(let k=0;k<14;k++){const x=-12+k*1.8;g.beginPath();g.moveTo(x,-1);g.lineTo(x+1,-12-Math.sin(k)*4);g.stroke()}g.strokeStyle='#8a5a1a';g.lineWidth=1.2;g.beginPath();g.moveTo(-14,-8);g.quadraticCurveTo(0,-4,14,-8);g.stroke()})}

/* b503 painted beds: hand-painted flower beds, lavender beds and the vegetable plot (art/field/garden.webp, gpt-image-2, fitted to
   the exact tile footprint by tools/build_garden.py) replace the code-drawn ones once the picture is in. ?garden2=0 keeps the old drawing.
   Frames are at 2x: [x,y,w,h,anchor x,anchor y], anchor = the patch's back corner. A bed running along y uses its x frame mirrored. */
const G2ON=!/[?&]garden2=0(&|$)/.test(location.search),G2M={"bed_flower_21":[0,0,195,132,68.0,25.0],"bed_lav_21":[197,0,194,142,68.0,32.0],"plot_32":[393,0,326,185,121.0,10.0],"bed_flower_22":[721,0,262,146,131.0,14.0],"bed_lav_22":[985,0,262,149,131.0,17.0],"bed_wood_21":[1249,0,192,151,69.0,38.0]};
let G2I=null;if(G2ON){G2I=new Image();G2I.decoding='async';G2I.src='art/field/garden.webp?v=503'}
function g2pick(kind,w,h,seed){const L=Math.max(w,h),fl=h>w;
  if(kind=='plot')return{n:'plot_32',fl};
  const v=seed%3;if(L==2&&w==h)return{n:v==2?'bed_lav_22':'bed_flower_22',fl:false};
  return{n:v==1?'bed_wood_21':v==2?'bed_lav_21':'bed_flower_21',fl}}
function g2draw(ctx,p,X,Y){const f=G2M[p.g2.n];if(!f||!G2I||!G2I.complete||!G2I.naturalWidth)return false;const[sx,sy,sw,sh,ax,ay]=f;
  if(p.g2.fl){ctx.save();ctx.translate(X,Y);ctx.scale(-1,1);ctx.drawImage(G2I,sx,sy,sw,sh,-ax/2,-ay/2,sw/2,sh/2);ctx.restore()}
  else ctx.drawImage(G2I,sx,sy,sw,sh,X-ax/2,Y-ay/2,sw/2,sh/2);return true}

function gardens(o){if(o.C==null)return;const{O,T,id}=E,C=o.C,VR=o.VR,own=(i,j)=>window.SHOPW&&SHOPW.owns&&SHOPW.owns(i,j);
  const AV=[].concat((o.mobs||[]).filter(m=>m.t&&m.t.guard).map(m=>[m.x,m.y]),(o.NPCS||[]).filter(n=>!n.inside).map(n=>[n.x,n.y]));const near=(i,j)=>AV.some(([x,y])=>Math.hypot(i+.5-x,j+.5-y)<2.2);
  const grass=(i,j)=>i>0&&j>0&&i<N-1&&j<N-1&&T[id(i,j)]===o.GR&&!O[id(i,j)]&&!S[id(i,j)]&&!own(i,j)&&!near(i,j)&&Math.hypot(i+.5-C,j+.5-C)<VR-1.6;
  /* a tile is open ground for a garden when it and all eight around it are plain grass or harmless (flowers, grass tufts), and no road */
  const clean=(i,j)=>{if(!grass(i,j))return false;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const q=id(i+di,j+dj),v=O[q];if(S[q]||(v&&v!==6&&v!==13&&v!==5)||T[q]===o.DIRT||T[q]===o.STONE)return false}return true};
  const used=new Uint8Array(N*N),r=rng(777);let plots=0;
  /* b501: no bed right beside a house (operator's request) */
  /* b502: four tiles off houses, and none on the way from a gate's guard post to the shops (within six tiles of a house and four of a guard), operator's request */
  const GD=(o.mobs||[]).filter(m=>m.t&&m.t.guard).map(m=>[m.x,m.y]);
  const houseIn=(i,j,w,h,r)=>{for(let y=j-r;y<=j+h+r-1;y++)for(let x=i-r;x<=i+w+r-1;x++){const v=O[id(x,y)];if(v===9||v===10||own(x,y))return true}return false};
  const byHouse=(i,j,w,h)=>{if(houseIn(i,j,w,h,4))return true;if(!houseIn(i,j,w,h,6))return false;
    for(const[gx,gy]of GD){const dx=Math.max(i-gx,0,gx-(i+w)),dy=Math.max(j-gy,0,gy-(j+h));if(Math.hypot(dx,dy)<4)return true}return false};
  const fits=(i,j,w,h)=>{if(byHouse(i,j,w,h))return false;for(let y=j-1;y<=j+h;y++)for(let x=i-1;x<=i+w;x++){if(used[id(x,y)])return false}for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++)if(!clean(x,y))return false;return true};
  const take=(i,j,w,h)=>{for(let y=j;y<j+h;y++)for(let x=i;x<i+w;x++)used[id(x,y)]=1};
  const solidAt=(i,j,rad)=>{/* a solid piece only where nothing solid is within two tiles, so a full lane stays on every side */for(let y=j-2;y<=j+2;y++)for(let x=i-2;x<=i+2;x++){const q=id(x,y);if(S[q]||SOLID.has(q))return false}if(!clean(i,j)||used[id(i,j)])return false;SOLID.set(id(i,j),rad);used[id(i,j)]=1;return true};
  for(let j=Math.floor(C-VR);j<C+VR;j++)for(let i=Math.floor(C-VR);i<C+VR;i++){
    for(const[w,h,kind]of(plots<2?[[3,2,'plot'],[2,3,'plot'],[2,2,'bed'],[2,1,'bed'],[1,2,'bed']]:[[2,2,'bed'],[2,1,'bed'],[1,2,'bed']])){if(!fits(i,j,w,h))continue;take(i,j,w,h);
      if(kind=='plot'){plots++;DEC.push({x:i,y:j,w,h,d:-1e6,a:plotArt(w,h,i*7+j),g2:g2pick('plot',w,h,0)});
        /* scarecrow or haystack at the plot's corner */const sx=i+w,sy=j-1;if(solidAt(sx,sy,.38))DEC.push({x:sx,y:sy,w:1,h:1,pt:1,d:sx+sy+1,a:plots==1?scareArt():hayArt()})}
      else{DEC.push({x:i,y:j,w,h,d:-1e6,a:bedArt(w,h,i*13+j*31),g2:g2pick('bed',w,h,i*13+j*31)});
        /* a bench facing the bed, or a planter beside it */const opts=w>=h?[[i,j+h+1,'bx'],[i+w-1,j-2,'bx']]:[[i+w+1,j,'by'],[i-2,j+h-1,'by']];
        for(const[bx,by,ax]of opts){if(r()<.55&&solidAt(bx,by,.38)){DEC.push({x:bx,y:by,w:1,h:1,pt:1,d:bx+by+1,a:benchArt(ax=='bx')});break}
          if(r()<.5&&solidAt(bx,by,.34)){DEC.push({x:bx,y:by,w:1,h:1,pt:1,d:bx+by+1,pot:1,a:potArt(bx*5+by)});break}}}
      break}}
  /* b616 운영자 요청: 넓힌 솔빛 마을의 게시판 아래(살림집 뒤) 화분 2개와 라벤더 꽃밭 2개를 뺌. 다 놓은 뒤에 빼므로 다른 꽃밭과 벤치 자리는 그대로 */
  if(window.SOLBIG)for(let k=DEC.length-1;k>=0;k--){const p=DEC[k],x=p.x-C,y=p.y-C;if(x>=-1&&x<=3&&y>=8&&y<=13&&(p.pot||p.g2&&p.g2.n.startsWith('bed_lav'))){DEC.splice(k,1);SOLID.delete(id(p.x,p.y))}}
  stats.decor=DEC.length;stats.beds=DEC.filter(p=>!p.pt).map(p=>[p.x,p.y,p.w,p.h]);
  /* the ground props now block: keep them in the walk grid */for(const[q]of SOLID)S[q]=1}

/* ---------- hooks ---------- */
/* monsters are placed before the tiny islets are closed above, so one that was given such an islet would stand in the water for good, out of
   reach. B-156: the same for a home on an islet that stays open but has water all round (under BIGC tiles), where nobody can walk to it. Only those get a new home: the nearest open ground that joins the rest of the field, with room round it. Nothing else about them changes */
function rehome(o){stats.rehomed=[];const L=(o.mobs||[]).filter(m=>!m.lay&&!(m.t&&m.t.guard));
  for(const m of L){const i0=Math.floor(m.hx),j0=Math.floor(m.hy);if(i0<0||j0<0||i0>=N||j0>=N)continue;const q0=j0*N+i0,c0=COMP[q0];if(!SEAL[q0]&&!(c0&&CSIZE[c0]<BIGC))continue;const boss=m.t&&m.t.boss,wide=boss?1.6:.9,gap=boss?3:1.6;
    let best=null,bd=1e9;for(let j=j0-14;j<=j0+14;j++)for(let i=i0-14;i<=i0+14;i++){if(blocked(i,j)||CSIZE[COMP[j*N+i]]<BIGC)continue;
      const x=i+.5,y=j+.5,d=Math.hypot(x-m.hx,y-m.hy);if(d>=bd||!o.free(x,y,wide,true)||L.some(k=>k!==m&&Math.hypot(k.hx-x,k.hy-y)<gap))continue;bd=d;best=[x,y]}
    if(best){stats.rehomed.push([m.type,m.hx,m.hy,...best]);m.x=m.hx=m.tx=best[0];m.y=m.hy=m.ty=best[1]}}}

function fix(o){E=o;N=o.N;fixLanes();gardens(o);comps();rehome(o);window.__LANES_STATS=stats}
function push(list,vr){if(!DEC.length)return;const[i0,i1,j0,j1]=vr;for(const p of DEC){if(p.x+p.w<i0||p.x>i1||p.y+p.h<j0||p.y>j1)continue;if(window.HOMES&&HOMES.hides(p.x,p.y,p.w,p.h))continue;
  const a=p.a,[X,Y]=p.pt?E.iso(p.x+.5,p.y+.5):E.iso(p.x,p.y);let oc=null;
  if(p.pt&&SOLID.has(p.y*N+p.x)){const f=p.g2&&G2M[p.g2.n],ready=f&&G2I&&G2I.complete&&G2I.naturalWidth,w=ready?f[2]/2:a.w,h=ready?f[3]/2:a.h,ax=ready?(p.g2.fl?(f[2]-f[4])/2:f[4]/2):a.ax,ay=ready?f[5]/2:a.ay;oc=['lane:'+p.x+':'+p.y,X-ax,Y-ay,w,h]}
  list.push({d:p.d,k:9,oc,f:ctx=>{if(p.g2&&g2draw(ctx,p,X,Y))return;ctx.drawImage(a.c,X-a.ax,Y-a.ay,a.w,a.h)}})}}
/* ?space=: the hero is wedged in a pocket it cannot walk out of: the same way out as when the stick is pushed there */
function unpin(P){return !!COMP&&pocketArea(P.x,P.y)<60&&rescue(P)}
window.LANES={unpin,fix,push,tick,solid,radiusAt:q=>SOLID.get(q)||0,stats,owns:null};
})();
