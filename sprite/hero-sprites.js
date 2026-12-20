/* 손맛 온라인 · 그림 캐릭터 (2D sprite heroes, b394). Every class and gender draws from its own 8-direction sheets; the 3D hero is the fallback.
   On by default. ?sprite=3d (or localStorage af-sprite=3d) keeps the 3D hero; ?sprite=knight... are the old test modes.
   ?sprite=knight              male knight walk from the user's 8-direction x 4-frame sheet; everything else stays 3D.
   ?sprite=knight&walk=8       walk from ChatGPT's 8-frame candidate.
   ?sprite=knight&walk=c8      Claude's male knight set: walk 8, idle 6, attack 8, hit 2, death 5. &anims=walk keeps only the walk.
   ?sprite=claude              Claude's sets for every class and gender that has one (knight, elf, mage, squire x m/f).
                               Only the set of the hero on screen is downloaded.
   Attack sheet: sword/staff swings (sA/sB/sC/sE) for everyone, bow shots and staff casts (shot, cB/cC/cD) for elf and mage.
   Chop (sD) and dash stay 3D. Nothing here touches save data, the server or the 3D renderer.
   Sheet layout: one row per direction in atlas order S,SW,W,NW,N,NE,E,SE; figures 194 px tall.
   222 px cells: feet at y=202, torso at AX[row]. 300 px cells: the same anchors moved by +39 / +78. */
(function(){'use strict';
let Q;try{Q=new URLSearchParams(location.search)}catch(e){Q=new URLSearchParams('')}
/* release: drawn heroes are on by default; ?sprite=3d (or localStorage 'af-sprite'='3d') keeps the 3D hero */
let mode=Q.get('sprite')||'';try{if(!mode)mode=localStorage.getItem('af-sprite')||''}catch(e){}
if(!mode)mode='claude';
if(mode!=='knight'&&mode!=='knight-any'&&mode!=='claude'){window.KSPR=null;return}
/* b408 calm walk (?walkcalm=0 = the old b393 walk): fewer, steadier steps. The sheets were drawn frame by frame, so the figure's height and head line
   wobble from frame to frame (up to 6% of its height, with a jump back on the loop). When a walk sheet is cut into strips, each frame is redrawn with a
   small height scale about the feet and a sideways shift (sprite/walkcalm.js) so the body rises and sways on one smooth, gentle curve, feet still on their mark. Cadence 1.8 (was 2.5): about 2.9 steps a second at walking pace instead of 4.
   b417: cadence 1.45, about 2.3 steps a second. The drawn stride is about half the figure's height (25-28 px on screen) and the hero covers about 71 px a
   second sideways, so at this pace the feet drift only 3-5 px a step on the ground (slower would show them sliding) */
const CALM=Q.get('walkcalm')!=='0';
const WQ=Q.get('walk')||'',C8=WQ==='c8'||mode==='claude',
  RATE=(()=>{const v=+Q.get('wrate');return v>0&&v<=4?v:(C8?(CALM?1.45:2.5):1)})(),/* &wrate=: walk cycles per 3D walk cycle */
  AX=[114,113,113,110,107,102,110,117],
  HQ=(()=>{const v=+Q.get('spriteh');return v>20&&v<200?v:54})();/* on-screen figure height (game px) */
/* &kforce=atk|hit|die: test harness only, shows that animation in place of the current one so it can be checked at game scale */
const FORCE=Q.get('kforce')||'';
const dpr=Math.min(3,window.devicePixelRatio||1);
/* sheet tables: src, cell size, frames per row, figure height in the sheet */
function setFor(cls,g){
  if(cls==='knight'&&g==='m'){
    const s={walk:C8?{src:'knight_m_walk8_claude.webp',C:222,n:8,B:194}:WQ==='8'?{src:'sonmat_knight_m_walk8_8dir.png',C:222,n:8,B:178}:{src:'sonmat_knight_walk_8dir_4frames.png',C:222,n:4,B:194}};
    if(C8&&Q.get('anims')!=='walk')Object.assign(s,{idle:{src:'knight_m_idle6_claude.webp',C:222,n:6,B:194},atk:{src:'knight_m_attack8_claude.webp',C:300,n:8,B:194},
      hit:{src:'knight_m_hit2_claude.webp',C:222,n:2,B:194},die:{src:'knight_m_die5_claude.webp',C:300,n:5,B:194}});
    return s}
  if(mode!=='claude')return null;
  const b=cls+'_'+g+'_';return{walk:{src:b+'walk8_claude.webp',C:300,n:8,B:194},idle:{src:b+'idle6_claude.webp',C:300,n:6,B:194},atk:{src:b+'attack8_claude.webp',C:300,n:8,B:194},
    hit:{src:b+'hit2_claude.webp',C:300,n:2,B:194},die:{src:b+'die5_claude.webp',C:300,n:5,B:194}}}
function load(S){if(S.started)return;S.started=true;S.ready=false;const im=new Image();im.decoding='async';
  im.onload=()=>{/* cut the sheet into one strip per direction, shrunk once to what the screen can show */
    const q=Math.min(1,HQ*Math.min(dpr,2)*1.3/S.B),cw=Math.round(S.C*q);S.q=cw/S.C;S.strips=[];
    for(let r=0;r<8;r++){const c=document.createElement('canvas');c.width=cw*S.n;c.height=cw;const g=c.getContext('2d');g.imageSmoothingQuality='high';
      /* b408: per-frame fixes measured ahead of time (sprite/walkcalm.js, tools/build_walkcalm.py), so nothing is measured on the phone */
      const A=S.calm&&window.WALKCALM&&WALKCALM[S.src]&&WALKCALM[S.src][r];
      if(A){const fy=(202+(S.C-222))*q;for(let k=0;k<S.n;k++){const a={s:A[k][0],dx:A[k][1]};g.save();g.beginPath();g.rect(k*cw,0,cw,cw);g.clip();
          g.drawImage(im,k*S.C,r*S.C,S.C,S.C,k*cw+a.dx*q,fy*(1-a.s),cw,cw*a.s);g.restore()}}
      else g.drawImage(im,0,r*S.C,S.C*S.n,S.C,0,0,cw*S.n,cw);
      S.strips.push({c,w:cw,h:cw,ox:0,oy:0})}S.ready=true};
  im.onerror=()=>{S.bad=true;console.warn('KSPR: sheet failed to load',S.src)};
  im.src='art/characters/'+S.src+'?v=4'}
const SETS={};
/* stepK: walk phase x stepK / PI counts footfalls of the drawn walk (two per stride), so step sounds and dust land on the drawn steps */
const K={on:true,mode,H:HQ,n:0,sets:SETS,calm:CALM,stepK:RATE*9};
function sheets(look){if(K.mode==='knight'&&!(look.g==='m'&&look.cls==='knight'))return null;
  const key=look.cls+'_'+look.g;if(!(key in SETS)){const s=setFor(look.cls,look.g);if(s&&s.walk&&CALM&&C8)s.walk.calm=true;SETS[key]=s;if(s)for(const a in s)load(s[a])}return SETS[key]}
/* true once every sheet of this look is drawn and ready, so the caller can skip baking 3D frames for it */
K.has=function(look){const SH=look&&sheets(look);if(!SH)return false;for(const a in SH)if(!SH[a].ready)return false;return true};
Object.defineProperty(K,'sheets',{get:()=>SETS.knight_m||null});
function out(S,row,k){const s=S.strips[row],d=(S.C-222)/2;
  return{f:{s,sx:k*s.w},sc:K.H/(S.B*S.q),foot:[(AX[row]+d)*S.q,(202+d*2)*S.q]}}
/* d: game direction (0 E,1 SE,2 S,3 SW,4 W,5 NW,6 N,7 NE); an, k: the 3D animation and frame chosen for this hero;
   ent: the hero (the player or another player), which keeps its own death clock.
   Returns {f,sc,foot} in the shape drawPlayer uses for 3D frames, or null to keep 3D */
K.pick=function(look,d,an,walk,k,ent){if(!K.on||!look)return null;ent=ent||K;
  if(FORCE){const t=performance.now()/1000;if(FORCE==='atk'){an='sA';k=Math.floor(t*8)%8}else if(FORCE==='hit'){an='hit';k=Math.floor(t*4)%2}else if(FORCE==='die'){an='die'}}
  const SH=sheets(look);if(!SH)return null;
  if(an!=='die')ent.kDieT=0;
  const row=((d%8)+8+6)%8;let S,f;
  if(an==='walk'){S=SH.walk;f=Math.floor((((walk*RATE*9/(2*Math.PI))%1)+1)%1*S.n)%S.n}
  else if(an==='idle'){S=SH.idle;f=((k|0)%6+6)%6}
  else if(an==='sA'||an==='sB'||an==='sC'||an==='sD'||an==='sE'||an==='shot'||an==='cB'||an==='cC'||an==='cD'){S=SH.atk;f=Math.max(0,Math.min(7,k|0))}
  else if(an==='hit'){S=SH.hit;f=k?1:0}
  else if(an==='die'){S=SH.die;const t=performance.now();if(!ent.kDieT)ent.kDieT=t;f=Math.min(4,Math.floor((t-ent.kDieT)/140))}
  if(!S||!S.ready)return null;
  K.n++;/* draw count, read by the test harness */K.last=[an,row,f];return out(S,row,f)};
window.KSPR=K;
})();
