/* 손맛 온라인 · 새 그림 없이 화면 다듬기 (UPFIX). No new art: four switches, each on its own, all off until the operator approves them.
   f) floor : a desktop bakes every ground chunk at the scale the screen shows (gFit in index.html). Only the regions with a clarity look had it; the
      rest, dungeons too, was baked at 1.4 and stretched. The number of kept chunks goes down with it, so the memory stays about the same.
   o) cover : when something stands in front of the hero, only an oval round the hero is seen through. Before, the whole building or tree turned
      see-through (and washed the hero out with it), and in 여명의 마을 nothing did, so the hero vanished behind the houses.
      The part of the screen round the hero is copied just before the covering things are drawn and laid back over them, so any picture can cover.
   t) towns : 바람항 and 여명의 마을 get a clarity look of their own (world/clarity.js LOOK wind, dawn).
   r) ruins : old flagstones and dungeon paving blend into the ground round them (fieldfx classes 22 and 23) instead of ending tile by tile.
   Collision, sizes, places and saved data are not touched; files in art/ and tex/ are never changed.
   ?up=fotr shows all four, ?up=o one of them, ?up=0 none. */
(function(){'use strict';
const DEF='',m=/[?&]up=([a-z0]*)/.exec(location.search),v=m?m[1]:DEF;
const U=window.UPFIX={f:v.includes('f'),o:v.includes('o'),t:v.includes('t'),r:v.includes('r')};
U.lk={tex:1.5,grain:.05};/* f: what a chunk of a region without a look takes from the approved ones: shrunk ground photos, less grain */

/* ---- o ---- */
const RX=30,RY=43,CY=-27,SEE=.92;/* the oval round the hero, in world px; SEE: how much of what is behind shows in its middle */
let S=null,G=null,M=null,mk=0,hero=null,run=false,bx=0,by=0,bw=0,bh=0;
function mask(k){bw=Math.ceil(RX*2*k)+2;bh=Math.ceil(RY*2*k)+2;if(!S){S=document.createElement('canvas');G=S.getContext('2d');M=document.createElement('canvas')}
  S.width=M.width=bw;S.height=M.height=bh;const g=M.getContext('2d');g.translate(bw/2,bh/2);g.scale(RX*k,RY*k);const q=g.createRadialGradient(0,0,0,0,0,1);
  q.addColorStop(0,'rgba(0,0,0,'+SEE+')');q.addColorStop(.66,'rgba(0,0,0,'+SEE+')');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();mk=k}
/* half width and height (world px) of the things that can hide a person, by map code; nothing low is ever seen through */
const BOX={1:[70,150],35:[70,190],20:[60,140],23:[60,140],3:[40,120],18:[40,120],36:[60,140],38:[80,110],39:[80,110],44:[90,110],47:[60,110],26:[50,90],24:[60,130],21:[40,64],31:[150,190],29:[200,260],9:[130,210],25:[130,190]};
U.box=o=>BOX[o]||null;
U.begin=()=>{hero=null;run=false};
U.hero=(X,Y)=>{hero=[X,Y]};
/* before a thing standing in front of the hero is drawn: X, Y its foot, b its box. True = it is seen through round the hero, so draw it solid */
U.cover=(c,X,Y,b)=>{if(!hero||!b||Math.abs(X-hero[0])>b[0]+14||Y-b[1]>hero[1]-4||Y<hero[1]-58)return;if(run)return;
  const T=c.getTransform(),k=T.a;if(Math.abs(k-mk)>1e-4)mask(k);bx=Math.round(T.a*hero[0]+T.e-bw/2);by=Math.round(T.d*(hero[1]+CY)+T.f-bh/2);
  G.globalCompositeOperation='copy';G.drawImage(c.canvas,bx,by,bw,bh,0,0,bw,bh);run=true};
/* after the last of them, and before anything else is drawn */
U.end=c=>{if(!run)return;run=false;G.globalCompositeOperation='destination-in';G.drawImage(M,0,0);c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(S,bx,by);c.restore()};
})();
