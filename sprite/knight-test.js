/* 손맛 온라인 · 기사 걷기 스프라이트 시험 모드 (b383 test, not for release)
   Off unless the page address has ?sprite=knight. When off it does nothing: no image is downloaded and drawPlayer keeps the 3D hero.
   When on, only the walk of a male knight is drawn from the 8-direction x 4-frame sheet; idle, attacks, skills, hit, death,
   dash and charge stay 3D. Nothing here touches save data, the server or the 3D renderer.
   Sheet layout and anchors come from art/characters/knight_m_walk.atlas.json (chatgpt/safe-audit 595fe9c). */
(function(){'use strict';
let mode='';try{mode=new URLSearchParams(location.search).get('sprite')||''}catch(e){}
if(mode!=='knight'&&mode!=='knight-any'){window.KSPR=null;return}
const W8=new URLSearchParams(location.search).get('walk')==='8';/* &walk=8: the 8-frame walk candidate sheet */
const CELL=222,COLS=W8?8:4,ROWS=8,BODY=W8?178:194,/* figure height in the sheet (px), so both sheets show at the same size */
  RATE=(()=>{const v=+new URLSearchParams(location.search).get('wrate');return v>0&&v<=4?v:1})(),/* &wrate=: walk cycles per 3D walk cycle */
  AX=[114,113,113,110,107,102,110,117],AY=202,/* atlas anchorXByRow, anchorY */
  HQ=(()=>{const v=+new URLSearchParams(location.search).get('spriteh');return v>20&&v<200?v:54})();/* on-screen figure height (game px) */
const K={on:true,ready:false,mode,cols:COLS,H:HQ,strips:null,q:1};
const im=new Image();im.decoding='async';
im.onload=()=>{/* cut the sheet into one strip per direction, shrunk once to what the screen can show (phones keep full size) */
  const dpr=Math.min(3,window.devicePixelRatio||1),q=Math.min(1,HQ*dpr*1.6/BODY),cw=Math.round(CELL*q);K.q=cw/CELL;
  K.strips=[];for(let r=0;r<ROWS;r++){const c=document.createElement('canvas');c.width=cw*COLS;c.height=cw;const g=c.getContext('2d');g.imageSmoothingQuality='high';
    g.drawImage(im,0,r*CELL,CELL*COLS,CELL,0,0,cw*COLS,cw);K.strips.push({c,w:cw,h:cw,ox:0,oy:0})}K.ready=true};
im.onerror=()=>{K.on=false;console.warn('KSPR: sheet failed to load')};
im.src=W8?'art/characters/sonmat_knight_m_walk8_8dir.png?v=1':'art/characters/sonmat_knight_walk_8dir_4frames.png?v=1';
/* d: game direction (0 E,1 SE,2 S,3 SW,4 W,5 NW,6 N,7 NE). Returns {f,sc,foot} in the shape drawPlayer uses for 3D frames, or null to keep 3D */
K.pick=function(look,d,an,walk){if(!K.on||!K.ready||an!=='walk')return null;
  if(K.mode==='knight'&&!(look.g==='m'&&look.cls==='knight'))return null;
  if(typeof DASH!=='undefined'&&DASH.busy())return null;
  K.n=(K.n||0)+1;/* draw count, read by the test harness */const row=(d+6)%8,k=Math.floor((((walk*RATE*9/(2*Math.PI))%1)+1)%1*COLS)%COLS,s=K.strips[row];
  K.last=[row,k];return{f:{s,sx:k*s.w},sc:K.H/(BODY*K.q),foot:[AX[row]*K.q,AY*K.q]}};
window.KSPR=K;
})();
