/* 손맛 온라인 · 캐릭터·몬스터 또렷하게, 방향 그림자 (FIGS). No new art: only how the pictures we already have are drawn.
   c) clear : a figure was shrunk from its sheet again on every frame, at a place between screen pixels, so its outline wobbled and went soft.
      Now a row of the sheet (one motion, one direction) is shrunk once to the exact screen size, gets the same light clarity pass as the
      approved props (world/clarity.js: at most 16 of 255 per pixel, outline and colour untouched), and is copied 1:1 on whole pixels.
   d) shade : a faint shadow in the figure's own shape, lying away from the light (upper left), the way 솔빛's buildings and trees throw theirs.
      Its colour and strength follow the region (the approved ground shadow colours of world/clarity.js), and near a campfire or a street lamp it
      turns away from that light: a little by day, fully at night.
      The approved contact shadow under the feet stays as it is; this one is added under it.
   l) glow  : lamps, windows and campfires wash the picture out less: about 70% less by day, 30% less at night (set apart in LOOK.glow), and where several
      lights pile up on one spot their sum is held, so the paving and the people beside a fire keep their colours. Skill, arrow and poison lights are left alone.
   Files in art/ are never changed. Rows are made a couple of milliseconds a frame; until one is ready the figure is drawn as before.
   On since build 561 (approved). ?fig=c, ?fig=d or ?fig=l shows one of them alone, ?fig=0 none. */
(function(){'use strict';
const DEF='cdl',m=/[?&]fig=([a-z0]*)/.exec(location.search);let v=m?m[1]:DEF;
const F=window.FIGS={};F.P2=!/[?&]perf2=0\b/.test(location.search);F.set=s=>{v=s;F.clear=v.includes('c');F.shade=v.includes('d');F.glow=v.includes('l')};F.set(v);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* b747: draw a part of a monster's sheet from the copy that was unpacked ahead (mobart/mobart.js im.bm), if there is one; k = how much it is shrunk. The browser draws a picture
   with plain smoothing from the whole of it down to half size, and from a half-sized one below that, so the same is done here and the pixels are the same. g keeps its smoothing.
   soft: a shadow shape, 64 px high and faint; it may come from the half-sized one at any size */
const PIC=window.mobImg=(g,im,k,sx,sy,w,h,dx,dy,dw,dh,soft)=>{const o=(k>=.25||soft)&&im.bm,b=o&&(soft?o.s||o.b:k>=.5?o.b:o.s);if(!b)return g.drawImage(im,sx,sy,w,h,dx,dy,dw,dh);const q=g.imageSmoothingQuality;g.imageSmoothingQuality=k<.25?'high':'low';
  if(b===o.b)g.drawImage(b,sx,sy,w,h,dx,dy,dw,dh);else{const a=b.width/im.naturalWidth,c=b.height/im.naturalHeight;g.drawImage(b,sx*a,sy*c,w*a,h*c,dx,dy,dw,dh)}g.imageSmoothingQuality=q};
const COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})(),CAP=COARSE?window.N12?38e6:28e6:56e6;/* bytes of finished rows kept */
// The unsharp pass already excludes the outermost pixels. Bound the added detail
// on steel and fur. Send the same constants to the worker and its fallback.
const N12=window.N12||null;/* ?gfx12=1 (world/n12fig.js): the twelfth look for heroes and monsters. Off = the constants and steps of build 761 */
const sharper=!!N12,fine=sharper,six=sharper,seven=sharper,eight=sharper,nine=sharper;
const AMT=nine?.836:eight?.82:seven?.78:six?.74:fine?.7:sharper?.64:.55,LIM=fine?19:sharper?18:16,HARD=nine?[1.125,28,.431,27,.55]:eight?[1.086,28,.405,27,.55]:seven?[1.01,27,.378,26,.55]:six?[.945,26,.353,25,.55]:fine?[.87,25,.32,24,.55]:sharper?[.77,23,.285,22,.55]:[.62,20,.24,20,.55],HDM=nine?[.938,23,.29,21,.35]:eight?[.905,23,.272,21,.35]:seven?[.844,22,.252,20,.35]:six?[.788,21,.23,19,.35]:fine?[.72,20,.205,18,.35]:sharper?[.64,18,.18,16,.35]:[.5,15,.13,14,.35],BASE=.08;/* F.hard (index.html, the crisp look): [AMT, LIM, then shape()'s strength, limit, rim]. HARD: figures shrunk to the screen (heroes, large monsters). HDM: the rest, and the already sharpened sheets of art/mobs/hd (im.hd) *//* BASE: the day part of the lift (index.html LIFTA) is put into the cell itself, so by day a figure is one copy instead of two */
/* b583: the last finished row of each motion and direction, whatever its size. While the row for a new resolution or zoom is being made, the figure is drawn
   from this one (a few percent off in size) and not from the big sheet */
const PREV=new Map();let ROWS=new Map(),bytes=0,Q=[],tick=0;const IDS=new WeakMap();let ids=0;
const idOf=im=>{let i=IDS.get(im);if(!i)IDS.set(im,i=++ids);return i};
/* one row of n frames, w x h each in the sheet, at scale z: cells of W x H screen pixels with a clear pixel all round */
// The same function runs in the row worker and the time-sliced fallback.
// All distances refer to the visible silhouette, not to the padded sheet.
// Light and colour are added to RGB only. Never redraw the alpha fringe.
function reflectFrame(d,W,H,mirror,p){
 let top=H,bottom=-1,left=W,right=-1;
 for(let y=0,j=3;y<H;y++)for(let x=0;x<W;x++,j+=4)if(d[j]>124){
   if(y<top)top=y;if(y>bottom)bottom=y;if(x<left)left=x;if(x>right)right=x
 }
 if(bottom<=top||right<=left)return [];
 const ht=bottom-top,wd=right-left,band=Math.max(2,Math.round(ht*.075));
 const pads=[],sil=x=>x<0||x>=W?-1:(()=>{
   for(let y=bottom;y>=bottom-band;y--)if(d[(y*W+x)*4+3]>128)return y;
   return -1
 })();
 // Keep separate ankle, paw or claw groups. Ignore isolated pixels.
 for(let x=left,a=-1,b=-1;x<=right+1;x++){
   const y=sil(x);
   if(y>=0){if(a<0)a=x;b=Math.max(y,b)}
   else if(a>=0){
     if(x-a>1&&x-a>=wd*.027&&b>=bottom-band*.82)pads.push([(a+x)*.5,b+1,x-a]);
     a=b=-1
   }
 }
 const warm=/^(cinder|ember|forge)$/.test(p.key),frost=/^(snow|winter|ice|cave|vein|throne)$/.test(p.key),
 marine=/^(aquifer|port|spring)$/.test(p.key),shade=/^(thorn|web|moss|crypt)$/.test(p.key),
 sand=/^(sand|clay|camp|orc|waste|barrow)$/.test(p.key);
 const bounce=warm?[49,4,-12]:frost?[-12,4,27]:marine?[-15,13,17]:shade?[-10,10,2]:sand?[21,5,-12]:
    p.leaf.map((n,i)=>(n-96)*.28+[-1,3,0][i]);
 const sky=frost?[9,14,19]:shade?[19,21,4]:marine?[8,21,23]:warm?[28,10,-3]:p.lit.map(c=>c*.13-8);
 const stride=W*4,sign=mirror?-4:4;
 for(let y=top;y<=bottom;y++){
   const v=(y-top)/ht,low=Math.min(1,(warm?.19:.035)+v*v*(warm?1.16:1.03));
   for(let x=left,j=(y*W+left)*4;x<=right;x++,j+=4){
     if(!d[j+3])continue;
     const u=(mirror?right-x:x-left)/wd;
     const L=(d[j]*.299+d[j+1]*.587+d[j+2]*.114)/255;
     if(p.ochre&&L>.39&&d[j+3]>230){
       const sun=Math.min(1,(L-.39)*2.4)*(.78+v*.22);
       d[j]-=36*sun;d[j+1]-=43*sun;d[j+2]-=47*sun
     }
     const rim=Math.max(0,1-((d[j-sign+3]||0)+(d[j-stride+3]||0))/510);
     const key=(1-v)*(.83-u*.61)+rim*(.97-v*.6);
     // Work on covered pixels in the existing cached frame. No silhouette expansion.
     if(p.silk&&L<.57){
       const glint=(1-L/.57)*(.35+.65*Math.min(1,d[j+3]/185))*(14+rim*43+key*8);
       d[j]+=glint*.76;d[j+1]+=glint;d[j+2]+=glint*1.13
     }else if(p.moonHero){
       const glint=Math.min(1,L*4+.14,3*(1-L))*(1-v*.51)*(16+rim*48+key*13);
       d[j]+=glint*1.17;d[j+1]+=glint;d[j+2]+=glint*.56
     }else if(p.key==='crypt'||p.key==='depth'){
       const edge=key*Math.min(1,L*4,(1-L)*4)*12;
       d[j]+=edge*.62;d[j+1]+=edge;d[j+2]+=edge*1.25
     }
     const back=low*(.46+.54*u)+rim*(warm?.78:.34)*v;
     const ambient=(shade?6:3)*v+Math.max(0,u-.5)*6-(warm?3:1);
     const amount=Math.min(1,L*3.8+.15,(1-L)*4+.2);
     // Open snow has very little contrast with pale armour. Extend the midtones
     // by at most three levels, with zero gain at black and white.
     const snow=(p.key==='snow'||p.key==='ice'||p.key==='winter')&&d[j+3]>=248;
     const localCurve=p.midContrast&&d[j+3]>=248?p.midContrast:0;
     // Common luminance offset, tapered at black and white. Only opaque
     // pixels in this frame are affected. No extra sharpening of its alpha.
     const relief=((snow?28:localCurve)+(d[j+3]>=248&&p.weave||0))*(L-.5)*4*L*(1-L);
     // Protect hot amber cores against loss of detail from additive light.
     const flame=p.skyTint&&d[j]>176&&d[j+3]>=248?Math.max(0,Math.min(1,(d[j]-d[j+2]-70)/80,(d[j]-176)/64))*(L-.76)*22:0;
     // Keep the seam of a bright material visible against its own light.
     // Less than 1.4 RGB levels, tapering off at pure white and black.
     const detail=p.skyTint&&d[j+3]>=248?(L-.48)*Math.min(1,L*7,(1-L)*7)*3.5:0;
     for(let c=0;c<3;c++){
       const tint=p.skyTint?(p.skyTint[c]*key+p.bounceTint[c]*back+(1-v)*2.3-Math.max(0,v-.6)*7.5):0;
       d[j+c]+=(sky[c]*key+bounce[c]*back-ambient+tint)*amount+relief+flame+detail
     }
   }
 }
 // Restrict fine detail to fully covered interiors. Preserve the alpha and the foot mask.
 if(p.grain){
   if(!WB||WB.length<W*H)WB=new Float32Array(W*H);
   const L=WB;
   for(let i=0,j=0;i<W*H;i++,j+=4)L[i]=d[j+3]<248?-1:d[j]*.299+d[j+1]*.587+d[j+2]*.114;
   for(let y=Math.max(1,top);y<=Math.min(H-2,bottom);y++)for(let x=Math.max(left,1);x<=Math.min(right,W-2);x++){
    const i=y*W+x,j=i*4;
    if(Math.min(L[i],L[i-1],L[i+1],L[i-W],L[i+W])<0)continue;
    const edge=L[i]-(L[i-1]+L[i+1]+L[i-W]+L[i+W])*.25;
    const amount=Math.max(-3,Math.min(3,edge*.065));
    d[j]+=amount;d[j+1]+=amount;d[j+2]+=amount
   }
 }
 return pads.slice(0,5)
}
// Each contact is centred at the bottom of its own opaque run. Do not add
// contacts to flying actors, lifted poses or the hero's late re-draw.
function soleMarks(g,R,col,x,y,w,h,p){
 const pads=R.pads?.[col];if(!pads?.length)return;
 const a=g.globalAlpha;g.globalAlpha*=p.grain?.99:.91;
 for(const [u,v,r] of pads){
   const rx=Math.min(12,Math.max(2.5,(r+1.2)*.78*w/R.W)),ry=Math.min(2.8,.96+rx*.16);
   if(p.grain){
    g.save();g.translate(x+u*w/R.W+.42*rx,y+v*h/R.H+.7);
    g.globalAlpha*=.57;N12.touch(g,p,0,rx*1.85,ry*1.52,0,true);g.restore()
   }
   g.save();g.translate(x+u*w/R.W,y+v*h/R.H+.14);N12.touch(g,p,0,rx,ry,0,true);g.restore()
 }
 g.globalAlpha=a
}

/* b762 figbake: in a crowd of 40 the marks above and the soil at each foot (N12.soles) were about fifteen pictures laid over each other for every figure on
   every frame, twice the drawing of the whole scene without them. They never change for one frame of a row, so each row gets its own finished strip: the same
   marks drawn once with the same functions, then one copy per figure. Strips are made in F.tick, before the picture is begun, a few rows a frame; until then
   the marks are drawn as before. ?figbake=0 = always drawn as before */
const BAKE=!!N12&&!/[?&]figbake=0\b/.test(location.search),WANT=[];
function strip(R,key,w,h,draw){const T=R.strips||(R.strips=new Map());let S=T.get(key);
 if(S&&Math.abs(S.w-w)<w*.01)return S.c?S:null;
 const no=S?S.no+1:0;if(no>3)return null;/* drawn in changing sizes: no strip */
 if(S?.c){bytes-=S.b;R.b-=S.b;S.c.width=0}
 S={w,h,no,c:null,draw};T.set(key,S);WANT.push([R,S,key]);return null}
/* kept small: only the band the marks reach, and no finer than their own pictures are (the soft contacts are as smooth at half the pixels) */
function makeStrip(R,S,key){const qx=R.W/S.w,qy=R.H/S.h,under=key==='u';let l=1e9,r=-1e9,t=1e9,b=-1e9;const add=(x0,x1,y0,y1)=>{l=Math.min(l,x0);r=Math.max(r,x1);t=Math.min(t,y0);b=Math.max(b,y1)};
 for(const P of R.pads)for(const[u,v,w]of P||[]){const x=u/qx,y=v/qy;
  if(under){const rx=Math.min(12,Math.max(2.5,(w+1.2)*.78/qx)),ry=Math.min(2.8,.96+rx*.16);add(x-1.42*rx,x+2.01*rx,y-1.27*ry-.5,y+1.5*ry+.2);if(R.place.grain)add(x-2.2*rx,x+4.13*rx,y-1.92*ry,y+2.26*ry+.8)}
  else{const W=Math.max(6,Math.min(16,(w+3)/qx*1.5)),z=Math.min(1.16,.57+W*.041);add(x-Math.max(5.3,W/2),x+Math.max(5.7,W/2),y-4.9*z,y+2.6*z)}}
 if(b<t){S.empty=true;S.c=mk(1,1);S.b=0;S.draw=null;return}
 const k=under?.5:Math.min(1,3/qx),X=k*qx,Y=k*qy;S.x=l-1/X;S.y=t-1/Y;S.W=Math.ceil((r-l)*X)+2;S.H=Math.ceil((b-t)*Y)+2;S.dw=S.W/X;S.dh=S.H/Y;
 const c=mk(S.W*R.n,S.H),g=c.getContext('2d');
 for(let k=0;k<R.n;k++){if(!R.pads[k]?.length)continue;g.save();g.beginPath();g.rect(k*S.W,0,S.W,S.H);g.clip();g.translate(k*S.W,0);g.scale(X,Y);g.translate(-S.x,-S.y);S.draw(g,k);g.restore()}
 S.c=c;S.b=c.width*c.height*4;S.draw=null;R.b+=S.b;bytes+=S.b}
function putStrip(g,S,col,x,y){if(!S.empty)g.drawImage(S.c,col*S.W,0,S.W,S.H,x+S.x,y+S.y,S.dw,S.dh)}
function bakeTick(){for(let n=0;n<2&&WANT.length;){const[R,S,key]=WANT.shift();if(!S.draw||S.c||ROWS.get(R.k)!==R)continue;makeStrip(R,S,key);n++}
 for(let n=0;n<2&&LAID.length;){const S=LAID.shift();if(S.gone||S.c)continue;S.make();n++}}
const LAID=[],LKEPT=new Set();let laidB=0;/* bytes of the laid shadows, apart from silB: 8 MB, the longest unused go first */
const unlay=C=>{C.gone=true;if(C.c){laidB-=C.b;C.c.width=0;C.c=null;LKEPT.delete(C)}};

/* figbake 2: a phone that is slow to change from one source picture to another (S21+) felt even the strips. So a monster's row is finished WITH its marks: under, figure and soil in one
   cell, and the page copies one picture per figure, as in build 761. MARK: the soils that leave the same marks share a row (-1 = none). Runs in the row worker. The blades
   of grass get the middle of the light they had (N12.soles: .52 to .75) */
const MARK=[0,1,3,3,4,10,4,1,3,9,10,11,11,3];
function marked(mkc,S,n,W,H,pads,place,soil,qx,qy){let l=0,r=W,t=0,b=H;
 for(const P of pads)for(const[u,v,w]of P||[]){const rx=Math.min(12,Math.max(2.5,(w+1.2)*.78/qx)),ry=Math.min(2.8,.96+rx*.16),F=Math.max(6,Math.min(16,(w+3)/qx*1.5)),z=Math.min(1.16,.57+F*.041);
  l=Math.min(l,u-Math.max(2.2*rx,F/2,5.3)*qx);r=Math.max(r,u+Math.max(4.13*rx,F/2,5.7)*qx);t=Math.min(t,v-Math.max(1.92*ry,4.9*z)*qy);b=Math.max(b,v+Math.max(2.26*ry+.8,2.6*z)*qy)}
 const ox=Math.ceil(-l),oy=Math.ceil(-t),CW=ox+Math.ceil(r),CH=oy+Math.ceil(b),c=mkc(CW*n,CH),g=c.getContext('2d'),Q={pads,W,H},G={soil,light:.5};
 for(let k=0;k<n;k++){g.save();g.beginPath();g.rect(k*CW,0,CW,CH);g.clip();g.translate(k*CW+ox,oy);
  if(pads[k]?.length){g.save();g.scale(qx,qy);soleMarks(g,Q,k,0,0,W/qx,H/qy,place);g.restore()}
  g.drawImage(S,k*W,0,W,H,0,0,W,H);
  if(pads[k]?.length){g.scale(qx,qy);N12.soles(g,Q,k,0,0,W/qx,H/qy,G,place)}
  g.restore()}
 return{c,box:[CW,CH,ox,oy]}}

function* build(R,im,sy,w,h,z){if(!F.P2){yield*build0(R,im,sy,w,h,z);return}
  /* b583: one cell at a time through one small work canvas, the same arithmetic as build0. No step handles the whole row, so none is long enough to be felt on
     a weaker phone, and a row no longer leaves a big canvas behind to be cleared away */
  const n=R.n,W=R.W,H=R.H,o=mk(W*n,H),og=o.getContext('2d');
  for(let k=0;k<n;k++){if(!WK||WK.width<W||WK.height<H){WK=mk(Math.max(W,WK?WK.width:0),Math.max(H,WK?WK.height:0));WG=WK.getContext('2d',{willReadFrequently:true})}
    /* the work canvas is shared: nothing in it is counted on after a yield */
    WG.clearRect(0,0,W,H);WG.imageSmoothingQuality='high';PIC(WG,im,z,k*w,sy,w,h,1+R.fx,1+R.fy,w*z,h*z);const I=WG.getImageData(0,0,W,H);yield;if(F.hard){const q=!im.hd&&z<.95?HARD:HDM;crisp(I.data,W,H,R.lift,q[0],q[1]);yield;shape(I.data,W,H,q[2],q[3],q[4])}else crisp(I.data,W,H,R.lift,AMT,LIM);yield;if(window.RELIEF&&RELIEF.figure){RELIEF.figure(I.data,W,H,R.fl);yield}if(HRM){const h=HARM(I.data,W,H,srcOf(im));yield;yield*EDGE(I.data,W,H,h);yield}
    if(R.place)R.pads[k]=reflectFrame(I.data,W,H,R.fl,R.place);
    WG.putImageData(I,0,0);og.drawImage(WK,0,0,W,H,k*W,0,W,H);yield}
  R.c=o}
let WK=null,WG=null;
/* the common look (b700): one tint of light and shade for hero and monsters, a little of the ground's colour at the feet. ?harm=0 = as before */
const NATURAL=!!window.HRM&&!!N12,SECOND=NATURAL;
const HRM=!!window.HRM,srcOf=im=>im.src||(im.box&&'hero')||'';
function HARM(d,W,H,src){const bs=/bslime/.test(src),sl=/slime/.test(src),mob=/mobs/.test(src);let y0=H,y1=0;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>60){if(y<y0)y0=y;y1=y}const h=Math.max(8,y1-y0);
 for(let y=0,i=0;y<H;y++){const v=(y-y0)/h,b0=v>.55?(v-.55)/.45:0,gb=NATURAL?b0*b0*.17+.012:b0*b0*.24+.03;for(let x=0;x<W;x++,i+=4){if(!d[i+3])continue;let r=d[i],g=d[i+1],b=d[i+2];
  if(bs&&b>r*1.1&&g>r){const t=Math.min(1,(b-r)/45);r+=(g*.80-r)*.7*t;b+=(g*.66-b)*.75*t}
  let Y=r*.299+g*.587+b*.114,dr=r-Y,dg=g-Y,db=b-Y,s=Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db))/(Y+40),f=(s>.42?(.42+(s-.42)*.35)/s:1)*.92;r=Y+dr*f;g=Y+dg*f;b=Y+db*f;
  const t=Y/255,tr=24*(1-t)+246*t,tg=33*(1-t)+230*t,tb=34*(1-t)+192*t,ty=tr*.299+tg*.587+tb*.114,q=NATURAL?(mob?.235:.26):mob?.286:.36;r+=(tr-ty)*q;g+=(tg-ty)*q;b+=(tb-ty)*q;
  let k=(mob?(sl?.86:.92):.95)*(1-Math.max(0,Math.min(1,(Y-128)/127))*(mob?.17:.25));r*=k;g*=k;b*=k;
  // Keep metal highlights legible against foliage without a bright outline or a glow.
  if(NATURAL){const lift=Math.min(17,Math.max(-4,(Y-68)*.131))*(1-b0*.77);r+=lift;g+=lift;b+=lift}
  if(SECOND){
    // Each cached frame retains its own material colours. Reveal midtones on shaded fur,
    // keep bright armour speculars and reserve reflected light for the lowest pixels.
    const mid=Math.min(1,Y/57,Math.max(0,(214-Y)/84)),toe=Math.min(1,b0*b0);
    const key=mid*(mob?13:6)*(1-toe)-toe*Y*.063;
    const chroma=mob?.10:.05,ground=gb*.63;
    d[i]=r+key+dr*chroma+(69-r)*ground;
    d[i+1]=g+key+dg*chroma+(63-g)*ground;
    d[i+2]=b+key*.95+db*chroma+(51-b)*ground;
  }else{d[i]=r+(62-r)*gb;d[i+1]=g+(64-g)*gb;d[i+2]=b+(36-b)*gb}}}return h}
/* the outline: the sheets carry a soft, almost black band round every figure. It becomes a thin line in a deep tone of the colour just inside it */
let EF=null;function*EDGE(d,W,H,h){const n=W*H,w=(W+1)>>1,h2=(H+1)>>1,m=w*h2;if(!EF||EF.length<m*5+n*2)EF=new Float32Array(m*5+n*2);
 /* the work arrays are shared: only plain numbers and the cell itself outlive a pause */
 const box=(I,T,W,H,r)=>{for(let y=0;y<H;y++){let t=0;const o=y*W;for(let x=0;x<r&&x<W;x++)t+=I[o+x];for(let x=0;x<W;x++){if(x+r<W)t+=I[o+x+r];if(x>r)t-=I[o+x-r-1];T[o+x]=t}}
  /* down the columns a row at a time, kinder to the memory */for(let x=0;x<W;x++){let t=0;for(let y=0;y<=r&&y<H;y++)t+=T[y*W+x];I[x]=t}for(let y=1;y<H;y++){const o=y*W,u=y+r<H,v=y>r,U=(y+r)*W,V=(y-r-1)*W;for(let x=0;x<W;x++)I[o+x]=I[o-W+x]+(u?T[U+x]:0)-(v?T[V+x]:0)}};
 const r=Math.max(1,Math.round(h*.015)),e=h>95?2:1,q=1/((2*e+1)*(2*e+1)),A=new Float32Array(n);{const T=EF.subarray(0,n);for(let i=0,k=3;i<n;i++,k+=4)A[i]=d[k]>205?1:0;box(A,T,W,H,e)}yield;
 /* the colour just inside the line, at half size (it is smooth anyway) */
 const S=[0,1,2,3].map(()=>new Float32Array(m)),T=EF.subarray(0,m);for(let y=0;y<H;y++)for(let x=0,i=y*W,k=i*4,o=(y>>1)*w;x<W;x++,i++,k+=4){if(d[k+3]<=205)continue;const b=A[i]*q,Y=d[k]*.3+d[k+1]*.59+d[k+2]*.11,z=(b>.98?1:b*b*.04)*(.15+Y/255),j=o+(x>>1);S[0][j]+=d[k]*z;S[1][j]+=d[k+1]*z;S[2][j]+=d[k+2]*z;S[3][j]+=z}
 for(let c=0;c<4;c++)box(S[c],T,w,h2,r);yield;
 for(let y=0;y<H;y++)for(let x=0,i=y*W,k=i*4,o=(y>>1)*w;x<W;x++,i++,k+=4){const a=d[k+3];if(!a)continue;if(A[i]*q>.995)continue;
  const na=a<=96?0:a>=212?255:(a-96)/116*255;d[k+3]=na;if(!na)continue;const j=o+(x>>1),z=S[3][j];if(z<1e-4)continue;
  const R=S[0][j]/z,G=S[1][j]/z,B=S[2][j]/z,Yc=R*.3+G*.59+B*.11,Y=d[k]*.3+d[k+1]*.59+d[k+2]*.11;if(Y>=.52*Yc)continue;/* already lighter than the line should be: a blade, a petal, fur */
  d[k]=R*.52;d[k+1]=G*.52;d[k+2]=B*.52}}
function crisp(d,W,H,lift,AMT,LIM){const s=new Uint8ClampedArray(d),L=W*4;
  for(let y=1;y<H-1;y++)for(let x=1,i=y*L+4;x<W-1;x++,i+=4){if(s[i+3]<250||s[i-1]<250||s[i+7]<250||s[i-L+3]<250||s[i+L+3]<250)continue;
    const l=s[i]*.3+s[i+1]*.59+s[i+2]*.11,a=(s[i-4]+s[i+4]+s[i-L]+s[i+L])*.3+(s[i-3]+s[i+5]+s[i-L+1]+s[i+L+1])*.59+(s[i-2]+s[i+6]+s[i-L+2]+s[i+L+2])*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[i]=s[i]+e;d[i+1]=s[i+1]+e;d[i+2]=s[i+2]+e}
  if(lift)for(let i=0;i<d.length;i+=4)if(d[i+3]){d[i]+=BASE*(d[i]-d[i]*d[i]/255);d[i+1]+=BASE*(d[i+1]-d[i+1]*d[i+1]/255);d[i+2]+=BASE*(d[i+2]-d[i+2]*d[i+2]/255)}}
/* the figure's own light and shade, a step stronger: every pixel moves away from the mean of the 7x7 round it (see-through pixels do not count), so plates, folds
   and the face stand apart. Limited, and colour is kept. Then the half-clear rim is darkened: the outline reads on light and on dark ground, and no pale fringe is left */
let WB=null;
function shape(d,W,H,amt,lim,rim){const n=W*H,R=3;if(!WB||WB.length<n*3)WB=new Float32Array(n*3);const Y=WB.subarray(0,n),A=WB.subarray(n,2*n),B=WB.subarray(2*n,3*n);
  for(let i=0,k=0;i<n;i++,k+=4){const a=d[k+3]/255;A[i]=a;Y[i]=(d[k]*.3+d[k+1]*.59+d[k+2]*.11)*a}
  const pass=S=>{for(let y=0;y<H;y++){let t=0;const o=y*W;for(let x=0;x<R;x++)t+=S[o+x];for(let x=0;x<W;x++){if(x+R<W)t+=S[o+x+R];if(x>R)t-=S[o+x-R-1];B[o+x]=t}}
    for(let x=0;x<W;x++){let t=0;for(let y=0;y<R;y++)t+=B[y*W+x];for(let y=0;y<H;y++){if(y+R<H)t+=B[(y+R)*W+x];if(y>R)t-=B[(y-R-1)*W+x];S[y*W+x]=t}}};
  pass(Y);pass(A);
  for(let i=0,k=0;i<n;i++,k+=4){const a=d[k+3];if(!a)continue;if(a<235){const q=1-rim*(1-a/255);d[k]*=q;d[k+1]*=q;d[k+2]*=q;continue}
    const l=d[k]*.3+d[k+1]*.59+d[k+2]*.11;let e=(l-Y[i]/A[i])*amt;e=e>lim?lim:e<-lim?-lim:e;const q=l>8?(l+e)/l:1;d[k]*=q;d[k+1]*=q;d[k+2]*=q}}
function* build0(R,im,sy,w,h,z){const n=R.n,W=R.W,H=R.H,c=mk(W*n,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  for(let k=0;k<n;k++){PIC(g,im,z,k*w,sy,w,h,k*W+1+R.fx,1+R.fy,w*z,h*z);if(k%4==3)yield}
  const I=g.getImageData(0,0,W*n,H),d=I.data,s=new Uint8ClampedArray(d),L=W*n*4;yield;
  for(let y=1;y<H-1;y++){if(!(y&15))yield;for(let x=1,i=y*L+4;x<W*n-1;x++,i+=4){if(s[i+3]<250||s[i-1]<250||s[i+7]<250||s[i-L+3]<250||s[i+L+3]<250)continue;
    const l=s[i]*.3+s[i+1]*.59+s[i+2]*.11,a=(s[i-4]+s[i+4]+s[i-L]+s[i+L])*.3+(s[i-3]+s[i+5]+s[i-L+1]+s[i+L+1])*.59+(s[i-2]+s[i+6]+s[i-L+2]+s[i+L+2])*.11;
    let e=(l-a/4)*AMT;e=e>LIM?LIM:e<-LIM?-LIM:e;d[i]=s[i]+e;d[i+1]=s[i+1]+e;d[i+2]=s[i+2]+e}}
  if(R.lift){yield;for(let i=0;i<d.length;i++)if((i&3)!=3&&d[i|3])d[i]+=BASE*(d[i]-d[i]*d[i]/255)}/* what drawing the cell over itself with 'screen' at BASE does */
  g.putImageData(I,0,0);yield;
  /* a plain canvas, so the browser can keep it on the graphics card */
  const o=mk(W*n,H);o.getContext('2d').drawImage(c,0,0);c.width=0;R.c=o}
/* b697: the finishing of a row reads its pixels back, and any such reading makes the page stop until the graphics card is through with everything it was given
   before. That was 8 to 16 stops for each new motion and direction, so walking off or turning gave a string of small hitches. A worker does it now, from the
   same shrunk cells with the same functions: the page only shrinks the row, hands it over and draws the finished one. Without a worker (old browser, an error) the rows are
   made as before. ?figwork=0 = the way before, for a comparison */
const FCPU=!/[?&]figcpu=0\b/.test(location.search);let WR=null,WON=F.P2&&!/[?&]figwork=0\b/.test(location.search)&&!!window.Worker&&!!window.OffscreenCanvas&&!!window.createImageBitmap,SENT=new Map(),wid=0,fails=0;
function wrow(e){const{id,b,n,W,H,lift,fl,hd,rel,hs,place,mark}=e.data,pads=[];try{let A=b;/* b758: pixels, or from a graphics card the picture itself */if(!b.data){const g=new OffscreenCanvas(W*n,H).getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);b.close();A=g.getImageData(0,0,W*n,H)}
  const L=W*4,I=new ImageData(W,H),d=I.data;
  for(let k=0;k<n;k++){for(let y=0;y<H;y++)d.set(A.data.subarray((y*n+k)*L,(y*n+k+1)*L),y*L);
    crisp(d,W,H,lift,hd[0],hd[1]);if(hd.length>2)shape(d,W,H,hd[2],hd[3],hd[4]);if(rel)figure(d,W,H,fl);if(hs!=null)for(const z of EDGE(d,W,H,HARM(d,W,H,hs)));if(place)pads[k]=reflectFrame(d,W,H,fl,place);
    for(let y=0;y<H;y++)A.data.set(d.subarray(y*L,(y+1)*L),(y*n+k)*L)}
  if(mark){const S=new OffscreenCanvas(W*n,H);S.getContext('2d').putImageData(A,0,0);const M=marked((w,h)=>new OffscreenCanvas(w,h),S,n,W,H,pads,place,mark[0],mark[1],mark[2]),r=M.c.transferToImageBitmap();postMessage({id,r,pads,box:M.box},[r]);return}
  createImageBitmap(A).then(r=>postMessage({id,r,pads},[r]),x=>postMessage({id,bad:String(x)}))}catch(x){postMessage({id,bad:String(x)})}}
function woff(){WON=false;if(WR){WR.terminate();WR=null}for(const R of SENT.values())if(ROWS.get(R.k)===R&&!R.c){R.it=build(...R.src);Q.push(R)}SENT.clear()}
function worker(){if(WR)return WR;const f=window.RELIEF&&RELIEF.figure;try{const u=URL.createObjectURL(new Blob([(BAKE?'self.window=self;self.G12=1;self.HRM=1;self.document={createElement:()=>new OffscreenCanvas(1,1)};importScripts('+JSON.stringify(document.querySelector('script[src*="n12fig.js"]').src)+');const N12=self.N12;'+soleMarks+marked:''),"'use strict';const SECOND="+SECOND+',NATURAL='+NATURAL+',BASE='+BASE+';let WB=null,FB=null,EF=null;'+crisp+shape+HARM+EDGE+reflectFrame+(f?'const figure='+f+';':'')+'onmessage='+wrow],{type:'text/javascript'}));WR=new Worker(u);URL.revokeObjectURL(u)}catch(x){woff();return null}
  WR.onerror=woff;WR.onmessage=e=>{const{id,r,bad}=e.data,R=SENT.get(id);if(R&&e.data.pads)R.pads=e.data.pads;if(R&&e.data.box)R.box=e.data.box;if(bad){woff();return}SENT.delete(id);if(!R||ROWS.get(R.k)!==R){r.close();return}const o=mk(r.width,r.height);o.getContext('2d').drawImage(r,0,0);r.close();R.c=o;done(R)};return WR}
/* hand one row over; false = it has to be made here */
function send(R){const[,im,sy,w,h,z]=R.src,k=worker();if(!k)return false;const id=++wid;SENT.set(id,R);
  /* shrunk here, as before. b758: on a canvas in ordinary memory (as build() does). On the graphics card the copy for the worker had to be read back from it, and a phone stood still
     0.08 to 0.1 s for each new motion and direction the first time a monster came into view. ?figcpu=0 = the way before */
  const cpu=FCPU&&!(im instanceof HTMLCanvasElement)/* a hero's strip lives on the card already */,o=cpu&&im instanceof HTMLImageElement?im.bm:1;
  if(o!==1&&!(z>=.25&&o&&(z>=.5?o.b:o.s))){/* b760: its sheet is not unpacked: unpacking it here took 0.1 s on a phone. Only this row is unpacked, beside the game */
    fetch(im.src).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b,0,sy,w*R.n,h)).then(b=>{hand(R,id,k,b,1);b.close()},()=>hand(R,id,k,null,1));return true}
  hand(R,id,k,null,cpu);return true}
function hand(R,id,k,row,cpu){if(!SENT.has(id)||WR!==k)return;const[,im,sy,w,h,z]=R.src;
  const c=mk(R.W*R.n,R.H),g=c.getContext('2d',cpu?{willReadFrequently:true}:undefined);g.imageSmoothingQuality='high';for(let i=0;i<R.n;i++)if(row)g.drawImage(row,i*w,0,w,h,i*R.W+1+R.fx,1+R.fy,w*z,h*z);else PIC(g,im,z,i*w,sy,w,h,i*R.W+1+R.fx,1+R.fy,w*z,h*z);
  (cpu?Promise.resolve(g.getImageData(0,0,c.width,c.height)):createImageBitmap(c)).then(b=>{c.width=0;if(!SENT.has(id)||WR!==k){b.close&&b.close();return}const p=!im.hd&&z<.95?HARD:HDM;
    k.postMessage({id,b,n:R.n,W:R.W,H:R.H,lift:R.lift,fl:R.fl,hd:F.hard?p:[AMT,LIM],rel:!!(window.RELIEF&&RELIEF.figure),place:R.place,mark:R.mark,hs:HRM?srcOf(im):null},[b.data?b.data.buffer:b])}).catch(()=>{/* asked for again if it is still drawn */
    if(!SENT.delete(id))return;if(ROWS.get(R.k)===R)drop(R.k,R);if(++fails>5)woff()})}
function done(R){R.it=R.src=null;if(R.mark&&!R.box){/* made here, without the worker */const M=marked(mk,R.c,R.n,R.W,R.H,R.pads,R.place,...R.mark);R.c.width=0;R.c=M.c;R.box=M.box}[R.CW,R.CH,R.ox,R.oy]=R.box||[R.W,R.H,0,0];PREV.set(R.pk,R);R.b=R.c.width*R.c.height*4;bytes+=R.b;
  if(bytes>CAP)for(const[k,o]of ROWS){if(bytes<=CAP*.8)break;if(o.c&&tick-o.used>120)drop(k,o)}}
function drop(k,R){ROWS.delete(k);if(PREV.get(R.pk)===R)PREV.delete(R.pk);if(R.c){bytes-=R.b;R.c.width=0;R.c=null}if(R.sil){R.sil.width=0;R.sil=null}if(R.strips){for(const S of R.strips.values())if(S.c)S.c.width=0;R.strips=null}R.it=null}
/* called once a frame */
F.tick=ms=>{tick++;if(BAKE)bakeTick();if(!Q.length)return;const t0=performance.now();while(Q.length){const R=Q[0];if(!R.it||tick-R.used>90){if(R.it)drop(R.k,R);Q.shift();continue}
    if(WON){if(SENT.size>1)break;Q.shift();R.it=null;if(!send(R)){R.it=build(...R.src);Q.unshift(R)}continue}
    if(R.it.next().done){Q.shift();done(R)}
    if(performance.now()-t0>ms)break}};
/* a cropped hero strip (im.box, sprite/hero-sprites.js): its place in the whole cell. fx,fy = the part of a screen pixel left over, kept inside the row, so
   the pixels and their places on screen are those of the whole cell */
function row(im,sy,w,h,z,lift,fl,place,soil=-1,dw=1,dh=1){/* fl: drawn mirrored. Its light is put in the other way round, so on the screen it always comes from the upper left */const Z=Math.round(z*1000)/1000,pk=idOf(im)+'|'+sy+(lift?'L':'')+(fl?'M':''),k=pk+'|'+Z+(place?'@'+place.id:'')+(soil<0?'':'#'+soil);let R=ROWS.get(k);if(R){R.used=tick;if(tick-R.lru>60){R.lru=tick;ROWS.delete(k);ROWS.set(k,R)}return R}
  const iw=im.naturalWidth||im.width,n=Math.max(1,Math.round(iw/w)),B=im.box,bx=B?B.ox*Z:0,by=B?B.oy*Z:0,ix=Math.floor(bx),iy=Math.floor(by),fx=bx-ix,fy=by-iy;R={k,pk,n,Z,lift,fl,place,pads:[],ix,iy,fx,fy,W:Math.ceil(w*Z+fx)+2,H:Math.ceil(h*Z+fy)+2,c:null,used:tick,lru:tick,b:0,mark:null,box:null};if(soil>=0)R.mark=[soil,R.W/dw,R.H/dh];R.src=[R,im,sy,w,h,Z];R.it=build(...R.src);ROWS.set(k,R);Q.push(R);return R}
/* draw frame (sx,sy,w,h) of im into dx,dy,dw,dh; k0 = screen pixels per world pixel, cx,cy = the camera in screen pixels, la = the lift against dark ground
   (index.html liftDraw), lift = this figure has one. true = drawn; false = not ready or not for this canvas, so the caller draws it the old way */
F.draw=(ctx,im,sx,sy,w,h,dx,dy,dw,dh,k0,cx,cy,la,lift,place=null,contact=false)=>{if(!F.clear||ctx.canvas.id!=='cv')return false;const z=k0*dw/w;if(!(z>.05&&z<=1.6))return false;const T=ctx.getTransform();
  const ground=place?.base?place:null;if(ground)place=ground.base;
  const lit=place?.profile?place:null;if(lit)place=lit.profile;
  const fl=!!(window.RELIEF&&RELIEF.figure)&&T.a<0;const soil=BAKE&&contact===2&&place&&ground?MARK[ground.soil]??1:-1;let R=row(im,sy,w,h,z,lift,fl,place,soil,dw,dh),old=false;if(!R.c){R=F.P2&&PREV.get(R.pk);if(!R||!R.c||Math.abs(R.Z/z-1)>.3)return false;R.used=tick;old=true}if(lift)la-=BASE;const col=Math.round(sx/w),pw=w*R.Z,ph=h*R.Z,sm=ctx.imageSmoothingEnabled;ctx.save();
  if(place&&contact&&!old&&!R.mark){const S=BAKE&&R.pads[col]?.length?strip(R,'u',dw,dh,(g,k)=>soleMarks(g,R,k,0,0,dw,dh,place)):null;if(S)putStrip(ctx,S,col,dx,dy);else soleMarks(ctx,R,col,dx,dy,dw,dh,place)}
  const aligned=sharper&&Math.abs(T.b*dw)<.24&&Math.abs(T.c*dh)<.24&&Math.abs((Math.abs(T.a)-k0)*dw)<.43&&Math.abs((T.d-k0)*dh)<.55;
  if(!old&&(aligned||Math.abs(T.b)<1e-4&&Math.abs(T.c)<1e-4&&Math.abs(Math.abs(T.a)-k0)<k0*.004&&Math.abs(T.d-k0)<k0*.012)){/* standing straight: whole pixels, no smoothing. The camera is rounded once for all */
    const B=im.box,q=dw/w,f=T.a<0?-1:1,DX=B?dx-B.ox*q:dx,DW=B?B.s*q:dw,DY=B?dy-B.oy*dh/h:dy,x0=f<0?T.e-(DX+DW)*k0:T.e+DX*k0,y0=T.f+(DY+dh)*k0-dh*k0,x=Math.round(x0+cx)-Math.round(cx),y=Math.round(y0+cy)-Math.round(cy);
    ctx.setTransform(f,0,0,1,f<0?x+Math.round(B?B.s*R.Z:pw)+1-R.ix:x-1+R.ix,y-1+R.iy);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(R.c,col*R.CW,0,R.CW,R.CH,-R.ox,-R.oy,R.CW,R.CH);if(lit)N12.glint(ctx,R,col,lit,fl,-R.ox,-R.oy,R.CW,R.CH);if(la>.01){ctx.globalCompositeOperation='screen';ctx.globalAlpha*=la;ctx.drawImage(R.c,col*R.CW,0,R.CW,R.CH,-R.ox,-R.oy,R.CW,R.CH)}}
  else{/* leaning, hopping or squashed: the same cell through the pose, still about 1:1 */
    const px=dw/pw,py=dh/ph,x=dx-px*(1+R.fx),y=dy-py*(1+R.fy);ctx.imageSmoothingQuality='low';
    ctx.drawImage(R.c,col*R.CW,0,R.CW,R.CH,x-R.ox*px,y-R.oy*py,R.CW*px,R.CH*py);if(lit)N12.glint(ctx,R,col,lit,fl,x-R.ox*px,y-R.oy*py,R.CW*px,R.CH*py);if(la>.01){ctx.globalCompositeOperation='screen';ctx.globalAlpha*=la;ctx.drawImage(R.c,col*R.CW,0,R.CW,R.CH,x-R.ox*px,y-R.oy*py,R.CW*px,R.CH*py)}}
  ctx.imageSmoothingEnabled=sm;ctx.restore();if(ground&&contact&&!old&&!R.mark&&R.pads[col]?.length){const soil=ground.soil,grass=soil===0;
    /* on grass the blades follow the light of the place, so they are a strip of their own */
    const A=BAKE?strip(R,'o'+soil,dw,dh,(g,k)=>N12.soles(g,R,k,0,0,dw,dh,ground,place,grass?1:3)):null,B=BAKE&&grass?strip(R,'g',dw,dh,(g,k)=>N12.soles(g,R,k,0,0,dw,dh,ground,place,2)):null;
    if(A&&(B||!grass)){putStrip(ctx,A,col,dx,dy);if(B){const a=ctx.globalAlpha;ctx.globalAlpha=a*(.52+.23*ground.light);putStrip(ctx,B,col,dx,dy);ctx.globalAlpha=a}}
    else N12.soles(ctx,R,col,dx,dy,dw,dh,ground,place)}
  return true};
/* figbake: the three laid shadows of a figure as one picture, for the common case that no fire turns them (then their slant is always the same). The three
   differ only in slant and length, so they are drawn once into the space of the longest one */
const LY=.095,LR=[.26,.53,.26];
function laid(S,flip,fx,fy,sx,sy){const key=flip?'m':'p';let C=S[key];if(C?.gone){if(tick-C.used<30)return null;C=null}if(C)C.used=tick;if(C&&Math.abs(C.fx-fx)<.004&&Math.abs(C.fy-fy)<.004)return C.c?C:null;
 const no=C?C.no+1:0;if(no>3)return null;
 if(C){unlay(C)}
 C=S[key]={fx,fy,no,c:null,used:tick};C.make=()=>{const f=flip?-1:1,n=Math.round(S.c.width/S.W),W=S.W,H=S.H,ox=-fx*W,oy=-fy*H,rw=S.rw/* world width of a cell pixel over its height */;
   const K=[-LY,0,LY].map(q=>{const r=(sy+q)/(sy+LY);return[r,f*(-sx+.23*q+sx*r)*rw]});let l=0,R=0;for(const[,k]of K)for(const Y of[-oy,H-oy]){l=Math.min(l,k*Y);R=Math.max(R,k*Y)}
   C.l=Math.ceil(-l)+1;C.W=W+C.l+Math.ceil(R)+1;const c=mk(C.W*n,H),g=c.getContext('2d');g.globalCompositeOperation='lighter';g.imageSmoothingQuality='low';
   for(let i=0;i<n;i++)K.forEach(([r,k],j)=>{g.save();g.beginPath();g.rect(i*C.W,0,C.W,H);g.clip();g.globalAlpha=LR[j]/1.05;g.transform(1,0,k,r,i*C.W+C.l+ox,oy);g.drawImage(S.c,i*W,0,W,H,-ox,-oy,W,H);g.restore()});
   C.c=c;C.b=c.width*c.height*4;laidB+=C.b;LKEPT.add(C);if(laidB>8e6)for(const o of[...LKEPT].sort((a,b)=>a.used-b.used)){if(laidB<=6e6||tick-o.used<60)break;unlay(o)}};LAID.push(C);return null}
/* the shadow: the frame's outline in one dark colour, kept small. LOOK.lie: how far it falls to the right and down for one unit of height.
   zone: [colour, strength]. LOOK.fire: how much a fire turns the shadow by day and by night, and the most strength it gives at night */
F.LOOK={day:.245,night:.0875,lie:[.52,.21],fire:[.25,1,.24],
  zone:{under:['13,12,27',.94],'':window.HRM?['18,24,16',.92]:['14,12,26',1],sol:['14,12,26',1],orc:['26,18,14',1],spider:['8,9,14',.35],desert:['78,50,28',1.55],snow:['58,80,116',1.55]/* lighter colours need more to look as strong */,fire:['8,3,3',0]/* lit from below by lava: no direction */},
  glow:[.3,.7],sum:[.3,.42]};
// Apply the distance falloff to the tiny cached silhouettes, not to the scene.
function shadowInk(g,rgb,h){
 if(!SECOND)return 'rgb('+rgb+')';
 const ink=g.createLinearGradient(0,0,0,h);
 ink.addColorStop(0,'rgba('+rgb+',.14)');ink.addColorStop(.5,'rgba('+rgb+',.64)');
 ink.addColorStop(.84,'rgb('+rgb+')');return ink
}
const SIL=new Map();let silB=0;
function sil(im,sx,sy,w,h,rgb){const k=idOf(im)+'|'+sy+'|'+rgb;let S=SIL.get(k);if(!S){const n=Math.max(1,Math.round((im.naturalWidth||im.width)/w)),q=Math.min(1,64/(im.box?im.box.s:h)),W=Math.ceil(w*q),H=Math.ceil(h*q);S={c:mk(W*n,H),W,H,ok:[],used:0};SIL.set(k,S);silB+=W*n*H*4;
    if(silB>8e6)for(const[a,o]of SIL){if(silB<=6e6)break;if(tick-o.used>120&&o!==S){silB-=o.c.width*o.c.height*4;o.c.width=0;for(const q of[o.p,o.m])if(q)unlay(q);SIL.delete(a)}}}
  S.used=tick;const c=Math.round(sx/w);if(F.P2&&!S.all){/* b583: all frames of the row at once. One at a time meant leaving the half-drawn screen for each new frame of each monster of a crowd */S.all=1;const n=Math.round(S.c.width/S.W),g=S.c.getContext('2d');g.imageSmoothingQuality='high';
    for(let q=0;q<n;q++){S.ok[q]=1;g.save();g.beginPath();g.rect(q*S.W,0,S.W,S.H);g.clip();PIC(g,im,S.H/h,q*w,sy,w,h,q*S.W,0,S.W,S.H,1);g.restore()}g.globalCompositeOperation='source-in';g.fillStyle=shadowInk(g,rgb,S.H);g.fillRect(0,0,S.c.width,S.H)}
  if(!S.ok[c]){S.ok[c]=1;const g=S.c.getContext('2d');g.save();g.beginPath();g.rect(c*S.W,0,S.W,S.H);g.clip();g.imageSmoothingQuality='high';PIC(g,im,S.H/h,sx,sy,w,h,c*S.W,0,S.W,S.H,1);g.globalCompositeOperation='source-in';g.fillStyle=shadowInk(g,rgb,S.H);g.fillRect(c*S.W,0,S.W,S.H);g.restore()}S.i=c;return S}
/* the campfires and lamps on the last frame, in world pixels at the foot of each: [x,y,reach] */
let FIRES=[];const fires=(L,n,cx,cy)=>{FIRES.length=0;for(let i=0;i<n;i++){const l=L[i];if(l[2]>=80&&l[3].startsWith('255,'))FIRES.push([l[0]+cx,l[1]+cy+(l[2]>=150?14:36),l[2]*1.15])}};
F.fires=(L,n,cx,cy)=>{if(F.shade)fires(L,n,cx,cy)};
/* one state per figure (o), so colour, strength and direction never jump: a new region fades out and in again, a turn swings round */
const ST=new WeakMap();
/* called with the origin on the ground under the figure, which stands at x,y (world pixels). a: 0..1 strength, nk: how much night it is, zone: region key, dt: seconds */
F.cast=(ctx,im,sx,sy,w,h,dx,dy,dw,dh,flip,a,nk,o,x,y,zone,dt,sun=.5)=>{if(!F.shade||!(a>.02)||ctx.canvas.id!=='cv')return;const L=F.LOOK;nk=Math.min(1,nk);
  let s=ST.get(o);const first=!s||tick-s.t>30;if(!s)ST.set(o,s={});if(first){s.z=zone;s.k=1}
  if(s.t!==tick){const e=first?1:Math.min(1,dt*7);if(s.z!==zone){s.k-=dt*5;if(s.k<=0){s.k=0;s.z=zone}}else if(s.k<1)s.k=Math.min(1,s.k+dt*5);
    /* the light that reaches the figure best */let g=0,ux=0,uy=0;for(const f of FIRES){const X=x-f[0],Y=(y-f[1])*2,d=Math.hypot(X,Y),q=(1-d/(f[2]*1.5))*Math.min(1,d/18);if(q>g){g=q;ux=X/d;uy=Y/d}}
    g=Math.min(1,g*1.6);const W=g*(L.fire[0]+(L.fire[1]-L.fire[0])*nk),len=Math.hypot(L.lie[0],L.lie[1]*2);let lx=L.lie[0]*(1-W)+ux*len*W,ly=L.lie[1]*(1-W)+uy*len*.5*W;/* the same length whichever way it falls */const q=len/Math.max(.05,Math.hypot(lx,ly*2));lx*=q;ly*=q;if(Math.abs(ly)<.07)ly=ly<0?-.07:.07;
    const base=L.day+(L.night-L.day)*nk,al=base+Math.max(0,L.fire[2]-base)*W*nk;if(first){s.x=lx;s.y=ly;s.a=al}else{s.x+=(lx-s.x)*e;s.y+=(ly-s.y)*e;s.a+=(al-s.a)*e}s.t=tick}
  const Z=L.zone[s.z]||L.zone[''],A=a*s.a*(nine&&zone==='fire'?.52:Z[1])*s.k*(nine?1.72+.64*sun:eight?1.56:six?1.31:1);if(A<.008)return;const S=sil(im,sx,sy,w,h,Z[0]);if(preparedWalk?.delete(S))walkQ.stats.used++;if(early116.delete(S))native116.stats.hit++;ctx.save();ctx.globalAlpha*=A;
  const length=nine?(zone==='under'?.68:1.12+.22*sun):six?(zone==='under'?.58:1.13):1;
  if(six){
    ctx.imageSmoothingQuality='low';
    const weight=ctx.globalAlpha;
    if(BAKE&&S.all&&Math.abs(s.x-L.lie[0])<.004&&Math.abs(s.y-L.lie[1])<.004){S.rw=(dh/S.H)/(dw/S.W);const C=laid(S,flip,dx/dw,dy/dh,L.lie[0],L.lie[1]);
      if(C){const q=dw/S.W;ctx.globalAlpha=Math.min(1,1.03*(1-(1-.26*weight)**2*(1-.53*weight)));ctx.transform(flip?-1:1,0,-s.x*length,-(s.y+LY)*length,0,0);ctx.drawImage(C.c,S.i*C.W,0,C.W,S.H,dx-C.l*q,dy,C.W*q,dh);ctx.restore();return}}
    for(const scatter of [-.095,0,.095]){
      ctx.save();ctx.globalAlpha=weight*(scatter?.26:.53);
      ctx.transform(flip?-1:1,0,-s.x*length+scatter*.23,-(s.y+scatter)*length,0,0);
      ctx.drawImage(S.c,S.i*S.W,0,S.W,S.H,dx,dy,dw,dh);ctx.restore()
    }
    ctx.restore();return
  }
  ctx.transform(flip?-1:1,0,-s.x*length,-s.y*length,0,0);ctx.imageSmoothingQuality='low';ctx.drawImage(S.c,S.i*S.W,0,S.W,S.H,dx,dy,dw,dh);ctx.restore()};
/* L: [x,y,radius,'r,g,b',strength]; the first n of them belong to things standing in the world */
const OWN={'140,200,225':1,'110,255,70':1};/* the grave-light of the dead, poison */
F.dim=(L,n,nk)=>{nk=Math.min(1,Math.max(0,nk));const G=F.LOOK.glow,S=F.LOOK.sum,g=G[0]+(G[1]-G[0])*nk,cap=S[0]+(S[1]-S[0])*nk;n=Math.min(n,L.length);
  for(let i=0;i<n;i++)if(!OWN[L[i][3]])L[i][4]*=g;
  for(let i=0;i<n;i++){const a=L[i];if(OWN[a[3]])continue;let s=a[4];for(let j=0;j<n;j++)if(j!=i){const b=L[j],d=Math.hypot(a[0]-b[0],(a[1]-b[1]))/b[2];if(d<1&&!OWN[b[3]])s+=b[4]*(1-d)*(1-d)}a[5]=s>cap?cap/s:1}
  for(let i=0;i<n;i++)if(L[i][5]<1)L[i][4]*=L[i][5]};
const native116=(function frameQueue(env){
 const seen=new Set(),q=new Map(),stats={made:0,hit:0,dropped:0,max:0,bytes:0,reasons:{},events:[]};
 let pending=false;
 function run(){
  pending=false;
  for(const [type,item] of q){
   q.delete(type);
   const wait=env.now()-item.start,why=!item.ok()?'stale':wait>135?'expired':item.bytes+env.bytes()>8e6||item.bytes+stats.bytes>1048576?'memory':'';
   if(why){stats.dropped++;stats.reasons[why]=(stats.reasons[why]||0)+1;stats.events.push([type,wait,why]);continue}
   const t=env.now();item.make();const elapsed=env.now()-t;
   stats.made++;stats.bytes+=item.bytes;stats.events.push([type,wait,elapsed]);stats.max=Math.max(stats.max,elapsed);
   if(stats.max>6){stats.dropped+=q.size;stats.reasons.slow=q.size;q.clear()}
   break
  }
  if(q.size){pending=true;env.frame(run)}
 }
 return {stats,seen,offer(type,item){
   if(stats.max>6||seen.has(type)||seen.size>=3)return;
   seen.add(type);q.set(type,{...item,start:env.now()});
   if(!pending){pending=true;env.after(run)}
 }}
})({now:()=>performance.now(),after:f=>setTimeout(f,0),frame:f=>requestAnimationFrame(()=>setTimeout(f,0)),bytes:()=>silB});const early116=new WeakSet();F.sight48=native116.stats;F.sightOffer=(m,A,zone)=>{if(!F.P2||!F.shade||!window.setTimeout||native116.seen.has(m.type)||m.dead||!m.act)return;const src=window.MOBART?.sightSource?.(m.type);if(!src)return;const {im,cell:[n,w,h]}=src,row=A.sy/A.h;if(!Number.isInteger(row)||row<0||row>4||im.naturalWidth!==n*w||im.naturalHeight!==5*h)return;const tag=im.src,sy=h*row,rgb=(F.LOOK.zone[zone(m.x,m.y)]||F.LOOK.zone[''])[0],k=idOf(im)+'|'+sy+'|'+rgb,r=Math.min(1,64/h);if(SIL.has(k))return;native116.offer(m.type,{bytes:Math.ceil(w*r)*n*Math.ceil(h*r)*4,ok:()=>!m.dead&&m.act&&F.shade&&F.P2&&F.sightVisible(m)&&!SIL.has(k)&&im.src===tag&&window.MOBART?.sightSource?.(m.type)?.im===im,make:()=>early116.add(sil(im,0,sy,w,h,rgb))})};let walkQ,preparedWalk;F.walkAfterDeath=()=>{if(walkQ)return;preparedWalk=new WeakSet();walkQ=(function pending(env){
 const rows=new Map(),stats={made:0,used:0,skipped:0,bytes:0};
 let mark=null,scheduled=false;
 function schedule(){
  if(!scheduled&&rows.size){
   scheduled=true;env.frame(()=>env.post(next))
  }
 }
 function next(){
  scheduled=false;
  for(const [key,r] of rows){
   rows.delete(key);
   if(env.now()-mark>520||!r.valid()||env.bytes()+r.bytes>8e6||stats.bytes+r.bytes>524288){stats.skipped++;continue}
   const t=env.now();r.make();stats.made++;stats.bytes+=r.bytes;
   if(env.now()-t>4){stats.skipped+=rows.size;rows.clear()}
   break
  }
  schedule()
 }
 const seen=new Set();
 return {stats,start(){if(mark===null)mark=env.now()},needed:key=>mark!==null&&seen.size<3&&!seen.has(key)&&env.now()-mark<=520,offer(key,r){
  if(mark===null||env.now()-mark>520||seen.has(key)||seen.size>=3)return;
  seen.add(key);rows.set(key,r);
  if(!scheduled){scheduled=true;env.frame(()=>env.frame(()=>{scheduled=false;schedule()}))}
 }}
})({now:()=>performance.now(),bytes:()=>silB,frame:f=>requestAnimationFrame(f),post:f=>setTimeout(f,0)});F.walkStats=walkQ.stats;walkQ.start()};F.walkTry=(m,A,zone,valid)=>{if(!walkQ||!F.P2||!F.shade||m.dead||A.an==='walk'||!m.aggro||!walkQ.needed(m.type))return;const a=window.MOBART?.walkSource?.(m.type);if(!a)return;const {im,cell:[n,w,h]}=a,r=A.sy/A.h;if(im.naturalWidth!==n*w||im.naturalHeight!==5*h||!Number.isInteger(r)||r<0||r>=5)return;const rgb=(F.LOOK.zone[zone(m.x,m.y)]||F.LOOK.zone[''])[0],sy=r*h,k=idOf(im)+'|'+sy+'|'+rgb,q=Math.min(1,64/h);if(SIL.has(k))return;walkQ.offer(m.type,{bytes:Math.ceil(w*q)*n*Math.ceil(h*q)*4,valid:()=>F.shade&&F.P2&&!m.dead&&m.aggro&&valid(m)&&!SIL.has(k)&&window.MOBART?.walkSource?.(m.type)?.im===im,make:()=>preparedWalk.add(sil(im,0,sy,w,h,rgb))})};F.info=()=>({rows:ROWS.size,wait:Q.length,mb:+(bytes/1e6).toFixed(1),sil:+(silB/1e6).toFixed(1),laid:+(laidB/1e6).toFixed(1)});
})();
