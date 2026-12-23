/* 손맛 온라인 · 새 그림 없이 화면 다듬기 (UPFIX). No new art: four switches, each on its own, all off until the operator approves them.
   f) floor : a desktop bakes every ground chunk at the scale the screen shows (gFit in index.html). Only the regions with a clarity look had it; the
      rest, dungeons too, was baked at 1.4 and stretched. The number of kept chunks goes down with it, so the memory stays about the same.
   o) cover : when something stands in front of the hero, the hidden part of him shows as a thin silhouette, and only that part. Before, the whole building or tree turned
      see-through (and washed the hero out with it), and in 여명의 마을 nothing did, so the hero vanished behind the houses.
   t) towns : 바람항 and 여명의 마을 get a clarity look of their own (world/clarity.js LOOK wind, dawn).
   r) ruins : old flagstones and dungeon paving no longer end tile by tile: flagstones blend into the ground round them (fieldfx class 22), paving is laid stone by stone (stones).
   Collision, sizes, places and saved data are not touched; files in art/ and tex/ are never changed.
   ?up=fotr shows all four, ?up=o one of them, ?up=0 none. */
(function(){'use strict';
const DEF='',m=/[?&]up=([a-z0]*)/.exec(location.search),v=m?m[1]:DEF;
const U=window.UPFIX={f:v.includes('f'),o:v.includes('o'),t:v.includes('t'),r:v.includes('r')};
U.lk={tex:1.5,grain:.05};/* f: what a chunk of a region without a look takes from the approved ones: shrunk ground photos, less grain */

/* f: 1.4 was the old scale, 2 the approved regions' one. ?ups=1.4..2 for a comparison. A small computer keeps the old floor */
U.fs=Math.max(1.4,Math.min(2,+(/[?&]ups=([\d.]+)/.exec(location.search)||[])[1]||1.7));U.cap=120e6;/* bytes of floor kept */
if(U.f&&(navigator.deviceMemory&&navigator.deviceMemory<=4||navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2))U.f=false;

/* ---- o ---- */
/* the part of the hero that is really behind something shows as a thin, flat silhouette; the part that sticks out is the hero as he always is.
   What covers him is drawn a second time into a small box round him, and that decides it pixel by pixel: he goes in and comes out with the wall's own edge,
   nothing switches, and the wall keeps its colour and sharpness everywhere else */
const BW=130,BH=124,FOOT=100;/* box round him in world px, his feet FOOT below its top */
U.sil={fill:'24,32,48',fa:.5,edge:'196,210,226',ea:.85};/* no glow: one flat tone and a hairline edge */
let S=null,G=null,Q=null,GQ=null,K=null,GK=null,mk=0,hero=null,run=false,bx=0,by=0,bw=0,bh=0;
function size(k){bw=Math.ceil(BW*k);bh=Math.ceil(BH*k);const m=()=>{const c=document.createElement('canvas');return[c,c.getContext('2d')]};if(!S){[S,G]=m();[Q,GQ]=m();[K,GK]=m()}for(const c of[S,Q,K]){c.width=bw;c.height=bh}mk=k}
/* half width and height (world px) of the things that can hide a person, by map code; nothing low is ever seen through */
const BOX={1:[70,150],35:[70,190],20:[60,140],23:[60,140],3:[40,120],18:[40,120],36:[60,140],38:[80,110],39:[80,110],44:[90,110],47:[60,110],26:[50,90],24:[60,130],21:[40,64],31:[150,190],29:[200,260],9:[130,210],25:[130,190]};
U.box=o=>BOX[o]||null;/* people are not in it: lines across an NPC's face look worse than standing behind him */
U.begin=()=>{hero=null;run=false};
U.hero=(X,Y)=>{hero=[X,Y]};
/* does this thing (X, Y its foot, b its box) stand in front of the hero, near enough to hide some of him? Then mask() gets it drawn again */
U.cover=(X,Y,b)=>!!(hero&&b&&Math.abs(X-hero[0])<=b[0]+26&&Y-b[1]<=hero[1]+4&&Y>=hero[1]-70);
U.mask=(c,draw)=>{const T=c.getTransform(),k=T.a;if(!run){if(Math.abs(k-mk)>1e-4)size(k);bx=Math.round(T.a*hero[0]+T.e-bw/2);by=Math.round(T.d*(hero[1]-FOOT)+T.f);GK.setTransform(1,0,0,1,0,0);GK.globalAlpha=1;GK.globalCompositeOperation='source-over';GK.clearRect(0,0,bw,bh);run=true}
  GK.save();GK.setTransform(T.a,T.b,T.c,T.d,T.e-bx,T.f-by);GK.imageSmoothingQuality=c.imageSmoothingQuality;try{draw(GK)}finally{GK.restore()}};
/* after the last of them, and before anything else is drawn. fig(g) draws the hero's picture alone, at the place it was drawn, moved by -bx, -by */
const flat=(g,op,al)=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=al==null?1:al;g.globalCompositeOperation=op};
U.end=(c,fig)=>{if(!run)return;run=false;if(!fig)return;const L=U.sil,w=Math.max(1,Math.round(mk*.55));
  flat(G,'source-over');G.clearRect(0,0,bw,bh);G.save();fig(G,bx,by);G.restore();
  flat(GQ,'source-over');GQ.clearRect(0,0,bw,bh);for(const[x,y]of[[w,0],[-w,0],[0,w],[0,-w]])GQ.drawImage(S,x,y);
  flat(GQ,'source-in');GQ.fillStyle='rgb('+L.edge+')';GQ.fillRect(0,0,bw,bh);flat(GQ,'destination-out');GQ.drawImage(S,0,0);
  flat(GQ,'destination-in',L.ea);GQ.fillRect(0,0,bw,bh);
  flat(G,'source-in');G.fillStyle='rgb('+L.fill+')';G.fillRect(0,0,bw,bh);flat(GQ,'destination-over',L.fa);GQ.drawImage(S,0,0);
  flat(GQ,'destination-in');GQ.drawImage(K,0,0);GQ.drawImage(K,0,0);/* twice: a thin shadow or a leaf's soft edge hides nobody */
  c.save();flat(c,'source-over');c.drawImage(Q,bx,by);c.restore()};

/* ---- r, inside dungeons ---- */
/* paving laid stone by stone. A stone is there or it is not, so the edge follows the stones: crisp, uneven, no fading. Every stone comes from the
   world grid alone, so neighbouring chunks agree. E: T, N, HW, HH, OX, STONE, CAVE, noise, i0, i1, j0, j1 */
const GR=2;/* stones to a tile's side */
const n0=x=>Math.round(x*4),H=(a,b,s)=>{let h=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(s,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
U.stones=function*(g,E){const{T,N,HW,HH,OX,STONE,CAVE,noise,i0,i1,j0,j1}=E,at=(i,j)=>i<0||j<0||i>=N||j>=N?CAVE:T[j*N+i],st=(i,j)=>at(i,j)==STONE?1:0;
  const L=[];let any=0;
  for(let j=Math.max(0,j0-1);j<Math.min(N,j1+1);j++){if(!(j&7))yield 0;for(let i=Math.max(0,i0-1);i<Math.min(N,i1+1);i++){
    let near=0;for(let b=-1;b<=1&&!near;b++)for(let a=-1;a<=1;a++)if(st(i+a,j+b)){near=1;break}if(!near||at(i,j)==CAVE)continue;
    for(let b=0;b<GR;b++)for(let a=0;a<GR;a++){const p=i*GR+a,q=j*GR+b,u=(p+.5+(H(p,q,1)-.5)*.5+(q&1?.25:-.25))/GR,v=(q+.5+(H(p,q,2)-.5)*.42)/GR;
      const x=u+(noise(u*.9,v*.9,71)-.5)*.9-.5,y=v+(noise(u*.9,v*.9,72)-.5)*.9-.5,X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,f=st(X,Y)*(1-fx)*(1-fy)+st(X+1,Y)*fx*(1-fy)+st(X,Y+1)*(1-fx)*fy+st(X+1,Y+1)*fx*fy;
      const lone=f>.3&&H(p,q,3)<(f-.3)*2.2;/* a few loose ones past the edge */if(f<=.5&&!lone)continue;
      if(at(Math.floor(u-.26),Math.floor(v))==CAVE||at(Math.floor(u+.26),Math.floor(v))==CAVE||at(Math.floor(u),Math.floor(v-.26))==CAVE||at(Math.floor(u),Math.floor(v+.26))==CAVE)continue;
      const w=(f>.5?.245:.15)*(.8+H(p,q,4)*.36),n=7+(H(p,q,5)*3|0),a0=H(p,q,6)*6.283,P=[];for(let z=0;z<n;z++){const t=a0+z/n*6.283,rr=w*(.8+H(p*9+z,q,7)*.42),du=Math.cos(t)*rr*1.08,dv=Math.sin(t)*rr;P.push((du-dv)*HW,(du+dv)*HH)}
      L.push([(u-v)*HW+OX,(u+v)*HH,P,H(p,q,8),f])}}}
  if(!L.length)return;
  const path=(l,k,ox,oy)=>{const P=l[2],X=l[0]+ox,Y=l[1]+oy;const n=P.length,e=.28;for(let z=0;z<n;z+=2){const a=(z+n-2)%n,b=(z+2)%n;g[z?'lineTo':'moveTo'](X+(P[z]+(P[a]-P[z])*e)*k,Y+(P[z+1]+(P[a+1]-P[z+1])*e)*k);g.quadraticCurveTo(X+P[z]*k,Y+P[z+1]*k,X+(P[z]+(P[b]-P[z])*e)*k,Y+(P[z+1]+(P[b+1]-P[z+1])*e)*k)}g.closePath()};
  const all=function*(k,ox,oy,fill){for(let n=0;n<L.length;n+=400){g.fillStyle=fill;g.beginPath();for(let m=n;m<Math.min(L.length,n+400);m++)path(L[m],k,ox,oy);g.fill('nonzero');yield 0}};
  yield*all(1.24,.5,1.2,'hsl(32,10%,17%)');/* the dark line under the edge */
  yield*all(1.24,0,0,'hsl(34,8%,31%)');/* mortar: under the stones it closes to one bed */
  for(let n=0;n<L.length;n++){if(n%160==159)yield 0;const l=L[n],c=l[3],Li=45+c*9,h=33+c*7;g.fillStyle=`hsl(${h},8%,${Li-9}%)`;g.beginPath();path(l,1,.5,.9);g.fill();g.fillStyle=`hsl(${h},9%,${Li}%)`;g.beginPath();path(l,1,0,0);g.fill();}
  /* the grain of real stone, from the paving photo the game already has */
  if(E.pat)for(let n=0;n<L.length;n+=200){g.save();g.beginPath();for(let m=n;m<Math.min(L.length,n+200);m++)path(L[m],1.24,0,0);g.globalCompositeOperation='overlay';g.globalAlpha=.8;g.fillStyle=E.pat;g.fill('nonzero');g.globalCompositeOperation='color';g.globalAlpha=.92;g.fillStyle='hsl(36,9%,50%)';g.fill('nonzero');g.restore();yield 0}};
})();
