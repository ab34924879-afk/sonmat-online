/* 손맛 온라인 · 모래마을 입체감 (RELIEF). 붉은모래 마을 has depth: walls lit and shaded by the way they face, shadows as long as each building is
   tall, and a floor with height (rippled sand, a raised stone square, a sunken road). Everything is made ahead (tools/build_relief.py) or painted into
   the ground once, so a frame costs what it did before. Tiles, walls, roads and where one can walk are not touched.
   Off: ?relief=0. Parts for a comparison: ?relief=b (buildings) g (ground) s (shadows), any mix */
(function(){'use strict';
const m=/[?&]relief=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'bgs';if(!/[bgs]/.test(v)||!window.FIELDART_META){window.RELIEF=null;return}
const BON=v.includes('b'),GON=v.includes('g'),SON=v.includes('s'),META=window.FIELDART_META,TEX={};let left=0;
for(const k of['dbld1','dbld2'])META[k+'r']=META[k];/* same cells as the originals, which stay as they are */
const R=window.RELIEF={ready:!GON,shades:SON,cat:c=>BON&&META[c+'r']?c+'r':c};
if(GON)for(const[k,tl]of[['sand',6],['pave',4],['road',5]]){left++;const im=new Image();im.decoding='async';im.onload=()=>{TEX[k]={im,tl};if(!--left)R.ready=true};im.src='art/field/rl_'+k+'.webp?v=1'}

/* what stands on each 3x3 block, for its shadow: [x0,y0,x1,y1,height] in tiles and world px, straight from the pictures */
const BOX={dbld1:[[[0,0,2.7,.35,95],[0,0,.4,2.6,80],[.3,.2,2.8,2.6,105],[.8,.7,1.4,1.3,190]],[[.1,.1,2.9,2.8,112],[.5,.3,1.7,1.4,150]],[[.1,.1,2.9,2.9,160],[.3,.3,1.3,1.3,205]],[[.1,.1,2.2,2.8,100],[1.9,.4,2.9,2.7,58]],[[.15,2.05,.75,2.65,150],[2.05,.15,2.65,.75,150]]],
  dbld2:[[[.1,.3,2,2.8,125],[1.8,.4,2.9,2.4,85],[.5,.7,1.6,1.8,160]],[[.4,.4,2.3,2.8,215],[1.9,.3,2.9,2.4,80]],[[.1,.1,2.9,2.9,62],[.1,.3,1.2,2.3,105],[1.7,.1,2.9,1.4,120]],[[.1,.3,2.3,2.8,125],[1.5,.2,2.9,1.9,160],[1.6,.4,2.5,1.3,228]],[[.1,.1,2.9,2.8,80],[.4,.3,1.4,1.4,112]]]};
const SX=.46,SY=.11;/* px of shadow to the right and down for each px of height: the sun stands in the upper left, as in world/clarity.js */
const hull=P=>{P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=[],c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);for(const pass of[P,P.slice().reverse()]){const s=h.length;for(const p of pass){while(h.length>=s+2&&c(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop()}return h};

/* the road's outline: the road tiles as a smooth field with a little unevenness, followed at one level (marching squares), in tiles. Made once */
let ROAD=null;
function road(E){if(ROAD)return ROAD;const{T,N,DIRT,DV,noise}=E,Q=4,S=22,n=S*2*Q,x0=Math.floor(DV.x)-S,y0=Math.floor(DV.y)-S,on=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&T[j*N+i]==DIRT?1:0;
  let F=new Float32Array((n+1)*(n+1));for(let b=0;b<=n;b++)for(let a=0;a<=n;a++)F[b*(n+1)+a]=on(x0+Math.floor((a+.5)/Q),y0+Math.floor((b+.5)/Q));
  for(let p=0;p<4;p++)for(const st of[1,n+1]){const G=new Float32Array(F.length);for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){const k=b*(n+1)+a,t=st==1?a:b,l=Math.max(-t,-2),r=Math.min(n-t,2);let s=0;for(let q=l;q<=r;q++)s+=F[k+q*st];G[k]=s/(r-l+1)}F=G}
  for(let b=0;b<=n;b++)for(let a=0;a<=n;a++)F[b*(n+1)+a]+=(noise((x0+a/Q)/.9,(y0+b/Q)/.9,771)-.5)*.34*(1-Math.abs(F[b*(n+1)+a]*2-1)*.6);
  const LV=.46,seg=new Map(),key=p=>Math.round(p[0]*1e3)+','+Math.round(p[1]*1e3),at=(a,b)=>F[b*(n+1)+a]-LV;
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){const c=[at(a,b),at(a+1,b),at(a+1,b+1),at(a,b+1)],k=(c[0]>0)|(c[1]>0)<<1|(c[2]>0)<<2|(c[3]>0)<<3;if(!k||k==15)continue;
    const V=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]],e=q=>{const p=V[q],r=V[(q+1)%4],t=c[q]/(c[q]-c[(q+1)%4]);return[x0+(p[0]+(r[0]-p[0])*t)/Q,y0+(p[1]+(r[1]-p[1])*t)/Q]};
    /* from the edge where the road is left to the one where it is entered: the road stays on one side all along */
    const O=[],I=[];for(let q=0;q<4;q++){const f=c[q]>0,g=c[(q+1)%4]>0;if(f&&!g)O.push(q);else if(!f&&g)I.push(q)}O.forEach((q,z)=>{const s=e(q),t=e(I[O.length>1?(I.indexOf((q+3)%4)<0?z:I.indexOf((q+3)%4)):0]);seg.set(key(s),[s,t])})}
  const L=[];while(seg.size){let[k,s]=seg.entries().next().value;/* start at an open end if there is one */const ends=new Set();for(const[,t]of seg.values())ends.add(key(t));for(const[q,t]of seg)if(!ends.has(q)){k=q;s=t;break}
    const p=[s[0]];while(s){seg.delete(k);p.push(s[1]);k=key(s[1]);s=seg.get(k)}if(p.length>12)L.push(p)}
  return ROAD={L,F,n,x0,y0,Q,LV}}

/* the town floor, painted on a side canvas the size of the chunk, faded out at the edge of town, then laid on the chunk. A generator: it stops between
   layers when the chunk is painted ahead */
const R1=14.2,R2=18.4,RP=3.45,KH=7;/* where the floor starts to fade and ends, tiles; the square's radius, tiles, and height, px */
R.ground=function*(g,E){const{D,GS,HW,HH,OX,DV,DVB,i0,i1,j0,j1,T,N,O}=E;if(!D||!R.ready||DV.x+R2+6<i0||DV.x-R2-6>i1||DV.y+R2+6<j0||DV.y-R2-6>j1)return;
  const X0=(DV.x-DV.y)*HW+OX,Y0=(DV.x+DV.y)*HH,px=(u,w)=>[(u-w)*HW+OX,(u+w)*HH],K=Math.SQRT2;
  const iso=(c,P)=>{P.forEach(([u,w],k)=>{const[x,y]=px(u,w);k?c.lineTo(x,y):c.moveTo(x,y)})};
  if(GON){const c=document.createElement('canvas');c.width=D.c.width;c.height=D.c.height;const q=c.getContext('2d');q.scale(GS,GS);q.translate(-D.bx,-D.by);const bw=c.width/GS,bh=c.height/GS;
    const pat={};for(const k in TEX){const{im,tl}=TEX[k],s=tl/im.width,p=q.createPattern(im,'repeat');p.setTransform(new DOMMatrix([HW*s,HH*s,-HW*s,HH*s,OX,0]));pat[k]=p}
    /* a sixth of the chunk, on whole pixels so strips meet without a line */const strip=(t,k)=>{const h=c.height,a=Math.round(h*k/6),z=Math.round(h*(k+1)/6);t.fillRect(D.bx,D.by+a/GS,bw,(z-a)/GS)};
    const el=(r,dy=0)=>{q.beginPath();q.ellipse(X0,Y0+dy,r*HW*K,r*HH*K,0,0,6.2832)};
    /* sand. A little of the old ground's broad light and shade shows through */
    q.globalAlpha=.86;q.fillStyle=pat.sand;for(let k=0;k<6;k++){strip(q,k);yield c}q.globalAlpha=1;
    /* the road lies lower than the sand: its bank on the sunny side throws a shadow on it, the far bank catches the light */
    const RD=road(E),A=new Path2D();
    {/* filled by the field, cell by cell along each row, then edged by the outline */const F=RD.F,n=RD.n,W=n+1;q.save();const cl=new Path2D();
      for(let b=0;b<n;b++)for(let a=0;a<n;a++){const k=b*W+a,c4=[F[k],F[k+1],F[k+W+1],F[k+W]].map(x=>x-RD.LV);if(c4.every(x=>x<=0))continue;const V=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]],P=[];
        for(let z=0;z<4;z++){const p=V[z],r=V[(z+1)%4],f=c4[z],h=c4[(z+1)%4];if(f>0)P.push(p);if(f>0!=h>0){const t=f/(f-h);P.push([p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t])}}
        P.forEach((p,z)=>{const[x,y]=px(RD.x0+p[0]/RD.Q,RD.y0+p[1]/RD.Q);z?cl.lineTo(x,y):cl.moveTo(x,y)});cl.closePath()}
      q.fillStyle=pat.road;q.fill(cl);/* closes the hairlines between cells */q.strokeStyle=pat.road;q.lineWidth=.9;q.stroke(cl);yield c;
      for(const p of RD.L)iso(A,p);q.lineJoin='round';q.lineCap='round';
      q.clip(cl);q.save();q.translate(3,2.6);for(const[w,a]of[[13,.13],[8,.17],[4,.24]]){q.strokeStyle='rgba(52,28,12,'+a+')';q.lineWidth=w;q.stroke(A)}q.restore();q.restore();
      /* the lip of the sand */q.save();q.translate(-.7,-.7);q.strokeStyle='rgba(255,226,166,.30)';q.lineWidth=1.4;q.stroke(A);q.restore();yield c}
    /* the square: a round floor of slabs one step above the sand, with a kerb */
    q.save();q.translate(9,4);for(const[r,a]of[[.10,.10],[.05,.13],[0,.17]]){q.fillStyle='rgba(58,32,14,'+a+')';el(RP+r,KH*.4);q.fill()}q.restore();
    const side=q.createLinearGradient(X0-RP*HW*K,0,X0+RP*HW*K,0);side.addColorStop(0,'#a27a4a');side.addColorStop(.45,'#7a5730');side.addColorStop(1,'#4c341d');
    q.fillStyle=side;q.beginPath();q.ellipse(X0,Y0,RP*HW*K,RP*HH*K,0,0,Math.PI);q.ellipse(X0,Y0-KH,RP*HW*K,RP*HH*K,0,Math.PI,0,true);q.closePath();q.fill();
    /* joints on the riser */q.strokeStyle='rgba(50,28,12,.55)';q.lineWidth=1;q.beginPath();const J=44;for(let k=1;k<J/2;k++){const a=k/J*6.2832,x=X0+Math.cos(a)*RP*HW*K,y=Y0+Math.sin(a)*RP*HH*K;q.moveTo(x,y);q.lineTo(x,y-KH)}q.stroke();
    el(RP,-KH);q.fillStyle=pat.pave;q.fill();q.fillStyle='rgba(255,226,170,.10)';q.fill();
    /* kerb stones: one by one, each with its own light */const ro=RP,ri=RP-.42;
    for(let k=0;k<J;k++){const a0=(k+.05)/J*6.2832,a1=(k+.95)/J*6.2832,t=E.hash(k*7+3,k*3+1),P=(a,r)=>[X0+Math.cos(a)*r*HW*K,Y0-KH+Math.sin(a)*r*HH*K];q.beginPath();for(let z=0;z<=3;z++)q.lineTo(...P(a0+(a1-a0)*z/3,ro));for(let z=3;z>=0;z--)q.lineTo(...P(a0+(a1-a0)*z/3,ri));q.closePath();
      q.fillStyle='hsl('+(31+t*4)+','+(42+t*6)+'%,'+(59+t*8)+'%)';q.fill();q.strokeStyle='rgba(70,42,20,.62)';q.lineWidth=1.1;q.stroke();
      /* light on the edge that faces the sun, shade on the other */const am=(a0+a1)/2,f=-Math.cos(am)*.8-Math.sin(am)*.6;for(const[r,s]of[[ro-.035,f],[ri+.035,-f]]){q.strokeStyle=s>0?'rgba(255,240,205,'+.6*s+')':'rgba(70,40,18,'+-.42*s+')';q.lineWidth=1.3;q.beginPath();q.moveTo(...P(a0+.012,r));q.lineTo(...P(a1-.012,r));q.stroke()}}
    q.strokeStyle='rgba(60,34,16,.30)';q.lineWidth=2.4;el(ri-.02,-KH);q.stroke();yield c;
    /* fade out at the edge of town, on an ellipse */
    q.globalCompositeOperation='destination-in';q.save();q.translate(X0,Y0);q.scale(1,.5);const f=q.createRadialGradient(0,0,R1*HW*K,0,0,R2*HW*K);f.addColorStop(0,'#000');f.addColorStop(.5,'rgba(0,0,0,.55)');f.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=f;q.fillRect(D.bx-X0-2,(D.by-Y0)*2-4,bw+4,bh*2+8);q.restore();yield c;
    g.save();g.setTransform(1,0,0,1,0,0);for(let k=0;k<3;k++){const h=c.height,a=Math.round(h*k/3),z=Math.round(h*(k+1)/3);g.drawImage(c,0,a,c.width,z-a,0,a,c.width,z-a);if(k<2){g.restore();yield 1;g.save();g.setTransform(1,0,0,1,0,0)}}g.restore();c.width=c.height=0;yield 1}
  if(!SON)return;
  /* shadows: every box of a building swept along the light, all of a building in one shape so overlaps do not darken. Three sizes make a short soft edge */
  const near=DVB.filter(b=>b.i+9>i0&&b.i-7<i1&&b.j+9>j0&&b.j-7<j1);
  const cast=(boxes,i,j,k,out)=>{const p=new Path2D();for(const[x0,y0,x1,y1,h]of boxes){const P=[],L=h*k;for(const[u,w]of[[x0-out,y0-out],[x1+out,y0-out],[x1+out,y1+out],[x0-out,y1+out]]){const[x,y]=px(i+u,j+w);P.push([x,y],[x+L*SX,y+L*SY])}hull(P).forEach(([x,y],z)=>z?p.lineTo(x,y):p.moveTo(x,y));p.closePath()}return p};
  for(const[k,o,a]of[[1.02,.03,.15],[.98,.01,.17],[.94,-.01,.19]]){const all=new Path2D();for(const b of near)all.addPath(cast(BOX[b.des[0]][b.des[1]],b.i,b.j,k,o));g.fillStyle='rgba(62,34,30,'+a+')';g.fill(all,'nonzero')}
  /* the well */{const w=DVB.well;if(w!=null){const i=w%N,j=(w/N)|0;g.fillStyle='rgba(62,34,30,.34)';g.fill(cast([[.2,.2,.8,.8,46]],i,j,1,0),'nonzero')}}yield 1;
  /* where the walls meet the ground: a dark line, then sand blown up against the two front walls */
  for(const b of near){if(b.des[0]=='dbld1'&&b.des[1]==4)continue;const P=[px(b.i+3,b.j),px(b.i+3,b.j+3),px(b.i,b.j+3)];g.lineJoin='round';g.lineCap='round';for(const[w,a]of[[15,.10],[9,.15],[4,.24]]){g.strokeStyle='rgba(56,30,16,'+a+')';g.lineWidth=w;g.beginPath();P.forEach((p,k)=>k?g.lineTo(...p):g.moveTo(...p));g.stroke()}}
};
})();
