/* 손맛 온라인 · 배와 비행선 그림 (VEHART)
   The passenger ships (솔빛 해협 여객선, 바람항 배) and the airship, painted in the heroes' hand-drawn style
   (art/veh/ship.webp, air.webp, anchors in art/veh/meta.js; built by tools/build_vehart.py).
   Eight headings come from five painted views (the other three are mirrored). The heading snaps to the nearest of the eight
   with a little hysteresis, and a turn swaps to the new view at once while the old one fades out under it within 0.15 s.
   index.html's drawBoat / drawAirship keep their water, wake, foam, clouds and shadow and call VEHART.draw for the vessel itself;
   without the art (or with ?vehart=0) the old drawn models stay. Routes, timetables, boarding and deck walking are untouched. */
(function(){'use strict';
let off=false;try{off=new URLSearchParams(location.search).get('vehart')==='0'||localStorage.getItem('af-vehart')==='0'}catch(e){}
/* art v2: the same views repainted at twice the size (ship2.webp, air2.webp, meta2.js; tools/build_veh2.py). ?vehart=1 shows the b445 pictures */
let one=false;try{one=new URLSearchParams(location.search).get('vehart')==='1'}catch(e){}
const V2=!one&&window.VEHART_META2,M=V2||window.VEHART_META;if(off||!M){window.VEHART=null;return}
const S=M.S||1.25,ART={};
/* world heading index k (0 = +x, which is screen lower-right; steps of 45 degrees clockwise on screen) -> [view, mirrored] */
const MAP={ship:[['SW',1],['S',0],['SW',0],['W',0],['NE',1],['N',0],['NE',0],['W',1]],
           air:[['SE',0],['S',0],['SE',1],['E',1],['NE',1],['N',0],['NE',0],['E',0]]};
function load(kind){const im=new Image();im.decoding='async';
  im.onload=()=>{const L={};for(const nm in M[kind]){const m=M[kind][nm],c=document.createElement('canvas');c.width=m[2];c.height=m[3];
      c.getContext('2d').drawImage(im,m[0],m[1],m[2],m[3],0,0,m[2],m[3]);L[nm]={c,w:m[2]/S,h:m[3]/S,ax:m[4]/S,ay:m[5]/S}}ART[kind]=L};
  im.onerror=()=>console.warn('VEHART: art missing',kind);im.src='art/veh/'+kind+(V2?'2.webp?v=541':'.webp?v=445')}
load('ship');load('air');
const ST={};
function viewOf(id,hx,hy,now){const a=Math.atan2(hy,hx),s=ST[id]||(ST[id]={k:null,pk:null,t:0});
  let k=((Math.round(a/(Math.PI/4))%8)+8)%8;
  if(s.k!=null&&k!==s.k){let d=a-s.k*Math.PI/4;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<Math.PI/8+.1)k=s.k}
  if(k!==s.k){s.pk=s.k;s.k=k;s.t=now}return s}
function blit(ctx,L,kind,k,X,Y,al){const[nm,fl]=MAP[kind][k],v=L[nm];if(!v)return;ctx.save();ctx.globalAlpha*=al;ctx.translate(X,Y);if(fl)ctx.scale(-1,1);
  ctx.drawImage(v.c,-v.ax,-v.ay,v.w,v.h);ctx.restore()}
/* X,Y: screen point of the deck spot (where the game stands the rider). Returns false while the art is not ready */
function draw(ctx,kind,id,X,Y,hx,hy){const L=ART[kind];if(!L)return false;const now=performance.now()/1000,s=viewOf(kind+id,hx,hy,now),f=Math.min(1,(now-s.t)/.15);
  /* the old view fades out fast (under the new one) so its sails never linger as a ghost */
  ctx.imageSmoothingQuality='high';if(s.pk!=null&&f<1)blit(ctx,L,kind,s.pk,X,Y,(1-f)*(1-f));blit(ctx,L,kind,s.k,X,Y,1);return true}
/* the painted keel direction (unit world vector) the vessel shows now, so the deck walk frame matches the picture */
function head(kind,id){const s=ST[kind+id];if(!s||s.k==null||!ART[kind])return null;const a=s.k*Math.PI/4;return[Math.cos(a),Math.sin(a)]}
window.VEHART={draw,head,ready:k=>!!ART[k]};
})();
