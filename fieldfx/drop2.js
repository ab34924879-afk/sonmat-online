/* b452 시안: 바닥 드롭 아이템 새 그림 (DROP2). Only with ?drop2=1 in the address (remembered on this device, ?drop2=0 turns it off);
   without it the game draws drops exactly as before.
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
let on=false;try{const q=/[?&]drop2=([01])\b/.exec(location.search);if(q)localStorage.setItem('af-drop2',q[1]);on=localStorage.getItem('af-drop2')==='1'}catch(e){}
const M=window.DROPART;if(!M){window.DROP2={on:false};return}
/* the picture is only fetched with the switch on, so the default game downloads nothing new */
const img=new Image();let ready=false;if(on){img.onload=()=>{ready=true};img.src='art/drops/drops.webp?v=452'}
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
/* clarity first: a light sharpen of the shrunk picture and a thin dark outline, so the item keeps its shape on dark grass and at 1x on a phone.
   Runs once per item and zoom level on a canvas of about 40 px. */
function crisp(c){const w=c.width,h=c.height,g=c.getContext('2d',{willReadFrequently:true}),D=g.getImageData(0,0,w,h),a=D.data,b=new Uint8ClampedArray(a),K=.55;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;if(!b[i+3])continue;for(let ch=0;ch<3;ch++){const v=b[i+ch],n=(b[i-4+ch]+b[i+4+ch]+b[i-w*4+ch]+b[i+w*4+ch])/4;a[i+ch]=v+(v-n)*K}}
  g.putImageData(D,0,0);const o=document.createElement('canvas');o.width=w;o.height=h;const q=o.getContext('2d'),t=document.createElement('canvas');t.width=w;t.height=h;const tg=t.getContext('2d');
  tg.drawImage(c,0,0);tg.globalCompositeOperation='source-in';tg.fillStyle='rgb(22,14,8)';tg.fillRect(0,0,w,h);
  const r=Math.max(1,w/40);for(let k=0;k<8;k++){const an=k/8*6.283;q.globalAlpha=.75;q.drawImage(t,Math.round(Math.cos(an)*r),Math.round(Math.sin(an)*r))}q.globalAlpha=1;q.drawImage(c,0,0);return o}
function spr(nm,px){const k=nm+'|'+px;let e=C.get(k);if(e)return e;const I=M.items[nm],w=px;
  e={it:crisp(shrink(0,I.r*S,w,w)),sh:shrink(S,I.r*S,w,w),rim:[]};
  /* rim light: the item's outline, filled with the grade colour and spread a little (8 offsets), drawn behind the item */
  for(let r=1;r<=4;r++){const c=document.createElement('canvas'),p=Math.max(2,Math.round(w*.035));c.width=c.height=w+p*2;const g=c.getContext('2d');
    for(let a=0;a<8;a++){const t=a/8*6.283;g.globalAlpha=.55;g.drawImage(e.it,p+Math.cos(t)*p,p+Math.sin(t)*p)}g.globalAlpha=1;
    g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${RAR[r]})`;g.fillRect(0,0,c.width,c.height);e.rim[r]={c,p}}
  if(C.size>80)C.clear();C.set(k,e);return e}
const GLOW={};function glow(r){if(GLOW[r])return GLOW[r];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);
  q.addColorStop(0,`rgba(${RAR[r]},.85)`);q.addColorStop(.45,`rgba(${RAR[r]},.32)`);q.addColorStop(1,`rgba(${RAR[r]},0)`);g.fillStyle=q;g.fillRect(0,0,64,64);return GLOW[r]=c}
/* first sight: remember a toss offset and push the drop off any drop it landed on */
let IT0=null;
function place(d,drops){d.p2={sx:(Math.random()-.5)*14,sy:-4-Math.random()*6,ph:Math.random()*6.283,sp:.9+Math.random()*.2};
  if(d.t>.6){d.p2.done=1}
  /* keep drops apart on screen, not on the map: an iso tile is twice as wide as it is tall, so items one tile apart
     front-to-back can still sit on top of each other. Each pair must clear an ellipse 34 px wide by 24 px tall (world px), 40 by 28 next to a sword (its diagonal box is the biggest);
     a drop is never moved more than 1.4 tiles from where it fell */
  const x0=d.x,y0=d.y,big=o=>o.s2=='sword'||which(o,IT0)=='sword';
  for(let it=0;it<16;it++){let mx=0,my=0,n=0;for(const o of drops){if(o===d||o.lay!==d.lay)continue;const RX=big(d)||big(o)?40:34,RY=big(d)||big(o)?28:24,dx=d.x-o.x,dy=d.y-o.y,sx=(dx-dy)*32,sy=(dx+dy)*16,e=Math.hypot(sx/RX,sy/RY);
      if(e<1){let ux=sx,uy=sy;if(e<.01){const a=Math.random()*6.283;ux=Math.cos(a)*RX;uy=Math.sin(a)*RY}const f=(1-e)/Math.max(e,.3);mx+=ux*f;my+=uy*f;n++}}
    if(!n)break;mx*=.55;my*=.55;d.x+=(mx/32+my/16)/2;d.y+=(my/16-mx/32)/2;const ex=d.x-x0,ey=d.y-y0,el=Math.hypot(ex,ey);if(el>1.4){d.x=x0+ex/el*1.4;d.y=y0+ey/el*1.4}}}
const T_FALL=.42,T_BNC=.18;
function draw(ctx,d,X,Y,time,IT,drops){if(!on||!ready)return false;const nm=which(d,IT);if(!nm)return false;const I=M.items[nm];if(!I)return false;
  if(!d.p2){IT0=IT;place(d,drops)}const P2=d.p2,t=d.t*P2.sp;
  /* height above ground and the sideways toss, both easing to zero */
  let z=0,ox=0,oy=0,land=-1;
  if(!P2.done){if(t<T_FALL){const u=t/T_FALL;z=Math.sin(u*Math.PI)*16*(1-u*.25);ox=P2.sx*(1-u);oy=P2.sy*(1-u)}
    else if(t<T_FALL+T_BNC){const u=(t-T_FALL)/T_BNC;z=Math.sin(u*Math.PI)*3;land=t-T_FALL}
    else if(t<T_FALL+T_BNC+.35)land=t-T_FALL;else P2.done=1}
  const k=ctx.getTransform().a||1,cw=S*I.h/I.bh,px=Math.max(8,Math.round(cw*k/2)*2),e=spr(nm,px);
  const x0=X+ox-cw*I.ax,y0=Y+oy-cw*I.ay,r=d.rar|0;
  /* ground: grade glow, then shadow (lighter and smaller while in the air) */
  if(r){const g=glow(r),pul=.82+.18*Math.sin(time*2.4+P2.ph),gw=(I.w+12)*pul,gh=gw*.42;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(r>=3?.4:.3)*(z?.5:1);ctx.drawImage(g,X+ox-gw/2,Y+oy-gh/2,gw,gh);ctx.restore()}
  {const a=Math.max(.25,1-z/22),s=1-z/60;ctx.save();ctx.globalAlpha=a;const sw=cw*s;ctx.drawImage(e.sh,X+ox-sw*I.ax,Y+oy-sw*I.ay+(cw-sw)*0,sw,sw);ctx.restore()}
  /* landing dust */
  if(land>=0&&land<.35){const u=land/.35;ctx.save();ctx.globalAlpha=.32*(1-u);ctx.fillStyle='#d8c6a0';for(let i=0;i<5;i++){const a=i/5*6.283+P2.ph,rr=4+u*9;ctx.beginPath();ctx.ellipse(X+Math.cos(a)*rr,Y+Math.sin(a)*rr*.45-u*2,1.6*(1-u*.5),1.1*(1-u*.5),0,0,6.283);ctx.fill()}ctx.restore()}
  /* light column for 영웅·전설: thin, faint, behind the item */
  if(r>=3&&!z){const hgt=r==4?46:34,a=(r==4?.26:.2)*(.75+.25*Math.sin(time*1.8+P2.ph));ctx.save();ctx.globalCompositeOperation='lighter';const q=ctx.createLinearGradient(0,Y-hgt,0,Y);q.addColorStop(0,`rgba(${RAR[r]},0)`);q.addColorStop(1,`rgba(${RAR[r]},${a})`);ctx.fillStyle=q;ctx.beginPath();ctx.ellipse(X,Y-hgt/2,4.5,hgt/2,0,0,6.283);ctx.fill();ctx.restore()}
  /* rim light + item */
  const yy=y0-z;
  if(r){const R=e.rim[r],sc=cw/px;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(r==1?.5:r==2?.55:.6)*(.85+.15*Math.sin(time*3+P2.ph));ctx.drawImage(R.c,x0-R.p*sc,yy-R.p*sc,R.c.width*sc,R.c.height*sc);ctx.restore()}
  ctx.drawImage(e.it,x0,yy,cw,cw);
  /* motes from 희귀 up: three or four tiny sparks rising slowly beside the item, never over its middle */
  if(r>=2&&!z){const n=r==4?4:3;ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const u=((time*.45+i/n+P2.ph)%1),sx=X+(i%2?1:-1)*(I.w*.42+2+i)+Math.sin(time*2+i)*1.5,sy=Y-2-u*(I.h+8),a=Math.sin(u*Math.PI)*.85;
      ctx.fillStyle=`rgba(${RAR[r]},${a})`;ctx.beginPath();ctx.arc(sx,sy,r==4?1.1:.9,0,6.283);ctx.fill()}ctx.restore()}
  return true}
window.DROP2={get on(){return on},draw,which};
})();
