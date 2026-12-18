/* FLORA — high-detail trees and river bridges for 손맛 온라인 (all procedural, made for this game).
   FLORA.trees(spr)          -> {TREES,DTREES,SPINES}: drop-in replacements with the same sizes and anchors as the old sprites
   FLORA.drawTree(ctx,s,X,Y,t,seed,amp) -> draws a tree with a wind sway that bends the crown and keeps the foot planted
   FLORA.bridges(ctx,E)      -> draws every river bridge as one cached sprite per bridge (planks, beams, posts, rails,
                                shadow and water contact) plus live ripples at the posts; returns true so drawPlanks skips them */
(function(){'use strict';
const H32=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const RNG=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const ramp=(st,t)=>{t=Math.max(0,Math.min(1,t))*(st.length-1);const k=Math.min(st.length-2,t|0);return mix(st[k],st[k+1],t-k)};
const rgb=(c,a)=>a==null?`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`:`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const LX=-.62,LY=-.78;/* key light from the upper left, as in the rest of the game */

/* tapered limb with bark shading: dark body, lit left edge */
function limb(g,pts,w0,w1,dark,lite){const n=pts.length;for(let k=0;k<n-1;k++){const t=k/(n-1),w=w0+(w1-w0)*t,[x0,y0]=pts[k],[x1,y1]=pts[k+1];
    g.lineCap='round';g.strokeStyle=dark;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
    const nx=-(y1-y0),ny=x1-x0,L=Math.hypot(nx,ny)||1,o=w*.22,sx=nx/L*o*(nx<0?1:-1),sy=ny/L*o*(nx<0?1:-1);
    g.strokeStyle=lite;g.lineWidth=w*.3;g.beginPath();g.moveTo(x0-Math.abs(sx),y0+sy*.2);g.lineTo(x1-Math.abs(sx),y1+sy*.2);g.stroke()}}
const curve=(x0,y0,x1,y1,bend,n=6)=>{const o=[];for(let k=0;k<=n;k++){const t=k/n,mx=(x0+x1)/2+bend,my=(y0+y1)/2;o.push([(1-t)*(1-t)*x0+2*(1-t)*t*mx+t*t*x1,(1-t)*(1-t)*y0+2*(1-t)*t*my+t*t*y1])}return o};

/* bark trunk: root flare, furrows, ridges, knots, moss on the shaded foot */
function trunk(g,r,{h,w0,w1,lean=0,shade=1,col=[[42,26,14],[94,64,38],[150,112,74]]}){
  const sh=g.createRadialGradient(4,1,0,4,1,w0*3.2);sh.addColorStop(0,'rgba(10,14,4,.5)');sh.addColorStop(1,'rgba(10,14,4,0)');g.fillStyle=sh;g.save();g.scale(1,.34);g.beginPath();g.arc(4,3,w0*3.2,0,6.283);g.fill();g.restore();
  const path=()=>{g.beginPath();g.moveTo(-w0*1.5,1);g.quadraticCurveTo(-w0*.55,-1,-w0*.5,-h*.18);g.quadraticCurveTo(-w1*.55+lean*.5,-h*.6,-w1/2+lean,-h);g.lineTo(w1/2+lean,-h);g.quadraticCurveTo(w1*.55+lean*.5,-h*.6,w0*.5,-h*.18);g.quadraticCurveTo(w0*.55,-1,w0*1.6,1.5);
    g.quadraticCurveTo(w0*.7,3.2,w0*.2,1.6);g.quadraticCurveTo(-w0*.3,3.4,-w0*.8,1.8);g.quadraticCurveTo(-w0*1.2,3,-w0*1.5,1);g.closePath()};
  path();const q=g.createLinearGradient(-w0,0,w0,0);q.addColorStop(0,rgb(col[2]));q.addColorStop(.35,rgb(col[1]));q.addColorStop(1,rgb(col[0]));g.fillStyle=q;g.fill();
  g.save();path();g.clip();
  for(let k=0;k<26;k++){const x=(r()-.5)*w0*1.1,y0=-r()*h*.2,L=8+r()*h*.5;g.strokeStyle=r()<.65?`rgba(20,10,4,${.35+r()*.35})`:`rgba(230,200,160,${.12+r()*.15})`;g.lineWidth=.5+r()*.8;g.beginPath();g.moveTo(x,y0);g.bezierCurveTo(x+(r()-.5)*2,y0-L*.3,x+(r()-.5)*2,y0-L*.6,x+lean*(L/h)+(r()-.5)*1.5,y0-L);g.stroke()}
  for(let k=0;k<2;k++){const x=(r()-.5)*w1*.6,y=-h*(.3+r()*.5);g.fillStyle='rgba(20,10,4,.7)';g.beginPath();g.ellipse(x,y,1.3,2,0,0,6.283);g.fill();g.strokeStyle='rgba(220,180,130,.3)';g.lineWidth=.5;g.beginPath();g.ellipse(x,y,2.2,3,0,3.6,6.0);g.stroke()}
  const mo=g.createLinearGradient(0,0,0,-h*.3);mo.addColorStop(0,'rgba(70,100,40,.55)');mo.addColorStop(1,'rgba(70,100,40,0)');g.fillStyle=mo;g.fillRect(0,-h*.3,w0*1.8,h*.3+3);
  /* shade from the crown above */if(shade){const ao=g.createLinearGradient(0,-h,0,-h*.45);ao.addColorStop(0,'rgba(8,10,4,.7)');ao.addColorStop(1,'rgba(8,10,4,0)');g.fillStyle=ao;g.fillRect(-w0*2,-h,w0*4,h*.6)}
  g.restore()}

/* a leaf clump lit like a rough sphere: hundreds of small leaf dabs, darker inside and below, bright rim to the light */
function clump(g,r,cx,cy,R,pal,dens,ao){const n=Math.round(R*R*dens);
  /* dark mass first, so the clump reads solid */
  g.fillStyle=rgb(ramp(pal,.05*ao));g.beginPath();for(let k=0;k<=18;k++){const a=k/18*6.283,rr=R*(.82+r()*.2);g[k?'lineTo':'moveTo'](cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.9)}g.fill();
  for(let k=0;k<n;k++){const a=r()*6.283,d=Math.sqrt(r()),x=Math.cos(a)*d*R,y=Math.sin(a)*d*R*.9,nz=Math.sqrt(Math.max(0,1-d*d)),nx=x/R,ny=y/R;
    let l=.22+Math.max(0,-(nx*LX+ny*LY))*.5+nz*.18;l+=(r()-.5)*.22;l*=ao;l-=Math.max(0,ny)*.12;
    const c=ramp(pal,l),s=1.3+r()*1.5,rot=r()*3.14;g.fillStyle=rgb(c);g.beginPath();g.ellipse(cx+x,cy+y,s,s*.55,rot,0,6.283);g.fill()}
  /* rim leaves breaking the outline toward the light */
  for(let k=0;k<n*.12;k++){const a=-2.5+(r()-.5)*2.6,x=cx+Math.cos(a)*R*(.92+r()*.18),y=cy+Math.sin(a)*R*.9*(.92+r()*.18);g.fillStyle=rgb(ramp(pal,(.6+r()*.25)*ao));g.beginPath();g.ellipse(x,y,1.3+r(),.8,r()*3,0,6.283);g.fill()}}


/* dark contour around the whole sprite (like the rest of the game's art), drawn behind it from a tinted copy */
function outline(g,col,px){const c=g.canvas,t=document.createElement('canvas');t.width=c.width;t.height=c.height;const x=t.getContext('2d');x.drawImage(c,0,0);const im=x.getImageData(0,0,t.width,t.height),d=im.data;for(let k=3;k<d.length;k+=4)d[k]=d[k]>170?255:0;x.putImageData(im,0,0);/* solid parts only: soft shadows get no contour */x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,t.width,t.height);
  g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-over';for(const[a,b]of[[-px,0],[px,0],[0,-px],[0,px],[px*.7,px*.7],[-px*.7,px*.7]])g.drawImage(t,a,b);g.restore()}
const PAL=[[[8,24,8],[22,56,16],[46,100,28],[92,152,48],[150,200,78]],[[10,26,10],[26,64,20],[56,110,32],[104,160,54],[164,206,90]],[[12,26,8],[32,62,16],[70,104,26],[124,152,46],[178,196,82]]];
function broadleaf(spr,seed,fruit){return spr(112,142,56,134,g=>{const r=RNG(seed*977+13),pal=PAL[seed%3],lean=(r()-.5)*4;
  const TH=46;trunk(g,r,{h:TH,w0:11,w1:7,lean});
  /* boughs into the crown */
  const br=[[lean,-TH,-22,-80,-6],[lean,-TH,20,-84,5],[lean,-TH+4,-30,-62,-2],[lean,-TH+2,32,-66,3],[lean,-TH,2,-96,2]];
  for(const[x0,y0,x1,y1,b]of br)limb(g,curve(x0,y0,x1,y1,b),4.2,1.4,'#3a2414','rgba(200,160,110,.45)');
  /* clumps from the back and bottom up to the front and top */
  const C=[];for(let k=0;k<24;k++){const a=r()*6.283,d=Math.sqrt(r());C.push([Math.cos(a)*d*35,-84+Math.sin(a)*d*30,8+r()*10])}
  C.push([-32,-68,13],[32,-70,13],[0,-110,14],[-18,-104,12],[18,-102,12],[-8,-60,12],[12,-58,11]);
  C.sort((a,b)=>(a[1]-a[2]*.3)-(b[1]-b[2]*.3));
  /* back layer, darker */for(const c of C.slice(0,8))clump(g,r,c[0]*1.05,c[1]-3,c[2],pal,1.5,.62);
  /* a few boughs showing through the gaps */for(const[x0,y0,x1,y1,b]of br.slice(0,2))limb(g,curve(x0,y0-6,x0+(x1-x0)*.7,y0+(y1-y0)*.7,b,4),2.6,1.2,'#2e1c10','rgba(200,160,110,.3)');
  C.sort((a,b)=>a[1]-b[1]);for(const c of C)clump(g,r,c[0],c[1],c[2],pal,2.2,c[1]>-74?.8:1);
  /* soft occlusion under the crown, and a warm sun wash on the lit side */
  const ao=g.createLinearGradient(0,-120,0,-40);ao.addColorStop(0,'rgba(6,14,4,0)');ao.addColorStop(.7,'rgba(6,14,4,.26)');ao.addColorStop(1,'rgba(6,14,4,0)');g.globalCompositeOperation='source-atop';g.fillStyle=ao;g.fillRect(-56,-120,112,80);
  const sun=g.createRadialGradient(-26,-114,0,-26,-114,60);sun.addColorStop(0,'rgba(255,236,170,.12)');sun.addColorStop(1,'rgba(255,236,170,0)');g.fillStyle=sun;g.fillRect(-56,-134,112,100);g.globalCompositeOperation='source-over';
  if(fruit)for(let k=0;k<14;k++){const a=r()*6.283,d=Math.sqrt(r())*.85,x=Math.cos(a)*d*36,y=-88+Math.sin(a)*d*30;g.fillStyle='rgba(30,6,4,.5)';g.beginPath();g.arc(x+.6,y+.8,2.3,0,6.283);g.fill();
    const q=g.createRadialGradient(x-.8,y-.8,0,x,y,2.4);q.addColorStop(0,'#ffb0a0');q.addColorStop(.45,'#d42a20');q.addColorStop(1,'#6a0c08');g.fillStyle=q;g.beginPath();g.arc(x,y,2.2,0,6.283);g.fill()}
  outline(g,'rgba(10,16,6,.85)',2);
  /* grass tuft at the foot */for(let k=0;k<12;k++){const x=-14+r()*28,y=2+r()*2;g.strokeStyle=['#3e5a24','#5a7a34','#2c4418','#7a9a44'][k&3];g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*2,y-3,x+(r()-.5)*3,y-4-r()*3);g.stroke()}})}

/* fir: whorls of drooping needle sprays, drawn from the bottom up so each tier overlaps the inner part of the one below */
const FPAL=[[4,18,10],[12,44,24],[26,80,42],[54,124,62],[124,186,100]];
function fir(spr,seed,snow){return spr(86,152,43,144,g=>{const r=RNG(seed*733+5),top=-142,base=-20,TW=34;
  if(snow){const q=g.createRadialGradient(1,1,0,1,1,28);q.addColorStop(0,'rgba(50,70,110,.4)');q.addColorStop(1,'rgba(50,70,110,0)');g.fillStyle=q;g.save();g.scale(1,.3);g.beginPath();g.arc(1,3,28,0,6.283);g.fill();g.restore()}
  trunk(g,r,{h:40,w0:5.5,w1:3.4,col:[[36,22,12],[80,52,30],[130,96,64]]});
  const rows=[];for(let y=base;y>top+8;y-=5.2+r()*1.6)rows.push(y);
  for(const y of rows){const u=(y-base)/(top-base),w=(TW*Math.pow(1-u,.95)+3)*(0.85+r()*.3);
    for(const side of[-1,1]){const n=snow?1:1+(r()<.5?1:0);for(let b=0;b<n;b++){const len=w*(.75+r()*.35),droop=4+len*.22,x1=side*len,y1=y+droop,yu=y-1.5-r()*2;
      const lit=side<0?1:0;/* spray body */g.fillStyle=rgb(ramp(FPAL,.12+lit*.12));g.beginPath();g.moveTo(0,yu);g.quadraticCurveTo(x1*.55,yu-2.5,x1,y1);
      for(let k=8;k>=0;k--){const t=k/8,px=x1*t,py=yu+(y1-yu)*t*t+4+Math.sin(t*3.14)*2+(k%2?2.5:0)*(.6+r()*.6);g.lineTo(px,py)}g.closePath();g.fill();
      /* needles: short strokes hanging off the branch, lit along the upper face, dark beneath */
      for(let k=0;k<Math.round(len*2.6);k++){const t=r(),px=x1*t,py=yu+(y1-yu)*t*t+(r()*4),hang=2+r()*3.5,upper=py<yu+(y1-yu)*t*t+1.6;
        let l=upper?.45+lit*.35+r()*.2:.12+lit*.12+r()*.12;l+=(1-u)*-.05+(u)*.06;g.strokeStyle=rgb(ramp(FPAL,l));g.lineWidth=.7;
        g.beginPath();g.moveTo(px,py);g.lineTo(px+side*(1+r()*1.6),py+hang);g.stroke()}
      if(snow){g.fillStyle='#eef4fb';g.beginPath();g.moveTo(side*1.5,yu-1);for(let k=0;k<=6;k++){const t=k/6,px=x1*t*.92,py=yu+(y1-yu)*t*t*.95-1.5-Math.sin(t*3.14)*1.5-(k%2?0.8:0);g.lineTo(px,py)}
        for(let k=6;k>=0;k--){const t=k/6,px=x1*t*.92,py=yu+(y1-yu)*t*t*.95+.8;g.lineTo(px,py)}g.closePath();g.fill();g.fillStyle='rgba(120,150,200,.45)';g.beginPath();g.moveTo(0,yu+.6);g.quadraticCurveTo(x1*.5,yu+.5,x1*.9,y1);g.lineTo(x1*.9,y1+1.2);g.quadraticCurveTo(x1*.5,yu+2,0,yu+2);g.fill()}}}
    /* the stem tip of the whorl, seen through the middle */g.fillStyle=rgb(ramp(FPAL,.1));g.fillRect(-1,y-3,2,4)}
  /* leader shoot */g.strokeStyle=rgb(ramp(FPAL,.5));g.lineWidth=1.2;g.beginPath();g.moveTo(0,top+10);g.lineTo(0,top);g.stroke();
  for(let k=0;k<10;k++){const y=top+2+r()*9;g.strokeStyle=rgb(ramp(FPAL,.35+r()*.4));g.lineWidth=.6;g.beginPath();g.moveTo(0,y);g.lineTo((r()-.5)*7,y+2+r()*2);g.stroke()}
  if(snow){g.fillStyle='#f4f8fc';g.beginPath();g.moveTo(0,top-1);g.quadraticCurveTo(3,top+4,2,top+7);g.quadraticCurveTo(-1,top+5,-2.5,top+6);g.closePath();g.fill()}
  /* cones on a few trees */if(!snow&&seed%2)for(let k=0;k<4;k++){const y=top+20+r()*60,x=(r()-.5)*TW*(.2+(y-top)/120);g.fillStyle='#5a3a1e';g.beginPath();g.ellipse(x,y,1.4,2.4,0,0,6.283);g.fill();g.fillStyle='rgba(220,170,110,.5)';g.fillRect(x-.8,y-1.6,.8,1.2)}
  /* sun wash on the left, depth on the right */g.globalCompositeOperation='source-atop';const q=g.createLinearGradient(-30,0,30,0);q.addColorStop(0,snow?'rgba(255,255,255,.06)':'rgba(255,230,160,.16)');q.addColorStop(.5,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,10,8,.3)');g.fillStyle=q;g.fillRect(-43,-150,86,150);g.globalCompositeOperation='source-over';
  outline(g,snow?'rgba(10,20,30,.8)':'rgba(4,14,8,.85)',2);
  if(snow){g.fillStyle='#e6eef7';g.beginPath();g.ellipse(0,1,15,4.5,0,0,6.283);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(-3,0,9,2.4,0,0,6.283);g.fill()}
  else for(let k=0;k<8;k++){const x=-10+r()*20,y=2+r()*2;g.strokeStyle=['#3e5a24','#5a7a34','#2c4418'][k%3];g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*2,y-3,x+(r()-.5)*3,y-4-r()*3);g.stroke()}})}

/* dead tree: gnarled tapering limbs that fork and thin to twigs, cracked bark, a hollow, lichen */
function deadTree(spr,seed){return spr(100,124,50,116,g=>{const r=RNG(seed*571+3);
  trunk(g,r,{h:44,w0:9,w1:6,shade:0,lean:(r()-.5)*5,col:[[28,24,22],[66,58,52],[120,108,96]]});
  const grow=(x,y,a,len,w,d)=>{if(d>5||len<3||w<.5)return;const pts=[[x,y]];let cx=x,cy=y,ca=a;for(let k=0;k<4;k++){ca+=(r()-.5)*.45;cx+=Math.cos(ca)*len/4;cy+=Math.sin(ca)*len/4;pts.push([cx,cy])}
    limb(g,pts,w*1.25,w*.8,'#241e1a','rgba(200,184,166,.5)');const nb=d<2?3:2;for(let k=0;k<nb;k++)grow(cx,cy,ca+(k-(nb-1)/2)*(.55+r()*.35),len*(.62+r()*.15),w*.62,d+1)};
  grow(0,-42,-1.57+(r()-.5)*.2,26,6,0);
  g.fillStyle='rgba(8,4,2,.85)';g.beginPath();g.ellipse(1,-22,2.2,4,0,0,6.283);g.fill();
  for(let k=0;k<10;k++){g.fillStyle=`rgba(${110+r()*40|0},${140+r()*30|0},${80+r()*20|0},.35)`;g.beginPath();g.ellipse(-3+(r()-.5)*3,-4-r()*26,.8+r()*.9,.5+r()*.5,0,0,6.283);g.fill()}
  outline(g,'rgba(8,6,4,.8)',1.6);})}

function trees(spr){return{TREES:[broadleaf(spr,11,false),broadleaf(spr,23,false),broadleaf(spr,31,false),broadleaf(spr,37,true),fir(spr,7),fir(spr,5),fir(spr,9)],
  DTREES:[deadTree(spr,5),deadTree(spr,12),deadTree(spr,29)],SPINES:[fir(spr,3,1),fir(spr,8,1),fir(spr,14,1),fir(spr,21,1)]}}

/* wind: the crown bends (skew about the foot), with a slow gust envelope on top of the sway */
function drawTree(ctx,s,X,Y,t,seed,amp){const gust=.6+.4*Math.sin(t*.37+X*.004),k=(Math.sin(t*1.25+seed)*.75+Math.sin(t*2.9+seed*1.7)*.25)*amp*gust/s.ay;
  ctx.save();ctx.transform(1,0,-k,1,k*Y,0);ctx.drawImage(s.c,X-s.ax,Y-s.ay,s.w,s.h);ctx.restore()}

/* ---------------- river bridges ----------------
   Each connected run of bridge tiles is fitted with a straight oriented deck (principal axis of the tiles), so a bridge over a
   diagonal river is one clean span instead of a staircase. Baked once: water shadow, piles standing in the water with wet
   bands, a side beam, individual planks (tone, grain, gaps, nails, worn ends, moss), two railings with posts, top and middle
   rails. Live: rings spreading from every pile and a glint drifting along the shadow line. */
let BR=null;
function bridgeInit(E){const{PLK,HW,HH}=E,SS=E.MOBILE?1.5:2;BR={list:[],sig:PLK.length};
  const B=PLK.filter(x=>x[2]),seen=new Set(),key=(i,j)=>i+','+j,has=new Set(B.map(x=>key(x[0],x[1])));
  for(const t of B){if(seen.has(key(t[0],t[1])))continue;const c=[],st=[t];seen.add(key(t[0],t[1]));
    while(st.length){const u=st.pop();c.push(u);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=key(u[0]+a,u[1]+b);if(has.has(k)&&!seen.has(k)){seen.add(k);st.push([u[0]+a,u[1]+b])}}}
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const u of c){a0=Math.min(a0,u[0]);a1=Math.max(a1,u[0]);b0=Math.min(b0,u[1]);b1=Math.max(b1,u[1])}
    const rect=c.length==(a1-a0+1)*(b1-b0+1);
    /* straight spans get one clean oriented deck; bends and odd shapes follow their tiles as a railed boardwalk */
    BR.list.push(rect?buildBridge(c,HW,HH,SS,E):buildWalk(c,HW,HH,SS,E,has,key))}}
function buildBridge(tiles,HW,HH,SS,E){const n=tiles.length,P=tiles.map(t=>[t[0]+.5,t[1]+.5]);let cu=0,cv=0;for(const[u,v]of P){cu+=u;cv+=v}cu/=n;cv/=n;
  let xx=0,xy=0,yy=0;for(const[u,v]of P){xx+=(u-cu)**2;xy+=(u-cu)*(v-cv);yy+=(v-cv)**2}
  let ang=.5*Math.atan2(2*xy,xx-yy);if(n<=2||Math.abs(xx-yy)<1e-6&&Math.abs(xy)<1e-6)ang=0;
  /* snap near-axis spans to the axis so straight bridges stay perfectly straight */
  const sn=Math.round(ang/(Math.PI/4))*(Math.PI/4);if(Math.abs(ang-sn)<.2)ang=sn;
  const au=Math.cos(ang),av=Math.sin(ang),bu=-av,bv=au;let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;
  for(const[u,v]of P){const s=(u-cu)*au+(v-cv)*av,t=(u-cu)*bu+(v-cv)*bv;s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t)}
  const diag=Math.abs(Math.abs(ang%(Math.PI/2))-Math.PI/4)<.3,L=(s1-s0)+(diag?1.1:1)+.5,Wd=Math.max(1.3,(t1-t0)+(diag?.9:1)),cs=(s0+s1)/2,ct=(t0+t1)/2;
  cu+=au*cs+bu*ct;cv+=av*cs+bv*ct;
  if((bu+bv)<0){/* make +t the near (screen-lower) side */}
  const nearSign=(bu+bv)>=0?1:-1;
  const DH=5,TH=5,RH=11,PD=12;/* deck raise, beam depth, rail height, pile depth below the deck */
  const W2=(s,t,z)=>{const u=cu+au*s+bu*t,v=cv+av*s+bv*t;return[(u-v)*HW,(u+v)*HH-z]};
  /* bbox */let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of[-L/2,L/2])for(const t of[-Wd/2,Wd/2])for(const z of[-PD,DH+RH+3]){const[x,y]=W2(s,t,z);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  x0-=10;y0-=8;x1+=14;y1+=16;const cv2=document.createElement('canvas');cv2.width=Math.ceil((x1-x0)*SS);cv2.height=Math.ceil((y1-y0)*SS);const g=cv2.getContext('2d');g.setTransform(SS,0,0,SS,-x0*SS,-y0*SS);
  const r=RNG(Math.round(cu*131+cv*7)),poly=(pts,f)=>{g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](p[0],p[1]));g.closePath();if(f){g.fillStyle=f;g.fill()}};
  const quad=(sa,sb,ta,tb,z)=>[W2(sa,ta,z),W2(sb,ta,z),W2(sb,tb,z),W2(sa,tb,z)];
  /* 1 shadow on the water, soft */
  for(const[o,a]of[[0,.22],[3,.14]]){g.save();g.translate(5+o,9+o*.6);poly(quad(-L/2,L/2,-Wd/2,Wd/2,0),`rgba(2,16,26,${a})`);g.restore()}
  /* piles: pairs under each rail post line, standing in the water */
  const piles=[],nP=Math.max(2,Math.round(L/1.1));
  const pile=(s,t)=>{const[xt,yt]=W2(s,t,DH-TH),yb=yt+PD,w=2.6;const q=g.createLinearGradient(xt-w,0,xt+w,0);q.addColorStop(0,'#8a6a48');q.addColorStop(.35,'#5a3e26');q.addColorStop(1,'#24160c');g.fillStyle=q;g.fillRect(xt-w,yt,w*2,PD);
    /* wet dark band and algae just above the waterline */const wq=g.createLinearGradient(0,yb-6,0,yb);wq.addColorStop(0,'rgba(20,40,20,0)');wq.addColorStop(1,'rgba(20,46,26,.75)');g.fillStyle=wq;g.fillRect(xt-w,yb-6,w*2,6);
    g.strokeStyle='rgba(230,248,255,.55)';g.lineWidth=.9;g.beginPath();g.ellipse(xt,yb,w+1.6,1.3,0,0,Math.PI);g.stroke();piles.push([xt,yb])};
  for(let k=0;k<=nP;k++){const s=-L/2+.35+(L-.7)*k/nP;pile(s,-nearSign*(Wd/2-.08))}
  /* 2 near side beam (the visible thickness of the deck) */
  const tn=nearSign*Wd/2;{const A=W2(-L/2,tn,DH),B=W2(L/2,tn,DH),C=W2(L/2,tn,DH-TH),D=W2(-L/2,tn,DH-TH);const q=g.createLinearGradient(0,A[1],0,D[1]);q.addColorStop(0,'#6e4c2c');q.addColorStop(1,'#3a2414');poly([A,B,C,D],q);
    g.strokeStyle='rgba(20,10,4,.45)';g.lineWidth=.5;for(let k=0;k<3;k++){const z=DH-1-k*1.4;g.beginPath();const p=W2(-L/2,tn,z),q2=W2(L/2,tn,z);g.moveTo(...p);g.lineTo(...q2);g.stroke()}}
  for(let k=0;k<=nP;k++){const s=-L/2+.35+(L-.7)*k/nP;pile(s,nearSign*(Wd/2-.08))}
  /* 3 planks across the width */
  const bw=.19,gap=.028;let sP=-L/2;const nails=[];
  while(sP<L/2-.02){const se=Math.min(L/2,sP+bw),j1=(r()-.5)*.08,j2=(r()-.5)*.08,ta=-Wd/2-.04+j1,tb=Wd/2+.04+j2;
    const tone=r(),base=[[112,80,50],[128,94,60],[98,70,44],[120,104,84]][tone<.15?3:tone<.5?0:tone<.85?1:2],lv=.9+r()*.2;
    const Q=quad(sP,se,ta,tb,DH);const q=g.createLinearGradient(...W2(sP,0,DH),...W2(se,0,DH));q.addColorStop(0,rgb(base.map(v=>v*lv*1.12)));q.addColorStop(1,rgb(base.map(v=>v*lv*.86)));poly(Q,q);
    /* grain along the board */g.lineWidth=.35;for(let k=0;k<3;k++){const f=.2+k*.3+(r()-.5)*.1;g.strokeStyle=`rgba(40,22,10,${.25+r()*.25})`;g.beginPath();for(let m=0;m<=6;m++){const t=ta+(tb-ta)*m/6,[x,y]=W2(sP+(se-sP)*f+Math.sin(m*1.3+k)*.008,t,DH);g[m?'lineTo':'moveTo'](x,y)}g.stroke()}
    if(r()<.25){const t=ta+(tb-ta)*r(),[x,y]=W2((sP+se)/2,t,DH);g.fillStyle='rgba(40,22,10,.6)';g.beginPath();g.ellipse(x,y,1.1,.6,0,0,6.283);g.fill()}
    /* worn, lighter top edge and a dark gap */g.strokeStyle='rgba(255,226,180,.28)';g.lineWidth=.6;g.beginPath();g.moveTo(...W2(sP,ta,DH));g.lineTo(...W2(sP,tb,DH));g.stroke();
    g.strokeStyle='rgba(16,8,2,.8)';g.lineWidth=gap*HW*.9;g.beginPath();g.moveTo(...W2(se+gap/2,ta,DH-.4));g.lineTo(...W2(se+gap/2,tb,DH-.4));g.stroke();
    for(const tt of[-Wd/2+.14,Wd/2-.14])nails.push(W2((sP+se)/2,tt,DH));
    if(r()<.3){const[x,y]=W2((sP+se)/2,tb-.05,DH);g.fillStyle='rgba(70,110,40,.5)';g.beginPath();g.ellipse(x,y,2,1,0,0,6.283);g.fill()}
    sP=se+gap}
  for(const[x,y]of nails){g.fillStyle='rgba(30,26,24,.9)';g.fillRect(x-.5,y-.4,1,.8);g.fillStyle='rgba(220,220,210,.5)';g.fillRect(x-.5,y-.5,.5,.4)}
  /* ambient wear: dark toward the ends where boots bring mud, lighter down the middle */
  g.save();poly(quad(-L/2,L/2,-Wd/2-.05,Wd/2+.05,DH));g.clip();const[ea,eb]=[W2(-L/2,0,DH),W2(L/2,0,DH)];const wq=g.createLinearGradient(ea[0],ea[1],eb[0],eb[1]);wq.addColorStop(0,'rgba(40,30,14,.35)');wq.addColorStop(.2,'rgba(0,0,0,0)');wq.addColorStop(.8,'rgba(0,0,0,0)');wq.addColorStop(1,'rgba(40,30,14,.35)');g.fillStyle=wq;g.fillRect(x0,y0,x1-x0,y1-y0);g.restore();
  /* 4 railings: far side first, then near */
  const rail=(side)=>{const t=side*(Wd/2-.07),nR=Math.max(2,Math.round(L/.95)),posts=[];for(let k=0;k<=nR;k++)posts.push(-L/2+.12+(L-.24)*k/nR);
    const line=(z,w,c1,c2)=>{g.lineCap='round';g.strokeStyle=c1;g.lineWidth=w;g.beginPath();g.moveTo(...W2(posts[0],t,z));g.lineTo(...W2(posts[posts.length-1],t,z));g.stroke();g.strokeStyle=c2;g.lineWidth=w*.35;g.beginPath();const a=W2(posts[0],t,z),b=W2(posts[posts.length-1],t,z);g.moveTo(a[0],a[1]-w*.3);g.lineTo(b[0],b[1]-w*.3);g.stroke()};
    line(DH+RH*.5,1.6,'#4a2e18','rgba(230,190,140,.35)');
    posts.forEach((s,k)=>{const end=k==0||k==posts.length-1,[x,y]=W2(s,t,DH),h=RH+(end?3:0),w=end?2.4:1.7;g.fillStyle='rgba(10,6,2,.35)';g.fillRect(x+w*.4,y-1,w*1.8,1.6);
      const q=g.createLinearGradient(x-w,0,x+w,0);q.addColorStop(0,'#9a7650');q.addColorStop(.4,'#6a4a2c');q.addColorStop(1,'#2a1a0c');g.fillStyle=q;g.fillRect(x-w,y-h,w*2,h);
      if(end){g.fillStyle='#7a5636';g.beginPath();g.ellipse(x,y-h,w*1.15,w*.55,0,0,6.283);g.fill();g.fillStyle='rgba(255,230,190,.35)';g.beginPath();g.ellipse(x-w*.3,y-h-.2,w*.6,w*.25,0,0,6.283);g.fill()}
      g.strokeStyle='rgba(20,10,4,.4)';g.lineWidth=.4;g.beginPath();g.moveTo(x+(r()-.5)*w,y-h+1);g.lineTo(x+(r()-.5)*w,y-2);g.stroke()});
    line(DH+RH-1,2.4,'#5a3a20','rgba(255,220,170,.45)')};
  rail(-nearSign);rail(nearSign);
  return{c:cv2,x0,y0,w:x1-x0,h:y1-y0,piles,ph:r()*6.28}}

function buildWalk(tiles,HW,HH,SS,E,has,key){const isB=(i,j)=>has.has(key(i,j)),T=E.T,N=E.N,wet=(i,j)=>!T||i<0||j<0||i>=N||j>=N||T[j*N+i]==E.WATER;
  const DH=5,TH=5,RH=11,PD=12,ax=tiles.filter(t=>t[3]).length*2>=tiles.length?1:0;
  const P=(u,v,z)=>[(u-v)*HW,(u+v)*HH-z];
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[i,j]of tiles)for(const[u,v]of[[i,j],[i+1,j],[i+1,j+1],[i,j+1]])for(const z of[-PD,DH+RH+3]){const[x,y]=P(u,v,z);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  x0-=10;y0-=8;x1+=14;y1+=16;const cv=document.createElement('canvas');cv.width=Math.ceil((x1-x0)*SS);cv.height=Math.ceil((y1-y0)*SS);const g=cv.getContext('2d');g.setTransform(SS,0,0,SS,-x0*SS,-y0*SS);
  const r=RNG(tiles[0][0]*131+tiles[0][1]*7);const tileP=(i,j,z,e=0)=>[P(i-e,j-e,z),P(i+1+e,j-e,z),P(i+1+e,j+1+e,z),P(i-e,j+1+e,z)];
  const union=(z,dx=0,dy=0,e=.02)=>{g.beginPath();for(const[i,j]of tiles){const q=tileP(i,j,z,e);q.forEach((p,k)=>g[k?'lineTo':'moveTo'](p[0]+dx,p[1]+dy));g.closePath()}};
  /* edges facing water, with the side they face */
  const edges=[];for(const[i,j]of tiles)for(const[di,dj,a,b]of[[1,0,[i+1,j],[i+1,j+1]],[0,1,[i+1,j+1],[i,j+1]],[-1,0,[i,j+1],[i,j]],[0,-1,[i,j],[i+1,j]]]){if(isB(i+di,j+dj))continue;edges.push({a,b,near:di+dj>0,water:wet(i+di,j+dj)})}
  for(const[o,al]of[[0,.22],[3,.14]]){union(0,5+o,9+o*.6);g.fillStyle=`rgba(2,16,26,${al})`;g.fill()}
  const piles=[],corner=new Set();
  const pile=(u,v)=>{const k=u+','+v;if(corner.has(k))return;corner.add(k);const[xt,yt]=P(u,v,DH-TH),yb=yt+PD,w=2.4;const q=g.createLinearGradient(xt-w,0,xt+w,0);q.addColorStop(0,'#8a6a48');q.addColorStop(.35,'#5a3e26');q.addColorStop(1,'#24160c');g.fillStyle=q;g.fillRect(xt-w,yt,w*2,PD);
    const wq=g.createLinearGradient(0,yb-6,0,yb);wq.addColorStop(0,'rgba(20,40,20,0)');wq.addColorStop(1,'rgba(20,46,26,.75)');g.fillStyle=wq;g.fillRect(xt-w,yb-6,w*2,6);g.strokeStyle='rgba(230,248,255,.55)';g.lineWidth=.9;g.beginPath();g.ellipse(xt,yb,w+1.6,1.3,0,0,Math.PI);g.stroke();piles.push([xt,yb])};
  for(const e of edges)if(e.water&&!e.near){pile(...e.a);pile(...e.b)}
  for(const e of edges)if(e.near){const A=P(...e.a,DH),B=P(...e.b,DH),C=P(...e.b,DH-TH),D=P(...e.a,DH-TH);const q=g.createLinearGradient(0,A[1],0,D[1]);q.addColorStop(0,'#6e4c2c');q.addColorStop(1,'#3a2414');g.fillStyle=q;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.lineTo(...D);g.closePath();g.fill()}
  for(const e of edges)if(e.water&&e.near){pile(...e.a);pile(...e.b)}
  /* planks: strips of constant u (or v) across the whole walk, clipped to its outline */
  g.save();union(DH);g.clip();let ia=1e9,ib=-1e9,ja=1e9,jb=-1e9;for(const[i,j]of tiles){ia=Math.min(ia,i);ib=Math.max(ib,i+1);ja=Math.min(ja,j);jb=Math.max(jb,j+1)}
  const bw=.19,gap=.028,S0=ax?ia:ja,S1=ax?ib:jb,TA=(ax?ja:ia)-.1,TB=(ax?jb:ib)+.1,W2=(sv,t)=>ax?P(sv,t,DH):P(t,sv,DH);
  for(let sP=S0;sP<S1;sP+=bw+gap){const se=sP+bw,tone=r(),base=[[112,80,50],[128,94,60],[98,70,44],[120,104,84]][tone<.15?3:tone<.5?0:tone<.85?1:2],lv=.9+r()*.2;
    const q=g.createLinearGradient(...W2(sP,0),...W2(se,0));q.addColorStop(0,rgb(base.map(v=>v*lv*1.12)));q.addColorStop(1,rgb(base.map(v=>v*lv*.86)));g.fillStyle=q;g.beginPath();[W2(sP,TA),W2(se,TA),W2(se,TB),W2(sP,TB)].forEach((p,k)=>g[k?'lineTo':'moveTo'](...p));g.fill();
    g.lineWidth=.35;for(let k=0;k<3;k++){const f=.2+k*.3;g.strokeStyle=`rgba(40,22,10,${.25+r()*.25})`;g.beginPath();for(let m=0;m<=10;m++){const t=TA+(TB-TA)*m/10,[x,y]=W2(sP+bw*f+Math.sin(m*1.3+k)*.008,t);g[m?'lineTo':'moveTo'](x,y)}g.stroke()}
    g.strokeStyle='rgba(255,226,180,.28)';g.lineWidth=.6;g.beginPath();g.moveTo(...W2(sP,TA));g.lineTo(...W2(sP,TB));g.stroke();
    g.strokeStyle='rgba(16,8,2,.8)';g.lineWidth=gap*HW*.9;g.beginPath();g.moveTo(...W2(se+gap/2,TA));g.lineTo(...W2(se+gap/2,TB));g.stroke()}
  g.restore();
  /* railings along the water edges: far ones first */
  const railE=e=>{const[ua,va]=e.a,[ub,vb]=e.b,pts=[0,.5,1].map(t=>[ua+(ub-ua)*t,va+(vb-va)*t]);
    const ln=(z,w,c1,c2)=>{const a=P(ua,va,z),b=P(ub,vb,z);g.lineCap='round';g.strokeStyle=c1;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.strokeStyle=c2;g.lineWidth=w*.35;g.beginPath();g.moveTo(a[0],a[1]-w*.3);g.lineTo(b[0],b[1]-w*.3);g.stroke()};
    ln(DH+RH*.5,1.6,'#4a2e18','rgba(230,190,140,.35)');
    for(const[u,v]of pts){const[x,y]=P(u,v,DH),w=1.7;const q=g.createLinearGradient(x-w,0,x+w,0);q.addColorStop(0,'#9a7650');q.addColorStop(.4,'#6a4a2c');q.addColorStop(1,'#2a1a0c');g.fillStyle=q;g.fillRect(x-w,y-RH,w*2,RH)}
    ln(DH+RH-1,2.4,'#5a3a20','rgba(255,220,170,.45)')};
  for(const e of edges)if(e.water&&!e.near)railE(e);for(const e of edges)if(e.water&&e.near)railE(e);
  return{c:cv,x0,y0,w:x1-x0,h:y1-y0,piles,ph:r()*6.28}}
function bridges(ctx,E){const{PLK,iso,W,H,time}=E;if(!PLK)return false;if(!BR||BR.sig!=PLK.length)bridgeInit(E);
  const[X0,Y0]=iso(0,0);
  for(const b of BR.list){const x=X0+b.x0,y=Y0+b.y0;if(x>W||y>H||x+b.w<0||y+b.h<0)continue;
    /* rings spreading from each pile, under the bridge sprite so the piles stay on top */
    if((E.LQ|0)<2){ctx.save();ctx.lineWidth=.8;for(let k=0;k<b.piles.length;k++){const[px,py]=b.piles[k];for(let m=0;m<2;m++){const u=((time*.45+k*.37+m*.5+b.ph)%1),rx=3+u*9,a=(1-u)*.35;
        ctx.strokeStyle=`rgba(225,245,255,${a})`;ctx.beginPath();ctx.ellipse(X0+px,Y0+py+.5,rx,rx*.42,0,0,6.283);ctx.stroke()}}ctx.restore()}
    ctx.drawImage(b.c,x,y,b.w,b.h)}
  return true}

/* ---------------- open up the fields ----------------
   Runs once after world generation (before anything reads O). Trees and loose obstacles are thinned by a fixed hash and then
   spaced so every kept one has open ground round it. Designed pieces (walls, gates, buildings, fences, bridges, town props,
   landmark circles) are untouched: only the listed scatter types are considered, and E.keep(i,j) protects set pieces. */
function thin(E){const{O,N,keep}=E,TREE=new Set([1,20,22,23,35]),ROCK=new Set([2,3,15,21,36,37]),dropT=E.dropTree??.45,dropR=E.dropRock??.5,gapT=E.gapTree??2.3,gapR=E.gapRock??2.9;
  const h=(i,j,s)=>H32(i*7+s,j*13+s*3,s);let before=0,after=0;const kept=[];
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=j*N+i,o=O[q],tr=TREE.has(o);if(!tr&&!ROCK.has(o))continue;before++;
    if(keep&&keep(i,j,o)){after++;continue}
    if(h(i,j,71)<(tr?dropT:dropR)){O[q]=0;continue}
    /* spacing against everything already kept (scan back over the rows above and this row to the left) */
    const g=tr?gapT:gapR,R=Math.ceil(g);let near=false;
    for(let b=-R;b<=0&&!near;b++)for(let a=-R;a<=R;a++){if(b==0&&a>=0)break;const x=i+a,y=j+b;if(x<0||y<0)continue;const o2=O[y*N+x];if(!TREE.has(o2)&&!ROCK.has(o2))continue;const g2=Math.max(g,ROCK.has(o2)?gapR:gapT);if(Math.hypot(a,b)<g2){near=true;break}}
    if(near){O[q]=0;continue}after++}
  return{before,after}}

window.FLORA={trees,drawTree,bridges,thin,version:1};
})();
