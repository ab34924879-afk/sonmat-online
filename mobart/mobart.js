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
function load(type,plain){const hd=!plain&&HK.has(type)&&!!(window.MOBHD&&MOBHD()),M=hd?hdMeta(type):META[type],S={ready:false,t0:performance.now(),n:0,img:{},M};SETS[type]=S;let left=0;
  for(const an of['idle','walk','atk','die']){if(!M[an])continue;left++;const im=new Image();im.decoding='async';if(hd)im.hd=1;
    im.onload=()=>{S.img[an]=im;if(!--left)S.ready=true};im.onerror=()=>{if(hd){if(SETS[type]===S)load(type,true);return}console.warn('MOBART: missing',type,an);S.bad=true;if(!--left)S.ready=!!S.img.idle};
    im.src=hd?'art/mobs/hd/'+type+'_'+an+'.webp?v=2':'art/mobs/'+(M.rim==='soft'&&(window.SOFTRIM!==false||window.SHARPON&&!COARSE)?'soft/':'')+type+'_'+an+'.webp?v='+(M.v||3)}/* b446: thinner edge copies in art/mobs/soft; b485: default on PC and phone (?outline=hard keeps b483: PC soft, phone original) */
  return S}
const A={known:t=>!!META[t]};
A.sightSource=t=>{const s=SETS[t];return s?.ready&&s.img.die&&s.M.die?{im:s.img.die,cell:s.M.die}:null};A.walkSource=t=>{const s=SETS[t];return s?.ready&&s.img.walk&&s.M.walk?{im:s.img.walk,cell:s.M.walk}:null};A.ready=t=>{const S=SETS[t];return!!(S&&S.ready)};
/* b742: pending: its sheets are on the way (not failed, not later than 2.5 s). fresh: has sheets, never asked for */
A.pending=t=>{const S=SETS[t];return!!S&&!S.ready&&!S.bad&&performance.now()-S.t0<2500};A.fresh=t=>!!META[t]&&!SETS[t];
/* b747: the first drawing of a sheet unpacks the whole picture on the spot (10 to 45 ms), and that fell on the first blow of a fight. Now the browser unpacks it beside the
   game: idle and walk when the monster is about to be seen, the blow and the fall when it starts to chase. The unpacked copies (im.bm: whole and half) are drawn in place of the picture and let
   go 8 s after its last use (the small rows are made from it by then), or after 15 s without any. The pixels are the same. At most CAP bytes at a time, one sheet at a time; a fight
   may push out the copies of monsters nobody has seen yet. ?unpack=0 = the way before */
const UNP=!/[?&]unpack=0\b/.test(location.search)&&!!window.createImageBitmap&&!!window.fetch,CAP=COARSE?32e6:64e6,SETN=[['idle','walk'],['atk','die']],OPEN=new Set();let held=0,busy=false,swT=0;
const shut=o=>{if(!OPEN.delete(o))return;Object.defineProperty(o.im,'bm',{value:null,configurable:true});o.im.bo=false;o.im.bt=performance.now();o.b&&o.b.close();o.s&&o.s.close();held-=o.n};
const sweep=()=>{swT=0;const t=performance.now();for(const o of OPEN)if(t-(o.use||o.at+7000)>8000)shut(o);if(OPEN.size)swT=setTimeout(sweep,1500)};
const next=(t,hot)=>{const S=SETS[t];if(!S||!S.ready)return null;const now=performance.now();for(const an of SETN[hot]){const im=S.img[an];if(im&&!im.bo&&!(now<im.dieRetryAt)&&(im.bn||0)<4&&now-(im.bt??-1e9)>3000)return im}return null};
A.packed=(t,hot)=>UNP&&!busy&&!!next(t,hot);
/* k: how much its sheets are shrunk on the screen now (A.scale). Only the size that will be drawn is made: the half-sized one costs a quarter */
A.scale=(t,H)=>H/(SETS[t]||{M:META[t]}).M.h;
A.unpack=(t,hot,k=.5)=>{const im=UNP&&!busy&&next(t,hot);if(!im)return false;const w=im.naturalWidth,h=im.naturalHeight,W=k>=.47,Z=k<=.53,n=w*h*(W?4:0)+w*h*(Z?1:0);
  if(held+n>CAP&&hot){
    let need=held+n-CAP;
    for(const o of OPEN){if(!o.use)need-=o.n;if(need<=0)break}
    if(need<=0)for(const o of OPEN){if(!o.use)shut(o);if(held+n<=CAP)break}
  }if(held+n>CAP){if(hot&&im===SETS[t].img.die)im.dieRetryAt=performance.now()+400;return false}
  busy=im.bo=true;im.bn=(im.bn||0)+1;held+=n;const no=()=>{busy=im.bo=false;im.bt=performance.now();held-=n};
  fetch(im.src).then(r=>r.ok?r.blob():Promise.reject()).then(B=>Promise.all([W&&createImageBitmap(B),Z&&createImageBitmap(B,{resizeWidth:w+1>>1,resizeHeight:h+1>>1,resizeQuality:w&1||h&1?'low':'medium'})])).then(([b,s])=>{if(b&&(b.width!==w||b.height!==h)){b.close();s&&s.close();return no()}busy=false;
    const o={im,b,s,n,at:performance.now(),use:0};OPEN.add(o);Object.defineProperty(im,'bm',{get(){if(!o.use)im.bn=0;o.use=performance.now();return o},configurable:true});if(!swT)swT=setTimeout(sweep,1500)},no);return true};
A.unpacked=()=>({held,busy,open:OPEN.size});
/* b755: its blow in the direction of this row (index.html mnvRow) */
A.blow=(t,row)=>{const S=SETS[t],im=S&&S.ready&&S.img.atk,c=im&&S.M.atk;return c?{im,sx:0,sy:Math.round(row)*c[2],w:c[1],h:c[2]}:null};
/* before a monster is on screen: ask for its sheets, and once they are in, list them (null = still on the way) */
A.sheets=t=>{if(!META[t])return[];const S=SETS[t]||load(t);return S.ready?Object.values(S.img):null};
/* the frame to draw for monster m: {im,sx,sy,w,h,fx,fy,flip,sc}, or null while its art is not in (or it has none) */
A.pick=function(m,time,d,H){if(!META[m.type])return null;const S=SETS[m.type]||load(m.type);if(!S.ready)return null;const M=S.M;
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
