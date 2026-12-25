/* B-035 바닥 귀한 장비 표시 (RAREMK). ?raremark=0 in the address turns it off (drops and plates exactly as before).
   Only two kinds of gear are marked; everything else on the ground is untouched, and the drop pictures themselves (DROP2, b459) are not changed:
   - rank 1 귀한 장비 (sky blue): the third column of ISLEDROP, the gear whose drop raises the "귀한 장비가 나왔어요!" notice (d.rr=1)
   - rank 2 옵션 장비 (violet): any gear in OPTDROP.OPT, from normal monsters and bosses alike
   Ground mark: a flat diamond (a map tile's own shape) drawn as four corner brackets under the item, hard 1-device-pixel-stepped lines with a
   dark line on each side so it reads on sand and on night grass. No glow, blur, light column or animation. It appears once the item has landed.
   Plate: rank colour text and frame, a small gem before the name. Marked plates take the spot next to their item first (drawDropLabels). */
/* B-153 수정안 (?raremark=one, 승인 전 기본 꺼짐): 아이템 등급을 두지 않는 원칙에 맞춘 한 가지 표시. 모든 장비가 같은 상아색 바닥 표시를 쓰고,
   이름표는 원래의 장비 이름표 그대로(보석과 등급 색 없음). 주문서는 표시 없음 */
(()=>{
const one=/[?&]raremark=one(&|$)/.test(location.search);
const on=!/[?&]raremark=0(&|$)/.test(location.search);
const LINE=[null,[92,196,255],[222,132,255],[255,232,184]],NIGHT=[null,[140,240,255],[255,140,245],[255,246,214]],TEXT=[null,'#9fdcff','#eebcff'],EDGE=[null,'#5cc4ff','#de84ff'];
/* 0 none, 1 귀한 장비, 2 옵션 장비 */
function rank(d,OPT){if(!on||one||d.k!='item')return 0;return OPT.has(d.it)?2:d.rr?1:0}
const RX=24.6,RY=12.3,C=new Map();
/* one small canvas per rank, zoom and night step, then a single drawImage per marked drop */
function spr(r,k,nk){const key=r+'|'+k.toFixed(3)+'|'+nk;let c=C.get(key);if(c)return c;
  const lw=Math.max(2,Math.round(1.5*k))*1.1,pad=Math.ceil(lw)+3,rx=Math.round(RX*k),ry=Math.round(RY*k);c=document.createElement('canvas');c.width=(rx+pad)*2;c.height=(ry+pad)*2;
  const g=c.getContext('2d'),cx=rx+pad,cy=ry+pad,f=.4;g.lineJoin='miter';g.lineCap='butt';
  const P=[[0,-ry],[rx,0],[0,ry],[-rx,0]],path=e=>{g.beginPath();for(let i=0;i<4;i++){const[a,b]=P[i],p=P[(i+3)%4],n=P[(i+1)%4],F=f+e;
    g.moveTo(cx+a+(p[0]-a)*F,cy+b+(p[1]-b)*F);g.lineTo(cx+a,cy+b);g.lineTo(cx+a+(n[0]-a)*F,cy+b+(n[1]-b)*F)}};
  /* the night tint is laid over the world later, so the line is lifted at night (NIGHT) to keep its daytime strength,
     and the violet leans to pink there because the tint turns it blue */
  const col=LINE[r].map((v,i)=>Math.round(v+(NIGHT[r][i]-v)*nk));
  path(.03);g.lineWidth=lw+2;g.strokeStyle='rgba(16,10,20,.85)';g.stroke();path(0);g.lineWidth=lw;g.strokeStyle=`rgb(${col})`;g.stroke();
  if(C.size>40)C.clear();C.set(key,c);return c}
function draw(ctx,X,Y,r,t){if(!r||t<.5)return;const T=ctx.getTransform(),k=T.a||1,nk=window.DAYNIGHT?Math.round((DAYNIGHT.k||0)*4)/4:0,c=spr(r,k,nk);
  /* placed on whole device pixels so the lines stay hard */
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(c,Math.round(T.e+X*k-c.width/2),Math.round(T.f+(Y-1)*k-c.height/2));ctx.restore()}
/* the small gem before the name, s = half height */
function gem(ctx,x,y,s,r){ctx.fillStyle=EDGE[r];ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.8,y);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.8,y);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x,y);ctx.lineTo(x-s*.8,y);ctx.closePath();ctx.fill()}
/* the ground mark of a drop: its rank's, or the one shared mark (3) for every piece of gear */
function mark(d,scroll){return one?scroll?0:3:d.rk||0}
/* how much the marks of two drops overlap, in screen px (0 = clear). On the map the diamond is a square of side RX/32 + a small gap,
   so the test is a plain box test in tiles. fieldfx/drop2.js place() uses it to set marked drops apart */
const SIDE=RX/32+.06;function over(ax,ay,bx,by){const w=SIDE-Math.abs(ax-bx),h=SIDE-Math.abs(ay-by);return w>0&&h>0?w*h*1024:0}
window.RAREMK={on,one,mark,over,rank,draw,gem,TEXT,EDGE};
})();
