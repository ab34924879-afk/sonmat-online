/* 바닥 드롭 그림 2차 (DROP3), 기본 켜짐. ?drop3=0 이면 이 기기에서 꺼지고 빌드 459 그림(fieldfx/drop2.js)이 그대로 나옴, ?drop3=1 이면 다시 켜짐
   - 금화, 물약, 주문서, 장비를 모두 작고 단정하게. 상자 그림 대신 장비마다 가방에서 보는 자기 그림이 바닥에 놓임
   - 많이 쌓이면(보이는 금화와 물약이 CROWD개 초과) 금화와 물약 이름표를 쉬게 함. 장비와 주문서 이름표는 늘 보임. PC는 마우스를 올린 것도 보임
   - 줍는 거리, 마우스 판정, 드롭 확률은 바꾸지 않음. 등급 색이나 빛은 없음
   Each picture is shrunk once per zoom and night step and copied on whole device pixels, one drawImage per lying drop. */
(()=>{
let on=true;try{const q=/[?&]drop3=([01])\b/.exec(location.search);if(q)localStorage.setItem('af-drop3',q[1]);on=localStorage.getItem('af-drop3')!=='0'}catch(e){}
const A=window.DROPART3;if(!on||!A){window.DROP3={on:false};return}
const CROWD=8,CALM=4,Z=.72;/* Z: 운영자가 고른 크기 (SIZE와 SLOT에 곱함) */
const load=src=>{const i=new Image();i.ok=0;i.onload=()=>{i.ok=1};i.onerror=()=>{i.ok=-1};i.src=src;return i};
const own=load('art/drops/drops3.webp?v=694');let gear=null;
/* drawn size in world px (the hero is about 58 tall): the longer side of the picture */
const SIZE={gold1:9.4,gold2:10.4,gold3:12.6,mp:12,anti:12,hp0:10.2,hp1:11,hp2:11,hp3:11,spd:11,spd0:10.2,scroll:12.4};
const SLOT={w:18.6,sh:13.2,h:11,a:14.4,s:11.6,p:12.8,b:11,g:11,c:13.6,u:12,r:7.4,n:9.4,e:8.2};
const CONSP={enh:'s_enh',aenh:'s_aenh',jenh:'s_jenh',benh:'s_benh',baenh:'s_baenh',bjenh:'s_bjenh',wsafe:'s_safe',asafe:'s_safe',jsafe:'s_safe',hp0:'hp0',hp:'hp1',hp2:'hp2',hp3:'hp3',mp:'mp',spd:'spd',spd0:'spd0',anti:'anti'};
/* what a drop looks like: {id, src image, rect or null for the whole image, size, lie} */
const INF=new Map();
function info(d,W){const id=d.k=='gold'?(d.n>=500?'gold3':d.n>=50?'gold2':'gold1'):d.k=='pot'?'hp'+(d.g??1):d.k=='mpot'?'mp':d.k=='spot'?'spd':d.k=='spot0'?'spd0':d.k=='anti'?'anti':d.k=='item'?CONSP[W.base(d.it)]||'i:'+W.base(d.it):null;
  if(!id)return null;let I=INF.get(id);if(I)return I;
  if(A[id])I={id,im:own,r:A[id],s:SIZE[id]||SIZE.scroll,lie:id[0]=='s'&&id[1]=='_'};
  else if(id.slice(0,2)=='i:'){const b=id.slice(2),it=W.item(b),at=W.at(b);let s=it?SLOT[it.slot]||SLOT[String(it.slot)[0]]||11.6:11;
    if(it&&it.slot=='w')s=it.dagger?13.4:it.kind=='orb'||it.kind=='book'?10.4:it.hands==2||it.kind=='bow'||it.kind=='staff'?22:18.6;else if(/^of_/.test(b))s=10.4;
    const lie=!!it&&it.slot!='h'&&!/^of_orb/.test(b);
    if(at!=null){gear=gear||load('ui/hq/items.webp?v=423');I={id,im:gear,r:[at%16*112,(at/16|0)*112,112,112],s,lie,trim:1}}
    else{const v=W.svg(b);if(!v)return null;I={id,im:load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(v)),r:[0,0,128,128],s,lie,trim:1}}}
  else return null;
  INF.set(id,I);return I}
/* a picture cut to its painted edge, full size */
function cut(I){if(I.src)return I.src;let[x,y,w,h]=I.r;const c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(I.im,x,y,w,h,0,0,w,h);
  if(!I.trim)return I.src=c;const a=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(a[(j*w+i)*4+3]>60){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
  if(x1<x0)return I.src=c;const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d',{willReadFrequently:true}).drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);return I.src=o}
/* lying things are seen at a slant, so they are a little flatter than in the bag */
const dim=I=>{const c=cut(I),q=I.lie?.86:1,m=I.s*Z/Math.max(c.width,c.height*q);return[c.width*m,c.height*q*m]};
/* the picture halved n times. The steps are drawn on the graphics card (a card shrinks 5 to 12 % crisper than memory does), and taking the result back makes the page wait for
   the card (15 to 60 ms at the first coin). b750: so each step is taken back once and kept in memory: a new zoom or night step starts from it, and for the common drops it is done
   before play (early). The pixels are the same. ?dropkeep=0 = taken back each time, as before */
const KEEP=!/[?&]dropkeep=0\b/.test(location.search);
function half(I,n){const L=I.lv=I.lv&&KEEP?I.lv:[cut(I)],k=L.length;for(let i=k;i<=n;i++){const c=L[i-1],o=document.createElement('canvas');o.width=Math.ceil(c.width/2);o.height=Math.ceil(c.height/2);const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,o.width,o.height);L.push(o)}
  if(KEEP)for(let i=k;i<=n;i++){const o=L[i],m=document.createElement('canvas');m.width=o.width;m.height=o.height;m.getContext('2d',{willReadFrequently:true}).drawImage(o,0,0);L[i]=m;o.width=0}return L[n]}
const C=new Map(),STW=!/[?&]stalldrop=0\b/.test(location.search);
const cacheKey=(I,k,nk)=>I.id+'|'+k.toFixed(3)+'|'+nk;
function spr(I,k,nk){const key=cacheKey(I,k,nk);let e=C.get(key);if(e){if(STW){C.delete(key);C.set(key,e)}return e;}let c=cut(I);const[dw,dh]=dim(I),w=Math.max(4,Math.round(dw*k)),h=Math.max(4,Math.round(dh*k));
  let cw=c.width,ch=c.height,hn=0;while(cw/2>=w&&ch/2>=h){hn++;cw=Math.ceil(cw/2);ch=Math.ceil(ch/2)}c=half(I,hn);
  const P=2,o=document.createElement('canvas'),ow=o.width=w+P*2,oh=o.height=h+P*2,g=o.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,P,P,w,h);
  /* sharpen, a little more colour, night lift, then one hard dark pixel around the shape (and a faint pale one outside it at night) */
  const D=g.getImageData(0,0,ow,oh),a=D.data,b=new Uint8ClampedArray(a),L=1.1+.55*nk,M=new Uint8Array(ow*oh);
  for(let i=0;i<M.length;i++)M[i]=b[i*4+3]>110?1:0;
  for(let y=1;y<oh-1;y++)for(let x=1;x<ow-1;x++){const p=y*ow+x,i=p*4;if(!M[p])continue;const inn=M[p-1]&&M[p+1]&&M[p-ow]&&M[p+ow];for(let j=0;j<3;j++){const v=b[i+j];a[i+j]=inn?v+(v-(b[i-4+j]+b[i+4+j]+b[i-ow*4+j]+b[i+ow*4+j])/4)*.8:v}const m=(a[i]+a[i+1]+a[i+2])/3;for(let j=0;j<3;j++)a[i+j]=(m+(a[i+j]-m)*1.18)*L;a[i+3]=255}
  const near=(m,x,y)=>(x>0&&m[y*ow+x-1])||(x<ow-1&&m[y*ow+x+1])||(y>0&&m[y*ow-ow+x])||(y<oh-1&&m[y*ow+ow+x]),R=new Uint8Array(M);
  for(let y=0;y<oh;y++)for(let x=0;x<ow;x++){const p=y*ow+x,i=p*4;if(M[p])continue;if(near(M,x,y)){a[i]=20;a[i+1]=13;a[i+2]=8;a[i+3]=225;R[p]=1}else a[i+3]=0}
  if(nk)for(let y=0;y<oh;y++)for(let x=0;x<ow;x++){const p=y*ow+x,i=p*4;if(!R[p]&&near(R,x,y)){a[i]=236;a[i+1]=226;a[i+2]=200;a[i+3]=Math.round(95*nk)}}
  g.putImageData(D,0,0);
  /* ground shadow in the same small canvas size: the shape itself for lying things, a flat ellipse for standing ones */
  const s=document.createElement('canvas'),q=Math.max(1,Math.round(k*.9));s.width=ow+q*2+2;s.height=oh+q*2+2;const G=s.getContext('2d');
  if(I.lie){G.globalAlpha=.42;for(const[u,v]of[[q,q],[q+1,q],[q,q+1],[q+1,q+1]]){G.globalAlpha=.16;G.drawImage(o,u,v)}G.globalAlpha=1;G.globalCompositeOperation='source-in';G.fillStyle='#080603';G.fillRect(0,0,s.width,s.height)}
  else{G.fillStyle='rgba(8,6,3,.2)';for(const f of[1,.8,.58]){G.beginPath();G.ellipse(P+w*.5+q*.8,P+h-h*.04,w*.56*f,Math.max(2,w*.2*f),0,0,7);G.fill()}}
  /* the lying drop: shadow and picture together */
  const m=document.createElement('canvas');m.width=s.width;m.height=s.height;const mg=m.getContext('2d');mg.globalAlpha=1-.35*nk;mg.drawImage(s,0,0);mg.globalAlpha=1;mg.drawImage(o,0,0);
  e={o,s,m,ax:P+w/2,ay:P+(I.lie?h*.55:h*.96)};
  if(C.size>=160){if(STW)C.delete(C.keys().next().value);else C.clear()}C.set(key,e);return e}
/* GR-05 B-320: prepare only the common atlas drops, one exact sprite per idle callback.
   One takes about 1 ms. A 120 Hz screen never has 8 ms to spare, so 3 ms is enough, and after 250 ms without a gap one is made anyway;
   a cold miss still takes the original synchronous path.
   Never queue gear/SVG loads or change drop placement, pickup or visibility. */
const warmIds=['gold1','gold2','gold3','hp1','hp0','mp','hp2','hp3','anti','spd','spd0'];
/* b750: the halved pictures of the common drops, one each time the page is idle, from a second after the sheet came in (the title screen) */
const info0=id=>{let I=INF.get(id);if(!I){I={id,im:own,r:A[id],s:SIZE[id]||SIZE.scroll,lie:false};INF.set(id,I)}return I};
if(KEEP&&typeof requestIdleCallback=='function'){let n=0;const early=()=>{if(own.ok<0)return;if(own.ok)try{const id=warmIds[n++];if(id&&A[id]){const[,,w,h]=A[id];half(info0(id),Math.floor(Math.log2(Math.max(w,h)/5)))}}catch(e){}if(n<warmIds.length)setTimeout(()=>requestIdleCallback(early,{timeout:1000}),own.ok?60:500)};setTimeout(early,1000)}
const warmState={k:0,nk:0,allowed:false,now:0};let warmPending=false,warmAt=-Infinity;
function warm(k,allowed){
  if(!STW||typeof requestIdleCallback!='function')return;
  const now=performance.now(),nk=window.DAYNIGHT?Math.round((DAYNIGHT.k||0)*4)/4:0;
  warmState.k=k;warmState.nk=nk;warmState.allowed=allowed;warmState.now=now;
  if(!allowed||document.hidden||own.ok!==1||!Number.isFinite(k)||k<=0||warmPending||now-warmAt<120||C.size>=144)return;
  warmAt=now;/* throttle attempts, even when no work or deadline is too short */
  const id=warmIds.find(id=>A[id]&&!C.has(cacheKey({id},k,nk)));if(!id)return;
  warmPending=true;requestIdleCallback(deadline=>{
    warmPending=false;const q=warmState,t=performance.now();
    if(!q||!q.allowed||document.hidden||t-q.now>100||q.k!==k||q.nk!==nk||
       !deadline.didTimeout&&deadline.timeRemaining()<3||C.size>=144||own.ok!==1||
       navigator.scheduling?.isInputPending?.())return;
    const I=info0(id);if(!C.has(cacheKey(I,k,nk)))spr(I,k,nk)
  },{timeout:250})
}
/* picture box in world px around the ground point */
function box(o,x,y,W){const X=(x-y)*32,Y=(x+y)*16,I=info(o,W);let w=13,h=13,l=0;if(I&&I.im.ok>0){[w,h]=dim(I);l=I.lie}else if(I){w=h=I.s*Z;l=I.lie}const t=l?.55:.96;return[X-w/2,Y-h*t,X+w/2,Y+h*(1-t)]}
/* first sight: toss offset, and the nearest free spot so that pictures do not lie on each other. Same limits as drop2: at most 1.4 tiles, only where the hero can stand */
function place(d,drops,W){d.p3={sx:(Math.random()-.5)*14,sy:-4-Math.random()*6,ph:Math.random()*6.283,sp:.9+Math.random()*.2,done:d.t>.6};
  const ok=d.pk?null:W.ok;if(ok&&!ok(d.x,d.y))return;const mk=d.gr&&window.GEARMK&&GEARMK.on,x0=d.x,y0=d.y,B=[],G=[];
  for(const o of drops)if(o!==d&&o.lay===d.lay&&Math.abs(o.x-x0)<5&&Math.abs(o.y-y0)<5){B.push(box(o,o.x,o.y,W));if(mk&&o.gr)G.push(o)}if(!B.length)return;
  const score=(x,y)=>{const q=box(d,x,y,W);let s=0;for(const b of B){const w=Math.min(q[2],b[2])-Math.max(q[0],b[0])+2,h=Math.min(q[3],b[3])-Math.max(q[1],b[1])+2;if(w>0&&h>0)s+=w*h}for(const o of G)s+=GEARMK.over(x,y,o.x,o.y);return s};
  let bx=x0,by=y0,bs=score(x0,y0);if(!bs)return;
  for(let r=.1;r<=1.401&&bs;r+=.1){const n=Math.max(8,Math.round(r*28)),a0=Math.random()*6.283;for(let k=0;k<n;k++){const a=a0+k/n*6.283,x=x0+Math.cos(a)*r,y=y0+Math.sin(a)*r;if(ok&&!ok(x,y))continue;const s=score(x,y);if(s<bs){bs=s;bx=x;by=y;if(!s)break}}}
  d.x=bx;d.y=by}
const T1=.42,T2=.18,one=(x,c,a,b)=>atlDraw(x,c,0,0,c.width,c.height,a,b,c.width,c.height,1);
function draw(ctx,d,X,Y,drops,W){const I=info(d,W);if(!I||I.im.ok<0)return false;
  if(!d.p3){place(d,drops,W);[X,Y]=W.iso(d.x,d.y)}if(I.im.ok<1)return true;
  const T=ctx.getTransform(),k=T.a||1,nk=window.DAYNIGHT?Math.round((DAYNIGHT.k||0)*4)/4:0,e=spr(I,k,nk),q=d.p3,t=d.t*q.sp;
  let z=0,ox=0,oy=0,dust=0;if(!q.done){if(t<T1){const u=t/T1;z=Math.sin(u*Math.PI)*14*(1-u*.25);ox=q.sx*(1-u);oy=q.sy*(1-u)}else if(t<T1+T2){z=Math.sin((t-T1)/T2*Math.PI)*2.5;dust=t-T1}else if(t<T1+.3)dust=t-T1;else q.done=true}
  const gx=Math.round(T.e+(X+ox)*k-e.ax),gy=Math.round(T.f+(Y+oy)*k-e.ay);ctx.save();ctx.setTransform(1,0,0,1,0,0);
  if(z>.05){ctx.globalAlpha*=.7;one(ctx,e.s,gx,gy);ctx.globalAlpha=1;one(ctx,e.o,gx,Math.round(gy-z*k))}else one(ctx,e.m,gx,gy);ctx.restore();
  if(dust){const u=dust/.3;if(u<1){ctx.save();ctx.globalAlpha=.28*(1-u);ctx.fillStyle='#d8c6a0';ctx.beginPath();for(let i=0;i<4;i++){const a=i/4*6.283+q.ph,r=3+u*6,x=X+Math.cos(a)*r,y=Y+Math.sin(a)*r*.45-u*2;ctx.moveTo(x+1.1,y);ctx.ellipse(x,y,1.1,.8,0,0,6.283)}ctx.fill();ctx.restore()}}
  return true}
/* name plates: true when this drop's plate should rest. n: coins and potions on screen */
let calm=true;const count=n=>{if(n>CROWD)calm=false;else if(n<=CALM)calm=true};
/* name plate letters, in world px: 72% of the old size, but never under 7.2 px on a phone screen, where Hangul starts to clog */
const font=(old,zm)=>Math.max(old*Z,7.2/zm);
window.DROP3={on,Z,font,draw,count,warm:STW?warm:null,rest:(d,hov)=>!calm&&d.k!='item'&&d!==hov,info};
})();
