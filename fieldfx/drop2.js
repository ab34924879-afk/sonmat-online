/* b459 바닥 드롭 아이템 새 그림 (DROP2), 시안 b452 검수 통과 후 기본 켜짐. ?drop2=0 in the address turns it off on this device
   (the game then draws drops exactly as before), ?drop2=1 turns it back on.
   Covers the six sample items only: one-handed sword, shield, helm, health potion, mana potion and (preview only) star-iron ore.
   Every other drop (gold, scrolls, other gear) keeps its old drawing.
   - painted sprites from art/drops (tools/build_drops.py), sized to a classic isometric MMO's ground-loot scale next to the hero
   - a soft ground shadow per item (flat items: their own outline; standing items: an ellipse under the base)
   - drop motion: a short toss up and out, one small bounce and a puff of dust; then it lies still (no floating bob)
   - drops that land on top of each other are nudged apart so each one stays readable
   - grade light (d.rar 0..4: 일반 none, 고급 green, 희귀 blue, 영웅 purple, 전설 gold): a thin rim of light, a flat glow on the ground,
     a few slow motes from 희귀 up and a faint light column for 영웅/전설. Grade is not in the item data yet, so only the preview sets it.
   The item picture is shrunk once per zoom level into a small canvas (step-halving, so it stays sharp and does not shimmer) and reused. */
(()=>{
/* b459: on by default (passed review); ?drop2=0 turns it off on this device, ?drop2=1 back on */
let on=true;try{const q=/[?&]drop2=([01])\b/.exec(location.search);if(q)localStorage.setItem('af-drop2',q[1]);on=localStorage.getItem('af-drop2')!=='0'}catch(e){}
const M=window.DROPART;if(!M){window.DROP2={on:false};return}
/* the picture is only fetched with the switch on */
const img=new Image();let ready=false;if(on){img.onload=()=>{ready=true};img.src='art/drops/drops.webp?v=459'}
const R7=!/[?&]r7render=0\b/.test(location.search),R15=!/[?&]r15loot=0\b/.test(location.search);
const S=M.cell,RAR=[null,[110,226,120],[96,170,255],[196,112,255],[255,200,72]];
/* which sample sprite a drop uses, or null for the old drawing */
function which(d,IT){
  if(d.s2)return d.s2;
  if(d.k=='pot')return'hpot';if(d.k=='mpot')return'mpot';
  if(d.k=='item'){const it=IT&&IT(d.it);if(!it)return null;
    if(it.slot=='w'&&it.kind=='sword'&&it.hands==1&&!it.dagger)return'sword';if(it.slot=='sh')return'shield';if(it.slot=='h')return'helm'}
  return null}
/* shrunk sprite cache: key name|rar|px */
const C=new Map();
function shrink(sx,sy,w,h){let c=document.createElement('canvas');c.width=S;c.height=S;let g=c.getContext('2d');g.drawImage(img,sx,sy,S,S,0,0,S,S);
  let cw=S,ch=S;while(cw/2>=w&&ch/2>=h){const n=document.createElement('canvas');n.width=Math.max(1,cw>>1);n.height=Math.max(1,ch>>1);const ng=n.getContext('2d');ng.imageSmoothingQuality='high';ng.drawImage(c,0,0,n.width,n.height);c=n;cw=n.width;ch=n.height}
  const o=document.createElement('canvas');o.width=w;o.height=h;const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(c,0,0,w,h);return o}
/* clarity first (no blur, no glow): the game draws the atlas's 1x-screen column (tools/build_drops.py), shrunk once per zoom level, then
   - a light sharpen of the shrunk picture
   - a crisp two-tone outline worked out on the pixel mask: 1 px dark line on the item's edge and, outside it, 1 px pale line at low
     strength. The dark line separates the item from light ground (day, sand); the pale line keeps the edge on dark ground at night,
     where a dark line alone disappears. Both are single hard pixels, not a spread.
   - at night the item's own pixels are lifted to make up for the night tint laid over the world (night level in 4 steps), so a potion
     at night keeps about its daytime contrast instead of sinking into the grass. Nothing around the item is lit.
   Runs once per item, zoom and night step on a canvas of about 20~50 px. */
function crisp(c,nk){const w=c.width,h=c.height,g=c.getContext('2d',{willReadFrequently:true}),D=g.getImageData(0,0,w,h),a=D.data,b=new Uint8ClampedArray(a),K=.6,G=1+.6*nk;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!b[i+3])continue;const edge=x==0||y==0||x==w-1||y==h-1;
    for(let ch=0;ch<3;ch++){const v=b[i+ch];let o=v;if(!edge){const n=(b[i-4+ch]+b[i+4+ch]+b[i-w*4+ch]+b[i+w*4+ch])/4;o=v+(v-n)*K}a[i+ch]=o*G}}
  /* masks: M = item, R1 = 1 px ring around it, R2 = the next 1 px ring */
  const M=new Uint8Array(w*h);for(let k=0;k<w*h;k++)M[k]=b[k*4+3]>100?1:0;
  const grow=S0=>{const o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x;if(S0[k]){o[k]=1;continue}
    if((x>0&&S0[k-1])||(x<w-1&&S0[k+1])||(y>0&&S0[k-w])||(y<h-1&&S0[k+w])||(x>0&&y>0&&S0[k-w-1])||(x<w-1&&y>0&&S0[k-w+1])||(x>0&&y<h-1&&S0[k+w-1])||(x<w-1&&y<h-1&&S0[k+w+1]))o[k]=1}return o};
  const M1=grow(M),M2=grow(M1),LA=.26+.3*nk;
  for(let k=0;k<w*h;k++){const i=k*4;
    if(M1[k]&&!M[k]){const al=a[i+3]/255,t=.88;a[i]=a[i]*al*(1-t)+22*t;a[i+1]=a[i+1]*al*(1-t)+14*t;a[i+2]=a[i+2]*al*(1-t)+8*t;a[i+3]=Math.max(a[i+3],230)}
    else if(M2[k]&&!M1[k]){a[i]=236;a[i+1]=226;a[i+2]=200;a[i+3]=Math.round(255*LA)}}
  g.putImageData(D,0,0);return c}
function spr(nm,px,nk){const k=nm+'|'+px+'|'+nk;let e=C.get(k);if(e)return e;const I=M.items[nm],w=px;
  e={it:crisp(shrink(2*S,I.r*S,w,w),nk),sh:shrink(S,I.r*S,w,w),rim:[]};
  /* rim light: the item's outline, filled with the grade colour and spread 1 px (2 px on big zooms), drawn behind the item */
  /* R7: normal drops need no grade outline. Make the same pixels only for the grade actually drawn. */
  if(!R7)for(let r=1;r<=4;r++)rim(e,r,w);
  if(C.size>80)C.clear();C.set(k,e);return e}
function rim(e,r,w){let R=e.rim[r];if(R)return R;const c=document.createElement('canvas'),p=w<56?1:2;c.width=c.height=w+p*2;const g=c.getContext('2d');
  for(let a=0;a<8;a++){const t=a/8*6.283;g.globalAlpha=.7;g.drawImage(e.it,p+Math.round(Math.cos(t)*p),p+Math.round(Math.sin(t)*p))}g.globalAlpha=1;
  g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${RAR[r]})`;g.fillRect(0,0,c.width,c.height);return e.rim[r]={c,p}}
const GLOW={};function glow(r){if(GLOW[r])return GLOW[r];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);
  q.addColorStop(0,`rgba(${RAR[r]},.85)`);q.addColorStop(.45,`rgba(${RAR[r]},.32)`);q.addColorStop(1,`rgba(${RAR[r]},0)`);g.fillStyle=q;g.fillRect(0,0,64,64);return GLOW[r]=c}
let IT0=null;
/* first sight: remember a toss offset and push the drop off any drop it landed on.
   Keep drops apart on screen, not on the map (an iso tile is twice as wide as it is tall): each drop's picture box must stay
   at least 2 px off every other drop's box. Limits, so pickup and the world stay as they were:
   a drop moves at most 1.4 tiles from where it fell, never onto a tile the hero cannot stand on (W.ok = the game's own
   free() test, the same one walking uses), and a drop that fell somewhere blocked is left where it is. Pickup is unchanged:
   the hero still picks a drop up within 0.65 tiles of where it lies. */
function place(d,drops,W){d.p2={sx:(Math.random()-.5)*14,sy:-4-Math.random()*6,ph:Math.random()*6.283,sp:.9+Math.random()*.2};
  if(d.t>.6){d.p2.done=1}
  const ok=W&&W.ok&&!d.pk?W.ok:null;if(ok&&!ok(d.x,d.y))return;
  /* look for the nearest free slot: rings of 0.1 tile out to 1.4 tiles around where it fell, nearest first. A slot is free when it
     clears every other drop's ellipse and the hero could stand there. If no slot is fully clear, take the one that overlaps least. */
  const x0=d.x,y0=d.y,oth=drops.filter(o=>o!==d&&o.lay===d.lay);if(!oth.length)return;
  /* B-035: gear with a ground mark also keeps its mark clear of the other marks */const mk=d.gr&&window.GEARMK&&GEARMK.on?oth.filter(o=>o.gr):[];
  const q0=box(d,x0,y0),B=oth.map(o=>box(o,o.x,o.y));
  /* R15: the item definitions and walkability adapter are pure in the live
     game. Retain the exact search rings, score arithmetic and RNG order;
     no candidate or pickup is deferred. */
  const fast=R15&&R7&&W&&W.okPure===true;
  if(fast&&mk.length&&Number.isFinite(GEARMK.range)){const reach=1.401+GEARMK.range+1e-7;let n=0;for(const o of mk)if(!(Math.abs(o.x-x0)>reach||Math.abs(o.y-y0)>reach))mk[n++]=o;mk.length=n}
  const at=fast?boxAt15(d):null;
  /* R7: a candidate moves at most 1.401 tiles; iso displacement is <= 63.41/31.71 px.
     Conservative margins include the original 2 px gap. Keep original order and exact score. */
  if(R7){let n=0;for(const b of B)if(!(b[2]<q0[0]-67||b[0]>q0[2]+67||b[3]<q0[1]-35||b[1]>q0[3]+35))B[n++]=b;B.length=n}
  /* score = pixels of overlap with the other drops' boxes (2 px apart counts as touching); 0 = clear */
  const score=(x,y,limit=Infinity)=>{const q=at?at(x,y):box(d,x,y);let s=0;for(const b of B){const w=Math.min(q[2],b[2])-Math.max(q[0],b[0])+2,h=Math.min(q[3],b[3])-Math.max(q[1],b[1])+2;if(w>0&&h>0){s+=w*h;if(fast&&s>=limit)return s}}for(const o of mk){s+=GEARMK.over(x,y,o.x,o.y);if(fast&&s>=limit)return s}return s};
  let bx=x0,by=y0,bs=score(x0,y0);if(!bs)return;
  for(let r=.1;r<=1.401;r+=.1){const n=Math.max(8,Math.round(r*28)),a0=Math.random()*6.283;
    for(let k=0;k<n;k++){const a=a0+k/n*6.283,x=x0+Math.cos(a)*r,y=y0+Math.sin(a)*r;if(!fast&&ok&&!ok(x,y))continue;const sc=score(x,y,bs);if(sc<bs){if(fast&&ok&&!ok(x,y))continue;bs=sc;bx=x;by=y;if(!sc)break}}
    if(!bs)break}
  d.x=bx;d.y=by}
/* a drop's picture box on screen (world px, iso X=(x-y)*32, Y=(x+y)*16): the painted item's own bounds for the six sample items,
   a small box for anything still drawn the old way (gold, chest, potions of other kinds) */
function box(o,x,y){const X=(x-y)*32,Y=(x+y)*16,nm=which(o,IT0),I=nm&&M.items[nm];
  if(!I)return[X-8,Y-14,X+8,Y+2];const cw=S*I.h/I.bh,k=cw/S,l=X-cw*I.ax+I.bx*k,t=Y-cw*I.ay+I.by*k;return[l,t,l+I.bw*k,t+I.bh*k]}
/* One candidate box, reused synchronously. Same left-to-right arithmetic
   as box(), including intermediate additions (do not combine offsets). */
function boxAt15(o){const nm=which(o,IT0),I=nm&&M.items[nm],q=[0,0,0,0];if(!I)return(x,y)=>{const X=(x-y)*32,Y=(x+y)*16;q[0]=X-8;q[1]=Y-14;q[2]=X+8;q[3]=Y+2;return q};
  const cw=S*I.h/I.bh,k=cw/S,ax=cw*I.ax,ay=cw*I.ay,bx=I.bx*k,by=I.by*k,w=I.bw*k,h=I.bh*k;return(x,y)=>{const X=(x-y)*32,Y=(x+y)*16,l=X-ax+bx,t=Y-ay+by;q[0]=l;q[1]=t;q[2]=l+w;q[3]=t+h;return q}}
/* Local bounded profiler only (existing ?r7diag=1), no new network/storage. */
function measurePlace15(d,drops,W){const p=window.SONMAT_R7_PERF,a=p?performance.now():0;try{place(d,drops,W)}finally{if(p)p.extra("lootPlace",performance.now()-a)}}
const T_FALL=.42,T_BNC=.18;
function draw(ctx,d,X,Y,time,IT,drops,W){if(!on||!ready)return false;const nm=which(d,IT);if(!nm){/* marked gear still drawn the old way (chest) is only set apart */if(d.gr&&!d.p2){IT0=IT;measurePlace15(d,drops,W)}return false}const I=M.items[nm];if(!I)return false;
  if(!d.p2){IT0=IT;measurePlace15(d,drops,W);if(W&&W.iso){const q=W.iso(d.x,d.y);X=q[0];Y=q[1]}}const P2=d.p2,t=d.t*P2.sp;
  /* height above ground and the sideways toss, both easing to zero */
  let z=0,ox=0,oy=0,land=-1;
  if(!P2.done){if(t<T_FALL){const u=t/T_FALL;z=Math.sin(u*Math.PI)*16*(1-u*.25);ox=P2.sx*(1-u);oy=P2.sy*(1-u)}
    else if(t<T_FALL+T_BNC){const u=(t-T_FALL)/T_BNC;z=Math.sin(u*Math.PI)*3;land=t-T_FALL}
    else if(t<T_FALL+T_BNC+.35)land=t-T_FALL;else P2.done=1}
  const k=ctx.getTransform().a||1,cw=S*I.h/I.bh,px=Math.max(8,Math.round(cw*k/2)*2),nk=window.DAYNIGHT?Math.round((DAYNIGHT.k||0)*4)/4:0,e=spr(nm,px,nk);
  const x0=X+ox-cw*I.ax,y0=Y+oy-cw*I.ay,r=d.rar|0;
  /* ground: grade glow, then shadow (lighter and smaller while in the air) */
  if(r){const g=glow(r),pul=.82+.18*Math.sin(time*2.4+P2.ph),gw=(I.w+12)*pul,gh=gw*.42;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(r>=3?.4:.3)*(z?.5:1);ctx.drawImage(g,X+ox-gw/2,Y+oy-gh/2,gw,gh);ctx.restore()}
  {const a=Math.max(.25,1-z/22)*(1-.35*nk),s=1-z/60;ctx.save();ctx.globalAlpha=a;const sw=cw*s;ctx.drawImage(e.sh,X+ox-sw*I.ax,Y+oy-sw*I.ay,sw,sw);ctx.restore()}
  /* landing dust */
  if(land>=0&&land<.35){const u=land/.35;ctx.save();ctx.globalAlpha=.32*(1-u);ctx.fillStyle='#d8c6a0';for(let i=0;i<5;i++){const a=i/5*6.283+P2.ph,rr=4+u*9;ctx.beginPath();ctx.ellipse(X+Math.cos(a)*rr,Y+Math.sin(a)*rr*.45-u*2,1.6*(1-u*.5),1.1*(1-u*.5),0,0,6.283);ctx.fill()}ctx.restore()}
  /* light column for 영웅·전설: thin, faint, behind the item */
  if(r>=3&&!z){const hgt=r==4?46:34,a=(r==4?.26:.2)*(.75+.25*Math.sin(time*1.8+P2.ph));ctx.save();ctx.globalCompositeOperation='lighter';const q=ctx.createLinearGradient(0,Y-hgt,0,Y);q.addColorStop(0,`rgba(${RAR[r]},0)`);q.addColorStop(1,`rgba(${RAR[r]},${a})`);ctx.fillStyle=q;ctx.beginPath();ctx.ellipse(X,Y-hgt/2,4.5,hgt/2,0,0,6.283);ctx.fill();ctx.restore()}
  /* rim light + item */
  const yy=y0-z;
  if(r){const R=rim(e,r,px),sc=cw/px;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(r==1?.5:r==2?.55:.6)*(.85+.15*Math.sin(time*3+P2.ph));ctx.drawImage(R.c,x0-R.p*sc,yy-R.p*sc,R.c.width*sc,R.c.height*sc);ctx.restore()}
  ctx.drawImage(e.it,x0,yy,cw,cw);
  /* motes from 희귀 up: three or four tiny sparks rising slowly beside the item, never over its middle */
  if(r>=2&&!z){const n=r==4?4:3;ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const u=((time*.45+i/n+P2.ph)%1),sx=X+(i%2?1:-1)*(I.w*.42+2+i)+Math.sin(time*2+i)*1.5,sy=Y-2-u*(I.h+8),a=Math.sin(u*Math.PI)*.85;
      ctx.fillStyle=`rgba(${RAR[r]},${a})`;ctx.beginPath();ctx.arc(sx,sy,r==4?1.1:.9,0,6.283);ctx.fill()}ctx.restore()}
  return true}
window.DROP2={get on(){return on},draw,which};
})();
