/* 손맛 온라인 · 바람걸음 연출 (fieldfx/galefx.js, B-259)
   운영자 요청 2026-12-27: 둥근 점 대신 바람 느낌으로, 은빛매 머리 위를 도는 새는 뺌(나중에 넣을 정령소환과 헷갈리지 않게).
     0.0~0.45초 바람 줄기가 바닥을 쓸며 발밑으로 감겨 들어옴
     0.1~0.85초 몸을 휘감으며 위로 올라감
     0.5~1.05초 발밑에서 바깥으로 풀려 나감
   그림만 다룸: 이동 속도, 지속 시간, MP, 소리는 index.html doGale 그대로.
   줄기는 양 끝이 뾰족한 채움 도형 하나. 블러, 빛 번짐, 둥근 점, 나뭇잎 없음. 매 프레임 그라데이션도 만들지 않음.
   빌드 673: 바람의 시야(눈높이로 모였다가 바라보는 쪽 멀리 뻗음, 연두)와 날 선 바람(교차하며 베는 바람이 활로 모임, 하늘색)도 같은 줄기로.
   ?galefx=0 은 예전 모습(비교용). */
(()=>{'use strict';
if(/[?&]galefx=0\b/.test(location.search)){window.GALEFX=null;return}
const T=1.05,TAU=6.2832,cl=v=>v<0?0:v>1?1:v,sm=v=>{v=cl(v);return v*v*(3-2*v)},hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
/* each spell keeps its own start, so casting one right after another cuts nothing short */
const ON={};let seed=0,BODY,EDGE;
/* one strand of wind: path(h) gives [angle, radius, height] for h 0..1; the strand lies between a and b on it.
   Only the part on the asked side of the body is drawn (-1 behind, 1 in front). w: half width in the middle */
function strand(c,path,a,b,w,side,al,m,sq,body,edge){a=cl(a);b=cl(b);if(b-a<.01||al<=.02)return;
  const P=[];for(let k=0;k<=m;k++){const [th,r,z]=path(a+(b-a)*k/m);P.push([Math.cos(th)*r,Math.sin(th)*r*sq-z,Math.sin(th)<0?-1:1])}
  const L=[],R=[];for(let k=0;k<=m;k++){const p=P[k],q=P[Math.min(m,k+1)],o=P[Math.max(0,k-1)],dx=q[0]-o[0],dy=q[1]-o[1],n=Math.hypot(dx,dy)||1,s=k/m,
      /* thin tail, fullest two thirds of the way to the head */ v=w*Math.pow(s,.8)*Math.pow(1-s,.45)*1.75;L.push([-dy/n*v,dx/n*v]);R.push(p)}
  const run=(i,j)=>{for(const [col,x] of [[edge,.4],[body,0]]){if(!col)continue;c.fillStyle=col;c.beginPath();
      const g=(k,s)=>{const l=Math.hypot(L[k][0],L[k][1]),f=l>.01?s*(1+x/l*Math.min(1,l)):0;return[R[k][0]+L[k][0]*f,R[k][1]+L[k][1]*f]};
      for(let k=i;k<=j;k++){const q=g(k,1);k==i?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}for(let k=j;k>=i;k--){const q=g(k,-1);c.lineTo(q[0],q[1])}c.closePath();c.fill()}};
  c.globalAlpha=Math.min(1,al);let i=-1;for(let k=0;k<=m;k++){const on=P[k][2]==side;if(on&&i<0)i=k;if(i>=0&&(!on||k==m)){const j=k;if(j>i)run(i,j);i=-1}}}
/* a gust: one full strand with finer ones trailing beside it, so it reads as moving air and not as a wire */
function gust(c,path,a,b,w,side,al,m,sq,k,n){for(let j=n;j>=0;j--){const d=j?(j&1?1:-1)*(j+1>>1):0,g=j?.09*j:0;
  strand(c,j?h=>{const p=path(h);return[p[0]-j*.1,p[1]+d*(1.6+h*2.4),p[2]+d*(1.2+h*2.6)]}:path,a-g*.4,b-g,j?w*.42:w,side,j?al*.62:al*.9,m,sq,BODY[(k+j)&1],j?null:EDGE)}}
const COL={gale:[['rgba(238,255,249,.95)','rgba(176,240,220,.9)'],'rgba(18,66,60,.42)'],
  sight:[['rgba(244,255,236,.95)','rgba(158,236,170,.92)'],'rgba(20,70,36,.42)'],
  edge:[['rgba(244,250,255,.97)','rgba(150,206,252,.95)'],'rgba(18,44,92,.45)']};
function draw(c,time,side,lite){for(const k in ON){const o=ON[k],t=time-o.t;if(t<0||t>=T){if(t>=T)delete ON[k];continue}seed=o.seed;[BODY,EDGE]=COL[k];c.save();SHOW[k](c,t,side,lite,lite?16:26,o);c.restore()}}
const SHOW={
/* 바람걸음: in along the ground, up round the body, out from the feet */
gale(c,t,side,lite,m){
  /* ① in along the ground */
  for(let i=0,n=lite?3:4;i<n;i++){const u=(t-i*.03)/.45;if(u<=0||u>=1)continue;const a0=i/n*TAU+hash(seed+i)*.7,r0=40+hash(seed+i*3)*12;
    gust(c,h=>[a0+h*3.3,r0*(1-h)+13*h,1+h*2],sm(u*1.25-.45),sm(u*1.35),1.25,side,Math.sin(cl(u)*3.1416)*1.2,m,.46,i,lite?1:2)}
  /* ② round the body and up */
  for(let i=0,n=lite?3:4;i<n;i++){const u=(t-.1-i*.045)/.55;if(u<=0||u>=1)continue;const a0=i*1.7+hash(seed+i*5)*.6,H=54+hash(seed+i*7)*16,rr=17+hash(seed+i*11)*5,tl=(hash(seed+i*13)-.5)*7;
    gust(c,h=>{const th=a0+h*5.4;return[th,rr*(1-.28*Math.sin(h*3.1416))+h*h*7,2+h*H+Math.cos(th)*tl]},u*1.4-.6,u*1.4,1.75,side,(side>0?.8:.95)*Math.min(1,u*6)*sm((1-u)/.4),m,.36,i,lite?1:2)}
  /* ③ out from the feet */
  for(let i=0,n=lite?3:4;i<n;i++){const u=(t-.5-i*.02)/.44;if(u<=0||u>=1)continue;const a0=i/n*TAU+hash(seed+i*17)*.6,r1=48+hash(seed+i*19)*18;
    gust(c,h=>[a0+h*2.1,13+(r1-13)*h,2+Math.sin(h*3.1416)*4],1-Math.pow(1-cl(u*1.3-.5),2),1-Math.pow(1-cl(u*1.1),2),1.35,side,sm((1-u)/.55),m,.46,i,lite?1:2)}},
/* 바람의 시야: wind climbs to eye level, turns once round the head, then runs off far ahead the way the archer looks */
sight(c,t,side,lite,m,o){
  for(let i=0;i<3;i++){const u=(t-i*.05)/.6;if(u<=0||u>=1)continue;const a0=i/3*TAU+hash(seed+i*5)*.5;
    gust(c,h=>[a0+h*6.2,23-h*9,3+50*Math.min(1,h*1.35)],u*1.45-.6,u*1.45,1.5,side,(side>0?.8:.95)*Math.min(1,u*6)*sm((1-u)/.35),m,.36,i,lite?1:2)}
  for(let i=0,n=lite?3:5;i<n;i++){const u=(t-.42-i*.035)/.45;if(u<=0||u>=1)continue;const d=(i-(n-1)/2),L=92+hash(seed+i*7)*34,z=49+(i&1?-1:1)*(2+i*1.6),wv=hash(seed+i*9)*6.28;
    gust(c,h=>[o.dir+d*.1*(1-h*.4)+Math.sin(h*4+wv)*.05,9+h*L,z-h*5+Math.sin(h*5+wv)*1.6],1-Math.pow(1-cl(u*1.3-.42),2),1-Math.pow(1-cl(u*1.15),2),1.45,side,sm((1-u)/.5),m,.46,i,1)}},
/* 날 선 바람: quick crossing cuts of wind round the archer, then a tight coil that closes on the bow */
edge(c,t,side,lite,m){
  /* each cut stays on one side of the body, so it reads as one clean sweep */
  for(let i=0,n=lite?6:8;i<n;i++){const u=(t-i*(lite?.075:.056))/.36;if(u<=0||u>=1)continue;const up=i&1,bk=i%3==2,a0=(bk?-1.57:1.57)-1.5+(hash(seed+i*3)-.5)*.5,H=36+hash(seed+i*7)*16,z0=7+hash(seed+i*11)*9,r=27+hash(seed+i*13)*7;
    gust(c,h=>[a0+(up?h:1-h)*3,r+Math.sin(h*3.1416)*4,z0+h*H],1-Math.pow(1-cl(u*1.45-.5),2),1-Math.pow(1-cl(u*1.6),2),1.9,side,(side>0?.85:1)*sm((1-u)/.5),m,.4,i,2)}
  for(let i=0,n=lite?3:4;i<n;i++){const u=(t-.4-i*.035)/.52;if(u<=0||u>=1)continue;const a0=i/n*TAU+1;
    gust(c,h=>[a0+h*5.4,38*(1-h)+8*h,31+(i-1)*11*(1-h)],sm(u*1.4-.55),sm(u*1.3),1.5,side,Math.min(1,u*6)*sm((1-u)/.3),m,.36,i,lite?1:2)}}};
window.GALEFX={T,/* kind: gale, sight or edge; fx, fy: the way the hero faces on the screen */
  cast(time,kind='gale',fx=0,fy=1){ON[kind]={t:time,seed:Math.floor(Math.random()*997),dir:Math.atan2(fy/.46,fx)}},back:(c,t,l)=>draw(c,t,-1,l),front:(c,t,l)=>draw(c,t,1,l),
  /* 은빛매 (2nd class, light archer): one or two thin silver strands climbing slowly, in place of the bird and the round dots */
  silver(c,t,side,lite){for(let i=0;i<(lite?1:2);i++){const q=t/2.6+i*.5,u=q-Math.floor(q),a0=Math.floor(q)*2.1+i*3;
    strand(c,h=>[a0+h*5,23-h*5,h*78],u*1.35-.35,u*1.35,1.5,side,.6*Math.min(1,u*5)*sm((1-u)/.4),lite?14:20,.34,'rgba(240,246,255,.95)','rgba(44,56,84,.35)')}}};
})();
