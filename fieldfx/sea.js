/* 손맛 온라인 · 바다 그림 (SEAFX). Off: ?sea=0 (the sea as it was). Rivers, ponds and lakes stay with fieldfx/water.js, whose helpers it borrows.
   Pictures only: tiles, collision and the waterline (seaInit's field) are read, never changed.
   paint(g,E) : generator, called while a ground chunk is baked: sea bottom, painted surface, wet shore. Standing water costs nothing per frame.
   flow(c,E)  : per frame. Long swells roll in from the open sea and a thin wash runs up the shore and slides back; no other water does either.
   on(q)      : this tile belongs to the new sea, so the old painter leaves it alone. */
(function(){'use strict';
const OFF=/[?&]sea=0\b/.test(location.search),LB=window.WATERFX&&WATERFX.lib,IM={};let K=null,N=0,CO=null,AS=null,n=0;
if(OFF||!LB){window.SEAFX={ready:false,on:()=>false,init(){},*paint(){},flow(){},onReady(){}};return}
const{mk,H,sst,outline,pathOf,field,depth,stone}=LB,cbs=[],NAMES=['wsea','wseabed'];
for(const k of NAMES){const g=new Image();g.decoding='async';g.onload=()=>{IM[k]=g;if(++n==NAMES.length){W.ready=true;for(const f of cbs)f()}};g.src='art/field/'+k+'.webp?v=1'}
/* K: 1 = open sea (and the sea under the piers), 2 = land right beside it */
function init(E){if(K)return;N=E.N;const k=new Uint8Array(N*N),{T,WATER}=E;for(let q=0;q<N*N;q++)if(E.WET(q)){const i=q%N,j=(q/N)|0;
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=N||y>=N)continue;const p=y*N+x;if(!a&&!b)k[p]=1;else if(!k[p]&&T[p]!=WATER)k[p]=2}}K=k}
const on=q=>!!K&&W.ready&&K[q]>0;
/* the sea takes the character of the coast it lies nearest to: CO cold and clear (snow), AS dark and heavy (ash), 0..1 per tile.
   Spread from the shore outwards, then smoothed widely, so two coasts blend somewhere out at sea */
function*regions(kind){const L=new Uint8Array(N*N);let o=[];for(let q=0;q<N*N;q++)if(K[q]==2){L[q]=kind(q%N,(q/N)|0)+1;o.push(q)}
  for(let n=0;n<o.length;n++){const q=o[n],i=q%N;for(const d of[1,-1,N,-N]){const p=q+d;if(p<0||p>=N*N||d==1&&i==N-1||d==-1&&!i||L[p]||K[p]!=1)continue;L[p]=L[q];o.push(p)}}yield 1;
  const R=5,box=function*(F){const u=new Float32Array(N*N),v=new Float32Array(N*N);for(let j=0;j<N;j++){let s=0;for(let i=-R;i<N;i++){if(i+R<N)s+=F[j*N+i+R];if(i-R-1>=0)s-=F[j*N+i-R-1];if(i>=0)u[j*N+i]=s}}yield 1;for(let i=0;i<N;i++){let s=0;for(let j=-R;j<N;j++){if(j+R<N)s+=u[(j+R)*N+i];if(j-R-1>=0)s-=u[(j-R-1)*N+i];if(j>=0)v[j*N+i]=s}}return v};
  const A=new Float32Array(N*N),C=new Float32Array(N*N),D=new Float32Array(N*N);for(let q=0;q<N*N;q++)if(L[q]){A[q]=1;if(L[q]==3)C[q]=1;if(L[q]==4)D[q]=1}
  yield 1;const twice=function*(F){const o=yield*box(F);yield 1;const p=yield*box(o);yield 1;return p},a=yield*twice(A),c=yield*twice(C),d=yield*twice(D);for(let q=0;q<N*N;q++)if(K[q]){c[q]=sst(.15,.85,c[q]/a[q]);d[q]=sst(.15,.85,d[q]/a[q])}CO=c;AS=d;yield 1}
/* coasts drawn on slanted tile steps come out as saw teeth: each point moves to the average of its neighbours along the line (about a tile's length) */
const calm=P=>P.map(o=>{const n=o.length;if(n<24)return o;return o.map((_,k)=>{let x=0,y=0,s=0;for(let d=-6;d<=6;d++){const p=o[(k+d+n)%n],w=7-Math.abs(d);x+=p[0]*w;y+=p[1]*w;s+=w}return[x/s,y/s]})});
function*paint(g,E){if(!W.ready||!K)return;const{bx,by,bw,bh,HW,HH,OX,GS}=E,PX=(x,y)=>[(x-y)*HW+OX,(x+y)*HH];
  let a0=1e9,a1=-1,b0=1e9,b1=-1;const L=[];for(let j=E.j0;j<E.j1;j++)for(let i=E.i0;i<E.i1;i++){if(!K[j*N+i])continue;const[X,Y]=PX(i,j);if(X+HW*2<bx||X-HW*2>bx+bw||Y+HH*4<by||Y-HH*2>by+bh)continue;L.push([i,j]);if(i<a0)a0=i;if(i>a1)a1=i;if(j<b0)b0=j;if(j>b1)b1=j}
  if(!L.length)return;if(!CO)yield*regions(E.kind);
  const R=5,w=(a1-a0+1)*R+3,h=(b1-b0+1)*R+3,F=new Float32Array(w*h).fill(1);let c=0;for(const[i,j]of L){const far=E.dd[j*N+i]>3;for(let v=0;v<=R;v++)for(let u=0;u<=R;u++)F[((j-b0)*R+v+1)*w+(i-a0)*R+u+1]=far?0:field(E,i+u/R,j+v/R);if(++c%500==0)yield 1}
  const G=(x,y)=>PX(a0+(x-1)/R,b0+(y-1)/R),raw=outline(F,w,h,.5,G),edge=calm(raw),bank=pathOf(calm(outline(F,w,h,.74,G))),wet=pathOf(calm(outline(F,w,h,.62,G))),wat=pathOf(edge);yield 1;
  g.save();const tw=a1-a0+3,th=b1-b0+3,at=(i,j)=>Math.min(N-1,Math.max(0,b0-1+j))*N+Math.min(N-1,Math.max(0,a0-1+i));
  /* one small picture, a colour per tile, laid over the ground: f(tile) -> [r,g,b,a] */
  const lay=f=>{const c=mk(tw,th),x=c.getContext('2d'),im=x.createImageData(tw,th);for(let j=0;j<th;j++)for(let i=0;i<tw;i++)im.data.set(f(at(i,j)),(j*tw+i)*4);x.putImageData(im,0,0);const p=g.createPattern(c,'no-repeat');p.setTransform(new DOMMatrix([HW,HH,-HW,HH,...PX(a0-1,b0-1)]));return p};
  const kd=q=>E.kind(q%N,(q/N)|0);
  /* 1 the wet shore: earth, sand, snow (wet slate and slush), ash */
  const B1=[[36,30,18,80],[92,66,38,84],[58,76,92,78],[12,9,9,110]],B2=[[30,25,16,118],[78,55,32,112],[40,58,74,112],[8,6,7,140]];
  /* where the calmed line draws back from the old one, plain shore is put down first */
  const B0=[[70,56,38,255],[138,100,64,255],[104,108,114,255],[40,31,28,255]];g.fillStyle=lay(q=>B0[kd(q)]);g.fill(pathOf(raw));
  yield 1;g.fillStyle=lay(q=>B1[kd(q)]);g.fill(bank);yield 1;g.fillStyle=lay(q=>B2[kd(q)]);g.fill(wet);
  g.save();g.clip(wat);
  /* 2 the bottom: sand and pebbles; blue-grey and paler under cold water, almost black off the ash coast */
  g.fillStyle=g.createPattern(IM.wseabed,'repeat');g.fillRect(bx,by,bw,bh);let cold=0,ash=0;for(const[i,j]of L){const q=j*N+i;if(CO[q]>cold)cold=CO[q];if(AS[q]>ash)ash=AS[q]}
  if(cold>.01||ash>.01){g.fillStyle=lay(q=>{const c=CO[q],a=AS[q],s=c+a;return s<.01?[60,60,60,0]:[(132*c+24*a)/s,(180*c+20*a)/s,(212*c+23*a)/s,255*Math.min(.8,.44*c+.5*a)]});g.fillRect(bx,by,bw,bh)}yield 1;
  /* 3 the painted surface, let through by depth. Cold water stays clear further out */
  {const D=4,mw=tw*D,mh=th*D,m=mk(mw,mh),mg=m.getContext('2d'),im=mg.createImageData(mw,mh),P=im.data,d2=mk(mw,mh),dg=d2.getContext('2d'),i2=dg.createImageData(mw,mh),Q=i2.data;let k=0,t=0;
   for(const[i,j]of L){const q=j*N+i,co=CO[q],far=E.dd[q]>13;for(let v=0;v<D;v++)for(let u=0;u<D;u++){const x=i+(u+.5)/D,y=j+(v+.5)/D,z=far?14:depth(E,x,y)+(E.noise(x*.34,y*.34,91)-.5)*1.9+(E.noise(x*1.1,y*1.1,19)-.5)*.7;k=(((j-b0+1)*D+v)*mw+(i-a0+1)*D+u)*4;
     P[k+3]=255*(.2-.12*co+(.76-.04*co)*sst(.5,2.7+3.6*co,z));Q[k]=7;Q[k+1]=24;Q[k+2]=40;Q[k+3]=255*(.27-.1*co)*sst(3,10,z)}if(++t%90==0)yield 1}
   mg.putImageData(im,0,0);dg.putImageData(i2,0,0);yield 1;
   /* put together in four quarters, one a share */
   const qw=Math.ceil(Math.ceil(bw*GS)/2),qh=Math.ceil(Math.ceil(bh*GS)/2),SC=mk(qw,qh),s=SC.getContext('2d'),iso=c=>{c.transform(HW/D,HH/D,-HW/D,HH/D,...PX(a0-1,b0-1));c.imageSmoothingEnabled=true};
   for(let n=0;n<4;n++){const ox=(n&1)*qw,oy=(n>>1)*qh;s.setTransform(GS,0,0,GS,-bx*GS-ox,-by*GS-oy);s.globalCompositeOperation='copy';s.fillStyle=s.createPattern(IM.wsea,'repeat');s.fillRect(bx,by,bw+2,bh+2);s.globalCompositeOperation='destination-in';iso(s);s.drawImage(m,0,0);s.setTransform(1,0,0,1,0,0);s.globalCompositeOperation='source-over';
    g.drawImage(SC,bx+ox/GS,by+oy/GS,qw/GS,qh/GS);yield 1}
   SC.width=SC.height=1;g.save();iso(g);g.drawImage(d2,0,0);g.restore()}
  if(cold>.01||ash>.01){g.fillStyle=lay(q=>{const c=CO[q],a=AS[q],s=c+a;return s<.01?[60,60,60,0]:[(112*c+38*a)/s,(164*c+36*a)/s,(214*c+46*a)/s,255*(.27*c+.27*a)]});g.fillRect(bx,by,bw,bh)}
  yield 1;
  /* 4 a narrow shade under the land */
  for(const[o,a]of[[6,.14],[3,.24]]){const p=new Path2D();p.rect(bx-400,by-400,bw+800,bh+800);p.addPath(wat,new DOMMatrix([1,0,0,1,0,o]));g.fillStyle=`rgba(14,20,18,${a})`;g.fill(p,'evenodd');yield 1}
  g.restore();
  /* 5 waterline: the same thin broken lip as the rivers have; the moving wash does the rest */
  g.lineCap='round';for(const o of edge)for(let k=0;k<o.length;k++){const p=o[k],q=o[(k+1)%o.length],v=E.noise(p[0]/30,p[1]/17,71);if(v<.5)continue;if(Math.hypot(q[0]-p[0],q[1]-p[1])>40)continue;
    g.strokeStyle=`rgba(190,204,196,${Math.min(.45,(v-.48)*1.8).toFixed(2)})`;g.lineWidth=.7+(v-.5)*1.4;g.beginPath();g.moveTo(p[0],p[1]+.8);g.lineTo(q[0],q[1]+.8);g.stroke()}
  /* 6 pebbles in the shallows of earth and ash coasts; sand and snow shores stay clean. Water side only */
  const st=[];for(const[i,j]of L){const q=j*N+i;if(K[q]!=1||E.dd[q]>2||E.O[q])continue;const k=kd(q);if(k==1||k==2||CO[q]>.4)continue;const h0=H(i,j,5)/(.2+1.5*sst(.42,.74,E.noise(i/4.3,j/4.3,45)));if(h0>.3)continue;const x=i+.25+H(i,j,6)*.5,y=j+.25+H(i,j,7)*.5;if(field(E,x,y)>.46||depth(E,x,y)>1.5)continue;const[X,Y]=PX(x,y),h1=H(i,j,8);st.push([Y,X,h0<.1?(h1*4|0):8+(h1*4|0),h0<.1?.2+H(i,j,9)*.24:.36+H(i,j,9)*.2,h1*7%1<.5])}
  st.sort((a,b)=>a[0]-b[0]);for(const[Y,X,k,s,fl]of st){g.globalAlpha=k>7?.75:1;stone(g,k,X,Y,s,fl)}
  g.restore()}
/* swells: ten long backs of water, each a wide dark hollow under a thin uneven crest. Wash: six strips of thin broken foam lace. Drawn once at start */
const CW=360,CH=64,NS=10,FW=220,FH=44,NF=6,RW=200,RH=46,NR=8;let WS=null,WF=null,WR=null;
function pics(){WS=mk(CW,CH*NS);let g=WS.getContext('2d');
  const band=(x0,y0,L,wd,b1,b2,ph,sd)=>{const up=[],dn=[],P=26;for(let t=0;t<=P;t++){const u=t/P,e=wd*Math.pow(Math.sin(u*Math.PI),.9)*(.72+.28*Math.sin(u*8+ph)*Math.sin(u*19+sd)),y=y0+b1*Math.sin(u*Math.PI)+b2*Math.sin(u*6+ph);up.push([x0+u*L,y-e*.45]);dn.unshift([x0+u*L,y+e*.55])}g.beginPath();up.concat(dn).forEach(([x,y],t)=>t?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
  for(let k=0;k<NS;k++){let n=0;const r=()=>H(k,n++,411),L=190+r()*150,x0=(CW-L)*r(),y0=CH*k+30+r()*6,b1=(r()-.5)*16,b2=(r()-.5)*7,ph=r()*6.283;
    g.fillStyle='#0a2230';for(let q=0;q<3;q++){g.globalAlpha=.17+.07*q;band(x0+q*9,y0+5-q,L-q*22,15-q*4,b1,b2,ph,q)}
    g.fillStyle='#b4cdd0';const m=2+(r()*3|0);for(let q=0;q<m;q++){const a=q/m+r()*.12,l=L*(.5/m+r()*.35/m);g.globalAlpha=.35+r()*.4;const u=(a*L+l/2)/L;band(x0+a*L,y0-6+b1*Math.sin(u*Math.PI)+b2*Math.sin(u*6+ph)+(r()-.5)*5,l,1.5+r()*1.6,(r()-.5)*4,(r()-.5)*2,r()*6,r()*6)}}
  /* the shallows: eight loose groups of short, thin, bent strokes. Greyish, so they read as light on water and not as foam */
  WR=mk(RW,RH*NR);g=WR.getContext('2d');for(let k=0;k<NR;k++){let n=0;const r=()=>H(k,n++,587),m=4+(r()*4|0);for(let q=0;q<m;q++){const L=16+Math.pow(r(),1.7)*(k<3?120:62),x0=6+r()*(RW-12-L);g.fillStyle=r()<.3?'#0f2a34':'#b3c4c2';g.globalAlpha=.35+r()*.6;band(x0,RH*k+RH*(.16+.68*(q+r()*.8)/m),L,1+r()*1.3+L*.006,(r()-.5)*L*.12,(r()-.5)*L*.05,r()*6,r()*6)}}
  WF=mk(FW,FH*NF);g=WF.getContext('2d');g.fillStyle='#d6e0da';
  for(let k=0;k<NF;k++){let n=0;const r=()=>H(k,n++,733),y0=FH*k+FH*.42;/* leading edge: broken into a few runs */let x=6+r()*10;const ph=r()*6;const Y=x=>y0+4*Math.sin(x*.035+ph)+2*Math.sin(x*.09+ph*2);
    while(x<FW-20){const l=22+r()*48;g.globalAlpha=(.55+r()*.4)*Math.sin(Math.min(1,Math.max(.12,x/FW))*Math.PI);const P=12,up=[],dn=[],wd=1.2+r()*1.7;for(let t=0;t<=P;t++){const u=t/P,X=Math.min(FW-4,x+u*l),e=wd*Math.pow(Math.sin(u*Math.PI),.6)*(.6+.4*Math.sin(u*11+ph));up.push([X,Y(X)-e]);dn.unshift([X,Y(X)+e*.7])}g.beginPath();up.concat(dn).forEach(([a,b],t)=>t?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill();x+=l+4+r()*20}
    /* lace left behind it */g.strokeStyle='#d6e0da';for(let q=0;q<4;q++){const X=20+r()*(FW-40),yy=Y(X)-5-r()*11,a=4+r()*9;g.globalAlpha=.2+r()*.25;g.lineWidth=.8+r()*.6;g.beginPath();g.ellipse(X,yy,a,a*.36,(r()-.5)*.5,r()*6,r()*6+2.5+r()*2);g.stroke()}}}
/* swell runs along (SX,SY) in tiles: down the screen, a little to the left; its crest lies across */
const SX=.62,SY=.785;let AN=null,FN=null;
const swellAt=(E,i,j)=>{if(H(i,j,51)>.15)return 1;const x=i+.5,y=j+.5;for(const t of[-3,-1.5,0,1.5,3])for(const s of[-1,1]){const a=x-SY*t+SX*s,b=y+SX*t+SY*s;if(a<1||b<1||a>=N-1||b>=N-1)continue;if(K[(b|0)*N+(a|0)]!=1||E.dd[(b|0)*N+(a|0)]<2.2)return 1}return 2+(H(i,j,52)*NS|0)};
/* wash: a tile the waterline runs through -> [x,y on the line, unit normal towards land] */
const washAt=(E,i,j)=>{if(H(i,j,61)>.62)return 0;let x=i+.5,y=j+.5;const g=(x,y)=>{const e=.9;return[field(E,x+e,y)-field(E,x-e,y),field(E,x,y+e)-field(E,x,y-e)]};let v=field(E,x,y);if(v<.03||v>.9)return 0;for(let n=0;n<4;n++){const[a,b]=g(x,y),l=Math.hypot(a,b);if(l<.1)return 0;const s=Math.max(-.5,Math.min(.5,(.44-v)/(l/1.8)));x+=a/l*s;y+=b/l*s;v=field(E,x,y)}
  if(Math.abs(v-.44)>.08||Math.abs(x-i-.5)>1.1||Math.abs(y-j-.5)>1.1)return 0;const[a,b]=g(x,y),l=Math.hypot(a,b);/* the strip is straight: leave out sharp corners */const tx=-b/l,ty=a/l;for(const s of[-1,1])if(Math.abs(field(E,x+tx*s,y+ty*s)-.44)>.2)return 0;return[x,y,a/l,b/l]};
function flow(c,E){if(!W.ready||!K)return;if(!WS)pics();if(!AN){AN=new Uint8Array(N*N);FN=new Map()}const[i0,i1,j0,j1]=E.r,{HW,HH,time}=E,S=E.S;c.save();
  const put=(img,k,w,h,x,y,ax,ay,bx,by,s,a)=>{/* picture x along (ax,ay), y along (bx,by), in tiles per picture px */const X=(x-y)*HW-E.camX,Y=(x+y)*HH-E.camY;c.setTransform(S*(ax-ay)*HW*s,S*(ax+ay)*HH*s,S*(bx-by)*HW*s,S*(bx+by)*HH*s,S*X,S*Y);c.globalAlpha=a;c.drawImage(img,0,k*h,w,h,-w/2,-h*.45,w,h)};
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*N+i;if(K[q]!=1)continue;const X=(i-j)*HW-E.camX,Y=(i+j+1)*HH-E.camY;if(X<-190||X>E.W+190||Y<-90||Y>E.H+90)continue;
    let k=AN[q];if(!k)k=AN[q]=swellAt(E,i,j);
    if(k>1&&!(E.LQ&&H(i,j,53)<.5)){/* every roll is a new one: its size, pace, picture and place are drawn again each time round, so no swell comes back the same */
      const p=time/(9+H(i,j,54)*10)+H(i,j,55),n=Math.floor(p)%4096,u=p-Math.floor(p),z=H(i+n*7,j,57),v=H(i,j+n*5,58),t=(u-.5)*(1+v*1.7),yaw=(H(i+n,j+n,56)-.5)*.42,ax=SY-SX*yaw,ay=-SX-SY*yaw,s=.0095+z*z*.0125,o=(H(i-n,j,59)-.5)*2.2;
      put(WS,H(i,j-n,52)*NS|0,CW,CH,i+.5+SX*t+SY*o,j+.5+SY*t-SX*o,ax,ay,SX,SY,s,Math.sin(u*Math.PI)*(.45+.45*v))}
    /* light, thin ripples where the bottom starts to show, drifting in slowly along the lie of the shore */
    if(E.dd[q]>=1&&E.dd[q]<4.2&&H(i,j,71)<.34&&!E.LQ){const gx=(E.dd[i<N-2?q+2:q]-E.dd[i>1?q-2:q])||0,gy=(E.dd[j<N-2?q+2*N:q]-E.dd[j>1?q-2*N:q])||0,l=Math.hypot(gx,gy);if(l>.6){const nx=-gx/l,ny=-gy/l,p=time/(5+H(i,j,72)*5)+H(i,j,73),n=Math.floor(p)%4096,u=p-Math.floor(p),t=(u-.6)*(.35+H(i,j,74)*.4),yaw=(H(i+n,j,75)-.5)*.26,x=i+.5+nx*t,y=j+.5+ny*t;
      if(field(E,x+nx*.7,y+ny*.7)<.3)put(WR,H(i+n,j,76)*NR|0,RW,RH,x,y,-ny+nx*yaw,nx+ny*yaw,nx,ny,.0095+H(i,j+n,77)*.006,Math.sin(u*Math.PI)*(.36+.22*H(i,j,78)))}}
    if(E.dd[q]<2.5){let f=FN.get(q);if(f===undefined){f=washAt(E,i,j);FN.set(q,f)}if(f&&!(E.LQ&&H(i,j,62)<.4)){/* neighbours wash together: the beat drifts slowly along the coast */const u=((time/7.5+E.noise(i/9,j/9,83)*2.6+H(i,j,63)*.1)%1+1)%1,
      up=u<.34?sst(0,.34,u):1-sst(.34,1,u)*1,a=u<.34?sst(0,.2,u):1-sst(.4,.95,u),d=-.42+.5*up;if(a>.02)put(WF,H(i,j,64)*NF|0,FW,FH,f[0]+f[2]*d,f[1]+f[3]*d,-f[3],f[2],f[2],f[3],.0125+H(i,j,65)*.004,a*.52)}}}
  c.restore()}
const W=window.SEAFX={ready:false,init,on,paint,flow,onReady:f=>W.ready?f():cbs.push(f)};
})();
