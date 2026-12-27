/* 손맛 온라인 · NPC 역할 모션 R2 (QA only)
   All original map coordinates, collision, shops, items and stats remain in the existing game.
   Crop each authored pose once, on demand. No per-frame canvas allocation or pixel sampling. */
(function(){
'use strict';
if(/[?&]npcroles=0\b/.test(location.search))return;
const GROUPS=[{"src":"qa/build/balance/npc/roles-smith.webp","width":580,"height":810,"roles":{"대장장이 하르반":[[4,4,137,262,74.55,260.45],[4,274,129,258,69.36,257.23],[4,544,123,259,66.77,257.45]],"갑주장인 가람":[[149,4,114,262,49.11,260.44],[149,274,121,259,45.76,257.44],[149,544,117,259,50.48,258.22]],"대장장이 단우":[[294,4,123,253,74.63,252.25],[294,274,127,251,74.26,249.5],[294,544,123,252,74.56,250.5]],"갑주장인 무쇠":[[439,4,111,245,53.77,244.28],[439,274,100,243,55.25,241.55],[439,544,117,244,54.71,242.55]]}},{"src":"qa/build/balance/npc/roles-herbalists.webp","width":532,"height":741,"roles":{"약초상 미렐":[[4,4,108,227,47.84,225.64],[4,251,110,227,49.01,225.65],[4,498,106,226,47.89,225.32]],"약초상 새벽":[[137,4,92,217,43.07,215.72],[137,251,104,217,52.26,215.72],[137,498,92,218,42.69,216.72]],"약초상 해솔":[[270,4,125,236,66.07,234.6],[270,251,125,236,68.13,234.6],[270,498,124,235,65.52,233.6]],"약초상 단비":[[403,4,101,239,55.31,238.29],[403,251,113,235,64.02,233.59],[403,498,106,239,59.22,237.59]]}},{"src":"qa/build/balance/npc/roles-trades.webp","width":588,"height":858,"roles":{"현자 오르웬":[[4,4,128,277,68.72,275.36],[4,290,128,277,67.88,276.18],[4,576,124,278,64.92,277.18]],"세공사 윤슬":[[151,4,107,243,52.75,240.82],[151,290,109,241,55.79,238.83],[151,576,103,246,51.8,244.55]],"약초상 설화":[[298,4,138,238,70.62,236.57],[298,290,139,239,71.58,237.57],[298,576,130,242,65.59,240.57]],"창고지기 보담":[[445,4,104,259,51.02,258.23],[445,290,113,256,56.26,255.23],[445,576,104,259,52.05,258.23]]}},{"src":"qa/build/balance/npc/roles-sailors.webp","width":704,"height":843,"roles":{"여객선 선원 물결":[[4,4,99,257,51.38,256.24],[4,285,112,257,58.47,255.47],[4,566,102,261,50.82,259.48]],"여객선 선원 여울":[[180,4,92,259,46.32,258.23],[180,285,166,258,49.82,256.47],[180,566,94,263,46.38,261.47]],"뱃사공 도윤":[[356,4,110,268,49.22,267.21],[356,285,168,267,49.62,265.43],[356,566,112,273,49.15,271.43]],"섬 뱃사공 노을":[[532,4,103,245,57.55,243.55],[532,285,132,242,78.52,241.28],[532,566,104,249,58.51,247.55]]}},{"src":"qa/build/balance/npc/roles-travel.webp","width":704,"height":903,"roles":{"어부 갈매":[[4,4,134,289,77.77,287.3],[4,305,128,293,65.47,292.15],[4,606,140,266,81.86,265.15]],"비행사 하늘":[[180,4,132,255,50.52,254.24],[180,305,137,255,54.9,253.48],[180,606,135,258,53.68,256.48]],"비행사 서윤":[[356,4,98,239,47.82,238.28],[356,305,101,237,47.75,236.29],[356,606,101,242,51.39,240.57]],"얼음낚시꾼 마루":[[532,4,126,241,69.19,240.29],[532,305,168,242,101.48,240.58],[532,606,143,241,82.95,240.29]]}},{"src":"qa/build/balance/npc/roles-guards.webp","width":744,"height":981,"roles":{"sol":[[4,4,133,318,62.43,317.04],[4,331,155,316,64.44,314.08],[4,658,136,317,62.87,316.04]],"port":[[190,4,152,319,68.15,317.09],[190,331,166,316,69.53,314.09],[190,658,151,317,68.52,316.05]],"frost":[[376,4,150,319,70.54,317.08],[376,331,172,317,76.29,315.08],[376,658,152,317,69.73,316.04]],"ember":[[562,4,153,319,70.21,317.07],[562,331,178,317,71.27,315.07],[562,658,154,317,71.28,316.04]]}},{"src":"qa/build/balance/npc/roles-officers.webp","width":609,"height":978,"roles":{"훈련 교관 세찬":[[4,4,139,317,59.21,316.02],[4,330,152,318,76.29,316.05],[4,656,141,317,60.3,316.02]],"경비대장 한빛":[[207,4,139,317,61.57,316.02],[207,330,146,317,68,315.05],[207,656,138,317,60.15,315.05]],"경비대장 무열":[[410,4,139,317,61.24,315.08],[410,330,195,310,88.18,308.09],[410,656,138,317,60.75,315.08]]}},{"src":"qa/build/balance/npc/roles-guide-frost.webp","width":334,"height":975,"roles":{"결투 안내인 도하":[[4,4,140,316,64.72,315.32],[4,329,150,317,65.01,315.63],[4,654,141,317,65.18,316.32]],"서리 기사 한겨울":[[171,4,153,317,73.16,316.32],[171,329,159,317,74.08,315.64],[171,654,153,317,74.15,315.64]]}}];
const byKey=Object.create(null),loaded=Object.create(null);
for(const group of GROUPS)for(const key of Object.keys(group.roles))byKey[key]=group;
const states=new Map();
const regional=new Set(['sol','port','frost','ember']);
const guardNames=new Set(['훈련 교관 세찬','결투 안내인 도하','경비대장 한빛','경비대장 무열','서리 기사 한겨울']);
function register(group,im){
 if(im.naturalWidth!==group.width||im.naturalHeight!==group.height)throw Error('sprite atlas dimensions '+group.src);
 for(const [key,items] of Object.entries(group.roles)){
   const frames=items.map(([x,y,w,h,fx,fy])=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(im,x,y,w,h,0,0,w,h);
    return{c,w:w/4,h:h/4,fx:fx/4,fy:fy/4};
   });
   loaded[key]={...frames[0],frames,guard:regional.has(key)||guardNames.has(key),roleR2:true};
 }
}
function request(group){
 if(states.has(group))return;
 states.set(group,'loading');
 const im=new Image();im.decoding='async';im.onload=()=>{try{register(group,im);states.set(group,'ready')}catch(e){states.set(group,'error');console.warn('NPC role sprite',e)}};
 im.onerror=()=>{states.set(group,'error');console.warn('NPC role sprite missing',group.src)};
 im.src=group.src+'?v=651';
}
function lookup(key){const group=byKey[key];if(!group)return null;if(!loaded[key])request(group);return loaded[key]||null;}
function get(n){
 // Respect the old painted-art and guard switches, and never substitute a forge or board actor.
 if(n.kind==='craft'||n.kind==='hunt')return null;
 if(n.look==='guard'){
   if(!window.FIELDART?.n('guard')||!window.GUARDART)return null;
   return lookup(n.name)||lookup(GUARDART.styleAt(n._o?.hx??n.x,n._o?.hy??n.y));
 }
 if(!window.NPCART)return null;
 return lookup(n.name);
}
function pose(A,n,time){
 // Guards retain the previous neutral posture whenever their combat AI is moving/attacking.
 const m=n._o;if(m&&(m.aggro||m.dead||m.st!=='idle'||m.lunge>.03))return A.frames[0];
 // Stagger each character's action and pause rather than all animating in unison.
 const x=m?.hx??n.x,y=m?.hy??n.y;
 const period=6.4+((Math.abs(x*17+y*11)%3)*.63);
 const p=((time+x*.213+y*.337)%period+period)%period;
 // authored resting, active and recovery pose; hold the action just long enough to read at game scale
 const active=period*.47;
 return A.frames[p<active?0:p<active+.84?1:p<active+1.52?2:0];
}
window.NPCROLE651={get,pose};
})();
