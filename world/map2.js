/* 손맛 온라인 · 새 미니맵과 지도 창 (지역 지도, 세계 지도)
   지도 바탕은 게임 화면을 그대로 줄여 구운 그림(art/map/*.webp, tools/map)이라 건물·길·강·호수·울타리가 실제와 같은 자리에 있습니다.
   바탕은 옆 캔버스에 한 번만 그려 두고, 매 프레임에는 그 그림을 옮기고 내 화살표만 그립니다.
   읽기만 하는 화면입니다: 지형·충돌·몬스터·저장·Firebase를 건드리지 않고, 자동 이동과 몬스터 위치 표시가 없습니다.
   빌드 567부터 기본. 끄기 ?map2=0 */
window.MAP2=/[?&]map2=0\b/.test(location.search)||!window.MAP2DATA?null:(()=>{'use strict';
const D=window.MAP2DATA,V='?v=620',SH=D.sheets,WD=D.world,/* 넓힌 솔빛 마을(world/solbig.js)이 켜져 있으면 그 마을을 찍은 그림을 씀. 예전 그림은 그대로 둠 */BIG=!!window.SOLBIG,F2=BIG?{sol:'sol_b',t_sol:'t_sol_b',world2:'world2_b'}:{},OX=21120,$=i=>document.getElementById(i);
let E=null,ready=false;const lay=()=>E.lay();
/* 세계 좌표(칸) -> 지도 px(칸 하나 = 가로 64, 세로 32) */
const wx=(x,y)=>(x-y)*32+OX,wy=(x,y)=>(x+y)*16;
/* ---- 지역 ---- in: 안에 적을 이름, out: 이어진 지역으로 나가는 자리 */
const R={
  sol:{n:'솔빛 섬',at:[158,76],t:['t_sol'],in:[['이끼 들판',150,100],['솔빛 들녘',163,55],['솔빛 거미 숲',66,122],['가시덤불 숲',150,205],['오크 정찰 야영지',201,129]],out:[['dawn',228.5,153.2,'ship']]},
  wolf:{n:'늑대 고원',at:[317,75],in:[['달빛 늑대인간 언덕',360,42],['은빛 달의 제단',360,56]],out:[['dawn',300,149]]},
  dawn:{n:'여명의 들',at:[225,315],t:['t_dawn'],in:[['무너진 감시탑',363,240],['여명의 들녘 (북쪽)',345,172],['여명의 들녘 (서쪽)',172,300]],out:[['wolf',300,149],['orc',401,305],['web',149,250],['web',149,318],['web2',205,395],['rough',210,390],['rough',313,389],['sol',225,223.7,'ship'],['ice',315.5,278,'air']]},
  web:{n:'거미 숲',at:[73,300],in:[],out:[['dawn',149,250],['dawn',149,318],['web2',75,395]]},
  web2:{n:'거미 숲 (남쪽)',at:[95,560],in:[],out:[['web',75,395],['dawn',205,395],['rough',206,514]]},
  rough:{n:'거친 땅',at:[302,524],in:[],out:[['dawn',210,390],['dawn',313,389],['web2',206,514],['desert',398,419],['desert',398,485],['desert',398,633]]},
  orc:{n:'오크 벌판',at:[478,322],t:['t_hv'],in:[['오크 야영지',450,300]],out:[['dawn',401,305],['desert',461,395],['brave',548,365],['brave',600,302],['fire',545,266,'ship']]},
  brave:{n:'용기의 평원',at:[603,484],in:[],out:[['orc',548,365],['orc',600,302],['desert',548,417],['desert',548,647]]},
  desert:{n:'불모의 사막',at:[475,560],t:['t_dv'],in:[['모래바람 오아시스',468,480],['잊힌 사막 신전',513,444]],out:[['orc',461,395],['rough',398,419],['rough',398,485],['rough',398,633],['brave',548,417],['brave',548,647]]},
  ice:{n:'서리 왕국',at:[500,88],t:['t_ik'],in:[['빙결 호수',439.5,82.5],['서리 여왕의 왕좌',472.5,33.6],['얼어붙은 숲',540,64],['서리 설원',468,135]],out:[['dawn',469.5,163,'air']]},
  fire:{n:'화염의 섬',at:[622,180],t:['t_iv'],in:[['불타는 분화구',612,184],['잿날개 둥지',636,120]],out:[['orc',612,272,'ship']]}};
const TW={t_sol:{n:'솔빛 마을',k:'sol',x:138,y:138,r:window.SOLBIG?24.5:14},t_dawn:{n:'여명의 마을',k:'dawn',x:306.5,y:306.5,r:22},t_hv:{n:'바람항',k:'orc',x:531,y:264,r:11},t_dv:{n:'붉은모래 마을',k:'desert',x:440.5,y:481.5,r:18},t_iv:{n:'잿불 마을',k:'fire',x:612.4,y:266,r:9},t_ik:{n:'서리성 마을',k:'ice',x:468.5,y:155.6,r:11}};
const DG=[['솔빛 던전',63.5,165.5,'sol'],['어둠의 지하던전',84,522,'web2'],['서리 던전',588.5,37.5,'ice'],['용기의 탑',570.5,360.5,'brave']];
const DN={1:['어둠의 지하던전','web2',2],2:['용기의 탑','brave',2],3:['솔빛 던전','sol',2],4:['서리 던전','ice',3]};
const isD=k=>/^d\d/.test(k),name=k=>TW[k]?TW[k].n:R[k]?R[k].n:isD(k)?DN[k[1]][0]+' '+k[3]+'층':'세계 지도',regOf=k=>TW[k]?TW[k].k:k&&isD(k)?DN[k[1]][1]:k;
/* 폴리곤 안인지 (눌러서 지역 고르기, 지금 지역 찾기) */
const inP=(k,x,y,Q=D.poly)=>{const p=Q[k];let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!=(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const regAt=(x,y,Q)=>{for(const k in R)if(inP(k,x,y,Q))return k;return null};
/* 지금 보여 줄 지도. 마을을 드나드는 경계에서 깜빡이지 않게 나갈 때는 조금 더 여유를 둠 */
let cur=null;
/* 던전에 있으면 그 던전 입구가 있는 지역 */
const DE={1:1,2:3,3:0,4:2}/* 던전 번호 -> DG 자리 */,pos0=()=>{const l=lay();if(!l){const P=E.P();return[P.x,P.y]}const d=DG[DE[l]];return[d[1],d[2]]};
function where(at){const l=at?0:lay();if(l)return DN[l][1];const P=at||E.P(),x=P.x,y=P.y;for(const t in TW){const w=TW[t];if(Math.hypot(x-w.x,y-w.y)<w.r+(cur==t?3:0))return t}
  const k=regAt(x,y);if(k)return k;/* 바다 위: 지나던 지역을 그대로, 벗어나면 가장 가까운 지역 */
  const o=regOf(cur);if(o&&R[o]){const s=SH[o].r,u=x-y,v=x+y;if(u>s[0]&&u<s[1]&&v>s[2]&&v<s[3])return o}
  let b='dawn',bd=1e9;for(const q in R){const d=Math.hypot(x-R[q].at[0],y-R[q].at[1]);if(d<bd){bd=d;b=q}}return b}
/* ---- 그림 ---- 필요할 때 받고, 지금 지역과 마을 것만 계속 갖고 있음 */
if(BIG)SH.t_sol=D.big.t_sol;const IM=new Map();function img(k,cb){if(isD(k))return dsheet(k);let o=IM.get(k);if(!o){const im=new Image();o={im,ok:false,cb:[]};IM.set(k,o);im.src='art/map/'+(F2[k]||k)+'.webp'+V;(im.decode?im.decode():new Promise((a,b)=>{im.onload=a;im.onerror=b})).then(()=>{o.ok=true;for(const f of o.cb.splice(0))f()},()=>{IM.delete(k)})}if(cb&&!o.ok)o.cb.push(cb);return o.ok?o.im:null}
/* b756: crossing into the next region, the minimap drew that region's whole picture, shrunk, in the middle of a walk. Now a copy at the
   minimap's own size is made beside the game as soon as the region is near (from the file, so nothing waits), and that small copy is what the minimap draws. ?mapsmall=0 = the way before */
const SML=!/[?&]mapsmall=0\b/.test(location.search)&&!!window.createImageBitmap&&!!window.fetch,SM=new Map();let VW=0,CP=null;
const scaleOf=(k,im)=>{const r=rOf(k);return VW/((TW[k]?1750:3300)/E.zoom())*(r[1]-r[0])*32/(im.naturalWidth||im.width)};
function small(k){if(!SML||isD(k)||!VW)return null;const o=IM.get(k);if(!o||!o.ok)return null;const sc=scaleOf(k,o.im);let c=SM.get(k);if(c&&(NAT&&sc>=1?c.sc==1&&c.nat:Math.abs(c.sc/sc-1)<1e-6))return c.b;if(sc>=1&&!NAT)return null;if(c&&c.b)c.b.close();if(sc>=1){/* not shrunk: the same picture, only unpacked beside the game. Drawn by the same rule as the picture itself */const n=c={sc:1,nat:1,b:null};SM.set(k,n);fetch(o.im.src).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b)).then(b=>{SM.get(k)===n?n.b=b:b.close()},()=>{});return null}
  c={sc,b:null};SM.set(k,c);const w=Math.max(1,Math.round(o.im.naturalWidth*sc)),h=Math.max(1,Math.round(o.im.naturalHeight*sc));
  fetch(o.im.src).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'})).then(b=>{SM.get(k)===c?c.b=b:b.close()},()=>{});return null}
/* b764: coming home from a dungeon, the map of the place was unpacked in the very frame of arrival (34 to 41 ms on a Flip 4): the browser lets go of an unpacked picture that is not shown, and maps that
   are not shrunk had no copy of their own. Now the region's copy is kept ready while in the dungeon, and a teleport asks for the map of where it goes as the light begins. ?mapahead=0 = the way before */
const NAT=!/[?&]mapahead=0\b/.test(location.search);let AH=[];
function ahead(x,y,l){if(!NAT||!SML||!E||!VW||l)return;const k=where({x,y});AH=[k,regOf(k)];for(const q of AH)img(q,()=>AH.includes(q)&&small(q))&&small(q)}
function trim(){if(!lay())DJ=null;const keep=new Set([cur,regOf(cur),...AH]);if(!lay()&&DS.size){for(const c of DS.values())c.width=c.height=1;DS.clear()}for(const[k,o]of IM)if(o.ok&&!keep.has(k)){IM.delete(k);o.im.src=''}for(const[k,c]of SM)if(!keep.has(k)){SM.delete(k);c.b&&c.b.close();c.b=null}}
/* ---- 던전 층 지도 ---- 실제 바닥 칸을 층마다 한 번만 그려 둠. 지금 있는 층의 방과 통로만 나옴 */
const DS=new Map(),DC={1:[150,138,170],2:[178,160,130],3:[142,152,124],4:[170,196,214]};let dk=null;
function dkey(){const l=lay();if(!l)return dk=null;const P=E.P(),f=E.dng().f(P.x,P.y),o=dk&&dk[1]==l?dk[3]:1;return dk='d'+l+'_'+(f||o)}
/* 한꺼번에 그리면 폰에서 멈칫하므로 한 프레임에 4ms씩 나눠 만듦. 다 될 때까지는 null */
let DJ=null;function dsheet(k){const c=DS.get(k);if(c)return c;if(+k[1]!=lay())return null;if(!DJ||DJ.k!=k){const J=DJ={k,g:dmake(k)},go=()=>{if(DJ!=J)return;if(k[1]!=lay()){DJ=null;return}const a=performance.now();let s;do s=J.g.next();while(!s.done&&performance.now()-a<4);if(s.done){DJ=null;CK=BK='';if(open_&&view==k){go_(k)}}else requestAnimationFrame(go)};requestAnimationFrame(go)}return null}
function*dmake(k){let c;const l=+k[1],fl=+k[3];const G=E.dng(),N=G.N;let a=N,b=-1,e=N,h=-1;const on=(i,j)=>{const q=j*N+i;return G.M[q]&&G.T[q]!=G.cave&&G.f(i+.5,j+.5)==fl};
  const L=[];for(let j=0;j<N;j++){for(let i=0;i<N;i++)if(G.M[j*N+i]&&on(i,j)){L.push(i,j);if(i<a)a=i;if(i>b)b=i;if(j<e)e=j;if(j>h)h=j}if(j%24==0)yield}if(b<0)return;
  /* 톱니 같은 칸 가장자리를 둥글게: 두 배로 늘려 번지게 한 뒤 다시 자름 */
  a-=3;e-=3;const K=2,w=(b-a+4)*K,H=(h-e+4)*K,m=new Float32Array(w*H);for(let n=0;n<L.length;n+=2)for(let y=0;y<K;y++){const s=((L[n+1]-e)*K+y)*w+(L[n]-a)*K;m[s]=m[s+1]=1}yield;
  const t=new Float32Array(w*H),r=2,bx=function*(s,d,n,cn,st,cs){for(let y=0;y<cn;y++){if(y%60==59)yield;let v=0;const o=y*cs;for(let x=-r;x<n+r;x++){if(x+r<n)v+=s[o+(x+r)*st];if(x-r-1>=0)v-=s[o+(x-r-1)*st];if(x>=0&&x<n)d[o+x*st]=v/(2*r+1)}}};for(let n=0;n<2;n++){yield*bx(m,t,w,H,1,w);yield*bx(t,m,H,w,w,1)}
  const col=DC[l],mk=function*(f){const q=document.createElement('canvas');q.width=w;q.height=H;const g=q.getContext('2d'),I=g.createImageData(w,H),d=I.data;for(let n=0;n<w*H;n++){if(n%16384==0)yield;const v=m[n];if(v<.36)continue;const o=n*4;f(d,o,v,n);d[o+3]=Math.min(255,(v-.36)*2550)}g.putImageData(I,0,0);return q};
  const hs=n=>{let x=Math.imul(n^n>>>7,2654435761);return((x^x>>>15)>>>0)%100/100};
  const top=yield*mk((d,o,v,n)=>{const x=n%w,y=n/w|0,s=hs((x/K|0)*7919+(y/K|0)*104729),z=v<.58?1.42:(.84+s*.2)*(x%(K*4)==0||y%(K*4)==0?.86:1);for(let i=0;i<3;i++)d[o+i]=Math.min(255,col[i]*z)}),wall=yield*mk((d,o)=>{for(let i=0;i<3;i++)d[o+i]=col[i]*.3});
  const u0=a-(e+H/K),u1=a+w/K-e,v0=a+e,v1=a+w/K+e+H/K,S=1200/((u1-u0)*32);yield;c=document.createElement('canvas');c.width=1200;c.height=Math.round((v1-v0)*16*S)+16;const g=c.getContext('2d');g.fillStyle='#0d0b0c';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';
  const tr=dy=>g.setTransform(32*S/K,16*S/K,-32*S/K,16*S/K,(a-e-u0)*32*S,(a+e-v0)*16*S+dy);for(let y=12;y>0;y-=2){tr(y);g.drawImage(wall,0,0);yield}tr(0);g.drawImage(top,0,0);
  c._r=[u0,u1,v0,v0+c.height/(16*S)];if(DS.size>3){const o=DS.keys().next().value;DS.delete(o)}DS.set(k,c)}
const rOf=k=>isD(k)?(dsheet(k)||{_r:[0,1,0,1]})._r:SH[k].r;
/* ---- 아이콘 ---- 24칸 그림. 어두운 바탕 원에 밝은 그림이라 작은 폰에서도 구분됨 */
const IC={weapon:['#ffd36a','M17.5 4.5l2 2-9 9-2-2zM6.5 13.5l4 4-1.3 1.3-1.6-1.6-2.2 2.3-1.4-1.4 2.3-2.2-1.6-1.6z'],
  armor:['#ffa978','M12 4l7 2.5v5c0 4.4-3 7.2-7 8.8-4-1.6-7-4.4-7-8.8v-5z'],
  potion:['#ff8fb0','M9.5 4h5v1.8h-1v3.4l4.3 7.3c.9 1.7-.2 3.5-2 3.5H8.2c-1.8 0-2.9-1.8-2-3.5l4.3-7.3V5.8h-1z'],
  skill:['#8fd0ff','M12 3.500l2.300 6.200 6.200 2.300-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z'],
  acc:['#dba6ff','M12 3.500l3 3-1.700 2.200a6 6 0 1 1-2.600 0L9 6.500zM12 11a3.600 3.600 0 1 0 0 7.200A3.600 3.600 0 0 0 12 11z'],
  store:['#e8c48a','M4.500 10a4 4 0 0 1 4-4h7a4 4 0 0 1 4 4v1.300h-5.800v-1h-3.400v1H4.500zM4.500 12.800h5.800v1.700h3.400v-1.700h5.800V19h-15z'],
  hunt:['#c8f08a','M5 4.500h14V16H5zM7.500 7v1.500h9V7zM7.500 10v1.500h9V10zM7.500 13v1.300h6V13zM11 16h2v4.500h-2z'],
  ship:['#9fe6ff','M11.200 3.500h1.600v3c3.500.7 5.700 3.200 6 6.700h-6v1.300H20c-.6 3-2.500 5-5 5H9c-2.500 0-4.400-2-5-5h7.200z'],
  air:['#ffe6a8','M12 3.500c4.800 0 8.500 2.300 8.500 5.300S16.800 14 12 14s-8.500-2.200-8.500-5.200S7.200 3.500 12 3.500zM8.500 15.500h7l-1 4.500h-5z'],
  dun:['#d8b8ff','M4.500 20v-8a7.500 7.500 0 0 1 15 0v8h-4v-7.500a3.500 3.500 0 0 0-7 0V20zM10 16.500h4V18h-4z'],
  tower:['#ffe08a','M7 20V9H5.500V4.500h2.700V6.300h2.300V4.500h3v1.800h2.300V4.500h2.700V9H17v11h-3.300v-4a1.700 1.700 0 0 0-3.400 0v4z'],
  town:['#ffe08a','M12 3.800l9 7.700-1.500 1.700-1-.8V20h-4.700v-4.800h-3.600V20H5.500v-7.600l-1 .8L3 11.500z'],
  up:['#ffe8a0','M4 20v-4h4v-4h4V8h4V4h4v16z'],
  talk:['#d8d2c2','M12 4a3.600 3.600 0 1 1 0 7.200A3.600 3.600 0 0 1 12 4zM5 20c0-4.500 3-7.200 7-7.200s7 2.700 7 7.200z']};
const PC={};
function icon(g,k,x,y,r){const c=IC[k];if(!c)return;g.beginPath();g.arc(x,y,r,0,6.283);g.fillStyle='#17110b';g.fill();g.lineWidth=Math.max(1,r*.13);g.strokeStyle=c[0];g.stroke();const s=r*1.36/24;g.save();g.translate(x-12*s,y-12*s);g.scale(s,s);g.fillStyle=c[0];g.fill(PC[k]||(PC[k]=new Path2D(c[1])),k=='acc'?'evenodd':'nonzero');g.restore()}
const kindOf=n=>({raft:'ship',ferry:'ship',airship:'air'})[n.kind]||n.kind;
/* 지도에 놓을 것: [아이콘, 이름, x, y, 순위] */
const WHAT={weapon:'무기를 사고파는 곳이에요.',armor:'방어구를 사고파는 곳이에요.',potion:'물약과 소모품을 사는 곳이에요.',skill:'새 스킬을 배우는 곳이에요.',acc:'장신구를 사고파는 곳이에요.',store:'장비를 맡기고 찾는 곳이에요.',hunt:'가까운 사냥터 정보를 볼 수 있어요.',ship:'여객선을 타는 곳이에요.',air:'비행선을 타는 곳이에요.',talk:'이야기를 나눌 수 있어요.'};
function marks(k){const L=[],t=TW[k];if(isD(k)){const f=+k[3];return lay()?E.dng().ports.filter(p=>E.dng().f(p[0],p[1])==f).map(p=>[p[2]=='지상'?'dun':'up',p[2]=='지상'?'지상 출구':p[2]+' 계단',p[0],p[1],0]):[]}
  if(t){for(const n of E.NPCS)if(Math.hypot(n.x-t.x,n.y-t.y)<t.r+12){const q=kindOf(n);if(!IC[q])continue;const lab=q=='talk'?n.title.split(' ').pop():q=='hunt'?'게시판':q=='ship'?'여객선':q=='air'?'비행선':n.title.replace(/ · .*/,'');L.push([q,lab,...E.at(n),q=='talk'?3:q=='hunt'?2:1,null,n])}return L}
  for(const q of R[k].t||[])L.push(['town',TW[q].n,TW[q].x,TW[q].y,0,q]);for(const d of DG)if(d[3]==k)L.push([d[0]=='용기의 탑'?'tower':'dun',d[0],d[1],d[2],0]);return L}
/* 글자: 어두운 테두리를 두른 또렷한 글자 */
const FONT=(px,b='bold')=>`${b} ${px}px "Gowun Dodum",sans-serif`;
function text(g,t,x,y,px,col,al='center'){g.font=FONT(px);g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(2.4,px*.26);g.strokeStyle='#120c07';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)}
function arrow(g,x,y,a,r){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(r,0);g.lineTo(-r*.72,r*.7);g.lineTo(-r*.36,0);g.lineTo(-r*.72,-r*.7);g.closePath();g.lineJoin='round';g.lineWidth=r*.52;g.strokeStyle='#120c07';g.stroke();g.fillStyle='#fff';g.fill();g.lineWidth=r*.14;g.strokeStyle='#e2542f';g.stroke();g.restore()}
const face=P=>Math.atan2(P.fy,P.fx);/* fx, fy는 화면 방향 (faceTo) */
/* ---------- 미니맵 ---------- 바탕(C)은 보이는 칸보다 넓게 한 번 그려 두고 옮기기만 함 */
const C=document.createElement('canvas');let CK='',cx0=0,cy0=0,chk=0;
/* 사냥터에서 다른 지역으로 나가는 쪽 (던전에서는 계단과 출구) */
const exits=k=>isD(k)?marks(k).map(m=>({n:m[1],x:m[2],y:m[3],ic:m[0]})):R[k]?R[k].out.map(o=>({n:R[o[0]].n,x:o[1],y:o[2],ic:o[3],k:o[0]})):[];
const TC=new Map();function tag(s,px){const k=s+px;let c=TC.get(k);if(!c){if(TC.size>40)TC.clear();c=document.createElement('canvas');let g=c.getContext('2d');g.font=FONT(px);c.width=Math.ceil(g.measureText(s).width+px*.5);c.height=Math.ceil(px*1.5);g=c.getContext('2d');text(g,s,c.width/2,c.height/2,px,'#ffe9b8');TC.set(k,c)}return c}
function chev(g,x,y,an,c){g.save();g.translate(x,y);g.rotate(an);g.beginPath();g.moveTo(-c*.6,-c);g.lineTo(c*.7,0);g.lineTo(-c*.6,c);g.lineCap=g.lineJoin='round';g.lineWidth=c*1.15;g.strokeStyle='#120c07';g.stroke();g.lineWidth=c*.55;g.strokeStyle='#ffc95e';g.stroke();g.restore()}
let K0=null,EX=[],CH=[]/* 지금 보이는 꺾쇠: [x, y, 나가는 곳] */;
function mini(mx,mm){const now=performance.now();if(now>chk||!cur||!K0||!!lay()!=isD(K0)){chk=now+250;const L=lay(),n=L?DN[L][1]:where();if(n!=cur){cur=n;AH=[];if(!open_)trim();if(!L)img(regOf(cur))}K0=L?dkey():cur;if(L&&NAT&&img(cur))small(cur);EX=exits(K0);if(!EX.length)CH=[];/* 다음 지역 지도는 나가는 길에 가까워지면 미리 받음 */if(R[K0]){const q=E.P();for(const o of R[K0].out)if(Math.hypot(o[1]-q.x,o[2]-q.y)<34&&img(o[0]))small(o[0])}if(!L&&K0!=regOf(cur))small(regOf(cur));if(SML&&R[K0]){const q=E.P();for(const t of R[K0].t||[])if(Math.hypot(TW[t].x-q.x,TW[t].y-q.y)<TW[t].r+20&&img(t))small(t)}if(!L&&DS.size&&!open_)trim()}
  VW=mm.width;const k=K0,W=mm.width,H=mm.height,im=img(k),SR=rOf(k),P=E.P(),Z=E.zoom(),dpr=W/Math.max(60,mm.clientWidth||98),iw=im?im.naturalWidth||im.width:1;
  /* 마을에서는 건물이 보이게 가까이, 사냥터에서는 길이 보이게 넓게, 던전에서는 방과 통로가 보이게 */
  if(isD(k)&&!im){mx.setTransform(1,0,0,1,0,0);mx.fillStyle='#0d0b0c';mx.fillRect(0,0,W,H);return true}
  const view=(TW[k]?1750:isD(k)?3000:3300)/Z,s=W/view,x0=SR[0]*32+OX,y0=SR[2]*16,x1=SR[1]*32+OX,y1=SR[3]*16,vw=view,vh=H/s;
  const px=wx(P.x,P.y),py=wy(P.x,P.y),cl=(v,a,b)=>a>b?(a+b)/2:Math.max(a,Math.min(b,v)),X=cl(px,x0+vw/2,x1-vw/2)-vw/2,Y=cl(py,y0+vh/2,y1-vh/2)-vh/2;
  mx.setTransform(1,0,0,1,0,0);
  if(!im){mx.fillStyle='#17110b';mx.fillRect(0,0,W,H)}else{const cw=Math.ceil(W*1.6),ch=Math.ceil(H*1.6),key=[k,W,H,Z,dpr].join();
    if(key!=CK||X<cx0||Y<cy0||X+vw>cx0+cw/s||Y+vh>cy0+ch/s){CK=key;cx0=X-(cw/s-vw)/2;cy0=Y-(ch/s-vh)/2;if(C.width!=cw||C.height!=ch){C.width=cw;C.height=ch}/* b757: the 0.15 s was the graphics card building a new drawing program for this repaint. The background is put together in ordinary memory and
       handed over as one plain picture, which needs none */const Q=SML?CP||(CP=document.createElement('canvas')):C;if(Q!==C&&(Q.width!=cw||Q.height!=ch)){Q.width=cw;Q.height=ch}const g=Q.getContext('2d',SML?{willReadFrequently:true}:undefined);g.setTransform(1,0,0,1,0,0);g.fillStyle='#14100c';g.fillRect(0,0,cw,ch);
      const q=iw/(x1-x0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.setTransform(s/q,0,0,s/q,(x0-cx0)*s,(y0-cy0)*s);{const b=small(k);if(b&&SM.get(k).nat){/* the browser enlarges a picture file this way whatever it is asked, but a copy as asked: 'low' gives the very same pixels */g.imageSmoothingQuality='low';g.drawImage(b,0,0);g.imageSmoothingQuality='high'}else if(b){g.setTransform(1,0,0,1,0,0);g.drawImage(b,Math.round((x0-cx0)*s),Math.round((y0-cy0)*s))}else g.drawImage(im,0,0)}g.setTransform(1,0,0,1,0,0);
      const r=(TW[k]?5.8:6.4)*dpr;for(const m of marks(k)){if(m[0]=='talk')continue;icon(g,m[0],(wx(m[2],m[3])-cx0)*s,(wy(m[2],m[3])-cy0)*s-(TW[k]?r*.6:0),r)}for(const e of EX)if(e.ic&&!isD(k))icon(g,e.ic,(wx(e.x,e.y)-cx0)*s,(wy(e.x,e.y)-cy0)*s,r);if(Q!==C)C.getContext('2d').drawImage(Q,0,0)/* all of it is opaque */}
    mx.imageSmoothingEnabled=false;mx.drawImage(C,-Math.round((X-cx0)*s),-Math.round((Y-cy0)*s))}
  /* 나가는 길 표시: 화면 안이면 그 자리에, 밖이면 그쪽 가장자리에. 가까운 곳은 지역 이름도 씀 */
  if(EX.length){const ax=(px-X)*s,ay=(py-Y)*s,m=7*dpr,big=mm.clientWidth>200,L=[];for(const e of EX){const a=(wx(e.x,e.y)-X)*s,b=(wy(e.x,e.y)-Y)*s,dx=a-ax,dy=b-ay;L.push([dx*dx+dy*dy,e,a,b,dx,dy])}L.sort((a,b)=>a[0]-b[0]);const put=[];let nm=0;CH=[];
    for(const[d,e,a,b,dx,dy]of L){const inn=a>m&&b>m&&a<W-m&&b<H-m;let x=a,y=b;if(!inn){const t=Math.min(dx>0?(W-m-ax)/dx:dx<0?(m-ax)/dx:9,dy>0?(H-m-ay)/dy:dy<0?(m-ay)/dy:9);x=ax+dx*t;y=ay+dy*t}
      if(put.some(p=>Math.abs(p[0]-x)<p[2]+m&&Math.abs(p[1]-y)<p[3]+m))continue;put.push([x,y,m*.8,m*.8]);CH.push([x/dpr,y/dpr,e]);if(!(inn&&e.ic))chev(mx,x,y,Math.atan2(dy,dx),3.4*dpr);
      if(nm<(big?4:2)&&!put.some(p=>p[4]==e.n)){const c=tag(e.n,Math.round((big?11:10)*dpr)),h=c.height;let lx=x-c.width/2,ly=y+(y>H/2?-h-m*.55:m*.55);lx=Math.max(2*dpr,Math.min(W-c.width-2*dpr,lx));const cx=lx+c.width/2,cy=ly+h/2;if(!put.some(p=>p[4]&&Math.abs(p[0]-cx)<p[2]+c.width/2&&Math.abs(p[1]-cy)<p[3]+h/2)&&!(Math.abs(cx-ax)<c.width/2+m&&Math.abs(cy-ay)<h/2+m)){mx.drawImage(c,Math.round(lx),Math.round(ly));put.push([cx,cy,c.width/2,h/2,e.n]);nm++}}}}
  arrow(mx,(px-X)*s,(py-Y)*s,face(P),6.2*dpr);
  /* 가는 골드 테두리 */const l=Math.max(1,Math.round(dpr));mx.strokeStyle='#120c07';mx.lineWidth=l*2;mx.strokeRect(0,0,W,H);mx.strokeStyle='#b8925a';mx.lineWidth=l;mx.strokeRect(l*1.5,l*1.5,W-l*3,H-l*3);return true}
/* ---------- 지도 창 ---------- */
let open_=false,ov=null,cv=null,view='world',Zm=1,px_=0,py_=0,hits=[],B=document.createElement('canvas'),BK='',info=null,raf=0,LV=null,pick=null/* 세계 지도에서 고른 지역 */,sel=null/* 고른 상점 */,exit_=null/* 미니맵에서 누른 출입구 */,card_=false;
/* 지역 레벨: 지금 사는 몬스터에서 한 번만 셈 (한 지역에서 4%보다 적은 종류와 보스는 뺌) */
function levels(){if(LV)return LV;const c={};for(const m of E.mobs){if(m.lay||m.t.guard||m.tmp||m.t.boss)continue;const k=regAt(m.hx-(m.pk?1e5:0)/* 던전에 있는 동안 비켜 둔 값 */,m.hy);if(!k)continue;const o=c[k]||(c[k]={n:0,t:new Map()});o.n++;o.t.set(m.t,(o.t.get(m.t)||0)+1)}
  LV={};for(const k in c)LV[k]=sum(c[k]);return LV}
const sum=c=>{const L=[...c.t].filter(e=>e[1]>=c.n*.04).sort((a,b)=>b[1]-a[1]),v=L.map(e=>e[0].lv);return{lo:Math.min(...v),hi:Math.max(...v),m:L.slice(0,5).map(e=>[e[0].name,e[0].lv]).sort((a,b)=>a[1]-b[1])}};
/* 던전 층의 레벨: 그 층에 실제로 놓인 몬스터 (보스는 뺌) */
function dunLv(k){const l=+k[1],f=+k[3],G=E.dng(),c={n:0,t:new Map()};for(const m of E.mobs)if(m.lay==l&&!m.tmp&&!m.t.boss&&G.f(m.hx-(m.pk?1e5:0),m.hy)==f){c.n++;c.t.set(m.t,(c.t.get(m.t)||0)+1)}return c.n?sum(c):null}
const shut=k=>!!(E.shut&&E.shut(k));/* 아직 열지 않은 지역 */
const lvT=k=>{const l=levels()[k];return shut(k)?'아직 열리지 않음':l?`Lv ${l.lo}~${l.hi}`:''};
const css=`#map2Ov{padding:0;overflow:hidden;background:#0b0806;touch-action:none}#map2Ov .mW{position:relative;flex:1;display:flex;flex-direction:column;min-width:0;background:#17110b;border:1px solid #b8925a;box-shadow:inset 0 0 0 2px #17110b,inset 0 0 0 3px #5a4426;box-sizing:border-box}
#map2Ov .mH{display:flex;align-items:center;gap:8px;padding:5px max(8px,env(safe-area-inset-right)) 5px max(12px,env(safe-area-inset-left));background:linear-gradient(#3a2a1a,#241910);border-bottom:1px solid #b8925a;min-height:44px;box-sizing:border-box}
#map2Ov h3{margin:0;font:400 20px/1.1 'SonmatUI','Gowun Batang',serif;letter-spacing:.04em;color:#f1d48a;white-space:nowrap}#map2Ov .mL{font:700 13px/1 'Gowun Dodum',sans-serif;color:#e6d6b4;white-space:nowrap}#map2Ov .mT,#map2Ov .mF:not(:empty){margin-left:auto}#map2Ov .mF:not(:empty)+.mT{margin-left:0}#map2Ov .mT{display:flex;gap:4px}
#map2Ov button{font:700 13px/1 'Gowun Dodum',sans-serif;min-height:34px;min-width:40px;padding:0 12px;border-radius:5px;border:1px solid #7d6238;background:#2a1e13;color:#e9d9b6;cursor:pointer;white-space:nowrap;touch-action:manipulation}#map2Ov button.on{background:#b8925a;border-color:#e2c083;color:#1c1209}#map2Ov button:active{filter:brightness(1.25)}
#map2Ov .mB{position:relative;flex:1;min-height:0}#map2Ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#map2Ov .mF{display:flex;gap:4px}#map2Ov .mF:empty{display:none}#map2Ov .mZ{position:absolute;right:max(8px,env(safe-area-inset-right));bottom:8px;display:flex;flex-direction:column;gap:4px}#map2Ov .mZ button{width:40px;padding:0;min-height:38px;font-size:18px;background:#2a1e13f2}#map2Ov .mZ .me{font-size:11px;line-height:1.15;white-space:normal}
#map2Ov .mI{position:absolute;left:max(8px,env(safe-area-inset-left));bottom:8px;width:max-content;max-width:min(310px,42%);max-height:calc(100% - 64px);overflow:auto;box-sizing:border-box;touch-action:pan-y;padding:8px 10px;border-radius:5px;border:1px solid #b8925a;background:#1c140cf5;color:#eadcbd;font:13px/1.4 'Gowun Dodum',sans-serif;word-break:keep-all}#map2Ov .mI.rt{left:auto;right:calc(max(8px,env(safe-area-inset-right)) + 48px)}#map2Ov .mI[hidden]{display:none}#map2Ov .mI b{display:block;font:400 17px/1.25 'SonmatUI','Gowun Batang',serif;color:#f1d48a}#map2Ov .mI em{font-style:normal;font-weight:700;color:#fff3d4}#map2Ov .mI dl{margin:4px 0 0;display:grid;grid-template-columns:auto 1fr;gap:4px 10px}#map2Ov .mI dt{color:#c9ab74;white-space:nowrap}#map2Ov .mI dd{margin:0;color:#f3e8cf}#map2Ov .mI dd span{white-space:nowrap}#map2Ov .mI .mg{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}#map2Ov .mI button{min-height:32px}
#map2Ov .mI .fa{display:grid;gap:4px;margin-top:6px}#map2Ov .mI .fa button{display:flex;align-items:center;gap:8px;text-align:left;white-space:normal;line-height:1.3;padding:5px 8px;min-height:38px;background:#241a11}#map2Ov .mI .fa svg{width:24px;height:24px;flex:none;border-radius:50%;border:1.5px solid;background:#17110b;padding:2px;box-sizing:border-box}#map2Ov .mI .fa small{display:block;font-weight:400;font-size:12px;color:#d8c7a2}#map2Ov .mI .fa .on small{color:#3a2914}#map2Ov .mI .fa button.on{background:#b8925a}
/* 폰 세로: 위는 지도, 아래는 지역 정보. 빈 검은 자리가 없음 */
#map2Ov.tall .mH{flex-wrap:wrap}#map2Ov.tall .x{order:1;margin-left:auto}#map2Ov.tall .bi{display:none}#map2Ov.tall .mT,#map2Ov.tall .mF{order:2;margin:0;flex:1 1 100%}#map2Ov.tall .mT button,#map2Ov.tall .mF button{flex:1}
#map2Ov.tall.wd .mB{height:min(36%,64vw)}#map2Ov.tall .mL{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;line-height:1.3}#map2Ov.tall.wd .mZ{flex-direction:row}#map2Ov.tall .mB{flex:none;height:46%;border-bottom:1px solid #b8925a}#map2Ov.tall .mI{position:static;flex:1;min-height:0;width:auto;max-width:none;max-height:none;border:0;border-radius:0;background:#1c140c;padding:12px 14px calc(12px + env(safe-area-inset-bottom));font-size:14.5px;line-height:1.5}#map2Ov.tall .mI b{font-size:20px}#map2Ov .mI hr{border:0;border-top:1px solid #5a4426;margin:14px 0}#map2Ov .mI .no{margin:8px 0 0;color:#d8c7a2}#map2Ov .lg{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 0 8px;font-size:12.5px;color:#e6d6b4}#map2Ov .lg span{display:flex;align-items:center;gap:4px}#map2Ov .lg svg{width:18px;height:18px;border-radius:50%;border:1px solid;background:#17110b;padding:1px;box-sizing:border-box}#map2Ov.tall .mI dl{gap:0}#map2Ov.tall .mI dt,#map2Ov.tall .mI dd{padding:7px 0;border-bottom:1px solid #3d2d1b}#map2Ov.tall .mI dt{padding-right:14px}#map2Ov.tall .mI .mg button{min-height:42px;flex:1 1 auto}
@media (min-width:1000px) and (min-height:600px){#map2Ov:not(.fs){padding:28px;background:#0b0806d9}#map2Ov .mW{max-width:1500px;margin:auto;height:100%}#map2Ov h3{font-size:24px}#map2Ov .mL{font-size:15px}#map2Ov button{font-size:14px}#map2Ov .mI{font-size:14px}}
/* 접은 미니맵(폰 가로)을 조금 크게: 98x52 -> 144x77. 화면이 낮아 아래 둥근 단추에 닿으면 room()이 --m2h 를 줄이고, 그래도 모자라면 단추 왼쪽에 놓음 */
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mapbox{--h:var(--m2h,77px);grid-template-columns:42px calc(var(--h)*1.8705);grid-template-rows:var(--h)}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mapbox #mm{width:calc(var(--h)*1.8705)!important;height:var(--h)!important}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #zRow2{width:42px;grid-template-rows:repeat(2,calc((var(--h) - 3px)/2))}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mmBig,html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mmZB button{height:calc((var(--h) - 3px)/2)}
html.ui3.map2 body.touch.dock:not(.port).mmTight:not(.mmBig) #mapwrap{right:var(--m2r,env(safe-area-inset-right,0px))}
html.map2 #mm{cursor:pointer}`;
let resetMapTouches;
function ui(){if(ov)return;const s=document.createElement('style');s.textContent=css;document.head.append(s);document.documentElement.classList.add('map2');
  ov=document.createElement('div');ov.className='ov';ov.id='map2Ov';ov.hidden=true;ov.innerHTML='<div class="mW"><div class="mH"><h3></h3><span class="mL"></span><div class="mF"></div><div class="mT"><button type="button" data-v="town">마을</button><button type="button" data-v="reg">지역</button><button type="button" data-v="world">세계</button></div><button type="button" class="bi">정보</button><button type="button" class="x">닫기</button></div><div class="mB"><canvas></canvas><div class="mZ"><button type="button" class="me">내<br>위치</button><button type="button" aria-label="지도 확대">+</button><button type="button" aria-label="지도 축소">−</button></div></div><div class="mI" hidden></div></div>';
  $('manOv').after(ov);cv=ov.querySelector('canvas');info=ov.querySelector('.mI');ov.querySelector('.x').onclick=()=>E.closeUI();ov.querySelector('.bi').onclick=()=>{E.click();card_=!card_;sel=exit_=null;panel()};
  ov.querySelector('.mF').onclick=e=>{const k=e.target.dataset&&e.target.dataset.f;if(k){E.click();go(k)}};
  info.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;E.click();const d=b.dataset;if(d.go)go(d.go);else if(d.me)me.onclick();else if(d.m){const m=marks(view).filter(m=>m[0]!='talk')[+d.m];sel=sel&&sel[1]==m[1]?null:m;if(sel&&Zm>1.01)center(m[2],m[3]);panel()}});
  ov.querySelector('.mT').onclick=e=>{const v=e.target.dataset&&e.target.dataset.v;if(!v)return;E.click();const b=tabRegion();go(v=='world'?'world':v=='reg'?b:(R[b].t||[])[0]||b)};
  const[me,p,m]=ov.querySelectorAll('.mZ button');me.onclick=()=>{E.click();const k=view=='world'?view:lay()?dkey():where();if(k!=view)go(k);if(Zm<1.5)Zm=view=='world'?2:1.6;const p=isD(view)?[E.P().x,E.P().y]:pos0();pick=null;center(...p);panel()};p.onclick=()=>zoom(1.5);m.onclick=()=>zoom(1/1.5);
  const tp=new Map();let mv=0,d0=0,z0=1;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  const rebasePinch=()=>{
    if(tp.size!==2)return;
    const [a,b]=tp.values();
    d0=Math.hypot(a[0]-b[0],a[1]-b[1])||1;
    z0=Zm;mv=99;
  };
  resetMapTouches=()=>{tp.clear();mv=0;d0=0;z0=Zm};
  addEventListener('blur',resetMapTouches);
  addEventListener('visibilitychange',()=>{if(document.hidden)resetMapTouches()},true);
  cv.addEventListener('pointerdown',e=>{if(e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}tp.set(e.pointerId,pos(e));if(tp.size===1)mv=0;else rebasePinch();e.stopPropagation()});
  cv.addEventListener('pointermove',e=>{const o=tp.get(e.pointerId);if(!o)return;const n=pos(e);tp.set(e.pointerId,n);if(tp.size==1){mv+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(mv>7){const f=fit();px_-=(n[0]-o[0])/f.s;py_-=(n[1]-o[1])/f.s;paint()}}else if(tp.size==2){const[a,b]=[...tp.values()];zoom(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0/Zm,[(a[0]+b[0])/2,(a[1]+b[1])/2])}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{
    const o=tp.get(e.pointerId);
    if(!o)return;
    tp.delete(e.pointerId);
    rebasePinch();
    if(ev==='pointerup'&&mv<=7&&!tp.size){
      const n=pos(e);
      // 마지막 move 뒤 손을 뗄 때까지의 거리도 같은 탭 한도에 포함한다.
      if(mv+Math.hypot(n[0]-o[0],n[1]-o[1])<=7)tap(n)
    }
  });
  cv.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();if(!e.deltaY)return;zoom(e.deltaY<0?1.2:1/1.2,pos(e))},{passive:false});addEventListener('resize',()=>{if(open_){shape();head();panel();paint()}})}
/* 화면 맞춤: 지도 전체가 들어가는 배율 x 확대 */
const FR=[-3200,900,41400,21900],/* 세계 지도에서 땅이 있는 자리 */sheetR=()=>{if(view=='world')return WD.rect;const r=rOf(view);return[r[0]*32+OX,r[2]*16,r[1]*32+OX,r[3]*16]},rect=()=>view=='world'?FR:sheetR(),isTall=()=>ov.clientHeight>ov.clientWidth*1.1;
function shape(){ov.classList.toggle('tall',isTall());ov.classList.toggle('wd',view=='world')}
function base0(){const w=cv.clientWidth||1,h=cv.clientHeight||1,r=rect(),a=Math.min(w/(r[2]-r[0]),h/(r[3]-r[1])),b=Math.max(w/(r[2]-r[0]),h/(r[3]-r[1]));return{w,h,r,a,b,s:view=='world'||isD(view)?a:Math.min(b,a*(TW[view]?1.35:1.06))}}
function fit(){const{w,h,r,s:s0}=base0(),s=s0*Zm,vw=w/s,vh=h/s,cl=(v,p,q,n)=>q-p<=n?(p+q)/2:Math.max(p+n/2,Math.min(q-n/2,v));const o=isD(view)&&Zm>1.01?vw*.25:0;/* 던전 끝 방에 있어도 내 화살표가 단추에 가리지 않게 */px_=cl(px_,r[0]-o,r[2]+o,vw);py_=cl(py_,r[1],r[3],vh);return{w,h,s,x:px_-vw/2,y:py_-vh/2,r}}
function zoom(k,at){const f=fit(),z=Math.max(1,Math.min(view=='world'?5:4,Zm*k));at=at||[f.w/2,f.h/2];const X=f.x+at[0]/f.s,Y=f.y+at[1]/f.s;Zm=z;const w=f.w,h=f.h;px_=X;py_=Y;const g=fit();px_=X-(at[0]-w/2)/g.s;py_=Y-(at[1]-h/2)/g.s;paint()}
function center(x,y){px_=wx(x,y);py_=wy(x,y);paint()}
const go_=k=>go(k);function go(k){if(resetMapTouches)resetMapTouches();view=k;sel=exit_=null;shape();const t=isTall(),o=base0(),r=rect(),home=lay()?dkey():where();if(k!='world')pick=null;/* 폰 세로: 지도 칸을 빈틈없이 채우고 내 주위부터. 축소하면 전체 */Zm=!t?1:k=='world'?1:Math.min(2.6,Math.max(1,o.b/o.s));px_=(r[0]+r[2])/2;py_=(r[1]+r[3])/2;
  if(TW[k]){px_=wx(TW[k].x,TW[k].y);py_=wy(TW[k].x,TW[k].y)}if(t&&(k=='world'||k==home||k==regOf(home))){const p=isD(k)?[E.P().x,E.P().y]:pos0();px_=wx(...p);py_=wy(...p)}
  if(!isD(k))img(k=='world'?'world2':k,()=>{if(open_&&view==k)paint()});head();panel();paint()}
function tabRegion(){return regOf(view=='world'?pick||where():view)}
function syncTownTab(){ov.querySelector('[data-v="town"]').hidden=!!lay()||!R[tabRegion()]?.t?.length}
function head(){const h=ov.querySelector('h3'),l=ov.querySelector('.mL'),D_=lay();h.textContent=name(view);l.textContent=view=='world'?'지역을 누르면 정보가 나와요':isD(view)?(view==dkey()?'지금 있는 층':'다른 층'):TW[view]?/* 안전지역은 게임이 쓰는 판정 그대로, 내가 이 마을에 있을 때만 */where()!=view?'마을':E.safe()?'지금 안전지역 안':'지금 안전지역 밖':(shut(view)?'':'몬스터 ')+lvT(view);
  /* 던전에서는 층 단추 */let f='';if(D_)for(let i=1;i<=DN[D_][2];i++)f+=`<button type="button" data-f="d${D_}_${i}"${view=='d'+D_+'_'+i?' class="on"':''}>${i}층${dkey()=='d'+D_+'_'+i?' · 현재':''}</button>`;ov.querySelector('.mF').innerHTML=f;
  for(const b of ov.querySelectorAll('[data-v]')){const v=b.dataset.v;b.classList.toggle('on',v=='world'?view=='world':v=='town'?!!TW[view]:!!R[view])}}
/* 겹치지 않는 자리에만 이름을 씀 */
function placer(){const put=[];return(x,y,w,h,force)=>{const b=[x-w/2,y-h/2,x+w/2,y+h/2];if(!force&&put.some(p=>b[0]<p[2]&&b[2]>p[0]&&b[1]<p[3]&&b[3]>p[1]))return false;put.push(b);return true}}
function paint(){if(!open_||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(open_)draw()})}
function poly(g,k,f){const p=WD.poly[k];g.beginPath();const n=p.length/2,q=i=>{i=(i%n)*2;return[(wx(p[i],p[i+1])-f.x)*f.s,(wy(p[i],p[i+1])-f.y)*f.s]};for(let i=0;i<n;i++){/* 짧은 톱니는 둥글게, 긴 직선 경계는 그대로 */const a=q(i),b=q(i+1),c=q(i+2),l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1]),u=Math.min(.5,14/l),v=Math.min(.5,14/m);if(!i)g.moveTo(b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u);else g.lineTo(b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u);g.quadraticCurveTo(b[0],b[1],b[0]+(c[0]-b[0])*v,b[1]+(c[1]-b[1])*v)}g.closePath()}
function route(g,f,L,col){g.beginPath();L.forEach(([x,y],i)=>{const X=(wx(x,y)-f.x)*f.s,Y=(wy(x,y)-f.y)*f.s;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.lineCap='round';g.setLineDash([]);g.lineWidth=4;g.strokeStyle='#120c07aa';g.stroke();g.setLineDash([6,6]);g.lineWidth=2;g.strokeStyle=col;g.stroke();g.setLineDash([])}
/* 바탕+이름은 옆 캔버스(B)에 그려 두고, 내 화살표만 다시 그림 */
let hitView=null;
function base(f,dpr){const g=B.getContext('2d'),W=Math.round(f.w*dpr),H=Math.round(f.h*dpr);if(B.width!=W||B.height!=H){B.width=W;B.height=H}g.setTransform(1,0,0,1,0,0);g.fillStyle=view=='world'?WD.bg:isD(view)?'#0d0b0c':'#14100c';g.fillRect(0,0,W,H);hits=[];hitView=view;
  const im=img(view=='world'?'world2':view),sr=sheetR();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(im){const q=f.s*(sr[2]-sr[0])/(im.naturalWidth||im.width)*dpr;g.setTransform(q,0,0,q,(sr[0]-f.x)*f.s*dpr,(sr[1]-f.y)*f.s*dpr);g.drawImage(im,0,0)}g.setTransform(dpr,0,0,dpr,0,0);
  if(!im)text(g,'지도를 펼치는 중…',f.w/2,f.h/2,15,'#e6d6b4');
  const X=(x,y)=>(wx(x,y)-f.x)*f.s,Y=(x,y)=>(wy(x,y)-f.y)*f.s,big=f.w>1000&&f.h>560,fz=big?15:12.5,ir=big?13:10.5,put=placer(),here=where();{/* 오른쪽 아래 단추 자리에는 이름을 쓰지 않음 */const z=ov.querySelector('.mZ'),w=z.offsetWidth+8,q=z.offsetHeight+8;put(f.w-w/2-3,f.h-q/2-3,w,q,true)}
  if(view=='world'){const hk=regOf(here),tiny=f.s*42240<520/* 폰 세로 전체 보기: 지역 이름만 */,rt=E.routes();route(g,f,rt.ship1,'#bfeeff');route(g,f,rt.ship2,'#bfeeff');route(g,f,rt.air,'#ffd873');
    /* 지금 지역은 금색, 고른 지역은 흰색 테두리 */
    const ring=(k,c,w)=>{poly(g,k,f);g.lineJoin='round';g.lineWidth=w+3;g.strokeStyle='#120c07b0';g.stroke();g.lineWidth=w;g.strokeStyle=c;g.stroke()};if(pick&&pick!=hk)ring(pick,'#ffffff',2.4);ring(hk,'#ffcf5a',2.8);
    for(const[k,x,y]of[['ship',...rt.s1],['ship',...rt.s2],['ship',...rt.s3],['air',...rt.a]]){const a=X(x,y),b=Y(x,y);if(!tiny)put(a,b,ir*1.7,ir*1.7,true);icon(g,k,a,b,ir*(tiny?.55:.78))}
    if(!isTall())put(38,ir*6+18,84,ir*12+24,true);/* 범례 자리 */const mp=pos0();put(X(...mp),Y(...mp),ir*2,ir*2,true);
    for(const L of[TW,DG])for(const k in L){const o=L[k],a=X(...(L==TW?[o.x,o.y]:[o[1],o[2]])),b=Y(...(L==TW?[o.x,o.y]:[o[1],o[2]]));if(tiny)put(a,b,ir*1.1,ir*1.1,true);else put(a,b+fz*.75,fz*1.2,fz*1.2,true)}
    for(const k in R){/* 자리가 없으면 레벨을 빼고 작게라도 이름은 꼭 씀 */for(const sm of tiny?[1]:[0,1]){const a=R[k].at,F=tiny?11.5:sm?12.5:fz+(big?5:3);g.font=FONT(F);const n=R[k].n,l=lvT(k),w=Math.max(g.measureText(n).width,sm?0:70)+(tiny?2:6),h=F*(sm?1.1:2.35),ox=X(...a);let ok=ox<-w*.3||ox>f.w+w*.3;if(!ok)for(const[dx,dy]of[[0,0],[0,-.6],[0,.6],[0,-1],[0,1],[.4,0],[-.4,0],[.4,.7],[-.4,.7],[.4,-.7],[-.4,-.7],[0,1.5],[0,-1.5],[.25,1],[-.25,1],[.25,-1],[-.25,-1]]){const x=Math.max(w/2+3,Math.min(f.w-w/2-3,ox+dx*w)),y=Y(...a)+dy*h;if(!put(x,y,w,h))continue;text(g,n,x,sm?y:y-F*.52,F,k==hk?'#ffdc7a':'#fff8e8');if(!sm)text(g,l,x,y+F*.62,F*.86,'#ffe2a6');ok=true;break}if(ok)break}}
    /* 마을과 던전: 그림 바로 아래에 작은 아이콘과 이름 */
    const pin=(ic,n,x,y,c,fn)=>{const F=fz*.96,r=tiny?ir*.6:F*.64;hits.push([x,y-ir,24,fn,24,y+(tiny?0:r*1.2),r]);icon(g,ic,x,y+(tiny?0:r*1.2),r);if(tiny)return;g.font=FONT(F);const w=g.measureText(n).width+4,y0=y+r*1.2;for(const[a,b]of[[x,y0+r+F*.62],[x+r+w/2+1,y0],[x-r-w/2-1,y0],[x,y0-r-F*.62]])if(a-w/2>2&&a+w/2<f.w-2&&put(a,b,w,F*1.1)){text(g,n,a,b,F,c);return}};
    for(const t in TW){const w=TW[t];pin('town',w.n,X(w.x,w.y),Y(w.x,w.y),'#ffe9b0',()=>card(w.k,t))}
    for(const d of DG)pin(d[0]=='용기의 탑'?'tower':'dun',d[0].replace('어둠의 ',''),X(d[1],d[2]),Y(d[1],d[2]),'#ecdcff',()=>card(d[3]));
    /* 범례 */
    if(!isTall())[['town','마을'],['dun','던전'],['ship','여객선 길','#bfeeff'],['air','비행선 길','#ffd873'],['','걸어가는 길']].forEach(([k,n,c],i)=>{const x=ir+10,y=ir+10+i*(ir*2+5);if(k)icon(g,k,x,y,ir*.8);else{g.lineCap='round';for(const[w,q]of[[6,'#3a2814'],[3.4,'#e2c48c']]){g.beginPath();g.moveTo(x-ir*.8,y+2);g.quadraticCurveTo(x,y-4,x+ir*.8,y);g.lineWidth=w;g.strokeStyle=q;g.stroke()}}text(g,n,x+ir+4,y,fz*.96,'#f0e2c2','left')});
    return}
  const ML=marks(view).sort((a,b)=>a[4]-b[4]),up=TW[view]?ir*.5:0;for(const m of ML)if(m[0]!='talk')put(X(m[2],m[3]),Y(m[2],m[3])-up,ir*1.9,ir*1.9,true);
  /* 다른 지역으로 이어지는 자리: 화살표 꼬리표. 지도 밖이면 가장자리에 붙임 */
  if(R[view]){const ct=R[view].at;for(const[k,x,y,how]of R[view].out){const n=(how=='ship'?'여객선 · ':how=='air'?'비행선 · ':'')+R[k].n;g.font=FONT(fz);const w=g.measureText(n).width+(how?14:28),h=fz+9;let a=X(x,y),b=Y(x,y);if(a<-8||b<-8||a>f.w+8||b>f.h+8)continue;const an=Math.atan2(wy(x,y)-wy(...ct),wx(x,y)-wx(...ct)),qx=a,qy=b;if(how){icon(g,how,qx,qy,ir);put(qx,qy,ir*2,ir*2,true)}
      let ok=false;for(const e of[1,1.5,2.1,.4,-1,-1.6]){a=qx+Math.cos(an)*e*(w*.5+(how?ir:0));b=qy+Math.sin(an)*e*(h+(how?ir*.4:0));a=Math.max(w/2+4,Math.min(f.w-w/2-52,a));b=Math.max(h/2+4,Math.min(f.h-h/2-4,b));if(put(a,b,w,h)){ok=true;break}}if(!ok)continue;
      g.beginPath();g.roundRect(a-w/2,b-h/2,w,h,4);g.fillStyle='#1c140c';g.fill();{const s=exit_&&exit_.x==x&&exit_.y==y;g.lineWidth=s?2.4:1;g.strokeStyle=s?'#fff':'#d9b878'}g.stroke();g.font=FONT(fz);g.textAlign='left';g.textBaseline='middle';g.fillStyle='#ffe9b8';g.fillText(n,a-w/2+7,b+.5);if(!how){/* 나가는 쪽 꺾쇠 (흰 화살표는 나에게만 씀) */g.save();g.translate(a+w/2-12,b);g.rotate(an);const c=fz*.32;g.beginPath();g.moveTo(-c*.6,-c);g.lineTo(c*.7,0);g.lineTo(-c*.6,c);g.lineWidth=2.4;g.lineCap=g.lineJoin='round';g.strokeStyle='#ffc95e';g.stroke();g.restore()}hits.push([a,b,w/2+4,()=>go(k),h/2+8])}}
  for(const m of ML){const x=X(m[2],m[3]),y=Y(m[2],m[3])-up;if(m[0]=='talk'){if(Zm<1.4&&!big||!put(x,y,ir*1.2,ir*1.2))continue;icon(g,'talk',x,y,ir*.62)}else{icon(g,m[0],x,y,ir);if(sel&&sel[1]==m[1]){g.beginPath();g.arc(x,y,ir+4,0,6.283);g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}}if(x<-4||x>f.w+4||y<-4||y>f.h+4)continue;const F=m[0]=='talk'?fz*.88:fz*(m[4]?1:1.08);g.font=FONT(F);const w=g.measureText(m[1]).width+4;for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0],[1,.7],[-1,.7]]){const a=x+dx*(w/2+ir+1),b=y+dy*(ir+F*.6);if(x>0&&x<f.w&&(a-w/2<1||a+w/2>f.w-1))continue;if(!put(a,b,w,F+1))continue;text(g,m[1],a,b,F,m[0]=='talk'?'#ded6c2':m[4]?'#fff6e2':'#ffe08a');break}if(m[5])hits.push([x,y,22,()=>go(m[5])]);else if(m[6]&&m[0]!='talk')hits.push([x,y,20,()=>{sel=m;panel()}])}
  if(R[view])for(const[n,x,y]of R[view].in){const F=fz*1.04;g.font=FONT(F);const w=g.measureText(n).width+6,b=Y(x,y);let a=X(x,y);if(a>-w/2&&a<f.w+w/2)a=Math.max(w/2+4,Math.min(f.w-w/2-4,a));for(const dy of[0,-1.2,1.2,-2.2,2.2])if(put(a,b+dy*F,w,F+3)){text(g,n,a,b+dy*F,F,'#f0ead8');break}}}
function draw(){const f=fit(),dpr=Math.min(3,window.devicePixelRatio||1),key=[view,f.w,f.h,f.s.toFixed(6),f.x.toFixed(1),f.y.toFixed(1),pick,sel&&sel[1],exit_&&exit_.x,!!img(view=='world'?'world2':view),document.fonts?.status].join();if(key!=BK){BK=key;base(f,dpr)}
  if(cv.width!=B.width||cv.height!=B.height){cv.width=B.width;cv.height=B.height}const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(B,0,0);g.setTransform(dpr,0,0,dpr,0,0);
  const P=E.P(),l=lay();if(isD(view)&&view!=dkey())return;const p=isD(view)?[P.x,P.y]:pos0(),X=wx(...p),Y=wy(...p);
  const a=(X-f.x)*f.s,b=(Y-f.y)*f.s;if(a>-20&&b>-20&&a<f.w+20&&b<f.h+20)arrow(g,a,b,face(P),f.w>1000?13:10.5)}
/* ---- 설명 칸 ---- 폰 세로는 지도 아래, 나머지는 왼쪽 아래 카드. 레벨과 몬스터는 게임에 실제로 놓인 몬스터에서 읽음 */
const svg=k=>`<svg viewBox="0 0 24 24" style="color:${IC[k][0]}"><path fill="currentColor" d="${IC[k][1]}"/></svg>`,rows=L=>'<dl>'+L.filter(e=>e[1]).map(e=>`<dt>${e[0]}</dt><dd>${e[1]}</dd>`).join('')+'</dl>',sp=L=>L.map(s=>`<span>${s}</span>`).join(', ');
const desc=m=>m[0]=='ship'?view=='t_hv'?'화염의 섬으로 가는 배를 타요. 배표도 팔아요.':'바람항으로 가는 배를 타요. 배표도 팔아요.':m[0]=='air'?shut('ice')?'서리 왕국으로 가는 비행선이 준비 중이에요.':(view=='t_ik'?'여명의 들로':'서리 왕국으로')+' 가는 비행선을 타요. 탑승권도 팔아요.':WHAT[m[0]];
function regInfo(k,w){const l=levels()[k],me=E.P().lv,o=R[k].out,near=[...new Set(o.filter(e=>!e[3]).map(e=>R[e[0]].n))],tr=o.filter(e=>e[3]).map(e=>(e[3]=='ship'?'여객선':'비행선')+' → '+R[e[0]].n+(shut(e[0])?' (준비 중)':''));
  if(shut(k))return`<b>${R[k].n}</b>`+rows([['안내','아직 열리지 않은 지역이에요. 최고 레벨이 더 열릴 때 새 지역으로 만날 수 있어요.']]);
  return`<b>${R[k].n}</b>`+rows([['권장 레벨',l?`<em>Lv ${l.lo}~${l.hi}</em> · 내 레벨 ${me}`:''],['주요 몬스터',l?sp(l.m.map(m=>`${m[0]} Lv ${m[1]}`)):''],['마을',R[k].t?R[k].t.map(q=>TW[q].n).join(', '):''],['던전',DG.filter(d=>d[3]==k).map(d=>d[0]).join(', ')],['주변 지역',near.length?sp(near):''],['교통수단',tr.join('<br>')]])+(w?`<div class="mg"><button type="button" class="on" data-go="${w}">${TW[w]?'마을':'지역'} 지도 보기</button></div>`:'')}
function panel(){syncTownTab();const t=isTall(),was=info.scrollTop,vk=view+(pick||'');let h='',leg='';const back=t?'<div class="mg"><button type="button" data-me="1">내 위치로 돌아가기</button></div>':'';
  if(view=='world'){const k=pick||(t||card_?regOf(where()):null);if(k)h=regInfo(k,(pick&&pickT)||k);if(t)leg='<p class="lg">'+[['town','마을'],['dun','던전'],['ship','여객선 길'],['air','비행선 길']].map(e=>`<span>${svg(e[0])}${e[1]}</span>`).join('')+'</p>'}
  else if(R[view]){if(exit_){const k=exit_.k;h=`<b>${exit_.ic=='ship'?'여객선 타는 곳':exit_.ic=='air'?'비행선 타는 곳':'나가는 길'} → ${R[k].n}</b>`+rows([['권장 레벨',shut(k)?lvT(k):levels()[k]?`<em>${lvT(k)}</em> · 내 레벨 ${E.P().lv}`:'']])+`<div class="mg"><button type="button" class="on" data-go="${k}">${R[k].n} 지도 보기</button></div>`+(t?'<hr>'+regInfo(view):'')}else if(t||card_)h=regInfo(view)}
  else if(TW[view]){const L=marks(view).filter(m=>m[0]!='talk');if(t||card_)h=`<b>${name(view)} 시설</b><div class="fa">`+L.map((m,i)=>`<button type="button" data-m="${i}"${sel&&sel[1]==m[1]?' class="on"':''}>${svg(m[0])}<span>${m[1]}<small>${desc(m)}</small></span></button>`).join('')+'</div>'+(L.some(m=>/weapon|armor|potion|skill|acc/.test(m[0]))?'':'<p class="no">이 마을에는 아직 상점이 없어요.</p>');else if(sel)h=`<b>${sel[1]}</b>${sel[6]&&!/ship|air|hunt/.test(sel[0])?`<em>${sel[6].name}</em> · `:''}${desc(sel)}`}
  else if((t||card_)&&lay()){const l=dunLv(view);h=`<b>${name(view)}</b>`+rows([['권장 레벨',l?`<em>Lv ${l.lo}~${l.hi}</em> · 내 레벨 ${E.P().lv}`:''],['주요 몬스터',l?sp(l.m.map(m=>`${m[0]} Lv ${m[1]}`)):''],['이어지는 곳',marks(view).map(m=>m[1]).join(', ')],['바깥 지역',R[DN[view[1]][1]].n],['전체 층',DN[view[1]][2]+'층']])}
  info.innerHTML=h?leg+h+back:'';info.hidden=!h;info.classList.toggle('rt',!t&&!!exit_&&(f=>(wx(exit_.x,exit_.y)-f.x)*f.s<f.w/2)(fit()));info.scrollTop=info._v==vk?was:0;info._v=vk;ov.querySelector('.bi').classList.toggle('on',card_);paint()}
let pickT=null;function card(k,t){pick=k;pickT=t||null;panel()}
function tap([x,y]){if(hitView!==view)return;
  if(view=='world'){
    let closest=null,best=Infinity;
    for(let i=hits.length-1;i>=0;i--){
      const h=hits[i];if(h[5]==null)continue;
      const dx=Math.abs(x-h[0]),dy=Math.abs(y-h[5]),d=dx*dx+dy*dy;
      if(d<best&&((dx<=h[2]&&Math.abs(y-h[1])<=h[4])||d<=h[6]*h[6])){closest=h;best=d}
    }
    if(closest){E.click();closest[3]();return}
  }
  for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(Math.abs(x-h[0])<=h[2]&&Math.abs(y-h[1])<=(h[4]||h[2])){E.click();h[3]();return}}
  if(view=='world'){const f=fit(),u=(f.x+x/f.s-OX)/32,v=(f.y+y/f.s)/16,k=regAt((u+v)/2,(v-u)/2,WD.poly);if(k){E.click();card(k)}else{pick=null;panel()}}else if(sel||exit_){sel=exit_=null;panel()}}
function open(v){ui();if(open_)return E.closeUI();cur=where();pick=sel=null;card_=innerWidth>=1000&&innerHeight>=600;E.showUI('map2Ov');open_=true;go(v||(lay()?dkey():cur));
  /* 창이 어떻게 닫히든(닫기, Esc, 다른 창) 뒷정리 */const mo=new MutationObserver(()=>{if(ov.hidden){mo.disconnect();resetMapTouches();open_=false;B.width=B.height=cv.width=cv.height=1;BK='';trim()}});mo.observe(ov,{attributeFilter:['hidden']})}
/* 접은 미니맵이 오른쪽 둥근 단추(타겟, 스킬 칸, 공격)와 겹치지 않는 크기와 자리. index.html 의 mmFit 이 0.5초마다, 화면 크기가 바뀌면 바로 부름 */
let rmK='';function room(){const b=document.body.classList,tc=$('tCtl'),wr=$('mapwrap');let h=77,x='';if(b.contains('mmTight')&&!b.contains('mmBig')&&!b.contains('port')&&tc&&tc.offsetParent){const w=wr.getBoundingClientRect(),W=innerWidth;let top=1e9,left=1e9;for(const e of tc.querySelectorAll('button')){const r=e.getBoundingClientRect();if(r.height&&r.right>W*.5){top=Math.min(top,r.top);left=Math.min(left,r.left)}}
    if(top<1e9){h=Math.min(77,Math.floor(top-w.top-8-5));if(h<48){h=52;x=Math.ceil(W-left+6)+'px'}}}
  const k=h+x;if(k==rmK)return;rmK=k;wr.style.setProperty('--m2h',h+'px');x?wr.style.setProperty('--m2r',x):wr.style.removeProperty('--m2r')}
addEventListener('resize',()=>{if(E)setTimeout(room,60)});
function apply(e){E=e;ui();const mm=$('mm');let d=null;mm.title='누르면 지도가 크게 열려요';mm.addEventListener('pointerdown',e=>{d=d&&d.id!=e.pointerId&&performance.now()-d.t<600?{id:-1}:{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}},true);
  /* PC에서는 미니맵 상자가 마우스를 붙잡아(상자 끌기) 클릭이 상자로 오므로 상자에서 받음. 끌었으면 열지 않음 */$('mapbox').addEventListener('click',e=>{const q=d;d=null;if(!q||q.id<0||Math.hypot(e.clientX-q.x,e.clientY-q.y)>8||performance.now()-q.t>600)return;e.stopPropagation();const b=mm.getBoundingClientRect(),z=b.width/(mm.clientWidth||b.width),x=(e.clientX-b.left)/z,y=(e.clientY-b.top)/z,c=!open_&&!lay()&&CH.map(c=>[Math.hypot(c[0]-x,c[1]-y),c[2]]).sort((a,b)=>a[0]-b[0])[0];if(c&&c[0]<15&&c[1].k&&R[K0]){const v=c[1];open(K0);exit_=v;if(Zm>1.01)center(v.x,v.y);panel()}else open()});const k=$('kM');if(k){k.textContent='M';$('kMt').textContent='지도 열기/닫기 (미니맵을 눌러도 열려요)';const a=document.createElement('dt'),b=document.createElement('dd');a.textContent='N';b.textContent='배경음악 켜기/끄기';$('kMt').after(a,b)}ready=true}
return{on:true,room,ahead,apply,mini,open,go:k=>go(k),where,card:k=>card(k),get state(){return{open:open_,view,cur,mini:K0,ch:CH.map(c=>[c[0],c[1],c[2].n]),exit:exit_&&exit_.n,Zm,pick,sel:sel&&sel[1],ds:DS.size,ims:[...IM.keys()]}}}})();
