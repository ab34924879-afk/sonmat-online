/* 손맛 온라인 · 마을 소품 (PROPS): 우물, 가로등, 모닥불을 새로 그립니다.
   돌 하나하나 음영이 있는 우물(지붕·도르래·밧줄·두레박·물빛), 주물 가로등(돌받침·장식 팔·유리등), 장작을 세운 모닥불(돌 화덕·숯불·겹불꽃·불티).
   움직이지 않는 부분은 한 번만 그려 두고(2배 해상도), 불꽃·물빛만 매 프레임 가볍게 그립니다. 폰 부담 없음.
   index.html의 drawObj 맨 앞에서 PROPS.draw(...)를 부릅니다. 이 파일이 없으면 예전 그림 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,S2=2;
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const OL='#1e140c';
const cache={};
function spr(key,w,h,ax,ay,fn){if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=w*S2;c.height=h*S2;const g=c.getContext('2d');g.scale(S2,S2);g.translate(ax,ay);g.lineJoin='round';g.lineCap='round';fn(g);return cache[key]={c,w,h,ax,ay}}
const P2=(g,p,f,s,lw)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const shadow=(g,rx,ry,a=.32)=>{g.fillStyle=RG(g,4,2,rx,[`rgba(0,0,0,${a})`,'rgba(0,0,0,0)']);g.save();g.translate(4,2);g.scale(1,ry/rx);g.beginPath();g.arc(0,0,rx,0,TAU);g.restore();g.fill()};

/* fieldstone ring: courses of stones around an ellipse, each with its own tone, top light and mortar */
function stoneRing(g,rx,ry,h,r,cols){const rows=Math.round(h/5.5);
  for(let row=0;row<rows;row++){const z0=row*h/rows,z1=(row+1)*h/rows,n=12,off=(row%2)*.5;
    for(let k=0;k<n;k++){const a0=Math.PI*(k+off)/n,a1=Math.PI*(k+1+off)/n;if(a0>Math.PI)continue;const b1=Math.min(a1,Math.PI);
      const pt=(a,z)=>[Math.cos(a)*rx,Math.sin(a)*ry-z];const c=cols[(r()*cols.length)|0],lt=.82+r()*.3;
      g.beginPath();const st=8;for(let s=0;s<=st;s++){const a=a0+(b1-a0)*s/st;g.lineTo(...pt(a,z0+.5))}for(let s=st;s>=0;s--){const a=a0+(b1-a0)*s/st;g.lineTo(...pt(a,z1-.5))}g.closePath();
      const sh=.55+.45*Math.cos((a0+b1)/2-Math.PI*.35);g.fillStyle=`rgb(${c[0]*lt*sh|0},${c[1]*lt*sh|0},${c[2]*lt*sh|0})`;g.fill();g.strokeStyle='rgba(30,24,18,.75)';g.lineWidth=.7;g.stroke();
      g.strokeStyle='rgba(255,250,235,.18)';g.lineWidth=.6;g.beginPath();for(let s=1;s<st;s++){const a=a0+(b1-a0)*s/st;g.lineTo(...pt(a,z1-1))}g.stroke()}}}
function well(){return spr('well',100,120,50,92,g=>{const r=rng(911);shadow(g,30,12);
  /* back rim (inner wall) and water */
  const rx=22,ry=10,h=15;
  g.fillStyle=LG(g,0,-h-ry,0,-h+ry,['#5a5650','#3a3632']);g.beginPath();g.ellipse(0,-h,rx,ry,0,0,TAU);g.fill();
  g.fillStyle=RG(g,-3,-h+1,rx*.8,['#2e5a6a','#16323e','#0a1a22']);g.beginPath();g.ellipse(0,-h+2,rx-4,ry-3.2,0,0,TAU);g.fill();
  /* inner stones of the far half */g.save();g.beginPath();g.ellipse(0,-h,rx-1,ry-1,0,0,TAU);g.clip();for(let k=0;k<10;k++){const a=Math.PI+k/10*Math.PI;g.strokeStyle='rgba(20,16,12,.6)';g.lineWidth=.6;g.beginPath();g.moveTo(Math.cos(a)*(rx-4),-h+Math.sin(a)*(ry-3));g.lineTo(Math.cos(a)*rx,-h+Math.sin(a)*ry+3);g.stroke()}g.restore();
  /* outer wall: the near half of the ring */
  stoneRing(g,rx,ry,h,r,[[168,160,146],[150,144,132],[132,126,118],[176,166,148],[142,138,130]]);
  /* moss and a little ivy at the foot */for(let k=0;k<26;k++){const a=.15+r()*2.8,x=Math.cos(a)*rx,y=Math.sin(a)*ry-r()*5;g.fillStyle=`rgba(${70+r()*40|0},${110+r()*40|0},50,${.35+r()*.35})`;g.beginPath();g.ellipse(x,y,1.4+r()*2,1+r(),0,0,TAU);g.fill()}
  /* capstones on top of the rim */for(let k=0;k<16;k++){const a0=k/16*TAU,a1=(k+.92)/16*TAU,p=a=>[Math.cos(a)*rx,Math.sin(a)*ry-h],q=a=>[Math.cos(a)*(rx-4),Math.sin(a)*(ry-2.6)-h];const t=.82+r()*.25;
    P2(g,[p(a0),p(a1),q(a1),q(a0)],`rgb(${196*t|0},${188*t|0},${172*t|0})`,'rgba(40,32,24,.7)',.6)}
  /* posts */for(const sx of[-1,1]){const x=sx*(rx-2);g.fillStyle=LG(g,x-2.5,0,x+2.5,0,['#3a2414','#8a5a32','#4a2c16']);g.fillRect(x-2.4,-h-48,4.8,48);g.strokeStyle=OL;g.lineWidth=.8;g.strokeRect(x-2.4,-h-48,4.8,48);
    g.strokeStyle='rgba(30,16,6,.5)';g.lineWidth=.5;for(let y=-h-42;y<-h-2;y+=6){g.beginPath();g.moveTo(x-1.4,y);g.lineTo(x-1,y+4);g.stroke()}}
  /* windlass: axle with crank, wound rope */const ay=-h-31;g.fillStyle=LG(g,0,ay-3,0,ay+3,['#9a6a3a','#5a3a1c']);g.fillRect(-rx+2,ay-2.6,2*rx-4,5.2);g.strokeStyle=OL;g.lineWidth=.7;g.strokeRect(-rx+2,ay-2.6,2*rx-4,5.2);
  g.strokeStyle='#c8aa70';g.lineWidth=1;for(let x=-8;x<=8;x+=1.6){g.beginPath();g.moveTo(x,ay-2.6);g.lineTo(x+.8,ay+2.6);g.stroke()}
  g.strokeStyle='#2a2a2e';g.lineWidth=1.6;g.beginPath();g.moveTo(rx+1,ay);g.lineTo(rx+6,ay);g.lineTo(rx+6,ay+7);g.stroke();g.fillStyle='#5a3a1c';g.fillRect(rx+4.5,ay+6,3,5);
  /* rope down to the bucket hanging over the water */g.strokeStyle='#b89a62';g.lineWidth=.9;g.beginPath();g.moveTo(2,ay+2.6);g.lineTo(2,-h-9);g.stroke();
  g.fillStyle=LG(g,-3,0,7,0,['#5a3a1c','#9a6a3a','#4a2c16']);P2(g,[[-2.5,-h-9],[6.5,-h-9],[5.5,-h-2],[-1.5,-h-2]],null);g.fill();g.strokeStyle=OL;g.lineWidth=.7;g.stroke();g.fillStyle='#2a2a2e';g.fillRect(-2.6,-h-8,9.2,1);g.fillRect(-2,-h-4.5,8,1);
  g.strokeStyle='#2a2a2e';g.lineWidth=.7;g.beginPath();g.arc(2,-h-9,4.4,Math.PI,0);g.stroke();
  /* shingled gable roof: ridge runs left-right, we look down on the front slope */
  const W=rx+6,ap=-h-70,ev=-h-47,o=9,rr=rng(77);
  P2(g,[[-W+3,ap],[W-3,ap],[W-6,ap-6],[-W+6,ap-6]],LG(g,0,ap-6,0,ap,['#4a2412','#6a3a1e']),OL,.8);
  /* gable boards under the eaves */for(const sd of[-1,1]){P2(g,[[sd*(W-2),ap+2],[sd*(W+o-1),ev],[sd*(W-6),ev]],'#3a2010',OL,.6)}
  const front=[[-W,ap],[W,ap],[W+o,ev],[-W-o,ev]];P2(g,front,LG(g,0,ap,0,ev,['#9a5232','#7a3a20']),null);
  g.save();P2(g,front,null);g.clip();const rows=6;
  for(let k=0;k<rows;k++){const t0=k/rows,t1=(k+1)/rows,y0=ap+(ev-ap)*t0,y1=ap+(ev-ap)*t1+1.2,hw=W+o*t1,n=Math.round(hw/3.2),off=(k%2)*.5;
    for(let m=-n-1;m<=n;m++){const x0=(m+off)*hw/n,x1=(m+1+off)*hw/n,tt=.8+rr()*.32,c=[156*tt|0,78*tt|0,44*tt|0];
      g.fillStyle=LG(g,0,y0,0,y1,[`rgb(${c[0]+18},${c[1]+12},${c[2]+8})`,`rgb(${c[0]},${c[1]},${c[2]})`,`rgb(${c[0]*.7|0},${c[1]*.7|0},${c[2]*.7|0})`]);
      g.beginPath();g.moveTo(x0+.3,y0);g.lineTo(x1-.3,y0);g.lineTo(x1-.3,y1-1);g.quadraticCurveTo((x0+x1)/2,y1+.6,x0+.3,y1-1);g.closePath();g.fill();g.strokeStyle='rgba(40,16,6,.55)';g.lineWidth=.5;g.stroke()}
    g.fillStyle='rgba(30,10,4,.35)';g.fillRect(-W-o,y1-1.2,2*(W+o),1)}
  for(let k=0;k<14;k++){const x=(rr()-.5)*2*W,y=ap+(ev-ap)*(.3+rr()*.7);g.fillStyle=`rgba(${90+rr()*30|0},${120+rr()*30|0},60,${.3+rr()*.3})`;g.beginPath();g.ellipse(x,y,1.5+rr()*2.4,1+rr(),0,0,TAU);g.fill()}
  g.restore();P2(g,front,null,OL,.9);
  /* fascia board and ridge beam */P2(g,[[-W-o,ev],[W+o,ev],[W+o,ev+2.4],[-W-o,ev+2.4]],'#4a2812',OL,.6);
  g.fillStyle=LG(g,0,ap-2.6,0,ap+2.4,['#b07a48','#6a4020']);g.beginPath();g.roundRect?g.roundRect(-W-1.5,ap-2.6,2*W+3,5,2):g.rect(-W-1.5,ap-2.6,2*W+3,5);g.fill();g.strokeStyle=OL;g.lineWidth=.7;g.stroke();
  g.strokeStyle='rgba(255,230,190,.35)';g.lineWidth=.6;g.beginPath();g.moveTo(-W,ap-1.8);g.lineTo(W,ap-1.8);g.stroke();
  /* front rim highlight */g.strokeStyle='rgba(255,250,230,.35)';g.lineWidth=.8;g.beginPath();g.ellipse(0,-h,rx,ry,0,.2,Math.PI-.2);g.stroke()})}
function lamp(){return spr('lamp',50,96,25,88,g=>{shadow(g,11,5,.3);
  /* stone plinth */P2(g,[[-7,0],[7,0],[6,-7],[-6,-7]],LG(g,-7,0,7,0,['#4a463e','#8a8478','#3e3a34']),'#1e1a16',.7);P2(g,[[-7.5,-7],[7.5,-7],[7.5,-9],[-7.5,-9]],'#9a9488','#1e1a16',.6);
  /* cast iron post with rings */g.fillStyle=LG(g,-2.4,0,2.4,0,['#0e1012','#3a4046','#0e1012']);g.fillRect(-2,-62,4,53);for(const y of[-12,-36,-58]){g.fillStyle=LG(g,-3.6,0,3.6,0,['#0e1012','#4a5058','#0e1012']);g.fillRect(-3.4,y-2,6.8,2.6)}
  g.fillStyle=LG(g,-4,0,4,0,['#0e1012','#3a4046','#0e1012']);P2(g,[[-4,-9],[4,-9],[2.4,-16],[-2.4,-16]],null);g.fill();
  /* scrolled arm */g.strokeStyle='#22222a';g.lineWidth=1.8;g.beginPath();g.moveTo(0,-60);g.lineTo(9,-60);g.stroke();g.lineWidth=1.1;g.beginPath();g.moveTo(1,-52);g.quadraticCurveTo(7,-52,8,-58);g.stroke();g.beginPath();g.arc(3.4,-53.6,1.8,0,TAU);g.stroke();
  /* lantern cage (glass drawn live) */g.strokeStyle='#22222a';g.lineWidth=.8;g.beginPath();g.moveTo(9,-60);g.lineTo(9,-58);g.stroke();
  P2(g,[[3.5,-58],[14.5,-58],[12.5,-62],[5.5,-62]],'#2a2a32',OL,.6);P2(g,[[6.5,-62],[11.5,-62],[9,-66]],'#2a2a32',OL,.6);g.fillStyle='#2a2a32';g.beginPath();g.arc(9,-66.5,1.1,0,TAU);g.fill();
  P2(g,[[4.5,-43],[13.5,-43],[12,-40.5],[6,-40.5]],'#2a2a32',OL,.6)})}
const glowS=(key,r,c,a0)=>spr(key,r*2,r*2,r,r,g=>{g.fillStyle=RG(g,0,0,r,[`rgba(${c},${a0})`,`rgba(${c},0)`]);g.fillRect(-r,-r,2*r,2*r)});
function lampGlass(ctx,X,Y,fl){const gs=spr('lampG',10,16,0,0,g=>{g.fillStyle=LG(g,0,0,0,15,['rgba(255,240,190,.95)','rgba(255,190,90,.9)']);g.fillRect(0,0,8,15);g.fillStyle='#22222a';g.fillRect(3.5,0,1,15)});
  const ga=ctx.globalAlpha;ctx.globalAlpha=ga*fl;ctx.drawImage(gs.c,X+5,Y-58,gs.w,gs.h);ctx.globalAlpha=ga;ctx.fillStyle='#22222a';ctx.fillRect(X+4.4,Y-58,1,15);ctx.fillRect(X+12.6,Y-58,1,15);
  const gw=glowS('lampW',18,'255,200,120',.3);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=ga*fl;ctx.drawImage(gw.c,X+9-18,Y-51-18,36,36);ctx.restore()}
function hearth(){return spr('hearth',80,50,40,24,g=>{const r=rng(404);shadow(g,26,10,.25);
  g.fillStyle=RG(g,0,0,16,['#2a1a10','#1a120c']);g.beginPath();g.ellipse(0,0,15,6.5,0,0,TAU);g.fill();
  /* back half of the stones first */const st=[];for(let k=0;k<11;k++){const a=k/11*TAU+.2;st.push([Math.cos(a)*17,Math.sin(a)*7.2,4+r()*1.6,.8+r()*.3,a])}st.sort((a,b)=>a[1]-b[1]);
  g.__stones=st;for(const[x,y,s,t,a]of st)if(y<=0){g.fillStyle=RG(g,x-1.5,y-2.5,s*1.4,[`rgb(${128*t|0},${122*t|0},${112*t|0})`,`rgb(${78*t|0},${72*t|0},${66*t|0})`,'#221e1a']);g.beginPath();g.ellipse(x,y-1.5,s,s*.72,0,0,TAU);g.fill();g.strokeStyle='rgba(30,24,18,.7)';g.lineWidth=.6;g.stroke()}
  /* logs: a little teepee of split wood, charred at the ends */for(const[a,len]of[[-.9,18],[.8,18],[2.4,16],[-2.3,16],[0,14]]){const x0=Math.cos(a)*10,y0=Math.sin(a)*4;g.save();g.translate(x0,y0);g.rotate(Math.atan2(-14-y0,-x0));g.fillStyle=LG(g,0,-2.2,0,2.2,['#8a5a32','#5a361a','#2a180a']);g.fillRect(0,-2.1,len,4.2);g.fillStyle='#1a0e06';g.fillRect(len-5,-2.1,5,4.2);g.restore()}
  /* embers bed */g.fillStyle=RG(g,0,-1,11,['rgba(255,200,90,.95)','rgba(230,90,20,.8)','rgba(120,30,10,0)']);g.beginPath();g.ellipse(0,-1,11,4.2,0,0,TAU);g.fill();
  for(let k=0;k<18;k++){g.fillStyle=`rgba(255,${150+r()*90|0},60,${.6+r()*.4})`;g.beginPath();g.arc((r()-.5)*16,(r()-.5)*5-1,.6+r()*.9,0,TAU);g.fill()}})}
function hearthFront(){return spr('hearthF',80,50,40,24,g=>{const st=[],r=rng(404);for(let k=0;k<11;k++){const a=k/11*TAU+.2;st.push([Math.cos(a)*17,Math.sin(a)*7.2,4+r()*1.6,.8+r()*.3])}
  for(const[x,y,s,t]of st.sort((a,b)=>a[1]-b[1]))if(y>0){g.fillStyle=RG(g,x-1.5,y-2.5,s*1.4,[`rgb(${128*t|0},${122*t|0},${112*t|0})`,`rgb(${78*t|0},${72*t|0},${66*t|0})`,'#221e1a']);g.beginPath();g.ellipse(x,y-1.5,s,s*.72,0,0,TAU);g.fill();g.strokeStyle='rgba(30,24,18,.7)';g.lineWidth=.6;g.stroke()}})}
function flames(ctx,X,Y,t,seed){ctx.save();
  /* soft warm glow on the ground */const gw=glowS('fireW',40,'255,140,50',.16);ctx.globalCompositeOperation='lighter';ctx.drawImage(gw.c,X-40,Y-46,80,80);ctx.globalCompositeOperation='source-over';
  const tongue=(bx,w,hgt,lean,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(bx-w,Y);ctx.bezierCurveTo(bx-w*1.1,Y-hgt*.45,bx+lean-w*.4,Y-hgt*.7,bx+lean,Y-hgt);ctx.bezierCurveTo(bx+lean+w*.5,Y-hgt*.65,bx+w*1.1,Y-hgt*.4,bx+w,Y);ctx.closePath();ctx.fill()};
  const T=[[-5,5,.72,0],[5,5,.78,1.9],[0,7,1,3.1]];
  const L=[['rgba(196,52,16,.92)',1],['rgba(242,112,28,.95)',.78],['rgba(255,186,64,.95)',.56]];
  for(const[c,sc]of L)for(const[bx,w,hs,ph]of T){const hgt=(26+7*Math.sin(t*8.3+ph+seed)+3*Math.sin(t*13.1+ph*2))*hs*sc,lean=Math.sin(t*5.7+ph+seed)*3*hs;tongue(X+bx*sc,w*sc,hgt,lean,c)}
  ctx.globalCompositeOperation='lighter';tongue(X+Math.sin(t*6)*.6,3,12+2*Math.sin(t*11),Math.sin(t*7)*1.2,'rgba(255,240,190,.75)');
  for(let k=0;k<6;k++){const ph=(t*.7+k*.167+seed*.1)%1,x=X+Math.sin(k*2.3+t*2.2)*(3+ph*9),y=Y-14-ph*40;ctx.fillStyle=`rgba(255,${210-ph*130|0},90,${(1-ph)*.9})`;ctx.fillRect(x,y,1.4,1.4)}ctx.restore()}
/* village campfire (art/field/campfire.webp, built by tools/build_campfire.py): painted hearth on scorched ground, a 48-frame see-through flame loop,
   the near logs and stones over the flame's foot. Stored at 4 px per game px; a normal view (under 2.2x) uses a half-size copy made once.
   Live extras are capped: at most 5 sparks and 2 thin wisps of smoke per fire. Off: ?campfire=0 */
const CF={im:null,ok:false,hi:null,lo:null};
if(!/[?&]campfire=0\b/.test(location.search)){const im=CF.im=new Image();im.decoding='async';im.onload=()=>{CF.ok=true;cfSheet(1)};im.onerror=()=>console.warn('PROPS: missing campfire');im.src='art/field/campfire.webp?v=2'}
function cfSheet(k){const n=k<2.2?'lo':'hi';if(!CF[n]){const f=n=='lo'?.5:1,c=document.createElement('canvas');c.width=CF.im.width*f;c.height=CF.im.height*f;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(CF.im,0,0,c.width,c.height);CF[n]={c,s:4*f}}return CF[n]}
/* uneven flicker, -1..1: three waves that never line up */
const flick=(t,p)=>.5*Math.sin(t*5.3+p)+.3*Math.sin(t*8.9+p*2.1)+.2*Math.sin(t*14.7+p*.7);
const fr1=v=>{v=Math.sin(v*127.1+3.7)*43758.5453;return v-Math.floor(v)};
const wisp=()=>spr('cfWisp',22,34,11,17,g=>{for(let k=0;k<9;k++){const u=k/8,x=Math.sin(u*4.2)*4.2,y=13-u*26,r=2.2+u*3.4;g.fillStyle=RG(g,x,y,r,[`rgba(196,190,184,${.34*(1-u*.5)})`,'rgba(196,190,184,0)']);g.fillRect(x-r,y-r,2*r,2*r)}});
function campfire(ctx,X,Y,t,seed,lights){const a0=ctx.globalAlpha,m=ctx.getTransform(),{c,s}=cfSheet(Math.hypot(m.a,m.b)),f=flick(t,seed),n=window.DAYNIGHT?DAYNIGHT.k||0:0,k=Math.floor(t*14+seed*7)%48;
  lights.push([X+flick(t*.8,seed+4)*1.6,Y-12,170,'255,146,58',.42+.035*f]);
  /* firelight lying on the ground, stronger after dark */const gw=glowS('cfGnd',48,'255,112,32',.34);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a0*(.26+.36*n)*(1+.10*f);ctx.drawImage(gw.c,X-62,Y-31,124,64);ctx.restore();
  ctx.drawImage(c,0,184*s,64*s,40*s,X-32,Y-22,64,40);
  const w=wisp();for(let q=0;q<2;q++){const u=(t*.17+q*.5+seed*.13)%1;ctx.globalAlpha=a0*.46*Math.sin(Math.PI*u);ctx.drawImage(w.c,X-9+Math.sin(t*.5+q*3)*2+u*7,Y-46-u*30,16+u*8,24+u*10)}
  ctx.globalAlpha=a0;ctx.drawImage(c,(k%12)*32*s,(k/12|0)*46*s,32*s,46*s,X-16,Y-44,32,46);
  ctx.drawImage(c,64*s,184*s,64*s,40*s,X-32,Y-22,64,40);
  /* embers: each slot has its own rhythm and skips some turns */for(let q=0;q<5;q++){const T=t/(1.9+q*.37)+seed*.31+q*.4,n0=Math.floor(T),u=T-n0;if(fr1(n0+q*17)<.45)continue;const h=fr1(n0*3+q),r=1.25*(1-u*.55);ctx.fillStyle=`rgba(255,${190-u*110|0},${90-u*60|0},${Math.min(1,(1-u)*1.8)})`;ctx.fillRect(X+(h-.5)*13+Math.sin(u*5+h*9)*(1+u*5),Y-9-u*(34+h*20),r,r*1.35)}}
function draw(ctx,o,i,j,X,Y,a,time,lights){
  if(o==4&&CF.ok){ctx.globalAlpha=a;campfire(ctx,X,Y,time,i+j,lights);ctx.globalAlpha=1;return true}
  /* b405: painted well / street lamp / campfire ring (art/field/vprop.webp); the lamp glow and the flames stay live */
  const PA=window.FIELDART&&FIELDART.n('vprop')?FIELDART.cells.vprop:null;
  if(PA&&(o==11||o==7||o==4)){const p=PA[o==11?0:o==7?1:2];ctx.globalAlpha=a;
    if(o==4){lights.push([X,Y-14,170,'255,150,60',.46+.07*Math.sin(time*9)]);shadowE(ctx,X+2,Y+3,19,6,.22);ctx.drawImage(p.c,X-p.fx,Y-p.fy+6,p.w,p.h);flames(ctx,X,Y-1,time,i+j)}
    else if(o==7){const fl=.85+.15*Math.sin(time*6+i)*Math.sin(time*2.3+j);lights.push([X+9,Y-37,96,'255,200,120',.36*fl]);shadowE(ctx,X+3,Y+1,10,4,.28);ctx.drawImage(p.c,X-p.fx,Y-p.fy+2,p.w,p.h);
      /* lit glass inside the painted lantern */const gw=glowS('lampW',18,'255,200,120',.3);ctx.save();ctx.globalCompositeOperation='lighter';if(window.HRM){ctx.globalAlpha=a*fl*.8;ctx.fillStyle='rgba(255,160,70,.42)';ctx.fillRect(X+6.8,Y-42.2,4.2,5.8)}else{ctx.globalAlpha=a*fl*.85;ctx.fillStyle='rgba(255,196,110,.75)';ctx.fillRect(X+6.2,Y-42.6,5.4,6.6)};ctx.drawImage(gw.c,X+9-18,Y-39-18,36,36);ctx.restore()}
    else{shadowE(ctx,X+3,Y+2,19,7,.25);ctx.drawImage(p.c,X-p.fx,Y-p.fy+4,p.w,p.h)}
    ctx.globalAlpha=1;return true}
  if(o==11){const s=well();ctx.globalAlpha=a;ctx.drawImage(s.c,X-s.ax,Y-s.ay+2,s.w,s.h);
    /* a slow glint on the water */const gl=.5+.5*Math.sin(time*1.3+i);ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(170,220,255,${.12+.1*gl})`;ctx.beginPath();ctx.ellipse(X-4+gl*3,Y-13+2,5,1.3,0,0,TAU);ctx.fill();ctx.restore();ctx.globalAlpha=1;return true}
  if(o==7){const s=lamp(),fl=.85+.15*Math.sin(time*6+i)*Math.sin(time*2.3+j);lights.push([X+9,Y-51,96,'255,200,120',.36*fl]);ctx.globalAlpha=a;ctx.drawImage(s.c,X-s.ax,Y-s.ay,s.w,s.h);lampGlass(ctx,X,Y,fl);ctx.globalAlpha=1;return true}
  if(o==4){const b=hearth(),f=hearthFront();lights.push([X,Y-14,170,'255,150,60',.46+.07*Math.sin(time*9)]);ctx.globalAlpha=a;ctx.drawImage(b.c,X-b.ax,Y-b.ay,b.w,b.h);flames(ctx,X,Y-2,time,i+j);ctx.drawImage(f.c,X-f.ax,Y-f.ay,f.w,f.h);ctx.globalAlpha=1;return true}
  return false}
function shadowE(ctx,x,y,rx,ry,al){ctx.fillStyle=`rgba(0,0,0,${al})`;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill()}
window.PROPS={draw};
})();
