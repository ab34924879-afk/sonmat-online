/* 손맛 온라인 · 입체감 (RELIEF). 붉은모래 마을 and 솔빛 섬 have depth: walls lit and shaded by the way they face, shadows as long as each building is
   tall, and a floor with height (rippled sand or standing grass, a raised square, sunken roads). Everything is made ahead (tools/build_relief.py) or painted into
   the ground once, so a frame costs what it did before. Tiles, walls, roads and where one can walk are not touched.
   Off: ?relief=0. Parts for a comparison: ?relief=b (buildings) g (ground) s (shadows), any mix */
(function(){'use strict';
const m=/[?&]relief=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'bgs';if(!/[bgs]/.test(v)||!window.FIELDART_META){window.RELIEF=null;return}
const BON=v.includes('b'),GON=v.includes('g'),SON=v.includes('s'),META=window.FIELDART_META,TEX={};let left=0;
for(const k of['dbld1','dbld2','tbld1','tbld2','tbld1o','tbld2o'])META[k+'r']=META[k]||META[k.slice(0,-1)];/* same cells as the originals, which stay as they are */
const ONE=new Set(['house1','house2'].map(k=>'art/town/'+k));for(const k of['smith','armor','potion','sage'])ONE.add('art/shop/low/'+k).add('art/shop/low/'+k+'-o');for(const k of['cottage','house1','house2'])for(const t of['ajar','open'])ONE.add('art/homes/'+k+'-'+t);
const R=window.RELIEF={ready:!GON,shades:SON,cat:c=>BON&&META[c+'r']?c+'r':c};
if(GON)for(const[k,tl]of[['sand',6],['pave',4],['road',5],['grass',1],['path',5],['cob',4]]){left++;const im=new Image();im.decoding='async';im.onload=()=>{TEX[k]={im,tl};if(!--left)R.ready=true};im.src='art/field/rl_'+k+'.webp?v=1'}

/* what stands on each 3x3 block, for its shadow: [x0,y0,x1,y1,height] in tiles and world px, straight from the pictures */
const BOX={dbld1:[[[0,0,2.7,.35,95],[0,0,.4,2.6,80],[.3,.2,2.8,2.6,105],[.8,.7,1.4,1.3,190]],[[.1,.1,2.9,2.8,112],[.5,.3,1.7,1.4,150]],[[.1,.1,2.9,2.9,160],[.3,.3,1.3,1.3,205]],[[.1,.1,2.2,2.8,100],[1.9,.4,2.9,2.7,58]],[[.15,2.05,.75,2.65,150],[2.05,.15,2.65,.75,150]]],
  dbld2:[[[.1,.3,2,2.8,125],[1.8,.4,2.9,2.4,85],[.5,.7,1.6,1.8,160]],[[.4,.4,2.3,2.8,215],[1.9,.3,2.9,2.4,80]],[[.1,.1,2.9,2.9,62],[.1,.3,1.2,2.3,105],[1.7,.1,2.9,1.4,120]],[[.1,.3,2.3,2.8,125],[1.5,.2,2.9,1.9,160],[1.6,.4,2.5,1.3,228]],[[.1,.1,2.9,2.8,80],[.4,.3,1.4,1.4,112]]]};
const SX=.46,SY=.11;/* px of shadow to the right and down for each px of height: the sun stands in the upper left, as in world/clarity.js */
const hull=P=>{P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=[],c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);for(const pass of[P,P.slice().reverse()]){const s=h.length;for(const p of pass){while(h.length>=s+2&&c(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop()}return h};

/* the outline of a set of tiles: a smooth field with a little unevenness, followed at one level (marching squares), in tiles. Q points to a tile, W x H
   tiles from x0,y0. The town's road is made once; elsewhere it is made for each chunk, with tiles to spare round it, so chunks meet */
function*outline(E,x0,y0,W,H,on){const{noise}=E,Q=4,n=W*Q,m=H*Q,w=n+1,LV=.46;
  let F=new Float32Array(w*(m+1));for(let b=0;b<=m;b++)for(let a=0;a<=n;a++)F[b*w+a]=on(x0+Math.floor((a+.5)/Q),y0+Math.floor((b+.5)/Q));
  for(let p=0;p<4;p++)for(const st of[1,w]){const G=new Float32Array(F.length);for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){const k=b*w+a,t=st==1?a:b,l=Math.max(-t,-2),r=Math.min((st==1?n:m)-t,2);let s=0;for(let q=l;q<=r;q++)s+=F[k+q*st];G[k]=s/(r-l+1)}F=G;yield 0}
  for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){const v=F[b*w+a];if(v>.02&&v<.98)F[b*w+a]+=(noise((x0+a/Q)/.9,(y0+b/Q)/.9,771)-.5)*.34*(1-Math.abs(v*2-1)*.6)}yield 0;
  const seg=new Map(),key=p=>Math.round(p[0]*1e3)+','+Math.round(p[1]*1e3),at=(a,b)=>F[b*w+a]-LV;
  for(let b=0;b<m;b++)for(let a=0;a<n;a++){const c=[at(a,b),at(a+1,b),at(a+1,b+1),at(a,b+1)],k=(c[0]>0)|(c[1]>0)<<1|(c[2]>0)<<2|(c[3]>0)<<3;if(!k||k==15)continue;
    const V=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]],e=q=>{const p=V[q],r=V[(q+1)%4],t=c[q]/(c[q]-c[(q+1)%4]);return[x0+(p[0]+(r[0]-p[0])*t)/Q,y0+(p[1]+(r[1]-p[1])*t)/Q]};
    /* from the edge where the road is left to the one where it is entered: the road stays on one side all along */
    const O=[],I=[];for(let q=0;q<4;q++){const f=c[q]>0,g=c[(q+1)%4]>0;if(f&&!g)O.push(q);else if(!f&&g)I.push(q)}O.forEach((q,z)=>{const s=e(q),t=e(I[O.length>1?(I.indexOf((q+3)%4)<0?z:I.indexOf((q+3)%4)):0]);seg.set(key(s),[s,t])})}
  yield 0;const L=[],ends=new Set();for(const[,t]of seg.values())ends.add(key(t));const open=[...seg.keys()].filter(k=>!ends.has(k));/* open ends first */
  while(seg.size){let k=open.pop();if(k===undefined)k=seg.keys().next().value;let s=seg.get(k);if(!s)continue;const p=[s[0]];while(s){seg.delete(k);p.push(s[1]);k=key(s[1]);s=seg.get(k)}if(p.length>12)L.push(p)}
  return{L,F,n,m,x0,y0,Q,LV}}
/* the same area as one path to fill, cell by cell */
function*area(R,px){const{F,n,m,LV,Q,x0,y0}=R,W=n+1,cl=new Path2D();
  for(let b=0;b<m;b++){if(b%48==47)yield 0;for(let a=0;a<n;a++){const k=b*W+a,c4=[F[k]-LV,F[k+1]-LV,F[k+W+1]-LV,F[k+W]-LV];if(c4[0]<=0&&c4[1]<=0&&c4[2]<=0&&c4[3]<=0)continue;let e=a;
    /* a run of full cells as one long cell */if(c4[0]>0&&c4[1]>0&&c4[2]>0&&c4[3]>0){while(e+1<n&&F[b*W+e+2]>LV&&F[(b+1)*W+e+2]>LV)e++}
    const V=[[a,b],[e+1,b],[e+1,b+1],[a,b+1]],P=[];if(e>a||c4.every(x=>x>0))P.push(...V);
    else for(let z=0;z<4;z++){const p=V[z],r=V[(z+1)%4],f=c4[z],h=c4[(z+1)%4];if(f>0)P.push(p);if(f>0!=h>0){const t=f/(f-h);P.push([p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t])}}
    P.forEach((p,z)=>{const[x,y]=px(x0+p[0]/Q,y0+p[1]/Q);z?cl.lineTo(x,y):cl.moveTo(x,y)});cl.closePath();a=e}}
  return cl}
let ROAD=null;function*road(E){return ROAD||(ROAD=yield*outline(E,Math.floor(E.DV.x)-22,Math.floor(E.DV.y)-22,44,44,(i,j)=>i>=0&&j>=0&&i<E.N&&j<E.N&&E.T[j*E.N+i]==E.DIRT?1:0))}
/* a road lies lower than the ground beside it: the bank on the sunny side throws a shadow on it, the far bank catches the light */
function*sunk(q,E,RD,px,fill,sh,lip){const cl=yield*area(RD,px),A=new Path2D();for(const p of RD.L)p.forEach(([u,w],k)=>{const[x,y]=px(u,w);k?A.lineTo(x,y):A.moveTo(x,y)});
  q.save();q.fillStyle=fill;q.fill(cl);/* closes the hairlines between cells */q.strokeStyle=fill;q.lineWidth=.9;q.stroke(cl);yield q.canvas;
  q.lineJoin='round';q.lineCap='round';q.clip(cl);q.translate(3,2.6);for(const[w,a]of[[13,.13],[8,.17],[4,.24]]){q.strokeStyle='rgba('+sh+','+a+')';q.lineWidth=w;q.stroke(A)}q.restore();
  /* the lip */q.save();q.lineJoin='round';q.translate(-.7,-.7);q.strokeStyle=lip;q.lineWidth=1.4;q.stroke(A);q.restore();yield q.canvas}
/* a round square one step above the ground, with a kerb. X0,Y0 its middle on the ground; RP radius, tiles; KH height, px; J kerb stones */
function*plaza(q,E,{X0,Y0,RP,KH,J,pave,tint,sh,side,joint,stone,hi,lo,kw}){const{HW,HH}=E,K=Math.SQRT2,el=(r,dy=0)=>{q.beginPath();q.ellipse(X0,Y0+dy,r*HW*K,r*HH*K,0,0,6.2832)};
  q.save();q.translate(9,4);for(const[r,a]of[[.10,.10],[.05,.13],[0,.17]]){q.fillStyle='rgba('+sh+','+a+')';el(RP+r,KH*.4);q.fill()}q.restore();
  const sd=q.createLinearGradient(X0-RP*HW*K,0,X0+RP*HW*K,0);side.forEach((c,k)=>sd.addColorStop([0,.45,1][k],c));
  q.fillStyle=sd;q.beginPath();q.ellipse(X0,Y0,RP*HW*K,RP*HH*K,0,0,Math.PI);q.ellipse(X0,Y0-KH,RP*HW*K,RP*HH*K,0,Math.PI,0,true);q.closePath();q.fill();
  /* joints on the riser */q.strokeStyle=joint;q.lineWidth=1;q.beginPath();for(let k=1;k<J/2;k++){const a=k/J*6.2832,x=X0+Math.cos(a)*RP*HW*K,y=Y0+Math.sin(a)*RP*HH*K;q.moveTo(x,y);q.lineTo(x,y-KH)}q.stroke();
  el(RP,-KH);q.fillStyle=pave;q.fill();if(tint){q.fillStyle=tint;q.fill()}
  /* kerb stones: one by one, each with its own light */const ro=RP,ri=RP-kw;
  for(let k=0;k<J;k++){const a0=(k+.05)/J*6.2832,a1=(k+.95)/J*6.2832,t=E.hash(k*7+3,k*3+1),P=(a,r)=>[X0+Math.cos(a)*r*HW*K,Y0-KH+Math.sin(a)*r*HH*K];q.beginPath();for(let z=0;z<=3;z++)q.lineTo(...P(a0+(a1-a0)*z/3,ro));for(let z=3;z>=0;z--)q.lineTo(...P(a0+(a1-a0)*z/3,ri));q.closePath();
    q.fillStyle=stone(t);q.fill();q.strokeStyle=joint;q.lineWidth=1.1;q.stroke();
    /* light on the edge that faces the sun, shade on the other */const am=(a0+a1)/2,f=-Math.cos(am)*.8-Math.sin(am)*.6;for(const[r,s]of[[ro-.035,f],[ri+.035,-f]]){q.strokeStyle=s>0?'rgba('+hi+','+.6*s+')':'rgba('+lo+','+-.42*s+')';q.lineWidth=1.3;q.beginPath();q.moveTo(...P(a0+.012,r));q.lineTo(...P(a1-.012,r));q.stroke()}}
  q.strokeStyle='rgba('+lo+',.30)';q.lineWidth=2.4;el(ri-.02,-KH);q.stroke();yield q.canvas}
/* a side canvas over the chunk, and its way onto the chunk in three pieces */
const sheet=(D,GS)=>{const c=document.createElement('canvas');c.width=D.c.width;c.height=D.c.height;const q=c.getContext('2d');q.scale(GS,GS);q.translate(-D.bx,-D.by);return q};
function*lay(g,c){for(let k=0;k<3;k++){const h=c.height,a=Math.round(h*k/3),z=Math.round(h*(k+1)/3);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,a,c.width,z-a,0,a,c.width,z-a);g.restore();yield 1}c.width=c.height=0}
const strips=function*(q,D,GS){const c=q.canvas,h=c.height,bw=c.width/GS;for(let k=0;k<6;k++){const a=Math.round(h*k/6),z=Math.round(h*(k+1)/6);q.fillRect(D.bx,D.by+a/GS,bw,(z-a)/GS);yield c}};/* on whole pixels, so strips meet without a line */
const isoPat=(q,E,k)=>{const{im,tl}=TEX[k],s=tl/im.width,p=q.createPattern(im,'repeat');p.setTransform(new DOMMatrix([E.HW*s,E.HH*s,-E.HW*s,E.HH*s,E.OX,0]));return p};
/* boxes swept along the light, as one path */
const swept=(px,boxes,k,out)=>{const p=new Path2D();for(const[x0,y0,x1,y1,h]of boxes){const P=[],L=h*k;for(const[u,w]of[[x0-out,y0-out],[x1+out,y0-out],[x1+out,y1+out],[x0-out,y1+out]]){const[x,y]=px(u,w);P.push([x,y],[x+L*SX,y+L*SY])}hull(P).forEach(([x,y],z)=>z?p.lineTo(x,y):p.moveTo(x,y));p.closePath()}return p};
const SOFT=[[1.02,.03,.15],[.98,.01,.17],[.94,-.01,.19]],WALL=[[15,.10],[9,.15],[4,.24]];
function walls(g,L,rgb){g.lineJoin='round';g.lineCap='round';for(const[w,a]of WALL){g.strokeStyle='rgba('+rgb+','+a+')';g.lineWidth=w;g.beginPath();for(const P of L)P.forEach((p,k)=>k?g.lineTo(...p):g.moveTo(...p));g.stroke()}}

/* 붉은모래 마을: painted on a side canvas the size of the chunk, faded out at the edge of town, then laid on the chunk. A generator: it stops between
   layers when the chunk is painted ahead */
const R1=14.2,R2=18.4;/* where the floor starts to fade and ends, tiles */
function*desert(g,E){const{D,GS,HW,HH,OX,DV,DVB,i0,i1,j0,j1,N}=E;if(DV.x+R2+6<i0||DV.x-R2-6>i1||DV.y+R2+6<j0||DV.y-R2-6>j1)return;
  const X0=(DV.x-DV.y)*HW+OX,Y0=(DV.x+DV.y)*HH,px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],K=Math.SQRT2;
  if(GON){const q=sheet(D,GS),c=q.canvas,bw=c.width/GS,bh=c.height/GS;
    /* sand. A little of the old ground's broad light and shade shows through */
    q.globalAlpha=.86;q.fillStyle=isoPat(q,E,'sand');yield*strips(q,D,GS);q.globalAlpha=1;
    yield*sunk(q,E,yield*road(E),px,isoPat(q,E,'road'),'52,28,12','rgba(255,226,166,.30)');
    yield*plaza(q,E,{X0,Y0,RP:3.45,KH:7,J:44,kw:.42,pave:isoPat(q,E,'pave'),tint:'rgba(255,226,170,.10)',sh:'58,32,14',side:['#a27a4a','#7a5730','#4c341d'],joint:'rgba(60,35,16,.6)',stone:t=>'hsl('+(31+t*4)+','+(42+t*6)+'%,'+(59+t*8)+'%)',hi:'255,240,205',lo:'70,40,18'});
    /* fade out at the edge of town, on an ellipse */
    q.globalCompositeOperation='destination-in';q.save();q.translate(X0,Y0);q.scale(1,.5);const f=q.createRadialGradient(0,0,R1*HW*K,0,0,R2*HW*K);f.addColorStop(0,'#000');f.addColorStop(.5,'rgba(0,0,0,.55)');f.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=f;q.fillRect(D.bx-X0-2,(D.by-Y0)*2-4,bw+4,bh*2+8);q.restore();yield c;
    yield*lay(g,c)}
  if(!SON)return;
  /* shadows: every box of a building swept along the light, all of a building in one shape so overlaps do not darken. Three sizes make a short soft edge */
  const near=DVB.filter(b=>b.i+9>i0&&b.i-7<i1&&b.j+9>j0&&b.j-7<j1),bx=[];for(const b of near)for(const[x0,y0,x1,y1,h]of BOX[b.des[0]][b.des[1]])bx.push([b.i+x0,b.j+y0,b.i+x1,b.j+y1,h]);
  for(const[k,o,a]of SOFT){g.fillStyle='rgba(62,34,30,'+a+')';g.fill(swept(px,bx,k,o),'nonzero')}
  /* the well */{const w=DVB.well;if(w!=null){const i=w%N,j=(w/N)|0;g.fillStyle='rgba(62,34,30,.34)';g.fill(swept(px,[[i+.2,j+.2,i+.8,j+.8,46]],1,0),'nonzero')}}yield 1;
  /* where the walls meet the ground */walls(g,near.filter(b=>!(b.des[0]=='dbld1'&&b.des[1]==4)).map(b=>[px(b.i+3,b.j),px(b.i+3,b.j+3),px(b.i,b.j+3)]),'56,30,16')}

/* 솔빛 섬 (town and fields): grass with blades that stand up, a low roll of the land, sunken paths, a raised cobbled square, and shadows of everything that
   stands. Shores, water and sand stay as they were: the new ground thins out before it reaches them */
let SB=null;function solBoxes(E){if(SB)return SB;const L=[],W=[];const add=(i,j,b)=>{for(const[x0,y0,x1,y1,h]of b)L.push([i+x0,j+y0,i+x1,j+y1,h])},wall=(x0,y0,x1,y1)=>W.push([x0,y0,x1,y1]);
  for(const b of E.BLD){if(!E.sol(b.i+1,b.j+1))continue;if(b.low){const n=b.n,x1=b.i+n-.25,y1=b.j+n-.25,Rt=b.kind=='smith'||b.kind=='armor',dx=Rt?b.low.d:b.low.w,dy=Rt?b.low.w:b.low.d,x0=x1-dx,y0=y1-dy;
      L.push([x0,y0,x1,y1,66],Rt?[x0+dx*.42,y0,x0+dx*.58,y1,100]:[x0,y0+dy*.42,x1,y0+dy*.58,100]);wall(x0,y0,x1,y1)}
    else if(b.kind=='house'){add(b.i,b.j,[[.2,.2,2.85,2.85,88],[.2,1.3,2.85,1.7,138]]);wall(b.i+.2,b.j+.2,b.i+2.9,b.j+2.9)}
    else{const n=b.n||3;add(b.i,b.j,[[.2,.2,n-.1,n-.1,110]]);wall(b.i+.2,b.j+.2,b.i+n-.1,b.j+n-.1)}}
  if(window.SOLBIG&&SOLBIG.HOUSES)for(const[k,i,j]of SOLBIG.HOUSES){const x=E.C+i,y=E.C+j;if(k=='house1')add(x,y,[[.2,.2,2.85,2.85,120],[.2,1.3,2.85,1.7,190]]);else add(x,y,[[.3,.4,2,2.85,74],[1,.4,1.3,2.85,112],[1.6,.2,2.85,1.5,58]]);wall(x+.2,y+.2,x+2.9,y+2.9)}
  return SB={L,W}}
const PR=6.5,PK=5;/* the square: radius, tiles, and height, px */
function*sol(g,E){const{D,GS,HW,HH,OX,C,T,O,N,WATER,SAND,GR,DIRT,STONE,i0,i1,j0,j1,noise,hash}=E;let any=false;const on=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&E.sol(i,j);
  for(let j=j0;j<j1&&!any;j+=3)for(let i=i0;i<i1;i+=3)if(on(i,j)){any=true;break}if(!any)return;
  const px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],M=4,x0=i0-M,y0=j0-M,W=i1-i0+2*M,H=j1-j0+2*M;
  if(GON){const q=sheet(D,GS),c=q.canvas,inP=(i,j)=>Math.hypot(i+.5-C,j+.5-C)<PR+1.2;
    /* grass, upright on the screen: 384 world px to a picture */const G=TEX.grass.im,gp=q.createPattern(G,'repeat');gp.setTransform(new DOMMatrix([G.width?384/G.width:.5,0,0,384/G.width,0,0]));q.fillStyle=gp;yield*strips(q,D,GS);
    const path=yield*outline(E,x0,y0,W,H,(i,j)=>on(i,j)&&T[j*N+i]==DIRT?1:0);yield 1;yield*sunk(q,E,path,px,isoPat(q,E,'path'),'24,17,8','rgba(176,190,96,.34)');
    /* grass leaning over the edge of the path */{const P=[new Path2D(),new Path2D(),new Path2D()],bx=D.bx,by=D.by,bw=c.width/GS,bh=c.height/GS;for(const L of path.L)for(let k=0;k<L.length;k++){const[u,w]=L[k],[X,Y]=px(u,w);if(X<bx-12||X>bx+bw+12||Y<by-14||Y>by+bh+14)continue;const s=(u*64|0)*7+3,t=(w*64|0)*5+1;
        for(let z=0;z<4;z++){const a=hash(s+z*31,t),b=hash(s,t+z*17),x=X+(a-.5)*13,y=Y+(b-.5)*5+1,h=4+hash(s+z,t+z*3)*6,l=(hash(t+z,s)-.5)*5;const p=P[(a*7+z)%3|0];p.moveTo(x-1,y);p.quadraticCurveTo(x+l*.3-.4,y-h*.6,x+l,y-h);p.quadraticCurveTo(x+l*.3+.8,y-h*.5,x+1,y);p.closePath()}}
      ['#3d4a20','#5c6f2e','#7b8d3f'].forEach((f,k)=>{q.fillStyle=f;q.fill(P[k])});yield c}
    /* the roll of the land: a broad height map, lit from the upper left, a few points to a tile */{const S=1,w=W*S+1,h=H*S+1,hz=(a,b)=>noise((x0+a)/7.5,(y0+b)/7.5,857)*1.9+noise((x0+a)/3.4,(y0+b)/3.4,859)*.5,lo=document.createElement('canvas');lo.width=w;lo.height=h;const lc=lo.getContext('2d'),im=lc.createImageData(w,h),d=im.data;
      for(let b=0;b<h;b++)for(let a=0;a<w;a++){const s=(hz(a-1,b+.35)-hz(a+1,b-.35)),v=Math.max(-1,Math.min(1,-s*1.5)),k=(b*w+a)*4;/* light goes to +x -y in tiles */if(v>0){d[k]=255;d[k+1]=238;d[k+2]=170;d[k+3]=v*34}else{d[k]=10;d[k+1]=16;d[k+2]=20;d[k+3]=-v*78}}
      lc.putImageData(im,0,0);q.save();q.globalCompositeOperation='source-atop';q.transform(HW,HH,-HW,HH,OX,0);q.imageSmoothingQuality='high';q.drawImage(lo,x0-.5,y0-.5);q.restore();lo.width=0;yield c}
    if(i1>C-9&&i0<C+9&&j1>C-9&&j0<C+9)yield*plaza(q,E,{X0:OX,Y0:2*C*HH,RP:PR,KH:PK,J:92,kw:.40,pave:isoPat(q,E,'cob'),tint:0,sh:'20,18,14',side:['#8d877a','#66614f','#3b382f'],joint:'rgba(34,31,24,.6)',stone:t=>'hsl('+(38+t*8)+','+(9+t*5)+'%,'+(50+t*11)+'%)',hi:'255,248,226',lo:'34,30,22'});
    /* keep off shores, sand, bridges and other lands */{const keep=(i,j)=>{if(!on(i,j))return 0;const t=T[j*N+i];return t==GR||t==DIRT||t==STONE&&inP(i,j)?1:0},w=W+1,h=H+1,F=new Float32Array(w*h);let cut=false;
      for(let b=0;b<h;b++)for(let a=0;a<w;a++){let v=1;for(let y=-1;y<=1&&v;y++)for(let x=-1;x<=1;x++)if(!keep(x0+a+x,y0+b+y)){v=0;break}F[b*w+a]=v;if(!v)cut=true}
      if(cut){const lo=document.createElement('canvas');lo.width=w;lo.height=h;const lc=lo.getContext('2d'),im=lc.createImageData(w,h);for(let k=0;k<F.length;k++)im.data[k*4+3]=F[k]*255;lc.putImageData(im,0,0);q.save();q.globalCompositeOperation='destination-in';q.transform(HW,HH,-HW,HH,OX,0);q.imageSmoothingQuality='high';q.drawImage(lo,x0,y0);q.restore();lo.width=0;yield c}}
    yield*lay(g,c)}
  if(!SON)return;
  const Z=solBoxes(E),nr=([a,b,c,d])=>c+5>i0&&a-7<i1&&d+5>j0&&b-7<j1,bx=Z.L.filter(nr),tr=[],low=[];
  for(let j=Math.max(0,j0-5);j<Math.min(N,j1+5);j++)for(let i=Math.max(0,i0-5);i<Math.min(N,i1+5);i++){const o=O[j*N+i];if(!o||!on(i,j))continue;const[X,Y]=px(i+.5,j+.5);
    if(o==1)tr.push([X,Y,i,j]);else if(o==7)low.push([i+.42,j+.42,i+.58,j+.58,72]);else if(o==12||o==17)low.push([i+.15,j+.15,i+.85,j+.85,26]);else if(o==2)low.push([i+.2,j+.2,i+.8,j+.8,18])}
  const col='14,18,22';for(const[k,o,a]of SOFT){const p=swept(px,bx,k,o);p.addPath(swept(px,low,k,o*.5));
    /* a tree: the trunk's line on the ground, then the crown as a cluster of leaf masses at the end of it */
    for(const[X,Y,i,j]of tr){const t=new Path2D(),L=70*k,cx=X+L*SX,cy=Y+L*SY;t.moveTo(X-3,Y-4);t.lineTo(cx,cy-7);t.lineTo(cx,cy+5);t.lineTo(X+3,Y+4);t.closePath();
      for(let z=0;z<11;z++){const a=z/11*6.2832+hash(i,z)*.5,r=z<8?1:.4,rr=(11+hash(z,j+i)*7)*(k*2-1)+o*20,x=cx+6+Math.cos(a)*25*r,y=cy+Math.sin(a)*11*r;t.moveTo(x+rr,y);t.ellipse(x,y,rr,rr*.52,0,0,6.2832)}t.moveTo(cx+34,cy);t.ellipse(cx+6,cy,28,12,0,0,6.2832);p.addPath(t)}
    g.fillStyle='rgba('+col+','+a*1.28+')';g.fill(p,'nonzero');yield 1}
  walls(g,Z.W.filter(nr).map(([a,b,c,d])=>[px(c,b),px(c,d),px(a,d)]),'18,16,10');
  /* roots */g.fillStyle='rgba(12,14,8,.20)';g.beginPath();for(const[X,Y]of tr)for(const r of[17,11,7]){g.moveTo(X+r+2,Y+2);g.ellipse(X+2,Y+2,r,r*.42,0,0,6.2832)}g.fill();yield 1}

R.ground=function*(g,E){if(!E.D||!R.ready)return;yield*desert(g,E);if(GON||SON)yield*sol(g,E)};
R.src=p=>BON&&ONE.has(p)?p+'r':p;/* a single picture with its light, by path without the ending */
})();
