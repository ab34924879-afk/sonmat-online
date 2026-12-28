/* 손맛 온라인 · 그림 몬스터 (MOBART). Painted monster sprites in the style of the drawn heroes.
   art/mobs/<type>_<anim>.webp: 5 rows (facing S, SW, W, NW, N) x n frames, every frame's foot at the same point of its cell;
   SE, E and NE are the SW, W and NW rows mirrored. Anims: idle, walk, atk, die (hit = idle frame with the game's white flash).
   Anchors and sizes: art/mobs/meta.js (MOBART_META[type] = {h: stored idle height, idle/walk/atk/die: [frames, cellW, cellH, footX, footY]}).
   A type's sheets are downloaded the first time one of that type is on screen, so only the monsters of the current area are loaded.
   Until they are in, the game keeps its 3D / 2D monster. Off: ?mobart=0 or localStorage af-mobart=0. Nothing here touches save data. */
(function(){'use strict';
let off=false;try{off=new URLSearchParams(location.search).get('mobart')==='0'||localStorage.getItem('af-mobart')==='0'}catch(e){}
const META=window.MOBART_META;if(off||!META){window.MOBART=null;return}
/* b453 phones keep the original edge (their monsters are drawn about 1:1, where that edge reads as a crisp one-pixel line, not a thick sticker edge) */
const COARSE=(()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}})();
const SETS={},ROW=[2,1,0,1,2,3,4,3],FLIP=[1,1,0,0,0,0,0,1];/* game direction d: 0 E,1 SE,2 S,3 SW,4 W,5 NW,6 N,7 NE */
/* art/mobs/hd (tools/build_mobhd.py): 1.3 times larger, sharper copies for the kinds that are drawn bigger than their sheets. Same frames, same places, only the
   numbers grow with them. Asked for when window.MOBHD() says so (index.html: 화질 높음); if one file is missing, the kind goes back to its usual sheets */
const HD=window.MOBART_HD,HK=new Set(HD?HD.t:[]),HM={};
function hdMeta(type){if(HM[type])return HM[type];const M=META[type],s=HD.k&&HD.k[type]||HD.s,o=HM[type]={...M,h:M.h*s};for(const an of['idle','walk','atk','die'])if(M[an]){const[n,w,h,x,y]=M[an];o[an]=[n,Math.ceil(w*s),Math.ceil(h*s),x*s,y*s]}return o}
function load(type,plain){const hd=!plain&&HK.has(type)&&!!(window.MOBHD&&MOBHD()),M=hd?hdMeta(type):META[type],S={ready:false,n:0,img:{},M,t0:performance.now()};SETS[type]=S;let left=0;
  for(const an of['idle','walk','atk','die']){if(!M[an])continue;left++;const src=hd?'art/mobs/hd/'+type+'_'+an+'.webp?v=2':'art/mobs/'+(M.rim==='soft'&&(window.SOFTRIM!==false||window.SHARPON&&!COARSE)?'soft/':'')+type+'_'+an+'.webp?v='+(M.v||3);/* b446: thinner edge copies in art/mobs/soft; b485: default on PC and phone (?outline=hard keeps b483: PC soft, phone original) */
    /* unpacked before it is first drawn: a sheet unpacked by drawImage holds the whole frame (sprite/unpack.js) */const got=im=>{if(hd)im.hd=1;im.key=src;S.img[an]=im;if(!--left)S.ready=true};
    const plainImg=()=>{const im=new Image();im.decoding='async';im.onload=()=>{im.decode?im.decode().then(()=>got(im),()=>got(im)):got(im)};im.onerror=()=>{if(hd){if(SETS[type]===S)load(type,true);return}console.warn('MOBART: missing',type,an);S.bad=true;if(!--left)S.ready=!!S.img.idle};im.src=src};
    if(window.UNPACK&&UNPACK.on)UNPACK(src).then(b=>{S.big=1;got(b)}).catch(plainImg);else plainImg()}
  return S}
/* an unpacked sheet stays in memory until it is let go (2-4 MB each), so a type nobody has drawn for a minute gives its sheets back; they come again, from the
   browser's own store, the next time one is met. Counted every 5 s, and only past KEEP types */
const KEEP=COARSE?6:12;let freeT=0;
function free(){const t=performance.now();if(t-freeT<5000)return;freeT=t;const L=Object.keys(SETS).filter(k=>SETS[k].big&&SETS[k].ready);if(L.length<=KEEP)return;L.sort((a,b)=>(SETS[a].used||0)-(SETS[b].used||0));
  for(const k of L.slice(0,L.length-KEEP)){const S=SETS[k];if(t-(S.used||S.t0)<60000)break;delete SETS[k];for(const an in S.img)if(S.img[an].close)S.img[an].close()}}
const A={known:t=>!!META[t]};
A.ready=t=>{const S=SETS[t];return!!(S&&S.ready)};
/* true while a type's sheets are on their way, 15 s at most: the game then shows the monster's shadow (3 s), then its simple drawing, and does not start a
   3D model that the sheets would replace a moment later. A type whose sheets failed or are later still gets its 3D look as before */
A.wait=t=>{const S=SETS[t];return!!(S&&!S.ready&&!S.bad&&performance.now()-S.t0<15000)};
/* before a monster is on screen: ask for its sheets, and once they are in, list them (null = still on the way) */
A.sheets=t=>{if(!META[t])return[];const S=SETS[t]||load(t);return S.ready?Object.values(S.img):null};
/* the frame to draw for monster m: {im,sx,sy,w,h,fx,fy,flip,sc}, or null while its art is not in (or it has none) */
A.pick=function(m,time,d,H){if(!META[m.type])return null;const S=SETS[m.type]||load(m.type);if(!S.ready)return null;S.used=performance.now();free();const M=S.M;
  let an='idle',k=0;const n=a=>M[a]?M[a][0]:1;
  if(m.dead&&S.img.die){an='die';k=Math.min(n('die')-1,Math.floor((1-m.die/.6)*n('die')*1.5))}
  else if(m.dead){an='idle'}
  else if((m._ft!=null?m._ft>=0:m.ak>0)&&S.img.atk){an='atk';k=m._ft!=null?Math.min(n('atk')-1,m._ft):Math.max(0,Math.min(n('atk')-1,Math.floor((1-m.ak)*n('atk'))))}/* _ft: the attack frame chosen by fieldfx/feel2.js (-1 = none), null when it is off */
  else if(m.fl>0){an='idle';k=0}
  else if(m._amt>0&&S.img.walk){an='walk';k=Math.floor(m._awk||0)%n('walk')}
  else{an='idle';k=Math.floor(time*4+m.ph*3)%n('idle')}
  const im=S.img[an]||S.img.idle;if(!S.img[an])an='idle';const c=M[an],dd=((d%8)+8)%8;
  return{im,sx:k*c[1],sy:ROW[dd]*c[2],w:c[1],h:c[2],fx:c[3],fy:c[4],flip:FLIP[dd],sc:H/M.h,an}};
window.MOBART=A;
})();
