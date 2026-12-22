/* 손맛 온라인 · 새 그림 없이 선명하게 (CLARITY). No new art: it only changes how the pictures we already have are shown.
   Only 솔빛's island for now. Every region has its own ground and light, so a new region gets its own entry in LOOK with its own values
   (approved one by one); nothing is shared by default.
   1) ground: 솔빛's ground is baked at the scale the screen shows it (gFit in index.html) and the camera stops on whole screen pixels
      (CLARITY.cam), so the ground is copied 1:1 instead of being stretched a little on every frame.
   2) props: painted trees, buildings and props get a light edge-preserving clarity pass on a copy, once, in memory (CLARITY.of).
      The files in art/ are never changed.
   3) grounding: contact line and directional shadow, painted into the ground once (CLARITY.shade), so there is no per-frame cost.
   4) night monsters: a slightly lower start of the existing night light for the kinds listed in LOOK (night).
   ?clarity=0 brings back the old look; any mix of g (ground), a (art), m (night monsters), k (contact only), d (direction only), s (= k + d) for a comparison. */
(function(){'use strict';
const m=/[?&]clarity=([a-z0-9]*)/.exec(location.search),v=m?m[1]:'gasm';
const C=window.CLARITY={ground:v.includes('g'),artOn:v.includes('a'),contactOn:/[sk]/.test(v),castOn:/[sd]/.test(v)};C.on=C.ground||C.artOn||C.contactOn||C.castOn;

/* per region. The contact line (where a wall or trunk meets the ground) and the directional shadow (away from the light, upper left) are set
   separately: a region with a dim or soft light can keep the contact line and drop the direction, or the other way round.
   솔빛's values are the reviewed ones (2026-12-22): do not make them stronger, do not add a blurred edge */
C.LOOK={sol:{
  night:{vspider:.07},/* night light on small dark monsters: the darkest brightness that still gets some (.22 for every other kind). Only the venom spider sank into the
       night grass (a black body: a third of it could be told from the ground); its legs and back now catch a little light. Day look unchanged */
  nightShadow:{vspider:.85},/* night only: how much of the strength of the dark spot under the body is kept (1 for every other kind); .85 makes the spot about 10% lighter */
  grain:.03,/* the fine paint grain over the ground (.09 elsewhere): at 1:1 it reads as grit */
  contact:{rgb:'12,9,16',lines:[[13,.12],[7,.17],[3,.24]],/* [width, strength] along the two front walls */
    root:{rgb:'12,14,22',x:2,y:1,rx:13,ry:5,a:.5}},/* dark spot under a trunk */
  cast:{rgb:'14,12,26',steps:[[46,.13],[36,.14],[24,.15]],slope:.24,/* [length, strength]: three steps give a soft end */
    crown:{rgb:'12,14,22',x:24,y:6,rx:46,ry:17,a:.34}}}};/* tree crown */

/* where the night light on a small monster starts (mnvLit in index.html) */
C.night=(r,t)=>v.includes('m')&&C.LOOK[r].night[t]||.22;

C.nightShadow=(r,t)=>v.includes('m')&&C.LOOK[r].nightShadow[t]||1;

/* the camera stops on whole screen pixels */
C.cam=(x,k,o)=>C.ground?Math.round((x+o)*k)/k-o:x;

/* ground photo textures hold 3 to 7 times more pixels than the ground shows, and were picked out point by point, which turned the detail into
   sparkling grit. Shrink each once (high quality) to about 1.5x what is shown. px = how many canvas pixels one texture tile covers */
C.tex=(cv,px)=>{if(!C.ground)return cv;const n=Math.max(64,Math.round(px*1.5/16)*16);if(n>=cv.width*.8)return cv;const M=cv.mini||(cv.mini={});if(M[n])return M[n];
  let s=cv,w=cv.width;while(w>n){const q=Math.max(n,Math.ceil(w/2)),c=document.createElement('canvas');c.width=c.height=q;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,q,q);s=c;w=q}return M[n]=s};

/* clarity on a copy: each pixel moves away from the average of its four neighbours, limited to +-LIM so no bright or dark halo can form.
   Alpha is untouched, and see-through neighbours do not count, so the outline of the picture stays exactly where it was */
const AMT=.55,LIM=16;
function* crispG(src){const w=src.width,h=src.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);
  const im=g.getImageData(0,0,w,h),d=im.data,s=new Uint8ClampedArray(d),R=w*4;yield;
  for(let y=1;y<h-1;y++){if(!(y&31))yield;for(let x=1,k=(y*w+1)*4;x<w-1;x++,k+=4){if(s[k+3]<250||s[k-1]<250||s[k+7]<250||s[k-R+3]<250||s[k+R+3]<250)continue;
    /* one step for all three channels (from brightness), so colours do not shift */
    const l=s[k]*.3+s[k+1]*.59+s[k+2]*.11;let a=0;for(const q of[k-4,k+4,k-R,k+R])a+=s[q]*.3+s[q+1]*.59+s[q+2]*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[k]=s[k]+e;d[k+1]=s[k+1]+e;d[k+2]=s[k+2]+e}}
  yield;g.putImageData(im,0,0);
  /* a plain canvas (not the read-back one), so the browser can keep it on the graphics card */
  const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,0,0);c.width=0;return o}
function crisp(src){const it=crispG(src);let s;do s=it.next();while(!s.done);return s.value}
/* the clarity copy of a painted prop sprite {c,w,h,ax,ay}, made once; the sprite itself stays as it is for every other region */
C.of=s=>{if(!C.artOn||!s||!s.painted)return s;if(s.cs&&s.cs0===s.c)return s.cs;s.cs=null;const o=Object.assign({},s,{c:C.crisp(s.c)});s.cs0=s.c;return s.cs=o};
const fits=src=>C.artOn&&src&&src.width*src.height<9e5;
C.crisp=src=>fits(src)?crisp(src):src;
/* the same copy, a few rows at a time (b549 B-090): a building's copy takes 10-15 ms on a desktop, several times that on a phone */
C.crispG=function*(src){return fits(src)?yield* crispG(src):src};

/* E: the ground painter's canvas and map, E.on(i,j) tells the tiles of this region, E.look its values. Every shape comes from its own tile only,
   so neighbouring chunks meet without a seam. Returns true when trees got their shadow here (the old tree spot is then left out) */
C.shade=function(g,E){if(!C.contactOn&&!C.castOn)return false;const{O,N,HW,HH,OX,i0,i1,j0,j1,on,look:{contact:K,cast:D}}=E,at=(i,j)=>i>=0&&j>=0&&i<N&&j<N?O[j*N+i]:0;
  const A0=Math.max(0,i0-4),A1=Math.min(N,i1+4),B0=Math.max(0,j0-4),B1=Math.min(N,j1+4);
  const bl=[],tr=[];for(let j=B0;j<B1;j++)for(let i=A0;i<A1;i++){const o=O[j*N+i];if(o!=9&&o!=10&&o!=1||!on(i,j))continue;const p=[(i-j)*HW+OX,(i+j)*HH,i,j];(o==1?tr:bl).push(p)}
  const blob=(X,Y,q)=>{g.save();g.translate(X+q.x,Y+q.y);g.rotate(.2);g.scale(1,q.ry/q.rx);const f=g.createRadialGradient(0,0,0,0,0,q.rx);f.addColorStop(0,'rgba('+q.rgb+','+q.a+')');f.addColorStop(.55,'rgba('+q.rgb+','+q.a*.72+')');f.addColorStop(1,'rgba('+q.rgb+',0)');g.fillStyle=f;g.beginPath();g.arc(0,0,q.rx,0,6.283);g.fill();g.restore()};
  /* direction. Buildings: the footprint swept along the light, all tiles in one path so overlaps do not darken */
  if(C.castOn){if(bl.length)for(const[L,a]of D.steps){const dy=L*D.slope;g.fillStyle='rgba('+D.rgb+','+a+')';g.beginPath();
      for(const[X,Y]of bl){g.moveTo(X,Y);g.lineTo(X+L,Y+dy);g.lineTo(X+HW+L,Y+HH+dy);g.lineTo(X+L,Y+2*HH+dy);g.lineTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH);g.closePath()}g.fill('nonzero')}
    for(const[X,Y]of tr)blob(X,Y+HH,D.crown)}
  /* contact */
  if(C.contactOn){if(bl.length){const f=q=>q==9||q==10;g.lineCap='round';for(const[w,a]of K.lines){g.strokeStyle='rgba('+K.rgb+','+a+')';g.lineWidth=w;g.beginPath();
      for(const[X,Y,i,j]of bl){if(!f(at(i+1,j))){g.moveTo(X+HW,Y+HH);g.lineTo(X,Y+2*HH)}if(!f(at(i,j+1))){g.moveTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH)}}g.stroke()}g.lineCap='butt'}
    for(const[X,Y]of tr)blob(X,Y+HH,K.root)}
  return true};
})();
