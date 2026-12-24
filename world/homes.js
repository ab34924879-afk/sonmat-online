/* 손맛 온라인 · 들어가는 살림집 (HOMES): 솔빛 마을 살림집 3채. 끄기 ?homes=0 (예전처럼 못 들어감).
   문을 누르면 상점처럼 걸어가서 문이 열리고, 안에 들어서면 지붕과 앞벽이 사라져 방이 보입니다. 안에서 바깥을 누르면 문으로 나옵니다.
   방은 겉모습보다 뒤쪽으로 한 칸 넓습니다. 그 한 칸은 안에 있는 동안만 방이고, 밖에서는 예전처럼 걸어 다니는 풀밭입니다.
   집 밖에 있고 문이 닫혀 있으면 길과 막힘은 예전과 똑같습니다. 사람이나 거래는 없는 빈집입니다. */
window.HOMES=(()=>{'use strict';
if(/[?&](homes|soltown)=0\b/.test(location.search)||!window.SOLBIG)return null;
const HW=32,HH=16,K=3,H=78,DW=.56,clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* i,j: 집 칸(모닥불 기준) · dx: 문 가운데 · hit: 그려진 문의 자리와 크기(앞 모서리에서 잰 px) · fur: 가구 자리 [x0,y0,x1,y1] (방 뒤 모서리에서 잰 칸) · fire: 불 자리 */
const HOMES=[
  {k:'house1',at:[15,5],dx:1.45,hit:[-64,-84,-35,-28],fur:[[0,0,1.1,1.5],[0,1.4,.45,2],[.6,0,1.7,.45],[1.6,0,2.9,.5]],fire:[[32,-110,70],[-57,-110,34]]},
  {k:'house2',at:[0,16],dx:1.11,hit:[-73,-75,-48,-26],fur:[[0,.9,.6,2.1],[0,2,.5,2.8],[0,0,2,.6],[1.9,0,2.9,.5]],fire:[]},
  {k:'cottage',at:[5,15],dx:1.3,hit:[-69,-82,-41,-28],fur:[[0,.8,.5,2.8],[0,0,1.7,.5],[1.6,0,3.1,.8]],fire:[[-43,-92,70]]}];
let E=null;const map=new Map(),key=(i,j)=>i*4096+j;
function init(o){E=o;for(const h of HOMES){h.i=E.C+h.at[0];h.j=E.C+h.at[1];h.x1=h.i+2.75;h.y1=h.j+2.75;h.x0=h.i-.75;h.y0=h.j-.75;h.bc=h.i+h.dx;h.door={x:h.bc,y:h.y1+.75};h.cut=0;h.op=h.inn=false;
    for(let i=h.i-1;i<h.i+3;i++)for(let j=h.j-1;j<h.j+3;j++)map.set(key(i,j),h)}}
const at=(i,j)=>{const h=map.get(key(i,j));return h&&h.i==i&&h.j==j?h:null};
const foot=(h,x,y)=>x>=h.i&&y>=h.j&&x<h.i+3&&y<h.j+3;
const room=(h,x,y)=>x>h.x0&&y>h.y0&&x<h.x1&&y<h.y1+.05;
/* -1: 이 집과 상관없음(예전 판정 그대로), 0 열림, 1 막힘 */
function solid(x,y){const h=map.get(key(Math.floor(x),Math.floor(y)));if(!h||!(h.op||h.inn))return -1;
  if(h.op&&Math.abs(x-h.bc)<DW&&y>h.y1-(h.inn?.35:1.1))return 0;
  if(!h.inn)return foot(h,x,y)?1:-1;
  if(x<h.x0+.3||y<h.y0+.3||x>h.x1-.3||y>h.y1-.3)return 1;
  const u=x-h.x0,v=y-h.y0;for(const q of h.fur)if(u>q[0]&&v>q[1]&&u<q[2]&&v<q[3])return 1;return 0}
const inside=()=>{for(const h of HOMES)if(h.inn)return h;return null};
/* 집을 돌아 문 앞까지 가는 길: 곧장 갈 수 없으면 모서리를 거침 */
function route(h,x,y,tx,ty){const e=.42,a0=h.i-e,b0=h.j-e,a1=h.i+3+e,b1=h.j+3+e,
    hit=(p,q)=>{let s=0,t=1;for(const[u,d,lo,hi]of[[p[0],q[0]-p[0],a0,a1],[p[1],q[1]-p[1],b0,b1]]){const l=lo+.06,m=hi-.06;if(Math.abs(d)<1e-6){if(u<=l||u>=m)return false;continue}let k0=(l-u)/d,k1=(m-u)/d;if(k0>k1)[k0,k1]=[k1,k0];s=Math.max(s,k0);t=Math.min(t,k1)}return s<t},
    N=[[x,y],[tx,ty],[a0,b0],[a1,b0],[a1,b1],[a0,b1]],D=[0,1e9,1e9,1e9,1e9,1e9],B=[],S=new Set();
  if(x>a0&&x<a1&&y>b0&&y<b1)return[[tx,ty]];
  for(;;){let k=-1;for(let n=0;n<6;n++)if(!S.has(n)&&D[n]<1e9&&(k<0||D[n]<D[k]))k=n;if(k<0||k==1)break;S.add(k);for(let n=0;n<6;n++){const d=D[k]+Math.hypot(N[n][0]-N[k][0],N[n][1]-N[k][1]);if(d<D[n]&&!hit(N[k],N[n])){D[n]=d;B[n]=k}}}
  if(D[1]>=1e9)return[[tx,ty]];const o=[];for(let n=1;n;n=B[n])o.unshift(N[n]);return o}
let go=null;const step=()=>{const P=E.P(),p=go.pts[0];P.mv=go.mv={x:p[0],y:p[1]}};
function enter(h){const P=E.P();P.pend=null;P.talk=null;if(h.inn){leave(h.door.x,h.door.y+.3);return}
  /* 문 앞에 선 뒤 문 가운데로 곧게 들어감 */
  go={h,pts:[...route(h,P.x,P.y,h.bc,h.y1+.72),[h.bc,h.y1-.75]]};step()}
/* 안에 있을 때 방 바깥을 누름: 문으로 나간 뒤 누른 곳으로 */
function leave(x,y){const h=inside();if(!h||room(h,x,y)&&y<h.y1-.2)return false;const P=E.P();P.pend=null;const s=[h.bc,h.y1+.75];
  go={h,out:1,pts:[[h.bc,h.y1-.62],s]};if(!foot(h,x,y)&&!(room(h,x,y)&&y<h.y0+1))go.pts.push(...route(h,s[0],s[1],x,y));else go.pts.push([h.bc,h.y1+1.1]);step();return true}
/* 손으로 걸을 때 문 가까이에서 벽에 걸리지 않고 문 쪽으로 미끄러짐 (상점과 같은 규칙) */
function steer(dx,dy){const P=E&&E.P();if(!P||P.dead||!(dx||dy))return[dx,dy];const h=map.get(key(Math.floor(P.x),Math.floor(P.y)))||map.get(key(Math.floor(P.x),Math.floor(P.y-1.3)));if(!h)return[dx,dy];
  const off=P.x-h.bc,L=Math.hypot(dx,dy),out=!h.inn&&P.y>h.y1-.05&&P.y<h.y1+1.5&&dy<0,inn=h.inn&&P.y>h.y1-1.3&&dy>0;
  if(!(out||inn)||Math.abs(off)>1.3||Math.abs(off)<.03||Math.abs(dy)<L*.3)return[dx,dy];if(Math.abs(off)>.8&&Math.sign(dx)==Math.sign(off)&&Math.abs(dx)>L*.3)return[dx,dy];
  const s=-Math.sign(off)*Math.min(Math.abs(off),L*.9);return[Math.sign(dx)==Math.sign(s)?dx+s*.5:dx*.15+s,dy]}
function tick(dt){if(!E)return;const P=E.P(),off=E.lay()||P.voy||P.raft||P.dead;
  if(go){if(off||P.mv!==go.mv&&P.mv)go=null;else if(!P.mv||Math.hypot(P.x-go.mv.x,P.y-go.mv.y)<.1){const p=go.pts[0];
      if(Math.hypot(P.x-p[0],P.y-p[1])<.2){go.pts.shift();if(go.pts.length)step();else{go=null;P.mv=null}}else go=null}}
  for(const h of HOMES){const dx=P.x-h.bc,fw=P.y-h.door.y,near=Math.abs(P.x-h.x1)+Math.abs(P.y-h.y1)<34;if(near&&!h.im)load(h);
    h.inn=!E.lay()&&(h.inn?room(h,P.x,P.y):foot(h,P.x,P.y)&&P.x<h.x1&&P.y<h.y1-.05);
    const o=h.inn||!off&&Math.abs(dx)<.95&&fw>-1.3&&fw<.6;if(o&&!h.op)E.sfx('door');h.op=o;
    /* 방 그림을 다 받기 전에는 지붕을 걷지 않음 */
    h.cut=clamp(h.cut+(h.inn&&h.im&&h.im.room.naturalWidth?dt:-dt)*3.2,0,1);
    /* 방이 보이는 동안 방 자리와 바로 뒤의 풀, 나무, 등불을 잠시 치움 */
    if(h.cut>0&&!h.hid){h.hid=[];for(let i=h.i-3;i<h.i+3;i++)for(let j=h.j-3;j<h.j+3;j++){const q=E.id(i,j),v=E.O[q];if(!v||v==9||v==10||v==8)continue;h.hid.push([q,v]);E.O[q]=0}}
    else if(!h.cut&&h.hid){for(const[q,v]of h.hid)if(!E.O[q])E.O[q]=v;h.hid=null}}}
/* 정원 장식(world/lanes.js)이 열린 방 위에 그려지지 않게 */
const hides=(x,y,w,l)=>{for(const h of HOMES)if(h.cut>0&&x+w>h.i-3&&y+l>h.j-3&&x<h.i+3&&y<h.j+3)return true;return false};
function load(h){h.im={};for(const n of['room','open']){const m=h.im[n]=new Image();m.decoding='async';m.src=`art/homes/${h.k}-${n}.webp?v=1`}}
const cut=(i,j)=>{const h=at(i,j);return h?h.cut:0};
const open=(i,j)=>{const h=at(i,j);return h&&h.op&&h.im&&h.im.open.naturalWidth?h.im.open:null};
/* 앞벽은 낮은 돌턱만 남김 */
function stub(h){const c=document.createElement('canvas'),w=248,t=150;c.width=w*K;c.height=t*K;const g=c.getContext('2d');g.scale(K,K);const Q=(x,y,z=0)=>[w/2+((x-y)-(h.x1-h.y1))*HW,t-8+((x+y)-(h.x1+h.y1))*HH-z];
  const poly=(p,f)=>{g.beginPath();p.forEach((q,n)=>n?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=f;g.fill();g.strokeStyle='#1e140c';g.lineWidth=.8;g.stroke()};
  const wall=(a,b,col)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.34)),L=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];
    for(let k=0;k<n;k++){const s=[.94,1.06,.88,1][k%4];poly([Q(...L(k)),Q(...L(k+1)),Q(...L(k+1),8),Q(...L(k),8)],`rgb(${col.map(v=>v*s|0)})`)}
    poly([Q(...a,8),Q(...b,8),Q(...b,11.5),Q(...a,11.5)],'#6a4527')};
  wall([h.x1,h.y0],[h.x1,h.y1],[92,86,78]);wall([h.x0,h.y1],[h.bc-DW,h.y1],[112,104,94]);wall([h.bc+DW,h.y1],[h.x1,h.y1],[112,104,94]);
  poly([Q(h.bc-DW,h.y1),Q(h.bc+DW,h.y1),Q(h.bc+DW,h.y1+.16),Q(h.bc-DW,h.y1+.16)],'#7a7468');
  for(const s of[-1,1]){const x=h.bc+s*DW;poly([Q(x-.05,h.y1),Q(x+.05,h.y1),Q(x+.05,h.y1,22),Q(x-.05,h.y1,22)],'#5a3a22')}
  return{c,w,t}}
function push(list){if(!E||E.lay())return;for(const h of HOMES){const a=h.cut;if(!a)continue;const m=h.im.room,f=h.st||(h.st=stub(h));
    list.push({d:h.x0+h.y0-.5,k:9,f:g=>{const[X,Y]=E.iso(h.x1,h.y1),w=m.naturalWidth/K,t=m.naturalHeight/K,o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(m,X-w/2,Y-t+8,w,t);g.globalAlpha=o;
      const T=E.time(),nk=E.night();for(const[u,v,r]of h.fire){const x=X+u,y=Y+v,s=.85+.15*Math.sin(T*9+u)*Math.sin(T*5.3);if(nk>.02)E.light([x,y,r*s,'255,186,104',.3*nk*a])}
      if(nk>.02)E.light([X,Y-62,120,'255,196,128',.24*nk*a])}});
    list.push({d:h.x1+h.y1+.6,k:9,f:g=>{const[X,Y]=E.iso(h.x1,h.y1),o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(f.c,X-f.w/2,Y-f.t+8,f.w,f.t);g.globalAlpha=o}})}}
/* 누른 자리가 닫힌 집의 그려진 문 위인지 (화면 좌표, iso()와 같은 자). r: 손가락 여유 */
function doorAt(sx,sy,touch,z){if(!E||E.lay())return null;const r=(touch?8:0)/z;for(const h of HOMES){if(h.cut>=.5)continue;const[X,Y]=E.iso(h.i+3,h.j+3),d=h.hit,x=sx-X;if(x<d[0]-r||x>d[2]+r)continue;const s=(x-(d[0]+d[2])/2)*.5,y=sy-Y-s;if(y>d[1]-r&&y<d[3]+r)return h}return null}
return{init,solid,steer,tick,push,enter,leave,doorAt,cut,open,hides,inside,list:HOMES}})();
