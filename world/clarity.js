/* 손맛 온라인 · 새 그림 없이 선명하게 (CLARITY). No new art: it only changes how the pictures we already have are shown.
   Every region has its own ground and light, so each has its own entry in LOOK with its own values, approved one by one (ok:1).
   A region without ok keeps its old look for players; ?clr=orc,snow (or ?clr=all) shows it for a review.
   1) ground: the ground is baked at the scale the screen shows it (gFit in index.html) and the camera stops on whole screen pixels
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
C.LOOK={sol:{ok:1,pave:1,tex:1.5,art:{amt:.55,lim:16},/* oldWater: rivers and lakes stay as sharp as before; pave: the paving's base goes down in one piece; tex: texture pixels per shown pixel; art: strength and limit of the clarity pass on props */
  night:{vspider:.07},/* night light on small dark monsters: the darkest brightness that still gets some (.22 for every other kind). Only the venom spider sank into the
       night grass (a black body: a third of it could be told from the ground); its legs and back now catch a little light. Day look unchanged */
  nightShadow:{vspider:.85},/* night only: how much of the strength of the dark spot under the body is kept (1 for every other kind); .85 makes the spot about 10% lighter */
  grain:.03,/* the fine paint grain over the ground (.09 elsewhere): at 1:1 it reads as grit */
  contact:{rgb:'12,9,16',lines:[[13,.12],[7,.17],[3,.24]],/* [width, strength] along the two front walls */
    root:{rgb:'12,14,22',x:2,y:1,rx:13,ry:5,a:.5}},/* dark spot under a trunk */
  cast:{rgb:'14,12,26',steps:[[46,.13],[36,.14],[24,.15]],slope:.24,/* [length, strength]: three steps give a soft end */
    crown:{rgb:'12,14,22',x:24,y:6,rx:46,ry:17,a:.34}}},/* tree crown */
/* dry grass and dirt */
orc:{ok:1,oldWater:1,pave:0,tex:1.5,art:{amt:.5,lim:15},grain:.03,
  contact:{rgb:'26,16,8',lines:[[13,.12],[7,.17],[3,.24]],root:{rgb:'24,16,10',x:2,y:1,rx:13,ry:5,a:.46}},
  cast:{rgb:'26,18,14',steps:[[46,.12],[36,.13],[24,.14]],slope:.24,crown:{rgb:'24,18,14',x:24,y:6,rx:46,ry:17,a:.3}}},
/* already dark: shadows stay light so the ground does not close up under the monsters */
spider:{ok:1,oldWater:1,night:{vspider:.07},nightUp:{vspider:.14},nightShadow:{vspider:.85},/* the venom spider sinks into the night ground here too: the values approved on 솔빛, and nightUp makes its whole body 6 to 7% brighter on the screen at night (asked in the review) */
  pave:0,tex:1.5,art:{amt:.55,lim:16},grain:.03,
  contact:{rgb:'8,8,12',lines:[[13,.1],[7,.14],[3,.2]],root:{rgb:'8,9,14',x:2,y:1,rx:13,ry:5,a:.42}},
  cast:{rgb:'8,9,14',steps:[[46,.09],[36,.1],[24,.11]],slope:.24,crown:{rgb:'8,10,14',x:24,y:6,rx:46,ry:17,a:.24}}},
/* bright sand: warm brown shadows, never black */
desert:{ok:1,oldWater:1,pave:0,tex:1.2,art:{amt:.42,lim:12},grain:.025,
  contact:{rgb:'70,42,18',lines:[[13,.12],[7,.18],[3,.26]],root:{rgb:'70,44,22',x:2,y:1,rx:13,ry:5,a:.4}},
  cast:{rgb:'78,50,28',steps:[[46,.11],[36,.12],[24,.13]],slope:.24,crown:{rgb:'78,50,28',x:24,y:6,rx:46,ry:17,a:.28}}},
/* white ground: cool blue shadows, a weak clarity pass (snow on a prop turns gritty first) */
snow:{ok:1,oldWater:1,pave:0,tex:1.1,art:{amt:.35,lim:11},grain:.02,trees:[1,35],
  contact:{rgb:'44,62,92',lines:[[13,.1],[7,.15],[3,.22]],root:{rgb:'44,62,92',x:2,y:1,rx:13,ry:5,a:.36}},
  cast:{rgb:'58,80,116',steps:[[46,.1],[36,.11],[24,.12]],slope:.24,crown:{rgb:'58,80,116',x:18,y:5,rx:34,ry:12,a:.26}}},
/* black rock lit from below by lava: no direction from the sky light, only the contact line */
fire:{ok:1,oldWater:1,pave:0,tex:1.5,art:{amt:.5,lim:14},grain:.035,
  contact:{rgb:'8,3,3',lines:[[13,.14],[7,.18],[3,.26]],root:{rgb:'8,3,3',x:2,y:1,rx:13,ry:5,a:.4}},cast:null}};
{const q=(/[?&]clr=([a-z,]*)/.exec(location.search)||[])[1]||'',w=q.split(',');for(const k in C.LOOK)C.LOOK[k].k=k;
  C.live=Object.values(C.LOOK).filter(L=>L.ok||q=='all'||w.includes(L.k))}/* the regions shown with their look */

/* where the night light on a small monster starts (mnvLit in index.html) */
C.night=(L,t)=>v.includes('m')&&L.night&&L.night[t]||.22;

/* how much brighter one kind's whole picture is at night (0 for every other kind) */
C.nightUp=(L,t)=>v.includes('m')&&L.nightUp&&L.nightUp[t]||0;
C.nightShadow=(L,t)=>v.includes('m')&&L.nightShadow&&L.nightShadow[t]||1;

/* the camera stops on whole screen pixels */
C.cam=(x,k,o)=>C.ground?Math.round((x+o)*k)/k-o:x;

/* ground photo textures hold 3 to 7 times more pixels than the ground shows, and were picked out point by point, which turned the detail into
   sparkling grit. Shrink each once (high quality) to about 1.5x what is shown. px = how many canvas pixels one texture tile covers */
C.tex=(cv,px,L)=>{if(!C.ground)return cv;if(C.hard)return texHard(cv,px,L||TEXL);if(!L)return cv;const n=Math.max(64,Math.round(px*L.tex/16)*16);if(n>=cv.width*.8)return cv;const M=cv.mini||(cv.mini={});if(M[n])return M[n];
  let s=cv,w=cv.width;while(w>n){const q=Math.max(n,Math.ceil(w/2)),c=document.createElement('canvas');c.width=c.height=q;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s,0,0,q,q);s=c;w=q}return M[n]=s};

/* C.hard (index.html, the crisp look): the shrunk texture also gets its fine grain and its small shapes (3 px round) back, which the shrinking and the
   half-clear layers over it had washed out. In brightness only, limited, so no pixel jumps out as grit; the tile wraps round, so there is no seam.
   Regions without a look of their own are shrunk the same way instead of being picked out point by point. Once per texture and size */
const TEXL={tex:1.5},TH=C.TH={fine:0,wide:.28,lim:14};
function texHard(cv,px,L){const n=Math.min(cv.width,Math.max(64,Math.round(px*L.tex/16)*16)),M=cv.hard||(cv.hard={});if(M[n])return M[n];
  let s=cv,w=cv.width;do{const q=Math.max(n,Math.ceil(w/2)),c=document.createElement('canvas');c.width=c.height=q;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(s,0,0,q,q);s=c;w=q}while(w>n);
  const g=s.getContext('2d'),I=g.getImageData(0,0,n,n),d=I.data,Y=new Float32Array(n*n);for(let i=0,k=0;i<Y.length;i++,k+=4)Y[i]=d[k]*.3+d[k+1]*.59+d[k+2]*.11;
  /* GR-05 B-283: opt-in, exact same arithmetic order and wrap; remove per-pixel modulo and
     avoid the unused fine-neighbour calculation at the approved fine=0. No backing-store change. */
  if(/[?&]stallground=1\b/.test(location.search)){
    texPixelsFast(Y,d,n);g.putImageData(I,0,0);return M[n]=s
  }
  const A=new Float32Array(n*n),W=new Float32Array(n*n),R=3,m=2*R+1;for(let y=0;y<n;y++){let t=0;for(let x=-R;x<=R;x++)t+=Y[y*n+(x+n)%n];for(let x=0;x<n;x++){A[y*n+x]=t/m;t+=Y[y*n+(x+R+1)%n]-Y[y*n+(x-R+n)%n]}}
  for(let x=0;x<n;x++){let t=0;for(let y=-R;y<=R;y++)t+=A[((y+n)%n)*n+x];for(let y=0;y<n;y++){W[y*n+x]=t/m;t+=A[((y+R+1)%n)*n+x]-A[((y-R+n)%n)*n+x]}}
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){const i=y*n+x,l=Y[i],a=(Y[y*n+(x+1)%n]+Y[y*n+(x+n-1)%n]+Y[((y+1)%n)*n+x]+Y[((y+n-1)%n)*n+x])/4;let e=(l-a)*TH.fine+(l-W[i])*TH.wide;e=e>TH.lim?TH.lim:e<-TH.lim?-TH.lim:e;d[k]+=e;d[k+1]+=e;d[k+2]+=e}
  g.putImageData(I,0,0);return M[n]=s}

function texPixelsFast(Y,d,n){
  const A=new Float32Array(n*n),R=3,m=7;
  const add=new Int32Array(n),sub=new Int32Array(n);
  for(let x=0;x<n;x++){add[x]=(x+R+1)%n;sub[x]=(x-R+n)%n}
  for(let y=0;y<n;y++){const b=y*n;let t=0;for(let x=-R;x<=R;x++)t+=Y[b+(x+n)%n];
    for(let x=0;x<n;x++){A[b+x]=t/m;t+=Y[b+add[x]]-Y[b+sub[x]]}}
  /* One double-precision running total per column, visited in row order for locality.
     Each column still adds/subtracts in the original order. */
  const sums=new Float64Array(n);
  for(let y=-R;y<=R;y++){const b=((y+n)%n)*n;for(let x=0;x<n;x++)sums[x]+=A[b+x]}
  // Emit one row directly, retaining the Float32 rounding of the old W
  // buffer. No second n*n array or separate write/read pass.
  const fine=TH.fine,wide=TH.wide,lim=TH.lim,f32=Math.fround;
  for(let y=0,k=0;y<n;y++){const b=y*n,ba=add[y]*n,bs=sub[y]*n,by0=(y===0?n-1:y-1)*n,by1=(y===n-1?0:y+1)*n;
    for(let x=0;x<n;x++,k+=4){const i=b+x,l=Y[i],t=sums[x],blur=f32(t/m);
      sums[x]=t+(A[ba+x]-A[bs+x]);
      let e;if(fine===0)e=(l-blur)*wide;else{const a=(Y[b+(x===n-1?0:x+1)]+Y[b+(x===0?n-1:x-1)]+Y[by1+x]+Y[by0+x])/4;e=(l-a)*fine+(l-blur)*wide}
      e=e>lim?lim:e<-lim?-lim:e;d[k]+=e;d[k+1]+=e;d[k+2]+=e
    }
  }
}
/* clarity on a copy: each pixel moves away from the average of its four neighbours, limited to +-LIM so no bright or dark halo can form.
   Alpha is untouched, and see-through neighbours do not count, so the outline of the picture stays exactly where it was */
function* crispG(src,AMT,LIM){const w=src.width,h=src.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);
  const im=g.getImageData(0,0,w,h),d=im.data,s=new Uint8ClampedArray(d),R=w*4;yield;
  for(let y=1;y<h-1;y++){if(!(y&31))yield;for(let x=1,k=(y*w+1)*4;x<w-1;x++,k+=4){if(s[k+3]<250||s[k-1]<250||s[k+7]<250||s[k-R+3]<250||s[k+R+3]<250)continue;
    /* one step for all three channels (from brightness), so colours do not shift */
    const l=s[k]*.3+s[k+1]*.59+s[k+2]*.11;let a=0;for(const q of[k-4,k+4,k-R,k+R])a+=s[q]*.3+s[q+1]*.59+s[q+2]*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[k]=s[k]+e;d[k+1]=s[k+1]+e;d[k+2]=s[k+2]+e}}
  yield;g.putImageData(im,0,0);
  /* a plain canvas (not the read-back one), so the browser can keep it on the graphics card */
  const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,0,0);c.width=0;return o}
function crisp(src,a){const it=crispG(src,a.amt,a.lim);let s;do s=it.next();while(!s.done);return s.value}
const fits=src=>C.artOn&&src&&src.width*src.height<9e5;
C.crisp=(src,L)=>fits(src)?crisp(src,L.art):src;
/* the same copy, a few rows at a time (b549 B-090): a building's copy takes 10-15 ms on a desktop, several times that on a phone */
C.crispG=function*(src,L){return fits(src)?yield* crispG(src,L.art.amt,L.art.lim):src};
/* clarity copies of the pictures the game draws, made once per picture and strength and kept on the picture, which stays as it is. A new one waits in
   a queue that C.step works off a couple of milliseconds a frame; the old picture shows until then, so walking into a region never stalls.
   now = the look of the tile being drawn (for world/firenest.js) */
C.now=null;const Q=[],key=L=>L.art.amt*100+L.art.lim*1000,copies=c=>c.clr||(c.clr=new Map());
C.img=(c,L)=>{if(!fits(c))return c;const m=copies(c),k=key(L),o=m.get(k);if(o)return o;if(o===undefined){m.set(k,null);Q.push({m,k,it:C.crispG(c,L)})}return c};
C.step=ms=>{if(!Q.length)return false;const t=performance.now();do{const q=Q[0],s=q.it.next();if(s.done){q.m.set(q.k,s.value);Q.shift()}}while(Q.length&&performance.now()-t<ms);return true};
/* the clarity copy of a painted prop sprite {c,w,h,ax,ay} */
C.of=(s,L)=>{if(!s||!s.painted)return s;const c=C.img(s.c,L);if(c==s.c)return s;return s.cs&&s.cs.c==c?s.cs:s.cs=Object.assign({},s,{c})};
/* 솔빛's common props are ready before the first frame */
C.warm=s=>{if(s.painted&&fits(s.c))copies(s.c).set(key(C.LOOK.sol),C.crisp(s.c,C.LOOK.sol))};

/* E: the ground painter's canvas and map, E.on(i,j) tells the tiles of this region, E.look its values. Every shape comes from its own tile only,
   so neighbouring chunks meet without a seam. Returns true when trees got their shadow here (the old tree spot is then left out) */
C.shade=function(g,E){if(!C.contactOn&&!C.castOn)return false;const{O,N,HW,HH,OX,i0,i1,j0,j1,on,look:{contact:K,cast:D}}=E,at=(i,j)=>i>=0&&j>=0&&i<N&&j<N?O[j*N+i]:0;
  const A0=Math.max(0,i0-4),A1=Math.min(N,i1+4),B0=Math.max(0,j0-4),B1=Math.min(N,j1+4);
  const bl=[],tr=[];for(let j=B0;j<B1;j++)for(let i=A0;i<A1;i++){const o=O[j*N+i];const w=E.look.trees?E.look.trees.includes(o):o==1;if(o!=9&&o!=10&&!w||!on(i,j))continue;const p=[(i-j)*HW+OX,(i+j)*HH,i,j];(w?tr:bl).push(p)}
  const blob=(X,Y,q)=>{g.save();g.translate(X+q.x,Y+q.y);g.rotate(.2);g.scale(1,q.ry/q.rx);const f=g.createRadialGradient(0,0,0,0,0,q.rx);f.addColorStop(0,'rgba('+q.rgb+','+q.a+')');f.addColorStop(.55,'rgba('+q.rgb+','+q.a*.72+')');f.addColorStop(1,'rgba('+q.rgb+',0)');g.fillStyle=f;g.beginPath();g.arc(0,0,q.rx,0,6.283);g.fill();g.restore()};
  /* direction. Buildings: the footprint swept along the light, all tiles in one path so overlaps do not darken */
  if(C.castOn&&D){if(bl.length)for(const[L,a]of D.steps){const dy=L*D.slope;g.fillStyle='rgba('+D.rgb+','+a+')';g.beginPath();
      for(const[X,Y]of bl){g.moveTo(X,Y);g.lineTo(X+L,Y+dy);g.lineTo(X+HW+L,Y+HH+dy);g.lineTo(X+L,Y+2*HH+dy);g.lineTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH);g.closePath()}g.fill('nonzero')}
    for(const[X,Y]of tr)blob(X,Y+HH,D.crown)}
  /* contact */
  if(C.contactOn){if(bl.length){const f=q=>q==9||q==10;g.lineCap='round';for(const[w,a]of K.lines){g.strokeStyle='rgba('+K.rgb+','+a+')';g.lineWidth=w;g.beginPath();
      for(const[X,Y,i,j]of bl){if(!f(at(i+1,j))){g.moveTo(X+HW,Y+HH);g.lineTo(X,Y+2*HH)}if(!f(at(i,j+1))){g.moveTo(X,Y+2*HH);g.lineTo(X-HW,Y+HH)}}g.stroke()}g.lineCap='butt'}
    for(const[X,Y]of tr)blob(X,Y+HH,K.root)}
  return true};
})();
