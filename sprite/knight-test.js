/* 손맛 온라인 · 기사 스프라이트 시험 모드 (b383 test, not for release)
   Off unless the page address has ?sprite=knight. When off it does nothing: no image is downloaded and drawPlayer keeps the 3D hero.
   ?sprite=knight              male knight walk from the user's 8-direction x 4-frame sheet; everything else stays 3D.
   ?sprite=knight&walk=8       walk from ChatGPT's 8-frame candidate.
   ?sprite=knight&walk=c8      Claude's generated set: walk 8, idle 6, sword attack 8 (sA/sB/sC/sE), hit 2, death 5.
                               Add &anims=walk to keep only the walk. sD (chop), shots, staff casts and dash stay 3D.
   Nothing here touches save data, the server or the 3D renderer.
   Sheet layout: one row per direction in atlas order S,SW,W,NW,N,NE,E,SE; figures 194 px tall.
   222 px cells: feet at y=202, torso at AX[row]. 300 px cells (attack, death): the same anchors moved by +39 / +78. */
(function(){'use strict';
let Q;try{Q=new URLSearchParams(location.search)}catch(e){Q=new URLSearchParams('')}
const mode=Q.get('sprite')||'';
if(mode!=='knight'&&mode!=='knight-any'){window.KSPR=null;return}
const WQ=Q.get('walk')||'',C8=WQ==='c8',
  RATE=(()=>{const v=+Q.get('wrate');return v>0&&v<=4?v:(C8?2.5:1)})(),/* &wrate=: walk cycles per 3D walk cycle */
  AX=[114,113,113,110,107,102,110,117],
  HQ=(()=>{const v=+Q.get('spriteh');return v>20&&v<200?v:54})();/* on-screen figure height (game px) */
/* sheet table: src, cell size, frames per row, figure height in the sheet */
const SH={walk:C8?{src:'knight_m_walk8_claude.png',C:222,n:8,B:194}:WQ==='8'?{src:'sonmat_knight_m_walk8_8dir.png',C:222,n:8,B:178}:{src:'sonmat_knight_walk_8dir_4frames.png',C:222,n:4,B:194}};
if(C8&&Q.get('anims')!=='walk')Object.assign(SH,{
  idle:{src:'knight_m_idle6_claude.png',C:222,n:6,B:194},
  atk:{src:'knight_m_attack8_claude.png',C:300,n:8,B:194},
  hit:{src:'knight_m_hit2_claude.png',C:222,n:2,B:194},
  die:{src:'knight_m_die5_claude.png',C:300,n:5,B:194}});
/* &kforce=atk|hit|die: test harness only, shows that animation in place of the current one so it can be checked at game scale */
const FORCE=Q.get('kforce')||'';
const K={on:true,mode,H:HQ,sheets:SH,n:0};
const dpr=Math.min(3,window.devicePixelRatio||1);
for(const key in SH){const S=SH[key],im=new Image();im.decoding='async';S.ready=false;
  im.onload=()=>{/* cut the sheet into one strip per direction, shrunk once to what the screen can show */
    const q=Math.min(1,HQ*dpr*1.6/S.B),cw=Math.round(S.C*q);S.q=cw/S.C;S.strips=[];
    for(let r=0;r<8;r++){const c=document.createElement('canvas');c.width=cw*S.n;c.height=cw;const g=c.getContext('2d');g.imageSmoothingQuality='high';
      g.drawImage(im,0,r*S.C,S.C*S.n,S.C,0,0,cw*S.n,cw);S.strips.push({c,w:cw,h:cw,ox:0,oy:0})}S.ready=true};
  im.onerror=()=>{S.bad=true;console.warn('KSPR: sheet failed to load',S.src)};
  im.src='art/characters/'+S.src+'?v=2'}
Object.defineProperty(K,'ready',{get:()=>SH.walk.ready});
function out(S,row,k){const s=S.strips[row],d=(S.C-222)/2;
  return{f:{s,sx:k*s.w},sc:K.H/(S.B*S.q),foot:[(AX[row]+d)*S.q,(202+d*2)*S.q]}}
let dieT=0;
/* d: game direction (0 E,1 SE,2 S,3 SW,4 W,5 NW,6 N,7 NE); an, k: the 3D animation and frame drawPlayer chose.
   Returns {f,sc,foot} in the shape drawPlayer uses for 3D frames, or null to keep 3D */
K.pick=function(look,d,an,walk,k){if(!K.on)return null;
  if(FORCE){const t=performance.now()/1000;if(FORCE==='atk'){an='sA';k=Math.floor(t*8)%8}else if(FORCE==='hit'){an='hit';k=Math.floor(t*4)%2}else if(FORCE==='die'){an='die'}}
  if(K.mode==='knight'&&!(look.g==='m'&&look.cls==='knight'))return null;
  if(an!=='die')dieT=0;
  if(typeof DASH!=='undefined'&&DASH.busy())return null;
  const row=((d%8)+8+6)%8;let S,f;
  if(an==='walk'){S=SH.walk;f=Math.floor((((walk*RATE*9/(2*Math.PI))%1)+1)%1*S.n)%S.n}
  else if(an==='idle'){S=SH.idle;f=((k|0)%6+6)%6}
  else if(an==='sA'||an==='sB'||an==='sC'||an==='sE'){S=SH.atk;f=Math.max(0,Math.min(7,k|0))}
  else if(an==='hit'){S=SH.hit;f=k?1:0}
  else if(an==='die'){S=SH.die;const t=performance.now();if(!dieT)dieT=t;f=Math.min(4,Math.floor((t-dieT)/140))}
  if(!S||!S.ready)return null;
  K.n++;/* draw count, read by the test harness */K.last=[an,row,f];return out(S,row,f)};
window.KSPR=K;
})();
