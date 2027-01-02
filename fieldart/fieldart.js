/* 손맛 온라인 · 그림 필드 소품 (FIELDART). Painted trees, rocks, standing stones, shrubs, grass tufts and flowers in the same
   hand-painted style as the drawn heroes. Art: art/field/*.webp (one row of objects per file), anchors in art/field/meta.js.
   FIELDART.patch(list, cats) swaps the canvas and anchor of existing sprite objects in place once the art has loaded,
   so drawObj and the tree sway keep working unchanged. FIELDART.stamp(g, cat, i, x, y, h) draws one object with its foot at x,y
   and height h (game px) into the baked ground. Off: ?fieldart=0 or localStorage af-fieldart=0. Nothing here touches save data. */
(function(){'use strict';
let off=false;try{off=new URLSearchParams(location.search).get('fieldart')==='0'||localStorage.getItem('af-fieldart')==='0'}catch(e){}
const META=window.FIELDART_META;if(off||!META){window.FIELDART=null;return}
const S=2,HD=window.FIELDART_HD,FHD=(()=>{/* off: ?fieldhd=0, ?crisp=0, the lowest picture quality, a phone with little memory */try{return !/[?&](fieldhd|crisp|sharp)=0\b/.test(location.search)&&localStorage.getItem('af-gfx')!=='2'&&(navigator.deviceMemory||8)>=4}catch(e){return true}})(),IMG={},WAIT=[];let left=0,ready=false;
const FA={ready:false,cells:{}};
function done(){ready=FA.ready=true;for(const f of WAIT.splice(0))try{f()}catch(e){console.warn('FIELDART',e)}}
/* big one-place art (the desert and snow towns' buildings) loads only when it is first drawn: FA.want(cat) */
/* the fire island's set (fvolc, fcol, fcliff...) loads in the background once the rest is in, so the start is not held up */
const FIRE=c=>/^f(volc|col|tree|bone|nest|vent|rock|cliff)$/.test(c),LAZY=c=>/^(dbld|dwell|sbld|tbld|sbig)/.test(c)||FIRE(c)||/^fcrack/.test(c)&&c!=(window.FIREART&&window.FIRECRK);/* only the floor cracks in use, and before the ground is repainted */
/* art/field/new (tools/build_fieldnew.py): plants and stones painted anew. [[x,w,h in the file, width,height,footX,footY in game px]...]. Off: ?fieldnew=0 or ?crisp=0 */
const NEW=(()=>{try{return /[?&](fieldnew|crisp)=0\b/.test(location.search)?null:window.FIELDART_NEW}catch(e){return null}})();
/* b748: cutting a file into its objects unpacks the whole picture on the spot (80 ms for the big shops), in the middle of a walk. For art that is loaded during play the browser
   unpacks it beside the game first. The cuts are 1:1, so the pixels are the same. ?unpack=0 = the way before */
const UNP=!/[?&]unpack=0\b/.test(location.search)&&!!window.createImageBitmap&&!!window.fetch;
function unpacked(cat,im,cut){if(!UNP||!LAZY(cat)){cut(im);return}fetch(im.src).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b)).then(b=>{const ok=b.width===im.naturalWidth&&b.height===im.naturalHeight;try{cut(ok?b:im)}finally{b.close()}},()=>cut(im))}
function load(cat,cb,plain){const im=new Image();im.decoding='async';const N=!plain&&NEW?NEW[cat]:null;
  if(N){im.onload=()=>unpacked(cat,im,pic=>{IMG[cat]=im;FA.cells[cat]=N.map(([x,a,b,w,h,fx,fy],i)=>{const c=document.createElement('canvas');c.width=a;c.height=b;c.getContext('2d').drawImage(pic,x,0,a,b,0,0,a,b);const m=META[cat][i];return{c,w,h,fx,fy,an:m[6],len:m[7]}});cb()});
    im.onerror=()=>load(cat,cb,2);im.src='art/field/new/'+cat+'.webp?v=1';return}
  const D=plain!==1&&FHD&&HD?HD[cat]:null;/* [times larger, [[x,w,h]...]]: a sharper copy (tools/build_fieldhd.py). c then holds more pixels than w*S: draw it with w and h */
  im.onload=()=>unpacked(cat,im,pic=>{IMG[cat]=im;FA.cells[cat]=META[cat].map((m,i)=>{const c=document.createElement('canvas'),g=c.getContext('2d');let w=m[2]/S,h=m[3]/S;
      if(D){const[x,a,b]=D[1][i];c.width=a;c.height=b;g.drawImage(pic,x,0,a,b,0,0,a,b);w=a/D[0]/S;h=b/D[0]/S}
      else{c.width=m[2];c.height=m[3];g.drawImage(pic,m[0],m[1],m[2],m[3],0,0,m[2],m[3])}
      return{c,w,h,fx:m[4]/S,fy:m[5]/S,an:m[6],len:m[7]}});cb()});
  im.onerror=()=>{if(D){load(cat,cb,1);return}console.warn('FIELDART: missing',cat);cb()};
  im.src=D?'art/field/hd/'+cat+'.webp?v=1':'art/field/'+cat+'.webp?v=3'}
for(const cat in META){if(LAZY(cat))continue;left++;load(cat,()=>{if(!--left)done()})}
const ASKED={};
FA.want=cat=>{if(FA.cells[cat])return FA.cells[cat];if(!ASKED[cat]&&META[cat]){ASKED[cat]=1;load(cat,()=>{})}return null};
FA.onReady=f=>{if(ready)f();else WAIT.push(f)};
FA.n=cat=>FA.cells[cat]?FA.cells[cat].length:0;
/* list: sprite objects {c,w,h,ax,ay}; cats: one category for all, or one per entry */
FA.patch=function(list,cats){if(!list)return;list.forEach((s,i)=>{const cat=Array.isArray(cats)?cats[i]:cats,L=FA.cells[cat];if(!L||!L.length)return;
  let k=i;if(Array.isArray(cats)){k=0;for(let q=0;q<i;q++)if(cats[q]===cat)k++}const p=L[k%L.length];
  s.c=p.c;s.w=p.w;s.h=p.h;s.ax=p.fx;s.ay=p.fy;s.painted=1})};
FA.stamp=function(g,cat,i,x,y,h){const L=FA.cells[cat];if(!L||!L.length)return false;const p=L[((i%L.length)+L.length)%L.length],k=h/p.h;
  g.drawImage(p.c,x-p.fx*k,y-p.fy*k,p.w*k,p.h*k);return true};
FA.onReady(()=>{if(window.FIREART)for(const c in META)if(FIRE(c))FA.want(c)});
window.FIELDART=FA;
})();
