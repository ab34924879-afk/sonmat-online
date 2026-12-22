/* 손맛 온라인 · 던전 층 계단 (STAIRS): 위층 계단과 아래층 계단을 던전마다 다른 모습으로 새로 그립니다.
   위층: 돌 난간이 양쪽에 붙은 계단이 뒤쪽의 아치문(위층에서 빛이 새어 내려옴)으로 올라갑니다.
   아래층: 낮은 난간을 두른 계단 구멍, 계단이 앞쪽으로 내려가다 어둠 속으로 사라지고 아래에서 은은한 빛이 올라옵니다.
   던전별 테마: 1 어둠의 지하던전(검보라 현무암, 보랏빛 룬·불꽃), 2 용기의 탑(사암, 금장식, 붉은 카펫, 황금 화로),
   3 솔빛 던전(거친 돌 + 갱도 목재 틀, 등불, 광맥 빛), 4 서리 던전(서리 낀 청회색 돌, 눈, 고드름, 얼음 수정).
   움직이지 않는 부분은 테마마다 한 번만 그려 두고(2배 해상도), 불꽃·빛·티끌만 매 프레임 가볍게 그립니다. 폰 부담 없음.
   index.html의 drawStairs에서 STAIRS.draw(...)를 부릅니다. 이 파일이 없으면 예전 그림 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,S2=2,HW=32,HH=16,UL=45.25;
const PJ=(u,v,z=0)=>[(u-v)*HW,(u+v)*HH-z];
const LG=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const RG=(g,x,y,r,st)=>{const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q};
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const C=(c,k,a)=>{const r=Math.min(255,c[0]*k|0),g=Math.min(255,c[1]*k|0),b=Math.min(255,c[2]*k|0);return a==null?`rgb(${r},${g},${b})`:`rgba(${r},${g},${b},${a})`};
const path=(g,pts)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath()};
const poly=(g,pts,f,s,lw)=>{path(g,pts);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const quad=(u0,u1,v0,v1,z)=>[PJ(u0,v0,z),PJ(u1,v0,z),PJ(u1,v1,z),PJ(u0,v1,z)];

/* themes: stone colour, top (lit) colour, accent glow, and what the trim is made of */
const TH={
  1:{st:[84,74,98],tp:[112,102,128],mort:[22,16,30],glow:'176,120,255',gIn:['#3a2260','#140a24'],fx:'flame',fl:['rgba(120,50,220,.9)','rgba(170,110,255,.95)','rgba(230,200,255,.9)']},
  2:{st:[166,140,100],tp:[204,180,136],mort:[60,46,30],glow:'255,206,120',gIn:['#ffe2a0','#6a4420'],fx:'flame',fl:['rgba(200,70,20,.92)','rgba(245,140,40,.95)','rgba(255,214,120,.95)'],gold:'#d9b056',rug:[150,30,34]},
  3:{st:[116,108,96],tp:[146,138,122],mort:[36,30,24],glow:'255,196,120',gIn:['#e8b070','#3a2414'],fx:'lantern',wood:[118,82,48]},
  4:{st:[116,132,150],tp:[166,182,198],mort:[34,42,54],glow:'150,220,255',gIn:['#dff4ff','#2a4a6a'],fx:'crystal',snow:'rgb(240,247,252)'}};

const cache={};
function spr(key,w,h,ax,ay,fn){if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=w*S2;c.height=h*S2;const g=c.getContext('2d');g.scale(S2,S2);g.translate(ax,ay);g.lineJoin='round';g.lineCap='round';const fx=[];fn(g,fx);return cache[key]={c,w,h,ax,ay,fx,plain:/p$/.test(key)}}

/* a vertical face from (u0,v0) to (u1,v1) standing on z0: draws in face space, x along the face in px, y down (so a height h is y=-h) */
function faceV(g,u0,v0,u1,v1,z0,fn){const p0=PJ(u0,v0,z0),p1=PJ(u1,v1,z0),L=Math.hypot(u1-u0,v1-v0)*UL;g.save();g.transform((p1[0]-p0[0])/L,(p1[1]-p0[1])/L,0,1,p0[0],p0[1]);fn(L);g.restore()}
/* dressed stone courses inside a face whose top runs from h0 (x=0) to h1 (x=L) */
function masonry(g,L,h0,h1,col,mort,r,o={}){const row=o.row||6,sh=o.sh||1,bw=o.bw||[8,15],Hm=Math.max(h0,h1);
  g.save();path(g,[[0,0],[L,0],[L,-h1],[0,-h0]]);g.clip();g.fillStyle=C(mort,1);g.fillRect(-1,-Hm-1,L+2,Hm+2);
  let n=0;for(let y=0;y<Hm;y+=row,n++){const rh=Math.min(row,Hm-y);let x=n%2?-r()*bw[0]:0;
    while(x<L){const w=bw[0]+r()*(bw[1]-bw[0]),k=sh*(o.rough?.74+r()*.42:.84+r()*.26),y0=-y-rh;
      g.fillStyle=C(col,k);if(o.rough){g.beginPath();g.moveTo(x+.6+r()*.8,y0+.5+r()*.6);g.lineTo(x+w-.6-r()*.8,y0+.5+r()*.6);g.lineTo(x+w-.5-r()*.6,-y-.5);g.lineTo(x+.5+r()*.6,-y-.5);g.closePath();g.fill()}else g.fillRect(x+.55,y0+.55,w-1.1,rh-1.1);
      g.fillStyle='rgba(255,250,240,.13)';g.fillRect(x+.6,y0+.6,w-1.2,.7);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x+.6,-y-1.4,w-1.2,.8);
      if(r()<.16){g.fillStyle='rgba(0,0,0,.28)';g.beginPath();const cx=x+r()*w,cy=y0+r()*rh;g.moveTo(cx,cy);g.lineTo(cx+1.6,cy+.4);g.lineTo(cx+.4,cy+1.4);g.fill()}
      x+=w}}
  for(let k=0;k<(L*Hm)/30;k++){g.fillStyle=r()<.5?'rgba(0,0,0,.16)':'rgba(255,255,255,.08)';g.fillRect(r()*L,-r()*Hm,.6,.6)}
  if(o.ao!==0){g.fillStyle=LG(g,0,0,0,-Math.min(16,Hm),['rgba(0,0,0,'+(o.ao||.32)+')','rgba(0,0,0,0)']);g.fillRect(-1,-Hm-1,L+2,Hm+2)}
  if(o.after)o.after(L,Hm);
  g.restore()}
/* a continuous band of snow along a coping, from screen point a to b, with soft lumps and a lit crest */
function snowBand(g,a,b,w,r,col){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
  const n=Math.max(3,Math.hypot(b[0]-a[0],b[1]-a[1])/5|0);g.fillStyle=col;for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;g.beginPath();g.ellipse(x+(r()-.5)*1.4,y-.3,w*.45+r()*1.2,w*.36+r()*.6,0,0,TAU);g.fill()}
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.8;g.beginPath();g.moveTo(a[0],a[1]-w*.32);g.lineTo(b[0],b[1]-w*.32);g.stroke();
  g.strokeStyle='rgba(120,160,200,.35)';g.lineWidth=.7;g.beginPath();g.moveTo(a[0],a[1]+w*.42);g.lineTo(b[0],b[1]+w*.42);g.stroke()}
function drift(g,x,y,rx,ry,col,a){g.save();g.translate(x,y);g.scale(1,ry/rx);g.fillStyle=RG(g,0,0,rx,[col.replace('rgb','rgba').replace(')',','+a+')'),col.replace('rgb','rgba').replace(')',','+a*.8+')'),col.replace('rgb','rgba').replace(')',',0)')]);g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()}
/* a plank face (mine timber) */
function planks(g,L,h,col,r){g.fillStyle=LG(g,0,-h,0,0,[C(col,1.08),C(col,.8)]);g.fillRect(0,-h,L,h);g.strokeStyle='rgba(30,18,8,.55)';g.lineWidth=.5;for(let k=0;k<L/3;k++){const y=-r()*h;g.beginPath();g.moveTo(r()*L,y);g.lineTo(r()*L,y+(r()-.5)*.6);g.stroke()}
  g.strokeStyle='rgba(20,12,6,.8)';g.lineWidth=.7;g.strokeRect(0,-h,L,h);if(L>7){g.fillStyle="#2a2a2e";for(const x of[2.2,L-2.2])g.fillRect(x-.6,-h/2-.6,1.2,1.2)}}

/* a top surface between u0..u1, v0..v1 at z, split in slabs along `along` ('u' or 'v') */
function slabs(g,u0,u1,v0,v1,z,col,r,along,n,o={}){const cuts=[0];for(let k=1;k<n;k++)cuts.push(k/n+(r()-.5)*.5/n);cuts.push(1);
  for(let k=0;k<n;k++){const a=cuts[k],b=cuts[k+1];const pts=along=='u'?quad(u0+(u1-u0)*a,u0+(u1-u0)*b,v0,v1,z):quad(u0,u1,v0+(v1-v0)*a,v0+(v1-v0)*b,z);
    poly(g,pts,C(col,(o.k||1)*(.88+r()*.2)),'rgba(0,0,0,.42)',.6)}
  for(let k=0;k<(o.dots||14);k++){const u=u0+r()*(u1-u0),v=v0+r()*(v1-v0),p=PJ(u,v,z);g.fillStyle=r()<.5?'rgba(0,0,0,.18)':'rgba(255,255,255,.12)';g.fillRect(p[0],p[1],.7,.5)}}

/* a square post standing at (u,v), half size s, height h; front (+v) and right (+u) faces show */
function post(g,u,v,s,h,T,r,o={}){const col=o.col||T.st,mort=o.mort||T.mort;
  if(o.wood){faceV(g,u-s,v+s,u+s,v+s,0,L=>planks(g,L,h,col,r));faceV(g,u+s,v+s,u+s,v-s,0,L=>{planks(g,L,h,col,r);g.fillStyle='rgba(0,0,0,.32)';g.fillRect(0,-h,L,h)});poly(g,quad(u-s,u+s,v-s,v+s,h),C(col,1.2),'rgba(20,12,6,.8)',.6);return}
  faceV(g,u-s,v+s,u+s,v+s,0,L=>masonry(g,L,h,h,col,mort,r,{row:7,bw:[L,L+1],sh:.86}));
  faceV(g,u+s,v+s,u+s,v-s,0,L=>masonry(g,L,h,h,col,mort,r,{row:7,bw:[L,L+1],sh:.62}));
  /* cap: wider slab with a lit top and a dark lip */const c=s+.035;
  faceV(g,u-c,v+c,u+c,v+c,h,L=>{g.fillStyle=C(T.tp,.8);g.fillRect(0,-3,L,3);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,-.8,L,.8)});
  faceV(g,u+c,v+c,u+c,v-c,h,L=>{g.fillStyle=C(T.tp,.58);g.fillRect(0,-3,L,3)});
  poly(g,quad(u-c,u+c,v-c,v+c,h+3),C(T.tp,1.04),'rgba(0,0,0,.45)',.6);
  if(T.gold){g.strokeStyle=T.gold;g.lineWidth=.9;g.beginPath();const a=PJ(u-c,v+c,h+.5),b=PJ(u+c,v+c,h+.5),d=PJ(u+c,v-c,h+.5);g.moveTo(...a);g.lineTo(...b);g.lineTo(...d);g.stroke()}}

/* what stands on a post: a bowl for a flame, a crystal cluster, or a lantern bracket. Returns the fx anchor (sprite space). */
function crown(g,fx,u,v,h,T,th,r,big){const p=PJ(u,v,h);
  if(T.fx=='flame'){/* iron (or bronze) bowl on a short stem */const w=big?6:4.6;g.fillStyle=th==2?'#6a4a22':'#2a2430';g.fillRect(p[0]-1.2,p[1]-4,2.4,4);
    g.fillStyle=LG(g,p[0]-w,0,p[0]+w,0,th==2?['#8a6428','#e0b460','#6a4a1a']:['#2a2432','#5a5068','#1e1a24']);g.beginPath();g.moveTo(p[0]-w,p[1]-6.5);g.quadraticCurveTo(p[0],p[1]-.5,p[0]+w,p[1]-6.5);g.closePath();g.fill();
    g.fillStyle=th==2?'#f0cc78':'#6e6480';g.beginPath();g.ellipse(p[0],p[1]-6.5,w,1.6,0,0,TAU);g.fill();g.fillStyle=th==2?'rgba(255,150,40,.9)':'rgba(150,80,230,.9)';g.beginPath();g.ellipse(p[0],p[1]-6.6,w-1.2,1,0,0,TAU);g.fill();
    fx.push({k:'flame',x:p[0],y:p[1]-6.8,s:big?1:.75})}
  else if(T.fx=='crystal'){/* a cluster of ice prisms, frosted at the base */const bl=[[-2.6,9,-.35,2.2],[2.4,8,.3,2],[0,14,.05,2.6],[-.8,6,-.7,1.6],[1.6,5,.75,1.5]];
    for(const[dx,hh,a,w]of bl){const bx=p[0]+dx,by=p[1]-1,tx=bx+Math.sin(a)*hh*(big?1.2:.9),ty=by-Math.cos(a)*hh*(big?1.2:.9);
      g.fillStyle=LG(g,bx-w,ty,bx+w,by,['rgba(245,252,255,.98)','rgba(150,210,245,.92)','rgba(60,130,190,.92)']);g.beginPath();g.moveTo(bx-w,by);g.lineTo(tx-w*.3,ty+2);g.lineTo(tx,ty);g.lineTo(tx+w*.35,ty+2);g.lineTo(bx+w,by);g.closePath();g.fill();
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=.5;g.beginPath();g.moveTo(bx,by);g.lineTo(tx,ty);g.stroke()}
    g.fillStyle=T.snow;g.beginPath();g.ellipse(p[0],p[1]-.6,5,1.8,0,0,TAU);g.fill();
    fx.push({k:'crystal',x:p[0],y:p[1]-8,s:big?1:.75})}
  else{/* lantern on an iron hook arm */g.strokeStyle='#2a2420';g.lineWidth=1.1;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],p[1]-5);g.lineTo(p[0]+5,p[1]-5);g.lineTo(p[0]+5,p[1]-3);g.stroke();
    const lx=p[0]+5,ly=p[1]+2;g.fillStyle='#2a2420';g.fillRect(lx-2.8,ly-5.6,5.6,1.4);g.fillRect(lx-2.8,ly+3.2,5.6,1.4);g.fillStyle='rgba(255,210,130,.85)';g.fillRect(lx-2.2,ly-4.2,4.4,7.4);g.strokeStyle='#2a2420';g.lineWidth=.5;g.strokeRect(lx-2.2,ly-4.2,4.4,7.4);g.beginPath();g.moveTo(lx,ly-4.2);g.lineTo(lx,ly+3.2);g.stroke();
    fx.push({k:'lantern',x:lx,y:ly-.5,s:big?1:.8})}}

/* ---------- 위층 계단: a walled stair climbing to an arched door ---------- */
const UP={SW:.56,WL:.82,F:.86,B:-.62,G:-.84,n:8,dz:6.2,GT:112,OW:.4};
function upSprite(th){const T=TH[th];return spr('up'+th,170,196,85,148,(g,fx)=>{const r=rng(7700+th*131),{SW,WL,F,B,G,n,dz,GT,OW}=UP,top=n*dz,d=(F-B)/n;
  const hW=v=>{/* parapet height: follows the steps' nosing line, 12 above it */const k=(F-v)/(F-B);return 14+k*(top-2)};
  /* contact shadow on the floor */g.save();g.fillStyle=RG(g,0,0,1,['rgba(0,0,0,.46)','rgba(0,0,0,0)']);g.translate(...PJ(0,-.05,0));g.scale(78,40);g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore();
  /* ---- the gate wall at the back ---- */
  const gh=GT;faceV(g,WL,B,WL,G,0,L=>masonry(g,L,gh,gh,T.st,T.mort,r,{sh:.6,rough:th==3}));
  faceV(g,-WL,B,WL,B,0,L=>{masonry(g,L,gh,gh,T.st,T.mort,r,{sh:.84,rough:th==3});
    const xc=L/2,ow=OW*UL,y0=-top,sp=-(top+30);
    /* the doorway: dark at the sides, lit from the floor above */
    g.save();g.beginPath();g.moveTo(xc-ow,y0);if(th==3){g.lineTo(xc-ow,sp-ow*.7);g.lineTo(xc+ow,sp-ow*.7)}else{g.lineTo(xc-ow,sp);g.arc(xc,sp,ow,Math.PI,0)}g.lineTo(xc+ow,y0);g.closePath();g.clip();
    g.fillStyle=LG(g,0,sp-ow,0,y0,[T.gIn[0],T.gIn[1]]);g.fillRect(xc-ow,sp-ow-2,ow*2,ow*2+40);
    g.fillStyle=LG(g,xc-ow,0,xc+ow,0,['rgba(0,0,0,.55)','rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(0,0,0,.5)']);g.fillRect(xc-ow,sp-ow-2,ow*2,ow*2+40);
    /* the stair carrying on up inside, a few steps vanishing into the light */
    for(let k=0;k<5;k++){const y=y0-k*5-3,w=ow*(1-k*.1);g.fillStyle=`rgba(${th==1?'60,40,90':th==4?'200,225,245':'255,230,180'},${.55-k*.08})`;g.fillRect(xc-w,y,w*2,2.2);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(xc-w,y+2.2,w*2,2.6)}
    g.restore();
    if(th==3){/* timber portal: two posts, a lintel and braces */const pw=4.5,lt=sp-ow*.7;g.fillStyle=LG(g,0,0,pw,0,[C(T.wood,1.15),C(T.wood,.7)]);
      for(const x of[xc-ow-pw+1,xc+ow-1]){g.fillRect(x,lt,pw,y0-lt);g.strokeStyle='rgba(20,12,6,.8)';g.lineWidth=.6;g.strokeRect(x,lt,pw,y0-lt);g.strokeStyle='rgba(40,24,10,.5)';for(let y=lt+4;y<y0;y+=5){g.beginPath();g.moveTo(x+1,y);g.lineTo(x+pw-1.4,y+1.2);g.stroke()}}
      g.fillStyle=LG(g,0,lt-6,0,lt,[C(T.wood,1.2),C(T.wood,.72)]);g.fillRect(xc-ow-pw-3,lt-6,ow*2+2*pw+6,6.4);g.strokeStyle='rgba(20,12,6,.85)';g.strokeRect(xc-ow-pw-3,lt-6,ow*2+2*pw+6,6.4);
      g.lineWidth=2.6;g.strokeStyle=C(T.wood,.85);g.beginPath();g.moveTo(xc-ow+1,lt+7);g.lineTo(xc-ow+7,lt);g.moveTo(xc+ow-1,lt+7);g.lineTo(xc+ow-7,lt);g.stroke();
      g.fillStyle='#2a2a2e';for(const x of[xc-ow-pw+2.5,xc+ow+1.5])for(const y of[lt-3,lt+6]){g.fillRect(x-.7,y-.7,1.4,1.4)}
      /* a little ore glinting in the rock face */for(let k=0;k<9;k++){const x=r()<.5?r()*(xc-ow-8):xc+ow+8+r()*(xc-ow-8),y=-top-r()*(gh-top-6);g.fillStyle='rgba(160,240,190,.75)';g.fillRect(x,y,1.2,1.2);g.fillStyle='rgba(160,240,190,.18)';g.beginPath();g.arc(x+.6,y+.6,2.6,0,TAU);g.fill()}
      fx.push({k:'door',x:0,y:0,face:[xc,(y0+lt)/2]})}
    else{/* voussoirs: a ring of wedge stones round the arch, with a keystone */const R0=ow,R1=ow+6.5,m=9;
      for(let k=0;k<m;k++){const a0=Math.PI+k/m*Math.PI,a1=Math.PI+(k+1)/m*Math.PI,kk=k==4;const r1=kk?R1+2.5:R1;
        g.fillStyle=C(T.tp,(kk?1.02:.86)+r()*.12);g.beginPath();g.moveTo(xc+Math.cos(a0)*R0,sp+Math.sin(a0)*R0);g.lineTo(xc+Math.cos(a0)*r1,sp+Math.sin(a0)*r1);g.lineTo(xc+Math.cos(a1)*r1,sp+Math.sin(a1)*r1);g.lineTo(xc+Math.cos(a1)*R0,sp+Math.sin(a1)*R0);g.closePath();g.fill();g.strokeStyle=C(T.mort,1,.9);g.lineWidth=.6;g.stroke()}
      /* jamb stones */for(const s of[-1,1])for(let y=y0,k=0;y>sp;y-=7.5,k++){const w=k%2?5:7,x=s<0?xc-ow-w:xc+ow;g.fillStyle=C(T.tp,.82+r()*.14);g.fillRect(x,Math.max(sp,y-7.5)+.5,w,Math.min(7.5,y-sp)-1);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(s<0?xc-ow-1:xc+ow,Math.max(sp,y-7.5),1,7.5)}
      const ky=sp-R1-1;
      if(T.gold){g.strokeStyle=T.gold;g.lineWidth=1;g.beginPath();g.arc(xc,sp,R1+.6,Math.PI,0);g.stroke();g.fillStyle=T.gold;g.beginPath();g.arc(xc,ky-1,3.4,0,TAU);g.fill();g.fillStyle='#fff0c0';g.beginPath();g.arc(xc-.8,ky-1.8,1.1,0,TAU);g.fill();
        for(let k=0;k<8;k++){const a=k/8*TAU;g.strokeStyle=T.gold;g.lineWidth=.8;g.beginPath();g.moveTo(xc+Math.cos(a)*4,ky-1+Math.sin(a)*4);g.lineTo(xc+Math.cos(a)*6,ky-1+Math.sin(a)*6);g.stroke()}
        /* gold band along the wall */g.fillStyle=T.gold;g.fillRect(0,-gh+6,L,1.2);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,-gh+7.2,L,.6)}
      if(th==1){/* rune carvings that glow faintly, and cracks */g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(170,110,255,.85)';g.font='bold 7px serif';g.textAlign='center';for(const[x,y,t]of[[xc,ky+1.5,'ᛟ'],[xc-ow-15,sp+4,'ᚱ'],[xc+ow+15,sp+4,'ᛉ']])g.fillText(t,x,y);g.restore();
        g.strokeStyle='rgba(10,6,16,.7)';g.lineWidth=.7;for(let k=0;k<4;k++){let x=r()*L,y=-gh+r()*20;g.beginPath();g.moveTo(x,y);for(let s=0;s<5;s++){x+=(r()-.5)*5;y+=3+r()*3;g.lineTo(x,y)}g.stroke()}
        /* cobweb in the upper corner */g.strokeStyle='rgba(220,220,235,.28)';g.lineWidth=.4;const cx=L-2,cy=-gh+2;for(let k=0;k<5;k++){const a=Math.PI/2+k/4*Math.PI/2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*14,cy+Math.sin(a)*14);g.stroke()}for(let s=4;s<14;s+=3.5){g.beginPath();for(let k=0;k<5;k++){const a=Math.PI/2+k/4*Math.PI/2;g.lineTo(cx+Math.cos(a)*s,cy+Math.sin(a)*s)}g.stroke()}}
      if(th==4){/* rime creeping up from the foot, icicles under the arch */g.fillStyle=LG(g,0,0,0,-30,['rgba(230,244,255,.45)','rgba(230,244,255,0)']);g.fillRect(0,-30,L,30);
        for(let k=0;k<9;k++){const a=Math.PI*1.12+k/8*Math.PI*.76,x=xc+Math.cos(a)*R0,y=sp+Math.sin(a)*R0,len=2+r()*6*(1-Math.abs(k-4)/5);g.fillStyle='rgba(225,245,255,.9)';g.beginPath();g.moveTo(x-1,y);g.lineTo(x,y+len);g.lineTo(x+1,y);g.fill()}}
      fx.push({k:'door',x:0,y:0,face:[xc,sp+4]})}
  });
  /* the door's light point, in sprite space */{const p=PJ(0,B,top+26);fx[fx.length-1].x=p[0];fx[fx.length-1].y=p[1]}
  /* gate top: coping and the theme's crest */
  faceV(g,-WL-.03,B+.03,WL+.03,B+.03,gh,L=>{g.fillStyle=C(T.tp,.82);g.fillRect(0,-4,L,4);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,-1,L,1)});
  faceV(g,WL+.03,B+.03,WL+.03,G-.03,gh,L=>{g.fillStyle=C(T.tp,.6);g.fillRect(0,-4,L,4)});
  slabs(g,-WL-.03,WL+.03,G-.03,B+.03,gh+4,T.tp,r,'u',5,{dots:10});
  if(th==4){/* snow cap and icicles along the front edge */poly(g,quad(-WL+.01,WL+.01,G-.01,B+.01,gh+4.6),T.snow);{const st=[];for(let k=0;k<=18;k++){const u=-WL-.02+k/18*(2*WL+.04);st.push(PJ(u,B+.03,gh+4.6-(k%2?1.6+r()*1.6:0)))}path(g,[PJ(-WL-.02,B+.03,gh+6),...st,PJ(WL+.02,B+.03,gh+6)]);g.fill();
    for(let k=0;k<=10;k++){const sd=PJ(WL+.03,B+.03-(B-G+.06)*k/10,gh+4.6-(k%2?1.4:0));g.beginPath();g.arc(sd[0],sd[1],1.4,0,TAU);g.fill()}
    g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.8;g.beginPath();g.moveTo(...PJ(-WL,(B+G)/2,gh+5.6));g.lineTo(...PJ(WL,(B+G)/2,gh+5.6));g.stroke()}
    for(let k=0;k<16;k++){const u=-WL+.04+r()*(2*WL-.08),p=PJ(u,B+.03,gh),len=3+r()*9;g.fillStyle=LG(g,0,p[1],0,p[1]+len,['rgba(240,250,255,.95)','rgba(160,215,245,.5)']);g.beginPath();g.moveTo(p[0]-1.3,p[1]-.5);g.lineTo(p[0]+.2,p[1]+len);g.lineTo(p[0]+1.3,p[1]-.5);g.fill()}}
  if(th==1){/* jagged merlons */for(const u of[-WL+.12,-.28,.28,WL-.12]){const p=PJ(u,(B+G)/2,gh+4);g.fillStyle=LG(g,p[0]-4,0,p[0]+4,0,[C(T.tp,.9),C(T.st,.6)]);g.beginPath();g.moveTo(p[0]-4.5,p[1]+1);g.lineTo(p[0]-1,p[1]-10);g.lineTo(p[0]+.5,p[1]-6);g.lineTo(p[0]+2,p[1]-12);g.lineTo(p[0]+4.5,p[1]+1);g.closePath();g.fill();g.strokeStyle='rgba(10,6,16,.6)';g.lineWidth=.5;g.stroke()}}
  if(th==2){/* stepped pediment with a gold finial */const p=PJ(0,B+.02,gh+4);g.fillStyle=LG(g,0,p[1]-10,0,p[1]+1,[C(T.tp,1.05),C(T.st,.85)]);g.beginPath();g.moveTo(p[0]-22,p[1]+1);g.lineTo(p[0],p[1]-10);g.lineTo(p[0]+22,p[1]+1);g.closePath();g.fill();g.strokeStyle=T.gold;g.lineWidth=1.1;g.stroke();g.fillStyle=T.gold;g.beginPath();g.arc(p[0],p[1]-3.2,1.8,0,TAU);g.fill();g.fillStyle=T.gold;g.beginPath();g.moveTo(p[0],p[1]-17);g.lineTo(p[0]+2.4,p[1]-9);g.lineTo(p[0]-2.4,p[1]-9);g.closePath();g.fill()}
  if(th==3){/* loose rock and a timber beam on top */for(let k=0;k<7;k++){const p=PJ(-WL+.1+r()*(2*WL-.2),(B+G)/2+(r()-.5)*.1,gh+4);g.fillStyle=C(T.st,.7+r()*.3);g.beginPath();g.ellipse(p[0],p[1]-1.5,3+r()*3,2+r()*1.4,0,0,TAU);g.fill()}}

  /* ---- left parapet: inner face, front end, coping ---- */
  const hF=hW(F),hB=hW(B);
  faceV(g,-SW,F,-SW,B,0,L=>{masonry(g,L,hF,hB,T.st,T.mort,r,{sh:.74,rough:th==3});if(th==4){g.fillStyle=LG(g,0,0,0,-16,['rgba(230,244,255,.4)','rgba(230,244,255,0)']);path(g,[[0,0],[L,0],[L,-hB],[0,-hF]]);g.fill()}});
  faceV(g,-WL,F,-SW,F,0,L=>masonry(g,L,hF,hF,T.st,T.mort,r,{sh:.86,bw:[L,L+1]}));
  const cope=(u0,u1)=>{const c=.03;faceV(g,u0-c,F+c,u1+c,F+c,hF,L=>{g.fillStyle=C(T.tp,.8);g.fillRect(0,-3,L,3);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,-.8,L,.8)});
    if(u1>0){/* outer side of the right coping */const p0=PJ(u1+c,F+c,hF),p1=PJ(u1+c,B,hB);poly(g,[p0,p1,[p1[0],p1[1]+3],[p0[0],p0[1]+3]],C(T.tp,.56))}
    const m=6;for(let k=0;k<m;k++){const v0=F+c-(F+c-B)*k/m,v1=F+c-(F+c-B)*(k+1)/m,z0=hF+(hB-hF)*(k/m)+3,z1=hF+(hB-hF)*((k+1)/m)+3;poly(g,[PJ(u0-c,v0,z0),PJ(u1+c,v0,z0),PJ(u1+c,v1,z1),PJ(u0-c,v1,z1)],C(T.tp,.96+r()*.12),'rgba(0,0,0,.4)',.55)}
    if(T.gold){g.strokeStyle=T.gold;g.lineWidth=.8;g.beginPath();g.moveTo(...PJ(u1+c,F+c,hF+.6));g.lineTo(...PJ(u1+c,B,hB+.6));g.stroke()}
    if(th==4){snowBand(g,PJ((u0+u1)/2,F,hF+3.6),PJ((u0+u1)/2,B,hB+3.6),5,r,T.snow);
      for(let k=0;k<5;k++){const t=.1+r()*.8,p=PJ(u1+c,F-(F-B)*t,hF+(hB-hF)*t),len=2+r()*5;g.fillStyle='rgba(225,245,255,.85)';g.beginPath();g.moveTo(p[0]-.9,p[1]);g.lineTo(p[0],p[1]+len);g.lineTo(p[0]+.9,p[1]);g.fill()}}};
  cope(-WL,-SW);

  /* ---- the steps, back to front ---- */
  for(let k=n-1;k>=0;k--){const vf=F-k*d,vb=vf-d,z=(k+1)*dz;
    /* tread */slabs(g,-SW,SW,vb,vf,z,T.tp,r,'u',th==2?2:3,{dots:12});
    if(T.rug){/* crimson runner with gold edges */const rw=.26;poly(g,quad(-rw,rw,vb,vf,z+.2),C(T.rug,1.05-k*.02));g.strokeStyle=T.gold;g.lineWidth=.7;for(const s of[-1,1]){g.beginPath();g.moveTo(...PJ(s*(rw-.03),vb,z+.25));g.lineTo(...PJ(s*(rw-.03),vf,z+.25));g.stroke()}}
    if(th==3){/* timber nosing with iron nails */poly(g,quad(-SW,SW,vf-.06,vf,z+.3),C(T.wood,1.05),'rgba(20,12,6,.7)',.5);g.fillStyle='#2a2a2e';for(const u of[-.4,0,.4]){const p=PJ(u,vf-.03,z+.3);g.fillRect(p[0]-.5,p[1]-.5,1,1)}}
    if(th==4){/* snow banked in the corners, a glassy sheen */g.save();path(g,quad(-SW,SW,vb,vf,z));g.clip();g.fillStyle=T.snow;for(const s of[-1,1]){const p=PJ(s*(SW-.02),vb+.04,z);g.beginPath();g.ellipse(p[0],p[1],9+r()*5,2.6+r()*1.2,s>0?.46:-.46,0,TAU);g.fill()}
      g.fillStyle='rgba(200,235,255,.16)';const p=PJ(0,(vb+vf)/2,z);g.beginPath();g.ellipse(p[0]+3,p[1],14,2,.46,0,TAU);g.fill();g.restore()}
    if(th==1&&r()<.6){/* a crack across the tread */g.strokeStyle='rgba(12,8,18,.6)';g.lineWidth=.6;let u=-SW+r()*2*SW;g.beginPath();g.moveTo(...PJ(u,vb,z));for(let s=1;s<=4;s++){u+=(r()-.5)*.12;g.lineTo(...PJ(u,vb+d*s/4,z))}g.stroke()}
    /* nosing: a lit front edge */g.strokeStyle='rgba(255,250,236,.32)';g.lineWidth=1;g.beginPath();g.moveTo(...PJ(-SW,vf,z));g.lineTo(...PJ(SW,vf,z));g.stroke();
    /* riser */faceV(g,-SW,vf,SW,vf,z-dz,L=>{masonry(g,L,dz,dz,T.st,T.mort,r,{row:dz,bw:[12,22],sh:.72,ao:.22,rough:th==3});
      if(T.rug){const rw=.26*UL;g.fillStyle=C(T.rug,.78);g.fillRect(L/2-rw,-dz,rw*2,dz);g.fillStyle=T.gold;g.fillRect(L/2-rw,-dz,.8,dz);g.fillRect(L/2+rw-.8,-dz,.8,dz);g.fillStyle='rgba(255,220,140,.35)';g.fillRect(L/2-rw,-dz,rw*2,.7)}
      if(th==4){g.fillStyle='rgba(235,246,255,.3)';g.fillRect(0,-dz,L,1.2)}})}
  /* light from the door falling on the upper steps */g.save();g.globalCompositeOperation='lighter';{const p=PJ(0,B+.22,top-4);g.fillStyle=RG(g,p[0],p[1],34,[`rgba(${T.glow},.2)`,`rgba(${T.glow},0)`]);g.beginPath();g.ellipse(p[0],p[1],34,18,0,0,TAU);g.fill()}g.restore();

  const under=document.createElement('canvas');under.width=g.canvas.width;under.height=g.canvas.height;under.getContext('2d').drawImage(g.canvas,0,0);
  /* ---- right parapet: outer face, front end, coping ---- */
  faceV(g,WL,F,WL,B,0,L=>{masonry(g,L,hF,hB,T.st,T.mort,r,{sh:.6,rough:th==3});if(th==4){g.fillStyle=LG(g,0,0,0,-18,['rgba(230,244,255,.38)','rgba(230,244,255,0)']);path(g,[[0,0],[L,0],[L,-hB],[0,-hF]]);g.fill()}
    if(th==3){/* timber props against the rock */for(const t of[.3,.72]){const x=t*L;g.fillStyle=C(T.wood,.8);const h=hF+(hB-hF)*t;g.fillRect(x-2,-h,4,h);g.strokeStyle='rgba(20,12,6,.7)';g.lineWidth=.5;g.strokeRect(x-2,-h,4,h)}}});
  faceV(g,SW,F,WL,F,0,L=>masonry(g,L,hF,hF,T.st,T.mort,r,{sh:.86,bw:[L,L+1]}));
  cope(SW,WL);
  /* ---- newel posts at the foot, with the theme's light on top ---- */
  const ph=hF+12,pu=(SW+WL)/2;
  for(const s of[-1,1]){const w=th==3;post(g,s*pu,F+.02,w?.075:.14,w?ph+8:ph,T,r,{wood:w,col:w?T.wood:null});crown(g,fx,s*pu,F+.02,(w?ph+8:ph)+(w?0:3),T,th,r,true)}
  if(th==4){/* a drift of snow at the foot of the stair */for(let k=0;k<5;k++){const p=PJ(-WL+r()*2*WL,F+.12+r()*.1,0);drift(g,p[0],p[1],10+r()*8,4+r()*2,T.snow,.7)}}
  if(th==3){/* loose rubble at the foot */for(let k=0;k<6;k++){const p=PJ((r()<.5?-1:1)*(WL+.06+r()*.12),F-r()*1.2,0);g.fillStyle=C(T.st,.6+r()*.3);g.beginPath();g.ellipse(p[0],p[1]-1.2,2+r()*2.4,1.4+r()*1.2,0,0,TAU);g.fill()}}
  fx.rail=overlay(g.canvas,under,(85-22)*S2);
})}
/* what was painted since `under` was copied, right of x0: the near-side railing with its post, to be shown again in front of someone on the steps */
function overlay(now,under,x0){const w=now.width,h=now.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(now,0,0);
  const a=g.getImageData(0,0,w,h),A=a.data,B=under.getContext('2d').getImageData(0,0,w,h).data;
  for(let i=0;i<A.length;i+=4)if((i>>2)%w<x0||A[i]===B[i]&&A[i+1]===B[i+1]&&A[i+2]===B[i+2]&&A[i+3]===B[i+3])A[i+3]=0;
  g.putImageData(a,0,0);return c}

/* ---------- 아래층 계단: a railed well with steps going down toward you into the dark ---------- */
const DN={A:.7,R:1,n:10,dz:5.6,PH:9};
function downSprite(th,plain){const T=TH[th];return spr('dn'+th+(plain?'p':''),170,150,85,92,(g,fx)=>{const r=rng(9100+th*57+(plain?3:0)),{A,R,n,dz,PH}=DN,d=2*A/n,zr=2,deep=(n+1)*dz;
  g.save();g.fillStyle=RG(g,0,0,1,['rgba(0,0,0,.4)','rgba(0,0,0,0)']);g.translate(0,4);g.scale(84,42);g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore();
  /* kerb: the raised rim round the well, outer faces then the slab tops */
  faceV(g,-R,R,R,R,0,L=>masonry(g,L,zr,zr,T.tp,T.mort,r,{row:zr,sh:.7,ao:0}));faceV(g,R,R,R,-R,0,L=>masonry(g,L,zr,zr,T.tp,T.mort,r,{row:zr,sh:.52,ao:0}));
  slabs(g,-R,R,-R,-A,zr,T.tp,r,'u',6,{dots:10});slabs(g,-R,R,A,R,zr,T.tp,r,'u',6,{dots:10});slabs(g,-R,-A,-A,A,zr,T.tp,r,'v',5,{dots:8});slabs(g,A,R,-A,A,zr,T.tp,r,'v',5,{dots:8});
  if(th==4){for(let k=0;k<10;k++){const s=r()*4|0,t=r()*2-1,uv=s==0?[t*.9,-.86]:s==1?[t*.9,.86]:s==2?[-.86,t*.7]:[.86,t*.7],p=PJ(uv[0],uv[1],zr);drift(g,p[0],p[1],6+r()*6,2.6+r(),T.snow,.75)}}
  /* ---- the well itself, seen only through the opening ---- */
  const op=quad(-A,A,-A,A,zr);g.save();path(g,op);g.clip();g.fillStyle='#050308';g.fill();
  /* left wall (lit side) and the strip of back wall above the top step */
  faceV(g,-A,A,-A,-A,-deep,L=>{masonry(g,L,deep+zr,deep+zr,T.st,T.mort,r,{sh:.62,rough:th==3,ao:0});if(th==3){for(const t of[.25,.62]){g.fillStyle=C(T.wood,.75);g.fillRect(t*L-2,-deep-zr,4,deep+zr)}}});
  faceV(g,-A,-A,A,-A,-dz,L=>masonry(g,L,dz+zr,dz+zr,T.st,T.mort,r,{row:dz+zr,sh:.8,ao:.2}));
  for(let k=0;k<n;k++){const vb=-A+k*d,vf=vb+d,z=-(k+1)*dz;
    slabs(g,-A,A,vb,vf,z,T.tp,r,'u',3,{dots:10,k:.92});
    if(T.rug)poly(g,quad(-.24,.24,vb,vf,z+.2),C(T.rug,1));
    if(th==3){poly(g,quad(-A,A,vf-.05,vf,z+.3),C(T.wood,1),'rgba(20,12,6,.7)',.5)}
    if(th==4){g.save();path(g,quad(-A,A,vb,vf,z));g.clip();g.fillStyle=T.snow;const p=PJ(-A+.04,vb+.05,z);g.globalAlpha=.8;g.beginPath();g.ellipse(p[0],p[1],8,2.4,-.46,0,TAU);g.fill();g.restore()}
    g.strokeStyle='rgba(255,250,236,.3)';g.lineWidth=.9;g.beginPath();g.moveTo(...PJ(-A,vf,z));g.lineTo(...PJ(A,vf,z));g.stroke();
    faceV(g,-A,vf,A,vf,z-dz,L=>{masonry(g,L,dz,dz,T.st,T.mort,r,{row:dz,bw:[12,22],sh:.7,ao:.2,rough:th==3});if(T.rug){const rw=.24*UL;g.fillStyle=C(T.rug,.75);g.fillRect(L/2-rw,-dz,rw*2,dz);g.fillStyle=T.gold;g.fillRect(L/2-rw,-dz,.7,dz);g.fillRect(L/2+rw-.7,-dz,.7,dz)}})}
  /* depth: the stair fades into black as it goes under the near lip */{const a=PJ(0,-A,0),b=PJ(0,A,0);g.fillStyle=LG(g,0,a[1]-4,0,b[1]+6,['rgba(0,0,0,0)','rgba(0,0,0,.2)','rgba(2,1,4,.78)','rgba(2,1,4,.97)']);g.fillRect(-80,a[1]-10,160,b[1]-a[1]+40)}
  /* glow rising from the floor below */g.globalCompositeOperation='lighter';{const p=PJ(.12,A*.55,-28);g.fillStyle=RG(g,p[0],p[1],30,[`rgba(${T.glow},.28)`,`rgba(${T.glow},.08)`,`rgba(${T.glow},0)`]);g.beginPath();g.ellipse(p[0],p[1],34,20,0,0,TAU);g.fill()}g.globalCompositeOperation='source-over';
  if(th==4){/* icicles hanging from the back lip */for(let k=0;k<14;k++){const u=-A+.05+r()*(2*A-.1),p=PJ(u,-A,zr),len=3+r()*8;g.fillStyle=LG(g,0,p[1],0,p[1]+len,['rgba(240,250,255,.95)','rgba(150,210,245,.35)']);g.beginPath();g.moveTo(p[0]-1.2,p[1]);g.lineTo(p[0],p[1]+len);g.lineTo(p[0]+1.2,p[1]);g.fill()}}
  if(th==1){/* a faint violet rune ring on the left wall */g.globalCompositeOperation='lighter';g.fillStyle='rgba(170,110,255,.6)';g.font='bold 6px serif';g.textAlign='center';for(const[t,ch]of[[.25,'ᚦ'],[.6,'ᛟ']]){const p=PJ(-A,-A+t*2*A,-7);g.fillText(ch,p[0]+2,p[1])}g.globalCompositeOperation='source-over'}
  g.restore();
  /* inner lip highlight on the back and left edges */g.strokeStyle='rgba(255,250,236,.28)';g.lineWidth=.9;g.beginPath();g.moveTo(...PJ(-A,A,zr));g.lineTo(...PJ(-A,-A,zr));g.lineTo(...PJ(A,-A,zr));g.stroke();
  fx.push({k:'well',...(()=>{const p=PJ(.1,A*.5,-24);return{x:p[0],y:p[1]}})()});
  /* ---- railings: back corner posts, left rail, right rail, front rail, front posts ---- */
  const t=.15,BPH=PH+13,wood=th==3;
  const rail=(u0,v0,u1,v1,face)=>{/* face: which face of this rail run shows: 'in' (left rail, +u inner), 'out' (right rail), 'front' */
    if(wood){/* two planks on posts */const pl=(z0)=>faceV(g,u0,v0,u1,v1,z0,L=>{planks(g,L,2.6,T.wood,r)});pl(PH-3);pl(PH-8.5);return}
    faceV(g,u0,v0,u1,v1,0,L=>masonry(g,L,PH,PH,T.st,T.mort,r,{sh:face=='out'?.58:face=='in'?.7:.84}));};
  const capTop=(u0,u1,v0,v1)=>{if(wood)return;
    const vis=[[u0-.02,v1+.02,u1+.02,v1+.02],[u1+.02,v1+.02,u1+.02,v0-.02]];faceV(g,...vis[0],PH,L=>{g.fillStyle=C(T.tp,.78);g.fillRect(0,-2.5,L,2.5)});faceV(g,...vis[1],PH,L=>{g.fillStyle=C(T.tp,.56);g.fillRect(0,-2.5,L,2.5)});poly(g,quad(u0-.02,u1+.02,v0-.02,v1+.02,PH+2.5),C(T.tp,1.02),'rgba(0,0,0,.4)',.55);
    if(T.gold){g.strokeStyle=T.gold;g.lineWidth=.7;g.beginPath();g.moveTo(...PJ(u0-.02,v1+.02,PH+.8));g.lineTo(...PJ(u1+.02,v1+.02,PH+.8));g.lineTo(...PJ(u1+.02,v0-.02,PH+.8));g.stroke()}
    if(th==4){const uc=(u0+u1)/2,vc=(v0+v1)/2,lu=u1-u0>v1-v0;snowBand(g,lu?PJ(u0,vc,PH+3):PJ(uc,v0,PH+3),lu?PJ(u1,vc,PH+3):PJ(uc,v1,PH+3),3.6,r,T.snow)}};
  const bp=R-t/2;
  if(!plain)for(const s of[-1,1]){post(g,s*bp,-bp,wood?.065:.11,wood?BPH+4:BPH,T,r,{wood,col:wood?T.wood:null});crown(g,fx,s*bp,-bp,wood?BPH+4:BPH+3,T,th,r,true)}
  /* left rail: inner face shows */rail(-R+t,R-t,-R+t,-R+t,'in');if(!wood){faceV(g,-R,R,-R+t,R,0,L=>masonry(g,L,PH,PH,T.st,T.mort,r,{sh:.84,bw:[L,L+1]}))}capTop(-R,-R+t,-R+t,R);
  /* right rail: outer face */rail(R,R,R,-R+t,'out');capTop(R-t,R,-R+t,R);
  /* front rail */rail(-R,R,R,R,'front');capTop(-R,R,R-t,R);
  if(wood){for(const[u,v]of[[-bp,0],[bp,0],[0,bp],[-bp,bp*.5],[bp,bp*.5]])post(g,u,v,.045,PH+1,T,r,{wood:1,col:T.wood})}
  for(const s of[-1,1]){post(g,s*bp,bp,wood?.06:.1,PH+5,T,r,{wood,col:wood?T.wood:null});if(th==4){const p=PJ(s*bp,bp,PH+8.6);g.fillStyle=T.snow;g.beginPath();g.ellipse(p[0],p[1],4.6,2.2,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(p[0]-.6,p[1]-.8,2.4,.9,0,0,TAU);g.fill()}else if(T.gold){const p=PJ(s*bp,bp,PH+8);g.fillStyle=T.gold;g.beginPath();g.arc(p[0],p[1]-1.8,1.9,0,TAU);g.fill()}}
})}

/* ---------- per-frame light: flames, crystal pulses, lanterns, door glow, motes ---------- */
const glowC={};function glowS(rgb){if(glowC[rgb])return glowC[rgb];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle=RG(g,32,32,32,[`rgba(${rgb},.9)`,`rgba(${rgb},.32)`,`rgba(${rgb},0)`]);g.fillRect(0,0,64,64);return glowC[rgb]=c}
function fxDraw(ctx,s,T,X,Y,t,lights,lq,seed){ctx.save();
  for(const f of s.fx){const x=X+f.x,y=Y+f.y;
    if(f.k=='flame'){const sc=f.s,fl=.85+.15*Math.sin(t*9+x)*Math.sin(t*5.3+y);lights.push([x,y-6,64*sc,T.glow,.34*fl]);
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4;ctx.drawImage(glowS(T.glow),x-12*sc,y-16*sc,24*sc,24*sc);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      const tongue=(bx,w,h,lean,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(bx-w,y);ctx.bezierCurveTo(bx-w*1.1,y-h*.45,bx+lean-w*.4,y-h*.7,bx+lean,y-h);ctx.bezierCurveTo(bx+lean+w*.5,y-h*.65,bx+w*1.1,y-h*.4,bx+w,y);ctx.closePath();ctx.fill()};
      for(let k=0;k<3;k++){const sk=[1,.72,.46][k],h=(11+2.4*Math.sin(t*8.3+k+x)+1.2*Math.sin(t*13.1+k*2))*sc*sk,lean=Math.sin(t*5.7+x+k)*1.4*sc;tongue(x,3.4*sc*sk+.6,h,lean,T.fl[k])}
      if(!lq){for(let k=0;k<3;k++){const ph=(t*.8+k/3+f.x*.01)%1;ctx.fillStyle=`rgba(${T.glow},${(1-ph)*.85})`;ctx.fillRect(x+Math.sin(k*2.1+t*2)*(1+ph*4),y-8-ph*20,1.2,1.2)}}}
    else if(f.k=='crystal'){const pu=.5+.5*Math.sin(t*1.7+x*.1);lights.push([x,y,70*f.s,T.glow,.22+.1*pu]);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22+.18*pu;ctx.drawImage(glowS(T.glow),x-14*f.s,y-14*f.s,28*f.s,28*f.s);ctx.globalAlpha=1;
      if(!lq){const ph=(t*.6+x*.03)%1;ctx.fillStyle=`rgba(235,250,255,${Math.sin(ph*Math.PI)*.9})`;const sx=x+Math.sin(x)*3,sy=y-3-ph*4;ctx.fillRect(sx-1.6,sy-.3,3.2,.6);ctx.fillRect(sx-.3,sy-1.6,.6,3.2)}ctx.globalCompositeOperation='source-over'}
    else if(f.k=='lantern'){const fl=.85+.15*Math.sin(t*7+x)*Math.sin(t*3.1);lights.push([x,y,70*f.s,T.glow,.3*fl]);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45*fl;ctx.drawImage(glowS(T.glow),x-10,y-10,20,20);ctx.globalAlpha=1;ctx.fillStyle=`rgba(255,236,190,${.7*fl})`;ctx.beginPath();ctx.ellipse(x,y+.5,1.1,2,0,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over'}
    else if(f.k=='door'){const pu=.5+.5*Math.sin(t*1.3+seed);lights.push([x,y,110,T.glow,.3+.08*pu]);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.16+.08*pu;ctx.drawImage(glowS(T.glow),x-30,y-30,60,60);ctx.globalAlpha=1;
      if(!lq)for(let k=0;k<5;k++){const ph=(t*.22+k/5+seed*.07)%1,mx=x+Math.sin(k*2.7+t*.7)*10,my=y+14-ph*26;ctx.fillStyle=`rgba(${T.glow},${Math.sin(ph*Math.PI)*.55})`;ctx.fillRect(mx,my,1.1,1.1)}ctx.globalCompositeOperation='source-over'}
    else if(f.k=='well'){const pu=.5+.5*Math.sin(t*1.1+seed);lights.push([x,y-14,110,T.glow,(.22+.08*pu)*(s.plain?.5:1)]);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.1+.08*pu;ctx.drawImage(glowS(T.glow),x-32,y-20,64,40);ctx.globalAlpha=1;
      if(!lq)for(let k=0;k<6;k++){const ph=(t*.35+k/6+seed*.05)%1,mx=x+Math.sin(k*2.3+t*.6)*16*(1-ph),my=y+6-ph*46;ctx.fillStyle=`rgba(${T.glow},${Math.sin(ph*Math.PI)*.6})`;ctx.fillRect(mx,my,1.3,1.3)}ctx.globalCompositeOperation='source-over'}}
  ctx.restore()}

/* o: 31 down, 32 up. th: 1 dark, 2 tower, 3 mine, 4 frost. plain: overland entrance (no back posts, the entrance has its own arch). Returns the top of the drawing (for a label). */
function draw(ctx,o,th,X,Y,t,lights,o2){if(!TH[th])return false;o2=o2||{};const s=o==32?upSprite(th):downSprite(th,!!o2.plain),T=TH[th];
  ctx.drawImage(s.c,X-s.ax,Y-s.ay,s.w,s.h);fxDraw(ctx,s,T,X,Y,t,lights,o2.lq|0,(X+Y)*.01);
  return o==32?Y+PJ(0,UP.G,UP.GT+(th==2?30:th==1?26:16))[1]:Y-30}
/* 위층 계단을 오르는 사람 앞에 보이는 가까운 쪽 난간과 기둥(불꽃 포함) */
function rail(ctx,th,X,Y,t){if(!TH[th])return;const s=upSprite(th);ctx.drawImage(s.fx.rail,X-s.ax,Y-s.ay,s.w,s.h);
  fxDraw(ctx,{fx:s.fx.filter(f=>f.k!='door'&&f.x>-22)},TH[th],X,Y,t,[],1,0)}
/* the up stair in tiles from its middle: steps from v=F (foot) to v=B (the door), half width SW, outside of the railings WL, back wall G, whole climb in px */
/* paint a theme's stairs before they are first on screen */
function warm(o,th){if(TH[th])o==32?upSprite(th):downSprite(th,false)}
window.STAIRS={draw,rail,warm,UP:{SW:UP.SW,WL:UP.WL,F:UP.F,B:UP.B,G:UP.G,H:UP.n*UP.dz}};
})();
