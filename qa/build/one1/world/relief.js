/* 손맛 온라인 · 입체감 (RELIEF). the lands above ground have depth: walls lit and shaded by the way they face, shadows as long as each building is
   tall, and a floor with height (rippled sand or standing grass, a raised square, sunken roads). Everything is made ahead (tools/build_relief.py) or painted into
   the ground once, so a frame costs what it did before. Tiles, walls, roads and where one can walk are not touched.
   Off: ?relief=0. Parts for a comparison: ?relief=b (buildings) g (ground) s (shadows) f (figures), any mix */
(function(){'use strict';
const m=/[?&]relief=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'bgsf';if(!/[bgsf]/.test(v)||!window.FIELDART_META){window.RELIEF=null;return}
const BON=v.includes('b'),GON=v.includes('g'),SON=v.includes('s'),FON=v.includes('f'),META=window.FIELDART_META,TEX={};let left=0;
for(const k of['dbld1','dbld2','tbld1','tbld2','tbld1o','tbld2o','sbld'])META[k+'r']=META[k]||META[k.slice(0,-1)];/* same cells as the originals, which stay as they are */
const ONE=new Set(['house1','house2','inn','store','guard','hall'].map(k=>'art/town/'+k));for(const k of['smith','armor','potion','sage'])ONE.add('art/shop/low/'+k).add('art/shop/low/'+k+'-o');for(const k of['cottage','house1','house2'])for(const t of['ajar','open'])ONE.add('art/homes/'+k+'-'+t);
const R=window.RELIEF={ready:!GON,shades:SON,cat:c=>BON&&META[c+'r']?c+'r':c};
if(GON)for(const[k,tl]of[['sand',6],['pave',4],['road',5],['grass',0],['dry',0],['dark',0],['snow',6],['rock',5],['path',5],['cob',4],...(window.HRM?[['litter',0]]:[])]){left++;let q=0;const get=()=>{const im=new Image();im.decoding='async';im.onload=async()=>{let b=im;try{b=await createImageBitmap(im)}catch(e){}/* unpacked once, away from the frames: a picture may be unpacked again each time a chunk uses it */TEX[k]={im:b,tl};if(!--left)R.ready=true};/* b684: one failed download used to leave the whole ground without its relief until the next visit: try again after 4, 15 and 60 s */im.onerror=()=>{const w=[4,15,60][q++];if(w)setTimeout(get,w*1e3)};im.src='art/field/rl_'+k+'.webp?v=1'+(q?'&r='+q:'')};get()}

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
  q.save();if(window.HRM){q.strokeStyle=fill;q.lineJoin='round';for(const[w,a]of[[26,.10],[19,.14],[12,.22],[6,.4]]){q.globalAlpha=a;q.lineWidth=w;q.stroke(A)}q.globalAlpha=1}q.fillStyle=fill;q.fill(cl);yield q.canvas;/* closes the hairlines between cells */q.strokeStyle=fill;q.lineWidth=.9;q.stroke(cl);yield q.canvas;
  q.lineJoin='round';q.lineCap='round';q.clip(cl);q.translate(3,2.6);for(const[w,a]of window.HRM?[[20,.05],[12,.06],[6,.07]]:[[13,.13],[8,.17],[4,.24]]){q.strokeStyle='rgba('+sh+','+a+')';q.lineWidth=w;q.stroke(A);yield q.canvas}q.restore();
  /* the lip */q.save();if(window.HRM)q.globalAlpha=.25;q.lineJoin='round';q.translate(-.7,-.7);q.strokeStyle=lip;q.lineWidth=1.4;q.stroke(A);q.restore();yield q.canvas}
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
/* a sheet is as large as a chunk (24 MB on a phone), and a field asks for two or three of them: the last two are kept for the next chunk, and let go when no chunk
   has asked for ten seconds */
const POOL=[];let PT=0;const back=c=>{if(POOL.length<2){POOL.push(c);clearTimeout(PT);PT=setTimeout(()=>{for(const p of POOL.splice(0))p.width=p.height=0},10000)}else c.width=c.height=0};
const sheet=(D,GS)=>{const w=D.c.width,h=D.c.height;let c=null;for(let k=POOL.length;k--;)if(POOL[k].width==w&&POOL[k].height==h){c=POOL.splice(k,1)[0];break}if(!c){c=document.createElement('canvas');c.width=w;c.height=h}const q=c.getContext('2d');q.reset?q.reset():c.width=w;q.scale(GS,GS);q.translate(-D.bx,-D.by);return q};
function*lay(g,c){for(let k=0;k<3;k++){const h=c.height,a=Math.round(h*k/3),z=Math.round(h*(k+1)/3);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,a,c.width,z-a,0,a,c.width,z-a);g.restore();yield 1}back(c)}
const strips=function*(q,D,GS){const c=q.canvas,h=c.height,bw=c.width/GS;for(let k=0;k<6;k++){const a=Math.round(h*k/6),z=Math.round(h*(k+1)/6);q.fillRect(D.bx,D.by+a/GS,bw,(z-a)/GS);yield c}};/* on whole pixels, so strips meet without a line */
const isoPat=(q,E,k)=>{const{im,tl}=TEX[k],s=(tl||384)/im.width,p=q.createPattern(im,'repeat');if(!tl){/* plants stand upright on the screen: 384 world px to a picture */p.setTransform(new DOMMatrix([s,0,0,s,0,0]));return p}p.setTransform(new DOMMatrix([E.HW*s,E.HH*s,-E.HW*s,E.HH*s,E.OX,0]));return p};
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

/* every land above ground: plants that stand up, rippled sand, drifted snow, a low roll of the land, sunken paths, raised cobbles in the towns, and shadows
   of everything that stands. Shores and water stay as they were: the new ground thins out before it reaches them. 화염의 섬 keeps its own soil and glowing
   cracks and only gets light and shade */
let SB=null;function boxes(E){if(SB)return SB;const L=[],W=[],{N,O}=E;const add=(i,j,b)=>{for(const[x0,y0,x1,y1,h]of b)L.push([i+x0,j+y0,i+x1,j+y1,h])},wall=(x0,y0,x1,y1)=>W.push([x0,y0,x1,y1]);
  const RX=(n,h,r)=>[[.2,.2,n-.15,n-.15,h],[.2,n*.43,n-.15,n*.57,r]],RY=(n,h,r)=>[[.2,.2,n-.15,n-.15,h],[n*.43,.2,n*.57,n-.15,r]];/* a ridge along x or along y */
  for(const b of E.BLD){if(b.des)continue;if(b.low){const n=b.n,x1=b.i+n-.25,y1=b.j+n-.25,Rt=b.kind=='smith'||b.kind=='armor',dx=Rt?b.low.d:b.low.w,dy=Rt?b.low.w:b.low.d,x0=x1-dx,y0=y1-dy;
      L.push([x0,y0,x1,y1,66],Rt?[x0+dx*.42,y0,x0+dx*.58,y1,100]:[x0,y0+dy*.42,x1,y0+dy*.58,100]);wall(x0,y0,x1,y1)}
    else{const n=b.n||3;add(b.i,b.j,b.snow?[RY(3,95,150),RY(3,140,190),RX(3,78,125)][b.sa]||RX(3,88,138):b.kind=='house'?RX(3,88,138):RY(n,96,150));wall(b.i+.2,b.j+.2,b.i+n-.1,b.j+n-.1)}}
  const art=(k,x,y,n)=>{add(x,y,k=='house1'?RX(3,120,190):k=='house2'?[[.3,.4,2,2.85,74],[1,.4,1.3,2.85,112],[1.6,.2,2.85,1.5,58]]:k=='inn'?RX(n,135,205):k=='store'?RY(n,72,155):k=='guard'?[[.2,.2,2.85,2.85,110],[.7,.7,2.3,2.3,165],[1.5,.3,2.6,1.3,245]]:RX(n,80,130));wall(x+.2,y+.2,x+n-.1,y+n-.1)};
  if(window.SOLBIG&&SOLBIG.HOUSES)for(const[k,i,j]of SOLBIG.HOUSES)art(k,E.C+i,E.C+j,3);
  const P=E.dawn;if(P){for(const[k,a,b,n]of P.B)art(k,P.ci+a,P.cj+b,n);if(P.ap)art('hall',P.ci+P.ap[0]-8,P.cj+P.ap[1]-1,3);L.push([P.ci+1.1,P.cj+1.1,P.ci+1.7,P.cj+1.7,96],[P.ci-.2,P.cj-.2,P.ci+1.8,P.cj+1.8,22])}
  /* other things that fill whole tiles (boards, walls) */
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const o=O[j*N+i];if(o!=9&&o!=10||E.desert(i,j)||W.some(([a,b,c,d])=>i+1>a-1.1&&i<c+.6&&j+1>b-1.1&&j<d+.6))continue;L.push([i+.12,j+.3,i+.88,j+.7,48])}
  return SB={L,W}}
const COB={side:['#8d877a','#66614f','#3b382f'],joint:'rgba(34,31,24,.6)',stone:t=>'hsl('+(38+t*8)+','+(9+t*5)+'%,'+(50+t*11)+'%)',hi:'255,248,226',lo:'34,30,22',sh:'20,18,14',kw:.40,tint:0};
/* what the ground of a tile is made of here: a layer's number, 0 = left as it was */
const LAY=['','grass','dry','dark','sand','snow'];
function*land(g,E){const{D,GS,HW,HH,OX,C,T,O,N,GR,DIRT,STONE,SAND,DRY,DARK,SNOW,FROST,ISL,HV,i0,i1,j0,j1,noise,hash}=E,M=4,x0=i0-M,y0=j0-M,W=i1-i0+2*M,H=j1-j0+2*M,inM=(i,j)=>i>=0&&j>=0&&i<N&&j<N;
  const px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],bw=D.c.width/GS,bh=D.c.height/GS,seen=(i,j)=>{const X=(i-j)*HW+OX,Y=(i+j)*HH;return X>D.bx-HW*2&&X<D.bx+bw+HW*2&&Y>D.by-HH*4&&Y<D.by+bh+HH*2};
  /* round squares: their middle and radius, tiles */const SQ=[[C,C,6.5,5,92],[HV.x,HV.y,3.25,5,46]],sq=(i,j,m)=>SQ.some(([x,y,r])=>Math.hypot(i+.5-x,j+.5-y)<r+m),near=(x,y,r)=>i1>x-r&&i0<x+r&&j1>y-r&&j0<y+r;
  const K=new Int8Array(W*H),at=(i,j)=>i<x0||j<y0||i>=x0+W||j>=y0+H?0:K[(j-y0)*W+i-x0],cnt=[0,0,0,0,0,0],PAVE=6,ROAD=7;let fire=0,frost=0,roads=0,pave=0;
  for(let j=y0;j<y0+H;j++)for(let i=x0;i<x0+W;i++){if(!inM(i,j))continue;const q=j*N+i,t=T[q],s=seen(i,j);let k=0;if(ISL[q]==1){if(s&&!E.water(q))fire++;continue}if(E.keep(i,j))continue;
    k=t==GR?1:t==DRY?2:t==DARK?3:t==SAND?4:t==SNOW||t==FROST?5:t==DIRT?ROAD:t==STONE&&ISL[q]==2?5:t==STONE&&!ISL[q]?(sq(i,j,1.6)?1:E.paved(i,j)?PAVE:0):0;K[(j-y0)*W+i-x0]=k;if(s){if(k==ROAD)roads++;else if(k==PAVE)pave++;else if(k)cnt[k]++;if(ISL[q]==2)frost++}}
  /* under a road or paving lies what is beside it */
  const base=cnt.indexOf(Math.max(...cnt.slice(1)),1),any=cnt[base]+roads+pave,ground=(i,j)=>{const k=at(i,j);if(k<6)return k;for(let r=1;r<4;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const z=at(i+a,j+b);if(z&&z<6)return z}return base};
  /* a small picture with S points to a tile, laid over the chunk through the tile's shape: soft edges at no cost */
  const small=function*(q,S,op,f){const w=W*S+1,h=H*S+1,lo=document.createElement('canvas');lo.width=w;lo.height=h;const lc=lo.getContext('2d'),im=lc.createImageData(w,h);for(let b=0;b<h;b++)for(let a=0;a<w;a++)f(a/S,b/S,im.data,(b*w+a)*4);lc.putImageData(im,0,0);yield 0;/* in four bands, each a share of its own */const cw=q.canvas.width,ch=q.canvas.height;for(let z=0;z<4;z++){const a=Math.round(ch*z/4),T=q.getTransform();q.save();q.setTransform(1,0,0,1,0,0);q.beginPath();q.rect(0,a,cw,Math.round(ch*(z+1)/4)-a);q.clip();q.setTransform(T);q.globalCompositeOperation=op;q.transform(HW,HH,-HW,HH,OX,0);q.imageSmoothingQuality='high';q.drawImage(lo,x0-.5/S,y0-.5/S,w/S,h/S);q.restore();yield q.canvas}lo.width=0};
  const roll=function*(q,k){const hz=(a,b)=>noise((x0+a)/7.5,(y0+b)/7.5,857)*1.9+noise((x0+a)/3.4,(y0+b)/3.4,859)*.5;/* broad heights, lit from the upper left (light goes to +x -y in tiles) */
    yield*small(q,1,'source-atop',(a,b,d,n)=>{const v=Math.max(-1,Math.min(1,(hz(a+1,b-.35)-hz(a-1,b+.35))*1.5));if(v>0){d[n]=255;d[n+1]=238;d[n+2]=170;d[n+3]=v*34*k}else{d[n]=10;d[n+1]=16;d[n+2]=20;d[n+3]=-v*78*k}})};
  if(GON&&any){const q=sheet(D,GS),c=q.canvas;q.fillStyle=isoPat(q,E,LAY[base]);yield*strips(q,D,GS);
    /* the other kinds of ground, each through a ragged mask */
    for(let k=1;k<6;k++){if(k==base||!cnt[k])continue;const z=sheet(D,GS);z.fillStyle=isoPat(z,E,LAY[k]);yield*strips(z,D,GS);
      yield*small(z,2,'destination-in',(a,b,d,n)=>{const u=x0+a,v=y0+b;d[n+3]=ground(Math.floor(u+(noise(u/1.7,v/1.7,861)-.5)*2.6),Math.floor(v+(noise(u/1.7,v/1.7,863)-.5)*2.6))==k?255:0});
      yield*lay(q,z.canvas)}
    /* 거미 숲 lies in deeper shade */if(E.dim)yield*small(q,1,'source-atop',(a,b,d,n)=>{const v=E.dim(Math.floor(x0+a),Math.floor(y0+b));d[n]=12;d[n+1]=14;d[n+2]=8;d[n+3]=v*255});
    if(roads){const path=yield*outline(E,x0,y0,W,H,(i,j)=>at(i,j)==ROAD?1:0);yield 1;const sand=base==4,ice=base==5;yield*sunk(q,E,path,px,isoPat(q,E,sand?'road':'path'),sand?'52,28,12':'24,17,8',sand?'rgba(255,226,166,.30)':ice?'rgba(255,255,255,.5)':'rgba(176,190,96,.30)');
      /* plants leaning over the edge of the path */const P=[0,1,2,3,4,5].map(()=>new Path2D());for(const L of path.L)for(let k=0;k<L.length;k++){const[u,w]=L[k],[X,Y]=px(u,w);if(X<D.bx-12||X>D.bx+bw+12||Y<D.by-14||Y>D.by+bh+14)continue;const gk=ground(Math.floor(u),Math.floor(w));if(gk>3)continue;const s=(u*64|0)*7+3,t=(w*64|0)*5+1;
        for(let z=0,hm=window.HRM;z<(hm?9:4);z++){const a=hash(s+z*31,t),b=hash(s,t+z*17),x=X+(a-.5)*(hm?22:13),y=Y+(b-.5)*(hm?11:5)+1,h=((hm?3:4)+hash(s+z,t+z*3)*6)*(gk==1?1:.75),l=(hash(t+z,s)-.5)*5,p=P[((a*7+z)%3|0)+(gk==2?3:0)];p.moveTo(x-1,y);p.quadraticCurveTo(x+l*.3-.4,y-h*.6,x+l,y-h);p.quadraticCurveTo(x+l*.3+.8,y-h*.5,x+1,y);p.closePath()}}
      [...(window.HRM?['#39452499','#56663499','#6b7b4188']:['#3d4a20','#5c6f2e','#7b8d3f']),'#5e4a26','#8a7038','#a98f4c'].forEach((f,k)=>{q.fillStyle=f;q.fill(P[k])});yield c}
    if(pave){/* streets and yards of cobbles, one low step up, with a kerb */const ST=yield*outline(E,x0,y0,W,H,(i,j)=>at(i,j)==PAVE?1:0),ar=yield*area(ST,px),A=new Path2D(),I=new Path2D();for(const p of ST.L)p.forEach(([u,w],k)=>{const[x,y]=px(u,w);if(k){A.lineTo(x,y);I.lineTo(u,w)}else{A.moveTo(x,y);I.moveTo(u,w)}});
      q.save();q.lineJoin='round';q.translate(5,3);q.fillStyle='rgba(20,18,14,.20)';q.fill(ar);q.restore();for(let k=0;k<4;k++){q.fillStyle=k?'#5d5848':'#37342b';q.fill(ar);if(k<3)q.translate(0,-1)}q.translate(0,-1);
      const pc=isoPat(q,E,'cob');q.fillStyle=pc;q.fill(ar);q.strokeStyle=pc;q.lineWidth=.9;q.stroke(ar);yield c;
      q.save();q.clip(ar);q.transform(HW,HH,-HW,HH,OX,0);q.lineJoin='round';for(const[w,col,ds]of[[.70,'rgba(34,30,22,.45)',null],[.60,'#8b8576',null],[.60,'rgba(34,31,24,.75)',[.035,.415]]]){q.lineWidth=w;q.strokeStyle=col;q.setLineDash(ds||[]);q.stroke(I)}q.setLineDash([]);q.restore();
      q.strokeStyle='rgba(255,248,226,.32)';q.lineWidth=1.2;q.stroke(A);q.translate(0,4);yield c}
    yield*roll(q,base==5?.6:base==4?.8:1);
    /* b701: stones, fallen branches, tufts and leaves lie about on open ground, painted once into the chunk. They are as finely drawn as the figures, so the
       figures no longer stand alone on a plain floor. rows of rl_litter: 0 stones 1 branches 2 green tufts 3 dry tufts 4 broad leaves 5 pale stones */
    if(TEX.litter){const im=TEX.litter.im,PK=[,[2,2,4,4,0,1,2],[3,3,3,0,1,3,5],[1,4,2,0,4,4,2],[3,5,5,1,3,0,5],[1,5,3,5,5,5,1]],DN=[0,.24,.26,.24,.18,.10];let c0=0;
      for(let j=j0-2;j<=j1+2;j++)for(let i=i0-2;i<=i1+2;i++){if(!inM(i,j)||O[j*N+i]||!seen(i,j))continue;const k=at(i,j);if(!k||k>5)continue;let r=hash(i*17+5,j*23+9);if(r>DN[k]*(.35+1.5*noise(i/5,j/5,877)))continue;
        let ok=1;for(let y=-1;y<=1&&ok;y++)for(let x=-1;x<=1;x++)if(at(i+x,j+y)>5||!at(i+x,j+y)||(E.paved&&E.paved(i+x,j+y))){ok=0;break}if(!ok||SQ.some(([x,y,z])=>Math.hypot(i+.5-x,j+.5-y)<z+1.5))continue;
        const h1=hash(i*7+3,j*13+1),h2=hash(i*11+2,j*5+7),h3=hash(i*3+8,j*19+4),row=PK[k][h1*7|0],v=h2*8|0,[X,Y]=px(i+.2+h3*.6,j+.2+h1*.6),z=(.8+h2*.35)/3,fl=h3>.5?-1:1;
        q.save();q.translate(X,Y);if(row==1){q.scale(1,.7);q.rotate((h3*7%1-.5)*2.2)}q.scale(z*(row<1||row>4?1:fl),z);if(k==3&&row!=1)q.globalAlpha=.8;q.drawImage(im,v*120,row*90,120,90,-60,-62,120,90);q.restore();if(++c0%24==0)yield c}yield c}
    for(const[x,y,r,h,J]of SQ)if(near(x,y,r+2))yield*plaza(q,E,{...COB,X0:(x-y)*HW+OX,Y0:(x+y)*HH,RP:r,KH:h,J,pave:isoPat(q,E,'cob')});
    /* keep off water, bridges, ruins and other lands */{const F=new Uint8Array((W+1)*(H+1));let cut=false;for(let b=0;b<=H;b++)for(let a=0;a<=W;a++){let v=1;for(let y=-1;y<=1&&v;y++)for(let x=-1;x<=1;x++)if(!at(x0+a+x,y0+b+y)){v=0;break}F[b*(W+1)+a]=v;if(!v)cut=true}
      if(cut){yield*small(q,1,'destination-in',(a,b,d,n)=>{d[n+3]=F[b*(W+1)+a]*255});yield c}}
    yield*lay(g,c)}
  if(GON&&fire){const q=sheet(D,GS),c=q.canvas;q.fillStyle=isoPat(q,E,'rock');yield*strips(q,D,GS);yield*small(q,1,'destination-in',(a,b,d,n)=>{let v=1;for(let y=-1;y<=1&&v;y++)for(let x=-1;x<=1;x++){const i=x0+a+x,j=y0+b+y,z=j*N+i;if(!inM(i,j)||ISL[z]!=1||E.water(z)){v=0;break}}d[n+3]=v*230});yield c;
    g.save();g.globalCompositeOperation='overlay';yield*lay(g,c);g.restore();yield 1}
  if(!SON)return;
  const Z=boxes(E),nr=([a,b,c,d])=>c+5>i0&&a-9<i1&&d+5>j0&&b-9<j1,bx=Z.L.filter(nr),tr=[],low=[];
  for(let j=Math.max(0,j0-6);j<Math.min(N,j1+6);j++)for(let i=Math.max(0,i0-6);i<Math.min(N,i1+6);i++){const o=O[j*N+i];if(!o||o==8||o==5||o==6||o==13)continue;const[X,Y]=px(i+.5,j+.5);if(X<D.bx-150||X>D.bx+bw+60||Y<D.by-60||Y>D.by+bh+60)continue;
    if(o==1||o==35)tr.push([X,Y,i,j,E.fir(i,j)?35:1,o]);else if(o==20)low.push([i+.44,j+.44,i+.56,j+.56,95]);else if(o==7)low.push([i+.42,j+.42,i+.58,j+.58,72]);else if(o==12||o==17)low.push([i+.15,j+.15,i+.85,j+.85,26]);else if(o==2)low.push([i+.2,j+.2,i+.8,j+.8,18]);else if(o==3)low.push([i+.25,j+.25,i+.75,j+.75,80])}
  const col=fire>frost&&fire>any?'16,4,2':frost>any/2?'34,52,86':'14,18,22',st=frost>any/2?.62:1.18;for(const[k,o,a]of SOFT){const p=swept(px,bx,k,o);p.addPath(swept(px,low,k,o*.5));
    for(const[X,Y,i,j,o1,o0]of window.HRM?[]:tr){const t=new Path2D();if(o1==35){/* a fir: a tapering shape with a jagged edge */const L=(o0==35?150*(.74+hash(i*3+7,j*5+1)*.56):128)*k,n=9,U=[],V=[];for(let z=0;z<=n;z++){const f=z/n,w=(1-f)*(26+o*20)*Math.min(1,.12+f*3.6)/* thin at the trunk, widest a little further out: no flat cut beside the foot */,cx=X+f*6+L*SX*f*1.15,cy=Y+L*SY*f*1.15;U.push([cx-w*.1+3*f,cy-w*.56],[cx+3*f,cy-w*.48]);V.push([cx-w*.1+3*f,cy+w*.56],[cx+3*f,cy+w*.48])}[...U,...V.reverse()].forEach((p,z)=>z?t.lineTo(...p):t.moveTo(...p));t.closePath()}
      else{/* the trunk's line on the ground, then the crown as a cluster of leaf masses at the end of it */const L=70*k,cx=X+L*SX,cy=Y+L*SY;t.moveTo(X-3,Y-4);t.lineTo(cx,cy-7);t.lineTo(cx,cy+5);t.lineTo(X+3,Y+4);t.closePath();
      for(let z=0;z<11;z++){const a=z/11*6.2832+hash(i,z)*.5,r=z<8?1:.4,rr=(11+hash(z,j+i)*7)*(k*2-1)+o*20,x=cx+6+Math.cos(a)*25*r,y=cy+Math.sin(a)*11*r;t.moveTo(x+rr,y);t.ellipse(x,y,rr,rr*.52,0,0,6.2832)}t.moveTo(cx+34,cy);t.ellipse(cx+6,cy,28,12,0,0,6.2832)}p.addPath(t)}
    g.fillStyle='rgba('+col+','+a*st+')';g.fill(p,'nonzero');yield 1}
  walls(g,Z.W.filter(nr).map(([a,b,c,d])=>[px(c,b),px(c,d),px(a,d)]),'18,16,10');
if(window.HRM){const LV=[[],[],[]],put=(n,x,y,a,b)=>LV[n].push([x,y,a,b]);let tc=0;for(const[X,Y,i,j,o1,o0]of tr){const fir=o1==35,H0=q=>hash(i*13+q*7,j*11+q*3),L=fir?(o0==35?150*(.74+hash(i*3+7,j*5+1)*.56):128):96;
   /* one soft pool that starts at the foot, then leaf by leaf: thick near the middle, broken up at the edge */
   const cx=X+(fir?L*SX*.42:30),cy=Y+(fir?L*SY*.42:6),rx=fir?L*SX*.62:50,ry=fir?13:19;g.save();g.translate(cx,cy);g.rotate(.12);g.scale(1,ry/rx);const f=g.createRadialGradient(-rx*.15,0,0,0,0,rx);f.addColorStop(0,'rgba('+col+',.34)');f.addColorStop(.5,'rgba('+col+',.24)');f.addColorStop(1,'rgba('+col+',0)');g.fillStyle=f;g.beginPath();g.arc(0,0,rx,0,6.2832);g.fill();g.restore();
   for(let q=0;q<(fir?70:110);q++){let x,y,w;if(fir){const u=Math.pow(H0(q),.8),s=(1-u)*(17-4*u)+2;x=X+4+u*L*SX*1.12;y=Y+u*L*SY*1.12+(H0(q+200)-.5)*s*1.5;w=2+H0(q+400)*3.4*(1.2-u)}else{const an=H0(q)*6.2832,d=Math.sqrt(H0(q+200))*1.08;x=cx+Math.cos(an)*d*rx*.92;y=cy+Math.sin(an)*d*ry*.95+Math.cos(an)*d*4;w=(2.4+H0(q+400)*4.6)*(1.25-d*.5)}put(q%3,x,y,w,w*.5)}
   if(++tc%6==0)yield 1}
  for(let n=0;n<3;n++){g.fillStyle='rgba('+col+','+[.17,.14,.11][n]+')';g.beginPath();for(const[x,y,a,b]of LV[n]){g.moveTo(x+a,y);g.ellipse(x,y,a,b,0,0,6.2832)}g.fill('nonzero')}yield 1}
  /* roots */g.fillStyle=frost>any/2?'rgba(34,52,86,.09)':'rgba(12,14,8,.20)';g.beginPath();for(const[X,Y]of tr)for(const r of[17,11,7]){g.moveTo(X+r+2,Y+2);g.ellipse(X+2,Y+2,r,r*.42,0,0,6.2832)}g.fill();yield 1}

R.ground=function*(g,E){if(!E.D||!R.ready)return;if(GON||SON)yield*land(g,E);yield*desert(g,E)};
/* figures (heroes, townspeople, monsters): each finished cell of world/figclear.js gets the light of the land once, when it is made. The body is taken as a
   rounded shape grown from its outline: the side toward the upper left is lit and a little warm, the far side and the lower part fall into cool shade. Thin
   things (blades, bows, horns, legs of spiders) are too slight to have a far side and stay as bright as they were. d: the cell's pixels, fl: drawn mirrored */
let FB=null;
/* The rounded shape is worked out at half size (it is smooth anyway), which keeps a cell under half a millisecond */
if(FON)R.figure=(d,W,H,fl)=>{const w=(W+1)>>1,h2=(H+1)>>1,n=w*h2;if(!FB||FB.length<n*5)FB=new Float32Array(n*5);const A=FB.subarray(0,n),B=FB.subarray(n,2*n),S=FB.subarray(2*n,3*n),M=FB.subarray(3*n,4*n),V=FB.subarray(4*n,5*n);
  let y0=H,y1=-1;for(let y=0,i=0;y<h2;y++)for(let x=0;x<w;x++,i++){const X=Math.min(W-1,x*2+1),X0=x*2,q=Math.min(H-1,y*2+1)*W,q0=y*2*W,a=(d[(q0+X0)*4+3]+d[(q0+X)*4+3]+d[(q+X0)*4+3]+d[(q+X)*4+3])/4;A[i]=a/255;if(a>40){if(y*2<y0)y0=y*2;y1=Math.min(H-1,y*2+1)}}if(y1<y0)return;const h=y1-y0+1;if(h<10)return;
  /* mean over a (2r+1) square, twice, for a round fall-off */
  const mean=(I,O,r)=>{const q=1/(2*r+1);for(let y=0;y<h2;y++){const o=y*w;let t=0;for(let x=0;x<r&&x<w;x++)t+=I[o+x];for(let x=0;x<w;x++){if(x+r<w)t+=I[o+x+r];if(x>r)t-=I[o+x-r-1];M[o+x]=t*q}}
    /* down the columns a row at a time, kinder to the memory */O.fill(0,0,w);for(let y=0;y<r&&y<h2;y++)for(let x=0,o=y*w;x<w;x++)O[x]+=M[o+x];
    if(r<h2)for(let x=0,o=r*w;x<w;x++)O[x]+=M[o+x];
    for(let y=1;y<h2;y++){const o=y*w,u=(y+r)*w,v=(y-r-1)*w,U=y+r<h2,D=y>r;for(let x=0;x<w;x++)O[o+x]=O[o-w+x]+(U?M[u+x]:0)-(D?M[v+x]:0)}for(let i=0;i<n;i++)O[i]*=q};
  const r=Math.max(1,Math.round(h*.0275));mean(A,B,r);mean(B,S,r);/* and broader, for the turn of the whole body */const r2=Math.max(2,Math.round(h*.06));mean(S,B,r2);mean(B,V,r2);const sx=fl?-1:1,g=r*.75,g2=r2*1.15;
  /* light (B) and how much body there is round here (A) */A.fill(0);for(let y=1;y<h2-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){let b=(S[i]-.34)/.36;if(b<=0)continue;A[i]=b>1?1:b;const l=((S[i+1]-S[i-1])*sx*.80+(S[i+w]-S[i-w])*.60)*g+((V[i+1]-V[i-1])*sx*.80+(V[i+w]-V[i-w])*.60)*g2;B[i]=l>1?1:l<-1?-1:l}
  for(let y=Math.max(1,y0);y<=Math.min(H-2,y1);y++){const v=(y-y0)/h,low=v>.62?(v-.62)/.38:0,o=(y>>1)*w;for(let x=1,k=(y*W+1)*4;x<W-1;x++,k+=4){if(!d[k+3])continue;const i=o+(x>>1),b=A[i];if(!b)continue;const l=B[i];
    const lu=d[k]*.3+d[k+1]*.59+d[k+2]*.11,p=lu>180?.2:lu>116?1-(lu-116)*.0125:1,up=lu>240?.1:lu>170?1-(lu-170)*.0129:1;/* bright steel and light hair keep most of their light on the far side too: a blade in front of the body must stand out */
    let f=1+(l>0?l*.34*up:l*.52*p)*b-low*low*.13*b*p,z=l*b*.055;if(f<.56)f=.56;const R0=d[k]*(f+z),G=d[k+1]*f,B0=d[k+2]*(f-z);d[k]=R0>250?250:R0;d[k+1]=G>250?250:G;d[k+2]=B0>250?250:B0}}};
if(window.HRM&&window.FIGS){FIGS.LOOK.glow=[.3,.42];FIGS.LOOK.sum=[.3,.24]}if(FON&&window.FIGS)Object.assign(FIGS.LOOK,window.HRM?{day:.46,night:.38,lie:[.54,.14]}:{day:.34});/* their shadows, as firm as those of the houses */
R.src=p=>BON&&ONE.has(p)?p+'r':p;/* a single picture with its light, by path without the ending */
})();
