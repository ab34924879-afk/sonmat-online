/* 손맛 온라인 · 화염의 섬 (FIRENEST) — 빌드 384
   화염의 섬을 용암 둥지처럼 다듬습니다. 분위기만 참고하고 모양·이름은 이 게임만의 것으로 새로 그렸습니다.
   - 소품: 44 쓰러진 화룡의 뼈(갈비뼈·두개골·꼬리뼈와 발톱), 45 잿불 알 둥지, 46 연기 나는 용암 틈, 47 현무암 기둥
     섬 위의 바위(2)는 현무암 바위로, 마른 나무(20)는 불탄 나무로, 돌기둥(3)은 현무암 기둥으로 바꿔 그립니다.
   - 땅: 굳은 용암 위로 빛나는 용암 균열, 흑요석 조각, 재 더미, 뼛조각 (땅을 구울 때 한 번만 그림)
   - 공기: 올라가는 불티, 내려앉는 재, 아래에서 올라오는 열기, 연기로 어두운 하늘
   움직이지 않는 그림은 모두 한 번만 2배 해상도로 그려 두고, 매 프레임은 불빛 깜빡임·연기·불티만 가볍게 그립니다 (폰에서는 수를 줄임).
   index.html: drawObj 앞부분에서 FIRENEST.draw, 땅 굽기 끝에서 FIRENEST.ground, 지역 분위기 단계에서 FIRENEST.atmo 를 부릅니다. */
(function(){
'use strict';
const TAU=Math.PI*2,S2=2;
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const H32=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const cache={};
function spr(key,w,h,ax,ay,fn){if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=w*S2;c.height=h*S2;const g=c.getContext('2d');g.scale(S2,S2);g.translate(ax,ay);g.lineJoin='round';g.lineCap='round';fn(g);return cache[key]={c,w,h,ax,ay}}
const poly=(g,p)=>{g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()};
const shadow=(g,x,y,rx,ry,a=.45)=>{g.save();g.translate(x,y);g.scale(1,ry/rx);g.fillStyle=RG(g,0,0,rx,[`rgba(8,3,2,${a})`,`rgba(8,3,2,${a*.6})`,'rgba(8,3,2,0)']);g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()};
const ashMound=(g,x,y,rx,ry,r)=>{g.save();g.translate(x,y);for(let k=0;k<7;k++){const ox=(r()-.5)*rx*.9,oy=(r()-.5)*ry*.5,w=rx*(.35+r()*.4);g.fillStyle=RG(g,ox,oy,w,['rgba(70,58,54,.55)','rgba(50,40,38,.25)','rgba(40,30,28,0)']);g.save();g.translate(ox,oy);g.scale(1,ry/rx);g.beginPath();g.arc(0,0,w,0,TAU);g.restore();g.fill()}g.restore()};

/* ---------- bone: a tapered curved shaft with lit top edge, soot and hairline cracks ---------- */
const BONE=['#362c24','#6e604e','#9c8c70','#c8baa0'];
function qpt(a,b,c,t){const u=1-t;return[u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]}
function bone(g,a,b,c,w0,w1,r,o={}){const n=14,L=[],R=[],C=[];const t1=o.t1||1;
  for(let k=0;k<=n;k++){const t=k/n*t1,p=qpt(a,b,c,t),p2=qpt(a,b,c,Math.min(1,t+.02)),p1=qpt(a,b,c,Math.max(0,t-.02));let dx=p2[0]-p1[0],dy=p2[1]-p1[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    const w=(w0+(w1-w0)*t)*(1+(o.knob&&(t<.08||t>t1-.08)?.35:0));L.push([p[0]-dy*w,p[1]+dx*w]);R.push([p[0]+dy*w,p[1]-dx*w]);C.push([p[0],p[1],w,-dy,dx])}
  const pts=L.concat(R.reverse());const dark=o.dark||0;
  g.fillStyle=o.col?o.col[0]:BONE[0];poly(g,pts.map(([x,y])=>[x+.6,y+.9]));g.fill();
  poly(g,pts);g.fillStyle=LG(g,C[0][0],C[0][1]-w0*1.4,C[0][0]+w0,C[0][1]+w0*1.6,o.col?[o.col[2],o.col[1],o.col[0]]:[BONE[2],BONE[1],BONE[0]]);g.fill();
  if(dark){g.fillStyle=`rgba(20,10,6,${dark})`;g.fill()}
  /* lit ridge on the upper side */
  g.save();poly(g,pts);g.clip();g.strokeStyle=o.col?o.col[3]:BONE[3];g.globalAlpha=.55*(1-dark);g.lineWidth=Math.max(.6,w0*.45);g.beginPath();
  C.forEach(([x,y,w,nx,ny],k)=>{const up=ny<0?1:-1;const px=x+nx*w*.45*up,py=y+ny*w*.45*up-w*.3;k?g.lineTo(px,py):g.moveTo(px,py)});g.stroke();g.globalAlpha=1;
  /* soot and cracks */
  for(let k=0;k<4+w0;k++){const c0=C[(r()*C.length)|0];g.fillStyle=`rgba(25,14,8,${.15+r()*.25})`;g.beginPath();g.ellipse(c0[0]+(r()-.5)*c0[2],c0[1]+(r()-.5)*c0[2],c0[2]*(.4+r()*.6),c0[2]*(.25+r()*.3),r()*3,0,TAU);g.fill()}
  g.strokeStyle='rgba(30,18,10,.55)';g.lineWidth=.5;for(let k=0;k<2;k++){const c0=C[2+((r()*(C.length-4))|0)];g.beginPath();g.moveTo(c0[0]-c0[2]*.6,c0[1]-c0[2]*.2);g.lineTo(c0[0]+(r()-.5)*2,c0[1]+(r()-.5)*2);g.lineTo(c0[0]+c0[2]*.6,c0[1]+c0[2]*.3);g.stroke()}
  g.restore();
  if(o.t1&&o.t1<1){/* broken end */const e=C[C.length-1];g.fillStyle=o.col?o.col[1]:'#9a8a70';g.beginPath();g.ellipse(e[0],e[1],e[2]*1.05,e[2]*.7,Math.atan2(e[4],-e[3]),0,TAU);g.fill();g.fillStyle='rgba(40,26,16,.6)';g.beginPath();g.ellipse(e[0],e[1],e[2]*.5,e[2]*.32,0,0,TAU);g.fill()}
  if(o.knob){const e=C[0];g.fillStyle=LG(g,e[0]-e[2],e[1]-e[2],e[0]+e[2],e[1]+e[2],[BONE[3],BONE[1],BONE[0]]);g.beginPath();g.ellipse(e[0],e[1],e[2]*1.25,e[2]*1.05,0,0,TAU);g.fill()}}
function vertebra(g,x,y,s,r,dk=0){g.fillStyle='rgba(10,5,3,.45)';g.beginPath();g.ellipse(x+1,y+1.4,5.5*s,3*s,0,0,TAU);g.fill();
  g.fillStyle=LG(g,x-4*s,y-4*s,x+4*s,y+3*s,[BONE[3],BONE[2],BONE[1],BONE[0]]);g.beginPath();g.ellipse(x,y,5*s,3.2*s,-.15,0,TAU);g.fill();
  g.fillStyle=LG(g,x,y-9*s,x+2*s,y,[BONE[2],BONE[1]]);g.beginPath();g.moveTo(x-1.6*s,y-1.5*s);g.lineTo(x+.6*s,y-(8+r()*3)*s);g.lineTo(x+2.2*s,y-1.5*s);g.closePath();g.fill();
  g.strokeStyle='rgba(40,24,14,.5)';g.lineWidth=.5;g.beginPath();g.ellipse(x,y,5*s,3.2*s,-.15,0,TAU);g.stroke();if(dk){g.fillStyle=`rgba(20,10,6,${dk})`;g.beginPath();g.ellipse(x,y,5*s,3.2*s,-.15,0,TAU);g.fill()}}

/* 44a: the ribcage of a fallen drake, half sunk in ash */
function ribcage(v){return spr('rib'+v,170,110,86,78,g=>{const r=rng(311+v*17);shadow(g,0,2,74,20,.5);ashMound(g,0,2,70,18,r);
  const sx=-62,sy=-2,ex=58,ey=12,sp=t=>[sx+(ex-sx)*t,sy+(ey-sy)*t-Math.sin(t*Math.PI)*5],NR=7;
  const H=k=>(52-k*5.2)*(v?.9:1);
  /* far ribs (behind the spine), in shadow */
  for(let k=0;k<NR;k++){const t=.12+k*.12,b=sp(t),h=H(k),br=k==2||k==5?.62+r()*.15:1;bone(g,[b[0]+2,b[1]-1],[b[0]+10,b[1]-h*1.05],[b[0]+20,b[1]-h*.35-10],2.6-k*.18,1.1,r,{dark:.42,t1:br})}
  for(let k=0;k<11;k++){const t=.04+k*.09,b=sp(t);vertebra(g,b[0],b[1],1-t*.35,r)}
  /* tail stub and pelvis knob, neck stub */
  bone(g,sp(.98),[ex+10,ey+2],[ex+20,ey-2],2.4,1,r,{t1:.8});
  /* near ribs, lit, arching toward the viewer */
  for(let k=0;k<NR;k++){const t=.14+k*.12,b=sp(t),h=H(k)+3,br=(k==1||k==4||k==6)?.55+r()*.25:1;bone(g,[b[0]-1,b[1]+1],[b[0]-6,b[1]-h],[b[0]+6+k,b[1]-h*.3+12],3-k*.2,1.2,r,{t1:br,knob:true})}
  /* a few ash heaps over the bases */
  for(let k=0;k<4;k++){const b=sp(.15+k*.22);g.fillStyle=RG(g,b[0]-3,b[1]+3,9,['rgba(92,80,74,.85)','rgba(60,50,46,.4)','rgba(40,30,28,0)']);g.beginPath();g.ellipse(b[0]-3,b[1]+3,10,4,0,0,TAU);g.fill()}})}
/* 44b: the drake's skull: long snout, sunken socket that still smoulders, swept horns */
function skull(v){return spr('sk'+v,130,96,60,70,g=>{const r=rng(911+v*29),f=v?-1:1;g.scale(f,1);shadow(g,4,4,52,15,.5);ashMound(g,2,4,48,14,r);
  /* lower jaw lying open on the ground */
  g.fillStyle='#3a2e26';poly(g,[[-44,6],[-8,0],[18,4],[22,10],[-8,10],[-40,12]]);g.fill();
  g.fillStyle=LG(g,-40,0,0,12,['#9a8a6c','#54463a']);poly(g,[[-44,4],[-8,-1],[18,3],[20,7],[-8,7],[-40,9]]);g.fill();
  for(let k=0;k<9;k++){const x=-40+k*4.6;g.fillStyle=k%2?'#cfc2a4':'#b8aa8a';g.beginPath();g.moveTo(x,4-k*.4);g.lineTo(x+1.3,-2-k*.3+(k%3)*.6);g.lineTo(x+2.6,4-k*.4);g.closePath();g.fill()}
  /* horns, behind the cranium */
  for(const[hx,hy,lx,ly,ww,dk]of[[18,-30,58,-58,6.5,.38],[22,-24,62,-36,7.5,0]]){bone(g,[hx,hy],[hx+lx*.45,hy+ly*.2-8],[hx+lx*.62,hy+ly*.55],ww,1,r,{col:['#1a1210','#3a2c24','#6a5444','#a08a72'],dark:dk})}
  /* cranium */
  const cr=[[-52,-6],[-46,-14],[-26,-20],[-6,-30],[14,-36],[30,-30],[36,-16],[32,-2],[14,4],[-10,2],[-36,2],[-52,0]];
  g.fillStyle='#3e3228';poly(g,cr.map(([x,y])=>[x+1.2,y+1.6]));g.fill();
  poly(g,cr);g.fillStyle=LG(g,-20,-36,10,6,['#cfc2a4','#a08e70','#6e5e4a','#3a2e24']);g.fill();
  g.save();poly(g,cr);g.clip();
  /* brow ridge, cheek plate, nostril pits, the socket */
  g.fillStyle='rgba(255,248,226,.22)';g.beginPath();g.ellipse(4,-28,16,4,-.35,0,TAU);g.fill();g.fillStyle=LG(g,0,-40,0,4,['rgba(40,30,26,0)','rgba(40,30,26,.35)']);g.fillRect(-60,-40,100,46);
  g.fillStyle='rgba(60,44,32,.35)';g.beginPath();g.ellipse(12,-6,18,7,.1,0,TAU);g.fill();
  for(let k=0;k<14;k++){g.fillStyle=`rgba(30,18,10,${.1+r()*.25})`;g.beginPath();g.ellipse(-40+r()*72,-30+r()*30,2+r()*6,1+r()*3,r()*3,0,TAU);g.fill()}
  g.strokeStyle='rgba(40,26,16,.6)';g.lineWidth=.6;for(let k=0;k<5;k++){let x=-30+r()*56,y=-24+r()*20;g.beginPath();g.moveTo(x,y);for(let s=0;s<4;s++){x+=(r()-.3)*7;y+=(r()-.5)*5;g.lineTo(x,y)}g.stroke()}
  g.restore();
  g.fillStyle='#120a06';g.beginPath();g.ellipse(-48,-6,3,1.8,-.3,0,TAU);g.fill();
  g.fillStyle='#0a0504';g.beginPath();g.ellipse(4,-17,9,6,-.25,0,TAU);g.fill();g.fillStyle=RG(g,4,-16,8,['rgba(255,150,50,.85)','rgba(200,50,10,.5)','rgba(80,10,0,0)']);g.beginPath();g.ellipse(4,-17,7.5,5,-.25,0,TAU);g.fill();
  g.fillStyle='#0a0504';g.beginPath();g.ellipse(22,-12,4,6,.3,0,TAU);g.fill();
  /* upper teeth */
  for(let k=0;k<8;k++){const x=-48+k*5.2;g.fillStyle=k%2?'#d8ccae':'#c0b292';g.beginPath();g.moveTo(x,1);g.lineTo(x+1.4,7+(k%3));g.lineTo(x+2.8,1);g.closePath();g.fill()}
  /* back crest spikes */
  for(let k=0;k<4;k++){const x=20+k*4,y=-34+k*5;g.fillStyle=k%2?'#5a4838':'#7a6650';g.beginPath();g.moveTo(x-2,y+2);g.lineTo(x+7,y-6-k);g.lineTo(x+3,y+4);g.closePath();g.fill()}})}
/* 44c: a curled tail and a great three-talon claw */
function tailClaw(v){return spr('tc'+v,140,70,70,46,g=>{const r=rng(577+v*13);shadow(g,0,2,62,14,.45);ashMound(g,0,2,56,12,r);
  for(let k=0;k<13;k++){const a=-2.6+k*.32,R=34-k*1.6,x=-12+Math.cos(a)*R*1.3,y=-2+Math.sin(a)*R*.45;vertebra(g,x,y,1.05-k*.05,r,k<4?.15:0)}
  /* claw: wrist bone and three hooked talons */
  bone(g,[22,4],[34,-6],[46,-10],4,3,r,{knob:true});
  for(let k=0;k<3;k++){const bx=44+k*2,by=-10+k*3;bone(g,[bx,by],[bx+10,by-8+k*3],[bx+18,by+2+k*2],2.6,.4,r,{col:['#1a1210','#3a2c24','#6a5444','#b09a80']})}})}

/* ---------- 45: ember-egg clutch in a nest of charred branches and broken slabs ---------- */
function eggPath(g,x,y,rx,ry){g.beginPath();g.moveTo(x,y-ry);g.bezierCurveTo(x+rx*.95,y-ry,x+rx*1.05,y+ry*.55,x,y+ry*.8);g.bezierCurveTo(x-rx*1.05,y+ry*.55,x-rx*.95,y-ry,x,y-ry);g.closePath()}
const EGGS=[[[-13,-15,9,13],[6,-19,10,14.5],[16,-9,8,11.5]],[[-10,-14,9.5,13.5],[10,-15,9,13]],[[-15,-11,8,11],[0,-19,10.5,15],[14,-12,8.5,12],[3,-6,7,9.5]]];
function veins(g,x,y,rx,ry,r,w){g.save();eggPath(g,x,y,rx,ry);g.clip();for(let k=0;k<3;k++){let px=x+(k-1)*rx*.55+(r()-.5)*rx*.3,py=y-ry*(.2+r()*.5);g.beginPath();g.moveTo(px,py);for(let s=0;s<4;s++){px+=(r()-.5)*rx*.45;py+=ry*.3;g.lineTo(px,py)}g.lineWidth=w*(.6+r()*.6);g.stroke()}g.restore()}
function clutch(v){return spr('eg'+v,96,74,48,54,g=>{const r=rng(1301+v*41);shadow(g,0,4,42,14,.55);
  /* nest ring: broken basalt slabs and black branches */
  for(let k=0;k<12;k++){const a=Math.PI+k/12*Math.PI*1.05-.05,x=Math.cos(a)*32,y=Math.sin(a)*11-2;const w=7+r()*6,h=5+r()*5;
    g.fillStyle='#120c0a';poly(g,[[x-w,y+2],[x-w*.6,y-h],[x+w*.4,y-h-2],[x+w,y+1],[x,y+4]]);g.fill();g.fillStyle=LG(g,x-w,y-h,x+w,y,['#4a3c38','#241a18']);poly(g,[[x-w+1,y+1],[x-w*.6,y-h+1],[x+w*.4,y-h-1],[x+w-1,y],[x,y+2]]);g.fill()}
  g.fillStyle=RG(g,0,-6,30,['rgba(255,110,30,.35)','rgba(200,50,10,.16)','rgba(60,10,0,0)']);g.beginPath();g.ellipse(0,-4,30,12,0,0,TAU);g.fill();
  g.fillStyle='#1a0e0a';g.beginPath();g.ellipse(0,-2,26,9,0,0,TAU);g.fill();
  for(const[x,y,rx,ry]of EGGS[v]){/* hot halo, dark shell, molten veins, a glossy highlight */
    g.fillStyle='rgba(6,2,1,.5)';g.beginPath();g.ellipse(x+2,y+ry*.75,rx*.95,ry*.25,0,0,TAU);g.fill();
    eggPath(g,x,y,rx,ry);g.fillStyle=RG(g,x-rx*.4,y-ry*.45,ry*1.5,['#6a4038','#3a1e18','#1a0c0a','#0a0505']);g.fill();
    /* scaled shell: faint overlapping plates */
    g.save();eggPath(g,x,y,rx,ry);g.clip();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.6;for(let k=0;k<5;k++){const yy=y-ry*.7+k*ry*.38;for(let m=-2;m<=2;m++){g.beginPath();g.arc(x+m*rx*.45+(k%2)*rx*.22,yy,rx*.26,.2,Math.PI-.2);g.stroke()}}
    g.strokeStyle='rgba(255,90,20,.55)';veins(g,x,y,rx,ry,r,.9);g.strokeStyle='rgba(255,200,110,.55)';veins(g,x,y,rx,ry,rng(77+v),.35);
    g.fillStyle=RG(g,x,y+ry*.95,rx*1.2,['rgba(255,110,30,.4)','rgba(255,80,20,0)']);g.fillRect(x-rx,y,rx*2,ry);g.restore();
    g.fillStyle='rgba(255,240,220,.32)';g.beginPath();g.ellipse(x-rx*.38,y-ry*.42,rx*.2,ry*.28,-.4,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(x-rx*.42,y-ry*.5,.9,0,TAU);g.fill()}
  /* front lip of the nest: charred twigs over the eggs' feet */
  g.lineCap='round';for(let k=0;k<16;k++){const a=k/16*Math.PI*1.1-.05,x=Math.cos(a)*(26+r()*6),y=Math.sin(a)*(9+r()*3)-1,l=8+r()*10,aa=a+Math.PI/2+(r()-.5)*.8;
    g.strokeStyle='#0c0806';g.lineWidth=2.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(aa)*l,y+Math.sin(aa)*l*.4);g.stroke();g.strokeStyle=r()<.25?'rgba(255,120,40,.8)':'#3a2a22';g.lineWidth=.8;g.beginPath();g.moveTo(x,y-.5);g.lineTo(x+Math.cos(aa)*l,y+Math.sin(aa)*l*.4-.5);g.stroke()}})}
function clutchGlow(v){return spr('egg'+v,96,74,48,54,g=>{for(const[x,y,rx,ry]of EGGS[v]){g.strokeStyle='rgba(255,130,40,.9)';veins(g,x,y,rx,ry,rng(1301+v*41+999),1.1)}})}

/* ---------- 46: a smoking fissure ---------- */
function vent(v){return spr('vn'+v,84,46,42,24,g=>{const r=rng(2203+v*7),a=v?.18:-.2;g.rotate(a);
  shadow(g,0,1,34,10,.5);
  const rim=[];for(let k=0;k<18;k++){const t=k/18*TAU,rx=24+r()*5,ry=7+r()*2.5;rim.push([Math.cos(t)*rx,Math.sin(t)*ry])}
  poly(g,rim);g.fillStyle=LG(g,0,-9,0,9,['#4a3a34','#1c1210']);g.fill();
  /* sulphur crust */
  for(let k=0;k<9;k++){const t=r()*TAU;g.fillStyle=`rgba(${200+r()*40|0},${170+r()*40|0},60,${.35+r()*.3})`;g.beginPath();g.ellipse(Math.cos(t)*(16+r()*7),Math.sin(t)*(5+r()*2),2+r()*2.5,1+r(),0,0,TAU);g.fill()}
  /* molten slit */
  const sl=[];for(let k=0;k<=10;k++){const x=-18+k*3.6;sl.push([x,-1.4-r()*1.6])}for(let k=10;k>=0;k--){const x=-18+k*3.6;sl.push([x,1.4+r()*1.4])}
  g.fillStyle='#080303';poly(g,sl.map(([x,y])=>[x*1.08,y*1.6]));g.fill();
  g.fillStyle=LG(g,0,-3,0,3,['#ffb040','#ff6a10','#b02008']);poly(g,sl);g.fill();g.fillStyle='rgba(255,240,170,.85)';poly(g,sl.map(([x,y])=>[x*.8,y*.35]));g.fill();
  for(let k=0;k<6;k++){const t=r()*TAU;g.fillStyle=LG(g,0,-4,0,4,['#4a3c36','#1a1210']);const x=Math.cos(t)*(20+r()*6),y=Math.sin(t)*(6+r()*2);poly(g,[[x-3,y+1],[x-1.5,y-3],[x+2.5,y-2.5],[x+3,y+1.5]]);g.fill()}})}
let SMK=null;function smoke(){if(SMK)return SMK;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=rng(5);
  for(let k=0;k<9;k++){const x=32+(r()-.5)*22,y=32+(r()-.5)*22,w=12+r()*10;g.fillStyle=RG(g,x,y,w,['rgba(80,70,68,.38)','rgba(70,60,58,.16)','rgba(60,50,48,0)']);g.fillRect(0,0,64,64)}return SMK=c}
let GLW=null;function glow(){if(GLW)return GLW;const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=RG(g,16,16,16,['rgba(255,250,210,1)','rgba(255,190,80,.85)','rgba(255,100,20,.3)','rgba(255,60,0,0)']);g.fillRect(0,0,32,32);return GLW=c}

/* ---------- 47 and island pillars: basalt columns ---------- */
function columns(v){return spr('co'+v,96,140,48,112,g=>{const r=rng(3301+v*23);shadow(g,0,2,36,12,.5);
  const n=4+(v%3),cs=[];for(let k=0;k<n;k++){const a=k/n*TAU+r()*.6,d=k?8+r()*10:0;cs.push({x:Math.cos(a)*d*1.3,y:Math.sin(a)*d*.5,h:(k?38+r()*46:74+r()*26)*(v==2?.75:1),w:6+r()*3.5})}
  cs.sort((a,b)=>a.y-b.y);
  for(const c of cs){const{x,y,h,w}=c,hx=w,hy=w*.5,top=y-h,tilt=(r()-.5)*4;
    /* faces: left lit, front mid, right dark; facet lines; broken or flat top */
    const L=[[x-hx,y],[x-hx+tilt,top],[x+tilt,top+hy],[x,y+hy]],Rr=[[x,y+hy],[x+tilt,top+hy],[x+hx+tilt,top],[x+hx,y]];
    poly(g,L);g.fillStyle=LG(g,x-hx,top,x,y,['#5a4c48','#3a302e','#241c1c']);g.fill();
    poly(g,Rr);g.fillStyle=LG(g,x,top,x+hx,y,['#2a2020','#181212','#0e0a0a']);g.fill();
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=.6;for(let k=1;k<4;k++){const yy=top+h*(k/4)+(r()-.5)*6;g.beginPath();g.moveTo(x-hx+tilt*(1-(yy-top)/h),yy-hy*.3);g.lineTo(x+tilt*(1-(yy-top)/h),yy+hy*.7);g.lineTo(x+hx+tilt*(1-(yy-top)/h),yy-hy*.3);g.stroke()}
    g.strokeStyle='rgba(255,230,210,.12)';g.lineWidth=.7;g.beginPath();g.moveTo(x-hx+.6,y);g.lineTo(x-hx+tilt+.6,top);g.stroke();
    const tp=[[x-hx+tilt,top],[x-hx*.5+tilt,top-hy*.9],[x+hx*.5+tilt,top-hy*.9],[x+hx+tilt,top],[x+hx*.5+tilt,top+hy*.9],[x-hx*.5+tilt,top+hy*.9]];
    poly(g,tp);g.fillStyle=LG(g,x-hx,top-hy,x+hx,top+hy,['#8a7a72','#5a4c48']);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.stroke();
    if(r()<.45){g.fillStyle='rgba(120,110,104,.5)';g.beginPath();g.ellipse(x+tilt,top,hx*.6,hy*.45,0,0,TAU);g.fill()}}
  /* scree and a hot seam at the foot */
  for(let k=0;k<10;k++){const x=(r()-.5)*44,y=(r()-.2)*10;g.fillStyle=r()<.5?'#2a2020':'#4a3c38';poly(g,[[x-3,y+1],[x-1,y-2.5],[x+2.5,y-1.5],[x+3,y+1.2]]);g.fill()}
  g.strokeStyle='rgba(255,110,30,.8)';g.lineWidth=1;g.beginPath();g.moveTo(-18,6);g.lineTo(-8,4);g.lineTo(-2,7);g.lineTo(8,5);g.stroke()})}

/* ---------- island boulders and burnt trees ---------- */
function boulder(v){return spr('bo'+v,70,54,35,38,g=>{const r=rng(4101+v*37);shadow(g,2,2,28,9,.5);const n=11,pts=[];
  for(let k=0;k<n;k++){const a=Math.PI+k/(n-1)*Math.PI,R=(18+r()*6)*(v==3?.7:1);pts.push([Math.cos(a)*R*1.15,Math.sin(a)*R*(.9+r()*.25)-4])}pts.push([22*(v==3?.7:1),3],[0,6],[-22*(v==3?.7:1),3]);
  poly(g,pts);g.fillStyle=LG(g,-18,-26,14,6,['#5c4e4a','#3a2e2c','#1e1616','#0e0a0a']);g.fill();
  g.save();poly(g,pts);g.clip();for(let k=0;k<4;k++){const a=-2.6+k*.5;g.fillStyle=`rgba(${k%2?'255,235,220,.07':'0,0,0,.25'})`;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*40,Math.sin(a)*40);g.lineTo(Math.cos(a+.35)*40,Math.sin(a+.35)*40);g.closePath();g.fill()}
  for(let k=0;k<40;k++){g.fillStyle=`rgba(0,0,0,${.3+r()*.4})`;g.beginPath();g.arc((r()-.5)*44,-22+r()*26,.5+r()*1.1,0,TAU);g.fill()}
  g.strokeStyle='rgba(255,110,30,.9)';g.lineWidth=1.1;for(let k=0;k<(v%2)+1;k++){let x=(r()-.5)*20,y=-18+r()*6;g.beginPath();g.moveTo(x,y);for(let s=0;s<4;s++){x+=(r()-.5)*7;y+=4+r()*3;g.lineTo(x,y)}g.stroke()}g.restore();
  g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.8;poly(g,pts);g.stroke()})}
function burnt(v){return spr('bt'+v,90,130,45,112,g=>{const r=rng(5101+v*53);shadow(g,0,1,22,7,.5);
  const lean=(r()-.5)*10,H=74+r()*22,trunk=(x0,y0,x1,y1,w0,w1,c1,c2)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,mx=(x0+x1)/2+nx*(r()-.5)*6,my=(y0+y1)/2;
      g.fillStyle=LG(g,x0-w0,y0,x0+w0,y0,[c1,c2]);g.beginPath();g.moveTo(x0-nx*w0,y0-ny*w0);g.quadraticCurveTo(mx-nx*(w0+w1)/2,my-ny*(w0+w1)/2,x1-nx*w1,y1-ny*w1);g.lineTo(x1+nx*w1,y1+ny*w1);g.quadraticCurveTo(mx+nx*(w0+w1)/2,my+ny*(w0+w1)/2,x0+nx*w0,y0+ny*w0);g.closePath();g.fill();return[mx,my]};
  /* roots */for(const s of[-1,1])trunk(0,0,s*13,3,3.4,.8,'#2a1e18','#0e0806');
  trunk(0,2,lean,-H,6.5,1.4,'#3a2a22','#0c0806');
  /* charred bark: hot cracks down the trunk */
  g.strokeStyle='rgba(255,120,30,.85)';g.lineWidth=.9;for(let k=0;k<3;k++){let y=-8-k*18-r()*8,x=lean*(-y/H)+(r()-.5)*3;g.beginPath();g.moveTo(x,y);for(let s=0;s<3;s++){y-=4+r()*4;x+=(r()-.5)*2.5;g.lineTo(x,y)}g.stroke()}
  g.fillStyle='rgba(255,210,120,.9)';for(let k=0;k<4;k++){g.beginPath();g.arc(lean*(.3+k*.15)+(r()-.5)*3,-H*(.3+k*.15),.7,0,TAU);g.fill()}
  /* broken boughs */
  const nb=4+(v%2);for(let k=0;k<nb;k++){const t=.42+k*.12,bx=lean*t,by=-H*t,s=k%2?1:-1,L=16+r()*16,ex=bx+s*L,ey=by-6-r()*14;trunk(bx,by,ex,ey,2.6-k*.25,.6,'#2e2018','#0a0604');
    if(r()<.7){const fx=ex+s*(4+r()*6),fy=ey-4-r()*8;trunk(ex,ey,fx,fy,.9,.35,'#2a1c14','#0a0604')}
    if(r()<.5){g.fillStyle=RG(g,ex,ey,3,['rgba(255,220,140,.95)','rgba(255,110,30,.6)','rgba(255,60,0,0)']);g.beginPath();g.arc(ex,ey,3,0,TAU);g.fill()}}
  g.fillStyle=RG(g,lean,-H,3.5,['rgba(255,220,140,.95)','rgba(255,110,30,.5)','rgba(255,60,0,0)']);g.beginPath();g.arc(lean,-H,3.5,0,TAU);g.fill()})}

/* ---------- painted set (B-050 11·14번, art/field/f*.webp). A soft contact shadow is baked under each picture once.
   Until the art is in (or with ?fireart=0) the drawn-by-code props above are used ---------- */
/* clarity copy (world/clarity.js) where this region has a look */const CQ=c=>window.CLARITY&&CLARITY.now?CLARITY.img(c,CLARITY.now):c;
const FA=c=>window.FIREART&&window.FIELDART&&FIELDART.n(c)?FIELDART.cells[c]:null;
const PSH={fvolc:[.47,.17],fcol:[.46,.16],ftree:[.3,.1],fbone:[.46,.16],fnest:[.47,.2],fvent:[.46,.15],frock:[.46,.17]},PB={};
function put(ctx,c,k,X,Y,flip){const L=FA(c);if(!L)return null;k%=L.length;const key=c+k;let b=PB[key];
  if(!b){const p=L[k],m=6,cv=document.createElement('canvas');cv.width=Math.ceil((p.w+2*m)*S2);cv.height=Math.ceil((p.h+2*m)*S2);const g=cv.getContext('2d');g.scale(S2,S2);
    shadow(g,m+p.fx+2,m+p.fy+1.5,p.w*PSH[c][0]+4,p.w*PSH[c][1]+3,.6);g.drawImage(p.c,m,m,p.w,p.h);b=PB[key]={c:cv,w:cv.width/S2,h:cv.height/S2,fx:p.fx+m,fy:p.fy+m,p}}
  if(flip){ctx.save();ctx.translate(X,0);ctx.scale(-1,1);ctx.drawImage(CQ(b.c),-b.fx,Y-b.fy,b.w,b.h);ctx.restore()}else ctx.drawImage(CQ(b.c),X-b.fx,Y-b.fy,b.w,b.h);return b}
function drawArt(ctx,o,i,j,X,Y,a,time,lights,LQ,MOBILE){const h=H32(i,j,3),f=H32(i,j,5)<.5;
  if(o==44)return put(ctx,'fbone',(h*3)|0,X,Y,f);
  if(o==45){if(!put(ctx,'fnest',(h*3)|0,X,Y,f))return null;if(lights)lights.push([X,Y-10,46,'255,120,40',.17]);return 1}
  if(o==46){if(!put(ctx,'fvent',(h*2)|0,X,Y,f))return null;if(lights)lights.push([X,Y-2,40,'255,110,30',.17]);
    if(LQ<2){const sm=smoke();ctx.save();for(let k=0;k<2;k++){const t=((time*.26+h*7+k/2)%1),w=10+t*20;ctx.globalAlpha=Math.sin(t*Math.PI)*.4*a;ctx.drawImage(sm,X+Math.sin(t*3+k*2+i)*4+t*7-w/2,Y-4-t*42-w/2,w,w)}ctx.restore()}return 1}
  if(o==47||o==3)return put(ctx,'fcol',(h*3)|0,X,Y,0);
  if(o==2)return put(ctx,'frock',(h*4)|0,X,Y+4,0);
  if(o==20)return put(ctx,'ftree',(h*3)|0,X,Y,f);
  return null}

/* ---------- draw hook ---------- */
let DPR_MOB=false;
function draw(ctx,o,i,j,X,Y,a,time,lights,LQ,MOBILE){
  if(window.FIREART&&drawArt(ctx,o,i,j,X,Y,a,time,lights,LQ,MOBILE))return true;
  const h=H32(i,j,3);
  if(o==44){const k=(h*3)|0,v=(H32(i,j,5)*2)|0,s=k==0?ribcage(v):k==1?skull(v):tailClaw(v);ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay,s.w,s.h);
    if(k==1&&lights){const f=.7+.3*Math.sin(time*1.7+i);lights.push([X+(v?-4:4),Y-17,34,'255,120,40',.22*f])}return true}
  if(o==45){const v=(h*3)|0,s=clutch(v);ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay,s.w,s.h);
    if(LQ<2){const p=.5+.5*Math.sin(time*(1.3+h)+i*1.7),gs=clutchGlow(v);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*(.1+.4*p);ctx.drawImage(gs.c,X-gs.ax,Y-gs.ay,gs.w,gs.h);ctx.restore()}
    if(lights)lights.push([X,Y-16,60,'255,120,40',.3+.12*Math.sin(time*1.5+i)]);return true}
  if(o==46){const v=(h*2)|0,s=vent(v);ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay,s.w,s.h);
    if(lights)lights.push([X,Y-4,48,'255,110,30',.28+.1*Math.sin(time*2.3+j)]);
    if(LQ<2){const sm=smoke(),n=MOBILE?2:3;ctx.save();for(let k=0;k<n;k++){const t=((time*.32+h*7+k/n)%1),y=Y-6-t*70,x=X+Math.sin(t*3+k*2+i)*6+t*10,w=14+t*34,al=Math.sin(t*Math.PI)*.75*a;ctx.globalAlpha=al;ctx.drawImage(sm,x-w/2,y-w/2,w,w)}
      if(!MOBILE){ctx.globalCompositeOperation='lighter';const gw=glow();for(let k=0;k<2;k++){const t=((time*.6+h*5+k*.5)%1);ctx.globalAlpha=(1-t)*.8*a;const sz=3+2*(1-t);ctx.drawImage(gw,X+Math.sin(t*9+k*3)*5-sz/2,Y-6-t*34-sz/2,sz,sz)}}ctx.restore()}return true}
  if(o==47||o==3){const s=columns(((h*3)|0));ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay,s.w,s.h);return true}
  if(o==2){const s=boulder((h*4)|0);ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay+4,s.w,s.h);return true}
  if(o==20){const s=burnt((h*3)|0);ctx.drawImage(CQ(s.c),X-s.ax,Y-s.ay,s.w,s.h);if(lights&&h<.5)lights.push([X,Y-60,26,'255,120,40',.14]);return true}
  return false}

/* ---------- baked ground detail: glowing magma cracks, obsidian shards, ash drifts, bone chips ---------- */
/* painted lava cracks (fcrack3; ?crack=1 and ?crack=2 show the earlier versions): same places as the drawn lines. Each takes the middle, direction and length of its line, turned in the ground
   plane (y doubled) so it lies flat in the 2:1 view; the shape nearest in direction wins, with a little chance so neighbours differ.
   The ground bake only notes where they are (CR); cracks() draws the ones on screen from the 2x art, because the phone's ground is baked at .8x */
const CR=new Map(),FCK=()=>FA(window.FIRECRK||'fcrack3');
function crackFit(L,p,h){const a=p[0],b=p[p.length-1];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
  const dx=b[0]-a[0],dy=(b[1]-a[1])*2,len=Math.max(Math.hypot(dx,dy),Math.hypot(x1-x0,(y1-y0)*2)*.8),an=Math.atan2(dy,dx),half=t=>{t%=Math.PI;return t>Math.PI/2?t-Math.PI:t<-Math.PI/2?t+Math.PI:t};
  let best=null,bc=1e9;for(let k=0;k<8;k++)for(const f of[1,-1]){const s=L[k],d=half(an-f*s.an),c=Math.abs(d)+Math.abs(Math.log(len/s.len))*.5+(h*(k*2+(f<0?1:0)+3)*7.31)%1*.9+(k==7&&Math.abs(d)>.45?1:0)/* the two-piece one only looks right near its own direction */;if(c<bc){bc=c;best=[s,f,d]}}
  const[s,f,d]=best,z=Math.max(.55,Math.min(1.08,len/s.len)),t=Math.max(z,.68)*(1.2-.35*Math.abs(Math.sin(d+f*s.an)));/* a line running up the screen shows its full width, so it is kept slimmer */
  /* flat = view(1,.5) * turn to the line * (z along, t across) * the art's own direction undone * flip * un-view(1,2) */
  const m=new DOMMatrix([1,0,0,.5,0,0]).rotateSelf((d+f*s.an)*180/Math.PI).scaleSelf(z,t).rotateSelf(-f*s.an*180/Math.PI).scaleSelf(f,2);
  return{s,k:L.indexOf(s),x:(x0+x1)/2,y:(y0+y1)/2,bx:Math.min(0,m.a*s.w)+Math.min(0,m.c*s.h)-m.a*s.fx-m.c*s.fy,by:Math.min(0,m.b*s.w)+Math.min(0,m.d*s.h)-m.b*s.fx-m.d*s.fy,bw:Math.abs(m.a*s.w)+Math.abs(m.c*s.h),bh:Math.abs(m.b*s.w)+Math.abs(m.d*s.h)/* its box on screen */,a:m.a,b:m.b,c:m.c,d:m.d}}
/* crack k with its overlays already painted in (n: night level 0..3, h: orange thread), kept as one picture so each crack stays one draw */
const CB={};
function crackPic(L,k,n,h){if(!n&&!h)return L[k];const id=k+':'+n+':'+h;let b=CB[id];if(b)return b;b=CB[id]=document.createElement('canvas');b.width=L[k].c.width;b.height=L[k].c.height;
  const g=b.getContext('2d');g.drawImage(L[k].c,0,0);if(n){g.globalAlpha=n/3*.75;g.drawImage(L[k+16].c,0,0)}if(h){g.globalAlpha=1;g.drawImage(L[k+8].c,0,0)}return CB[id]={c:b}}
/* On a phone the 20 or so small pictures cost 2 ms a frame (S26 Ultra, b531), so the cracks are kept as one ready-made layer, a little bigger than the screen,
   painted again only when the camera leaves it. Same strokes, same pixels. ?crklayer=0 = each crack every frame, as in b531 */
window.CRKLAYER=!/[?&]crklayer=0\b/.test(location.search);
let CY=null;
function crackPaint(ctx,o,L,nl,three){const{camX,camY,W,H,vx,vy}=o,M=ctx.getTransform();
  for(const e of CR.values()){if(e.L!=L){e.L=L;e.F=crackFit(L,e.p,e.h);e.o=three&&Math.hypot(e.F.x-vx,(e.F.y-vy)*2)<440?1:0}const F=e.F,X=F.x-camX,Y=F.y-camY;if(X+F.bx>W||X+F.bx+F.bw<0||Y+F.by>H||Y+F.by+F.bh<0)continue;
    ctx.setTransform(M);ctx.transform(F.a,F.b,F.c,F.d,X,Y);const s=F.s;ctx.drawImage((three?crackPic(L,F.k,nl,e.o):s).c,-s.fx,-s.fy,s.w,s.h)}
  ctx.setTransform(M)}
function cracks(ctx,o){const L=FCK();if(!L||!CR.size)return;const{camX,camY,W,H,NK=0}=o,three=L.length>8,nl=Math.round(Math.max(0,Math.min(1,NK))*3);/* fcrack3: + the orange thread within 11 tiles of the volcano, + the red middle once more as night falls (plain paint, no glow) */
  if(!window.CRKLAYER){crackPaint(ctx,o,L,nl,three);return}
  const S=ctx.getTransform().a,cx=Math.round(camX*S),cy=Math.round(camY*S),w=Math.ceil(W*S),h=Math.ceil(H*S),m=Math.round(96*S);let l=CY;/* whole screen pixels, so the layer is copied as it is */
  if(!l||l.L!=L||l.nl!=nl||l.S!=S||l.n!=CR.size||l.w!=w||l.h!=h||Math.abs(cx-l.cx)>m||Math.abs(cy-l.cy)>m){
    if(!l||l.w!=w||l.h!=h||l.m!=m){const c=document.createElement('canvas');c.width=w+2*m;c.height=h+2*m;l=CY={c,g:c.getContext('2d')}}
    Object.assign(l,{L,nl,S,n:CR.size,w,h,m,cx,cy});const g=l.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,l.c.width,l.c.height);g.setTransform(S,0,0,S,0,0);
    crackPaint(g,{...o,camX:(cx-m)/S,camY:(cy-m)/S,W:l.c.width/S,H:l.c.height/S},L,nl,three)}
  const dx=l.cx-cx,dy=l.cy-cy,T=ctx.getTransform();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(l.c,m-dx,m-dy,w,h,0,0,w,h);ctx.setTransform(T)}
function ground(g,E){const{N,HW,HH,OX,ISL,T,TY}=E,IC=E.islCls;if(!ISL||!IC)return;
  const i0=Math.max(0,(E.BI0|0)-2),i1=Math.min(N,(E.BI1==null?N:E.BI1)+2),j0=Math.max(0,(E.BJ0|0)-2),j1=Math.min(N,(E.BJ1==null?N:E.BJ1)+2);
  const P=(u,v)=>[(u-v)*HW+OX,(u+v)*HH];let any=false;
  for(let j=j0;j<j1&&!any;j++)for(let i=i0;i<i1;i++)if(ISL[j*N+i]==1){any=true;break}
  if(!any)return;g.save();g.lineJoin='round';g.lineCap='round';
  const cracks=[];
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const q=j*N+i;if(ISL[q]!=1)continue;const c=IC(q);if(c<0||c==18||c<16&&c!=6||T[q]==TY.LAVA)continue;
    const h=H32(i,j,101),h2=H32(i,j,103),h3=H32(i,j,107);
    let lv=false;for(let b=-1;b<=1&&!lv;b++)for(let a=-1;a<=1;a++){const x=i+a,y=j+b;if(x>=0&&y>=0&&x<N&&y<N&&T[y*N+x]==TY.LAVA){lv=true;break}}
    if(h<(c==16?.065:c==17?.028:.035)||lv&&h<.22){const r=rng((i*7919+j*104729)>>>0||1);let u=i+r(),v=j+r(),a=r()*TAU;const pts=[[u,v]];const n=4+(r()*4|0);
      for(let k=0;k<n;k++){a+=(r()-.5)*1.4;const l=.32+r()*.42;u+=Math.cos(a)*l;v+=Math.sin(a)*l;pts.push([u,v])}
      const br=[];if(r()<.6){const m=pts[1+(r()*(pts.length-2)|0)];let bu=m[0],bv=m[1],ba=a+(r()<.5?1.2:-1.2);br.push([bu,bv]);for(let k=0;k<2;k++){bu+=Math.cos(ba)*.3;bv+=Math.sin(ba)*.3;br.push([bu,bv])}}
      cracks.push([pts.map(p=>P(p[0],p[1])),br.map(p=>P(p[0],p[1])),.7+r()*.5]);if(!CR.has(q))CR.set(q,{h:h2,p:pts.map(p=>[(p[0]-p[1])*HW,(p[0]+p[1])*HH])})}
    /* litter */
    const X0=(i-j)*HW+OX,Y0=(i+j)*HH+HH,at=k=>{const u=(H32(i,j,130+k)-.5)*1.2,v=(H32(i,j,140+k)-.5)*1.2;return[X0+(u-v)*HW*.5,Y0+(u+v)*HH*.5]};
    if(h2<.2){const[x,y]=at(0),s=1+h3*1.4;g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(x+1,y+1,3.4*s,1.4*s,0,0,TAU);g.fill();g.fillStyle=LG(g,x-3*s,y-3*s,x+3*s,y+1,['#3a3440','#0a080c']);poly(g,[[x-3*s,y+.6*s],[x-1*s,y-3.2*s],[x+2.6*s,y-1.4*s],[x+3*s,y+.8*s]]);g.fill();g.strokeStyle='rgba(220,210,255,.55)';g.lineWidth=.5;g.beginPath();g.moveTo(x-2.6*s,y+.3*s);g.lineTo(x-1*s,y-3*s);g.stroke()}
    if(h3<.16){const[x,y]=at(1),w=6+h*8;g.fillStyle=RG(g,x,y,w,['rgba(120,108,102,.3)','rgba(100,90,86,0)']);g.save();g.translate(x,y);g.scale(1,.5);g.beginPath();g.arc(0,0,w,0,TAU);g.restore();g.fill()}
    if(c!=16&&H32(i,j,111)<.035){const[x,y]=at(2),a=H32(i,j,113)*3;g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#4a3e34';g.lineWidth=2.4;g.beginPath();g.moveTo(-5,0);g.quadraticCurveTo(0,-2,5,0);g.stroke();g.strokeStyle='#cbbd9e';g.lineWidth=1.5;g.beginPath();g.moveTo(-5,-.4);g.quadraticCurveTo(0,-2.4,5,-.4);g.stroke();g.fillStyle='#d8cbae';g.beginPath();g.arc(-5,-.4,1.3,0,TAU);g.arc(5,-.4,1.3,0,TAU);g.fill();g.restore()}
    if(lv&&h2>.55){const[x,y]=at(3);g.fillStyle=RG(g,x,y,10,['rgba(20,6,2,.35)','rgba(20,6,2,0)']);g.fillRect(x-10,y-10,20,20)}}
  if(FCK()){g.restore();return}/* the painted ones are drawn live by cracks() */
  const st=(pts,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
  for(const[p,b,w]of cracks){st(p,4.4*w,'rgba(8,3,1,.7)');st(p,2.6*w,'rgba(40,8,2,.9)');if(b.length)st(b,2.6*w,'rgba(8,3,1,.7)')}
  g.globalCompositeOperation='lighter';
  for(const[p,b,w]of cracks){st(p,12*w,'rgba(255,60,10,.05)');st(p,6*w,'rgba(255,70,10,.08)');st(p,2.1*w,'rgba(255,90,20,.6)');st(p,.9*w,'rgba(255,205,110,.65)');if(b.length){st(b,1.4*w,'rgba(255,90,20,.6)');st(b,.5*w,'rgba(255,200,110,.5)')}}
  g.restore()}

/* ---------- atmosphere over the island (screen space, world-anchored particles) ---------- */
const AT={em:[],ash:[],grad:null,gH:0};
function grads(H){if(AT.grad&&AT.gH==H)return AT.grad;const mk=(st)=>{const c=document.createElement('canvas');c.width=2;c.height=128;const g=c.getContext('2d');g.fillStyle=LG(g,0,0,0,128,st);g.fillRect(0,0,2,128);return c};
  AT.gH=H;return AT.grad={top:mk(['rgba(26,6,2,.42)','rgba(40,10,4,.16)','rgba(40,10,4,0)']),bot:mk(['rgba(255,70,10,0)','rgba(255,80,15,.08)','rgba(255,110,30,.22)'])}}
function atmo(ctx,o){const{W,H,time,dt,LQ,MOBILE,NK=0,camX,camY}=o;const gr=grads(H),pulse=.85+.15*Math.sin(time*.7);
  ctx.save();ctx.globalAlpha=1-.4*NK;ctx.drawImage(gr.top,0,0,W,H*.34);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=pulse*(LQ>=2?.6:1);ctx.drawImage(gr.bot,0,H*.55,W,H*.45);
  /* embers: born low on the screen, rising and swaying, flickering out */
  const nE=LQ>=2?10:MOBILE?22:44,gw=glow();
  while(AT.em.length<nE)AT.em.push({x:0,y:0,t:9,l:0});
  for(const e of AT.em){e.t+=dt;if(e.t>e.l||e.x-camX<-40||e.x-camX>W+40){e.x=camX+Math.random()*W;e.y=camY+H*(.35+Math.random()*.75);e.t=0;e.l=2.5+Math.random()*4;e.vy=-(16+Math.random()*30);e.s=1.4+Math.random()*2.4;e.ph=Math.random()*9;e.vx=(Math.random()-.5)*10}
    e.y+=e.vy*dt;e.x+=(e.vx+Math.sin(time*1.6+e.ph)*9)*dt;const u=e.t/e.l,al=Math.min(1,u*5)*(1-u)*(.6+.4*Math.sin(time*13+e.ph));if(al<=0)continue;
    const sz=e.s*(4.2-u*1.6);ctx.globalAlpha=al;ctx.drawImage(gw,e.x-camX-sz/2,e.y-camY-sz/2,sz,sz)}
  /* ash: grey flakes drifting down on the wind */
  ctx.globalCompositeOperation='source-over';const nA=LQ>=2?8:MOBILE?16:30;
  while(AT.ash.length<nA)AT.ash.push({x:camX+Math.random()*W,y:camY+Math.random()*H,s:.8+Math.random()*1.6,ph:Math.random()*9,a:.25+Math.random()*.35});
  for(const f of AT.ash){f.y+=(10+f.s*5)*dt;f.x+=(7+Math.sin(time*.8+f.ph)*8)*dt;let sx=f.x-camX,sy=f.y-camY;if(sx<-20||sx>W+20||sy<-20||sy>H+20){f.x=camX+Math.random()*W;f.y=camY-10+(sy>H+20?0:Math.random()*H);sx=f.x-camX;sy=f.y-camY}
    ctx.globalAlpha=f.a*(1-.5*NK);ctx.fillStyle=f.ph>4.5?'#8a7c76':'#5a4e4a';ctx.save();ctx.translate(sx,sy);ctx.rotate(time*1.3+f.ph);ctx.fillRect(-f.s,-f.s*.5,f.s*2,f.s);ctx.restore()}
  ctx.restore()}

window.FIRENEST={draw,put,ground,cracks,atmo,version:384};
})();
