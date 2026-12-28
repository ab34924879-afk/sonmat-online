/* B-153 장비 바닥 표시 (GEARMK), 운영자 승인 2026-12-25. ?gearmark=0 in the address turns the ground mark off.
   손맛 온라인에는 아이템 등급이 없다. 모든 장비가 같은 상아색(#E8DEC5) 하나를 쓰고, 얻기 어려운 장비도 색·발광·테두리로 구분하지 않는다.
   (하늘색·보라색으로 나누던 빌드 535의 fieldfx/raremark.js 는 보관만 하고 불러오지 않는다)
   Ground mark: a flat diamond (a map tile's own shape) drawn as four corner brackets under the item, hard lines with a dark line on each side,
   so it reads on sand and on night grass. No glow, blur, light column or animation. It appears once the item has landed. Gear only, not scrolls. */
(()=>{
const on=!/[?&]gearmark=0(&|$)/.test(location.search),INK='#E8DEC5';
/* the night tint is laid over the world later, so the line is lifted at night to keep its daytime strength */
const DAY=[232,222,197],NIGHT=[255,250,232],MZ=window.DROP3&&DROP3.on?.76:1,RX=24.6*MZ,RY=12.3*MZ,C=new Map();
/* one small canvas per zoom and night step, then a single drawImage per drop */
function spr(k,nk){const key=k.toFixed(3)+'|'+nk;let c=C.get(key);if(c)return c;
  const lw=Math.max(2,Math.round(1.5*k))*1.1,pad=Math.ceil(lw)+3,rx=Math.round(RX*k),ry=Math.round(RY*k);c=document.createElement('canvas');c.width=(rx+pad)*2;c.height=(ry+pad)*2;
  const g=c.getContext('2d'),cx=rx+pad,cy=ry+pad,f=.4;g.lineJoin='miter';g.lineCap='butt';
  const P=[[0,-ry],[rx,0],[0,ry],[-rx,0]],path=e=>{g.beginPath();for(let i=0;i<4;i++){const[a,b]=P[i],p=P[(i+3)%4],n=P[(i+1)%4],F=f+e;
    g.moveTo(cx+a+(p[0]-a)*F,cy+b+(p[1]-b)*F);g.lineTo(cx+a,cy+b);g.lineTo(cx+a+(n[0]-a)*F,cy+b+(n[1]-b)*F)}};
  path(.03);g.lineWidth=lw+2;g.strokeStyle='rgba(16,10,20,.85)';g.stroke();path(0);g.lineWidth=lw;g.strokeStyle=`rgb(${DAY.map((v,i)=>Math.round(v+(NIGHT[i]-v)*nk))})`;g.stroke();
  if(C.size>20)C.clear();C.set(key,c);return c}
function draw(ctx,X,Y,t){if(t<.5)return;const T=ctx.getTransform(),k=T.a||1,nk=window.DAYNIGHT?Math.round((DAYNIGHT.k||0)*4)/4:0,c=spr(k,nk);
  /* placed on whole device pixels so the lines stay hard */
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(c,Math.round(T.e+X*k-c.width/2),Math.round(T.f+(Y-1)*k-c.height/2));ctx.restore()}
/* how much the marks of two drops overlap, in screen px (0 = clear). On the map the diamond is a square of side RX/32 + a small gap,
   so the test is a plain box test in tiles. fieldfx/drop2.js place() uses it to set marked drops apart */
const SIDE=RX/32+.06;function over(ax,ay,bx,by){const w=SIDE-Math.abs(ax-bx),h=SIDE-Math.abs(ay-by);return w>0&&h>0?w*h*1024:0}
window.GEARMK={on,INK,over,draw,range:SIDE};
})();
