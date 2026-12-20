/* 손맛 온라인 · 마을 NPC 그림 (NPCART, b434)
   Shopkeepers, sailors, pilots, fishers and the other village people, painted in the heroes' hand-drawn style
   (art/npc/npc.webp, one figure per NPC name, anchors in art/npc/meta.js; built by tools/build_npcart.py).
   index.html's drawNPC asks NPCART.get(name) first and draws the figure with its feet on the NPC's spot; a name with no
   picture (or ?npcart=0, or the art failing to load) keeps the old drawing. Positions, talk, shops and collision are untouched.
   The atlas is cut into one canvas per figure once when it loads; drawing is one drawImage per NPC on screen. */
(function(){'use strict';
let off=false;try{off=new URLSearchParams(location.search).get('npcart')==='0'||localStorage.getItem('af-npcart')==='0'}catch(e){}
const M=window.NPCART_META;if(off||!M){window.NPCART=null;return}
const S=M.S||3,BY={};
const im=new Image();im.decoding='async';
im.onload=()=>{M.names.forEach((nm,i)=>{const m=M.cells[i],c=document.createElement('canvas');c.width=m[2];c.height=m[3];
  c.getContext('2d').drawImage(im,m[0],m[1],m[2],m[3],0,0,m[2],m[3]);BY[nm]={c,w:m[2]/S,h:m[3]/S,fx:m[4]/S,fy:m[5]/S}})};
im.onerror=()=>console.warn('NPCART: art missing');
im.src='art/npc/npc.webp?v=439';
window.NPCART={get:nm=>BY[nm]||null};
})();
