/* 손맛 온라인 · 기존 그림에 입체감 (RELIEF). A trial, off for everyone: read only with ?relief= in the address. No new art, art/ is never changed.
   Subjects: the male knight, the plain orc and the rocks of the orc field (approved 2026-12-23, 94 points), then the other heroes, one group at a time. Letters can be mixed (?relief=sm):
   s) shadow : the figure's directional shadow is dense at the feet and thins out toward the head, and each foot gets its own contact shadow
      taken from the drawn foot itself (the approved round spot sits between the feet, so the shoes looked lifted). Rocks throw a shadow in their
      own shape and get a contact line, painted into the ground once: no cost per frame.
   m) shade  : light from the upper left and a darker lower body, plus a little more depth per material (metal, skin, cloth and leather, stone).
      Brightness only, so hue stays. Worked out once per row of the sheet inside FIGS (world/figclear.js), so a frame is still one plain copy.
   n) normal : a normal map estimated from the picture (roundness from the outline, folds from the painted light and dark), lit once from the same
      side as the painting. Same place and same cost as m.
   f) final  : the second round (review 2026-12-23, 92 points), used as ?relief=smnf: a lighter and shorter thrown shadow that thins out faster, a weaker round
      spot so the thrown and the contact shadow read apart, calmer shoulder armour, orc skin a little darker and softer, matt leather, rocks that run into
      the ground, and at night only the lit edges, metal and muscles come forward (R.night) while the picture as a whole stays as dark.
   Hooks: FIGS.cast and FIGS build, the ground painter (rock shadow) and drawObj (rock picture). */
(function(){'use strict';
const v=(/[?&]relief=([a-z]*)/.exec(location.search)||[])[1]||'';if(!v)return;
const R=window.RELIEF={};R.set=q=>{R.key=q;for(const c of'smnf')R[c]=q.includes(c)};R.set(v);/* set: switch while playing (the test page) */
R.LOOK={cast:{day:.62,night:.3,head:.3,len:1.18},/* strength at the feet; head: the share left at the top; len: a little longer than the plain one */
  foot:{day:.8,night:.6,part:.12,dx:1.7,dy:1.5},/* the lowest part of the figure, moved this far to the lower right */
  shade:{top:.07,low:.17,side:.1,metal:.5,skin:.32,cloth:.26,stone:.4,face:.12,fabric:.16,leather:.2,gold:.36,straw:.2,hat:.09,fur:.17,hide:.12,bone:.34,vine:.42,shell:.4,joint:.1,belly:.12,sting:.3,scale:.3,frill:.2,rust:.36,wrap:.24,dry:.2,bow:.34,plate:.36,glow:0,lim:24},
  normal:{round:3,fold:3.4,mixFold:1.2,metal:1.2,skin:1,cloth:.8,stone:1.1,face:.4,fabric:.5,leather:.55,gold:1,straw:.5,hat:.7,fur:.4,hide:.5,bone:.7,vine:.75,shell:.95,joint:.3,belly:.35,sting:.7,scale:.8,frill:.45,rust:.8,wrap:.62,dry:.5,bow:.7,plate:.75,glow:0,lo:.68,hi:1.24},
  stone:{rgb:'20,14,10',cast:.62,lie:[.72,.24],contact:.8},
  /* what f changes */
  F:{cast:{day:.54,night:.26,head:.16,len:1},spot:[.5,.85],/* the round spot by day and by night */spots:{goblin:[.75,.62],boar:[.75,.62],scorp:[.95,.62],lizard:[.95,1],mummy:[.9,1],bandit:[.95,1],sworm:[.9,.9],orca:[.95,1],orcw:[.95,1],orcs:[.95,1]},plain:{kscorp:1},/* plain: a wide body on thin legs keeps the whole round shadow, or it seems to hover */tips:{kscorp:[1,.3]},/* thin legs: every leg end gets its own small contact shadow, this strong, up to this share of the height above the lowest foot (the far legs stand higher in the picture) */lamp:{kscorp:.022,orcs:.02},keep:{orcs:1}/* its fire keeps the plain night layer */,/* a burning part goes by its surroundings (this share of the height): its pale core counts as light too, stray specks do not *//* small bodies: their own feet are only a few pixels, so more of the round contact shadow stays */foot:{day:.8,night:.8},stone:{cast:.54,lie:[.61,.2]},
    armor:.08,/* the brightest metal between neck and waist, this much lower */skin:.975,skinHi:.72,leather:.6,/* the share of the added light kept on skin and leather */
    root:.16,/* how much darker the foot of a rock is */edge:1.5,metal:.75,muscle:.7,dim:.78,
    face:[.95,1.04],/* a face keeps its painting: at most this much darker or lighter */gain:{kf:1.03,mage:1.032},even:{elf_m:1,elf_f:1,goblin:1,boar:1,scorp:1,lizard:1,mummy:1,bandit:1,sworm:1,kscorp:1,orca:1,orcw:1,orcs:1},/* gain: evens out the mean brightness of the whole figure. even: the same frame by frame, so every frame keeps the brightness it was drawn with and moving adds no flicker (faces and light sources are left alone) */
    still:{orc:'die'},/* an approved figure whose light may only be steadied: in this motion every frame gets the brightness its first frame has against the drawing; the first frame and all other motions stay as approved */
    low:{elf_m:.55,elf_f:.55,mage:.55,goblin:.7,boar:.75,scorp:.7,lizard:.5,mummy:.6,bandit:.45,sworm:.5,kscorp:.6,orca:.4,orcw:.5,orcs:.45},ndim:{elf_m:.95,elf_f:.95,mage:.92,goblin:.9,boar:.78,scorp:.8,lizard:.9,mummy:.84,bandit:.95,sworm:.92,kscorp:.86,orca:.9,orcw:.9,orcs:.92},/* figures in dark leather and robes: less darkening toward the feet, and more of the night lift kept, or their legs sink into dark ground */fabric:.75,
    mat:{elf_m:{fabric:.34,leather:.28},elf_f:{fabric:.24,leather:.36},goblin:{straw:.46,metal:.8},kscorp:{gold:.34,shell:.42},orca:{fabric:.26,leather:.3},orcw:{metal:.33,fabric:.26,leather:.28},orcs:{straw:.3,bone:.2,leather:.24,skin:.28}},/* a kind's own strength where it differs from the shared one: the elf's cloak folds, the elf woman's leather edges,
      the goblin's deep-layered straw cape and its sickle (reviews 2026-12-23) */
    hat:{goblin:.24},/* a woven hat: the top of the figure, this share of its height, is smoother than the straw cape below */
    blade:{goblin:.22,scorp:.34,lizard:.2,bandit:.26,orcw:.16},/* metal gets this much more light on the edge toward the light and as much less on the other: a blade 2 px wide keeps its outline */
    bladen:{goblin:1.6,scorp:.8,lizard:.7,bandit:1.6,orcw:.5},/* the same at night, on the blade alone: only its lit edge, in the night layer */
    tuck:{scorp:{rows:[1,2,3],fade:[[.5,.1],[.72,.45],[.86,.9]]},kscorp:{rows:[1,2,3],fade:[[.5,.1],[.72,.45],[.86,.9]]},lizard:{flip:1,anim:'atk',rows:[1,2,3],fade:[[.45,.06],[.66,.3],[.84,.8]]},mummy:{flip:1,anim:'atk',rows:[1,2,3],fade:[[.45,.06],[.66,.3],[.84,.8]]},bandit:{flip:1,anim:'atk',rows:[2,3,4],plain:[0,1],fade:[[.45,.06],[.66,.3],[.84,.8]]},orca:{flip:1,anim:'atk',rows:[2,3,4],plain:[0,1],fade:[[.45,.06],[.66,.3],[.84,.8]]}},/* facing left the raised tail throws its thin shadow to the right, out of the round spot, where it reads as a loose loop: there the upper part of the thrown shadow fades out (place from the top to the feet, strength). The lizard's outstretched blade and the mummy's arms do the same when they strike to the right (flip); so do the archer's bow and arrow, which the two front rows already draw to the right (plain: rows that are not turned) */
    glint:{scorp:.6,lizard:.7,mummy:.6,bandit:.8,sworm:.7,kscorp:.45,orca:.8,orcw:.65,orcs:.5},/* night layer: less contrast on a hard shell or on scales, or their small highlights sparkle */
    calm:{boar:.17},/* at night only (the night scene caps bright channels, so the drawn value has to drop more than what is seen: about 3 to 5 %): the brightest spots of the bare forehead and snout, this much lower; tusks, thorns and fur keep theirs */
    soft:{mummy:.11},/* at night only: the bandages of the head (HEAD), this much lower where they lie in one bright piece. It goes by the brightness around each pixel, so the strips and the gaps between them keep their contrast; the body, the gold, the eyes and the day stay as they are */
    bal:{bandit:{cloth:.28,fold:.2,mid:.11,bow:.9},sworm:{cloth:.1,fold:0,mid:0,bow:0},kscorp:{cloth:.27,gold:.13,fold:0,mid:.2,bow:0,low:[.42,.6]},orca:{cloth:0,skin:.22,fold:0,mid:.05,bow:.25},orcw:{cloth:0,skin:.15,axe:.031,steel:.23,fold:0,mid:.05,bow:0},orcs:{cloth:.16,gold:0,skin:.12,straw:.12,fold:0,mid:.05,bow:.2}},/* at night only, for a figure of pale cloth on dark leather: the cloth this much lower where it is bright (by the brightness around each pixel, so its folds stay) and fold: the dark lines of the folds this much deeper, the middle tones of the leather this much higher (its darkest shadows stay; skin: bare skin (steel: bare steel, straw: rough feathers) this much lower where it is bright; axe: the middle tones of an axe blade (AXE) this much higher, its bright edge and its shaft stay; low: only from this share of the cell's height down, so the legs and the lower body read at night while the shell above keeps its value), and thin parts that stand free of the body (the bow, the arrow, the top of the quiver) */
    seam:{elf_f:.24},/* below the waist, where leather meets the green cloak: a thin darker line on the leather and a slight lift on the cloth, this strong */
    castk:{goblin:[.62,.6],boar:[.7,.6],scorp:[.75,.6],lizard:[.9,.9],mummy:[.9,.9],bandit:[.9,.9],sworm:[.9,.9],kscorp:[.6,.5],orca:[.9,.9],orcw:[.9,.9],orcs:[.9,.9]},footk:{goblin:[1,.7],boar:[1,.7],scorp:[1,.7],kscorp:[1.7,1.7]}/* the thrown and the foot shadow by day and by night, times the shared strength */}};/* night: lit edges, metal, muscles; dim: the rest of the night lift */
const Fv=(k,q)=>R.f&&R.LOOK.F[k][q]!=null?R.LOOK.F[k][q]:R.LOOK[k][q];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* which subject a picture belongs to: 'hero' (the approved male knight), 'kf' female knight, 'elf', 'mage', 'orc' or ''. The approved ones keep their exact values;
   the others sort their pixels into the materials of the shared standard (docs/art/입체감-공통기준.md) with MAT */
const KIND=new WeakMap(),GEO=new WeakMap();/* GEO: where the feet are and how tall the figure stands, as shares of the cell, so every motion of a figure is shaded alike */
const MOBK={orc:'orc',goblin:'goblin',boar:'boar',scorp:'scorp',lizard:'lizard',mummy:'mummy',bandit:'bandit',sworm:'sworm',kscorp:'kscorp',orca:'orca',orcw:'orcw',orcs:'orcs'},CELLS=new WeakMap(),ANIM=new WeakMap();/* CELLS: how many frames a sheet row holds *//* monsters so far: sheet name, kind */
R.kind=im=>{let k=KIND.get(im);if(k!==undefined)return k;k='';
  if(im.mob){if(MOBK[im.mob]&&im.geo){k=MOBK[im.mob];GEO.set(im,im.geo)}}/* motion packs (?mo=1) draw from a canvas that carries its own name and measures */
  else if(im.src){const m=/\/mobs\/(?:soft\/)?([a-z0-9]+)_([a-z]+)\./.exec(im.src),M=m&&MOBK[m[1]]&&window.MOBART_META&&MOBART_META[m[1]];if(M&&M[m[2]]){k=MOBK[m[1]];const c=M[m[2]];CELLS.set(im,c[0]);ANIM.set(im,m[2]);GEO.set(im,[c[4]/c[2],M.h/c[2]])}}
  else if(window.KSPR)for(const n in KSPR.sets){const S=KSPR.sets[n];const q0=/^(knight_m|knight_f|elf|mage)(_|$)/.exec(n);if(S&&q0)for(const T of[S,S.mv||{}])for(const a in T)if(T[a]&&T[a].strips&&T[a].strips.some(q=>q.c===im)){k={knight_m:'hero',knight_f:'kf',elf:n.slice(0,5)}[q0[1]]||q0[1];
    const C=T[a].C;GEO.set(im,[(C-20)/C,194/C]);CELLS.set(im,Math.round(im.width/(T[a].strips.find(q=>q.c===im).w||im.height)))}}/* mv: extra attack strips. GEO is measured in the whole cell, also for a strip with its empty edges cut off (im.box) */
  KIND.set(im,k);return k};
/* materials of the figures added after the approval. a,b,c = r,g,b; s = saturation, L = brightness. Order matters: light sources first, then skin */
const MAT={kf:(a,b,c,s,L)=>skin(a,b,c,s,L)?'face':s<.24&&L>70?'metal':'cloth',
  elf:(a,b,c,s,L)=>skin(a,b,c,s,L)?'face':s<.16&&L>125?'metal':brown(a,b,c,s,L)?'leather':'fabric',
  mage:(a,b,c,s,L)=>Math.min(a,b,c)>205?'glow':skin(a,b,c,s,L)?'face':a>b&&b>c&&s>.45&&L>115?'gold':brown(a,b,c,s,L)?'leather':'fabric',
  goblin:(a,b,c,s,L)=>b>=a*.97&&b>c*1.12?'skin':s<.2&&b<c*1.12?'metal':a>b&&b>c&&s>.24&&L>88?'straw':'leather',
  /* coarse fur, the bare snout, tusks, the thorny vines on the back */boar:(a,b,c,s,L)=>L>150&&s<.36?'bone':b>=a*.9&&s>.28&&b>c*1.2?'vine':L>122&&b<a*.85?'hide':'fur',
  /* hard red shell, the dark gaps between its plates and at the leg roots, the softer olive underside, the pale point of the sting (and the ridge) */
  scorp:(a,b,c,s,L)=>L<48?'joint':b>a*.62?(L>118?'sting':'belly'):'shell',
  /* the desert lizard warrior: yellow scales (softer than metal), the thin pale crest and the cream cloth, the blue apron, the grey shield and pauldrons, the reddish worn blade and straps, dark leather */
  lizard:(a,b,c,s,L)=>c>=a*.98?'fabric':s<.33&&L>58&&L<150&&c>b*.8?'metal':L>138&&c>b*.7?'frill':b>a*.77&&c<b*.74&&L>66?'scale':b<a*.76&&L>52&&s>.38?'rust':'leather',
  /* linen strips (matt, their edges and the gaps between them carry the depth), the gold collar, dried dark skin; the blue eyes are a light and stay as painted */
  mummy:(a,b,c,s,L)=>c>a*1.04&&s>.16?'glow':s>.41&&b>a*.78&&L>72?'gold':L<78?'dry':'wrap',
  /* pale head cloth and sashes, the red shoulder cloth, the grey bow and quiver, dark leather */
  bandit:(a,b,c,s,L)=>L>116&&s<.42?'wrap':a>b*1.3&&c>b*.88&&L>50?'fabric':s<.2&&L>26&&L<112?'bow':'leather',
  /* the sand worm: matt ring plates with dark gaps, the dark wet mouth, the pale teeth; the heap of sand at its foot counts as plate */
  sworm:(a,b,c,s,L)=>L<92&&c>b*.88?'joint':L>150&&s<.22?'bone':'plate',
  /* the golden king scorpion: the burning sting and the jewel of the crown are lights and stay as painted; gold plates, the brown shell under them, the dark gaps */
  kscorp:(a,b,c,s,L)=>a>205&&s>.62&&b>a*.42?'glow':L<46?'joint':L>104&&s>.34?'gold':'shell',
  /* the orc archer: painted almost in one brown, so only three groups hold: olive skin, the reddish hood and rags (matt), dark leather with the quiver and the bow */
  orca:(a,b,c,s,L)=>L>88&&b>a*.87&&b>=c*1.06?'skin':b<a*.86&&L>48?'fabric':'leather',
  /* the orc warrior: worn steel (helmet, pauldrons, rim of the shield, axe), the blue-grey apron, olive skin, brown leather and wood */
  orcw:(a,b,c,s,L)=>b>=a*.95&&b>c*1.12&&L>56?'skin':c>=a*1.02&&s>.07&&L<120?'fabric':s<.22&&L>66?'metal':'leather',
  /* the orc shaman: the green fire of the staff is a light and stays as painted; olive skin, pale bone (skulls, teeth, horns), the cloak of rough feathers (straw: matt, its layers carry the depth), dark leather and the gaps under the feathers */
  orcs:(a,b,c,s,L)=>b>a*1.22&&b>c*1.22&&L>70||b>a*1.1&&L>150?'glow':b>=a*.95&&b>c*1.12&&L>50?'skin':L>158&&s<.36?'bone':L<50?'leather':'straw'};
const BM={scorp:'sting',lizard:'rust',bandit:'bow'};/* what the sharp edge is made of, where it is not metal */
MAT.elf_m=MAT.elf_f=MAT.elf;
const skin=(a,b,c,s,L)=>a>b&&b>c&&s>.14&&s<.5&&L>115&&a-b>=(b-c)*.8,brown=(a,b,c,s,L)=>a>b&&b>=c&&s>.18&&L<115;
/* silhouettes, 72 px tall at most: upper half with the fade toward the head, lower half the feet only. F, oy: the whole cell's height and where a cut strip (im.box) starts in it, so the fade stays the same */
const SIL=new Map();let ids=0;const IDS=new WeakMap();
/* the ends of the legs in one frame (W x H, fy: the foot line): where the outline comes down to a point */
function tips(im,sx,sy,w,h,W,H,fy,up){const c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,sx,sy,w,h,0,0,W,H);const d=g.getImageData(0,0,W,H).data,lo=new Int16Array(W).fill(-1),o=[];c.width=0;
  for(let x=0;x<W;x++)for(let y=H-1;y>=0;y--)if(d[(y*W+x)*4+3]>110){lo[x]=y;break}
  for(let x=1;x<W-1;x++){const y=lo[x];if(y<fy-up*H||y<lo[x-1]||y<=lo[x+1]&&lo[x+1]>=0&&y<lo[x+1])continue;let e=x;while(e+1<W&&lo[e+1]==y)e++;const m=(x+e)/2;if(e-x<7&&(lo[e+1]||0)<y){let a=0,b=0;for(let k=1;k<=5;k++){a=Math.max(a,y-(lo[x-k]??-1));b=Math.max(b,y-(lo[e+k]??-1))}if(a>=3&&b>=3)o.push([m,y])}x=e}
  return o}
function sil(im,sx,sy,w,h,rgb,foot,tuck){let i=IDS.get(im);if(!i)IDS.set(im,i=++ids);const k=i+'|'+sy+'|'+rgb+(R.f?'f':'')+(tuck?'t':'');let S=SIL.get(k);
  if(!S){const B=im.box,q=Math.min(1,72/(B?B.s:h)),n=Math.max(1,Math.round((im.naturalWidth||im.width)/w)),W=Math.ceil(w*q),H=Math.ceil(h*q);S={W,H,F:B?B.s*q:H,oy:B?B.oy*q:0,c:mk(W*n,H*2),ok:[]};
    if(SIL.size>90){const o=SIL.keys().next().value,O=SIL.get(o);O.c.width=0;SIL.delete(o)}}
  else SIL.delete(k);SIL.set(k,S);
  const c=S.i=Math.round(sx/w);if(!S.ok[c]){S.ok[c]=1;const L=R.LOOK,fy=foot*S.H;
    for(const feet of[0,1]){const g=S.c.getContext('2d');g.save();g.translate(0,feet*S.H);g.beginPath();g.rect(c*S.W,0,S.W,S.H);g.clip();g.imageSmoothingQuality='high';g.drawImage(im,sx,sy,w,h,c*S.W,0,S.W,S.H);
      g.globalCompositeOperation='source-in';const G=g.createLinearGradient(0,feet?fy-S.F*L.foot.part:-S.oy,0,fy);G.addColorStop(0,`rgba(${rgb},${feet||tuck?0:Fv('cast','head')})`);if(!feet&&tuck)for(const[at,al]of tuck)G.addColorStop(at,`rgba(${rgb},${al})`);else if(!feet&&R.f)G.addColorStop(.6,`rgba(${rgb},.6)`);if(feet)G.addColorStop(.5,`rgba(${rgb},.8)`);G.addColorStop(1,`rgba(${rgb},1)`);
      g.fillStyle=G;g.fillRect(c*S.W,0,S.W,S.H);
      const tp=feet&&R.f&&L.F.tips[KIND.get(im)];if(tp){g.globalCompositeOperation='source-over';for(const[x,y]of tips(im,sx,sy,w,h,S.W,S.H,fy,tp[1])){g.save();g.translate(c*S.W+x+.5,y+.4);g.scale(5,2.1);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${rgb},${tp[0]})`);q.addColorStop(.5,`rgba(${rgb},${tp[0]*.85})`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore()}}g.restore()}}
  return S}
/* drawn instead of the plain cast: lx,ly the direction FIGS worked out (fires turn it), a: 0..1, z: the region's own strength */
R.cast=(ctx,im,sx,sy,w,h,dx,dy,dw,dh,flip,a,nk,lx,ly,rgb,z)=>{const L=R.LOOK,tu=R.f&&L.F.tuck[KIND.get(im)],tk=tu&&(!tu.anim||ANIM.get(im)==tu.anim)&&(!flip==!tu.flip?tu.rows:tu.plain),S=sil(im,sx,sy,w,h,rgb,-dy/dh,tk&&tk.includes(Math.round(sy/h))?tu.fade:null),x0=S.i*S.W;ctx.save();ctx.imageSmoothingQuality='low';const pa=ctx.globalAlpha,kd=KIND.get(im),per=t=>{const q=R.f&&L.F[t][kd];return q?q[0]+(q[1]-q[0])*nk:1};
  ctx.save();ctx.globalAlpha=pa*per('castk')*Math.min(1,a*z*(Fv('cast','day')+(Fv('cast','night')-Fv('cast','day'))*nk));ctx.transform(flip?-1:1,0,-lx*Fv('cast','len'),-ly*Fv('cast','len'),0,0);ctx.drawImage(S.c,x0,0,S.W,S.H,dx,dy,dw,dh);ctx.restore();
  ctx.globalAlpha=pa*Math.min(1,per('footk')*a*(Fv('foot','day')+(Fv('foot','night')-Fv('foot','day'))*nk));ctx.translate(L.foot.dx,L.foot.dy);if(flip)ctx.scale(-1,1);if(tu)ctx.drawImage(S.c,x0,S.H+1,S.W,S.H-1,dx,dy+dh/S.H,dw,dh-dh/S.H);/* without the first line, which picks up a trace of the picture above it */else ctx.drawImage(S.c,x0,S.H,S.W,S.H,dx,dy,dw,dh);ctx.restore();if(R.f&&L.F.plain[kd]){R.fed=0;return}R.fed=1;const sp=R.LOOK.F.spots[KIND.get(im)]||R.LOOK.F.spot;R.spot=sp[0]+(sp[1]-sp[0])*nk/* the round spot that follows leaves out its small core between the feet (softShadow): as many draws as before */};
/* a rock's shadow, painted into the ground */
R.stone=(g,s,X,Y)=>{const L=R.LOOK.stone,W=s.c.width,H=s.c.height;const S=s.rsh||(s.rsh=(()=>{const c=mk(W,H),q=c.getContext('2d');q.drawImage(s.c,0,0);q.globalCompositeOperation='source-in';const G=q.createLinearGradient(0,0,0,H);G.addColorStop(0,`rgba(${L.rgb},.45)`);G.addColorStop(1,`rgba(${L.rgb},1)`);q.fillStyle=G;q.fillRect(0,0,W,H);return c})());
  g.save();g.translate(X,Y);g.globalAlpha=L.contact;g.fillStyle=(()=>{const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,`rgba(${L.rgb},1)`);f.addColorStop(.6,`rgba(${L.rgb},.75)`);f.addColorStop(1,`rgba(${L.rgb},0)`);return f})();
  g.save();g.translate(s.w/2-s.ax+2,-1.5);g.scale(s.w*.56,s.w*.17);g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore();
  const lie=Fv('stone','lie');g.globalAlpha=Fv('stone','cast');g.transform(1,0,-lie[0],-lie[1],0,-1);g.drawImage(S,-s.ax,-s.ay,s.w,s.h);g.restore()};
/* box blur of one plane, twice (close to a Gaussian) */
function* blur(p,w,h,r){const t=new Float32Array(w*h),n=2*r+1;for(let k=0;k<2;k++){
    for(let y=0;y<h;y++){let s=0,o=y*w;for(let x=-r;x<=r;x++)s+=x<0?0:p[o+x];for(let x=0;x<w;x++){t[o+x]=s/n;s+=(x+r+1<w?p[o+x+r+1]:0)-(x-r>=0?p[o+x-r]:0)}}yield;
    const c=new Float32Array(w);for(let y=0;y<=r&&y<h;y++)for(let x=0;x<w;x++)c[x]+=t[y*w+x];
    for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)p[o+x]=c[x]/n;const a=y+r+1<h?(y+r+1)*w:-1,b=y-r>=0?(y-r)*w:-1;for(let x=0;x<w;x++)c[x]+=(a<0?0:t[a+x])-(b<0?0:t[b+x])}yield}return p}
/* d: pixels of a strip W x H, im: the sheet it came from, kind: 'hero' | 'orc' | 'stone'. Changes brightness only */
/* row: the FIGS row. A strip with its empty edges cut off (im.box) has its frames close together: they are set apart again for the work, so no frame's light
   runs into the next one, and its feet are looked up in the whole cell. The result is the same as with the whole cells */
R.shade=function*(d,W,H,kind,im,row){if(row&&(HEAD[kind]||AXE[kind]))row.hd=[ANIM.get(im),Math.round(parseInt(row.pk.split('|')[1])*row.Z/(row.H-2))];/* motion, row of the sheet */if(!row||!im.box){yield* shade(d,W,H,kind,im);return}
  row.apart=1;const n=row.n,w=W/n,p=PAD,w2=w+p*2,D=new Uint8ClampedArray(w2*n*H*4);for(let y=0;y<H;y++)for(let c=0;c<n;c++){const o=(y*W+c*w)*4;D.set(d.subarray(o,o+w*4),(y*w2*n+c*w2+p)*4)}yield;
  yield* shade(D,w2*n,H,kind,im,Math.ceil(im.box.s*row.Z)+2,row.iy);yield;
  for(let y=0;y<H;y++)for(let c=0;c<n;c++){const o=(y*w2*n+c*w2+p)*4;d.set(D.subarray(o,o+w*4),(y*W+c*w)*4)}};
const PAD=24;
function* shade(d,W,H,kind,im,H0,iy){const N=W*H,A=new Float32Array(N),l=new Float32Array(N);let y0=H,y1=0;
  for(let i=0,k=0;i<N;i++,k+=4){A[i]=d[k+3]/255;l[i]=(d[k]*.3+d[k+1]*.59+d[k+2]*.11)*A[i];if(A[i]>.5){const y=i/W|0;if(y<y0)y0=y;if(y>y1)y1=y}}yield;
  const ge=GEO.get(im);if(ge){const h=H0||H;y1=ge[0]*h-(iy||0);y0=y1-ge[1]*h}const fh=Math.max(8,y1-y0),r=Math.max(2,Math.round(fh*.045)),B=yield* blur(A.slice(),W,H,r),M=yield* blur(l.slice(),W,H,r);/* M/B: the local mean brightness of the figure itself, background left out */
  let F=null;if(R.n)F=yield* blur(l.slice(),W,H,1);
  const MT=MAT[kind],FL=R.f?R.LOOK.F:null,gain=FL&&FL.gain[kind]||1,FC=R.LOOK.F.face,ds=FL&&FL.low[kind]||1,S=R.LOOK.shade,SM=FL&&FL.mat[kind]?Object.assign({},S,FL.mat[kind]):S,Q=R.LOOK.normal,lx=-.58,ly=-.5,lz=.64,fold=R.m?Q.mixFold:Q.fold;let sum=0,num=0;const nf=R.n?new Float32Array(N):null;/* mixFold: with m on, the folds are already deepened there */
  if(R.n){for(let y=1;y<H-1;y++){if(!(y&7))yield;for(let x=1,i=y*W+1;x<W-1;x++,i++){if(A[i]<.03)continue;/* height = roundness + painted light and dark */const nx=-(B[i+1]-B[i-1])*r*Q.round-(F[i+1]-F[i-1])/255*fold,ny=-(B[i+W]-B[i-W])*r*Q.round-(F[i+W]-F[i-W])/255*fold;nf[i]=(nx*lx+ny*ly+lz)/Math.sqrt(nx*nx+ny*ny+1)/lz;sum+=nf[i]*A[i];num+=A[i]}}sum=sum/Math.max(1,num)||1}/* the mean stays 1: the figure as a whole gets neither darker nor lighter */
  /* where the hat ends in each frame: from the first row with a wide enough run of straw */
  const st=FL&&FL.still[kind]&&FL.still[kind]==ANIM.get(im),fx=FL&&(FL.even[kind]||st)&&CELLS.get(im)?new Uint8Array(N):null;let hat=null;const bl=FL&&FL.blade[kind]||0;if(FL&&FL.hat[kind]&&CELLS.get(im)){const n=CELLS.get(im),cw=W/n,need=fh*.16;hat=new Float32Array(n).fill(-1);
    for(let c=0;c<n;c++){for(let y=1;y<H-1&&hat[c]<0;y++){let q=0;for(let x=Math.ceil(c*cw);x<(c+1)*cw;x++){const i=y*W+x,k=i*4;if(A[i]<.5)continue;const a=d[k],b=d[k+1],e=d[k+2],m=Math.max(a,b,e);if(MT(a,b,e,m?(m-Math.min(a,b,e))/m:0,l[i]/A[i])=='straw')q++}if(q>=need)hat[c]=y+fh*FL.hat[kind]}}yield}
  const lr=FL&&FL.lamp[kind]||0;let LM=null;if(lr){LM=new Float32Array(N);for(let i=0,k=0;i<N;i++,k+=4)if(A[i]>.5){const a=d[k],b=d[k+1],c=d[k+2],m=Math.max(a,b,c);if(MT(a,b,c,m?(m-Math.min(a,b,c))/m:0,l[i]/A[i])=='glow')LM[i]=1}yield;yield* blur(LM,W,H,Math.max(1,Math.round(fh*lr)))}
  /* share of cloak around each pixel: 0 leather, 1 cloth, in between along the seam */
  const sk=FL&&FL.seam[kind]||0;let SE=null;if(sk){SE=new Float32Array(N);for(let i=0,k=0;i<N;i++,k+=4)if(A[i]>.03&&d[k+1]>d[k]*.9&&Math.max(d[k],d[k+1])>d[k+2]*1.25)SE[i]=A[i];yield;const q=Math.max(1,Math.round(fh*.012)),AB=yield* blur(A.slice(),W,H,q);yield* blur(SE,W,H,q);for(let i=0;i<N;i++)SE[i]/=Math.max(.05,AB[i]);
    /* a figure that is falling or lying has no waist line to go by: those frames are left out */const n=CELLS.get(im)||1,cw=W/n;for(let c=0;c<n;c++){yield;const x0=Math.round(c*cw),x1=Math.round((c+1)*cw);let top=-1;for(let y=0;y<H&&top<0;y++){let q=0;for(let x=x0;x<x1;x++)if(A[y*W+x]>.5)q++;if(q>fh*.05)top=y}if(top<0||top>y0+fh*.12)for(let y=0;y<H;y++)SE.fill(0,y*W+x0,y*W+x1)}}
  for(let y=1;y<H-1;y++){if(!(y&7))yield;for(let x=1,i=y*W+1,k=i*4;x<W-1;x++,i++,k+=4){if(d[k+3]<8)continue;const a=d[k],b=d[k+1],c=d[k+2],mx=Math.max(a,b,c),mn=Math.min(a,b,c),sat=mx?(mx-mn)/mx:0,L=l[i]/A[i];
      let mat=MT?MT(a,b,c,sat,L):kind=='stone'?'stone':sat<.24&&L>70?'metal':kind=='orc'&&b>=a*.97&&b>c*1.15?'skin':'cloth';let f=1;if(hat&&mat=='straw'&&y<hat[Math.min(hat.length-1,x*hat.length/W|0)])mat='hat';if(LM){if(LM[i]>.3&&L>95)mat='glow';else if(mat=='glow'&&LM[i]<.12)mat=kind=='orcs'?'skin':'gold'}
      if(R.m){const t=Math.max(0,Math.min(1.1,(y-y0)/fh));f*=1+S.top*ds-(S.top+S.low)*ds*t*t;/* light falls off toward the ground */
        const gx=(B[i+1]-B[i-1])*r,gy=(B[i+W]-B[i-W])*r;let e=(gx*.7+gy*.7)*S.side*2;f*=1+(e>.12?.12:e<-.12?-.12:e);/* the side turned from the light */
        let q=(L-M[i]/Math.max(.05,B[i]))*SM[mat];q=q>S.lim?S.lim:q<-S.lim?-S.lim:q;f*=Math.max(.6,(L+q)/Math.max(12,L))}
      if(R.n){const s=1+(nf[i]/sum-1)*Q[mat]*.7;f*=s<Q.lo?Q.lo:s>Q.hi?Q.hi:s}
      if(FL){const t=(y-y0)/fh;if(kind=='orcs'&&(mat=='straw'||mat=='bone')){if(f>1)f=1+(f-1)*FL.leather*Math.max(.15,Math.min(1,(172-L)/70))/* feathers and bone that are pale already get next to no more light, so the cloak stays matt */}else if(mat=='hide'||mat=='belly'){if(f>1)f=1+(f-1)*FL.skinHi}else if(mat=='skin'){if(f>1)f=1+(f-1)*FL.skinHi;f*=FL.skin}else if((mat=='leather'||mat=='straw'||mat=='hat'||mat=='fur'||mat=='vine'||mat=='dry'||kind=='orc'&&mat=='cloth')&&f>1)f=1+(f-1)*FL.leather;
        else if(mat=='joint')f=Math.min(1,f)*.84;/* the gaps stay dark, so the plates read apart */
        else if((mat=='fabric'||mat=='shell'||mat=='sting'||mat=='scale'||mat=='frill'||mat=='rust')&&f>1)f=1+(f-1)*FL.fabric;
        else if((mat=='wrap'||mat=='plate')&&f>1)f=1+(f-1)*FL.leather*Math.max(0,Math.min(1,(185-L)/70));/* pale linen and pale plates are given no more light where it is bright already, or the lines between the strips and rings fade */
        else if(kind=='stone'&&t>.72){const q=Math.min(1,(t-.72)/.28);f*=1-FL.root*q*q}
        else if((kind=='hero'||kind=='kf')&&mat=='metal'&&t>.13&&t<.45){let q=(mx*f-150)/50;q=q<0?0:q>1?1:q;f*=1-FL.armor*q*Math.min(1,(t-.13)/.05,(.45-t)/.05)}}
      if(MT){f*=gain;if(SE&&mat!='face'&&mat!='metal'&&L<125){const t=(y-y0)/fh,u=SE[i],w=Math.min(1,(t-.42)/.06,(.86-t)/.06);if(w>0)f*=1+sk*w*4*u*(1-u)*(u<.5?-1:.4)}
        if(bl&&mat==(BM[kind]||'metal')){let e=((A[i+1]-A[i-1])*.6+(A[i+W]-A[i-W])*.5)*1.2;f*=1+bl*(e>1?1:e<-1?-1:e)}if(mat=='face')f=f<FC[0]?FC[0]:f>FC[1]?FC[1]:f;else if(mat=='glow')f=1;if(fx)fx[i]=mat=='face'||mat=='glow'?2:1}
      if(st)fx[i]=1;
      if(f>1){const u=mx*f;if(u>190)f=Math.max(1,(190+50*(1-Math.exp((190-u)/50)))/mx)}/* bright parts level off at 240, so armour never turns to a white gloss; a pixel painted brighter stays as it is */
      d[k]=a*f;d[k+1]=b*f;d[k+2]=c*f}}
  if(fx){const n=CELLS.get(im),cw=W/n;let aim=1;for(let c=0;c<n;c++){yield;const x0=Math.round(c*cw),x1=Math.round((c+1)*cw);let was=0,fix=0,now=0;
      for(let y=1;y<H-1;y++)for(let x=x0;x<x1;x++){const i=y*W+x,m=fx[i];if(!m)continue;const k=i*4,L=(d[k]*.3+d[k+1]*.59+d[k+2]*.11)*A[i];was+=l[i];if(m==2)fix+=L;else now+=L}
      if(st&&!c){aim=was>0?now/was:1;continue}let q=now>0?(was*aim-fix)/now:1;q=q<.88?.88:q>1.14?1.14:q;if(Math.abs(q-1)<.002)continue;
      for(let y=1;y<H-1;y++)for(let x=x0;x<x1;x++){const i=y*W+x;if(fx[i]!=1)continue;const k=i*4,mx=Math.max(d[k],d[k+1],d[k+2]),f=q>1&&mx*q>240?Math.max(1,240/mx):q;d[k]*=f;d[k+1]*=f;d[k+2]*=f}}}};
/* a rock's picture with its shading, made once */
R.rock=s=>{if(!R.m&&!R.n||!s.painted)return s;const o=s.rel;if(o&&o.src===s.c&&o.key==R.key)return o;const w=s.c.width,h=s.c.height,c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s.c,0,0);const I=g.getImageData(0,0,w,h);for(const _ of R.shade(I.data,w,h,'stone'));g.putImageData(I,0,0);
  const p=mk(w,h);p.getContext('2d').drawImage(c,0,0);return s.rel=Object.assign({},s,{c:p,src:s.c,key:R.key})};
/* night: FIGS lays the picture over itself with 'screen' after dark (the approved night lift). Here that second layer is this copy instead, in which the edge
   toward the light, metal and lit muscle are stronger and all the rest weaker: the shapes come forward, the scene stays as dark, and a frame has as many draws as before.
   Made from the finished row when night first needs it; until then the plain row stands in. D: FIGS row */
const NQ=[];
/* where the head is in every frame, in pixels of the sheet's cell from its upper left corner: motion, row, x,y frame by frame (-99: hidden) */
const HEAD={mummy:{idle:[[47,12,44,11,46,11,46,11],[38,19,40,19,40,20,40,19],[40,18,40,20,41,19,41,19],[41,16,43,17,40,18,42,18],[46,13,46,13,46,13,46,13]],walk:[[53,11,53,11,53,11,53,11,53,11,53,11],[35,29,35,29,34,30,35,29,34,29,35,29],[42,21,41,22,39,22,40,22,40,21,39,22],[45,22,44,22,44,22,44,22,43,23,43,23],[50,21,50,21,50,21,50,21,50,20,51,21]],atk:[[89,12,88,11,82,14,77,17,79,17,79,17],[84,14,83,14,78,16,72,19,68,20,67,21],[84,11,80,13,72,13,70,13,77,13,75,13],[89,12,79,12,74,13,74,14,77,14,75,13],[92,9,90,11,85,12,84,11,82,11,83,12]],die:[[95,11,83,33,70,43,66,65,73,98],[69,31,60,41,56,61,58,76,59,107],[71,36,62,38,58,47,57,77,46,106],[75,30,70,33,71,43,53,64,50,106],[84,24,84,33,75,51,77,74,-99,-99]]}};
/* the same for the blade of an axe: x,y and radius (0: hidden) */
const AXE={orcw:{idle:[[36,105,17,36,104,17,35,104,17,32,98,17],[28,106,18,30,104,18,31,105,18,31,100,17],[48,101,17,47,99,17,48,103,16,48,102,16],[124,100,11,126,98,11,127,98,11,128,99,11],[136,97,12,134,96,12,134,97,12,133,96,12]],walk:[[36,117,16,37,114,16,39,116,16,37,115,16,38,111,16,36,116,16],[35,117,17,33,110,17,36,110,17,35,111,17,35,110,17,32,110,17],[41,114,17,40,111,17,42,112,17,39,112,17,40,110,17,36,113,17],[116,101,10,115,102,10,116,102,10,116,105,10,115,102,10,112,103,10],[117,103,10,117,104,10,115,106,10,115,105,10,114,102,10,116,104,10]],atk:[[56,117,17,44,110,16,55,25,16,59,17,15,30,47,25,49,117,16],[50,116,16,38,107,17,47,36,17,50,18,17,28,69,19,57,120,15],[49,107,17,52,53,17,45,37,18,51,20,16,53,105,17,54,121,15],[61,115,14,52,82,14,0,0,0,0,0,0,37,86,15,42,105,14],[145,107,11,138,31,14,137,15,14,0,0,0,140,34,17,0,0,0]],die:[[56,116,17,54,114,17,56,123,16,50,125,16,51,124,16],[36,110,17,39,111,17,52,121,17,52,126,16,31,121,16],[52,106,17,56,107,16,42,115,16,45,120,16,29,116,15],[58,111,14,57,112,14,54,121,13,49,122,13,37,121,14],[43,103,13,50,110,9,0,0,0,52,124,11,31,121,13]]}};
/* the night copy looks at its surroundings too, so frames that sit close together are set apart in the same way */
function* nightG(D){if(!D.apart)return yield* night(D);const n=D.n,w=D.W,H=D.H,w2=w+PAD*2,put=(c,a,b)=>{const o=mk((b?w:w2)*n,H),g=o.getContext('2d');for(let i=0;i<n;i++)g.drawImage(c,i*a+(b?PAD:0),0,w,H,i*(b?w:w2)+(b?0:PAD),0,w,H);return o};
  const c=put(D.c,w,0),N=yield* night({n,W:w2,H,c,kd:D.kd}),o=put(N,w2,1);c.width=0;N.width=0;return o}
/* 1 on the blade in this frame, 0 outside it */
const axe=(T,D,i,w)=>{const x=i%w,c=x/D.W|0,r=T[c*3+2];return r?Math.max(0,Math.min(1,(r*D.Z-Math.hypot(x-c*D.W-1-T[c*3]*D.Z,(i/w|0)-1-T[c*3+1]*D.Z))/(1.2*D.Z))):0};
function* night(D){const n=D.n,W=D.W,H=D.H,w=W*n,g0=mk(w,H),g=g0.getContext('2d',{willReadFrequently:true});g.drawImage(D.c,0,0);const I=g.getImageData(0,0,w,H),d=I.data,N=w*H,A=new Float32Array(N),L=new Float32Array(N);yield;
  for(let i=0,k=0;i<N;i++,k+=4){A[i]=d[k+3]/255;L[i]=(d[k]*.3+d[k+1]*.59+d[k+2]*.11)*A[i]}yield;const B=yield* blur(A.slice(),w,H,1),M=yield* blur(L.slice(),w,H,4),MA=yield* blur(A.slice(),w,H,4),F=R.LOOK.F,dim=F.ndim[D.kd]||F.dim,bn=F.bladen[D.kd]||0;
  /* the blade: metal in one piece at the edge of the figure (grey rags are metal in specks only) */
  let K=null;if(bn){K=new Float32Array(N);for(let i=0,k=0;i<N;i++,k+=4)if(A[i]>.5){const a=d[k],b=d[k+1],c=d[k+2],m=Math.max(a,b,c);if(MAT[D.kd](a,b,c,m?(m-Math.min(a,b,c))/m:0,L[i]/A[i])==(BM[D.kd]||'metal'))K[i]=1}yield;
    const S=yield* blur(K.slice(),w,H,2),V=yield* blur(A.slice(),w,H,2);for(let i=0;i<N;i++)K[i]=K[i]&&S[i]/Math.max(.05,V[i])>.55&&MA[i]<.8?1:0;yield* blur(K,w,H,1)}
  const cm=F.calm[D.kd]||0;if(cm){const CM=new Float32Array(N);for(let i=0,k=0;i<N;i++,k+=4)if(A[i]>.5){const m=Math.max(d[k],d[k+1],d[k+2]);if(L[i]/A[i]>135&&(m-Math.min(d[k],d[k+1],d[k+2]))/m<.2&&d[k+1]>d[k]*.895)CM[i]=1}const TK=CM.slice();yield* blur(TK,w,H,1);yield* blur(CM,w,H,Math.max(3,Math.round(H*.09)));/* near a tusk */
    const g1=mk(w,H),J=g.getImageData(0,0,w,H),e=J.data;let hit=0;for(let i=0,k=0;i<N;i++,k+=4){if(A[i]<.5||CM[i]<.002)continue;const a=d[k],b=d[k+1],c=d[k+2],m=Math.max(a,b,c),s=(m-Math.min(a,b,c))/m,l=L[i]/A[i];if(l<130||s>.4||b>a*.892)continue;
      const f=1-cm*Math.min(1,(l-128)/62)*Math.min(1,Math.max(0,CM[i]-.002)*300)*(.75+.25*Math.min(1,CM[i]*20))*Math.max(0,1-TK[i]*5);e[k]=a*f;e[k+1]=b*f;e[k+2]=c*f;hit=1}
    if(hit){g1.getContext('2d').putImageData(J,0,0);D.nbase=mk(w,H);D.nbase.getContext('2d').drawImage(g1,0,0)}g1.width=0;yield}
  const sf=F.soft[D.kd]||0,hd=sf&&D.hd&&HEAD[D.kd]&&(HEAD[D.kd][D.hd[0]]||[])[D.hd[1]];if(hd){const g1=mk(w,H),J=g.getImageData(0,0,w,H),e=J.data,Z=D.Z;
    for(let c=0;c<n;c++){const hx=c*W+1+hd[c*2]*Z,hy=1+hd[c*2+1]*Z,R1=12.5*Z;for(let y=Math.max(0,Math.floor(hy-R1));y<Math.min(H,hy+R1);y++)for(let x=Math.max(c*W,Math.floor(hx-R1));x<Math.min(c*W+W,hx+R1);x++){const i=y*w+x,k=i*4;if(A[i]<.03)continue;
      const a=d[k],b=d[k+1],q=d[k+2],m=Math.max(a,b,q),l=L[i]/A[i];if(q>a*1.04||m&&(m-Math.min(a,b,q))/m>.41)continue;/* not the eyes, not the gold */
      const t=Math.max(0,Math.min(1,(M[i]/Math.max(.05,MA[i])-90)/45)),f=1-sf*t*Math.max(0,Math.min(1,(R1-Math.hypot(x-hx,y-hy))/(2.5*Z)))*Math.max(0,Math.min(1,(l-70)/50));e[k]=d[k]=a*f;e[k+1]=d[k+1]=b*f;e[k+2]=d[k+2]=q*f}}
    g1.getContext('2d').putImageData(J,0,0);D.nbase=mk(w,H);D.nbase.getContext('2d').drawImage(g1,0,0);g1.width=0;yield}
  const bl=F.bal[D.kd];let LG=null;if(bl){if(F.lamp[D.kd]){LG=new Float32Array(N);/* a burning part and its close surroundings */for(let i=0,k=0;i<N;i++,k+=4)if(A[i]>.5){const a=d[k],b=d[k+1],c=d[k+2],m=Math.max(a,b,c);if(MAT[D.kd](a,b,c,m?(m-Math.min(a,b,c))/m:0,L[i]/A[i])=='glow')LG[i]=1}yield;yield* blur(LG,w,H,Math.max(2,Math.round(H*.02)))}
    const ax=bl.axe&&D.hd&&AXE[D.kd]&&(AXE[D.kd][D.hd[0]]||[])[D.hd[1]];const g1=mk(w,H),J=g.getImageData(0,0,w,H),e=J.data,u=(v,a,b)=>v<=a?0:v>=b?1:(v-a)/(b-a);for(let i=0,k=0;i<N;i++,k+=4){if(!(i%(w*8)))yield;if(A[i]<.5)continue;const a=d[k],b=d[k+1],c=d[k+2],m=Math.max(a,b,c),l=L[i]/A[i],t=MAT[D.kd](a,b,c,m?(m-Math.min(a,b,c))/m:0,l),lm=M[i]/Math.max(.05,MA[i]);
      const nl=LG&&LG[i]>.06;/* next to the light: as first approved */
      const f=t=='wrap'||t=='plate'||t=='bone'||bl.gold&&(nl?t=='gold'&&m-Math.min(a,b,c)<m*.6:l>104&&t!='glow')?(1-(nl?bl.gold:bl.cloth)*u(lm,80,130)*u(l,90,140))*(1-bl.fold*Math.max(0,Math.min(1,(lm-l)/30))):1+(nl?0:bl.mid)*(bl.low?u((i/w|0)/H,bl.low[0],bl.low[1]):1)*u(l,26,46)*(1-u(l,84,116))+bl.bow*(1-u(MA[i],.3,.4))*u(l,24,42)*(1-u(l,120,150))-(t=='skin'&&bl.skin?bl.skin*u(lm,70,115)*u(l,95,140):0)-(t=='straw'&&bl.straw?bl.straw*u(lm,65,110)*u(l,92,140):0)-(t=='metal'&&bl.steel?bl.steel*u(lm,80,130)*u(l,115,165):0)+(ax?bl.axe*axe(ax,D,i,w)*u(l,26,40)*(1-u(l,96,118))*(1-u(m?(m-Math.min(a,b,c))/m:0,.24,.32)):0);e[k]=d[k]=a*f;e[k+1]=d[k+1]=b*f;e[k+2]=d[k+2]=c*f}
    g1.getContext('2d').putImageData(J,0,0);D.nbase=mk(w,H);D.nbase.getContext('2d').drawImage(g1,0,0);g1.width=0;yield}
  for(let y=1;y<H-1;y++){if(!(y&7))yield;for(let x=1,i=y*w+1,k=i*4;x<w-1;x++,i++,k+=4){if(d[k+3]<8)continue;const a=d[k],b=d[k+1],c=d[k+2],mx=Math.max(a,b,c),sat=mx?(mx-Math.min(a,b,c))/mx:0,l=L[i]/Math.max(.05,A[i]);
      let e=((B[i+1]-B[i-1])*.6+(B[i+w]-B[i-w])*.5)*3;e=e<0?0:e>1?1:e;/* outline toward the upper left */
      let q=(l-M[i]/Math.max(.05,MA[i]))/28;q=q<-1?-1:q>1?1:q;const f=Math.max(.2,dim+F.edge*e+(sat<.3&&l>60?F.metal:F.muscle)*(F.glint[D.kd]||1)*q)+(K&&K[i]>.2?bn*Math.max(0,Math.min(1,((K[i+1]-K[i-1])*.6+(K[i+w]-K[i-w])*.5)*2.5)):0);if(LG&&F.keep[D.kd]&&LG[i]>.06)continue;
      d[k]=Math.min(235,a*f);d[k+1]=Math.min(235,b*f);d[k+2]=Math.min(235,c*f)}}
  g.putImageData(I,0,0);yield;const o=mk(w,H);o.getContext('2d').drawImage(g0,0,0);g0.width=0;return o}
R.night=(D,la)=>{if(!R.f||!D.kd||la<.02)return D.c;if(D.nc)return D.nc;if(!D.nq){D.nq=1;NQ.push([D,nightG(D)])}return D.c};
/* the picture under that layer: the plain row, or at night the copy with calmer highlights where a kind asks for one */
R.under=(D,la)=>la>.05&&R.f&&D.nbase||D.c;
/* called by FIGS.tick with what is left of its time; tells how many bytes were added */
R.step=ms=>{let add=0;if(!NQ.length)return 0;const t=performance.now();do{const[D,it]=NQ[0];if(!D.c){NQ.shift();continue}const r=it.next();if(r.done){D.nc=r.value;add+=D.nb=D.W*D.n*D.H*(D.nbase?8:4);NQ.shift()}}while(NQ.length&&performance.now()-t<ms);return add};
})();
