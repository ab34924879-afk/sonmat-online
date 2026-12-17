/* 손맛 온라인 · 상점 실내 (SHOPIN)
   대장간·약초상·현자의 서재·세공사 공방 실내 그림과, 문으로 걸어 들어가고 나오는 전환 연출.
   그림은 모두 이 파일의 코드로 그린 게임 고유 그림입니다(사진·외부 그림 없음).
   index.html 쪽에서는 SHOPIN.open / setFig / close / stop 네 가지만 부릅니다. 이 파일이 없으면 예전 실내 화면이 그대로 쓰입니다. */
(function(){
'use strict';
const TAU=Math.PI*2;
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eo=t=>1-Math.pow(1-t,3);
const rgb=(c,k=1,a=1)=>`rgba(${clamp(c[0]*k|0,0,255)},${clamp(c[1]*k|0,0,255)},${clamp(c[2]*k|0,0,255)},${a})`;
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function LG(g,x0,y0,x1,y1,st){const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(Array.isArray(c)?c[0]:i/(st.length-1),Array.isArray(c)?c[1]:c));return q}
function RG(g,x,y,r0,r1,st,x1,y1){const q=g.createRadialGradient(x,y,Math.max(0,r0),x1??x,y1??y,Math.max(.01,r1));st.forEach((c,i)=>q.addColorStop(Array.isArray(c)?c[0]:i/(st.length-1),Array.isArray(c)?c[1]:c));return q}
function poly(g,p){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()}
function rrect(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else g.rect(x,y,w,h)}

/* ---------- textures: fine grain everywhere, like the field ground ---------- */
let NT=null,NB=null;
function noise(){if(NT)return NT;const c=mk(256,256),g=c.getContext('2d'),d=g.createImageData(256,256),r=rng(77);for(let i=0;i<d.data.length;i+=4){const v=(r()*.6+r()*.4)*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return NT=c}
function blob(){if(NB)return NB;const c=mk(64,64),g=c.getContext('2d'),r=rng(31);g.fillStyle='#808080';g.fillRect(0,0,64,64);for(let k=0;k<60;k++){const x=r()*64,y=r()*64,s=4+r()*14,v=r()<.5?0:255;for(const ox of[-64,0,64])for(const oy of[-64,0,64]){g.fillStyle=RG(g,x+ox,y+oy,0,s,[`rgba(${v},${v},${v},.35)`,`rgba(${v},${v},${v},0)`]);g.fillRect(x+ox-s,y+oy-s,s*2,s*2)}}return NB=c}
function grain(g,w,h,a,sc=1){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=a;const p=g.createPattern(noise(),'repeat');if(sc!==1&&p.setTransform)p.setTransform(new DOMMatrix([sc,0,0,sc,0,0]));g.fillStyle=p;g.fillRect(0,0,w,h);g.restore()}
function blotch(g,w,h,a,sc){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=a;const p=g.createPattern(blob(),'repeat');if(p.setTransform)p.setTransform(new DOMMatrix([sc/64,0,0,sc/64,0,0]));g.fillStyle=p;g.fillRect(0,0,w,h);g.restore()}

function texStone(w,h,bh,base,seed,soot){const c=mk(w,h),g=c.getContext('2d'),r=rng(seed),m=Math.max(1,bh*.07);g.fillStyle=rgb(base,.32);g.fillRect(0,0,w,h);
  for(let y=-r()*bh*.3;y<h;y+=bh){const rh=bh*(.85+r()*.3);let x=-r()*bh;while(x<w){const bw=bh*(1.1+r()*1.5),k=.72+r()*.42,tw=(r()-.5)*.1,cb=[base[0]*(k+tw),base[1]*k,base[2]*(k-tw)];
      rrect(g,x+m,y+m,bw-m*2,rh-m*2,m*1.6);g.fillStyle=rgb(cb);g.fill();g.fillStyle=LG(g,x,y,x+bw*.4,y+rh,['rgba(255,240,220,.2)','rgba(255,240,220,0)',[.6,'rgba(0,0,0,0)'],'rgba(0,0,0,.32)']);g.fill();
      g.strokeStyle='rgba(255,236,210,.12)';g.lineWidth=m*.6;g.beginPath();g.moveTo(x+m*1.5,y+rh-m*1.5);g.lineTo(x+m*1.5,y+m*1.5);g.lineTo(x+bw-m*1.5,y+m*1.5);g.stroke();
      if(r()<.35){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=m*.35;g.beginPath();let px=x+bw*(.2+r()*.6),py=y+m*2;g.moveTo(px,py);for(let k2=0;k2<4;k2++){px+=(r()-.5)*bw*.25;py+=rh*.2;g.lineTo(px,py)}g.stroke()}
      if(r()<.5){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(x+bw*r(),y+rh*r(),m*(.6+r()*1.2),0,TAU);g.fill()}
      x+=bw}}
  blotch(g,w,h,.55,bh*3);grain(g,w,h,.45);
  if(soot){g.fillStyle=soot;g.fillRect(0,0,w,h)}
  return c}
function texPlank(w,h,pw,base,seed){const c=mk(w,h),g=c.getContext('2d'),r=rng(seed);
  for(let x=0;x<w;x+=pw){const k=.78+r()*.34;g.fillStyle=rgb(base,k);g.fillRect(x,0,pw,h);
    for(let i=0;i<pw*.7;i++){const gx=x+r()*pw,ph=r()*TAU,am=pw*(.02+r()*.06);g.strokeStyle=r()<.7?`rgba(30,14,4,${.06+r()*.1})`:`rgba(255,220,170,${.04+r()*.06})`;g.lineWidth=.6+r()*1.2;g.beginPath();for(let y=0;y<=h;y+=h/24){const xx=gx+Math.sin(y/h*TAU*(1+r()*.2)+ph)*am;y?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke()}
    if(r()<.8){const ky=r()*h,kx=x+pw*(.25+r()*.5);for(let k2=5;k2>0;k2--){g.strokeStyle=`rgba(40,18,6,${.12+k2*.04})`;g.lineWidth=1;g.beginPath();g.ellipse(kx,ky,pw*.05*k2,pw*.16*k2,0,0,TAU);g.stroke()}g.fillStyle='rgba(30,12,4,.5)';g.beginPath();g.ellipse(kx,ky,pw*.05,pw*.12,0,0,TAU);g.fill()}
    let y=-r()*h*.5;while(y<h){y+=h*(.28+r()*.35);g.fillStyle='rgba(20,10,4,.6)';g.fillRect(x,y,pw,Math.max(1.5,pw*.04));g.fillStyle='rgba(20,10,4,.7)';for(const nx of[.2,.8]){g.beginPath();g.arc(x+pw*nx,y-pw*.12,pw*.035,0,TAU);g.arc(x+pw*nx,y+pw*.16,pw*.035,0,TAU);g.fill()}}
    g.fillStyle='rgba(15,7,2,.75)';g.fillRect(x,0,Math.max(1.5,pw*.035),h);g.fillStyle='rgba(255,220,170,.1)';g.fillRect(x+Math.max(1.5,pw*.035),0,Math.max(1,pw*.02),h)}
  blotch(g,w,h,.4,pw*4);grain(g,w,h,.35);return c}
function texPlaster(w,h,base,seed){const c=mk(w,h),g=c.getContext('2d'),r=rng(seed);g.fillStyle=rgb(base);g.fillRect(0,0,w,h);blotch(g,w,h,.75,Math.min(w,h)*.35);blotch(g,w,h,.4,Math.min(w,h)*.08);
  g.fillStyle=LG(g,0,h*.55,0,h,['rgba(40,24,10,0)','rgba(40,24,10,.35)']);g.fillRect(0,0,w,h);
  for(let k=0;k<5;k++){g.strokeStyle='rgba(40,26,14,.35)';g.lineWidth=1;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);for(let s=0;s<8;s++){x+=(r()-.5)*w*.04;y+=h*.015+r()*h*.02;g.lineTo(x,y)}g.stroke()}
  grain(g,w,h,.5);return c}
function texTile(w,h,ts,a,b,seed){const c=mk(w,h),g=c.getContext('2d'),r=rng(seed);
  for(let y=0,j=0;y<h;y+=ts,j++)for(let x=0,i=0;x<w;x+=ts,i++){const base=(i+j)%2?a:b,k=.9+r()*.16;g.fillStyle=rgb(base,k);g.fillRect(x,y,ts,ts);
    g.strokeStyle=(i+j)%2?'rgba(255,255,255,.18)':'rgba(200,180,140,.22)';g.lineWidth=.8+r();for(let v=0;v<3;v++){g.beginPath();let px=x+r()*ts,py=y;g.moveTo(px,py);for(let s=0;s<6;s++){px+=(r()-.5)*ts*.35;py+=ts/6;g.lineTo(px,py)}g.stroke()}
    g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x,y,ts,ts*.06);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x,y,ts,Math.max(1,ts*.025));g.fillRect(x,y,Math.max(1,ts*.025),ts)}
  blotch(g,w,h,.3,ts*2);grain(g,w,h,.3);return c}

/* ---------- shop themes ---------- */
const TH={
  smith:{floor:'stone',fl:[110,98,86],wall:[104,94,84],up:null,beam:[62,40,24],win:[255,214,160],lamp:[255,150,70],amb:[30,16,8],say:'어서 오시오. 좋은 쇠는 좋은 손을 기다리지.'},
  potion:{floor:'plank',fl:[128,92,58],wall:[96,86,70],up:[196,178,140],beam:[70,46,26],win:[255,236,190],lamp:[255,196,120],amb:[22,20,10],say:'어서 와요. 오늘 달인 물약이 아주 잘 됐어요.'},
  skill:{floor:'plank',fl:[88,60,44],wall:[70,62,74],up:[86,64,52],beam:[50,32,22],win:[190,200,255],lamp:[255,190,120],amb:[16,12,26],say:'배움에 늦은 때란 없다네. 앉게나.'},
  acc:{floor:'tile',fl:[200,190,170],fl2:[46,52,58],wall:[90,84,76],up:[40,78,80],beam:[60,38,22],win:[255,236,200],lamp:[255,214,150],amb:[10,20,24],say:'반짝이는 걸 찾으러 왔나요? 세트로 맞추면 더 빛나죠.'}};

/* ---------- room geometry: one-point perspective box. x -1..1 across, y 0 floor..1 ceiling, t = depth scale (1 at the back wall, bigger is nearer) ---------- */
function geo(W,H){/* k: the size the room is framed at; on a tall phone screen the room is framed by the width and the walls and floor simply run on */const k=Math.min(H,W*1.2),vx=W/2,vy=H*.36+(H-k)*.1,top=vy-k*.26,hz=vy+k*.24,bw=Math.min(W*.66,k*1.25),bx0=vx-bw/2,bx1=vx+bw/2;
  const P=(x,y,t)=>[vx+(bx0+(x+1)/2*bw-vx)*t,vy+(hz-y*(hz-top)-vy)*t];
  /* light falling through the left-wall window: a point in room space (x, y, z=1/t) moved along the light */
  return{W,H,vx,vy,top,hz,bw,bx0,bx1,u:k/100,P}}

/* side wall strip: a texture laid on the left (side=-1) or right wall, u along depth, v along height */
function drawSide(g,G,tex,side){const{vx,vy,top,hz,bx0,bx1,W}=G,tw=tex.width,th=tex.height;const e=side<0?bx0:bx1,tmax=side<0?vx/(vx-bx0):(W-vx)/(bx1-vx);
  const x0=side<0?0:Math.floor(bx1),x1=side<0?Math.ceil(bx0):W;for(let x=x0;x<x1;x++){const xc=x+.5,t=(side<0?(vx-xc)/(vx-e):(xc-vx)/(e-vx));if(t<1)continue;const uu=(1-1/t)/(1-1/tmax),y0=vy+(top-vy)*t,y1=vy+(hz-vy)*t;
    g.drawImage(tex,clamp(uu*(tw-1),0,tw-1),0,1,th,x,y0,1.6,y1-y0)}}
function drawFloor(g,G,tex){const{vx,vy,hz,H,bx0,bx1}=G,tw=tex.width,th=tex.height,tmax=(H-vy)/(hz-vy);for(let y=Math.floor(hz);y<H;y++){const t=(y+.5-vy)/(hz-vy);if(t<1)continue;const v=(1-1/t)/(1-1/tmax),xa=vx+(bx0-vx)*t,xb=vx+(bx1-vx)*t;g.drawImage(tex,0,clamp(v*(th-1),0,th-1),tw,1,xa,y,xb-xa,1.6)}}
function drawCeil(g,G,tex){const{vx,vy,top,bx0,bx1}=G,tw=tex.width,th=tex.height,tmax=vy/(vy-top);for(let y=Math.ceil(top)-1;y>=0;y--){const t=(vy-(y+.5))/(vy-top);const v=(1-1/t)/(1-1/tmax),xa=vx+(bx0-vx)*t,xb=vx+(bx1-vx)*t;g.drawImage(tex,0,clamp(v*(th-1),0,th-1),tw,1,xa,y-.6,xb-xa,1.6)}}

/* a box in room space: x0..x1, y0..y1, t0 (back) .. t1 (front); faces filled with given styles */
function box(g,G,x0,x1,y0,y1,t0,t1,front,topF,side){const P=G.P;
  if(topF&&y1<(G.hz-G.vy)/(G.hz-G.top)){poly(g,[P(x0,y1,t0),P(x1,y1,t0),P(x1,y1,t1),P(x0,y1,t1)]);g.fillStyle=topF;g.fill()}
  if(side){if(P(x0,0,1)[0]>G.vx){poly(g,[P(x0,y0,t0),P(x0,y0,t1),P(x0,y1,t1),P(x0,y1,t0)]);g.fillStyle=side;g.fill()}if(P(x1,0,1)[0]<G.vx){poly(g,[P(x1,y0,t0),P(x1,y0,t1),P(x1,y1,t1),P(x1,y1,t0)]);g.fillStyle=side;g.fill()}}
  const a=P(x0,y1,t1),b=P(x1,y0,t1);g.fillStyle=front;g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);return[a[0],a[1],b[0],b[1]]}

/* ---------- small painted props ---------- */
function bottle(g,x,y,s,col,shape,r){const c=hex(col);g.save();g.translate(x,y);
  if(shape==0){g.fillStyle=rgb(c,.55);g.beginPath();g.arc(0,-s*.55,s*.55,0,TAU);g.fill();g.fillStyle=LG(g,-s*.5,0,s*.5,0,[rgb(c,1.25),rgb(c,.8),rgb(c,.45)]);g.beginPath();g.arc(0,-s*.5,s*.5,0,TAU);g.fill();g.fillStyle=rgb(c,.9,.6);g.fillRect(-s*.16,-s*1.35,s*.32,s*.45)}
  else if(shape==1){g.fillStyle=LG(g,-s*.3,0,s*.3,0,[rgb(c,1.2),rgb(c,.85),rgb(c,.45)]);rrect(g,-s*.28,-s*1.3,s*.56,s*1.3,s*.12);g.fill();g.fillStyle=rgb(c,.8,.7);g.fillRect(-s*.13,-s*1.65,s*.26,s*.4)}
  else{g.fillStyle=LG(g,-s*.45,0,s*.45,0,[rgb(c,1.15),rgb(c,.8),rgb(c,.5)]);rrect(g,-s*.42,-s*.95,s*.84,s*.95,s*.1);g.fill();g.fillStyle='#d8c7a2';g.fillRect(-s*.3,-s*.62,s*.6,s*.32);g.fillStyle='rgba(60,40,20,.6)';g.fillRect(-s*.22,-s*.5,s*.44,s*.05);g.fillRect(-s*.22,-s*.42,s*.3,s*.05)}
  const ny=shape==0?-s*1.35:shape==1?-s*1.65:-s*.95;g.fillStyle='#8a6a44';g.fillRect(-s*.13,ny-s*.2,s*.26,s*.22);
  g.fillStyle='rgba(255,255,255,.5)';g.fillRect(-s*.3,ny+s*.4,s*.07,s*.45);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(s*.14,ny+s*.45,s*.05,s*.3);g.restore()}
function sword(g,x,y,len,ang,blade='#c9d0d6'){g.save();g.translate(x,y);g.rotate(ang);const w=len*.07;g.fillStyle=LG(g,-w,0,w,0,['#7d858c',blade,'#eef2f4','#8a9298']);g.beginPath();g.moveTo(-w*.5,0);g.lineTo(w*.5,0);g.lineTo(w*.5,-len*.82);g.lineTo(0,-len);g.lineTo(-w*.5,-len*.82);g.closePath();g.fill();
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w*.08,-len*.8,w*.16,len*.78);g.fillStyle='#8a6a2a';g.fillRect(-w*1.8,-w*.2,w*3.6,w*.7);g.fillStyle='#4a2c16';g.fillRect(-w*.4,0,w*.8,len*.2);g.fillStyle='#c9a24a';g.beginPath();g.arc(0,len*.22,w*.55,0,TAU);g.fill();g.restore()}
function axe(g,x,y,len,ang){g.save();g.translate(x,y);g.rotate(ang);const w=len*.05;g.fillStyle=LG(g,-w,0,w,0,['#3a2412','#6a4426','#3a2412']);g.fillRect(-w*.5,-len,w,len);g.fillStyle=LG(g,0,-len,len*.3,-len*.7,['#e6ecef','#8a949c']);g.beginPath();g.moveTo(w*.5,-len*.95);g.quadraticCurveTo(len*.35,-len*1.02,len*.32,-len*.62);g.quadraticCurveTo(len*.2,-len*.72,w*.5,-len*.7);g.closePath();g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.stroke();g.restore()}
function shield(g,x,y,r,c1,c2){g.save();g.translate(x,y);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(r*.08,r*.1,r,0,TAU);g.fill();g.fillStyle=RG(g,-r*.3,-r*.3,0,r*1.3,[rgb(hex(c1),1.3),c1,rgb(hex(c1),.5)]);g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  g.strokeStyle='#8a8f94';g.lineWidth=r*.12;g.stroke();g.fillStyle=c2;for(let k=0;k<4;k++){g.save();g.rotate(k*TAU/4+.4);g.fillRect(-r*.08,-r*.95,r*.16,r*.95);g.restore()}g.fillStyle=RG(g,-r*.1,-r*.1,0,r*.3,['#f4f6f8','#8a9298','#3a3e42']);g.beginPath();g.arc(0,0,r*.26,0,TAU);g.fill();g.restore()}
function book(g,x,y,w,h,c,r){g.fillStyle=LG(g,x,0,x+w,0,[rgb(c,.7),rgb(c,1.15),rgb(c,.6)]);g.fillRect(x,y-h,w,h);g.fillStyle='rgba(230,190,110,.55)';g.fillRect(x,y-h*.85,w,h*.04);g.fillRect(x,y-h*.2,w,h*.04);if(r()<.4){g.fillStyle='rgba(230,190,110,.45)';g.fillRect(x+w*.3,y-h*.6,w*.4,h*.18)}}
function herbs(g,x,y,len,c,r){g.strokeStyle='#5a4426';g.lineWidth=Math.max(1,len*.03);g.beginPath();g.moveTo(x,y-len*.25);g.lineTo(x,y);g.stroke();for(let k=0;k<14;k++){const a=(r()-.5)*.7,l=len*(.6+r()*.5);g.strokeStyle=rgb(c,.6+r()*.6);g.lineWidth=Math.max(1,len*.025);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(a)*l*.5,y+l*.5,x+Math.sin(a)*l,y+l*Math.cos(a));g.stroke();g.fillStyle=rgb(c,.5+r()*.7);g.beginPath();g.ellipse(x+Math.sin(a)*l,y+l*Math.cos(a),len*.06,len*.1,a,0,TAU);g.fill()}
  g.fillStyle='#b8925a';g.fillRect(x-len*.08,y-len*.02,len*.16,len*.08)}
function candle(g,x,y,h,w){g.fillStyle=LG(g,x-w/2,0,x+w/2,0,['#c8b890','#f2e8cc','#b8a47a']);g.fillRect(x-w/2,y-h,w,h);g.fillStyle='rgba(255,250,230,.8)';g.beginPath();g.ellipse(x,y-h,w/2,w*.18,0,0,TAU);g.fill();g.strokeStyle='#2a1a10';g.lineWidth=Math.max(1,w*.08);g.beginPath();g.moveTo(x,y-h);g.lineTo(x,y-h-w*.3);g.stroke()}
function gem(g,x,y,s,c){const k=hex(c);g.fillStyle=rgb(k,.55);g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.8,y-s*.2);g.lineTo(x,y+s*.9);g.lineTo(x-s*.8,y-s*.2);g.closePath();g.fill();g.fillStyle=rgb(k,1.25);g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.8,y-s*.2);g.lineTo(x,y-s*.05);g.lineTo(x-s*.8,y-s*.2);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.moveTo(x-s*.3,y-s*.65);g.lineTo(x,y-s*.85);g.lineTo(x-s*.05,y-s*.5);g.closePath();g.fill()}
function ring(g,x,y,s,c){g.strokeStyle=LG(g,x-s,y,x+s,y,['#8a6418','#ffe08a','#a87a22']);g.lineWidth=s*.28;g.beginPath();g.ellipse(x,y,s*.75,s*.45,0,0,TAU);g.stroke();gem(g,x,y-s*.55,s*.36,c)}
function pendant(g,x,y,s,c){g.strokeStyle='rgba(230,196,110,.85)';g.lineWidth=Math.max(1,s*.06);g.beginPath();g.moveTo(x-s*.9,y-s*1.6);g.quadraticCurveTo(x,y+s*.1,x+s*.9,y-s*1.6);g.stroke();gem(g,x,y,s*.38,c)}

/* ---------- painted keeper (shown until / unless the 3D model shot is ready) ---------- */
function keeperArt(kind,h){const w=h*.5,c=mk(w,h),g=c.getContext('2d'),cx=w/2;const C={smith:['#5a3a26','#8a5a36','#3a2a20'],potion:['#3e5a36','#6e8a4a','#2a3a22'],skill:['#3a2e5a','#5a4a8a','#d8d0c0'],acc:['#2e4a52','#4a7a82','#3a2418']}[kind]||['#4a3a2a','#7a5a3a','#3a2a1a'];
  g.fillStyle=LG(g,0,0,w,0,[C[0],C[1],C[0]]);g.beginPath();g.moveTo(cx-w*.22,h*.24);g.quadraticCurveTo(cx-w*.38,h*.3,cx-w*.36,h*.6);g.lineTo(cx-w*.42,h);g.lineTo(cx+w*.42,h);g.lineTo(cx+w*.36,h*.6);g.quadraticCurveTo(cx+w*.38,h*.3,cx+w*.22,h*.24);g.closePath();g.fill();
  if(kind=='smith'){g.fillStyle='#4a2e1a';g.fillRect(cx-w*.2,h*.36,w*.4,h*.64)}
  g.fillStyle='#d8a882';g.beginPath();g.ellipse(cx,h*.15,w*.13,h*.085,0,0,TAU);g.fill();g.fillStyle=C[2];g.beginPath();g.ellipse(cx,h*.1,w*.15,h*.06,0,Math.PI,TAU);g.fill();
  if(kind=='skill'){g.fillStyle='#e8e2d6';g.beginPath();g.moveTo(cx-w*.1,h*.18);g.quadraticCurveTo(cx,h*.38,cx+w*.1,h*.18);g.fill()}
  g.fillStyle='#2a1a10';g.fillRect(cx-w*.06,h*.14,w*.03,h*.012);g.fillRect(cx+w*.03,h*.14,w*.03,h*.012);const n=mk(w,h),ng=n.getContext('2d');ng.drawImage(c,0,0);grain(ng,w,h,.3);ng.globalCompositeOperation='destination-in';ng.drawImage(c,0,0);return n}

/* ---------- build the static layers for one shop at one canvas size ---------- */
function build(kind,name,W,H,lq){const K=TH[kind]||TH.potion,G=geo(W,H),{P,u,vx,vy,top,hz,bw,bx0,bx1}=G,r=rng((name||'').length*131+kind.length*7);
  const L0=mk(W,H),g=L0.getContext('2d'),L1=mk(W,H),f=L1.getContext('2d'),S={G,K,em:[],gl:[],sp:[]};
  const ts=Math.round(clamp(H*.9,380,1100));/* texture resolution */
  /* floor */
  let ft;if(K.floor=='stone')ft=texStone(ts,ts,ts/12,K.fl,11,'rgba(20,12,6,.18)');else if(K.floor=='tile')ft=texTile(ts,ts,ts/9,K.fl,K.fl2,13);else ft=texPlank(ts,ts,ts/13,K.fl,12);
  {const fg=ft.getContext('2d');if(kind=='skill'){/* rug */const x0=ts*.16,x1=ts*.84,y0=ts*.18,y1=ts*.7;fg.fillStyle='#4a1a22';fg.fillRect(x0,y0,x1-x0,y1-y0);fg.strokeStyle='#c9a24a';fg.lineWidth=ts*.012;fg.strokeRect(x0+ts*.03,y0+ts*.03,x1-x0-ts*.06,y1-y0-ts*.06);fg.strokeStyle='#2a3a5a';fg.lineWidth=ts*.025;fg.strokeRect(x0+ts*.06,y0+ts*.06,x1-x0-ts*.12,y1-y0-ts*.12);
      fg.save();fg.translate((x0+x1)/2,(y0+y1)/2);for(let k=0;k<8;k++){fg.rotate(TAU/8);fg.fillStyle=k%2?'#c9a24a':'#6a2a32';fg.beginPath();fg.ellipse(0,ts*.08,ts*.025,ts*.07,0,0,TAU);fg.fill()}fg.restore();grain(fg,ts,ts,.25);
      for(let x=x0;x<x1;x+=ts*.012){fg.fillStyle='#d8c8a0';fg.fillRect(x,y0-ts*.02,ts*.004,ts*.02);fg.fillRect(x,y1,ts*.004,ts*.02)}}
    if(kind=='potion'){fg.fillStyle='rgba(60,40,20,.35)';fg.beginPath();fg.ellipse(ts*.82,ts*.28,ts*.16,ts*.12,0,0,TAU);fg.fill()}
    if(kind=='smith'){fg.fillStyle=RG(fg,ts*.85,ts*.12,0,ts*.4,['rgba(10,6,2,.55)','rgba(10,6,2,0)']);fg.fillRect(0,0,ts,ts)}
    /* everything darker towards the walls (dirt and occlusion) */
    fg.fillStyle=LG(fg,0,0,ts,0,['rgba(0,0,0,.45)',[.18,'rgba(0,0,0,0)'],[.82,'rgba(0,0,0,0)'],'rgba(0,0,0,.45)']);fg.fillRect(0,0,ts,ts);fg.fillStyle=LG(fg,0,0,0,ts,['rgba(0,0,0,.5)',[.15,'rgba(0,0,0,0)']]);fg.fillRect(0,0,ts,ts)}
  g.fillStyle='#000';g.fillRect(0,0,W,H);drawFloor(g,G,ft);
  /* ceiling */
  const ct=texPlank(ts,ts/2,ts/10,[70,48,30],14);{const cg=ct.getContext('2d');cg.fillStyle='rgba(0,0,0,.45)';cg.fillRect(0,0,ts,ts/2)}drawCeil(g,G,ct);
  /* side walls: stone base, plaster or panelling above, timber posts, a window on the left */
  const sw=mk(ts,ts*.6),sg=sw.getContext('2d'),sH=sw.height,base=K.floor=='stone'?1:.34;
  sg.drawImage(texStone(ts,sH,sH/9,K.wall,21,kind=='smith'?'rgba(10,6,2,.25)':null),0,0);
  if(base<1){const up=kind=='skill'?texPlank(ts,sH,ts/14,K.up,22):texPlaster(ts,sH,K.up,23);sg.drawImage(up,0,0,ts,sH*(1-base),0,0,ts,sH*(1-base));sg.fillStyle=rgb(K.beam,.8);sg.fillRect(0,sH*(1-base)-sH*.02,ts,sH*.035)}
  for(const px of[.05,.42,.78]){const tw=ts*.035;sg.fillStyle=LG(sg,ts*px,0,ts*px+tw,0,[rgb(K.beam,.6),rgb(K.beam,1.1),rgb(K.beam,.5)]);sg.fillRect(ts*px,0,tw,sH)}
  sg.fillStyle=rgb(K.beam,.7);sg.fillRect(0,0,ts,sH*.05);grain(sg,ts,sH,.3);
  const sw2=mk(ts,sH);sw2.getContext('2d').drawImage(sw,0,0);
  /* left window, between posts (u .14..34, height .42..82) */
  {const wx0=ts*.12,wx1=ts*.38,wy0=sH*.12,wy1=sH*.6;sg.fillStyle=rgb(K.beam,.45);sg.fillRect(wx0-ts*.015,wy0-ts*.015,wx1-wx0+ts*.03,wy1-wy0+ts*.03);sg.fillStyle=LG(sg,0,wy0,0,wy1,[rgb(K.win,1.05),rgb(K.win,.92),rgb([200,190,150],.9)]);sg.fillRect(wx0,wy0,wx1-wx0,wy1-wy0);
    sg.fillStyle='rgba(120,150,90,.35)';sg.beginPath();sg.ellipse((wx0+wx1)/2,wy1,ts*.12,sH*.12,0,Math.PI,TAU);sg.fill();
    sg.fillStyle=rgb(K.beam,.4);sg.fillRect((wx0+wx1)/2-ts*.006,wy0,ts*.012,wy1-wy0);sg.fillRect(wx0,(wy0+wy1)/2-ts*.006,wx1-wx0,ts*.012);sg.fillStyle=rgb(K.beam,.9);sg.fillRect(wx0-ts*.02,wy1,wx1-wx0+ts*.04,sH*.03);S.win=[.12,.38]}
  drawSide(g,G,sw,-1);drawSide(g,G,sw2,1);
  /* back wall */
  const bwTex=mk(bw,hz-top),bg=bwTex.getContext('2d'),bH=bwTex.height,split=K.floor=='stone'?0:bH*.62;
  bg.drawImage(texStone(bw,bH,bH/9,K.wall,31,kind=='smith'?'rgba(10,6,2,.2)':null),0,0);
  if(split){const up=kind=='skill'?texPlank(bw,split,bw/16,K.up,32):texPlaster(bw,split,K.up,33);bg.drawImage(up,0,0);
    if(kind=='acc'){/* stencilled pattern on the painted wall */bg.globalAlpha=.16;bg.fillStyle='#d8c08a';for(let y=bH*.06;y<split-bH*.04;y+=bH*.11)for(let x=((y/(bH*.11))|0)%2*bw*.04;x<bw;x+=bw*.08){bg.beginPath();bg.ellipse(x,y,bw*.008,bH*.03,0,0,TAU);bg.ellipse(x,y,bw*.022,bH*.008,0,0,TAU);bg.fill()}bg.globalAlpha=1}
    bg.fillStyle=LG(bg,0,split-bH*.03,0,split+bH*.01,[rgb(K.beam,1.2),rgb(K.beam,.6)]);bg.fillRect(0,split-bH*.025,bw,bH*.04)}
  for(const px of[0,.5,1]){const tw=bw*.03,x=px*bw-tw*px;bg.fillStyle=LG(bg,x,0,x+tw,0,[rgb(K.beam,.6),rgb(K.beam,1.15),rgb(K.beam,.5)]);bg.fillRect(x,0,tw,bH)}
  bg.fillStyle=LG(bg,0,0,0,bH*.06,[rgb(K.beam,.6),rgb(K.beam,1)]);bg.fillRect(0,0,bw,bH*.05);grain(bg,bw,bH,.3);
  g.drawImage(bwTex,bx0,top);
  /* corner occlusion where walls meet */
  g.fillStyle=LG(g,bx0,0,bx0+bw*.08,0,['rgba(0,0,0,.45)','rgba(0,0,0,0)']);g.fillRect(bx0,top,bw*.08,hz-top);g.fillStyle=LG(g,bx1,0,bx1-bw*.08,0,['rgba(0,0,0,.45)','rgba(0,0,0,0)']);g.fillRect(bx1-bw*.08,top,bw*.08,hz-top);
  g.fillStyle=LG(g,0,hz-H*.05,0,hz,['rgba(0,0,0,0)','rgba(0,0,0,.4)']);g.fillRect(bx0,hz-H*.05,bw,H*.05);g.fillStyle=LG(g,0,top,0,top+H*.06,['rgba(0,0,0,.55)','rgba(0,0,0,0)']);g.fillRect(bx0,top,bw,H*.06);
  /* ---- trade-specific furnishing on the back wall and floor ---- */
  const BX=x=>bx0+(x+1)/2*bw,BY=y=>hz-y*(hz-top);/* back wall coordinates */
  const shelf=(x0,x1,y,d=.07)=>{const a=P(x0,y,1),b=P(x1,y,1),c=P(x1,y,1+d),e=P(x0,y,1+d);poly(g,[a,b,c,e]);g.fillStyle=rgb(K.beam,1.25);g.fill();g.fillStyle=rgb(K.beam,.7);g.fillRect(e[0],e[1],c[0]-e[0],u*.9);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(a[0],a[1],b[0]-a[0],u*.7);
    for(const bx of[x0+.04,x1-.04]){const q=P(bx,y,1+d*.5);g.fillStyle=rgb(K.beam,.5);g.beginPath();g.moveTo(q[0]-u*.4,q[1]);g.lineTo(q[0]+u*.4,q[1]);g.lineTo(q[0],q[1]+u*2.4);g.fill()}return e[1]};
  if(kind=='smith'){
    /* weapon board */
    const wb0=BX(-.86),wb1=BX(.12),wy0=BY(.86),wy1=BY(.3);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(wb0+u*.8,wy0+u*.8,wb1-wb0,wy1-wy0);g.drawImage(texPlank(wb1-wb0,wy1-wy0,(wb1-wb0)/7,[96,64,38],41),wb0,wy0);g.strokeStyle=rgb(K.beam,.6);g.lineWidth=u*.8;g.strokeRect(wb0,wy0,wb1-wb0,wy1-wy0);
    const L=wy1-wy0;for(let k=0;k<5;k++)sword(g,wb0+(wb1-wb0)*(.08+k*.085),wy1-L*.08,L*(.72+r()*.12),(r()-.5)*.08,k%2?'#c4ccd2':'#b8b0a4');
    shield(g,wb0+(wb1-wb0)*.66,wy0+L*.36,L*.22,'#7a2a22','#c9a24a');axe(g,wb0+(wb1-wb0)*.9,wy1-L*.06,L*.8,.12);axe(g,wb0+(wb1-wb0)*.52,wy1-L*.04,L*.55,-.18);
    for(let k=0;k<5;k++){g.fillStyle='#2a2420';g.beginPath();g.arc(wb0+(wb1-wb0)*(.08+k*.085),wy1-L*.84,u*.35,0,TAU);g.fill()}
    /* forge: stone hearth, hood and chimney, glowing mouth */
    const st=texStone(Math.round(bw*.4),Math.round(H*.5),H*.04,[120,104,90],42,'rgba(0,0,0,.15)');
    const hb=box(g,G,.3,.98,0,.33,1,1.2,g.createPattern(st,'repeat'),rgb([150,130,110],.9),rgb([60,50,44]));
    const hoodA=P(.36,.33,1.18),hoodB=P(.92,.33,1.18),hoodC=P(.82,.82,1.05),hoodD=P(.46,.82,1.05);g.save();poly(g,[hoodA,hoodB,hoodC,hoodD]);g.clip();g.fillStyle=g.createPattern(st,'repeat');g.fillRect(0,0,W,H);g.fillStyle=LG(g,0,hoodD[1],0,hoodA[1],['rgba(0,0,0,.6)','rgba(0,0,0,.1)']);g.fillRect(0,0,W,H);g.restore();g.strokeStyle='rgba(255,200,140,.25)';g.lineWidth=u*.5;g.beginPath();g.moveTo(...hoodD);g.lineTo(...hoodA);g.lineTo(...hoodB);g.lineTo(...hoodC);g.stroke();g.fillStyle=LG(g,0,hoodA[1]-u*1.5,0,hoodA[1]+u,['#4a3a30','#1a120c']);g.fillRect(hoodA[0]-u,hoodA[1]-u*1.2,hoodB[0]-hoodA[0]+2*u,u*2.2);
    const ch0=P(.52,.82,1.03),ch1=P(.76,1,1.03);g.fillStyle=g.createPattern(st,'repeat');g.fillRect(ch0[0],0,ch1[0]-ch0[0],ch0[1]);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(ch0[0],0,ch1[0]-ch0[0],ch0[1]);
    const m0=P(.44,.04,1.2),m1=P(.84,.24,1.2);const mx=(m0[0]+m1[0])/2;g.fillStyle='#120804';g.beginPath();g.moveTo(m0[0],m0[1]);g.lineTo(m0[0],m1[1]+(m0[1]-m1[1])*.4);g.quadraticCurveTo(mx,m1[1]-(m0[1]-m1[1])*.15,m1[0],m1[1]+(m0[1]-m1[1])*.4);g.lineTo(m1[0],m0[1]);g.closePath();g.fill();
    g.fillStyle=RG(g,mx,m0[1],0,(m1[0]-m0[0])*.5,['#ff9a3a','#b83a0a','#3a0e04']);g.fillRect(m0[0],m0[1]-(m0[1]-m1[1])*.3,m1[0]-m0[0],(m0[1]-m1[1])*.3);for(let k=0;k<70;k++){const x=lerp(m0[0],m1[0],.04+r()*.92),y=m0[1]-r()*(m0[1]-m1[1])*.28;g.fillStyle=r()<.35?'rgba(40,12,4,.8)':`rgb(255,${120+r()*110|0},${30+r()*60|0})`;g.beginPath();g.arc(x,y,u*(.25+r()*.45),0,TAU);g.fill()}
    S.fire={x:mx,y:m0[1]-(m0[1]-m1[1])*.3,w:m1[0]-m0[0],h:m0[1]-m1[1],col:[255,130,40],mouth:[m0[0],m1[1],m1[0],m0[1]]};S.em.push({k:'spark',x:mx,y:m0[1]-(m0[1]-m1[1])*.4,w:(m1[0]-m0[0])*.6});
    /* anvil on a stump in front of the forge */
    const an=P(.58,0,1.62),as=u*7.4;g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(an[0],an[1],as*1.3,as*.32,0,0,TAU);g.fill();g.fillStyle=LG(g,an[0]-as*.6,0,an[0]+as*.6,0,['#3a2414','#6a4426','#2a180c']);g.fillRect(an[0]-as*.55,an[1]-as*1.1,as*1.1,as*1.1);g.fillStyle='#7a5a3a';g.beginPath();g.ellipse(an[0],an[1]-as*1.1,as*.55,as*.16,0,0,TAU);g.fill();
    const ay=an[1]-as*1.15;g.fillStyle=LG(g,0,ay-as*.9,0,ay,['#7a8288','#3a3e42','#1e2022']);g.beginPath();g.moveTo(an[0]-as*.35,ay);g.lineTo(an[0]+as*.35,ay);g.lineTo(an[0]+as*.25,ay-as*.45);g.lineTo(an[0]+as*1.05,ay-as*.55);g.lineTo(an[0]+as*.9,ay-as*.85);g.lineTo(an[0]-as*.75,ay-as*.85);g.quadraticCurveTo(an[0]-as*1.5,ay-as*.82,an[0]-as*1.6,ay-as*.62);g.quadraticCurveTo(an[0]-as*.9,ay-as*.6,an[0]-as*.3,ay-as*.45);g.closePath();g.fill();
    g.fillStyle='rgba(255,230,200,.35)';g.fillRect(an[0]-as*.75,ay-as*.86,as*1.6,as*.06);S.gl.push({x:an[0],y:ay-as*.8,r:as*1.2});
    /* quench barrel */
    const bb=P(-.86,0,1.5),bs=u*6;g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(bb[0],bb[1],bs*1.1,bs*.3,0,0,TAU);g.fill();g.fillStyle=LG(g,bb[0]-bs,0,bb[0]+bs,0,['#3a2412','#7a5030','#3a2412']);rrect(g,bb[0]-bs,bb[1]-bs*1.9,bs*2,bs*1.9,bs*.2);g.fill();g.fillStyle='#2a2a2a';for(const yy of[.25,1.6])g.fillRect(bb[0]-bs,bb[1]-bs*yy-bs*.08,bs*2,bs*.14);
    g.fillStyle='#1a2a32';g.beginPath();g.ellipse(bb[0],bb[1]-bs*1.9,bs*.92,bs*.26,0,0,TAU);g.fill();sword(g,bb[0]-bs*.3,bb[1]-bs*1.85,bs*1.6,-.25);sword(g,bb[0]+bs*.35,bb[1]-bs*1.85,bs*1.3,.2,'#a4acb2');
    S.keeperX=-.22}
  else if(kind=='potion'){
    for(const[y,x0,x1]of[[.78,-.9,.2],[.56,-.9,.2],[.34,-.9,.2]]){const sy=shelf(x0,x1,y);let x=BX(x0)+u*2;while(x<BX(x1)-u*2){const s=u*(1.6+r()*1.4),sh=r()*3|0;bottle(g,x+s*.5,BY(y)+u*.1+(sy-BY(y))*.4,s,['#c83a3a','#3a6ad0','#3aa85a','#d0a030','#9a40c0','#3ab0b0','#e07a30'][r()*7|0],sh,r);x+=s*(sh==2?1.05:.85)+u*.4}}
    /* drying rack on the right wall section with bundles */
    for(let k=0;k<5;k++)herbs(g,BX(.42+k*.12),BY(.9),u*(6+r()*3),[[120,150,60],[170,150,70],[140,90,150],[100,130,70]][k%4],r);g.fillStyle=rgb(K.beam);g.fillRect(BX(.36),BY(.9)-u*.6,BX(.98)-BX(.36),u*1.2);
    /* cauldron over embers */
    const cb=P(.62,0,1.42),cs=u*8.5;g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(cb[0],cb[1],cs*1.4,cs*.35,0,0,TAU);g.fill();
    for(let k=0;k<3;k++){g.strokeStyle='#2a2420';g.lineWidth=u*.8;g.beginPath();g.moveTo(cb[0]+(k-1)*cs*.8,cb[1]);g.lineTo(cb[0]+(k-1)*cs*.3,cb[1]-cs*1.1);g.stroke()}
    for(let k=0;k<10;k++){g.fillStyle=`rgb(${200+r()*55|0},${70+r()*90|0},20)`;g.beginPath();g.arc(cb[0]+(r()-.5)*cs*.9,cb[1]-r()*cs*.15,u*.6,0,TAU);g.fill()}
    const cy=cb[1]-cs*.35;g.fillStyle=RG(g,cb[0]-cs*.35,cy-cs*.6,0,cs*1.3,['#4a4640','#1e1c1a','#0a0908']);g.beginPath();g.ellipse(cb[0],cy-cs*.55,cs*1.05,cs*.85,0,0,TAU);g.fill();g.fillStyle='#262420';g.beginPath();g.ellipse(cb[0],cy-cs*1.2,cs*1.02,cs*.26,0,0,TAU);g.fill();
    g.fillStyle=RG(g,cb[0],cy-cs*1.2,0,cs,['#c8ff9a','#5ac85a','#2a6a2a']);g.beginPath();g.ellipse(cb[0],cy-cs*1.18,cs*.88,cs*.2,0,0,TAU);g.fill();S.fire={x:cb[0],y:cy-cs*1.2,w:cs*1.6,h:cs*.4,col:[150,255,140]};S.em.push({k:'bubble',x:cb[0],y:cy-cs*1.18,w:cs*.8,h:cs*.18},{k:'steam',x:cb[0],y:cy-cs*1.25,w:cs*.7});
    /* sacks and a potted plant on the left */
    const sk=P(-.82,0,1.5),ss=u*5.5;for(const[dx,c]of[[0,'#a88a5a'],[ss*1.3,'#8a7048']]){g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(sk[0]+dx,sk[1],ss,ss*.25,0,0,TAU);g.fill();g.fillStyle=LG(g,sk[0]+dx-ss,0,sk[0]+dx+ss,0,[rgb(hex(c),.7),c,rgb(hex(c),.6)]);g.beginPath();g.moveTo(sk[0]+dx-ss*.9,sk[1]);g.quadraticCurveTo(sk[0]+dx-ss*1.05,sk[1]-ss*1.4,sk[0]+dx-ss*.4,sk[1]-ss*1.7);g.lineTo(sk[0]+dx+ss*.4,sk[1]-ss*1.7);g.quadraticCurveTo(sk[0]+dx+ss*1.05,sk[1]-ss*1.4,sk[0]+dx+ss*.9,sk[1]);g.closePath();g.fill();
      g.fillStyle=['#c84a3a','#e0c040','#6aa04a'][dx?1:0];for(let k=0;k<6;k++){g.beginPath();g.arc(sk[0]+dx+(r()-.5)*ss*.7,sk[1]-ss*1.72,ss*.16,0,TAU);g.fill()}}
    S.keeperX=-.26}
  else if(kind=='skill'){
    /* bookcases */
    for(const[x0,x1]of[[-.95,-.42],[-.34,.18]]){const a=P(x0,.95,1),b=P(x1,0,1);g.fillStyle=rgb(K.beam,.55);g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);g.fillStyle='#0e0806';g.fillRect(a[0]+u,a[1]+u,b[0]-a[0]-2*u,b[1]-a[1]-2*u);
      for(let k=0;k<5;k++){const y1=lerp(a[1],b[1],(k+1)/5.2),y0=lerp(a[1],b[1],k/5.2);let x=a[0]+u*1.3;while(x<b[0]-u*2.2){const bw2=u*(.9+r()*1.1),bh2=(y1-y0)*(.62+r()*.3);if(r()<.08){g.fillStyle=rgb([120,90,60],.8);g.fillRect(x,y1-u*1.4,u*5,u*1.4);x+=u*5.3;continue}book(g,x,y1-u*.6,Math.min(bw2,b[0]-u*1.3-x),bh2,[[110,40,40],[40,70,110],[70,60,110],[60,90,60],[120,100,50],[90,50,80]][r()*6|0],r);x+=bw2+u*.1}
        g.fillStyle=LG(g,0,y1-u*.6,0,y1+u*.6,[rgb(K.beam,1.3),rgb(K.beam,.6)]);g.fillRect(a[0],y1-u*.6,b[0]-a[0],u*1.2)}
      g.fillStyle=LG(g,a[0],0,b[0],0,['rgba(0,0,0,.35)','rgba(0,0,0,0)',[.85,'rgba(0,0,0,0)'],'rgba(0,0,0,.35)']);g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
    /* star chart with rings on the right wall */
    const sc=[BX(.62),BY(.66)],sr=(hz-top)*.2;g.fillStyle='#1a1830';g.beginPath();g.arc(sc[0],sc[1],sr,0,TAU);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=u*.7;g.stroke();g.lineWidth=u*.3;for(const k of[.7,.45]){g.beginPath();g.arc(sc[0],sc[1],sr*k,0,TAU);g.stroke()}
    for(let k=0;k<12;k++){const a=k/12*TAU;g.beginPath();g.moveTo(sc[0]+Math.cos(a)*sr*.85,sc[1]+Math.sin(a)*sr*.85);g.lineTo(sc[0]+Math.cos(a)*sr,sc[1]+Math.sin(a)*sr);g.stroke()}
    g.fillStyle='#e8e0ff';for(let k=0;k<26;k++){const a=r()*TAU,d=r()*sr*.82;g.beginPath();g.arc(sc[0]+Math.cos(a)*d,sc[1]+Math.sin(a)*d,u*(.15+r()*.3),0,TAU);g.fill()}S.gl.push({x:sc[0],y:sc[1],r:sr*1.2,c:[150,140,255]});
    /* pedestal with the crystal ball */
    const pb=P(.62,0,1.42),ps=u*4;g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(pb[0],pb[1],ps*1.6,ps*.4,0,0,TAU);g.fill();g.fillStyle=LG(g,pb[0]-ps,0,pb[0]+ps,0,['#3a3440','#7a7488','#2a2430']);g.fillRect(pb[0]-ps*.55,pb[1]-ps*4.6,ps*1.1,ps*4.6);g.fillRect(pb[0]-ps*1.1,pb[1]-ps*.7,ps*2.2,ps*.7);g.fillRect(pb[0]-ps*1,pb[1]-ps*5,ps*2,ps*.5);
    S.orb={x:pb[0],y:pb[1]-ps*6.9,r:ps*1.95};S.em.push({k:'rune',x:pb[0],y:pb[1]-ps*6.9,w:ps*5});
    S.keeperX=-.12}
  else{/* jeweller */
    for(const[x0,x1]of[[-.92,-.4],[-.22,.3]]){const a=P(x0,.86,1),b=P(x1,.08,1);g.fillStyle=LG(g,a[0],0,b[0],0,['#3a2416','#6a4426','#3a2416']);g.fillRect(a[0]-u,a[1]-u,b[0]-a[0]+2*u,b[1]-a[1]+2*u);g.fillStyle='#2a0e18';g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);blotch(g,W,H,0,1);
      for(let k=0;k<3;k++){const y=lerp(a[1],b[1],(k+.75)/3);g.fillStyle='#6a4426';g.fillRect(a[0],y,b[0]-a[0],u*.8);const n=4;for(let i=0;i<n;i++){const x=lerp(a[0],b[0],(i+.5)/n),c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a','#c07aff'][r()*5|0];if(k==0)pendant(g,x,y-u*3,u*2.6,c);else ring(g,x,y-u*1.2,u*1.6,c);S.sp.push({x,y:y-(k==0?u*3:u*2.2),c})}}
      g.fillStyle='rgba(200,240,255,.1)';g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);g.strokeStyle='rgba(220,250,255,.35)';g.lineWidth=u*.3;g.beginPath();g.moveTo(a[0]+(b[0]-a[0])*.1,a[1]+u*2);g.lineTo(a[0]+(b[0]-a[0])*.35,a[1]+u*2+(b[1]-a[1])*.4);g.stroke()}
    /* gilded mirror */
    const mc=[BX(.68),BY(.58)],mw=(hz-top)*.17,mh=(hz-top)*.26;g.fillStyle=LG(g,mc[0]-mw,0,mc[0]+mw,0,['#8a6418','#f0d07a','#8a6418']);g.beginPath();g.ellipse(mc[0],mc[1],mw*1.12,mh*1.08,0,0,TAU);g.fill();g.fillStyle=LG(g,mc[0]-mw,mc[1]-mh,mc[0]+mw,mc[1]+mh,['#a8b8c0','#4a5a64','#2a343a']);g.beginPath();g.ellipse(mc[0],mc[1],mw,mh,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.ellipse(mc[0]-mw*.35,mc[1]-mh*.3,mw*.18,mh*.5,.4,0,TAU);g.fill();
    /* glass case on the floor */
    const cs0=P(.4,0,1.38),cs1=P(.95,.3,1.38);const cbx=box(g,G,.4,.95,0,.18,1.22,1.38,LG(g,0,cs0[1]-u*5,0,cs0[1],['#5a3a22','#3a2414']),'#2a0e18','#3a2414');
    const gt=P(.4,.18,1.38),gb=P(.95,.32,1.38);for(let i=0;i<5;i++){const x=lerp(gt[0],gb[0],(i+.5)/5),c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a','#c07aff'][i];gem(g,x,gt[1]-u*1.2,u*1.3,c);S.sp.push({x,y:gt[1]-u*1.4,c})}
    g.fillStyle='rgba(200,240,255,.12)';g.fillRect(gt[0],gb[1],gb[0]-gt[0],gt[1]-gb[1]);g.strokeStyle='rgba(230,250,255,.45)';g.lineWidth=u*.25;g.strokeRect(gt[0],gb[1],gb[0]-gt[0],gt[1]-gb[1]);
    S.keeperX=-.1}
  /* ---- light: warm room light, soot/shade at the top, sun patch from the window on the floor ---- */
  const lc=K.lamp;
  g.save();g.globalCompositeOperation='multiply';g.fillStyle=LG(g,0,0,0,H,[rgb(K.amb,2.2),rgb([200,190,180]),rgb([235,225,215])]);g.fillRect(0,0,W,H);g.restore();
  /* window shaft geometry, in room space: window on the left wall (x=-1) between depth t .. and height .5..86 */
  {const tmaxL=vx/(vx-bx0),zA=1-S.win[0]*(1-1/tmaxL),zB=1-S.win[1]*(1-1/tmaxL);/* z=1/t of window edges */
    const wy1=1-.12,wy0=1-.6;/* window spans v .12..6 of the side texture; height is 1-v */
const L=[.95,-1,-.42];/* light direction: +x, down, towards the camera (z shrinks) */
    const hit=(x,y,z)=>{const s=y/(-L[1]);return[x+L[0]*s,0,z+L[2]*s]};const to=(x,y,z)=>P(x,y,1/z);
    const wq=[[-1,wy1,zA],[-1,wy1,zB],[-1,wy0,zB],[-1,wy0,zA]],fq=wq.map(p=>hit(...p));
    S.shaft={w:wq.map(p=>to(...p)),f:fq.map(p=>to(...p))};
    /* sun patch with the window's cross bars */
    g.save();g.globalCompositeOperation='screen';const f2=S.shaft.f;poly(g,f2);g.fillStyle=rgb(K.win,.38);g.fill();
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];g.strokeStyle='rgba(0,0,0,.9)';g.globalCompositeOperation='multiply';g.strokeStyle=rgb(K.amb,3);g.lineWidth=u*.9;g.beginPath();const m1=mid(f2[0],f2[1]),m2=mid(f2[3],f2[2]),m3=mid(f2[0],f2[3]),m4=mid(f2[1],f2[2]);g.moveTo(...m1);g.lineTo(...m2);g.moveTo(...m3);g.lineTo(...m4);g.stroke();g.restore()}
  /* local light pools from the trade's centrepiece and the hanging lamp */
  g.save();g.globalCompositeOperation='screen';
  if(S.fire){g.fillStyle=RG(g,S.fire.x,S.fire.y,0,H*.55,[rgb(S.fire.col,1,.5),rgb(S.fire.col,.6,.18),rgb(S.fire.col,.3,0)]);g.fillRect(0,0,W,H)}
  if(S.orb){g.fillStyle=RG(g,S.orb.x,S.orb.y,0,H*.5,['rgba(170,140,255,.45)','rgba(120,90,220,.12)','rgba(80,60,200,0)']);g.fillRect(0,0,W,H)}
  for(const q of S.gl){g.fillStyle=RG(g,q.x,q.y,0,q.r,[rgb(q.c||lc,1,.22),rgb(q.c||lc,1,0)]);g.fillRect(q.x-q.r,q.y-q.r,q.r*2,q.r*2)}
  const lamp=P(-.5,.74,1.5);S.lamp=lamp;g.fillStyle=RG(g,lamp[0],lamp[1],0,H*.7,[rgb(lc,1,.42),rgb(lc,.7,.12),rgb(lc,.5,0)]);g.fillRect(0,0,W,H);g.restore();
  grain(g,W,H,.12);
  /* ---------- front layer: counter, things on it, hanging lamp and foreground beam ---------- */
  const kx=S.keeperX;const cx0=kx-.44,cx1=kx+.44,t0=1.66,t1=1.86,ch=.25;
  const ctex=texPlank(Math.round(bw*1.4),Math.round(H*.4),bw*.1,kind=='acc'?[110,60,40]:kind=='skill'?[90,56,36]:[124,84,50],51);
  const ctg=ctex.getContext('2d');ctg.save();ctg.translate(ctex.width/2,ctex.height/2);ctg.rotate(Math.PI/2);ctg.translate(-ctex.height/2,-ctex.width/2);ctg.restore();
  const fa=P(cx0,ch,t1),fb=P(cx1,0,t1),ta=P(cx0,ch,t0),tb=P(cx1,ch,t0);
  f.fillStyle='rgba(0,0,0,.5)';f.beginPath();f.ellipse((fa[0]+fb[0])/2,fb[1],(fb[0]-fa[0])*.56,u*3,0,0,TAU);f.fill();
  /* top */
  poly(f,[ta,tb,[fb[0],fa[1]],fa]);f.fillStyle=f.createPattern(ctex,'repeat');f.fill();f.fillStyle=LG(f,0,ta[1],0,fa[1],['rgba(0,0,0,.25)','rgba(255,220,170,.12)']);f.fill();
  /* front panels */
  f.fillStyle=f.createPattern(texPlank(Math.round(bw*.3),Math.round(H*.4),bw*.04,kind=='acc'?[90,50,34]:[104,68,40],52),'repeat');f.fillRect(fa[0]+u,fa[1]+u*1.2,fb[0]-fa[0]-2*u,fb[1]-fa[1]-u*1.2);
  f.fillStyle=LG(f,0,fa[1],0,fa[1]+u*1.8,['#c89a64','#6a4426']);f.fillRect(fa[0]-u*.6,fa[1]-u*.2,fb[0]-fa[0]+u*1.2,u*1.8);
  const np=4;for(let k=0;k<=np;k++){const x=lerp(fa[0],fb[0],k/np);f.fillStyle=LG(f,x-u,0,x+u,0,['#3a2210','#7a5030','#2a180a']);f.fillRect(x-u*.9,fa[1]+u*1.5,u*1.8,fb[1]-fa[1]-u*1.5)}
  for(let k=0;k<np;k++){const x0=lerp(fa[0],fb[0],k/np)+u*2,x1=lerp(fa[0],fb[0],(k+1)/np)-u*2,y0=fa[1]+u*4,y1=fb[1]-u*2.5;f.strokeStyle='rgba(0,0,0,.4)';f.lineWidth=u*.5;f.strokeRect(x0,y0,x1-x0,y1-y0);f.strokeStyle='rgba(255,220,170,.12)';f.strokeRect(x0+u*.5,y0+u*.5,x1-x0-u,y1-y0-u)}
  f.fillStyle=LG(f,0,fa[1],0,fb[1],['rgba(0,0,0,.05)','rgba(0,0,0,.45)']);f.fillRect(fa[0],fa[1]+u*1.6,fb[0]-fa[0],fb[1]-fa[1]);
  if(kind=='smith'){/* metal corner brackets */f.fillStyle='#2a2a2c';for(const x of[fa[0],fb[0]-u*3])f.fillRect(x,fa[1]+u*1.6,u*3,u*6)}
  if(kind=='acc'){f.fillStyle='#2a0e18';f.fillRect(lerp(fa[0],fb[0],.15),fa[1]+u*1.6,(fb[0]-fa[0])*.7,u*1.1)}
  S.counter={x0:fa[0],x1:fb[0],y:fa[1],ty:ta[1]};
  /* things on the counter */
  const cy=lerp(ta[1],fa[1],.55),at=t=>lerp(fa[0],fb[0],t);
  {/* coin stack */const x=at(.84);for(let k=0;k<4;k++){f.fillStyle='#8a5a0e';f.beginPath();f.ellipse(x,cy-k*u*.7+u*.3,u*1.7,u*.6,0,0,TAU);f.fill();f.fillStyle=LG(f,x-u*1.7,0,x+u*1.7,0,['#c99a2a','#ffe48a','#b8861a']);f.beginPath();f.ellipse(x,cy-k*u*.7,u*1.7,u*.6,0,0,TAU);f.fill()}
    f.fillStyle='#ffe48a';f.beginPath();f.ellipse(at(.9),cy+u*.8,u*1.2,u*.45,.2,0,TAU);f.fill();S.sp.push({x,y:cy-u*2.5,c:'#ffe48a',soft:1})}
  if(kind=='smith'){/* helmet and a hammer */const x=at(.18),hs=u*4;f.fillStyle=RG(f,x-hs*.3,cy-hs*.9,0,hs*1.3,['#e6ecef','#8a949c','#3a3e42']);f.beginPath();f.ellipse(x,cy-hs*.35,hs*.95,hs*.95,0,Math.PI,TAU);f.lineTo(x+hs*.95,cy);f.lineTo(x-hs*.95,cy);f.fill();f.fillStyle='#2a2e32';f.fillRect(x-hs*.95,cy-hs*.42,hs*1.9,hs*.18);f.fillRect(x-hs*.08,cy-hs*.42,hs*.16,hs*.42);
    f.save();f.translate(at(.55),cy);f.rotate(-.15);f.fillStyle='#5a3a22';f.fillRect(-u*5,-u*.4,u*10,u*.8);f.fillStyle=LG(f,0,-u*1.6,0,u*1.6,['#9aa2a8','#4a5056']);f.fillRect(u*3.4,-u*1.5,u*2.4,u*3);f.restore();S.em.push({k:'ember',x:(fa[0]+fb[0])/2,y:fa[1],w:fb[0]-fa[0]})}
  else if(kind=='potion'){/* mortar, open herb book, two bottles */const x=at(.2),ms=u*2.6;f.fillStyle=LG(f,x-ms,0,x+ms,0,['#6a6460','#a8a29a','#5a5450']);f.beginPath();f.moveTo(x-ms,cy-ms*.9);f.quadraticCurveTo(x-ms,cy,x,cy);f.quadraticCurveTo(x+ms,cy,x+ms,cy-ms*.9);f.closePath();f.fill();f.fillStyle='#3a5a2a';f.beginPath();f.ellipse(x,cy-ms*.9,ms*.9,ms*.25,0,0,TAU);f.fill();f.fillStyle='#8a7a60';f.save();f.translate(x+ms*.3,cy-ms);f.rotate(.5);f.fillRect(-ms*.18,-ms*1.4,ms*.36,ms*1.6);f.restore();
    const bx=at(.5),bwd=u*7,bh=u*2;f.fillStyle='#5a2a1a';f.fillRect(bx-bwd*.52,cy-bh*.2,bwd*1.04,bh*.4);f.fillStyle='#efe4c8';f.beginPath();f.moveTo(bx-bwd*.5,cy-bh*.2);f.quadraticCurveTo(bx-bwd*.25,cy-bh*.9,bx,cy-bh*.4);f.quadraticCurveTo(bx+bwd*.25,cy-bh*.9,bx+bwd*.5,cy-bh*.2);f.lineTo(bx,cy+bh*.05);f.closePath();f.fill();f.strokeStyle='rgba(60,40,20,.5)';f.lineWidth=1;for(let k=0;k<4;k++){f.beginPath();f.moveTo(bx-bwd*.42,cy-bh*.45+k*u*.35);f.lineTo(bx-bwd*.1,cy-bh*.45+k*u*.35);f.moveTo(bx+bwd*.1,cy-bh*.45+k*u*.35);f.lineTo(bx+bwd*.42,cy-bh*.45+k*u*.35);f.stroke()}
    bottle(f,at(.68),cy,u*2.4,'#c83a3a',0,r);bottle(f,at(.74),cy+u*.4,u*2,'#3a6ad0',1,r)}
  else if(kind=='skill'){/* candles, scroll, skull-less tidy desk: an inkpot and quill */const cxs=[.12,.17,.22];cxs.forEach((t,i)=>{candle(f,at(t),cy+u*.4*i,u*(4.5-i*1.2),u*1.1);S.em.push({k:'flame',x:at(t),y:cy+u*.4*i-u*(4.5-i*1.2)-u*.4,s:u*1.1})});
    const sx=at(.5);f.fillStyle='#e6d8b0';f.fillRect(sx-u*5,cy-u*.9,u*10,u*1.8);f.fillStyle='#c8b888';for(const e of[-1,1]){f.beginPath();f.ellipse(sx+e*u*5,cy,u*.9,u*1.1,0,0,TAU);f.fill()}f.strokeStyle='rgba(60,30,60,.5)';f.lineWidth=1;for(let k=0;k<3;k++){f.beginPath();f.moveTo(sx-u*4,cy-u*.4+k*u*.4);f.lineTo(sx+u*(2-k),cy-u*.4+k*u*.4);f.stroke()}
    const ix=at(.68);f.fillStyle='#1a1a2a';f.beginPath();f.ellipse(ix,cy-u*.6,u*1.2,u*1,0,0,TAU);f.fill();f.strokeStyle='#e8e0d0';f.lineWidth=u*.35;f.beginPath();f.moveTo(ix,cy-u*1.4);f.quadraticCurveTo(ix+u*1.5,cy-u*4,ix+u*3.2,cy-u*6.5);f.stroke()}
  else{/* velvet tray of rings and a loupe lamp */const x=at(.3),tw=u*9;f.fillStyle='#3a1420';rrect(f,x-tw/2,cy-u*1.2,tw,u*2.4,u*.6);f.fill();f.strokeStyle='#c9a24a';f.lineWidth=u*.3;f.stroke();for(let k=0;k<4;k++){const c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a'][k],xx=x-tw*.36+k*tw*.24;ring(f,xx,cy,u*1.2,c);S.sp.push({x:xx,y:cy-u*.8,c})}
    const lx=at(.62);f.strokeStyle='#8a6418';f.lineWidth=u*.6;f.beginPath();f.moveTo(lx,cy);f.lineTo(lx-u,cy-u*5);f.lineTo(lx+u*2,cy-u*7);f.stroke();f.fillStyle='#c9a24a';f.beginPath();f.ellipse(lx+u*2.4,cy-u*7,u*1.8,u*.9,.3,0,TAU);f.fill();S.gl.push({x:lx+u*2.6,y:cy-u*6,r:u*8,c:[255,236,190]})}
  /* foreground beam across the top, with what hangs from it */
  const fbY=H*.035,fbH=H*.05;f.fillStyle=LG(f,0,0,0,fbY+fbH,[rgb(K.beam,.4),rgb(K.beam,.9),rgb(K.beam,.45)]);f.fillRect(0,0,W,fbY+fbH);f.fillStyle=f.createPattern(texPlank(Math.round(W*.6),Math.round(fbH*3),fbH*.9,K.beam,61),'repeat');f.globalAlpha=.5;f.fillRect(0,0,W,fbY+fbH);f.globalAlpha=1;
  f.fillStyle=LG(f,0,fbY+fbH,0,fbY+fbH+u*3,['rgba(0,0,0,.55)','rgba(0,0,0,0)']);f.fillRect(0,fbY+fbH,W,u*3);
  if(kind=='potion')for(let k=0;k<7;k++){const x=W*(.06+k*.14+r()*.04);if(Math.abs(x-W/2)<W*.12)continue;herbs(f,x,fbY+fbH,u*(7+r()*4),[[120,150,60],[170,150,70],[140,90,150],[100,130,70]][k%4],r)}
  if(kind=='smith')for(const x of[.1,.9]){f.strokeStyle='#2a2624';f.lineWidth=u*.5;for(let k=0;k<8;k++){f.beginPath();f.ellipse(W*x,fbY+fbH+k*u*1.3,u*.5,u*.8,0,0,TAU);f.stroke()}f.fillStyle='#3a3634';f.beginPath();f.arc(W*x,fbY+fbH+u*12,u*1.6,0,TAU);f.fill()}
  /* hanging lantern (or chandelier for the jeweller) */
  {const[lx,ly]=lamp;f.strokeStyle='#1a120a';f.lineWidth=Math.max(1,u*.35);f.beginPath();f.moveTo(lx,fbY+fbH*.5);f.lineTo(lx,ly-u*3);f.stroke();
    if(kind=='acc'){f.strokeStyle='#c9a24a';f.lineWidth=u*.5;f.beginPath();f.ellipse(lx,ly,u*7,u*1.6,0,0,TAU);f.stroke();for(let k=0;k<6;k++){const a=k/6*TAU,x=lx+Math.cos(a)*u*7,y=ly+Math.sin(a)*u*1.6;candle(f,x,y,u*2,u*.7);S.em.push({k:'flame',x,y:y-u*2.4,s:u*.8})}for(let k=0;k<5;k++){f.strokeStyle='rgba(220,240,255,.6)';f.lineWidth=u*.2;f.beginPath();f.moveTo(lx-u*4+k*u*2,ly+u);f.lineTo(lx-u*4+k*u*2,ly+u*3.5);f.stroke()}}
    else{f.fillStyle='#2a1c10';f.beginPath();f.moveTo(lx-u*2,ly-u*2.6);f.lineTo(lx+u*2,ly-u*2.6);f.lineTo(lx+u*1.6,ly+u*2.8);f.lineTo(lx-u*1.6,ly+u*2.8);f.closePath();f.fill();f.fillStyle=RG(f,lx,ly,0,u*2,['#fff4c8',rgb(lc),rgb(lc,.6)]);f.fillRect(lx-u*1.3,ly-u*2,u*2.6,u*4.4);f.fillStyle='#2a1c10';f.fillRect(lx-u*.25,ly-u*2,u*.5,u*4.4);f.fillRect(lx-u*2.4,ly-u*3.4,u*4.8,u*.9);S.em.push({k:'lampf',x:lx,y:ly})}}
  /* vignette / grade, drawn on top of everything each frame */
  const VG=mk(W,H),vg=VG.getContext('2d');vg.fillStyle=RG(vg,W/2,H*.46,Math.min(W,H)*.32,Math.hypot(W,H)*.62,['rgba(0,0,0,0)','rgba(0,0,0,.25)','rgba(0,0,0,.78)']);vg.fillRect(0,0,W,H);vg.fillStyle=LG(vg,0,H*.72,0,H,['rgba(0,0,0,0)','rgba(0,0,0,.5)']);vg.fillRect(0,H*.72,W,H*.28);
  /* light shaft volume (drawn over the keeper too) */
  const SH=mk(W,H),shg=SH.getContext('2d');{const w=S.shaft.w,fq=S.shaft.f;/* window -> floor */
    const SB=mk(W/6,H/6),sbg=SB.getContext('2d');sbg.scale(1/6,1/6);sbg.save();poly(sbg,[w[0],w[1],fq[1],fq[2],fq[3],w[3]]);sbg.fillStyle=LG(sbg,(w[0][0]+w[2][0])/2,(w[0][1]+w[2][1])/2,(fq[0][0]+fq[2][0])/2,(fq[0][1]+fq[2][1])/2,[rgb(K.win,1,.3),rgb(K.win,1,.13),rgb(K.win,1,.05)]);sbg.fill();sbg.restore();
    const SB2=mk(W/24,H/24);SB2.getContext('2d').drawImage(SB,0,0,SB2.width,SB2.height);shg.imageSmoothingQuality='high';shg.drawImage(SB2,0,0,W,H);shg.globalAlpha=.7;shg.drawImage(SB,0,0,W,H);shg.globalAlpha=1;
    shg.save();poly(shg,[w[0],w[1],fq[1],fq[2],fq[3],w[3]]);shg.clip();const cw=[(w[0][0]+w[2][0])/2,(w[0][1]+w[2][1])/2],cf=[(fq[0][0]+fq[2][0])/2,(fq[0][1]+fq[2][1])/2];
    
    /* streaks along the beam */const rr=rng(5);for(let k=0;k<14;k++){const t=rr(),a=[lerp(w[0][0],w[2][0],t),lerp(w[0][1],w[2][1],t)],b=[lerp(fq[0][0],fq[2][0],t),lerp(fq[0][1],fq[2][1],t)];shg.strokeStyle=rgb(K.win,1,.025+rr()*.04);shg.lineWidth=u*(1.5+rr()*3.5);shg.beginPath();shg.moveTo(...a);shg.lineTo(...b);shg.stroke()}shg.restore();
    S.shaftAxis=[[(w[0][0]+w[2][0])/2,(w[0][1]+w[2][1])/2],[(fq[0][0]+fq[2][0])/2,(fq[0][1]+fq[2][1])/2]];S.shaftW=Math.hypot(w[0][0]-w[2][0],w[0][1]-w[2][1])*.5}
  S.L0=L0;S.L1=L1;S.VG=VG;S.SH=SH;S.kfoot=P(kx,0,1.55);S.kh=(P(kx,0,1.55)[1]-P(kx,.7,1.55)[1]);S.lq=lq;return S}

/* ---------- runtime ---------- */
const st={on:false,cv:null,g:null,S:null,kind:'',name:'',fig:null,figT:0,figLit:null,parts:[],t:0,last:0,raf:0,cam:0,mode:'idle',p:0,ptr:[0,0],pt:[0,0],lq:0,say:null,sayT:'',sayI:0,ui:null};
let iris=null;
function css(){if(document.getElementById('shopinCss'))return;const s=document.createElement('style');s.id='shopinCss';s.textContent='#shopIris{position:fixed;inset:0;z-index:30;pointer-events:none}#intOv .intUI.shIn{opacity:0;transform:translate(-50%,14px)}#intOv .intUI.shOn{opacity:1;transform:translate(-50%,0);transition:opacity .45s ease-out,transform .45s ease-out}#intOv .intUI.shOut{opacity:0;transition:opacity .2s;pointer-events:none}';document.head.appendChild(s)}
function irisRun(x,y,closing,dur,done){css();if(!iris){iris=document.createElement('canvas');iris.id='shopIris';document.body.appendChild(iris)}const c=iris,dpr=Math.min(2,devicePixelRatio||1);c.width=innerWidth*dpr|0;c.height=innerHeight*dpr|0;c.style.display='block';const g=c.getContext('2d'),R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))*dpr*1.05,t0=performance.now();
  const step=()=>{const k=clamp((performance.now()-t0)/dur,0,1),e=closing?1-eio(k):eio(k),r=R*e;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);if(r>0){g.globalCompositeOperation='destination-out';g.fillStyle=RG(g,x*dpr,y*dpr,r*.82,r,['#000','rgba(0,0,0,0)']);g.beginPath();g.arc(x*dpr,y*dpr,r,0,TAU);g.fill();g.globalCompositeOperation='source-over';
      /* warm rim on the closing edge, like light around a doorway */if(closing){g.strokeStyle=`rgba(255,200,120,${.25*(1-k)})`;g.lineWidth=6*dpr;g.beginPath();g.arc(x*dpr,y*dpr,r*.9,0,TAU);g.stroke()}}
    if(k<1)requestAnimationFrame(step);else{if(!closing)c.style.display='none';done&&done()}};step()}
function irisHide(){if(iris)iris.style.display='none'}

function resize(){if(!st.on)return;const cv=st.cv,lq=st.lq;let dpr=Math.min(lq>=1?1.25:2,devicePixelRatio||1);const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw||!ch)return;const cap=lq>=2?1.1e6:lq>=1?1.8e6:3.2e6;if(cw*ch*dpr*dpr>cap)dpr=Math.sqrt(cap/(cw*ch));const W=cw*dpr|0,H=ch*dpr|0;
  if(st.S&&st.S.G.W==W&&st.S.G.H==H)return;cv.width=W;cv.height=H;st.S=build(st.kind,st.name,W,H,lq);st.figLit=null;st.parts.length=0}
function litFig(){const S=st.S,fig=st.fig||keeperArt(st.kind,256),h=S.kh*1.02,w=h*fig.width/fig.height,c=mk(w,h),g=c.getContext('2d');g.drawImage(fig,0,0,w,h);g.globalCompositeOperation='source-atop';const fc=S.fire?S.fire.col:S.orb?[170,140,255]:S.K.lamp;
  g.fillStyle=LG(g,0,0,w,0,['rgba(0,0,0,.42)','rgba(0,0,0,.05)',rgb(fc,1,.22)]);g.fillRect(0,0,w,h);g.fillStyle=LG(g,0,0,0,h,[rgb(S.K.lamp,1,.12),'rgba(0,0,0,0)',[.7,'rgba(0,0,0,.25)'],'rgba(0,0,0,.55)']);g.fillRect(0,0,w,h);
  g.fillStyle='rgba(30,20,10,.12)';g.fillRect(0,0,w,h);return st.figLit=c}

function spawn(dt){const S=st.S,u=S.G.u,P=st.parts,max=st.lq>=2?40:st.lq>=1?80:140;const R=Math.random;
  for(const e of S.em){if(P.length>max)break;
    if(e.k=='spark'&&R()<dt*10)P.push({k:'spark',x:e.x+(R()-.5)*e.w,y:e.y,vx:(R()-.5)*u*6,vy:-u*(8+R()*14),life:.6+R()*.8,t:0,s:u*(.15+R()*.18)});
    else if(e.k=='ember'&&R()<dt*1.5)P.push({k:'spark',x:S.fire?S.fire.x:e.x,y:S.fire?S.fire.y:e.y,vx:-u*(2+R()*4),vy:-u*(4+R()*6),life:2+R(),t:0,s:u*.22});
    else if(e.k=='bubble'&&R()<dt*9)P.push({k:'bub',x:e.x+(R()-.5)*e.w*1.5,y:e.y+(R()-.5)*e.h,life:.4+R()*.5,t:0,s:u*(.4+R()*.6)});
    else if(e.k=='steam'&&R()<dt*6)P.push({k:'steam',x:e.x+(R()-.5)*e.w,y:e.y,vx:(R()-.3)*u*1.5,vy:-u*(3+R()*3),life:2.4+R(),t:0,s:u*(2.5+R()*2)});
    else if(e.k=='rune'&&R()<dt*2.2)P.push({k:'rune',x:e.x+(R()-.5)*e.w,y:e.y+u*6,vx:(R()-.5)*u,vy:-u*(1.5+R()*2),life:3+R()*2,t:0,s:u*(1+R()*.8),g:R()*6|0})}
  /* dust drifting in the light shaft */
  if(P.length<max&&Math.random()<dt*(st.lq>=2?4:9)){const[a,b]=S.shaftAxis,t=Math.random();P.push({k:'mote',x:lerp(a[0],b[0],t)+(Math.random()-.5)*S.shaftW*1.6,y:lerp(a[1],b[1],t)+(Math.random()-.5)*S.shaftW*.6,vx:u*(Math.random()-.5)*.6,vy:u*(Math.random()-.3)*.5,life:4+Math.random()*3,t:0,s:u*(.12+Math.random()*.18)})}}
const RUNE=[[[0,-1,0,1],[0,-1,.6,-.4]],[[-.5,-1,.5,1],[.5,-1,-.5,1]],[[0,-1,0,1],[-.6,-.2,.6,-.2]],[[-.5,1,0,-1],[0,-1,.5,1],[-.3,.2,.3,.2]],[[0,-1,0,1],[0,0,.6,-.6],[0,0,.6,.6]],[[-.5,-1,.5,-.3],[.5,-.3,-.5,.4],[-.5,.4,.5,1]]];
function frame(now){if(!st.on)return;st.raf=requestAnimationFrame(frame);st.acc=(st.acc||0)+Math.min(.05,(now-(st.last||now))/1000);st.last=now;
  if(st.lq>=1&&(st._sk=!st._sk))return;/* phones: 30 fps is plenty for this scene */
  const dt=Math.min(.07,st.acc);st.acc=0;render(dt)}
function render(dt){st.t+=dt;const S=st.S;if(!S)return;const g=st.g,{W,H,u,vx,vy}=S.G,T=st.t;
  /* transition progress */
  if(st.mode=='in'){st.p=Math.min(1,st.p+dt/1.15);if(st.p>=1)st.mode='idle';if(st.p>.55&&st.ui&&!st.ui.classList.contains('shOn')){st.ui.classList.remove('shIn');st.ui.classList.add('shOn')}}
  else if(st.mode=='out'){st.p=Math.max(0,st.p-dt/.7);if(st.p<=0){st.mode='done';const d=st.outDone;st.outDone=null;d&&d();return}}
  const p=eio(clamp(st.p,0,1));
  /* camera: settle from just inside the doorway to the resting view, with a gentle pointer parallax */
  st.pt[0]+=(st.ptr[0]-st.pt[0])*Math.min(1,dt*3);st.pt[1]+=(st.ptr[1]-st.pt[1])*Math.min(1,dt*3);
  const breath=Math.sin(T*.35)*.004,s0=1.03+(1-p)*.2+breath,s1=1.03+(1-p)*.34+breath*1.4,px=st.pt[0]*W*.008,py=st.pt[1]*H*.006;
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,W,H);
  const lay=(s,ox,oy)=>g.setTransform(s,0,0,s,vx-vx*s+ox,vy-vy*s+oy);
  lay(s0,-px,-py);g.drawImage(S.L0,0,0);
  /* flickering light from the forge, cauldron or orb */
  const fl=.75+.15*Math.sin(T*9.1)+.1*Math.sin(T*23.7+1)+.06*Math.sin(T*3.3);
  g.globalCompositeOperation='lighter';
  if(S.fire){const f=S.fire;g.globalAlpha=.55*fl;g.fillStyle=RG(g,f.x,f.y,0,f.w*1.4,[rgb(f.col,1,.6),rgb(f.col,1,0)]);g.fillRect(f.x-f.w*1.4,f.y-f.w*1.4,f.w*2.8,f.w*2.8);g.globalAlpha=.16*fl;g.fillStyle=RG(g,f.x,f.y,0,H*.5,[rgb(f.col,1,.6),rgb(f.col,1,0)]);g.fillRect(0,0,W,H)}
  if(S.fire&&S.fire.mouth){const[x0,y0,x1,y1]=S.fire.mouth,mw=x1-x0,mh=y1-y0;g.save();g.beginPath();g.rect(x0,y0,mw,mh);g.clip();g.globalAlpha=1;
    for(let k=0;k<7;k++){const x=x0+mw*(k+.5)/7+Math.sin(T*5+k)*mw*.02,h=mh*(.42+.22*Math.sin(T*(7+k*.9)+k*1.7)+.1*Math.sin(T*17+k)),w=mw*.1;g.fillStyle=RG(g,x,y1-mh*.12,0,h,['rgba(255,240,170,.9)','rgba(255,150,40,.55)','rgba(200,50,10,0)'],x,y1);g.beginPath();g.ellipse(x,y1-h*.45,w,h*.6,0,0,TAU);g.fill()}g.restore()}
  if(S.orb){const o=S.orb;g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle=RG(g,o.x-o.r*.35,o.y-o.r*.4,0,o.r,['#fff','#d8c8ff',[.45,'#8a6aff'],'#2a1470'],o.x,o.y);g.beginPath();g.arc(o.x,o.y,o.r,0,TAU);g.fill();
    g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){g.strokeStyle=`rgba(200,170,255,${.35-.08*k})`;g.lineWidth=u*.45;g.beginPath();g.ellipse(o.x,o.y,o.r*(.75-k*.18),o.r*(.28+k*.12),T*(.8+k*.5)+k,0,TAU*.7);g.stroke()}
    g.globalAlpha=.35+.1*Math.sin(T*2);g.fillStyle=RG(g,o.x,o.y,0,o.r*3,['rgba(170,140,255,.8)','rgba(170,140,255,0)']);g.fillRect(o.x-o.r*3,o.y-o.r*3,o.r*6,o.r*6);g.globalAlpha=1;g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(o.x-o.r*.38,o.y-o.r*.42,o.r*.18,o.r*.12,-.6,0,TAU);g.fill()}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  /* the keeper: breathing, rim-lit, fades in when the 3D shot arrives */
  {const L=st.figLit||litFig(),[fx,fy]=S.kfoot,h=L.height,w=L.width,b=1+Math.sin(T*1.6)*.006,sw=Math.sin(T*.7)*u*.15;st.figT=Math.min(1,st.figT+dt*3);g.globalAlpha=st.fig?st.figT:1;g.drawImage(L,fx-w/2+sw,fy-h*b+u*2,w,h*b);g.globalAlpha=1}
  lay(s1,-px*1.8,-py*1.8);g.drawImage(S.L1,0,0);
  /* particles */
  spawn(dt);g.globalCompositeOperation='lighter';const PP=st.parts;
  for(let i=PP.length-1;i>=0;i--){const q=PP[i];q.t+=dt;if(q.t>q.life){PP.splice(i,1);continue}const a=q.t/q.life;
    if(q.k=='spark'){q.vy+=u*6*dt;q.vx*=1-dt*.8;q.x+=q.vx*dt;q.y+=q.vy*dt*.5;q.vy-=u*9*dt;g.globalAlpha=(1-a);g.strokeStyle=a<.3?'#fff2b0':a<.6?'#ffa040':'#c03a10';g.lineWidth=q.s*1.3;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.035,q.y-q.vy*.02);g.stroke()}
    else if(q.k=='bub'){g.globalAlpha=.8*(1-a);g.strokeStyle='#d8ffb0';g.lineWidth=u*.25;g.beginPath();g.arc(q.x,q.y-a*u,q.s*(1+a*.6),0,TAU);g.stroke()}
    else if(q.k=='steam'){q.x+=q.vx*dt+Math.sin(T*1.3+q.life*7)*u*.05;q.y+=q.vy*dt;g.globalCompositeOperation='screen';g.globalAlpha=.16*Math.sin(a*Math.PI);g.fillStyle=RG(g,q.x,q.y,0,q.s*(1+a*1.8),['rgba(200,255,200,.9)','rgba(200,255,200,0)']);g.beginPath();g.arc(q.x,q.y,q.s*(1+a*1.8),0,TAU);g.fill();g.globalCompositeOperation='lighter'}
    else if(q.k=='rune'){q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=.7*Math.sin(a*Math.PI);g.strokeStyle='#c8b0ff';g.lineWidth=u*.3;g.beginPath();for(const l of RUNE[q.g]){g.moveTo(q.x+l[0]*q.s*.6,q.y+l[1]*q.s);g.lineTo(q.x+l[2]*q.s*.6,q.y+l[3]*q.s)}g.stroke()}
    else if(q.k=='mote'){q.x+=q.vx*dt+Math.sin(T*.8+q.life*5)*u*.04;q.y+=q.vy*dt;g.globalAlpha=.55*Math.sin(a*Math.PI);g.fillStyle=rgb(S.K.win);g.beginPath();g.arc(q.x,q.y,q.s,0,TAU);g.fill()}}
  /* candle / lantern flames */
  for(const e of S.em){if(e.k=='flame'){const s=e.s*(1+.15*Math.sin(T*13+e.x)),x=e.x+Math.sin(T*7+e.y)*s*.08;g.globalAlpha=.9;g.fillStyle=RG(g,x,e.y,0,s*1.6,['rgba(255,250,220,1)','rgba(255,170,60,.7)','rgba(255,120,30,0)']);g.beginPath();g.ellipse(x,e.y,s*.45,s*1.1,0,0,TAU);g.fill();g.globalAlpha=.25*fl;g.fillStyle=RG(g,x,e.y,0,s*9,['rgba(255,200,120,.8)','rgba(255,200,120,0)']);g.fillRect(x-s*9,e.y-s*9,s*18,s*18)}
    else if(e.k=='lampf'){g.globalAlpha=.3*fl;g.fillStyle=RG(g,e.x,e.y,0,u*12,[rgb(S.K.lamp,1,.9),rgb(S.K.lamp,1,0)]);g.fillRect(e.x-u*12,e.y-u*12,u*24,u*24)}}
  /* sparkles on gems and gold */
  for(const s of S.sp){const ph=(T*(s.soft?.5:1.1)+s.x*.013+s.y*.007)%3;if(ph>.6)continue;const k=Math.sin(ph/.6*Math.PI),r=u*(s.soft?1.4:2.2)*k;g.globalAlpha=.9*k;g.strokeStyle='#fff';g.lineWidth=Math.max(1,u*.18);g.beginPath();g.moveTo(s.x-r,s.y);g.lineTo(s.x+r,s.y);g.moveTo(s.x,s.y-r);g.lineTo(s.x,s.y+r);g.stroke();g.fillStyle=RG(g,s.x,s.y,0,r*.8,[s.c,'rgba(0,0,0,0)']);g.fillRect(s.x-r,s.y-r,r*2,r*2)}
  g.globalAlpha=1;
  /* sunbeam volume over everything in the room, breathing slightly */
  lay(s0,-px,-py);g.globalCompositeOperation='screen';g.globalAlpha=.85+.15*Math.sin(T*.5);g.drawImage(S.SH,0,0);
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(S.VG,0,0);
  /* passing the doorway: daylight from behind, the door frame sliding past, darkness lifting */
  if(p<1){const q=1-p;g.globalCompositeOperation='screen';g.fillStyle=LG(g,0,H,0,H*.45,[rgb([255,226,180],1,.45*q),rgb([255,226,180],1,0)]);g.beginPath();g.moveTo(W*.5-W*.3*(1+p),H);g.lineTo(W*.5+W*.3*(1+p),H);g.lineTo(W*.5+W*.12,H*.5);g.lineTo(W*.5-W*.12,H*.5);g.closePath();g.fill();g.globalCompositeOperation='source-over';
    const open=lerp(.24,.9,eo(p)),xl=W*.5-W*open,xr=W*.5+W*open,ly=lerp(H*.1,-H*.45,eo(p)),jw=W*.045;g.fillStyle='#0b0704';g.fillRect(0,0,xl,H);g.fillRect(xr,0,W-xr,H);g.fillRect(0,0,W,Math.max(0,ly));
    g.fillStyle=LG(g,xl-jw,0,xl,0,['#1a100a','#5a3a22','#2a180c']);g.fillRect(xl-jw,Math.max(0,ly),jw,H);g.fillStyle=LG(g,xr,0,xr+jw,0,['#2a180c','#5a3a22','#1a100a']);g.fillRect(xr,Math.max(0,ly),jw,H);g.fillStyle=LG(g,0,ly-jw,0,ly,['#1a100a','#4a2e18']);g.fillRect(xl-jw,ly-jw,xr-xl+jw*2,jw);
    g.fillStyle=`rgba(0,0,0,${clamp(1-st.p*2.6,0,1)})`;g.fillRect(0,0,W,H)}
  if(st.say&&st.mode!='out'&&st.p>.6&&st.sayI<st.sayT.length){st.sayAcc=(st.sayAcc||0)+dt*38;const n=Math.min(st.sayT.length,st.sayI+(st.sayAcc|0));st.sayAcc%=1;if(n!==st.sayI){st.sayI=n;st.say.textContent=st.sayT.slice(0,n)}}}

function onMove(e){const r=st.cv.getBoundingClientRect();st.ptr=[clamp((e.clientX-r.left)/r.width*2-1,-1,1),clamp((e.clientY-r.top)/r.height*2-1,-1,1)]}

const SHOPIN={
  /* o: {cv, kind, name, at:[x,y] door on screen (css px), show():make the interior overlay visible, say: element, text, ui: element, lq} */
  open(o){this.stop();css();st.cv=o.cv;st.g=o.cv.getContext('2d');st.kind=TH[o.kind]?o.kind:'potion';st.name=o.name||'';st.fig=null;st.figT=0;st.figLit=null;st.parts=[];st.t=0;st.last=0;st.p=0;st.mode='wait';st.lq=o.lq|0;st.S=null;
    st.say=o.say||null;st.sayT=o.text||TH[st.kind].say;st.sayI=0;st.sayAcc=0;if(st.say)st.say.textContent='';st.ui=o.ui||null;if(st.ui){st.ui.classList.remove('shOn','shOut');st.ui.classList.add('shIn')}
    const at=o.at||[innerWidth/2,innerHeight*.45];
    irisRun(at[0],at[1],true,420,()=>{o.show&&o.show();st.on=true;resize();st.mode='in';st.last=0;st.raf=requestAnimationFrame(frame);requestAnimationFrame(()=>irisHide())});
    st.rs=()=>{clearTimeout(st.rsT);st.rsT=setTimeout(resize,120)};addEventListener('resize',st.rs);o.cv.addEventListener('pointermove',onMove)},
  /* the shopkeeper portrait (cropped 3D shot); fades in over the painted stand-in */
  setFig(c){if(!c||c===st.fig)return;st.fig=c;st.figLit=null;st.figT=0},
  /* walk back out: the room pulls away, then hide() is called and the world opens from the door point it returns */
  close(hide){if(!st.on){const a=hide&&hide();return}if(st.mode=='out')return;st.mode='out';if(st.p<=0)st.p=.001;st.cv.style.pointerEvents='none';if(st.ui){st.ui.classList.remove('shOn');st.ui.classList.add('shOut')}
    st.outDone=()=>{const at=hide&&hide();this.stop(true);irisRun(at&&at[0]||innerWidth/2,at&&at[1]||innerHeight*.45,false,480)}},
  stop(keepIris){if(st.cv)st.cv.style.pointerEvents='';if(st.raf)cancelAnimationFrame(st.raf);st.raf=0;st.on=false;st.mode='idle';if(st.rs)removeEventListener('resize',st.rs);if(st.cv)st.cv.removeEventListener('pointermove',onMove);if(st.ui)st.ui.classList.remove('shIn','shOut','shOn');st.S=null;st.parts=[];if(!keepIris)irisHide()},
  /* true while the screen is closing in or the room is pulling away: trading must wait */
  get lock(){return st.mode=='out'||st.mode=='wait'},
  /* for previews and tests: draw one still of a shop into a canvas, transition finished */
  still(cv,kind,name,fig,tm=2){this.stop();st.cv=cv;st.g=cv.getContext('2d');st.kind=kind;st.name=name;st.fig=fig||null;st.figT=1;st.figLit=null;st.parts=[];st.lq=0;st.on=true;st.S=null;resize();st.p=1;st.mode='idle';st.t=0;st.last=0;for(let k=0;k<tm*60;k++)render(1/60);st.on=false}
};
window.SHOPIN=SHOPIN;
})();
