/* 손맛 온라인 · 캐릭터·몬스터 또렷하게, 방향 그림자 (FIGS). No new art: only how the pictures we already have are drawn.
   c) clear : a figure was shrunk from its sheet again on every frame, at a place between screen pixels, so its outline wobbled and went soft.
      Now a row of the sheet (one motion, one direction) is shrunk once to the exact screen size, gets the same light clarity pass as the
      approved props (world/clarity.js: at most 16 of 255 per pixel, outline and colour untouched), and is copied 1:1 on whole pixels.
   d) shade : a faint shadow in the figure's own shape, lying away from the light (upper left), the way 솔빛's buildings and trees throw theirs.
      The approved contact shadow under the feet stays as it is; this one is added under it.
   l) glow  : lamps, windows and campfires wash the picture out less: about 70% less by day, 30% less at night (set apart in LOOK.glow), and where several
      lights pile up on one spot their sum is held, so the paving and the people beside a fire keep their colours. Skill, arrow and poison lights are left alone.
   Files in art/ are never changed. Rows are made a couple of milliseconds a frame; until one is ready the figure is drawn as before.
   Off until approved: ?fig=cdl shows all three, one letter shows that one alone, ?fig=0 none. */
(function(){'use strict';
const DEF='',m=/[?&]fig=([a-z0]*)/.exec(location.search);let v=m?m[1]:DEF;
const F=window.FIGS={};F.set=s=>{v=s;F.clear=v.includes('c');F.shade=v.includes('d');F.glow=v.includes('l')};F.set(v);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})(),CAP=COARSE?28e6:56e6;/* bytes of finished rows kept */
const AMT=.55,LIM=16,BASE=.08;/* BASE: the day part of the lift (index.html LIFTA) is put into the cell itself, so by day a figure is one copy instead of two */
let ROWS=new Map(),bytes=0,Q=[],tick=0;const IDS=new WeakMap();let ids=0;
const idOf=im=>{let i=IDS.get(im);if(!i)IDS.set(im,i=++ids);return i};
/* one row of n frames, w x h each in the sheet, at scale z: cells of W x H screen pixels with a clear pixel all round */
function* build(R,im,sy,w,h,z){const n=R.n,W=R.W,H=R.H,c=mk(W*n,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  for(let k=0;k<n;k++){g.drawImage(im,k*w,sy,w,h,k*W+1,1,w*z,h*z);if(k%4==3)yield}
  const I=g.getImageData(0,0,W*n,H),d=I.data,s=new Uint8ClampedArray(d),L=W*n*4;yield;
  for(let y=1;y<H-1;y++){if(!(y&15))yield;for(let x=1,i=y*L+4;x<W*n-1;x++,i+=4){if(s[i+3]<250||s[i-1]<250||s[i+7]<250||s[i-L+3]<250||s[i+L+3]<250)continue;
    const l=s[i]*.3+s[i+1]*.59+s[i+2]*.11,a=(s[i-4]+s[i+4]+s[i-L]+s[i+L])*.3+(s[i-3]+s[i+5]+s[i-L+1]+s[i+L+1])*.59+(s[i-2]+s[i+6]+s[i-L+2]+s[i+L+2])*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[i]=s[i]+e;d[i+1]=s[i+1]+e;d[i+2]=s[i+2]+e}}
  if(R.lift){yield;for(let i=0;i<d.length;i++)if((i&3)!=3&&d[i|3])d[i]+=BASE*(d[i]-d[i]*d[i]/255)}/* what drawing the cell over itself with 'screen' at BASE does */
  g.putImageData(I,0,0);yield;
  /* a plain canvas, so the browser can keep it on the graphics card */
  const o=mk(W*n,H);o.getContext('2d').drawImage(c,0,0);c.width=0;R.c=o}
function drop(k,R){ROWS.delete(k);if(R.c){bytes-=R.b;R.c.width=0;R.c=null}if(R.sil){R.sil.width=0;R.sil=null}R.it=null}
/* called once a frame */
F.tick=ms=>{tick++;if(!Q.length)return;const t0=performance.now();while(Q.length){const R=Q[0];if(!R.it||tick-R.used>90){if(R.it)drop(R.k,R);Q.shift();continue}
    if(R.it.next().done){R.it=null;R.b=R.c.width*R.c.height*4;bytes+=R.b;Q.shift();
      if(bytes>CAP)for(const[k,o]of ROWS){if(bytes<=CAP*.8)break;if(o.c&&tick-o.used>120)drop(k,o)}}
    if(performance.now()-t0>ms)break}};
function row(im,sy,w,h,z,lift){const Z=Math.round(z*1000)/1000,k=idOf(im)+'|'+sy+'|'+Z+(lift?'L':'');let R=ROWS.get(k);if(R){R.used=tick;if(tick-R.lru>60){R.lru=tick;ROWS.delete(k);ROWS.set(k,R)}return R}
  const iw=im.naturalWidth||im.width,n=Math.max(1,Math.round(iw/w));R={k,n,Z,lift,W:Math.ceil(w*Z)+2,H:Math.ceil(h*Z)+2,c:null,used:tick,lru:tick,b:0};R.it=build(R,im,sy,w,h,Z);ROWS.set(k,R);Q.push(R);return R}
/* draw frame (sx,sy,w,h) of im into dx,dy,dw,dh; k0 = screen pixels per world pixel, cx,cy = the camera in screen pixels, la = the lift against dark ground
   (index.html liftDraw), lift = this figure has one. true = drawn; false = not ready or not for this canvas, so the caller draws it the old way */
F.draw=(ctx,im,sx,sy,w,h,dx,dy,dw,dh,k0,cx,cy,la,lift)=>{if(!F.clear||ctx.canvas.id!=='cv')return false;const z=k0*dw/w;if(!(z>.05&&z<=1.6))return false;const T=ctx.getTransform();
  const R=row(im,sy,w,h,z,lift);if(!R.c)return false;if(lift)la-=BASE;const col=Math.round(sx/w),pw=w*R.Z,ph=h*R.Z,sm=ctx.imageSmoothingEnabled;ctx.save();
  if(Math.abs(T.b)<1e-4&&Math.abs(T.c)<1e-4&&Math.abs(Math.abs(T.a)-k0)<k0*.004&&Math.abs(T.d-k0)<k0*.012){/* standing straight: whole pixels, no smoothing. The camera is rounded once for all */
    const f=T.a<0?-1:1,x0=f<0?T.e-(dx+dw)*k0:T.e+dx*k0,y0=T.f+(dy+dh)*k0-dh*k0,x=Math.round(x0+cx)-Math.round(cx),y=Math.round(y0+cy)-Math.round(cy);
    ctx.setTransform(f,0,0,1,f<0?x+Math.round(pw)+1:x-1,y-1);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(R.c,col*R.W,0,R.W,R.H,0,0,R.W,R.H);if(la>.01){ctx.globalCompositeOperation='screen';ctx.globalAlpha*=la;ctx.drawImage(R.c,col*R.W,0,R.W,R.H,0,0,R.W,R.H)}}
  else{/* leaning, hopping or squashed: the same cell through the pose, still about 1:1 */
    const px=dw/pw,py=dh/ph,x=dx-px,y=dy-py;ctx.imageSmoothingQuality='low';
    ctx.drawImage(R.c,col*R.W,0,R.W,R.H,x,y,R.W*px,R.H*py);if(la>.01){ctx.globalCompositeOperation='screen';ctx.globalAlpha*=la;ctx.drawImage(R.c,col*R.W,0,R.W,R.H,x,y,R.W*px,R.H*py)}}
  ctx.imageSmoothingEnabled=sm;ctx.restore();return true};
/* the shadow: the frame's outline in one dark colour, kept small. LOOK.lie: how far it falls to the right and down for one unit of height */
F.LOOK={rgb:'14,12,26',day:.28,night:.1,lie:[.6,.24],glow:[.3,.7],sum:[.3,.42]};
const SIL=new Map();let silB=0;
function sil(im,sx,sy,w,h){const k=idOf(im)+'|'+sy;let S=SIL.get(k);if(!S){const n=Math.max(1,Math.round((im.naturalWidth||im.width)/w)),q=Math.min(1,64/h),W=Math.ceil(w*q),H=Math.ceil(h*q);S={c:mk(W*n,H),W,H,ok:[],used:0};SIL.set(k,S);silB+=W*n*H*4;
    if(silB>8e6)for(const[a,o]of SIL){if(silB<=6e6)break;if(tick-o.used>120&&o!==S){silB-=o.c.width*o.c.height*4;o.c.width=0;SIL.delete(a)}}}
  S.used=tick;const c=Math.round(sx/w);if(!S.ok[c]){S.ok[c]=1;const g=S.c.getContext('2d');g.save();g.beginPath();g.rect(c*S.W,0,S.W,S.H);g.clip();g.imageSmoothingQuality='high';g.drawImage(im,sx,sy,w,h,c*S.W,0,S.W,S.H);g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${F.LOOK.rgb})`;g.fillRect(c*S.W,0,S.W,S.H);g.restore()}S.i=c;return S}
/* called with the origin on the ground under the figure. a: 0..1 strength, nk: how much night it is */
F.cast=(ctx,im,sx,sy,w,h,dx,dy,dw,dh,flip,a,nk)=>{if(!F.shade||!(a>.02)||ctx.canvas.id!=='cv')return;const S=sil(im,sx,sy,w,h),L=F.LOOK;ctx.save();ctx.globalAlpha*=a*(L.day+(L.night-L.day)*Math.min(1,nk));
  ctx.transform(flip?-1:1,0,-L.lie[0],-L.lie[1],0,0);ctx.imageSmoothingQuality='low';ctx.drawImage(S.c,S.i*S.W,0,S.W,S.H,dx,dy,dw,dh);ctx.restore()};
/* L: [x,y,radius,'r,g,b',strength]; the first n of them belong to things standing in the world */
const OWN={'140,200,225':1,'110,255,70':1};/* the grave-light of the dead, poison */
F.dim=(L,n,nk)=>{nk=Math.min(1,Math.max(0,nk));const G=F.LOOK.glow,S=F.LOOK.sum,g=G[0]+(G[1]-G[0])*nk,cap=S[0]+(S[1]-S[0])*nk;n=Math.min(n,L.length);
  for(let i=0;i<n;i++)if(!OWN[L[i][3]])L[i][4]*=g;
  for(let i=0;i<n;i++){const a=L[i];if(OWN[a[3]])continue;let s=a[4];for(let j=0;j<n;j++)if(j!=i){const b=L[j],d=Math.hypot(a[0]-b[0],(a[1]-b[1]))/b[2];if(d<1&&!OWN[b[3]])s+=b[4]*(1-d)*(1-d)}a[5]=s>cap?cap/s:1}
  for(let i=0;i<n;i++)if(L[i][5]<1)L[i][4]*=L[i][5]};
F.info=()=>({rows:ROWS.size,wait:Q.length,mb:+(bytes/1e6).toFixed(1),sil:+(silB/1e6).toFixed(1)});
})();
