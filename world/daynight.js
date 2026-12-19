/* 손맛 온라인 · 낮과 밤 (빌드 333)
   One day lasts two real hours: one hour of day, one hour of night, the same moment for every player (it follows the clock, not the session).
   Dusk and dawn each take 12 minutes: the light warms and dims slowly at dusk, and night pales into a rose-gold dawn.
   The night is darkest at midnight (the middle of the night hour) and a little lighter near dusk and dawn.

   How it is drawn (cheap on phones):
   - one small light map (a quarter of the screen) is filled with night blue, every light in the frame cuts a soft hole in it,
     and it is stretched over the world in a single drawImage: lamps, windows, campfires, spells and the hero's own glow stay lit
   - warm colour for the lights is added afterwards by the game's own light pass (boosted at night)
   - fireflies over grass at night, a rose-amber wash at dusk and a pink-gold one at dawn
   Underground (dungeon layers) there is no day or night.

   Test: add ?tod=dusk / night / dawn / day / midnight to the address, or call DAYNIGHT.set(seconds) / DAYNIGHT.set(null). */
(function(){
'use strict';
const CYC=7200,DAY=3600,TR=720;
let ovr=null;
try{const q=new URLSearchParams(location.search).get('tod');if(q!=null){const M={day:1500,dusk:DAY,night:DAY+900,midnight:DAY+1800,dawn:CYC-1,morning:600};ovr=M[q]!=null?M[q]:isFinite(+q)?+q:null}}catch(e){}
let ovrAt=performance.now();
/* seconds into the 2 h day: 0 = mid-dawn, 3600 = mid-dusk */
function sec(){if(ovr!=null)return ((ovr+(performance.now()-ovrAt)/1000)%CYC+CYC)%CYC;return ((Date.now()/1000)%CYC+CYC)%CYC}
const ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
/* darkness 0..1, dusk glow 0..1, dawn glow 0..1, midnight depth 0..1 */
function calc(s){const h=TR/2;let k,dusk=0,dawn=0;
  if(s<h){k=1-ss((s+h)/TR);dawn=Math.sin(Math.PI*ss((s+h)/TR))}
  else if(s<DAY-h){k=0;/* golden hour: the last 10 minutes of day warm up */const g=(s-(DAY-h-600))/600;if(g>0)dusk=ss(g)*.55}
  else if(s<DAY+h){const u=(s-(DAY-h))/TR;k=ss(u);dusk=.55+.45*Math.sin(Math.PI*Math.min(1,u*1.25))*(1-ss(u*.9))}
  else if(s<CYC-h){k=1;/* the first minutes after dark keep a little of the afterglow */const a=(s-(DAY+h))/300;if(a<1)dusk=.25*(1-ss(a))}
  else{const u=(s-(CYC-h))/TR;k=1-ss(u);dawn=Math.sin(Math.PI*ss(u))}
  const mid=s>=DAY&&s<CYC?Math.pow(Math.sin(Math.PI*(s-DAY)/DAY),2):0;
  return{k,dusk:Math.max(0,Math.min(1,dusk)),dawn:Math.max(0,Math.min(1,dawn)),mid}}
const ST={k:0,dusk:0,dawn:0,mid:0,s:0,night:false};
function update(){const s=sec(),c=calc(s);ST.s=s;ST.k=c.k;ST.dusk=c.dusk;ST.dawn=c.dawn;ST.mid=c.mid;ST.night=c.k>=.5;return ST}
/* seconds until the next change (night falls at 3600, day breaks at 0) */
function left(){const s=ST.s;return ST.night?CYC-s:DAY-s}

/* ---------- light map ---------- */
let LM=null,LG=null,HOLE=null,FF=null;
function hole(){if(HOLE)return HOLE;HOLE=document.createElement('canvas');HOLE.width=HOLE.height=64;const g=HOLE.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.3,'rgba(0,0,0,.88)');r.addColorStop(.62,'rgba(0,0,0,.42)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return HOLE}
function ffSpr(){if(FF)return FF;FF=document.createElement('canvas');FF.width=FF.height=32;const g=FF.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);
  r.addColorStop(0,'rgba(250,255,200,1)');r.addColorStop(.12,'rgba(225,255,140,.9)');r.addColorStop(.4,'rgba(170,240,90,.28)');r.addColorStop(1,'rgba(150,230,80,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return FF}
/* fireflies: fixed spots on a world-anchored grid, so they stay put on the ground while the camera moves */
const FLY=[];for(let i=0;i<28;i++){const r=(n=>{const x=Math.sin(n*127.1+i*311.7)*43758.5453;return x-Math.floor(x)});FLY.push({u:r(1),v:r(2),p:r(3)*6.283,f:.6+r(4)*1.2,s:.7+r(5)*.6,a:r(6)*6.283})}

/* o: {W,H,camX,camY,lights,px,py,LQ,MOBILE,dlay,region,time,zm}
   draws the night over the finished world (before labels and spell light), returns the darkness used */
function draw(ctx,o){update();
  const k=o.dlay?0:ST.k;
  const W=o.W,H=o.H,lo=o.MOBILE||o.LQ>=1;
  /* dusk and dawn colour: a rose-amber evening, a pink-gold morning (one translucent fill) */
  if(!o.dlay&&(ST.dusk>.01||ST.dawn>.01)){const pa=ctx.globalAlpha;ctx.globalAlpha=1;
    if(ST.dusk>.01){ctx.fillStyle=`rgba(255,128,60,${.13*ST.dusk})`;ctx.fillRect(0,0,W,H);
      if(!lo){ctx.globalCompositeOperation='soft-light';ctx.fillStyle=lin(ctx,0,0,0,H,[`rgba(255,150,80,${.45*ST.dusk})`,`rgba(120,60,120,${.35*ST.dusk})`]);ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}}
    if(ST.dawn>.01){ctx.fillStyle=`rgba(255,170,170,${.1*ST.dawn})`;ctx.fillRect(0,0,W,H);
      if(!lo){ctx.globalCompositeOperation='soft-light';ctx.fillStyle=lin(ctx,0,0,0,H,[`rgba(255,200,150,${.4*ST.dawn})`,`rgba(150,140,210,${.3*ST.dawn})`]);ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}}
    ctx.globalAlpha=pa}
  if(k<.005)return 0;
  /* moonlight drains colour before it darkens (desktop: one blend fill) */
  if(!lo){ctx.globalCompositeOperation='saturation';ctx.fillStyle=`rgba(128,128,128,${.32*k})`;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}
  /* how dark: the field stays readable (monsters must still show), deeper at midnight */
  const A=k*(.5+.08*ST.mid);
  const S=o.MOBILE?5:4,lw=Math.ceil(W/S)+1,lh=Math.ceil(H/S)+1;
  if(!LM){LM=document.createElement('canvas');LG=LM.getContext('2d')}
  if(LM.width!=lw||LM.height!=lh){LM.width=lw;LM.height=lh}
  const g=LG;g.globalCompositeOperation='copy';g.globalAlpha=1;g.fillStyle=`rgba(7,14,42,${A})`;g.fillRect(0,0,lw,lh);
  g.globalCompositeOperation='destination-out';const hs=hole();
  /* the hero's own glow: a wide soft ring of sight, so nearby monsters are always visible */
  {const r=Math.min(W,H)*.46/S;g.globalAlpha=.5;g.drawImage(hs,o.px/S-r,o.py/S-r*.8,r*2,r*1.6);const r2=r*.42;g.globalAlpha=.35;g.drawImage(hs,o.px/S-r2,o.py/S-r2*.9-30/S,r2*2,r2*1.8)}
  let n=0;const cap=o.MOBILE?40:90;
  for(const L of o.lights){const x=L[0],y=L[1],rr=L[2]*1.15,al=L[4];if(x+rr<0||x-rr>W||y+rr<0||y-rr>H)continue;if(++n>cap)break;
    g.globalAlpha=Math.min(.95,al*1.9);const r=rr/S;/* lights hang above the ground: the pool they throw sits a little below the flame */g.drawImage(hs,x/S-r,(y+rr*.22)/S-r*.8,r*2,r*1.6)}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const sm=ctx.imageSmoothingEnabled,sq=ctx.imageSmoothingQuality;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=lo?'low':'medium';
  ctx.drawImage(LM,0,0,lw,lh,0,0,lw*S,lh*S);ctx.imageSmoothingEnabled=sm;ctx.imageSmoothingQuality=sq;
  /* fireflies over grass and meadows */
  const rg=o.region;if(k>.3&&(rg=='field'||rg=='orc'||rg=='ruin')){const sp=ffSpr(),nF=o.MOBILE?12:o.LQ>=2?10:22,t=o.time,cw=W+240,ch=H+240,fa=(k-.3)/.7;
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<nF;i++){const f=FLY[i],bx=((f.u*cw-o.camX)%cw+cw)%cw-120,by=((f.v*ch-o.camY)%ch+ch)%ch-120,
      x=bx+Math.sin(t*.37*f.f+f.a)*26+Math.sin(t*1.1*f.f+f.p)*6,y=by+Math.cos(t*.29*f.f+f.p)*16+Math.sin(t*.9+f.a)*5,
      bl=Math.pow(Math.max(0,Math.sin(t*f.f*1.3+f.p)),3);if(bl<.04)continue;const r=7*f.s*(.7+.3*bl);ctx.globalAlpha=fa*bl*.9;ctx.drawImage(sp,x-r,y-r,r*2,r*2)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  return k}

function lin(c,x0,y0,x1,y1,cols){const g=c.createLinearGradient(x0,y0,x1,y1);cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}

/* the badge under the minimap: sun or moon and the time left */
let lastB='';
function badge(el,dlay){if(!el)return;update();const m=Math.max(1,Math.ceil(left()/60));
  const t=dlay?'':ST.night?`🌙 밤 · 아침까지 ${m}분 · 언데드 강화`:ST.dawn>.05&&ST.s<DAY/2?`🌅 새벽 · 해가 뜨는 중`:ST.dusk>.3?`🌇 해질녘 · 밤까지 ${m}분`:`☀ 낮 · 밤까지 ${m}분`;
  if(t!==lastB){lastB=t;el.textContent=t;el.classList.toggle('night',ST.night);el.hidden=!t}}

window.DAYNIGHT={update,draw,badge,get k(){return ST.k},get night(){return ST.night},get state(){return ST},left,
  set(s){ovr=s==null?null:+s;ovrAt=performance.now();update()}};
update();
})();
