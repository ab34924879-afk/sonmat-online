/* 손맛 온라인 · 풀밭에 선 발 (COVER, 시험판 harmony). The grass a figure stands in: blades of the ground's own picture, at their fixed places in the world, drawn over
   its feet. Three sheets a kind of grass, from thick to sparse, made once in small steps; a figure then costs up to twelve small copies.
   ?cover=0 turns it off */
(function(){'use strict';
if(/[?&]cover=0\b/.test(location.search))return;
const TH=[[.46,.60],[.62,.74],[.80,.90]],KQ=[.78,.90,1.04],BA=[[-2.8,-.4],[-4.8,-2.8],[-7,-4.8],[-.4,2.2]],LY=[0,1,2,2],P=384,K={};
/* what the baked ground makes of the picture: colour = picture x a + b. Grass is known; the others are read off the ground the first time */
const FIT={0:[[.54,31],[.49,34],[.42,29]]},NAME={0:'grass',6:'dry',7:'dark'};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function stat(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,m=[0,0,0],s=[0,0,0],n=d.length/4;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++){m[k]+=d[i+k];s[k]+=d[i+k]*d[i+k]}return m.map((v,k)=>[v/n,Math.sqrt(Math.max(1,s[k]/n-v*v/n/n))])}
function*make(k,im,W,fit){const c=mk(W,W),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,W,W);yield;
  const H=new Uint32Array(256),B=64,D=[];let n=0;for(let y=0;y<W;y+=B){const I=g.getImageData(0,y,W,Math.min(B,W-y)),d=I.data;D.push(I);for(let i=0;i<d.length;i+=16){H[(d[i]*77+d[i+1]*151+d[i+2]*28)>>8]++;n++}yield}
  const q=p=>{let s=0;for(let v=0;v<256;v++){s+=H[v];if(s>=p*n)return v}return 255},S=[];
  for(let z=0;z<3;z++){const a=q(TH[z][0]),b=Math.max(a+1,q(TH[z][1])),L=[0,1,2].map(j=>{const l=new Uint8ClampedArray(256);for(let v=0;v<256;v++)l[v]=(v*fit[j][0]+fit[j][1])*KQ[z];return l}),A=new Uint8ClampedArray(256);for(let v=0;v<256;v++){const u=Math.max(0,Math.min(1,(v-a)/(b-a)));A[v]=u*u*(3-2*u)*255}
    const t=mk(W,W),tg=t.getContext('2d',{willReadFrequently:true});
    for(let y=0,r=0;y<W;y+=B,r++){const s=D[r].data,O=tg.createImageData(W,D[r].height),d=O.data;for(let i=0;i<d.length;i+=4){d[i+3]=A[(s[i]*77+s[i+1]*151+s[i+2]*28)>>8];d[i]=L[0][s[i]];d[i+1]=L[1][s[i+1]];d[i+2]=L[2][s[i+2]]}tg.putImageData(O,0,y);yield}
    /* a plain canvas, so the browser can keep it on the graphics card */const o=mk(W,W);o.getContext('2d').drawImage(t,0,0);t.width=0;S.push(o);yield}
  c.width=0;K[k].S=S;K[k].W=W}
const Q=[];let on=0;function run(){on=1;const t0=performance.now();while(Q.length&&performance.now()-t0<3)if(Q[0].next().done)Q.shift();if(Q.length)setTimeout(run,24);else on=0}
/* wx,wy: the foot in world pixels, r: half its width, kind: the tile's ground, k0: screen px to a world px, low: a body without legs, chunk(wx,wy): the baked ground there */
window.COVER=(ctx,wx,wy,r,kind,k0,low,chunk)=>{if(!NAME[kind]||ctx.canvas.id!='cv')return;let q=K[kind];
  if(!q){q=K[kind]={};const im=new Image();im.onload=()=>q.im=im;im.src='art/field/rl_'+NAME[kind]+'.webp?v=1'}
  if(!q.S){if(!q.im||q.go)return;let fit=FIT[kind];
    if(!fit){const t=chunk&&chunk(wx-64,wy-32,wx+64,wy+32);if(!t)return;const n=mk(128,64),g=n.getContext('2d'),s=q.im.width/P,p=mk(128,64);g.drawImage(t.c,t.x,t.y,128*t.s,64*t.s,0,0,128,64);
      const pg=p.getContext('2d');pg.drawImage(q.im,0,0,128*s,64*s,0,0,128,64);const A=stat(n),B=stat(p);fit=A.map((v,j)=>{const a=Math.max(.35,Math.min(1.1,v[1]/B[j][1]));return[a,v[0]-B[j][0]*a]})}
    q.go=1;Q.push(make(kind,q.im,Math.min(q.im.width,Math.max(384,Math.round(P*k0))),fit));if(!on)run();return}
  const S=q.S,s=q.W/P,rx=Math.min(r,60);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';
  for(let z=low?1:0;z<(low?2:4);z++){const y0=low?.4:BA[z][0],h=(low?3:BA[z][1])-y0,e=z==0?rx:rx*(1-.06*(z%3)),I=S[LY[z]];/* in thirds, so that the ends of the strip follow the round of the feet */
    for(let n=0;n<3;n++){const x0=n==0?-e:n==1?-e*.55:e*.55,w=n==1?e*1.1:e*.45,dy=n==1?0:-1.7,u=((wx+x0)%P+P)%P,v=((wy+y0+dy)%P+P)%P,w1=Math.min(w,P-u),h1=Math.min(h,P-v),X=x0,Y=y0+dy;
      ctx.drawImage(I,u*s,v*s,w1*s,h1*s,X,Y,w1,h1);if(w-w1>.05)ctx.drawImage(I,0,v*s,(w-w1)*s,h1*s,X+w1,Y,w-w1,h1);if(h-h1>.05)ctx.drawImage(I,u*s,0,w1*s,(h-h1)*s,X,Y+h1,w1,h-h1)}}};
})();
