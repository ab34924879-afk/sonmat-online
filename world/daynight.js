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
let LM=null,LG=null,FF=null;
/* the same soft spot in white, for the multiplied night map (white = no darkening) */
const HOLEW={};
function holeW(c){c=c||'255,255,255';if(HOLEW[c])return HOLEW[c];const cv=HOLEW[c]=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,`rgba(${c},1)`);r.addColorStop(.3,`rgba(${c},.88)`);r.addColorStop(.62,`rgba(${c},.42)`);r.addColorStop(1,`rgba(${c},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);return cv}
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
    /* b427: the evening and morning colour MULTIPLY the scene (like the night map) instead of laying a translucent sheet over it:
       the old orange sheet lifted every shadow, so on big PC screens the evening fields looked flat, muddy and blurry */
    const mul=(t,a)=>{const c=i=>Math.round(255-(255-t[i])*a);ctx.globalCompositeOperation='multiply';ctx.fillStyle=`rgb(${c(0)},${c(1)},${c(2)})`;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'};
    if(ST.dusk>.01){mul([255,226,198],ST.dusk);
      if(!lo){ctx.globalCompositeOperation='soft-light';ctx.fillStyle=lin(ctx,0,0,0,H,[`rgba(255,150,80,${.22*ST.dusk})`,`rgba(120,60,120,${.16*ST.dusk})`]);ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}}
    if(ST.dawn>.01){mul([255,228,220],ST.dawn);
      if(!lo){ctx.globalCompositeOperation='soft-light';ctx.fillStyle=lin(ctx,0,0,0,H,[`rgba(255,200,150,${.2*ST.dawn})`,`rgba(150,140,210,${.15*ST.dawn})`]);ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}}
    ctx.globalAlpha=pa}
  if(k<.005)return 0;
  /* moonlight drains a little colour before it darkens (desktop: one blend fill) */
  if(!lo){ctx.globalCompositeOperation='saturation';ctx.fillStyle=`rgba(128,128,128,${.22*k})`;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}
  /* b406 clear night: the light map now MULTIPLIES the world by a moonlit blue instead of laying a translucent navy sheet over it.
     A sheet lifts the shadows and halves the contrast (the scene looked foggy and washed out); multiplying keeps blacks black and
     every outline, face and armour edge as crisp as by day, only darker and bluer. Lights are white holes in the map (no darkening). */
  const mf=k*(1+.12*ST.mid),T0=[146,160,214],c=i=>Math.round(255-(255-T0[i])*mf);
  const S=o.MOBILE?5:4,lw=Math.ceil(W/S)+1,lh=Math.ceil(H/S)+1;
  if(!LM){LM=document.createElement('canvas');LG=LM.getContext('2d')}
  if(LM.width!=lw||LM.height!=lh){LM.width=lw;LM.height=lh}
  const g=LG;g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle=`rgb(${c(0)},${c(1)},${c(2)})`;g.fillRect(0,0,lw,lh);
  const hs=holeW();
  /* the hero's own glow: a wide soft ring of sight, so nearby monsters are always visible */
  /* (b406: the ring is pale moonlight, not white, so the hero still stands in the night's blue) */
  {const hm=holeW('214,224,255'),r=Math.min(W,H)*.46/S;g.globalAlpha=.55;g.drawImage(hm,o.px/S-r,o.py/S-r*.8,r*2,r*1.6);const r2=r*.42;g.globalAlpha=.3;g.drawImage(hm,o.px/S-r2,o.py/S-r2*.9-30/S,r2*2,r2*1.8)}
  let n=0;const cap=o.MOBILE?40:90;
  for(const L of o.lights){const x=L[0],y=L[1],rr=L[2]*1.15,al=L[4];if(x+rr<0||x-rr>W||y+rr<0||y-rr>H)continue;if(++n>cap)break;
    g.globalAlpha=(window.HRM?Math.min(.8,al*1.4):Math.min(.95,al*1.9));const r=rr/S;/* lights hang above the ground: the pool they throw sits a little below the flame */g.drawImage(hs,x/S-r,(y+rr*.22)/S-r*.8,r*2,r*1.6)}
  /* b493 F (B-046 승인 92점, 게임이 ?fr=0 이 아닐 때 넘김): small soft holes around fire-island creatures, same white hole as a lamp */
  if(o.holes)for(const L of o.holes){const r=L[2]/S;if(L[0]+L[2]<0||L[0]-L[2]>W||L[1]+L[2]<0||L[1]-L[2]>H)continue;g.globalAlpha=L[3];g.drawImage(hs,L[0]/S-r,L[1]/S-r*.7,r*2,r*1.4)}
  g.globalAlpha=1;
  const sm=ctx.imageSmoothingEnabled,sq=ctx.imageSmoothingQuality;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=lo?'low':'medium';
  ctx.globalCompositeOperation='multiply';ctx.drawImage(LM,0,0,lw,lh,0,0,lw*S,lh*S);ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=sm;ctx.imageSmoothingQuality=sq;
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

/* ---------- 게임 시간 다이얼 (빌드 337) ----------
   The two-hour day is read as a 24-hour game clock: mid-dawn is 06:00, mid-dusk 18:00, so one game hour is five real minutes.
   A small gold-rimmed window over the HP and MP bars: the sun and the moon turn on one wheel and rise and set behind two hills
   (a lone watchtower on the far one), the sky behind them follows the real light of the world, and stars come out at night.
   Tapping it tells the time and how long until night or morning.
   It is plain SVG updated once a second at most, and only touched when the game minute changes, so it costs nothing per frame. */
const gHour=s=>((6+s/300)%24+24)%24;
function clockTxt(s){const h=gHour(s),H=Math.floor(h),M=Math.floor((h-H)*60);return String(H).padStart(2,'0')+':'+String(M).padStart(2,'0')}
function period(){return ST.dusk>.3?'해질녘':ST.dawn>.05&&ST.s<DAY/2?'새벽':ST.night?'밤':'낮'}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),rgb=c=>`rgb(${c.map(v=>Math.round(v)).join(',')})`;
const SKY={day:[[74,146,214],[170,214,240]],night:[[6,11,34],[24,38,86]],dusk:[[70,62,128],[255,150,84]],dawn:[[96,98,168],[255,184,150]]};
const DIAL_SVG=`<svg class="tdDial" viewBox="0 0 64 64" aria-hidden="true"><defs>
<linearGradient id="tdRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dc98"/><stop offset=".35" stop-color="#c89a52"/><stop offset=".7" stop-color="#7a5528"/><stop offset="1" stop-color="#3b2710"/></linearGradient>
<linearGradient id="tdRim2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e9c983"/><stop offset=".5" stop-color="#8a6534"/><stop offset="1" stop-color="#3a2812"/></linearGradient>
<linearGradient id="tdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset="1"/></linearGradient>
<radialGradient id="tdSun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".3" stop-color="#ffd25e" stop-opacity=".85"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
<radialGradient id="tdMoonG"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".7"/><stop offset="1" stop-color="#a8c0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="tdGlass" cx=".35" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="tdShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<radialGradient id="tdGlow" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#ffe6b0" stop-opacity=".45"/><stop offset="1" stop-color="#ffe6b0" stop-opacity="0"/></radialGradient>
<clipPath id="tdWin"><circle cx="32" cy="32" r="21.5"/></clipPath>
<mask id="tdCres"><rect width="64" height="64" fill="#fff"/><circle cx="35.4" cy="50" r="4.4" fill="#000"/></mask></defs>
<circle cx="32" cy="32" r="31" fill="#120c06"/><circle cx="32" cy="32" r="30" fill="url(#tdRim)"/>
<g stroke="#2a1a08" stroke-width="1.1" stroke-linecap="round" opacity=".75">${Array.from({length:24},(_,i)=>{const a=i/24*6.2832,l=i%6?1.3:2.4,c=Math.cos(a),s=Math.sin(a);return`<line x1="${(32+s*28.6).toFixed(2)}" y1="${(32-c*28.6).toFixed(2)}" x2="${(32+s*(28.6-l)).toFixed(2)}" y2="${(32-c*(28.6-l)).toFixed(2)}"/>`}).join('')}</g>
<circle cx="32" cy="32" r="24.2" fill="url(#tdRim2)"/><circle cx="32" cy="32" r="22.4" fill="#0c0805"/>
<g clip-path="url(#tdWin)"><rect class="tdSkyR" x="8" y="8" width="48" height="48" fill="url(#tdSky)"/><ellipse cx="32" cy="40" rx="26" ry="12" fill="url(#tdGlow)" class="tdGl"/>
<g class="tdCl" fill="#fff" opacity=".2"><ellipse cx="21" cy="21" rx="6" ry="1.6"/><ellipse cx="25" cy="19.6" rx="3.6" ry="1.5"/><ellipse cx="43" cy="26" rx="5" ry="1.3"/></g>
<g class="tdStars" fill="#fff">${[[20,20,.7],[27,15,.5],[39,17,.8],[45,24,.55],[24,27,.45],[36,24,.4],[16,30,.4],[48,31,.5],[31,20,.35]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<g class="tdRot"><circle cx="32" cy="23" r="10.5" fill="url(#tdSun)"/><circle cx="32" cy="23" r="4.6" fill="#fff4c2" stroke="#ffbe3c" stroke-width=".9"/>
<circle cx="32" cy="51" r="8" fill="url(#tdMoonG)"/><circle cx="32" cy="51" r="4.6" fill="#eef0e2" mask="url(#tdCres)"/></g>
<path class="tdH1" d="M8 40.5C15 36.6 20 35.8 26 38.2S38 37 44 34.6 53 35.2 56 37.4V56H8Z"/>
<path class="tdTw" d="M42.6 36v-5.6l-.9-.5v-1.4l2.3-2.2 2.3 2.2v1.4l-.9.5V36Z"/>
<path class="tdH2" d="M8 45.2C14 41.5 21 40.8 28 43.2S41 44.3 47 41.8 54 41 56 42V56H8Z"/>
<path d="M8 40.5C15 36.6 20 35.8 26 38.2S38 37 44 34.6 53 35.2 56 37.4V56H8Z" fill="url(#tdShade)"/>
<path d="M8 45.2C14 41.5 21 40.8 28 43.2S41 44.3 47 41.8 54 41 56 42V56H8Z" fill="url(#tdShade)"/>
<g class="tdPn" fill="#0a140c" opacity=".75"><path d="M16 43.6l1.5-4 1.5 4z"/><path d="M18.6 43.2l1.2-3.2 1.2 3.2z"/><path d="M36 44.6l1.4-3.6 1.4 3.6z"/></g>
<path class="tdHL" d="M8 45.2C14 41.5 21 40.8 28 43.2S41 44.3 47 41.8 54 41 56 42" fill="none" stroke-width=".6"/>
<rect x="43.5" y="30.6" width="1" height="1.5" rx=".3" class="tdLamp" fill="#ffd27a"/></g>
<circle cx="32" cy="32" r="21.5" fill="url(#tdGlass)"/><circle cx="32" cy="32" r="21.5" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/>
<image href="ui/hq/btn-ring.webp" x="-1.5" y="-1.5" width="67" height="67" preserveAspectRatio="none"/></svg>`;
let dEl=null,dKey='',dQ=null,dN=0;
function dial(el){if(!el)return;update();
  if(dEl!==el){dEl=el;const u='_'+(++dN);el.innerHTML=`<span class="tdW tdL"></span>${DIAL_SVG.replace(/(id="|url\(#)(td\w+)/g,'$1$2'+u)}<span class="tdW tdR"></span>`;dKey='';
    const q=c=>el.querySelector(c);dQ={L:q('.tdL'),R:q('.tdR'),st:el.querySelectorAll('linearGradient[id^=tdSky] stop'),rot:q('.tdRot'),stars:q('.tdStars'),h1:q('.tdH1'),h2:q('.tdH2'),tw:q('.tdTw'),hl:q('.tdHL'),lamp:q('.tdLamp'),gl:q('.tdGl'),cl:q('.tdCl')}}
  const t=clockTxt(ST.s),p=period(),key=t+p;if(key===dKey)return;dKey=key;
  dQ.L.textContent=p;dQ.R.textContent=t;el.classList.toggle('night',ST.night);el.title=`게임 시간 ${t} · ${p}`;
  /* the wheel: the sun is at the top at 12:00, on the eastern hill at 06:00 and sinks in the west at 18:00 */
  dQ.rot.setAttribute('transform',`rotate(${((gHour(ST.s)-12)*15).toFixed(2)} 32 37)`);
  const k=ST.k,du=Math.min(1,ST.dusk*1.1),dw=Math.min(1,ST.dawn*1.1);
  let top=mix(SKY.day[0],SKY.night[0],k),bot=mix(SKY.day[1],SKY.night[1],k);
  if(du>0){top=mix(top,SKY.dusk[0],du*.85);bot=mix(bot,SKY.dusk[1],du*.85)}if(dw>0){top=mix(top,SKY.dawn[0],dw*.85);bot=mix(bot,SKY.dawn[1],dw*.85)}
  dQ.st[0].setAttribute('stop-color',rgb(top));dQ.st[1].setAttribute('stop-color',rgb(bot));
  dQ.stars.setAttribute('opacity',(Math.max(0,k-.15)/.85*.95).toFixed(2));
  /* hills: green in the day, ink-blue at night, warm-shadowed at dusk */
  const far=mix(mix([58,92,60],[18,28,48],k),[70,48,60],du*.5),near=mix(mix([34,58,36],[8,14,28],k),[44,28,34],du*.5);
  dQ.h1.setAttribute('fill',rgb(far));dQ.tw.setAttribute('fill',rgb(mix(far,[0,0,0],.35)));dQ.h2.setAttribute('fill',rgb(near));
  dQ.hl.setAttribute('stroke',`rgba(255,${Math.round(210-60*du)},${Math.round(140-60*du)},${(.25+.35*Math.max(du,dw)).toFixed(2)})`);
  dQ.gl.setAttribute('opacity',(1-k*.75+du*.4).toFixed(2));dQ.cl.setAttribute('opacity',(.22*(1-k*.6)).toFixed(2));
  dQ.lamp.setAttribute('opacity',(k>.3?Math.min(1,(k-.3)/.4):0).toFixed(2))}
/* what a tap on the dial says */
function info(under){update();const m=Math.max(1,Math.ceil(left()/60)),t=clockTxt(ST.s),p=period();
  if(under)return`게임 시간 ${t} · 땅속에는 낮과 밤이 없어요`;
  return ST.night?`🌙 게임 시간 ${t} · 밤 · 아침까지 ${m}분 · 언데드 강화`:`☀ 게임 시간 ${t} · ${p} · 밤까지 ${m}분`}

window.DAYNIGHT={update,draw,badge,dial,info,clock:()=>{update();return clockTxt(ST.s)},get k(){return ST.k},get night(){return ST.night},get state(){return ST},left,
  set(s){ovr=s==null?null:+s;ovrAt=performance.now();update()}};
update();
})();
