/* 손맛 온라인 · 타격감 (fieldfx/hitfeel.js, 빌드 446 시안)
   무기가 몬스터에 닿는 순간을 짧고 선명하게 보여 줍니다. 데미지·명중·판정·능력치는 전혀 건드리지 않고, hit()이 이미 정한 결과를 그림으로만 옮깁니다.
   1) 닿는 자리: 몬스터 몸의 "때린 쪽" 표면(가운데가 아님)에 0.16초짜리 베임 선 + 작은 별빛. 얼굴과 몸을 가리지 않게 크기와 시간을 아낌.
   2) 무기·마법마다 다른 모양: 검(베임 선·흰 금빛 불똥), 지팡이 근접(둔탁한 충격 고리·흙먼지), 화살(꿰뚫는 짧은 줄), 화염구(둥근 불씨 폭발),
      화염 화살(붉은 관통 줄·불씨), 벼락(푸른 갈래 번개), 벼락비(보랏빛 잔번개). 치명타는 X자 두 번 베임 + 아주 짧은 화면 흔들림.
   3) 피격 반응: 맞은 방향으로 몇 픽셀 밀렸다가(0.04초) 돌아옴(0.26초) + 처음 0.1초 떨림. 그림 위치만 움직이고 실제 좌표(m.x, m.y)는 그대로.
      보스는 밀리지 않고 묵직하게 떨기만 하고, 발밑에 흙먼지 고리.
   4) 죽음: 마지막 일격 방향으로 미끄러지며 쓰러지고 발밑에 먼지 고리와 파편 몇 개.
   5) 보스 내려찍기·도약 착지: 땅 충격파 두 겹과 짧은 균열.
   그림은 처음 한 번 작은 캔버스에 구워 두고(별빛·빛망울) 매 프레임은 drawImage와 짧은 선만 그립니다. 불똥 수는 폰·저화질에서 줄고 상한이 있어요.
   끄기(비교용): 주소 뒤에 ?hitfeel=0 */
(function(){'use strict';
if(/[?&]hitfeel=0\b/.test(location.search)){window.HITFEEL=null;return}
const MOB=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&innerWidth<1100);
const FX=[],SP=[],KB=new WeakMap();let clk=0;
const MAXFX=MOB?14:24,MAXSP=MOB?60:110;
/* b455: on a phone at 1x a few pixels of push last only two or three frames, so the pushed pose holds a little longer there (same distance);
   a killing blow holds for 60 ms before the body is thrown */
const PH=MOB?.12:.09,HOLD=.06;
const rnd=Math.random,cl=(a,b,x)=>x<a?a:x>b?b:x;

/* ---------- baked sprites ---------- */
const TINT=new Map();let STAR=null,GLOW=null;
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function bake(){if(STAR)return;
  /* four-point flare: two thin crossed streaks and a small hot core */
  STAR=mk(64,64);let g=STAR.getContext('2d');g.translate(32,32);g.globalCompositeOperation='lighter';
  for(const[rx,ry,a]of[[30,2.2,1],[2.2,30,1],[17,1.4,.55]]){for(const r of[0,Math.PI/4]){if(a<1&&r===0)continue;g.save();g.rotate(a<1?r:0);
    const q=g.createRadialGradient(0,0,0,0,0,Math.max(rx,ry));q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.35,`rgba(255,255,255,${a*.55})`);q.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=q;g.beginPath();g.ellipse(0,0,rx,ry,0,0,6.283);g.fill();g.restore();if(a===1)break}}
  const q=g.createRadialGradient(0,0,0,0,0,9);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-9,-9,18,18);
  GLOW=mk(64,64);g=GLOW.getContext('2d');const q2=g.createRadialGradient(32,32,0,32,32,32);q2.addColorStop(0,'rgba(255,255,255,.9)');q2.addColorStop(.4,'rgba(255,255,255,.35)');q2.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q2;g.fillRect(0,0,64,64)}
/* a white sprite tinted once per colour (white core kept, colour around it) */
function tint(src,rgb){const k=(src===STAR?'s':'g')+rgb;let c=TINT.get(k);if(c)return c;c=mk(64,64);const g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';
  const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.18,`rgba(${rgb},.65)`);q.addColorStop(1,`rgba(${rgb},1)`);g.fillStyle=q;g.fillRect(0,0,64,64);TINT.set(k,c);return c}

/* ---------- looks per blow ---------- */
/* core = streak/cut colour, glow = halo, spark = flying bits, n = sparks, kb = push in px, g = spark gravity (negative floats up) */
const LOOK={
  slash:{core:'255,250,235',glow:'255,214,140',spark:['255,246,214','255,206,120'],n:6,kb:7,g:420,cut:1},
  blunt:{core:'255,236,200',glow:'255,190,120',spark:['230,210,170','190,160,120'],n:5,kb:8,g:520,ring:1},
  pierce:{core:'240,250,255',glow:'170,220,255',spark:['235,245,255','170,215,255'],n:4,kb:3,g:420,line:1},
  /* B-113 a drawn thrust: one narrow straight line that stops at the point, sparks in a tight cone, no cut */
  thrust:{core:'250,253,255',glow:'205,228,255',spark:['245,250,255','205,225,250'],n:5,kb:7,g:420,stab:1},
  fire:{core:'255,236,170',glow:'255,130,40',spark:['255,200,90','255,120,40'],n:8,kb:5,g:-120,burst:1},
  flame:{core:'255,236,170',glow:'255,90,30',spark:['255,170,60','255,90,40'],n:6,kb:5,g:-90,line:1},
  /* ?feel=w (fieldfx/feel2.js): the one-hand sword keeps 'slash'. len/wid scale the cut, hold = the body stops dead this long before it is pushed, ph = how long the push stays */
  dagger:{core:'255,250,235',glow:'255,214,140',spark:['255,246,214','255,206,120'],n:4,kb:4,g:420,cut:1,len:.62,wid:.75,ph:.05},
  rapier:{core:'245,252,255',glow:'190,225,255',spark:['240,248,255','190,220,255'],n:4,kb:5,g:420,cut:1,len:1.15,wid:.55,ph:.07},
  two:{core:'255,248,228',glow:'255,200,120',spark:['255,240,200','255,190,100'],n:7,kb:10,g:460,cut:1,len:1.28,wid:1.3,ph:.12,hold:.05},
  /* fieldfx/magefx.js: the staff's plain blow; that file draws the burst, so here only the push (as blunt), a small flare and a few sparks */
  staff:{core:'235,255,255',glow:'110,226,236',spark:['225,252,255','130,226,236'],n:4,kb:8,g:260},
  /* 새 스킬 (index.html의 SK40): 서리 화살, 마력탄 */
  frost:{core:'240,252,255',glow:'110,205,255',spark:['226,248,255','130,210,250'],n:6,kb:3,g:380,line:1},
  /* fieldfx/bashfx.js: that file draws the shield's blow, so here only the push (as blunt), no flare */
  bash:{core:'240,232,214',glow:'150,136,112',spark:['214,206,190','190,150,104'],n:3,kb:8,g:520,plain:1},
  /* fieldfx/frostfx.js: that file throws the ice, so here only the push and a small pale flare */
  ice:{core:'232,238,242',glow:'178,198,212',spark:['226,234,240','176,196,212'],n:3,kb:3,g:380},
  star:{core:'240,242,255',glow:'140,150,255',spark:['220,226,255','150,160,255'],n:4,kb:2.5,g:200,line:1},
  bolt:{core:'235,248,255',glow:'110,190,255',spark:['210,240,255','140,200,255'],n:7,kb:3.5,g:300,arcs:3},
  storm:{core:'240,230,255',glow:'160,120,255',spark:['220,205,255','150,170,255'],n:4,kb:2.5,g:300,arcs:2}};

let VH=m=>((m.t&&m.t.h)||40)*.9;
// Keep the most recent selected contact visible through its first flash.
// The oldest ordinary effect still leaves first. Do not raise the cap.
function room47(){
  if(FX.length<MAXFX)return;
  const i=FX.findIndex(f=>!f.focus47||f.t>=.1);
  if(i>0)FX.splice(i,1);else FX.shift();
}
function pushSp(x,y,vx,vy,life,col,w,g,fresh41=false){if(SP.length>=MAXSP)SP.shift();SP.push({x,y,vx,vy,t:0,life,col,w,g,fresh41})}

/* ---------- api ---------- */
const H={};
H.vh=f=>{VH=f};
/* where a blow shows on a body that stands behind the hero on screen (B-128, B-125): null when it does not. X,Y the body's feet, A the hero's feet, T the weapon's point, all in screen px.
   The usual spot is kept while it can be seen; if the hero stands before it, the nearest part of the body on the weapon's side is taken instead */
H.seen=(m,X,Y,A,T)=>{if(Y>A[1]-3)return null;const h=cl(16,120,VH(m));let x=X,y=Y-h*.5;if(Math.abs(x-A[0])<17&&y>A[1]-60){const g=T[0]<A[0]-3?-1:T[0]>A[0]+3?1:0;/* beside the hero, not on the weapon's own light */x=A[0]+(g||1)*17;y=cl(Y-h*.88,Y-h*.45,T[1])}return{x,y}};
/* m: struck monster; o: {ax,ay attacker tile pos, kind, crit, boss, cs combo step, lq, iso} → returns screen shake to add (0 = none) */
H.hit=function(m,o){bake();if(!FOUR&&o.mv&&o.mv.base)o.mv=null;const iso=o.iso,[X,Y]=iso(m.x,m.y),[AX,AY]=iso(o.ax,o.ay);let dx=X-AX,dy=Y-AY,dl=Math.hypot(dx,dy);if(dl<1){dx=m.face<0?-1:1;dy=0;dl=1}dx/=dl;dy/=dl;
  const L=o.mv&&o.mv.thrust?LOOK.thrust:LOOK[o.wp]||LOOK[o.kind]||LOOK.slash,h=cl(16,120,VH(m)),boss=!!o.boss,lq=o.lq|0,sc=(boss?1.3:1)*(o.crit?1.25:1)*cl(.75,1.25,h/54);
  /* the struck face: a little in from the body's edge toward the attacker, about mid-height */
  const r=cl(6,30,h*.3)*(o.wp==='staff'?.25:o.thin?.6:1);let cx=X-dx*r,cy=Y-h*.5-dy*r*.45;
  /* B-113: a drawn blow lands where its blade is: the point of the drawn blade (its outer 18 px) nearest to the middle of the body */
  if(o.mv){const v=o.mv,tx=AX+v.tx,ty=AY+v.ty,q=cl(0,18,(tx-X)*v.bx+(ty-Y+h*.5)*v.by),px=tx-v.bx*q,py=ty-v.by*q;
    /* a body too small and low for the blade to reach on screen keeps the usual place */if(Math.hypot(px-X,py-Y+h*.5)<h*.5+16){cx=px;cy=py;if(v.thrust){dx=v.bx;dy=v.by}}}
  room47();FX.push({k:o.kind,focus47:!!o.focus47,fresh41:o.fresh41,L,x:cx,y:cy,X,Y,dx,dy,t:0,life:L.burst?.26:.18,sc,crit:!!o.crit,boss,thin:!!o.thin,cs:o.cs|0,way:o.mv&&o.mv.x!=null?o.mv:null,h,seed:rnd()*1e3});
  /* a spot chosen by H.seen: the look is drawn behind the hero (H.back, index.html) */const B=o.spot,kx=dx,ky=dy;if(B){cx=B.x;cy=B.y;const F=FX[FX.length-1];F.x=cx;F.y=cy;F.bk=1;if(B.way)F.way=B.way;if(B.k){/* a short cut that stays on the trunk, its sparks thrown on along it */F.sc*=B.k;F.len=B.k;dx=B.way.x;dy=B.way.y}}
  const four=FOUR&&o.mv&&!o.mv.plain&&o.kind==='slash'?FOURS[o.cs&3]:null;if(four){const F=FX[FX.length-1],v=o.mv;F.four=four;F.at=o.at;F.life=four.life;F.v=v;const ln=o.ln||[0,0];/* the body leans into the blow (heroLunge), and the drawn blade with it */F.bl=[AX+v.tx+ln[0],AY+v.ty+ln[1]];
    /* which way each cut runs: the diagonal falls from the raised side in across the blade, the level one goes the way its blade does */
    F.sg=four.id==0?(v.bx<0?1:-1):v.x!=null&&Math.abs(v.x)>.15?Math.sign(v.x):v.bx<0?-1:1;
    /* the diagonal cut sits on the struck body, clear of the hero's own legs */if(four.id==0){F.x+=(X-F.x)*.85;F.y+=(Y-h*.55-F.y)*.85}
    /* seen from behind, the two light cuts open toward the blade's side, not square across the hero's back */if(four.id<2&&dy<-.8){F.x+=(F.bl[0]-F.x)*(four.id?.8:.45);if(four.id)F.y=F.bl[1]+16}
    /* the level cut leans with the drawn sweep, up to 24 degrees, so it still reads as level */F.tl=four.id==1&&v.y!=null?cl(-.42,.42,Math.atan2(v.y,Math.abs(v.x))):0;
    if(four.id==3){F.x=F.bl[0]+v.bx*2;F.y=F.bl[1]+v.by*2}cx=F.x;cy=F.y;
    /* sparks: a few along the cut, up and out for the heavy one, a tight cone ahead of the point for the thrust */
    const k=Math.round(four.n*(o.crit?1.6:1)*(boss?1.3:1)*(MOB?.75:1)*(lq>=2?.6:1));
    for(let i=0;i<k;i++){const a=four.id==0?Math.atan2(1,F.sg)+(rnd()-.5)*.7:four.id==1?(F.sg<0?Math.PI-.35:.35)+(rnd()-.5)*.5:four.id==2?-Math.PI/2+(i&1?1:-1)*(.75+rnd()*.5):Math.atan2(v.by,v.bx)+(rnd()-.5)*.6,q=four.sv*(.7+rnd()*.6);
      pushSp(cx+(four.id==2?(i&1?4:-4):four.id==1?F.sg*12*sc:0),cy+(four.id==2?6:four.id==1?5:0),Math.cos(a)*q,Math.sin(a)*q,.14+rnd()*.12,four.sp[i&1],1+rnd()*.7,four.id==2?620:260,o.fresh41)}}
  /* sparks thrown out along the blow, in a cone */
  let n=Math.round(L.n*(o.crit?1.6:1)*(boss?1.3:1)*(MOB?.75:1)*(lq>=2?.6:1));
  if(!four)for(let i=0;i<n;i++){const a=Math.atan2(dy,dx)+(rnd()-.5)*(L.burst?6.28:L.stab?.8:1.9),v=(L.burst?70:120)+rnd()*(L.burst?110:170);
    pushSp(cx,cy,Math.cos(a)*v,Math.sin(a)*v-(L.g<0?30:25),.16+rnd()*.16,L.spark[i&1],1.1+rnd()*.9,L.g,o.fresh41);if(B)SP[SP.length-1].bk=1}
  /* push: small monsters fly a bit more, big ones less; a boss only shudders */
  const sz=h<34?1.35:h>84?.6:1,A=boss?0:L.kb*sz*(o.crit?1.5:1)*(MOB?1.3:1);/* b455: a phone shows the field smaller, so the push travels a little further there */KB.set(m,{t0:clk,dx:kx,dy:ky,A,sh:boss?1.6:1.2,dead:false,hold:L.hold||0,ph:L.ph?L.ph*(MOB?1.3:1):PH});
  return o.crit?(boss?.07:.05):0};
/* the killing blow: slide back along the last push and settle, a dust ring and a few bits at the feet */
H.die=function(m,iso){bake();const k=KB.get(m),[X,Y]=iso(m.x,m.y),h=cl(16,120,VH(m));let dx=k?k.dx:(m.face<0?1:-1),dy=k?k.dy:0;
  const A=(m.t&&m.t.boss)?4:cl(12,24,h*.34);const dk=m.dk||1;KB.set(m,{t0:clk,dx,dy,A,sh:0,dead:true,dk});/* b450: far enough that the falling body clears the hero's legs and blade */
  /* b455: the body first holds the blow for 60 ms (the kill reads as a hit, then a knock-back), slides, and leaves two short drag marks on the ground
     along the slide, so the direction of the last blow and how far it threw the body read even on a phone at 1x with no outline. The dust lands where the body stops. */
  room47();FX.push({k:'scrape',x:X,y:Y,dx,dy,A,t:0,life:.75,w:cl(4,12,h*.12)});
  room47();FX.push({k:'dust',x:X+dx*A,y:Y+dy*A*.75,t:dk>1?-.3*dk:-.2,life:dk>1?.6:.5,r:cl(14,dk>1?72:60,h*(dk>1?.5:.42))});
  const n=MOB?4:6;for(let i=0;i<n;i++){const a=rnd()*6.283,v=40+rnd()*60;pushSp(X+Math.cos(a)*6,Y-4,Math.cos(a)*v+dx*40,Math.sin(a)*v*.4-70-rnd()*50,.35+rnd()*.2,i&1?'200,180,150':'150,130,110',1.6,380)}};
/* boss slam / leap landing / nova: a ground shockwave */
H.quake=function(x,y,r,iso,big){const[X,Y]=iso(x,y);room47();FX.push({k:'quake',x:X,y:Y,t:0,life:big?.6:.45,r:r*(big?40:34),big:!!big,seed:rnd()*1e3})};
/* render offset for a monster (screen px): the push and the shudder; null when at rest */
H.off=function(m){const k=KB.get(m);if(!k)return null;const t=clk-k.t0;
  if(k.dead){const u=Math.min(1,Math.max(0,t-HOLD)/(.28*(k.dk||1))),e=1-(1-u)*(1-u)*(1-u),j=t<HOLD?Math.sin(t*120)*1.1:0;return[k.dx*k.A*e+j,k.dy*k.A*e*.75]}
  const w=t-(k.hold||0),B=k.ph||PH;if(w>B+.23){KB.delete(m);return null}
  const p=w<=0?0:w<.04?w/.04:w<B?1:1-((w-B)/.23)*((w-B)/.23)*(3-2*Math.min(1,(w-B)/.23)),j=t<.1?Math.sin(t*110)*k.sh*(1-t/.1):0;
  return[k.dx*k.A*Math.max(0,p)+j,k.dy*k.A*Math.max(0,p)*.6]};
/* a monster that came back to life starts clean */
H.reset=m=>{KB.delete(m)};

function jag(g,x0,y0,x1,y1,seg,amp,s){g.moveTo(x0,y0);for(let i=1;i<seg;i++){const u=i/seg,o=(Math.sin(s*12.9+i*78.2)*43758.5%1)*amp;g.lineTo(x0+(x1-x0)*u+(y1-y0)/Math.hypot(x1-x0,y1-y0)*o,y0+(y1-y0)*u-(x1-x0)/Math.hypot(x1-x0,y1-y0)*o)}g.lineTo(x1,y1)}

/* ---------- B-113 round 3: each of the four sword blows has its own shape (?hitfx=2 = the round 2 effects, ?fxdim=1 = the light 10% down) ----------
   0 a short diagonal cut · 1 a level cut the other way · 2 a heavy cut falling from above · 3 a short flash held at the point.
   Flat crisp shapes with a thin dark edge, no halo. Pictures only: nothing here is read back by the fight. */
let FOUR=!/[?&]hitfx=2\b/.test(location.search),DIM=/[?&]fxdim=1\b/.test(location.search)?.84:1;
/* at night the coloured body and the trail step down a little so they do not glare on dark ground; the white core of the hit keeps its full light */
let NIGHT=/[?&]fxnight=0\b/.test(location.search)?0:.15;const dim=()=>DIM*(1-NIGHT*(window.DAYNIGHT&&+DAYNIGHT.k||0));
const FOURS=[
  {id:0,life:.15,len:30,w:5,c:'255,238,206',n:4,sv:95,sp:['255,246,220','255,222,160']},
  {id:1,life:.17,len:36,w:4.6,c:'168,214,255',n:4,sv:130,sp:['225,242,255','160,210,255']},
  {id:2,life:.19,len:44,w:7.6,c:'255,204,112',n:6,sv:120,sp:['255,236,180','255,190,90']},
  {id:3,life:.14,len:15,w:4.6,c:'214,234,255',n:4,sv:150,sp:['250,253,255','205,228,255']}];
/* a cut from a to b bowed by sag px, thickest at m (0..1); q0..q1 is the part showing */
function cutPath(ctx,a,b,sag,w,m,q0,q1,ox,oy){const nx=-(b[1]-a[1]),ny=b[0]-a[0],l=Math.hypot(nx,ny)||1,N=12,U=[],D=[];
  for(let i=0;i<=N;i++){const e=i/N,q=q0+(q1-q0)*e,s=Math.sin(q*Math.PI)*sag,x=a[0]+(b[0]-a[0])*q+nx/l*s+ox,y=a[1]+(b[1]-a[1])*q+ny/l*s+oy,h=w/2*(e<m?Math.pow(e/m,.8):Math.pow((1-e)/(1-m),.7));U.push([x+nx/l*h,y+ny/l*h]);D.push([x-nx/l*h,y-ny/l*h])}
  ctx.beginPath();ctx.moveTo(U[0][0],U[0][1]);for(const p of U)ctx.lineTo(p[0],p[1]);for(let i=N;i>=0;i--)ctx.lineTo(D[i][0],D[i][1]);ctx.closePath()}
/* the drawn blade stays bare: nothing is painted on the strip it covers in the picture on screen now (b: its point, way and length).
   The heavy cut is wide and bright, so it also keeps a clear margin beside the blade and past its point (CHOP), and leaves out the grip and the hand (9 px back, closed to a tip):
   seen from behind at an angle the light stood between hand and blade, and the sword looked cut off */
const CHOP=5;
function bare(ctx,b,id){const h=id==2,w=h?CHOP:2.8,nx=-b.by*w,ny=b.bx*w,x0=b.x-b.bx*b.l,y0=b.y-b.by*b.l,q=h?.7:.4,x1=b.x+(h?b.bx*3:0),y1=b.y+(h?b.by*3:0);ctx.beginPath();ctx.rect(b.x-900,b.y-900,1800,1800);ctx.moveTo(x1+nx*q,y1+ny*q);if(h){ctx.lineTo(x0-b.bx*9+nx*.8,y0-b.by*9+ny*.8);ctx.lineTo(x0-b.bx*14,y0-b.by*14);ctx.lineTo(x0-b.bx*9-nx*.8,y0-b.by*9-ny*.8)}else{ctx.lineTo(x0+nx,y0+ny);ctx.lineTo(x0-nx,y0-ny)}ctx.lineTo(x1-nx*q,y1-ny*q);ctx.closePath();ctx.clip('evenodd')}
function star(ctx,x,y,ax,ay,f,b,s,k){const nx=-ay,ny=ax;ctx.beginPath();ctx.moveTo(x+ax*f,y+ay*f);for(const[p,q]of[[k,k],[0,s],[-k,k],[-b,0],[-k,-k],[0,-s],[k,-k]])ctx.lineTo(x+ax*p+nx*q,y+ay*p+ny*q);ctx.closePath()}
function drawFour(ctx,f){const T=f.four,s=f.sc*(f.boss?1.1:1),t=f.t,L=T.len*s,W=T.w*s,hd=Math.min(1,(t+.012)/.04),tl=Math.max(0,(t-.055)/(f.life-.055)),al=1-tl*tl,dm=dim();ctx.save();
  const dark=`rgba(20,14,10,${.6*al})`,body=`rgba(${T.c},${.95*al*dm})`,core=`rgba(255,255,255,${al*DIM})`;
  const F2=window.FX2&&FX2.b?FX2:null;/* B-136: the same blow in the same place and time, painted */
  if(T.id==3&&F2){F2.stab(ctx,f.x,f.y,Math.atan2(f.v.by,f.v.bx),L*2.9*(t<.03?.75+t/.12:1),al*dm);ctx.restore();return}
  if(T.id==3){const g=t<.03?.75+t/.12:1-tl*.55,ax=f.v.bx,ay=f.v.by;
    for(const[k,c]of[[1.18,dark],[1,body],[.62,core]]){ctx.fillStyle=c;star(ctx,f.x,f.y,ax,ay,L*g*k,L*.42*g*k,L*.6*g*k,W*.42*g*k)
      ;ctx.fill()}
    /* three short rays run on ahead of the point */
    for(const o of f.crit?[-.6,-.3,0,.3,.6]:[-.42,0,.42]){const c=Math.cos(o),z=Math.sin(o),rx=ax*c-ay*z,ry=ax*z+ay*c,r0=L*(.95+tl*.7),r1=r0+L*(o?.35:.55)*hd*(1-tl);for(const[w,col]of[[2.6,dark],[1.3,body]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(f.x+rx*r0,f.y+ry*r0);ctx.lineTo(f.x+rx*r1,f.y+ry*r1);ctx.stroke()}}
    ctx.restore();return}
  const cuts=f.crit?2:1;for(let c=0;c<cuts;c++){let a,b,sag,m;const z=c?.7:1,h=L/2*z;
    if(T.id==0){const g=c?-f.sg:f.sg;a=[f.x-g*h*.72,f.y-h*.72];b=[f.x+g*h*.72,f.y+h*.72];sag=-g*L*.1;m=.6}
    else if(T.id==1){const y=f.y+(c?-7*s:0),dx=f.sg*h*Math.cos(f.tl),dy=h*Math.sin(f.tl)+1.5;a=[f.x-dx,y-dy];b=[f.x+dx,y+dy];sag=f.sg*L*.11*(f.dy<-.1?-1:1);m=.62}
    else{const x=f.x+(c?f.sg*8*s:0);a=[x-f.sg*5*s,f.y-L*.8*z];b=[x,f.y+L*.2];sag=-f.sg*4*s;m=.7}
    const q0=T.id==2?tl*.8:tl*.7;if(q0>=hd)continue;
    if(F2){F2.cut(ctx,a[0],a[1],b[0],b[1],sag,q0,hd,al*dm,T.id==2,T.id==2?1:1.15);continue}
    for(const[k,w,col,o]of[[0,W+2.4,dark,.5],[1,W,body,0],[2,W*.42,core,0]]){ctx.fillStyle=col;cutPath(ctx,a,b,sag,w*z*(1-tl*.55),m,q0,hd,o,o);ctx.fill()}}
  /* the heavy blow lands: two short chips jump off either side of its foot */
  if(F2){F2.burst(ctx,f.x,f.y+(T.id==2?L*.15:0),Math.atan2(f.dy,f.dx),(T.id==2?26:19)*s,t/f.life);ctx.restore();return}
  if(T.id==2&&t>.02){const r=(5+7*Math.min(1,t/.08))*s;for(const g of[-1,1])for(const[w,col]of[[3,dark],[1.5,core]]){ctx.strokeStyle=col;ctx.lineWidth=w*(1-tl*.6);ctx.beginPath();ctx.moveTo(f.x+g*r*.55,f.y+L*.2-r*.1);ctx.lineTo(f.x+g*r*1.15,f.y+L*.2-r*.5);ctx.stroke()}}
  ctx.restore()}

H.back=()=>FX.some(f=>f.bk)||SP.some(p=>p.bk);
/* bk: only what lies behind the hero (true) or only the rest */
// A new impact was born during this update. The time spent waiting for the
// frame before the hit must not consume its bright first pose or move its
// sparks ahead of the blade. Advance normally after the first paint.
function step41(item,dt){
  if(!item.fresh41)return dt;
  item.fresh41=false;
  return Math.min(dt,1/120);
}
// Prepare the two existing blade reflections on quiet frames. FX2.cut
// populates its own tint cache. No readbacks, new downloads or combat events.
let prepared47=0,pending47=false,next47=0;
function warm47(){
  if(prepared47>=2||pending47||clk<next47||!window.FX2?.b||!window.requestIdleCallback)return;
  pending47=true;next47=clk+.25;
  window.requestIdleCallback(deadline=>{
    pending47=false;
    if(document.hidden||FX.length||SP.length||!window.FX2?.b||deadline.timeRemaining()<2)return;
    try{
      const c=mk(72,36),g=c.getContext('2d');
      FX2.cut(g,12,16,60,16,1,0,1,1,prepared47===1,1);
      prepared47++;
    }catch{prepared47=2}
  });
}
H.draw=function(ctx,dt,lq,bk){bk=!!bk;if(!bk)clk+=dt;if(!FX.length&&!SP.length){if(!bk&&prepared47<2&&window.SPACE?.on)warm47();return}bake();ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if(FOUR)for(let i=FX.length-1;i>=0;i--){const f=FX[i],b=f.four&&f.at&&f.at();if(b){/* while the contact picture is up, the flash of the thrust sits exactly on its drawn point */if(f.four.id==3&&b.k==4){f.x=b.x+b.bx*2;f.y=b.y+b.by*2}bare(ctx,b,f.four.id);break}}
  for(let i=FX.length-1;i>=0;i--){const f=FX[i];if(!!f.bk!==bk)continue;f.t+=step41(f,dt);if(f.t>=f.life){FX.splice(i,1);continue}if(f.t<0)continue;const u=f.t/f.life;
    if(f.k=='dust'){ctx.globalCompositeOperation='source-over';const e=1-(1-u)*(1-u),R=f.r*(.5+.7*e);ctx.strokeStyle=`rgba(120,104,84,${.45*(1-u)})`;ctx.lineWidth=5*(1-u)+1;ctx.beginPath();ctx.ellipse(f.x,f.y,R,R*.38,0,0,6.283);ctx.stroke();
      ctx.fillStyle=`rgba(90,78,64,${.18*(1-u)})`;ctx.beginPath();ctx.ellipse(f.x,f.y,R*.8,R*.3,0,0,6.283);ctx.fill();continue}
    if(f.k=='scrape'){ctx.globalCompositeOperation='source-over';const v=Math.min(1,Math.max(0,f.t-HOLD)/.28),e=1-(1-v)*(1-v)*(1-v),L=f.A*e,al=.55*(u<.6?1:1-(u-.6)/.4);if(L<1)continue;
      const nx=-f.dy,ny=f.dx*.5;ctx.lineWidth=1.6;for(const sg of[-1,1]){const ox=nx*f.w*.5*sg,oy=ny*f.w*.5*sg,x0=f.x+ox-f.dx*2,y0=f.y+oy-f.dy*1.5;
        ctx.strokeStyle=`rgba(36,26,18,${al})`;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+f.dx*L,y0+f.dy*L*.75);ctx.stroke();
        ctx.strokeStyle=`rgba(190,170,140,${al*.5})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y0+1.2);ctx.lineTo(x0+f.dx*L,y0+f.dy*L*.75+1.2);ctx.stroke();ctx.lineWidth=1.6}continue}
    if(f.k=='quake'){ctx.globalCompositeOperation='source-over';const e=1-(1-u)*(1-u);for(const[d,w,c]of[[0,6,'110,92,70'],[.12,3,'200,170,120']]){const v=Math.max(0,(u-d)/(1-d)),ee=1-(1-v)*(1-v),R=f.r*(.25+.85*ee);if(v<=0)continue;ctx.strokeStyle=`rgba(${c},${.55*(1-v)})`;ctx.lineWidth=w*(1-v)+1;ctx.beginPath();ctx.ellipse(f.x,f.y,R,R*.4,0,0,6.283);ctx.stroke()}
      if(u<.7){ctx.strokeStyle=`rgba(40,30,22,${.6*(1-u/.7)})`;ctx.lineWidth=1.6;ctx.beginPath();const n=f.big?7:5;for(let k=0;k<n;k++){const a=f.seed+k*6.283/n,l=f.r*(.35+.3*((k*37)%10)/10)*Math.min(1,e*1.6);jag(ctx,f.x+Math.cos(a)*6,f.y+Math.sin(a)*2.4,f.x+Math.cos(a)*l,f.y+Math.sin(a)*l*.4,3,3,f.seed+k)}ctx.stroke()}continue}
    if(f.four){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;drawFour(ctx,f);if(f.boss&&u<.9){const R=(18+26*u)*f.sc;ctx.strokeStyle=`rgba(110,96,80,${.35*(1-u/.9)})`;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(f.X,f.Y,R,R*.36,0,0,6.283);ctx.stroke()}continue}
    const L=f.L,s=f.sc,a=1-u,F2=L.cut&&window.FX2&&FX2.b?FX2:null;ctx.globalCompositeOperation='lighter';
    if(F2)F2.burst(ctx,f.x,f.y,Math.atan2(f.dy,f.dx),(f.crit?26:20)*s,u);else{
    /* soft halo: small and quick so the body stays readable */
    {const R=(f.boss?18:11)*s*(L.burst?1.4:1)*(.6+.5*u),al=(L.burst?.55:.22)*a*a;/* b459: dimmer halo */if(al>.02&&lq<2||L.burst){ctx.globalAlpha=al;ctx.drawImage(tint(GLOW,L.glow),f.x-R,f.y-R,R*2,R*2)}}
    /* the hot point: a crisp four-point flare, biggest in the first 50 ms */
    if(!L.plain){const R=(f.crit?12:8)*s*(u<.25?.7+1.2*u:1-.9*(u-.25)),al=(u<.35?1:Math.max(0,1-(u-.35)/.25))*.85;/* b459: smaller and gone sooner, so the blade and the flinch read through it */ctx.globalAlpha=al;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(Math.atan2(f.dy,f.dx)+.3);ctx.drawImage(tint(STAR,L.glow),-R,-R,R*2,R*2);ctx.restore()}}
    /* the cut: a thin bright line across the blow that races through in 50 ms and then thins away (X on a critical) */
    if(L.cut){const cuts=f.crit?2:1;for(let c=0;c<cuts;c++){const tilt=[.55,-.15,1.15,.35][f.cs&3]+(c?1.35:0),wc=c?Math.cos(1.35):1,ws=c?Math.sin(1.35):0,/* B-113: a drawn blow is cut the way its blade crosses the screen */nx=f.way?f.way.x*wc-f.way.y*ws:-f.dy*Math.cos(tilt)-f.dx*Math.sin(tilt),ny=f.way?f.way.x*ws+f.way.y*wc:f.dx*Math.cos(tilt)-f.dy*Math.sin(tilt),Lc=cl(16,62,f.h*.5)*(f.crit?1.2:1)*(f.boss?1.2:1)*(L.len||1)*(f.len||1),lw=L.wid||1,
        d=c?.03:0,v=Math.max(0,f.t-d),hd=Math.min(1,v/.05),tl=Math.max(0,(v-.04)/.08),x0=f.x-nx*Lc/2,y0=f.y-ny*Lc/2,bx=f.dx*Lc*.12,by=f.dy*Lc*.12;if(v<=0||tl>=1)continue;
        const P=q=>[x0+nx*Lc*q+bx*Math.sin(q*Math.PI),y0+ny*Lc*q+by*Math.sin(q*Math.PI)];
        if(F2){const p0=P(0),p1=P(1);F2.cut(ctx,p0[0],p0[1],p1[0],p1[1],1,tl*.8,hd,1-tl*tl,lw>1.1,lw<.8?.8:1.1);ctx.globalCompositeOperation='lighter';continue}
        /* b455: a thin dark line under the bright cut, so it reads on a pale body or bright ground too (contrast, not more glow) */
        ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.5*(1-tl);ctx.strokeStyle='rgb(24,16,10)';ctx.lineWidth=(2.6*s*lw+2.2)*(1-tl*.7);ctx.beginPath();{const q0=tl,q1=hd,N=6;for(let k=0;k<=N;k++){const[px,py]=P(q0+(q1-q0)*k/N);k?ctx.lineTo(px+.6,py+.8):ctx.moveTo(px+.6,py+.8)}}ctx.stroke();ctx.globalCompositeOperation='lighter';
        for(const[w,col,al]of[[7*s*lw,L.glow,.42],[2.6*s*lw,L.core,1]]){ctx.globalAlpha=al*(1-tl);ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w*(1-tl*.7);ctx.beginPath();const q0=tl,q1=hd,N=6;for(let k=0;k<=N;k++){const[px,py]=P(q0+(q1-q0)*k/N);k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke()}}}
    /* a staff blow: a short shock ring on the struck side */
    /* b460 (검수): about 25% smaller, 20% thinner and 18% dimmer, so the mage's arm and the struck body read through it */if(L.ring){const R=(7.5+19.5*(1-(1-u)*(1-u)))*s;ctx.globalAlpha=.66*a;ctx.strokeStyle=`rgb(${L.core})`;ctx.lineWidth=(2.4*a+.6)*.8;ctx.beginPath();ctx.ellipse(f.x,f.y,R,R*.62,Math.atan2(f.dy,f.dx),0,6.283);ctx.stroke()}
    /* arrows and the fire arrow: a short streak through the body along the shot */
    if(L.line){/* the fire arrow's streak runs on through the body and out of the far side, so the direction reads at once */const fa=L===LOOK.flame,/* B-113: a plain bow shot leaves the drawn arrow in the body (fieldfx/bowfx.js), so its streak is half as thick */lw=f.thin?.5:1,Ls=(fa?Math.max(46,f.h*.9):f.thin?18:22)*s,hd=Math.min(1,f.t/(fa?.06:.05)),x0=f.x-f.dx*Ls*(fa?.25:.5),y0=f.y-f.dy*Ls*(fa?.25:.5);for(const[w,col,al]of[[6*s*lw,L.glow,.45],[2*s*lw,L.core,1]]){ctx.globalAlpha=al*a;ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+f.dx*Ls*hd,y0+f.dy*Ls*hd);ctx.stroke()}}
    if(L.stab){const Ls=13*s*(f.boss?1.2:1),hd=Math.min(1,f.t/.035),tl=Math.max(0,(f.t-.05)/.09);if(tl<1){const x1=f.x+f.dx*4*s,y1=f.y+f.dy*4*s,q0=Math.max(0,tl),at=q=>[x1-f.dx*Ls*(1-q),y1-f.dy*Ls*(1-q)],[ax,ay]=at(q0),[bx,by]=at(Math.max(q0,hd));
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.5*(1-tl);ctx.strokeStyle='rgb(24,16,10)';ctx.lineWidth=2.8*s;ctx.beginPath();ctx.moveTo(ax+.6,ay+.8);ctx.lineTo(bx+.6,by+.8);ctx.stroke();ctx.globalCompositeOperation='lighter';
      for(const[w,col,al]of[[3.4*s,L.glow,.35],[1.4*s,L.core,.95]]){ctx.globalAlpha=al*(1-tl);ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()}}}
    /* the fireball: a round blast ring */
    if(L.burst){/* small and quick: the fireball's own blast carries the size */const R=(6+16*(1-(1-u)*(1-u)))*s;ctx.globalAlpha=.55*a*a;ctx.strokeStyle=`rgb(${L.glow})`;ctx.lineWidth=2.6*a+.6;ctx.beginPath();ctx.ellipse(f.x,f.y+4,R,R*.7,0,0,6.283);ctx.stroke()}
    /* lightning: a few short forked arcs jumping off the body, re-drawn every 40 ms so they crackle */
    if(L.arcs&&u<.8&&window.SPSPR&&SPSPR.line){/* phones (B-134): the same arcs, all in one path */const fr=Math.floor(f.t/.04);ctx.beginPath();for(let k=0;k<L.arcs;k++){const an=f.seed+k*2.1+fr*1.7,l=(14+((k*7+fr*3)%9))*s;jag(ctx,f.x,f.y,f.x+Math.cos(an)*l,f.y+Math.sin(an)*l*.8,4,4,f.seed+fr*3+k)}
      ctx.globalAlpha=(1-u/.8)*.95;ctx.strokeStyle=`rgb(${L.core})`;ctx.lineWidth=1.3;ctx.stroke();ctx.globalAlpha*=.4;ctx.lineWidth=4;ctx.strokeStyle=`rgb(${L.glow})`;ctx.stroke()}
    else if(L.arcs&&u<.8){ctx.strokeStyle=`rgb(${L.core})`;const fr=Math.floor(f.t/.04);for(let k=0;k<L.arcs;k++){const an=f.seed+k*2.1+fr*1.7,l=(14+((k*7+fr*3)%9))*s;ctx.globalAlpha=(1-u/.8)*.95;ctx.lineWidth=1.3;ctx.beginPath();jag(ctx,f.x,f.y,f.x+Math.cos(an)*l,f.y+Math.sin(an)*l*.8,4,4,f.seed+fr*3+k);ctx.stroke();ctx.globalAlpha*=.4;ctx.lineWidth=4;ctx.strokeStyle=`rgb(${L.glow})`;ctx.stroke();ctx.strokeStyle=`rgb(${L.core})`}}
    /* a boss soaks the blow: dust kicked up at its feet */
    if(f.boss&&u<.9){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;const R=(18+26*u)*s;ctx.strokeStyle=`rgba(110,96,80,${.35*(1-u/.9)})`;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(f.X,f.Y,R,R*.36,0,0,6.283);ctx.stroke()}}
  /* sparks: short streaks along their flight, with gravity (embers float up) */
  ctx.globalCompositeOperation='lighter';
  for(let i=SP.length-1;i>=0;i--){const p=SP[i];if(!!p.bk!==bk)continue;const ds=step41(p,dt);p.t+=ds;if(p.t>=p.life){SP.splice(i,1);continue}p.vy+=p.g*ds;p.vx*=1-3*ds;p.x+=p.vx*ds;p.y+=p.vy*ds;const a=1-p.t/p.life;
    ctx.globalAlpha=a;ctx.strokeStyle=`rgb(${p.col})`;ctx.lineWidth=p.w;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.024,p.y-p.vy*.024);ctx.stroke()}
  ctx.restore()};

/* the sword's path: a crescent swept around the hero's shoulder at the blade's reach, so it starts where the blade is raised and ends where it lands
   (the old crescent floated a step in front of the hero and could appear on the far side of the monster).
   px,py hero feet on screen; ux,uy facing on screen; u 0..1 sweep progress; cut: vert/diag/rise/level/thrust */
H.trail=function(ctx,px,py,ux,uy,u,cut,two,dagger,cs,reach){if(u<=.02)return;let gx=ux,gy=uy*2;const gl=Math.hypot(gx,gy)||1;gx/=gl;gy/=gl;
  const R=cl(dagger?18:22,two?31:dagger?21:27,reach?reach*.85:99),S=[px+ux*3,py-29],sdG=[-gy,gx*.5],sdS=[-uy,ux],deg=Math.PI/180,fade=1-Math.max(0,(u-.84)/.16),head=Math.min(1,u*1.15),tail=Math.max(0,head-.72);
  let pt,th0,th1,wmax=(two?.5:dagger?.32:.42)*R;
  if(cut=='thrust'){pt=q=>{const l=-8+(R*1.35)*q;return[S[0]+ux*l,S[1]+6+uy*l]};wmax=5}
  else{let A,B,c0=S[0],c1=S[1];
    if(cut=='level'){A=[ux,uy];B=sdG;c1+=8;th0=105;th1=-75}
    else{const t=cut=='diag'?.42:cut=='rise'?-.38:.12,U=[sdG[0]*Math.sin(t),-Math.cos(t)+sdG[1]*Math.sin(t)],ul=Math.hypot(U[0],U[1]);A=[ux,uy];B=[U[0]/ul,U[1]/ul];
      if(cut=='rise'){th0=-50;th1=95}else{th0=118;th1=-38}}
    if(cs&1)B=[-B[0],-B[1]].map((v,i)=>cut=='level'?v:[B[0],B[1]][i]);
    pt=(q,r=R)=>{const th=(th0+(th1-th0)*q)*deg;return[c0+r*(Math.cos(th)*A[0]+Math.sin(th)*B[0]),c1+r*(Math.cos(th)*A[1]+Math.sin(th)*B[1])]}}
  const M=18,O=[],I=[];for(let i=0;i<=M;i++){const q=tail+(head-tail)*i/M,k=i/M,w=wmax*(.15+.85*k*k);
    if(cut=='thrust'){const[x,y]=pt(q);O.push([x-uy*w*.5,y+ux*w*.5]);I.push([x+uy*w*.5,y-ux*w*.5])}else{O.push(pt(q));I.push(pt(q,R-w))}}
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';const col=two||cs==2?'255,222,160':'205,230,255';
  const[x0,y0]=O[0],[x1,y1]=O[M],gr=ctx.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,`rgba(${col},0)`);gr.addColorStop(.55,`rgba(${col},${.22*fade})`);gr.addColorStop(1,`rgba(${col},${.62*fade})`);
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(O[0][0],O[0][1]);for(const q of O)ctx.lineTo(q[0],q[1]);for(let i=M;i>=0;i--)ctx.lineTo(I[i][0],I[i][1]);ctx.closePath();ctx.fill();
  /* a crisp bright edge along the blade's outer path, strongest at the head */
  ctx.globalCompositeOperation='lighter';const e0=Math.floor(M*.45);ctx.strokeStyle=`rgba(255,255,255,${.85*fade})`;ctx.lineWidth=1.6;ctx.beginPath();for(let i=e0;i<=M;i++)i==e0?ctx.moveTo(O[i][0],O[i][1]):ctx.lineTo(O[i][0],O[i][1]);ctx.stroke();
  ctx.strokeStyle=`rgba(${col},${.35*fade})`;ctx.lineWidth=4.5;ctx.stroke();ctx.restore()};

/* b450 the sword's path through the drawn blade tips (sprite/bladetip.js, checked frame by frame on the sheet).
   tips: [frame1..frame4] screen points (feet-relative already added), keys: their swing times (FU[1..4]), k: the frame on screen, u: swing progress.
   The ribbon's bright edge runs through the tips the sheet has shown so far and stops exactly at the tip of the frame on screen, so the blade
   and the trail never part; after the contact frame it stays on that last tip and fades. sh: shoulder point (the inner edge leans toward it). */
function cr(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return[.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]}
H.trailTips=function(ctx,tips,sh,k,u,two,cs,dag,mix){const F4=FOUR&&mix?FOURS[cs&3]:null;/* B-113: in the mix the path is a quiet ribbon in the blow's own colour, so the hit shape is what tells the blows apart */const T=tips.map((p,i)=>p?i:-1).filter(i=>i>=0);if(T.length<2)return;const last=Math.min(k,4)-1;if(last<1)return;
  const pts=[];for(let i=0;i<=last;i++)if(tips[i])pts.push(tips[i]);if(pts.length<2)return;
  const fade=(k<=4?1:Math.max(0,1-(u-.458)/.16))*(F4?.62*dim():1);if(fade<=0)return;
  /* a smooth line through the tips (each piece cut in 6), the last stretch is the newest motion */
  const P=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let j=0;j<6;j++)P.push(cr(p0,p1,p2,p3,j/6))}P.push(pts[pts.length-1]);
  /* only the most recent sweep shows (about the last two frames of motion), so a long wind-up does not leave a ring round the hero */
  const keep=Math.min(P.length,13),Q=P.slice(P.length-keep),M=Q.length-1,wmax=F4?8:two?15:dag?7:11,col=F4?F4.c:two||cs==2?'255,222,160':'205,230,255';
  const O=[],I=[];for(let i=0;i<=M;i++){const t=i/M,w=wmax*(.12+.88*t*t),[x,y]=Q[i],dx=sh[0]-x,dy=sh[1]-y,l=Math.hypot(dx,dy)||1,ww=Math.min(w,l*.6);O.push([x,y]);I.push([x+dx/l*ww,y+dy/l*ww])}
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';const gr=ctx.createLinearGradient(Q[0][0],Q[0][1],Q[M][0],Q[M][1]);gr.addColorStop(0,`rgba(${col},0)`);gr.addColorStop(.5,`rgba(${col},${.2*fade})`);gr.addColorStop(1,`rgba(${col},${.58*fade})`);
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(O[0][0],O[0][1]);for(const q of O)ctx.lineTo(q[0],q[1]);for(let i=M;i>=0;i--)ctx.lineTo(I[i][0],I[i][1]);ctx.closePath();ctx.fill();
  /* b455: a one-pixel dark line just outside the bright edge, so the arc keeps its shape on sand, snow or a pale monster */
  {const e0=Math.floor(M*.4);ctx.strokeStyle=`rgba(20,14,10,${.38*fade})`;ctx.lineWidth=1.2;ctx.beginPath();for(let i=e0;i<=M;i++){const dx=O[i][0]-I[i][0],dy=O[i][1]-I[i][1],l=Math.hypot(dx,dy)||1,x=O[i][0]+dx/l*1.6,y=O[i][1]+dy/l*1.6;i==e0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
  ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(255,255,255,${.85*fade})`;ctx.lineWidth=1.5;ctx.beginPath();/* b459: the bright edge ends one step behind the tip, so it never sits on the drawn blade */{const e1=Math.max(Math.floor(M*.4)+1,M-1);for(let i=Math.floor(M*.4);i<=e1;i++)i==Math.floor(M*.4)?ctx.moveTo(O[i][0],O[i][1]):ctx.lineTo(O[i][0],O[i][1])}ctx.stroke();
  ctx.strokeStyle=`rgba(${col},${.3*fade})`;ctx.lineWidth=4;ctx.stroke();ctx.restore()};
/* B-113 the path of a thrust: two thin straight lines along the drawn blade, narrowing to its point and never past it. tip,way: the drawn tip and the way
   the blade points; k: the frame on screen (3 driving, 4 landed) */
H.trailStab=function(ctx,tip,way,k,u){if(k<3)return;const fade=k<=4?1:Math.max(0,1-(u-.458)/.12);if(fade<=0)return;const nx=-way[1],ny=way[0];ctx.save();ctx.lineCap='round';
  for(const[o,l,w]of[[3,k==3?15:21,1],[-3,k==3?10:15,.9]]){const x1=tip[0]-way[0]*3+nx*o*.25,y1=tip[1]-way[1]*3+ny*o*.25,x0=tip[0]-way[0]*l+nx*o,y0=tip[1]-way[1]*l+ny*o;
    ctx.strokeStyle=`rgba(20,14,10,${.3*fade})`;ctx.lineWidth=w+1.2;ctx.beginPath();ctx.moveTo(x0+nx*Math.sign(o)*.8,y0+ny*Math.sign(o)*.8);ctx.lineTo(x1,y1);ctx.stroke();
    const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(215,234,255,0)');g.addColorStop(.6,`rgba(225,238,255,${.5*fade})`);g.addColorStop(1,`rgba(245,250,255,${.7*fade})`);ctx.strokeStyle=g;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
  ctx.restore()};
H.bare=(ctx,b,id)=>{if(FOUR)bare(ctx,b,id)};
/* for side-by-side checks only: 2 = the round 2 effects, 3 = these, dim = the light 10% down */
H.look=(n,d,night)=>{FOUR=n!==2;DIM=d?.84:1;if(night!=null)NIGHT=night?.15:0};
H.stats=()=>({fx:FX.length,sp:SP.length,last:FX.length?FX[FX.length-1]:null});
window.HITFEEL=H;
})();
