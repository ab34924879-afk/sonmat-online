/* 손맛 온라인 · 새 그림 없이 화면 다듬기 (UPFIX). No new art: four switches, each on its own, all off until the operator approves them.
   f) floor : a desktop bakes every ground chunk at the scale the screen shows (gFit in index.html). Only the regions with a clarity look had it; the
      rest, dungeons too, was baked at 1.4 and stretched. The number of kept chunks goes down with it, so the memory stays about the same.
   o) cover : when something stands in front of the hero, only the part of it the hero overlaps is seen through. Before, the whole building or tree turned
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
/* the hero is drawn once more over what covers him, see-through: the wall stays solid all round, and shows through him, more toward the feet,
   so he reads as standing behind it and not on it */
const BW=120,BH=112,FOOT=92,TOP=.84,LOW=.36;/* box round him in world px, his feet FOOT below its top; how much of him shows at the head and at the feet */
let S=null,G=null,mk=0,hero=null,run=false,bx=0,by=0,bw=0,bh=0,seen=0;
function size(k){bw=Math.ceil(BW*k);bh=Math.ceil(BH*k);if(!S){S=document.createElement('canvas');G=S.getContext('2d')}S.width=bw;S.height=bh;mk=k}
/* half width and height (world px) of the things that can hide a person, by map code; nothing low is ever seen through */
const BOX={1:[70,150],35:[70,190],20:[60,140],23:[60,140],3:[40,120],18:[40,120],36:[60,140],38:[80,110],39:[80,110],44:[90,110],47:[60,110],26:[50,90],24:[60,130],21:[40,64],31:[150,190],29:[200,260],9:[130,210],25:[130,190]};
U.box=o=>BOX[o]||null;
U.begin=dt=>{seen=Math.max(0,seen-(dt||0)*6);hero=null;run=false};
U.hero=(X,Y)=>{hero=[X,Y]};
/* a thing standing in front of the hero is about to be drawn: X, Y its foot, b its box */
U.cover=(c,X,Y,b)=>{if(hero&&b&&!run&&Math.abs(X-hero[0])<=b[0]+14&&Y-b[1]<=hero[1]-4&&Y>=hero[1]-58)run=true};
/* after the last of them, and before anything else is drawn. fig(g) draws the hero's picture alone, at the place it was drawn, moved by -bx, -by */
U.end=(c,fig,dt)=>{if(!run)return;run=false;if(!fig)return;const T=c.getTransform(),k=T.a;if(Math.abs(k-mk)>1e-4)size(k);
  bx=Math.round(T.a*hero[0]+T.e-bw/2);by=Math.round(T.d*(hero[1]-FOOT)+T.f);seen=Math.min(1,seen+(dt||0)*12);
  G.setTransform(1,0,0,1,0,0);G.globalCompositeOperation='source-over';G.globalAlpha=1;G.clearRect(0,0,bw,bh);G.save();fig(G,bx,by);G.restore();
  G.setTransform(1,0,0,1,0,0);G.globalAlpha=1;G.globalCompositeOperation='destination-in';const q=G.createLinearGradient(0,(FOOT-52)*k,0,FOOT*k),e=1-seen;/* he sinks in over a few frames instead of switching */
  q.addColorStop(0,'rgba(0,0,0,'+(TOP+(1-TOP)*e)+')');q.addColorStop(.45,'rgba(0,0,0,'+(TOP-.08+(1.08-TOP)*e)+')');q.addColorStop(1,'rgba(0,0,0,'+(LOW+(1-LOW)*e)+')');G.fillStyle=q;G.fillRect(0,0,bw,bh);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(S,bx,by);c.restore()};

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
