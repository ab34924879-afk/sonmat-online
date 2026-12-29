/* 손맛 온라인 · 들어가는 살림집 (HOMES): 솔빛 마을 살림집 3채. 끄기 ?homes=0 (예전처럼 못 들어감).
   문을 누르면 상점처럼 걸어가서 문이 열리고, 안에 들어서면 지붕과 앞벽이 사라져 방이 보입니다. 안에서 바깥을 누르면 문으로 나옵니다.
   방은 겉모습보다 뒤쪽으로 한 칸 넓습니다. 그 한 칸은 안에 있는 동안만 방이고, 밖에서는 예전처럼 걸어 다니는 풀밭입니다.
   집 밖에 있고 문이 닫혀 있으면 길과 막힘은 예전과 똑같습니다. 사람이나 거래는 없는 빈집입니다. */
window.HOMES=(()=>{'use strict';
if(/[?&](homes|soltown)=0\b/.test(location.search)||!window.SOLBIG)return null;
const HW=32,HH=16,K=3,H=78,DW=.56,clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* i,j: 집 칸(모닥불 기준) · dx: 문 가운데 · hit: 그려진 문의 자리와 크기(앞 모서리에서 잰 px) · fur: 가구 자리 [x0,y0,x1,y1] (방 뒤 모서리에서 잰 칸) · fire: 불 자리 */
const HOMES=[
  {k:'house1',at:[15,5],dx:1.23,hit:[-64,-84,-35,-28],fur:[[0,0,1.1,1.5],[0,1.4,.45,2],[.6,0,1.7,.45],[1.6,0,2.9,.5]],fire:[[32,-110,70],[-57,-110,34]]},
  {k:'house2',at:[-3,16],dx:1.13,hit:[-73,-75,-48,-26],fur:[[0,.9,.6,2.1],[0,2,.5,2.8],[0,0,2,.6],[1.9,0,2.9,.5]],fire:[]},
  {k:'cottage',at:[5,15],dx:1.18,hit:[-69,-82,-41,-28],fur:[[0,.8,.5,2.8],[0,0,1.7,.5],[1.6,0,3.1,.8]],fire:[[-43,-98,70]]}];
let E=null;const map=new Map(),key=(i,j)=>i*4096+j;
/* 다른 모험가: 지금 어느 집 안에 있는지(r.hm). 문으로 들어서면(또는 처음 봤을 때 집 칸에 있으면) 안, 방을 벗어나면 밖 */
function guest(r){const x=r.dx,y=r.dy;if(r.hm&&!room(r.hm,x,y))r.hm=null;if(!r.hm){const h=map.get(key(Math.floor(x),Math.floor(y)));if(h&&foot(h,x,y)&&x<h.x1&&y<h.y1-.05&&(!r.hs||Math.abs(x-h.bc)<DW+.3&&y>h.y1-1.4))r.hm=h}r.hs=1;return r.hm}
/* 내 화면에서 가려지는 사람: 지붕이 닫힌 집 안에 있는 사람, 그리고 열린 방 뒤 풀밭에 서 있어 벽에 가려지는 사람 */
const hid=r=>{const h=r.hm;if(h)return h.cut<.5&&r.dy<h.y1-.4;const q=map.get(key(Math.floor(r.dx),Math.floor(r.dy)));return !!q&&q.cut>=.5&&!foot(q,r.dx,r.dy)&&room(q,r.dx,r.dy)};
/* 집 안에서 저장하고 나갔다가 다시 들어올 때: 그 집 안에서 시작 (pos.hm = 저장할 때 있던 집). 가구 위로 저장된 옛 자리면 문 안쪽 */
function resume(p){if(!E||E.lay()||!p)return null;for(const h of HOMES)if(p.hm===h.k&&room(h,p.x,p.y)){h.inn=h.op=true;h.dt=1;return E.free(p.x,p.y,.26,false)?{x:p.x,y:p.y}:{x:h.bc,y:h.y1-1}}return null}
function init(o){E=o;for(const h of HOMES){h.i=E.C+h.at[0];h.j=E.C+h.at[1];h.x1=h.i+2.75;h.y1=h.j+2.75;h.x0=h.i-.75;h.y0=h.j-.75;h.bc=h.i+h.dx;h.door={x:h.bc,y:h.y1+.75};h.cut=h.dt=0;h.op=h.inn=false;
    for(let i=h.i-1;i<h.i+3;i++)for(let j=h.j-1;j<h.j+3;j++)map.set(key(i,j),h)}}
const at=(i,j)=>{const h=map.get(key(i,j));return h&&h.i==i&&h.j==j?h:null};
const foot=(h,x,y)=>x>=h.i&&y>=h.j&&x<h.i+3&&y<h.j+3;
const room=(h,x,y)=>x>h.x0&&y>h.y0&&x<h.x1&&y<h.y1+.05;
/* -1: 이 집과 상관없음(예전 판정 그대로), 0 열림, 1 막힘 */
function solid(x,y){const h=map.get(key(Math.floor(x),Math.floor(y)));if(!h||!(h.op||h.inn))return -1;
  if((h.inn||h.dt>.6)&&Math.abs(x-h.bc)<DW&&y>h.y1-(h.inn?.35:1.1))return 0;
  if(!h.inn)return foot(h,x,y)?1:-1;
  if(x<h.x0+.3||y<h.y0+.3||x>h.x1-.3||y>h.y1-.3)return 1;
  const u=x-h.x0,v=y-h.y0;for(const q of h.fur)if(u>q[0]&&v>q[1]&&u<q[2]&&v<q[3])return 1;return 0}
const inside=()=>{for(const h of HOMES)if(h.inn)return h;return null};
/* 문 앞까지 가는 길: 집, 울타리, 나무를 돌아감. 반 칸 눈금에서 가장 짧은 길을 찾고(A*), 곧장 갈 수 있는 구간은 하나로 이음. 길이 없으면 예전처럼 곧장 걸음 */
const RD=.26,can=(x,y)=>E.free(x,y,RD,false);
function clear(ax,ay,bx,by){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/.12);for(let k=1;k<=n;k++)if(!can(ax+(bx-ax)*k/n,ay+(by-ay)*k/n))return false;return true}
function route(h,x,y,tx,ty){if(clear(x,y,tx,ty))return[[tx,ty]];
  const G=.5,W=80,ox=Math.min(x,tx)-(W*G-Math.abs(tx-x))/2,oy=Math.min(y,ty)-(W*G-Math.abs(ty-y))/2,at=k=>[ox+(k%W)*G,oy+(k/W|0)*G],g=new Float32Array(W*W).fill(1e9),B=new Int32Array(W*W).fill(-1),S=new Int8Array(W*W),O=new Int8Array(W*W),H=[];
  if(Math.abs(tx-x)>W*G-4||Math.abs(ty-y)>W*G-4)return[[tx,ty]];
  const ok=k=>O[k]||(O[k]=can(...at(k))?1:2),est=k=>{const[p,q]=at(k);return Math.hypot(p-tx,q-ty)},
    put=(k,f)=>{let i=H.push([f,k])-1;while(i){const u=(i-1)>>1;if(H[u][0]<=H[i][0])break;[H[u],H[i]]=[H[i],H[u]];i=u}},
    pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[i],H[c]]=[H[c],H[i]];i=c}}return r[1]};
  const near=(px,py,f)=>{const a=Math.floor((px-ox)/G),b=Math.floor((py-oy)/G);for(let v=b-1;v<=b+2;v++)for(let u=a-1;u<=a+2;u++){const k=v*W+u;if(u<0||v<0||u>=W||v>=W||ok(k)!=1)continue;const[p,q]=at(k);if(clear(px,py,p,q))f(k,Math.hypot(p-px,q-py))}};
  const end=new Map();near(tx,ty,(k,d)=>end.set(k,d));near(x,y,(k,d)=>{g[k]=d;put(k,d+est(k))});let e=-1;
  while(H.length){const k=pop();if(S[k])continue;S[k]=1;if(end.has(k)){e=k;break}const u=k%W,v=k/W|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b||u+a<0||v+b<0||u+a>=W||v+b>=W)continue;const m=k+a+b*W;if(S[m]||ok(m)!=1||a&&b&&(ok(k+a)!=1||ok(k+b*W)!=1))continue;const d=g[k]+Math.hypot(a,b)*G;if(d<g[m]){const[p,q]=at(k),[r,s]=at(m);if(!can((p+r)/2,(q+s)/2))continue;g[m]=d;B[m]=k;put(m,d+est(m))}}}
  if(e<0)return[[tx,ty]];const L=[[tx,ty]];for(let k=e;k>=0;k=B[k])L.unshift(at(k));
  const o=[];let c=[x,y];for(let i=0;i<L.length;){let n=i;for(let m=L.length-1;m>i;m--)if(clear(...c,...L[m])){n=m;break}o.push(c=L[n]);i=n+1}return o}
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
  const near2=[];if(!E.lay())for(const r of E.people())if(r.dx!=null&&(guest(r)||map.has(key(Math.floor(r.dx),Math.floor(r.dy)))||map.has(key(Math.floor(r.dx),Math.floor(r.dy-1.2)))))near2.push(r);
  warm();
  for(const h of HOMES){const dx=P.x-h.bc,fw=P.y-h.door.y,near=Math.abs(P.x-h.x1)+Math.abs(P.y-h.y1)<34;if(near&&!h.im)load(h);
    h.inn=!E.lay()&&(h.inn?room(h,P.x,P.y):foot(h,P.x,P.y)&&P.x<h.x1&&P.y<h.y1-.05);
    const me=h.inn||!off&&Math.abs(dx)<.95&&fw>-1.3&&fw<.6;if(me&&!h.op)E.sfx('door');
    /* 다른 모험가가 문을 지날 때도 내 화면에서 문이 열림 */
    const o=me||near2.some(r=>Math.abs(r.dx-h.bc)<.95&&r.dy-h.door.y>-1.3&&r.dy-h.door.y<.6);h.op=o;
    /* 문짝: 닫힘, 반쯤, 활짝을 0.3초에 걸쳐 */
    h.dt=clamp(h.dt+(o?dt:-dt)/.3,0,1);
    /* 방 그림을 다 받기 전에는 지붕을 걷지 않음 */
    h.cut=clamp(h.cut+(h.inn&&h.im&&h.im.room.ok&&FR.ok?dt:-dt)*3.2,0,1);
    /* 방이 보이는 동안 방 자리와 바로 뒤의 풀, 나무, 등불을 잠시 치움 */
    if(h.cut>0&&!h.hid){h.hid=[];for(let i=h.i-3;i<h.i+3;i++)for(let j=h.j-3;j<h.j+3;j++){const q=E.id(i,j),v=E.O[q];if(!v||v==9||v==10||v==8)continue;h.hid.push([q,v]);E.O[q]=0}}
    else if(!h.cut&&h.hid){for(const[q,v]of h.hid)if(!E.O[q])E.O[q]=v;h.hid=null}}}
/* 정원 장식(world/lanes.js)이 열린 방 위에 그려지지 않게 */
const hides=(x,y,w,l)=>{for(const h of HOMES)if(h.cut>0&&x+w>h.i-3&&y+l>h.j-3&&x<h.i+3&&y<h.j+3)return true;return false};
/* 그림은 가까이 왔을 때 미리 받아 풀고, 화면에 처음 그릴 때 드는 일도 0.1초에 하나씩 미리 해 둠: 처음 들어서는 순간에 몰리지 않게 */
const Q=[];let qt=0;function warm(){const t=performance.now();if(!Q.length||t-qt<100)return;qt=t;Q.shift()()}
const get=(n,h)=>{const m=new Image();m.src=(window.RELIEF?RELIEF.src('art/homes/'+n):'art/homes/'+n)+'.webp?v=2';const ok=()=>{if(h)Q.push(()=>{E.drain(E.look(m,h.i,h.j));m.ok=1});else createImageBitmap(m).then(b=>{m.b=b;Q.push(()=>{E.drain(b);m.ok=1})}).catch(()=>m.ok=1)};
  m.decode().then(ok).catch(()=>{m.onload=ok;if(m.complete&&m.naturalWidth)ok()});return m};let FR={};
function load(h){h.im={room:get(h.k+'-room'),ajar:get(h.k+'-ajar',h),open:get(h.k+'-open',h)};if(!FR.src)FR=get('front')}
/* 방이 집 밑에 먼저 다 깔린 뒤에 집이 옅어짐: 바뀌는 중간에 땅이 비쳐 어두워지지 않게 */
const out=c=>clamp(c*2-1,0,1);
const cut=(i,j)=>{const h=at(i,j);return h?out(h.cut):0};
const open=(i,j)=>{const h=at(i,j);if(!h||!h.im||h.dt<.2)return null;const m=h.dt<.65?h.im.ajar:h.im.open;return m.ok?m:null};
/* 앞벽은 땅에 붙은 낮은 돌벽만 남김 (art/homes/front.webp, 세 집이 같이 씀). 방 앞 모서리가 그림의 (145,140) */
function push(list){if(!E||E.lay())return;for(const h of HOMES){if(!h.cut)continue;const a=Math.min(1,h.cut*2),a2=out(h.cut);const m=h.im.room;
    list.push({d:h.x0+h.y0-.5,k:9,f:g=>{const[X,Y]=E.iso(h.x1,h.y1),w=m.naturalWidth/K,t=m.naturalHeight/K,o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(m.b||m,X-w/2,Y-t+8,w,t);g.globalAlpha=o;
      const T=E.time(),nk=E.night();for(const[u,v,r]of h.fire){const x=X+u,y=Y+v,s=.85+.15*Math.sin(T*9+u)*Math.sin(T*5.3);if(nk>.02)E.light([x,y,r*s,'255,186,104',.2*nk*a])}
      if(nk>.02)E.light([X,Y-62,120,'255,196,128',.24*nk*a])}});
    list.push({d:h.x1+h.y1+.6,k:9,f:g=>{const[X,Y]=E.iso(h.x1,h.y1),o=g.globalAlpha;g.globalAlpha=o*a2;g.drawImage(FR.b||FR,X-145,Y-140,290,190);g.globalAlpha=o}})}}
/* 누른 자리가 닫힌 집의 그려진 문 위인지 (화면 좌표, iso()와 같은 자). r: 손가락 여유 */
function doorAt(sx,sy,touch,z){if(!E||E.lay())return null;const r=(touch?8:0)/z;for(const h of HOMES){if(h.cut>=.5)continue;const[X,Y]=E.iso(h.i+3,h.j+3),d=h.hit,x=sx-X;if(x<d[0]-r||x>d[2]+r)continue;const s=(x-(d[0]+d[2])/2)*.5,y=sy-Y-s;if(y>d[1]-r&&y<d[3]+r)return h}return null}
return{init,solid,mayTile:(i,j)=>map.has(key(i,j)),steer,tick,push,enter,leave,route:(...a)=>route(null,...a),doorAt,cut,open,hides,inside,resume,hid,list:HOMES}})();
