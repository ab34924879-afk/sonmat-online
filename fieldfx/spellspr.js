/* 손맛 온라인 · 광역 마법 그림을 미리 만들어 두고 쓰기 (SPSPR, B-134). No new look: the lightning, the storm cloud and the ring of 벼락비 are drawn with the same
   strokes, colours and random shapes as before (index.html drawSkFx), but into small pictures once, and copied from there on every frame.
   Why: one bolt is a crooked line of 64 points stroked three times with four forks stroked twice, and an area spell shows five or more bolts on every frame.
   A phone's browser works such a line out again each time it is stroked; copying a finished picture costs next to nothing.
   Phones only (PERF2). ?perf3=0 turns this off, ?perf3=bolt,cloud,flash,line,log,drop keeps only the named parts (for comparisons on a real phone). */
(function(){'use strict';
const m=/[?&]perf3=([a-z0,]*)/.exec(location.search),on=!/[?&]perf2=0\b/.test(location.search)&&(matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)),/* the same rule as PERF2 in index.html */S=window.SPSPR={};
S.set=v=>{for(const k of['bolt','cloud','flash','line','log','drop'])S[k]=!!on&&(v==null||v.split(',').includes(k))};S.set(m?m[1]:null);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},R=Math.random;
/* ---- bolts: 15 big and 15 small, each usable mirrored too. The top of a bolt stays where it is while its body flickers, so three shapes share each top */
const TOPS=[5,14,23,32,41],EACH=3,BAND=20;let POOL=[null,[],[]],want=0,turn=0,SC=null;
const zig=(x0,y0,x1,y1,dsp,n)=>{let P=[[x0,y0],[x1,y1]];for(let it=0;it<n;it++){const Q=[P[0]];for(let q=1;q<P.length;q++){const[a0,b0]=P[q-1],[a1,b1]=P[q];Q.push([(a0+a1)/2+(R()-.5)*dsp,(b0+b1)/2+(R()-.5)*dsp*.25],P[q])}P=Q;dsp*=.55}return P};
function shape(big,x0){const top=big?380:300,sp=zig(x0,-top,0,-2,big?70:52,6),fk=[];
  for(let b=0;b<(big?4:2);b++){const s0=sp[8+Math.floor(R()*(sp.length*.6))],dir=R()<.5?-1:1,len=40+R()*(big?90:60);fk.push(zig(s0[0],s0[1],s0[0]+dir*len*.7,s0[1]+len,big?26:18,4))}return{x0,sp,fk,all:[sp,...fk]}}
const trace=(g,P)=>P.forEach(([x,y],q)=>q?g.lineTo(x,y):g.moveTo(x,y));
/* the finished picture is cut into low bands, each only as wide as the line is there: a bolt leans, and one tall picture would be nine tenths empty */
function bake(b,big,k){const W=big?1.25:1,pad=4.5;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const P of b.all)for(const[x,y]of P){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const ox=Math.floor((x0-pad)*k),oy=Math.floor((y0-pad)*k),w=Math.ceil((x1+pad)*k)-ox,h=Math.ceil((y1+pad)*k)-oy;
  if(!SC||SC.width<w||SC.height<h)SC=mk(Math.max(w,SC?SC.width:0),Math.max(h,SC?SC.height:0));const g=SC.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,SC.width,SC.height);
  g.setTransform(k,0,0,k,-ox,-oy);g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  for(const[lw,c,o]of[[6*W,'90,150,255',.14],[2.4*W,'150,205,255',.55],[.9*W,'255,255,255',1]]){g.strokeStyle=`rgba(${c},${o})`;g.lineWidth=lw;g.beginPath();trace(g,b.sp);g.stroke()}
  for(const P of b.fk){g.beginPath();trace(g,P);g.strokeStyle='rgba(150,205,255,.4)';g.lineWidth=1.6*W;g.stroke();g.strokeStyle='rgba(240,250,255,.8)';g.lineWidth=.7;g.stroke()}
  const bh=Math.round(BAND*k),n=Math.ceil(h/bh),lo=new Array(n).fill(1e9),hi=new Array(n).fill(-1e9),put=(x,y)=>{for(const e of[-pad,0,pad]){const i=Math.floor(((y+e)*k-oy)/bh);if(i>=0&&i<n){lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x)}}};
  for(const P of b.all)for(let q=1;q<P.length;q++){const[a,c]=P[q-1],[d,e]=P[q],t=Math.max(1,Math.ceil(Math.hypot(d-a,e-c)/3));for(let j=0;j<=t;j++)put(a+(d-a)*j/t,c+(e-c)*j/t)}
  const B=[];let tw=0;for(let i=0;i<n;i++){if(hi[i]<lo[i])continue;const l=Math.max(0,Math.floor((lo[i]-pad)*k)-ox),r=Math.min(w,Math.ceil((hi[i]+pad)*k)-ox),hh=Math.min(bh,h-i*bh);B.push([tw,l,i*bh,r-l,hh]);tw+=r-l+2}
  const c=b.c||(b.c=mk(1,1));c.width=tw;c.height=bh;const q=c.getContext('2d');for(const[x,l,t,bw,hh]of B)q.drawImage(SC,l,t,bw,hh,x,0,bw,hh);b.B=B;b.ox=ox;b.oy=oy;b.k=k}
/* once a frame: k = screen pixels per world pixel, need = a caster is playing. One picture every third frame, so making them is never felt */
S.tick=(k,need)=>{if(!S.bolt||!(need||want)||turn++%3)return;for(const big of[1,2]){const L=POOL[big];for(let i=0;i<TOPS.length*EACH;i++){const b=L[i];if(!b){const n=shape(big==1,TOPS[i%TOPS.length]);bake(n,big==1,k);L[i]=n;return}if(Math.abs(b.k/k-1)>.004){bake(b,big==1,k);return}}}};
/* a picture for the bolt f, or null when none is ready or none fits in the circle there: then the bolt is drawn the old way. lim: [x,y,r,w] of the circle seen from the foot */
S.pick=(f,lim)=>{if(!S.bolt)return null;want=1;let L=f.fit;if(!L){L=f.fit=[];const ok=(b,s)=>{if(!lim)return true;const[lx,ly,lr,w]=lim;for(const P of b.all)for(const p of P){const e=p[0]*s-lx;if(Math.abs(e)>w||p[1]>ly+Math.sqrt(Math.max(0,lr*lr-e*e))*.5-2)return false}return true};
    const G={};for(const b of POOL[f.big?1:2])if(b)for(const s of[1,-1])if(ok(b,s))(G[b.x0*s]||(G[b.x0*s]=[])).push([b,s]);
    const a=Object.values(G).filter(g=>g.length>1);if(a.length)L=f.fit=a[Math.floor(R()*a.length)]}
  if(!L.length)return null;let i=Math.floor(R()*L.length);if(L[i]===f.bp)i=(i+1)%L.length;return f.bp=L[i]};
S.drawBolt=(ctx,p,X,Y,a)=>{const[b,s]=p,T=ctx.getTransform(),z=T.a/b.k,x=Math.round(T.a*X+T.e),y=Math.round(T.d*Y+T.f),pa=ctx.globalAlpha,sm=ctx.imageSmoothingEnabled,same=Math.abs(z-1)<.004;ctx.globalAlpha=pa*a;
  ctx.setTransform(same?s:s*z,0,0,same?1:z,x,y);if(same)ctx.imageSmoothingEnabled=false;const top=(-y-2)/(same?1:z);for(const[u,l,t,w,h]of b.B)if(t+h+b.oy>top)ctx.drawImage(b.c,u,0,w,h,b.ox+l,b.oy+t,w,h);
  ctx.setTransform(T);ctx.globalAlpha=pa;ctx.imageSmoothingEnabled=sm};
/* the flash where a bolt lands */
let IMP={};S.impact=(ctx,big,g)=>{const r=big?11:8,q=4;let c=IMP[r];if(!c){c=IMP[r]=mk(r*2*q,r*2*q);const x=c.getContext('2d'),d=x.createRadialGradient(r*q,r*q,0,r*q,r*q,r*q);d.addColorStop(0,'rgba(255,255,255,.6)');d.addColorStop(.5,'rgba(170,215,255,.3)');d.addColorStop(1,'rgba(120,180,255,0)');x.fillStyle=d;x.fillRect(0,0,c.width,c.height)}
  const pa=ctx.globalAlpha;ctx.globalAlpha=pa*g;ctx.drawImage(c,-r,-3-r,r*2,r*2);ctx.globalAlpha=pa};
/* ---- the storm cloud: nine soft dark patches laid over each other. Three finished clouds for one size, at half size (there is no edge in them) */
const CL=new Map();S.cloudOf=(rr,n)=>{const i=Math.floor(R()*3),k=Math.round(rr)+'|'+n+'|'+i;let c=CL.get(k);if(!c){if(CL.size>11){const[a,o]=CL.entries().next().value;o.c.width=0;CL.delete(a)}
    const w=rr*1.15,h=rr*1.05*.38,z=.5,L=[];for(let q=0;q<n;q++)L.push([(R()-.5)*rr*1.1,(R()-.5)*rr*.9,rr*(.35+R()*.2)]);const o=mk(Math.ceil(w*2*z),Math.ceil(h*2*z)),g=o.getContext('2d');g.setTransform(z,0,0,z*.38,w*z,h*z);
    for(const[cx,cy,r]of L){const d=g.createRadialGradient(cx,cy,0,cx,cy,r);d.addColorStop(0,'rgba(40,48,80,.75)');d.addColorStop(.5,'rgba(30,36,64,.4)');d.addColorStop(1,'rgba(20,24,48,0)');g.fillStyle=d;g.fillRect(cx-r,cy-r,r*2,r*2)}
    c={c:o,w,h};CL.set(k,c)}return c};
S.drawCloud=(ctx,c,X,Y,a)=>{const pa=ctx.globalAlpha;ctx.globalAlpha=pa*a;ctx.drawImage(c.c,X-c.w,Y-c.h,c.w*2,c.h*2);ctx.globalAlpha=pa};
/* the two still rings of the storm's circle */
let RG=null;S.ring=(ctx,X,Y,rr,a)=>{const T=ctx.getTransform(),k=T.a,key=rr.toFixed(2)+'|'+k.toFixed(4);if(!RG||RG.key!==key){const w=Math.ceil((rr+3)*k),h=Math.ceil((rr*.5+3)*k);if(!RG)RG={c:mk(1,1)};RG.key=key;RG.w=w;RG.h=h;RG.c.width=w*2;RG.c.height=h*2;const g=RG.c.getContext('2d');g.setTransform(k,0,0,k*.5,w,h);g.strokeStyle='rgba(150,205,255,.85)';
    g.lineWidth=2;g.beginPath();g.arc(0,0,rr,0,6.283);g.stroke();g.lineWidth=1;g.beginPath();g.arc(0,0,rr*.88,0,6.283);g.stroke()}
  const pa=ctx.globalAlpha,sm=ctx.imageSmoothingEnabled;ctx.globalAlpha=pa*a;ctx.setTransform(1,0,0,1,Math.round(k*X+T.e),Math.round(T.d*Y+T.f));ctx.imageSmoothingEnabled=false;ctx.drawImage(RG.c,-RG.w,-RG.h);ctx.setTransform(T);ctx.imageSmoothingEnabled=sm;ctx.globalAlpha=pa};
S.info=()=>({n:POOL[1].length+POOL[2].length,mb:+([...POOL[1],...POOL[2]].reduce((a,b)=>a+(b?b.c.width*b.c.height*4:0),0)/1e6).toFixed(1)});
})();
