/* 손맛 온라인 · 떠 있는 안내 상자의 빈자리 찾기 (시험 ?sqpack=1 에서만 쓰인다. 스스로는 아무것도 하지 않는다)
   put(상자, {hard, soft, widths, near, gap}): 화면을 6px 칸으로 훑어, hard(절대 가리면 안 되는 것)와 하나도 겹치지 않는 자리 가운데 soft(되도록 피할 것)를 가장 적게 가리는 곳에 둔다.
     widths: 넓은 것부터 차례로 재 본다. near: [x,y] 되도록 가까이 있을 곳(0~1). 돌려주는 값: 가린 hard 넓이(0이면 빈자리를 찾은 것)
   hard, soft 의 원소는 CSS 선택자, 요소, {left,top,right,bottom} 또는 [그중 하나, 무게] */
window.FREESPOT=(()=>{'use strict';
const vis=r=>r&&r.right-r.left>2&&r.bottom-r.top>2&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
function rects(L){const o=[];for(const it of L){const[q,w]=Array.isArray(it)?it:[it,1];const E=typeof q=='string'?document.querySelectorAll(q):[q];
  for(const e of E){if(!e)continue;if(e.nodeType&&(!e.getClientRects().length||getComputedStyle(e).visibility=='hidden'))continue;const r=e.nodeType?e.getBoundingClientRect():e;if(vis(r))o.push([r.left,r.top,r.right,r.bottom,w])}}return o}
const over=(L,x,y,w,h,g)=>{let s=0;for(const r of L){const a=Math.min(x+w+g,r[2])-Math.max(x-g,r[0]),b=Math.min(y+h+g,r[3])-Math.max(y-g,r[1]);if(a>0&&b>0)s+=a*b*r[4]}return s};
let probe=null;/* 노치와 둥근 모서리 */
function safe(){if(!probe){probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';document.body.append(probe)}
  const s=getComputedStyle(probe),n=k=>parseFloat(s['padding'+k])||0;return[n('Left')+4,n('Top')+4,innerWidth-n('Right')-4,innerHeight-n('Bottom')-4]}
/* 화면 한가운데에 서 있는 캐릭터 둘레 */
const hero=()=>{const c=document.getElementById('cv')||document.querySelector('canvas'),d=document.getElementById('dock'),b=d&&d.offsetParent!==null||d&&d.getBoundingClientRect().height?d.getBoundingClientRect().top:innerHeight,x=innerWidth/2,y=(b>innerHeight*.4?b:innerHeight)/2;return{left:x-24,right:x+24,top:y-44,bottom:y+16}};
function put(o,{hard=[],soft=[],widths=[300],near=[.5,0],gap=2}){const H=rects(hard),S=rects(soft),[L,T,R,B]=safe();let best=null;
  for(const w0 of widths){const w=Math.min(w0,R-L);o.style.width=w+'px';const h=o.offsetHeight;if(h>B-T)continue;
    for(let y=T;;y=Math.min(y+6,B-h)){for(let x=L;;x=Math.min(x+6,R-w)){const a=over(H,x,y,w,h,gap),c=a*1e4+over(S,x,y,w,h,0)+Math.hypot((x+w/2)/innerWidth-near[0],(y+h/2)/innerHeight-near[1])*300;if(!best||c<best.c)best={c,a,x,y,w};if(x>=R-w)break}if(y>=B-h)break}
    if(best&&!best.a)break}
  if(!best)return 1e9;o.style.width=best.w+'px';o.style.left=Math.round(best.x)+'px';o.style.top=Math.round(best.y)+'px';return best.a}
/* 지금 자리가 여전히 비어 있는가 (다시 찾아야 하는지 볼 때) */
const hit=(o,hard)=>{const r=o.getBoundingClientRect();return over(rects(hard),r.left,r.top,r.width,r.height,0)};
/* 떠 있는 동안 지켜본다: 화면을 돌리거나 조작부가 움직이면 그 화면이 그려지기 전에 먼저 숨기고, 조작부가 STILL ms 동안 가만히 있으면 새 자리를 찾아 다시 보인다.
   빈자리가 없으면 숨긴 채 기다린다(fold(true)). 자리가 생기면 fold(false) 뒤에 보인다. 가리면서 보이는 때는 없다
   hard(): 지금 가리면 안 되는 것, place(): 자리를 찾아 놓고 가린 넓이를 돌려줌, back(): 숨었다가 다시 보인 때 */
const STILL=140;
function guard(o,{hard,place,fold=()=>{},back=()=>{},skip=()=>false}){let off=false,at=performance.now(),last='',none=false,raf=0,dead=false;
  const hide=()=>{if(!off){off=true;o.classList.add('fsOff');o.style.visibility='hidden'}},show=()=>{if(off){off=false;o.classList.remove('fsOff');o.style.visibility='';back()}};
  const turn=()=>{if(skip())return;at=performance.now();last='';hide()};
  const look=()=>{const H=rects(hard()),z=innerWidth+'x'+innerHeight+'|'+H.map(r=>r.slice(0,4).map(Math.round).join()).join(';'),n=performance.now(),b=o.getBoundingClientRect();if(z!==last){last=z;at=n;none=false}
    if(!off&&(over(H,b.left,b.top,b.width,b.height,0)>.5||b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1))hide();
    if(off&&!none&&n-at>=STILL){if(place()>0){none=true;fold(true)}else{fold(false);show()}}};
  const tick=()=>{if(dead)return;raf=requestAnimationFrame(tick);if(!o.isConnected||skip())return;look()};
  const ro=new ResizeObserver(()=>{if(!dead&&!skip()&&o.isConnected)look()});for(const i of['dock','mapbox','tCtl','pad','tgt']){const e=document.getElementById(i);if(e)ro.observe(e)}/* 그리기 직전에 바뀐 것도 놓치지 않는다 */
  addEventListener('resize',turn);addEventListener('orientationchange',turn);tick();
  return{stop(){dead=true;cancelAnimationFrame(raf);ro.disconnect();removeEventListener('resize',turn);removeEventListener('orientationchange',turn);if(off){o.classList.remove('fsOff');o.style.visibility=''}},get off(){return off}}}
return{put,hit,hero,guard}})();
