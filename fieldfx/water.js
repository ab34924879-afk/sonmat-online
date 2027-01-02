/* 손맛 온라인 · 강물 그림 (WATERFX). Off: ?water=0 (the water as it was).
   Pictures only: water tiles, collision, depth and the approved waterline (seaInit's field) are read, never changed.
   paint(g,E) : generator, called while a ground chunk is baked. Bed, depth, wet bank, stones and waterline all go into the chunk,
                so standing water costs nothing per frame.
   flow(c,E)  : per frame. A few dozen small ripple pictures drift downstream, each with its own length, pace and offset.
   night(c,E) : 밤 중간 밝기 +5% (운영자 선택, ?wnight=0 이면 끔). A small picture of the river's own middle tones, kept with each ground chunk, is added once
                at night, so only those tones rise a few per cent; dark water, bright marks and the bank stay as they are.
   on(q)      : this tile belongs to the new water, so the old painter leaves it alone. */
(function(){'use strict';
const NATURAL=!!window.HRM&&window.G12>1,SECOND=NATURAL;/* ?gfx12=2 */
const OFF=/[?&]water=0\b/.test(location.search),M=window.WATER_META,IM={},RS=2;let n=0,MT=null,K=null,N=0,AN=null,WV=null;
if(OFF||!M){window.WATERFX={ready:false,on:()=>false,init(){},*paint(){},flow(){},onReady(){}};return}
/* b760: a painted texture kept as a canvas, so it is handed to the graphics card once, while the game loads. As a picture it was handed over again whenever a piece of ground asked for it, and a
   phone stood still about 0.1 s each time. A card that lost its memory (phone in the background) gets it again from the file */
const onCard=(src,im)=>{const c=document.createElement('canvas'),w=c.width=im.naturalWidth||im.width,h=c.height=im.naturalHeight||im.height,put=i=>c.getContext('2d').drawImage(i,0,0,w,h);put(im);c.addEventListener('contextrestored',()=>{const g=new Image();g.onload=()=>put(g);g.src=src});return c};
let DEEP=null;const cbs=[];for(const k of['wbed','wdeep','wrock']){const g=new Image();g.decoding='async';g.onload=()=>{IM[k]=k=='wrock'?g:onCard(g.src,g);/* the rock is shrunk: a canvas would shrink it slightly differently */if(k=='wdeep')DEEP=g;if(++n==3){W.ready=true;for(const f of cbs)f()}};g.src='art/field/'+k+'.webp?v=1'}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const H=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const sst=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
/* K: 1 = inland water (rivers, ponds, lakes), 2 = the land right beside it. The open sea keeps its own painter; no inland water touches it.
   E.WET(q) says which tiles are inland water. SW: how sandy the banks round a tile are (0 earth .. 1 sand), smoothed over a few tiles */
let SW=null;
function init(E){if(K)return;N=E.N;const k=new Uint8Array(N*N),{T,WATER,SAND}=E;for(let q=0;q<N*N;q++)if(E.WET(q)){const i=q%N,j=(q/N)|0;
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=N||y>=N)continue;const p=y*N+x;if(!a&&!b)k[p]=1;else if(!k[p]&&T[p]!=WATER)k[p]=2}}
  /* two box passes over sand and over land, near water only */
  let A=new Float32Array(N*N),B=new Float32Array(N*N);for(let q=0;q<N*N;q++)if(T[q]!=WATER){B[q]=1;if(T[q]==SAND)A[q]=1}
  const R=3,box=F=>{const o=new Float32Array(N*N);for(let j=0;j<N;j++){let v=0;for(let i=-R;i<N;i++){if(i+R<N)v+=F[j*N+i+R];if(i-R-1>=0)v-=F[j*N+i-R-1];if(i>=0)o[j*N+i]=v}}const u=new Float32Array(N*N);for(let i=0;i<N;i++){let v=0;for(let j=-R;j<N;j++){if(j+R<N)v+=o[(j+R)*N+i];if(j-R-1>=0)v-=o[(j-R-1)*N+i];if(j>=0)u[j*N+i]=v}}return u};
  A=box(box(A));B=box(box(B));SW=new Float32Array(N*N);for(let q=0;q<N*N;q++)if(k[q])SW[q]=B[q]>1e-3?sst(.3,.75,A[q]/B[q]):0;
  /* PD: puddles, bodies of fewer than 90 tiles. They lie almost still */
  PD=new Uint8Array(N*N);const seen=new Uint8Array(N*N);for(let q=0;q<N*N;q++)if(k[q]==1&&!seen[q]){const o=[q];seen[q]=1;for(let n=0;n<o.length;n++)for(const d of[1,-1,N,-N]){const p=o[n]+d;if(k[p]==1&&!seen[p]){seen[p]=1;o.push(p)}}if(o.length<90)for(const p of o)PD[p]=1}
  K=k}
/* two regions are tuned on their own (운영자 검수 90점): DN 여명의 들, RG 거친 땅, 0..1 per tile. The weight reaches 0 at the region's own border, so
   its neighbours (거미 숲, 이끼 들판) keep every pixel. Asked for at the first bake, because zone names belong to the world above ground */
/* 먼 땅 and 불모의 사막 go with 거친 땅: the reviewed puddles and lake lie across all three, and half a lake must not change */
const ROUGH=new Set(['거친 땅','먼 땅','불모의 사막']);
let PD=null,DN=null,RG=null;
function regions(zone){DN=new Float32Array(N*N);RG=new Float32Array(N*N);const Z=new Uint8Array(N*N);for(let q=0;q<N*N;q++)if(K[q]){const z=zone(q%N+.5,((q/N)|0)+.5);Z[q]=z=='여명의 들'?1:ROUGH.has(z)?2:3}
  for(let q=0;q<N*N;q++){const z=Z[q];if(!z||z==3)continue;const i=q%N,j=(q/N)|0;let a=0,n=0;for(let v=-6;v<=6;v+=2)for(let u=-6;u<=6;u+=2){const x=i+u,y=j+v;if(x<0||y<0||x>=N||y>=N)continue;const o=Z[y*N+x];if(o){n++;if(o==z)a++}}(z==1?DN:RG)[q]=sst(.55,.95,a/n)}}
const on=q=>!!K&&W.ready&&K[q]>0;
/* the approved waterline: seaInit's land field with the same smoothing and the same low noise as seaCell, plus a finer wobble so the edge is
   not one long smooth curve. x,y in tiles; < .5 is water */
function field(E,x,y){const wm=E.wm;x-=.5;y-=.5;const i=Math.max(0,Math.min(N-2,Math.floor(x))),j=Math.max(0,Math.min(N-2,Math.floor(y))),q=j*N+i,a=wm[q],b=wm[q+1],c=wm[q+N],d=wm[q+N+1];
  if(a+b+c+d==4)return 1;if(a+b+c+d==0)return 0;const fx=x-i,fy=y-j,sx=fx*fx*(3-2*fx)*.5+fx*.5,sy=fy*fy*(3-2*fy)*.5+fy*.5;
  let m=(a*(1-sx)+b*sx)*(1-sy)+(c*(1-sx)+d*sx)*sy;if(m>0&&m<1)m+=(E.noise(x*.8,y*.8,333)-.5)*.2+(E.noise(x*2.7,y*2.7,57)-.5)*.055;return m}
const depth=(E,x,y)=>{const dd=E.dd;x-=.5;y-=.5;const i=Math.max(0,Math.min(N-2,Math.floor(x))),j=Math.max(0,Math.min(N-2,Math.floor(y))),q=j*N+i,fx=x-i,fy=y-j;return(dd[q]*(1-fx)+dd[q+1]*fx)*(1-fy)+(dd[q+N]*(1-fx)+dd[q+N+1]*fx)*fy};
/* outline of field<L as closed loops in world px (marching squares over the sample grid F, whose border is land) */
function outline(F,w,h,L,px){const nx=new Map(),P=[];const ex=(x,y,v)=>(y*w+x)*2+v,pt=k=>{const v=k&1,t=k>>1,x=t%w,y=(t/w)|0,a=F[t],b=F[v?t+w:t+1],u=(L-a)/(b-a);return px(x+(v?0:u),y+(v?u:0))};
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const t=y*w+x,c=(F[t]<L?1:0)|(F[t+1]<L?2:0)|(F[t+w+1]<L?4:0)|(F[t+w]<L?8:0);if(!c||c==15)continue;
    const T=ex(x,y,0),R=ex(x+1,y,1),B=ex(x,y+1,0),l=ex(x,y,1);/* water kept on one side */
    const s={1:[[l,T]],2:[[T,R]],3:[[l,R]],4:[[R,B]],5:[[l,T],[R,B]],6:[[T,B]],7:[[l,B]],8:[[B,l]],9:[[B,T]],10:[[T,R],[B,l]],11:[[B,R]],12:[[R,l]],13:[[R,T]],14:[[T,l]]}[c];for(const[a,b]of s)nx.set(a,b)}
  while(nx.size){const s=nx.keys().next().value,o=[];let k=s;while(nx.has(k)){const b=nx.get(k);nx.delete(k);o.push(pt(k));k=b}if(o.length>3)P.push(o)}return P}
const pathOf=P=>{const p=new Path2D();for(const o of P){const n=o.length,a=o[n-1],b=o[0];p.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);for(let k=0;k<n;k++){const c=o[k],d=o[(k+1)%n];p.quadraticCurveTo(c[0],c[1],(c[0]+d[0])/2,(c[1]+d[1])/2)}p.closePath()}return p};
/* a stone from the sheet with its foot at x,y */
let RB=null;/* 거친 땅: the same stones 6.5% brighter */
const rockB=()=>{if(!RB){const a=IM.wrock,g=(RB=mk(a.width,a.height)).getContext('2d');g.drawImage(a,0,0);g.globalCompositeOperation='color-dodge';g.fillStyle='rgb(16,16,16)';g.fillRect(0,0,a.width,a.height);g.globalCompositeOperation='destination-in';g.drawImage(a,0,0)}return RB};
const stone=(g,k,x,y,s,fl,br)=>{const b=M.rock[k],w=b[2]*s,h=b[3]*s;g.save();g.translate(x,y);if(fl)g.scale(-1,1);g.drawImage(br?rockB():IM.wrock,b[0],b[1],b[2],b[3],-w/2,-h*.8,w,h);g.restore()};
/* the pale lip of a waterline. Strength and width follow a noise along the line; both are rounded to small steps so the whole line goes down in a few dozen
   strokes. One stroke per piece of line was over 500 of them for a chunk with a river, and phones paid for each */
function lip(g,E,edge,rgb,nx,ny,v0,a0,ak,am,wk){const B=new Map();for(const o of edge)for(let k=0,last=-1;k<o.length;k++){const p=o[k],q=o[(k+1)%o.length],v=E.noise(p[0]/nx,p[1]/ny,71);if(v<v0||Math.hypot(q[0]-p[0],q[1]-p[1])>40){last=-1;continue}
    const a=Math.max(1,Math.round(Math.min(am,(v-a0)*ak)*25)),w=Math.round((.7+(v-v0)*wk)*10),key=a*100+w;let b=B.get(key);if(!b)B.set(key,b=new Path2D());if(key!=last)b.moveTo(p[0],p[1]+.8);b.lineTo(q[0],q[1]+.8);last=key}
  g.lineCap=g.lineJoin='round';for(const[k,b]of B){g.strokeStyle=`rgba(${rgb},${((k/100|0)/25).toFixed(2)})`;g.lineWidth=k%100/10;g.stroke(b)}}
/* the water of a chunk is put together piece by piece on a side canvas and cut to the waterline once, at the end. Cutting the chunk itself (a clip) makes the
   browser work that long curved edge out again for every layer and every share, which showed on phones as slower walking along a bank.
   L: tiles with water near them. Pieces cover only their part of the chunk, at most a third of it a side: a phone draws these layers slowly, and a piece has to fit in a frame. draw(s,b,at): s = the piece, b = a second canvas of its size,
   at(c) sets world coordinates on either, bank = a waterline runs through this piece. A piece with none is all land (left out) or all water (nothing to cut) */
/* b759: the two work canvases are kept for the next river piece (let go after 30 s), and the full-size fills go band by band: on a phone one of them took up to 0.13 s */
const WP=[];let WPT=0;const take=(w,h)=>{const k=WP.findIndex(c=>c.width==w&&c.height==h);return k<0?mk(w,h):WP.splice(k,1)[0]},give=(...L)=>{for(const c of L)if(WP.length<2)WP.push(c);else c.width=c.height=1;clearTimeout(WPT);WPT=setTimeout(()=>{for(const c of WP.splice(0))c.width=c.height=1},30000)},NB=2;
function*pieces(g,E,L,wat,edge,draw){const{bx,by,bw,bh,HW,HH,OX,GS}=E,CW=Math.ceil(bw*GS),CH=Math.ceil(bh*GS);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const[i,j]of L){const X=(i-j)*HW+OX,Y=(i+j)*HH;if(X-HW<x0)x0=X-HW;if(X+HW>x1)x1=X+HW;if(Y<y0)y0=Y;if(Y+2*HH>y1)y1=Y+2*HH}
  x0=Math.max(0,Math.floor((x0-bx)*GS));y0=Math.max(0,Math.floor((y0-by)*GS));x1=Math.min(CW,Math.ceil((x1-bx)*GS));y1=Math.min(CH,Math.ceil((y1-by)*GS));if(x1<=x0||y1<=y0)return;
  const out=new Path2D();out.rect(bx-400,by-400,bw+800,bh+800);out.addPath(wat);/* everything but the water */
  const nx=Math.min(3,Math.ceil((x1-x0)/(CW/3))),ny=Math.min(3,Math.ceil((y1-y0)/(CH/3))),w=Math.ceil((x1-x0)/nx),h=Math.ceil((y1-y0)/ny),pw=Math.ceil(CW/3)+1,ph=Math.ceil(CH/3)+1,A=take(pw,ph),B=take(pw,ph)/* their own: another chunk may be painted whole while this one waits */,s=A.getContext('2d'),b=B.getContext('2d');
  for(let n=0;n<nx*ny;n++){const ox=x0+(n%nx)*w,oy=y0+((n/nx)|0)*h,at=c=>c.setTransform(GS,0,0,GS,-bx*GS-ox,-by*GS-oy);s.setTransform(1,0,0,1,0,0);at(s);
    const v=E.view;
    if(v&&(ox+w<v.l-32||oy+h<v.t-32||ox>v.r+32||oy>v.b+32))continue;
    const wx=bx+ox/GS,wy=by+oy/GS,ww=w/GS,wh=h/GS;let bank=false;for(const o of edge){for(const[X,Y]of o)if(X>wx-24&&X<wx+ww+24&&Y>wy-24&&Y<wy+wh+24){bank=true;break}if(bank)break}
    if(!bank&&!s.isPointInPath(wat,w/2,h/2))continue;s.setTransform(1,0,0,1,0,0);s.clearRect(0,0,w,h);at(s);
    yield*draw(s,b,at,A,bank,function*(c,f){c.fillStyle=f;for(let k=0;k<NB;k++){const a=Math.round(h*k/NB),z=Math.round(h*(k+1)/NB);c.fillRect(wx,wy+a/GS,ww,(z-a)/GS);yield c.canvas}});yield 1;if(bank){at(s);s.globalCompositeOperation='destination-out';s.fillStyle='#000';s.fill(out,'evenodd');s.globalCompositeOperation='source-over'}g.drawImage(A,0,0,w,h,bx+ox/GS,by+oy/GS,w/GS,h/GS);yield 1}
  for(const c of[s,b]){c.globalCompositeOperation='source-over';c.globalAlpha=1}give(A,B)}
/* E: g, bx,by,bw,bh (chunk in world px), i0,i1,j0,j1 (its tiles), GS, OX,HW,HH, wm,dd, noise */
function*paint(g,E){if(!W.ready||!K)return;if(!DN){regions(E.zone);yield 1}const{bx,by,bw,bh,HW,HH,OX,GS}=E,PX=(x,y)=>[(x-y)*HW+OX,(x+y)*HH];
  /* tiles of the river that really touch this chunk */
  let a0=1e9,a1=-1,b0=1e9,b1=-1;const L=[];for(let j=E.j0;j<E.j1;j++)for(let i=E.i0;i<E.i1;i++){if(!K[j*N+i])continue;const[X,Y]=PX(i,j);if(X+HW*2<bx||X-HW*2>bx+bw||Y+HH*4<by||Y-HH*2>by+bh)continue;L.push([i,j]);if(i<a0)a0=i;if(i>a1)a1=i;if(j<b0)b0=j;if(j>b1)b1=j}
  if(!L.length)return;const R=5,w=(a1-a0+1)*R+3,h=(b1-b0+1)*R+3,F=new Float32Array(w*h).fill(1);
  let c=0;for(const[i,j]of L){for(let v=0;v<=R;v++)for(let u=0;u<=R;u++)F[((j-b0)*R+v+1)*w+(i-a0)*R+u+1]=field(E,i+u/R,j+v/R);if(++c%500==0)yield 1}
  /* a sample that was cut off at the edge of the listed tiles stays land there; the listed tiles reach past the chunk, so it never shows */
  const G=(x,y)=>PX(a0+(x-1)/R,b0+(y-1)/R),SMO=L=>!window.HRM?L:L.map(o=>{for(let z=0;z<3;z++){const c=[];for(let k=0;k<o.length;k++){const p=o[k],q=o[(k+1)%o.length];if(Math.hypot(p[0]-q[0],p[1]-q[1])>40){c.push(p,q);continue}c.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75])}o=c}const xs=o.map(p=>p[0]),ys=o.map(p=>p[1]);if(Math.max(...xs)-Math.min(...xs)<170&&o.length>8){const n=o.length,cx=xs.reduce((a,b)=>a+b)/n,cy=ys.reduce((a,b)=>a+b)/n;let A=0,B=0,C=0;for(const p of o){const x=p[0]-cx,y=(p[1]-cy)*2;A+=x*x;B+=x*y;C+=y*y}const t=.5*Math.atan2(2*B,A-C),ct=Math.cos(t),st=Math.sin(t);let U=0,V=0;for(const p of o){const x=p[0]-cx,y=(p[1]-cy)*2,u=x*ct+y*st,v=-x*st+y*ct;U+=u*u;V+=v*v}U=Math.sqrt(2*U/n)*.94;V=Math.sqrt(2*V/n)*1.12;return o.map(p=>{const x=p[0]-cx,y=(p[1]-cy)*2,u=x*ct+y*st,v=-x*st+y*ct,h=Math.atan2(v/V,u/U),w=1+.07*Math.sin(h*3+cx)+.05*Math.sin(h*5+cy),X=U*w*Math.cos(h),Y=V*w*Math.sin(h);return[p[0]*.15+(cx+X*ct-Y*st)*.85,p[1]*.15+(cy+(X*st+Y*ct)/2)*.85]})}return o}),edge=SMO(outline(F,w,h,.5,G)),bank=pathOf(SMO(outline(F,w,h,.66,G)));yield 1;const wet=pathOf(SMO(outline(F,w,h,.585,G))),wat=pathOf(edge);yield 1;
  g.save();
  /* the lie of the banks, one small picture: earth or sand, in the colour of each */
  const tw=a1-a0+3,th=b1-b0+3;let sandy=0;const tone=(e,d)=>{const c=mk(tw,th),x=c.getContext('2d'),im=x.createImageData(tw,th),P=im.data;for(let j=0;j<th;j++)for(let i=0;i<tw;i++){const X=Math.min(N-1,Math.max(0,a0-1+i)),Y=Math.min(N-1,Math.max(0,b0-1+j)),v=SW[Y*N+X],k=(j*tw+i)*4;for(let q=0;q<4;q++)P[k+q]=e[q]+(d[q]-e[q])*v}x.putImageData(im,0,0);return c};
  let dawn=0,rough=0;for(const[i,j]of L){const q=j*N+i;if(DN[q]>dawn)dawn=DN[q];if(RG[q]>rough)rough=RG[q];if(SW[q]>sandy)sandy=SW[q]}const tuned=dawn>.01||rough>.01;
  /* the same kind of picture from any rule: f(tile) -> [r,g,b,a] */
  const tile=f=>{const c=mk(tw,th),x=c.getContext('2d'),im=x.createImageData(tw,th);for(let j=0;j<th;j++)for(let i=0;i<tw;i++)im.data.set(f(Math.min(N-1,Math.max(0,b0-1+j))*N+Math.min(N-1,Math.max(0,a0-1+i))),(j*tw+i)*4);x.putImageData(im,0,0);return c};
  /* how much of the dark edge is left: 13% less in 여명의 들, 22% less in 거친 땅 */
  const ease=q=>1-.13*DN[q]-.22*RG[q],soft=(e,d)=>tuned?tile(q=>{const v=SW[q];return[0,1,2,3].map(k=>(e[k]+(d[k]-e[k])*v)*(k==3?ease(q):1))}):tone(e,d);
  const lay=c=>{const p=g.createPattern(c,'no-repeat');p.setTransform(new DOMMatrix([HW,HH,-HW,HH,...PX(a0-1,b0-1)]));return p};
  /* 1 damp earth or sand, two clear steps instead of a haze */
  g.fillStyle=lay((window.HRM?soft([58,50,30,70],[110,86,54,72]):soft([36,30,18,87],[92,66,38,96])));g.fill(bank);yield 1;g.fillStyle=lay((window.RELIEF?.lightscape?soft([90,83,55,83],[143,105,67,80]):window.HRM?soft([48,42,26,96],[92,70,44,90]):soft([30,25,16,128],[78,55,32,120])));g.fill(wet);
  /* 2 what the layers need: how much of the painted surface shows (by depth) and how dark the deep is. The masks are small and smooth on purpose, only their shape matters */
  const D=4,mw=(a1-a0+3)*D,mh=(b1-b0+3)*D,m=mk(mw,mh),d2=mk(mw,mh);
  /* 여명의 들: the river 6-7% brighter. In a chunk that has any of it the pictures and tints are taken that much brighter (GN), and where the region
     fades out the dark tint below takes it back, tile by tile. Both only multiply what is there, so texture and contrast stay, and it costs no layer of its own */
  const lt=dawn>.01,GN=lt?1/.94:1;let even=true;{let e=-1;for(const[i,j]of L){const v=ease(j*N+i);if(e<0)e=v;else if(Math.abs(v-e)>.004){even=false;break}}}
  /* a value per tile, read between tile centres as a smoothed picture of one pixel a tile would give it */
  const mix=(A,x,y)=>{x-=.5;y-=.5;const i=Math.max(0,Math.min(N-2,Math.floor(x))),j=Math.max(0,Math.min(N-2,Math.floor(y))),q=j*N+i,fx=x-i,fy=y-j;return(A[q]*(1-fx)+A[q+1]*fx)*(1-fy)+(A[q+N]*(1-fx)+A[q+N+1]*fx)*fy};
  {const mg=m.getContext('2d'),im=mg.createImageData(mw,mh),P=im.data,dg=d2.getContext('2d'),im2=dg.createImageData(mw,mh),Q=im2.data;let k=0,t=0;/* a few milliseconds a share: in one go this was a 50 ms hitch on a phone, walking along a wide river */
   for(const[i,j]of L){if(++t%90==0)yield 1;/* past this depth both masks are at their end */const far=E.dd[j*N+i]>7;for(let v=0;v<D;v++)for(let u=0;u<D;u++){const x=i+(u+.5)/D,y=j+(v+.5)/D,as=sandy>.02?mix(SW,x,y)*52/255:0,bk=lt?1-.94/(1-.06*mix(DN,x,y)):0,z=far?9:depth(E,x,y)+(E.noise(x*.42,y*.42,91)-.5)*1.5+(E.noise(x*1.3,y*1.3,19)-.5)*.6;k=(((j-b0+1)*D+v)*mw+(i-a0+1)*D+u)*4;
     P[k+3]=255*(.24+.68*sst(.5,2.7,z));const ad=.3*sst(2.1,3.9,z),o=1-(1-ad)*(1-as)*(1-bk),w=ad*(1-as)*(1-bk),v2=as*(1-bk);if(o>0){Q[k]=(8*w+58*v2)/o*GN;Q[k+1]=(36*w+118*v2)/o*GN;Q[k+2]=(50*w+112*v2)/o*GN;Q[k+3]=255*o}}}
   mg.putImageData(im,0,0);dg.putImageData(im2,0,0);yield 1;
   if(W.keep){/* where the middle tones may rise: clear of the bank */const e=mk(mw,mh),eg=e.getContext('2d'),i3=eg.createImageData(mw,mh);for(const[i,j]of L){if(++t%150==0)yield 1;for(let v=0;v<D;v++)for(let u=0;u<D;u++){const x=i+(u+.5)/D,y=j+(v+.5)/D;if(field(E,x,y)<.42)i3.data[(((j-b0+1)*D+v)*mw+(i-a0+1)*D+u)*4+3]=255*sst(.45,1.1,depth(E,x,y))}}eg.putImageData(i3,0,0);E.D.wm={c:e,o:PX(a0-1,b0-1),D,HW,HH};
     if(rough>.01){/* 거친 땅: all of the water, right up to its edge, so puddles and lakes keep their shape at night */const e2=mk(mw,mh),g2=e2.getContext('2d'),i4=g2.createImageData(mw,mh);yield 1;for(const[i,j]of L){if(++t%150==0)yield 1;const r=RG[j*N+i];if(r>.01)for(let v=0;v<D;v++)for(let u=0;u<D;u++)i4.data[(((j-b0+1)*D+v)*mw+(i-a0+1)*D+u)*4+3]=255*r*(1-sst(.42,.5,field(E,i+(u+.5)/D,j+(v+.5)/D)))}g2.putImageData(i4,0,0);E.D.wm.c2=e2}}
   yield 1}
  const iso=c=>{c.transform(HW/D,HH/D,-HW/D,HH/D,...PX(a0-1,b0-1));c.imageSmoothingEnabled=true},bed=g.createPattern(lt?lit('wbed'):IM.wbed,'repeat'),deep=g.createPattern(lt?lit('wdeep'):IM.wdeep,'repeat');
  /* a sandy bed is paler and warmer: the same pebbles, washed over with the colour of the beach. (Over sand the water is also a little clearer and bluer-green, still muted: that is in d2, with the dark of the deep) */
  const s1=sandy>.02?lay(tone(...[0,104].map(a=>[168*GN,134*GN,84*GN,a]))):null;
  /* the bank throws a narrow shade on the water below it (only where land lies up-screen: the path is moved down and its outside is filled) */
  const sh=(window.RELIEF?.lightscape?[[5,.11],[2.5,.18]]:[[7,.2],[3.5,.34]]).map(([o,a])=>{const p=new Path2D();p.rect(bx-400,by-400,bw+800,bh+800);p.addPath(wat,new DOMMatrix([1,0,0,1,0,o]));return[p,even?`rgba(14,20,14,${a*ease(L[0][1]*N+L[0][0])})`:lay(tile(q=>[14,20,14,255*a*ease(q)]))]});
  /* 3 bed, sand, painted surface let through by depth, deep water; 4 region tones and the shade of the bank */
  yield*pieces(g,E,L,wat,edge,function*(s,b,at,A,bank,all){yield*all(s,bed);if(s1)yield*all(s,s1);yield 1;
    b.globalCompositeOperation='source-over';b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,b.canvas.width,b.canvas.height);at(b);yield*all(b,deep);b.globalCompositeOperation='destination-in';iso(b);b.drawImage(m,0,0);yield b.canvas;yield 1;
    s.setTransform(1,0,0,1,0,0);s.drawImage(b.canvas,0,0);at(s);s.save();iso(s);s.drawImage(d2,0,0);s.restore();yield A;yield 1;
    if(NATURAL){s.save();s.globalCompositeOperation='source-atop';all(SECOND?'rgba(22,83,124,.42)':'rgba(27,77,97,.24)');s.restore()}if(bank)for(const[p,f]of sh){s.fillStyle=f;s.fill(p,'evenodd')}});
  /* 5 waterline: a thin pale lip, broken up and uneven, never an outline all the way round */
  lip(g,E,edge,[178,194,166],26,15,.48,.46,2,.55,1.6);if(window.RELIEF?.lightscape)lip(g,E,edge,[167,207,189],13,11,.52,.54,3,.83,1.3);yield 1;
  if(window.RELIEF?.living)yield*RELIEF.strand(g,E,L,field,stone,H,N);
  // Small reed colonies, seeded on the damp land side of inland water, between rock groups.
  if(NATURAL){
    g.save();g.lineCap='round';
    for(const [i,j] of L){
      if(SW[j*N+i]>.45||E.O[j*N+i]||H(i,j,217)>(SECOND?.68:.46)||E.noise(i/3,j/3,838)<(SECOND?.33:.38))continue;
      for(let n=0;n<5;n++){
        const x=i+H(i,j,n+331),y=j+H(i,j,n+431),f=field(E,x,y);
        if(f<.51||f>.74)continue;
        const [X,Y]=PX(x,y),height=SECOND?8+H(i,j,60+n)*17:7+H(i,j,60+n)*11;
        g.fillStyle='rgba(32,32,12,.3)';g.beginPath();g.ellipse(X+2,Y+1,7,2.2,0,0,Math.PI*2);g.fill();
        for(let k=0;k<14;k++){
          const s=k*23+n,t=H(i,j,s+541),b=X+(t-.5)*10,l=(t-.5)*8+H(i,j,s+637)*4-2,h=height*(.35+H(i,j,s+701)*.74);
          if(SECOND&&k===0){
            g.fillStyle='rgba(119,163,169,.46)';g.fillRect(X-7,Y+.7,11,.7);
            g.fillStyle='rgba(43,48,29,.33)';g.fillRect(X-5,Y+2,12,1)
          }
          g.lineWidth=k<7?1.5:.84;g.strokeStyle=['#333f1e','#53632b','#7d893b','#a5a45b'][k<7?k%2:1+k%3];
          g.beginPath();g.moveTo(b,Y);g.quadraticCurveTo(b+.16*l,Y-h*.67,b+l,Y-h);g.stroke()
        }
      }
    }
    g.restore();yield 1
  }
  /* 6 stones: on the water side of the line only, so they never look like something to walk round. Seeded by tile, so chunks agree */
  const st=[];for(const[i,j]of L){const h0=H(i,j,5)/(.25+1.5*sst(.38,.72,E.noise(i/4.3,j/4.3,45)));if(K[j*N+i]!=1||h0>.36)continue;const x=i+.25+H(i,j,6)*.5,y=j+.25+H(i,j,7)*.5,f=field(E,x,y);if(f>.47||E.O[j*N+i])continue;const z=depth(E,x,y);if(z>1.5)continue;const[X,Y]=PX(x,y),h1=H(i,j,8);
    const kind=h0<.03&&f<.4?4+(h1*4|0):h0<.12?(h1*4|0):8+(h1*4|0);st.push([Y,X,kind,(kind>7?.36:.2)+H(i,j,9)*(kind>7?.2:.26),h1*7%1<.5,RG[j*N+i]>.5])}
  st.sort((a,b)=>a[0]-b[0]);for(const[Y,X,k,s,fl,br]of st){const b=M.rock[k],rw=b[2]*s*.5;
    if(k<8){g.fillStyle='rgba(8,18,18,.38)';g.beginPath();g.ellipse(X+1.5,Y+.6,rw*1.08,rw*.4,0,0,6.283);g.fill()}
    g.globalAlpha=k>7?.8:1;stone(g,k,X,Y,s,fl,br);g.globalAlpha=1;
    if(k<8){g.strokeStyle='rgba(176,196,176,.4)';g.lineWidth=.8;g.beginPath();g.ellipse(X,Y+.4,rw*1.1,rw*.42,0,.35,1.5);g.stroke();g.beginPath();g.ellipse(X,Y+.4,rw*1.16,rw*.46,0,1.9,2.7);g.stroke()}}
  if(rough>.01&&E.D.wm)E.D.wm.st=st.filter(o=>o[5]);
  g.restore()}
/* a painted picture 1/.94 times as bright, made once */
const LT={},lit=k=>{if(!LT[k]){const a=IM[k],c=LT[k]=mk(a.width,a.height),g=c.getContext('2d');g.drawImage(a,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=1/.94-1;g.drawImage(a,0,0)}return LT[k]};
/* the middle tones of the painted surface as alpha: nothing for its darkest and lightest marks */
function midTone(){const z=DEEP.width,c=mk(z,z),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(DEEP,0,0);const im=g.getImageData(0,0,z,z),P=im.data,h=new Uint32Array(256);const L=k=>(P[k]*.3+P[k+1]*.59+P[k+2]*.11)|0;for(let k=0;k<P.length;k+=4)h[L(k)]++;
  const pc=f=>{let a=0;for(let v=0;v<256;v++)if((a+=h[v])>=z*z*f)return v},a=pc(.08),b=pc(.3),d=pc(.8),e=pc(.97);for(let k=0;k<P.length;k+=4){const v=L(k);P[k+3]=255*sst(a,b,v)*(1-sst(d,e,v))}g.putImageData(im,0,0);return c}
const NR=1.8;
/* generator, run once a ground chunk is finished: J.wm says where its river is. Returns the picture */
function*mid(J,GS){const m=J.wm;if(!m)return null;if(!MT)MT=midTone();const w=J.c.width>>1,h=J.c.height>>1,c=mk(w,h),g=c.getContext('2d'),s=GS*w/J.c.width,sy=GS*h/J.c.height;g.drawImage(J.c,0,0,w,h);yield c;yield 1;g.globalCompositeOperation='destination-in';
  g.setTransform(s,0,0,sy,-J.bx*s,-J.by*sy);g.fillStyle=g.createPattern(MT,'repeat');g.fillRect(J.bx,J.by,w/s,h/sy);g.transform(m.HW/m.D,m.HH/m.D,-m.HW/m.D,m.HH/m.D,m.o[0],m.o[1]);g.drawImage(m.c,0,0);yield c;yield 1;m.c.width=m.c.height=0;
  if(m.c2){/* added on top at NR times the strength of the middle tones; stones are left out, they have their own */const e=mk(w,h),x=e.getContext('2d');x.drawImage(J.c,0,0,w,h);yield e;yield 1;x.globalCompositeOperation='destination-in';x.setTransform(s,0,0,sy,-J.bx*s,-J.by*sy);x.save();x.transform(m.HW/m.D,m.HH/m.D,-m.HW/m.D,m.HH/m.D,m.o[0],m.o[1]);x.drawImage(m.c2,0,0);x.restore();yield e;yield 1;
    x.globalCompositeOperation='destination-out';for(const[Y,X,k,z]of m.st||[]){const b=M.rock[k];x.beginPath();x.ellipse(X,Y-b[3]*z*.3,b[2]*z*.5,b[3]*z*.5,0,0,6.283);x.fill()}
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.drawImage(e,0,0);g.globalAlpha=NR-1;g.drawImage(e,0,0);g.globalAlpha=1;e.width=e.height=m.c2.width=m.c2.height=0}
  J.wm=null;return c}
/* L: [picture, screen x, y, size] per chunk on screen, k: how far into the night (0..1) */
function night(c,L,k){if(!W.lift||k<.02||!L.length)return;const o=c.globalCompositeOperation;c.globalCompositeOperation='lighter';c.globalAlpha=.062*W.lift*k;for(const[p,x,y,z,h=z]of L)c.drawImage(p,x,y,z,h);c.globalAlpha=1;c.globalCompositeOperation=o}
/* ripple pictures: eight loose groups of tapered, slightly bent strokes, no two alike, in two tints (pale crests, dark hollows).
   CW x CH picture px, drawn once at start */
const CW=300,CH=72,NW=8;
function waves(){WV=[];for(const[col,sd]of[['#c3dace',1],['#0c2a34',2]]){const c=mk(CW,CH*NW),g=c.getContext('2d');g.fillStyle=col;
  for(let k=0;k<NW;k++){let n=0;const r=()=>H(k,n++,sd*97),m=5+(r()*4|0);for(let q=0;q<m;q++){const L=20+Math.pow(r(),2)*105,x0=8+r()*(CW-16-L),y0=CH*k+CH*(.16+.68*(q+r()*.8)/m),wd=1.3+r()*1.5+L*.008,b1=(r()-.5)*L*.2,b2=(r()-.5)*L*.07,ph=r()*6.283,P=14,up=[],dn=[];
      for(let t=0;t<=P;t++){const u=t/P,y=y0+b1*Math.sin(u*Math.PI)+b2*Math.sin(u*7+ph),e=wd*Math.pow(Math.sin(u*Math.PI),.8)*(.7+.3*Math.sin(u*9+ph));up.push([x0+u*L,y-e]);dn.unshift([x0+u*L,y+e*.6])}
      g.globalAlpha=.4+r()*.6;g.beginPath();up.concat(dn).forEach(([x,y],t)=>t?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}}
  WV.push(c)}}
/* which way the ripples of a tile lie: down the current, or (ponds, lakes) level across the screen */
const LV=[Math.SQRT1_2,-Math.SQRT1_2],way=(E,q)=>{const x=E.FX[q*2],y=E.FX[q*2+1];return E.RM[q]&&(x||y)?[x,y]:LV};
/* where ripples start: worked out once per tile, kept as a byte (0 unknown, 1 none, 2+ = picture) */
function anchor(E,i,j){const q=j*N+i;if(H(i,j,31)>.5)return 1;const x=i+.5,y=j+.5,[fx,fy]=way(E,q);if(!E.RM[q]&&H(i,j,38)>.55||depth(E,x,y)<1.35)return 1;
  for(const t of[-2.3,-1.2,1.2,2.3])for(const s of[-.45,.45]){const a=x+fx*t-fy*s,b=y+fy*t+fx*s;if(a<0||a>=N||K[(b|0)*N+(a|0)]!=1||field(E,a,b)>.36)return 1}return 2+(H(i,j,32)*NW|0)}
/* E: c, camX,camY,W,H,r=[i0,i1,j0,j1],time,FX (flow per tile), HW,HH, wm,dd,noise, LQ */
function flow(c,E){if(!W.ready||!K)return;if(!WV)waves();if(!AN)AN=new Uint8Array(N*N);const[i0,i1,j0,j1]=E.r,{HW,HH,time}=E;c.save();
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*N+i;if(K[q]!=1)continue;let k=AN[q];if(!k)k=AN[q]=anchor(E,i,j);if(k<2)continue;const h=H(i,j,33);if(E.LQ&&h<.5)continue;
    const X=(i-j)*HW-E.camX,Y=(i+j+1)*HH-E.camY;if(X<-140||X>E.W+140||Y<-80||Y>E.H+80)continue;
    const v=H(i,j,34),still=!E.RM[q],pd=PD[q],dur=(still?8+h*6:5+h*4.5)*(pd?2.2:1),u=(time/dur+v)%1,run=pd?.1:still?.3+v*.2:1.1+v*.9,t=(u-.5)*run,[fx,fy]=way(E,q),a=Math.sin(u*Math.PI),dk=H(i,j,35)<.4?1:0,s=.0062+H(i,j,36)*.0042/* tiles per picture px */,yaw=(H(i,j,37)-.5)*.34,ax=fx-fy*yaw,ay=fy+fx*yaw;
    /* picture x runs along the flow as seen on screen; picture y stays upright, so every stroke follows the current */
    c.setTransform(E.S*(ax-ay)*HW*s,E.S*(ax+ay)*HH*s,0,E.S*30*s,E.S*(X+(fx-fy)*HW*t),E.S*(Y+(fx+fy)*HH*t));
    c.globalAlpha=a*(dk?.45:.25+.24*h)*(pd?.6:1);c.drawImage(WV[dk],0,(k-2)*CH,CW,CH,-CW/2,-CH/2,CW,CH)}
  c.restore()}
const W=window.WATERFX={ready:false,init,on,paint,flow,mid,night,keep:!/[?&]wnight=0\b/.test(location.search),lift:/[?&]wnight=0\b/.test(location.search)?0:1,field,lib:{onCard,mk,H,sst,outline,pathOf,field,depth,stone,pieces,lip},onReady:f=>W.ready?f():cbs.push(f)};
})();
