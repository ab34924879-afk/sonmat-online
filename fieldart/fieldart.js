/* 손맛 온라인 · 그림 필드 소품 (FIELDART). Painted trees, rocks, standing stones, shrubs, grass tufts and flowers in the same
   hand-painted style as the drawn heroes. Art: art/field/*.webp (one row of objects per file), anchors in art/field/meta.js.
   FIELDART.patch(list, cats) swaps the canvas and anchor of existing sprite objects in place once the art has loaded,
   so drawObj and the tree sway keep working unchanged. FIELDART.stamp(g, cat, i, x, y, h) draws one object with its foot at x,y
   and height h (game px) into the baked ground. Off: ?fieldart=0 or localStorage af-fieldart=0. Nothing here touches save data. */
(function(){'use strict';
let off=false;try{off=new URLSearchParams(location.search).get('fieldart')==='0'||localStorage.getItem('af-fieldart')==='0'}catch(e){}
const META=window.FIELDART_META;if(off||!META){window.FIELDART=null;return}
const S=2,IMG={},WAIT=[];let left=0,ready=false;
const FA={ready:false,cells:{}};
function done(){ready=FA.ready=true;for(const f of WAIT.splice(0))try{f()}catch(e){console.warn('FIELDART',e)}}
/* big one-place art (the desert and snow towns' buildings) loads only when it is first drawn: FA.want(cat) */
/* the fire island's set (fvolc, fcol, fcliff...) loads in the background once the rest is in, so the start is not held up */
const FIRE=c=>/^f(volc|col|tree|bone|nest|vent|rock|cliff)$/.test(c),LAZY=c=>/^(dbld|dwell|sbld|tbld)/.test(c)||FIRE(c)||/^fcrack/.test(c)&&c!=(window.FIREART&&window.FIRECRK);/* only the floor cracks in use, and before the ground is repainted */
function load(cat,cb){const im=new Image();im.decoding='async';
  im.onload=()=>{IMG[cat]=im;FA.cells[cat]=META[cat].map(m=>{const c=document.createElement('canvas');c.width=m[2];c.height=m[3];c.getContext('2d').drawImage(im,m[0],m[1],m[2],m[3],0,0,m[2],m[3]);
      return{c,w:m[2]/S,h:m[3]/S,fx:m[4]/S,fy:m[5]/S,an:m[6],len:m[7]}});cb()};
  im.onerror=()=>{console.warn('FIELDART: missing',cat);cb()};
  im.src='art/field/'+cat+'.webp?v=3'}
for(const cat in META){if(LAZY(cat))continue;left++;load(cat,()=>{if(!--left)done()})}
const ASKED={};
FA.want=cat=>{if(FA.cells[cat])return FA.cells[cat];if(!ASKED[cat]&&META[cat]){ASKED[cat]=1;load(cat,()=>{})}return null};
FA.onReady=f=>{if(ready)f();else WAIT.push(f)};
FA.n=cat=>FA.cells[cat]?FA.cells[cat].length:0;
/* list: sprite objects {c,w,h,ax,ay}; cats: one category for all, or one per entry */
FA.patch=function(list,cats){if(!list)return;list.forEach((s,i)=>{const cat=Array.isArray(cats)?cats[i]:cats,L=FA.cells[cat];if(!L||!L.length)return;
  let k=i;if(Array.isArray(cats)){k=0;for(let q=0;q<i;q++)if(cats[q]===cat)k++}const p=L[k%L.length];
  s.c=window.CLARITY?p.cr||(p.cr=CLARITY.crisp(p.c)):p.c;s.w=p.w;s.h=p.h;s.ax=p.fx;s.ay=p.fy;s.painted=1})};
FA.stamp=function(g,cat,i,x,y,h){const L=FA.cells[cat];if(!L||!L.length)return false;const p=L[((i%L.length)+L.length)%L.length],k=h/p.h;
  g.drawImage(p.c,x-p.fx*k,y-p.fy*k,p.w*k,p.h*k);return true};
FA.onReady(()=>{if(window.FIREART)for(const c in META)if(FIRE(c))FA.want(c)});
window.FIELDART=FA;
})();
