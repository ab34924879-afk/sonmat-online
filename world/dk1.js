/* 어둠의 지하던전 1층 바닥과 벽, 계단 그림 (DK1). 바닥 가장자리(open)는 index.html의 solid도 함께 씁니다: 보이는 바닥은 걸을 수 있고 난간과 벽은 넘지 못합니다. 계단 이동과 몬스터 자리는 바꾸지 않습니다.
   - 타일 계단 모양 대신, 갈 수 있는 칸을 모두 감싸는 부드러운 곡선 하나로 바닥 가장자리와 벽을 세웁니다.
   - 석판은 한 장씩 깔리고 군데군데 빠져 흙과 이끼가 드러납니다. 벽 너머는 바위가 어둠으로 묻힙니다.
   그림은 art/dk1 (tools/build_dk1.py). 네 장을 한꺼번에 받고, 벽이나 바위를 못 받아도 단색 돌벽으로 막힙니다. 끄기 ?dk1=0 */
(()=>{
'use strict';
const ON=!/[?&]dk1=0\b/.test(location.search),V='?v=3',AT=((document.currentScript||{}).src||'').replace(/world\/dk1\.js.*$/,'')+'art/dk1/'/* the pictures lie beside this file's folder, also in a trial copy */,IM={},SM=896,K=1,TL=8/896,WALL=122/2;
const SEAM=[0,111,224,337,451,561,670,781,895],JOINT=[[201,458,697,895],[65,317,568,860],[0,232,495,677],[148,405,713],[0,231,572,781],[113,356,632],[0,217,451,732],[285,615,853]];
const ROCK=[[0,0,73,69],[76,0,95,53],[173,0,71,77],[247,0,95,73],[345,0,58,45],[406,0,70,80]];
let left=4,ok=false,under=null,dim=null,SL=[];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const grade=(im,col)=>{const c=mk(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(im,0,0);return c};
const tint=(im,col)=>{const c=mk(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c};
function settled(){if(--left)return;if(!IM.slab.ok)return;
  under=tint(IM.slab,'#0b0a0c');/* what a slab throws on the earth beside it */
  SL=[grade(IM.slab,'#dcdad8'),grade(IM.slab,'#e6d8c4'),grade(IM.slab,'#bfc8d2')];/* three shades of stone from one quarry */
  if(IM.rock.ok)dim=['rgba(20,20,28,.34)','rgba(16,16,24,.56)','rgba(13,13,20,.74)','rgba(11,11,17,.87)'].map(c=>tint(IM.rock,c));
  ok=true}
function load(k,src,base,w){const im=IM[k]=new Image();let again=1;im.fetchPriority='high';im.decoding='async';
  im.onload=()=>{im.ok=!w||im.naturalWidth===w;if(base)settled()};
  im.onerror=()=>{if(again-->0){setTimeout(()=>{im.src=src+(src.includes('?')?'&':'?')+'r=1'},400);return}if(base)settled()};im.src=src}
if(ON){load('slab',AT+'slab.webp'+V,1,1316);load('wall',AT+'wall.webp'+V,1,1536);load('rock','art/field/rock.webp',1,477);
  load('moss',AT+'moss.webp'+V,1,768);load('up',AT+'up.webp'+V);load('uprail',AT+'uprail.webp'+V);load('down',AT+'down.webp'+V);load('downl',AT+'downl.webp'+V);load('downr',AT+'downr.webp'+V)}

const GCH=1024,PIT=168;
const H2=(i,j,k)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663)^Math.imul(k+7,83492791);h=Math.imul(h^(h>>>16),0x45d9f3b);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return((h^(h>>>15))>>>0)/4294967296};
const vn=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const p=H2(i,j,k),q=H2(i+1,j,k),r=H2(i,j+1,k),s=H2(i+1,j+1,k);return p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b};

/* The one line that both the picture and the walking use.
   G > 0 on the painted floor. Cells mix smoothly; the level stays under .25, the value at an outer corner, so every walkable cell lies inside */
function edge({T,DUN,N,CAVE,end}){
  const fl=(i,j)=>i>=0&&j>=0&&i<N&&j<end&&DUN[j*N+i]&&T[j*N+i]!==CAVE?1:0;
  const F=(u,v)=>{const x=u-.5,y=v-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;return(fl(i,j)*(1-a)+fl(i+1,j)*a)*(1-b)+(fl(i,j+1)*(1-a)+fl(i+1,j+1)*a)*b};
  return{fl,F,LV:(u,v)=>.15+.07*vn(u*.3,v*.3,3)}}
/* is this spot inside the painted line? The same quarter-tile samples as paint() (7 by 7 mean), worked out when first asked for and kept */
let GQ=null,GE=null;
function line(x,y,E){
  if(!GQ){GE=edge(E);GQ=new Map()}
  /* one tile = 16 samples, taken from 10 by 10 values of F, summed along one side and then the other */
  const at=(a,b)=>{const I=a>>2,J=b>>2,k=I*4096+J;let t=GQ.get(k);if(!t){t=new Float32Array(16);const h=new Float32Array(40);
      for(let q=0;q<10;q++){const f=[];for(let p=0;p<10;p++)f.push(GE.F(I+(p-3)/4,J+(q-3)/4));for(let p=0;p<4;p++){let z=0;for(let n=0;n<7;n++)z+=f[p+n];h[q*4+p]=z}}
      for(let q=0;q<4;q++)for(let p=0;p<4;p++){let z=0;for(let n=0;n<7;n++)z+=h[(q+n)*4+p];t[q*4+p]=z/49-GE.LV(I+p/4,J+q/4)}GQ.set(k,t)}
    return t[(b&3)*4+(a&3)]};
  const X=x*4,Y=y*4,i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j;
  return(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b>0}

/* where feet may go: the painted floor, and at the near edge on behind the wall there. That wall counts as taller than a hero: the feet get DEEP px behind its top,
   so that the whole body is behind it (one tile = 2*HH = 32 px straight down; the hero is stopped .13 tile early). Where the next way lies close below, its own wall
   stands there: no further than the foot of the painted face, FACE px */
const FACE=17.5,DEEP=95,SINK=FACE/32+.13,SINK2=DEEP/32+.13;
const open=(x,y,E)=>line(x,y,E)||line(x-.06,y+.06,E)||line(x+.06,y-.06,E)/* no hairline left shut beside an edge that runs straight down the screen */||
  line(x-SINK,y-SINK,E)&&(!line(x+.5,y+.5,E)/* a thin wall between two ways stays shut, a notch in one railing does not */||line(x-.25,y+.25,E)||line(x+.25,y-.25,E))
  ||(line(x-SINK2,y-SINK2,E)||line(x-2.2,y-2.2,E)||line(x-1.3,y-1.3,E))&&!line(x+.5,y+.5,E)&&!line(x+1,y+1,E)&&!line(x+1.6,y+1.6,E);
/* that wall once more, mostly clear, over everyone who stands behind it: the wall there turns see-through. All bodies in one go, so that it does not add up where they overlap.
   at = [[wx, wy]..] the feet in the painting, ox, oy = from the painting to the screen; get(cx, cy) = a painted piece {c, s} */
const PR=50,PU=62,PD=18;/* how far the clear spot reaches to the sides, up and down from the feet */
const KB=new Map();
/* one piece of it: its face (and the rocks under it, down to the soles), then its top; both wound the same way round, so that they add up */
function strip(c,x0,y0,x1,y1,nx,ny){c.moveTo(x0-.5,y0-1);c.lineTo(x1+.5,y1-1);c.lineTo(x1+.5,y1+DEEP+PD);c.lineTo(x0-.5,y0+DEEP+PD);c.closePath();
  const q=[[x0,y0],[x1,y1],[x1+nx*9,y1+ny*6],[x0+nx*9,y0+ny*6]];if((x1-x0)*ny*6-(y1-y0)*nx*9<0)q.reverse();q.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0],p[1]));c.closePath()}
function veil(c,at,ox,oy,get){let l=1e9,r=-1e9,t=1e9,b=-1e9;for(const[x,y]of at){l=Math.min(l,x-PR);r=Math.max(r,x+PR);t=Math.min(t,y-DEEP-16);b=Math.max(b,y+PD)}
  for(let cy=Math.floor(t/GCH);cy*GCH<b;cy++)for(let cx=Math.floor(l/GCH);cx*GCH<r;cx++){const L=KB.get(cx+','+cy),im=L&&get(cx,cy);if(!im)continue;const X0=cx*GCH,Y0=cy*GCH,B=at.filter(p=>p[0]+PR>X0&&p[0]-PR<X0+GCH&&p[1]+PD>Y0&&p[1]-DEEP-16<Y0+GCH);if(!B.length)continue;
    c.save();c.translate(ox,oy);c.beginPath();for(const[x,y]of B)c.rect(x-PR,y-DEEP-16,PR*2,DEEP+16+PD);c.clip();
    let any=false;c.beginPath();for(const[x0,y0,x1,y1,nx,ny]of L){if(!B.some(([x,y])=>x1>x-PR-9&&x0<x+PR+9&&Math.min(y0,y1)<y+PD&&Math.max(y0,y1)+DEEP+PD>y-DEEP-16))continue;any=true;
      strip(c,x0,y0,x1,y1,nx,ny)}
    if(any){c.clip();const x=Math.max(l,X0),y=Math.max(t,Y0),w=Math.min(r,X0+GCH)-x,h=Math.min(b,Y0+GCH)-y;c.globalAlpha*=.3;c.drawImage(im.c,(x-X0)*im.s,(y-Y0)*im.s,w*im.s,h*im.s,x,y,w,h)}c.restore()}}
/* the floor that goes on behind the wall, seen through it: a soft round spot, taken from a whole piece of floor near by (straight further in if there is one).
   fl(wx, wy) = floor there? who = the hero or another player: keeps its piece while that is whole, and the next one fades in.
   A monster has none: its spot is made once per 24 x 12 px place and kept, so that a crowd at the wall stays cheap */
const FROM=[[0,-122],[-70,-122],[70,-122],[0,-155],[-140,-122],[140,-122],[-70,-155],[70,-155],[0,-190],[-70,-190],[70,-190],[-200,-110],[200,-110]];
const PK=new Map(),PW=new WeakMap(),spot=()=>{const c=document.createElement('canvas');c.width=PR*4;c.height=(PU+PD)*2;return c};let PM=null,PC=null;
const holes=(wx,wy,f,fl)=>{let n=0;for(let y=-54;y<=12;y+=11)for(let x=-40;x<=40;x+=20)if((x/PR)**2+((y+22)/40)**2<.85&&!fl(wx+x+f[0],wy+y+f[1]))n++;return n};
const pick=(wx,wy,fl)=>{let b=FROM[0],bn=99;for(const f of FROM){const n=holes(wx,wy,f,fl);if(!n)return f;if(n<bn){bn=n;b=f}}return b};
function make(cv,wx,wy,f,get){const S=2,W=PR*2,H=PU+PD;
  if(!PM){PM=spot();const m=PM.getContext('2d');m.scale(PR*S,H/2*S);m.translate(1,1);const q=m.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'#000');q.addColorStop(.6,'rgba(0,0,0,.8)');q.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=q;m.fillRect(-1,-1,2,2)}
  const g=cv.getContext('2d'),l=wx-PR+f[0],t=wy-PU+f[1];let whole=true;g.globalCompositeOperation='source-over';g.clearRect(0,0,W*S,H*S);
  for(let cy=Math.floor(t/GCH);cy*GCH<t+H;cy++)for(let cx=Math.floor(l/GCH);cx*GCH<l+W;cx++){const im=get(cx,cy);if(!im){whole=false;continue}const x=Math.max(l,cx*GCH),y=Math.max(t,cy*GCH),w=Math.min(l+W,cx*GCH+GCH)-x,h=Math.min(t+H,cy*GCH+GCH)-y;
    g.drawImage(im.c,(x-cx*GCH)*im.s,(y-cy*GCH)*im.s,w*im.s,h*im.s,(x-l)*S,(y-t)*S,w*S,h*S)}
  /* floor only: where that place has a wall of its own, leave it out */
  g.globalCompositeOperation='destination-out';for(let cy=Math.floor(t/GCH);cy*GCH<t+H;cy++)for(let cx=Math.floor(l/GCH);cx*GCH<l+W;cx++){const L=KB.get(cx+','+cy);if(!L)continue;g.save();g.scale(S,S);g.translate(-l,-t);g.beginPath();let n=0;
    for(const e of L)if(e[2]>l-9&&e[0]<l+W+9&&Math.min(e[1],e[3])<t+H+6&&Math.max(e[1],e[3])>t-DEEP-PD){strip(g,...e);n++}if(n)g.fill();g.restore()}
  g.globalCompositeOperation='destination-in';g.drawImage(PM,0,0);return whole}
function patch(c,wx,wy,ox,oy,get,fl,who){const W=PR*2,H=PU+PD,put=(cv,x,y,a)=>{const o=c.globalAlpha;c.globalAlpha=o*a;c.drawImage(cv,x-PR+ox,y-PU+oy,W,H);c.globalAlpha=o};
  if(who){PC=PC||spot();const now=performance.now();let k=PW.get(who);if(!k||now-k.at>400)PW.set(who,k={f:pick(wx,wy,fl),o:null,t:0});else if(!k.o&&holes(wx,wy,k.f,fl)>1){const f=pick(wx,wy,fl);if(f!==k.f){k.o=k.f;k.f=f;k.t=now}}
    k.at=now;const a=k.o?Math.min(1,(now-k.t)/250):1;if(k.o){make(PC,wx,wy,k.o,get);put(PC,wx,wy,1-a)}make(PC,wx,wy,k.f,get);put(PC,wx,wy,a);if(a===1)k.o=null;return}
  wx=Math.round(wx/24)*24;wy=Math.round(wy/12)*12;const key=wx+','+wy;let k=PK.get(key);
  if(!k){if(PK.size>60)PK.delete(PK.keys().next().value);const cv=spot();if(make(cv,wx,wy,pick(wx,wy,fl),get))PK.set(key,k={cv});else return}put(k.cv,wx,wy,1)}

/* E: D, T, O, DUN, N, HW, HH, OX, CAVE, STONE, end (first row of the floor below), GS, stairs [[x,y]..], fx.GTX (the field's ground pictures) */
function* paint(g,E){
  const{D,T,O,DUN,N,HW,HH,OX,CAVE,STONE,end,GS,stairs}=E,bx=D.bx,by=D.by,bw=D.c.width/GS,bh=D.c.height/GS;
  const{fl,F,LV}=edge(E);
  const sx=(u,v)=>(u-v)*HW+OX,sy=(u,v)=>(u+v)*HH,seen=(x,y,m)=>x>bx-m&&x<bx+bw+m&&y>by-m&&y<by+bh+m;
  g.save();g.fillStyle='#0a0a0e';g.fillRect(bx,by,bw,bh);

  /* ---- marching squares, four steps a tile ---- */
  const S=4,i0=D.i0-3,j0=D.j0-3,W=(D.i1+3-i0)*S+1,L=(D.j1+3-j0)*S+1,M=190;
  const fv=new Float32Array(W*L),ro=new Float32Array(W*L),gv=new Float32Array(W*L).fill(-1),R=3,Q=2*R+1;let any=false;
  for(let y=0;y<L;y++){for(let x=0;x<W;x++){const u=i0+x/S,v=j0+y/S;if(seen(sx(u,v),sy(u,v),M+90))fv[y*W+x]=F(u,v)}if(y%30===29)yield 0}
  for(let y=0;y<L;y++){let a=0;for(let x=0;x<W;x++){a+=fv[y*W+x]-(x>=Q?fv[y*W+x-Q]:0);if(x>=R*2)ro[y*W+x-R]=a/Q}}
  for(let x=0;x<W;x++){let a=0;for(let y=0;y<L;y++){a+=ro[y*W+x]-(y>=Q?ro[(y-Q)*W+x]:0);if(y>=R*2){const j=y-R,u=i0+x/S,v=j0+j/S;if(!seen(sx(u,v),sy(u,v),M+24))continue;const q=gv[j*W+x]=a/Q-LV(u,v);if(q>0)any=true}}}
  yield 0;
  /* no edge here: still go on when a room is close by, its rocks reach this far */
  if(!any){for(let j=D.j0-4;j<D.j1+4&&!any;j++)for(let i=D.i0-4;i<D.i1+4;i++)if(fl(i,j)){any=true;break}if(!any){g.restore();return}}
  /* the outline of f at 0: path = the part below it (or above it, with inside), segs = the pieces of the line */
  function* march(f,out,SEG,inside){const sg=inside?-1:1;
    for(let y=0;y<L-1;y++){let run=-1;const row=j0+y/S,flush=x=>{if(run<0)return;const a=i0+run/S,b=i0+x/S,c=row+1/S;out.moveTo(sx(a,row),sy(a,row));out.lineTo(sx(b,row),sy(b,row));out.lineTo(sx(b,c),sy(b,c));out.lineTo(sx(a,c),sy(a,c));out.closePath();run=-1};
    for(let x=0;x<W-1;x++){const q=[f[y*W+x]*sg,f[y*W+x+1]*sg,f[(y+1)*W+x+1]*sg,f[(y+1)*W+x]*sg],n=q.reduce((s,z)=>s+(z>0),0);
      if(!n){if(run<0)run=x;continue}flush(x);if(n===4)continue;
      const P=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],pts=[],cut=[];
      for(let k=0;k<4;k++){const m=(k+1)&3,a=q[k]>0,b=q[m]>0;if(!a)pts.push(P[k]);if(a!==b){const t=q[k]/(q[k]-q[m]),c=[P[k][0]+(P[m][0]-P[k][0])*t,P[k][1]+(P[m][1]-P[k][1])*t];pts.push(c);cut.push(c)}}
      pts.forEach((p,k)=>{const u=i0+p[0]/S,v=j0+p[1]/S;k?out.lineTo(sx(u,v),sy(u,v)):out.moveTo(sx(u,v),sy(u,v))});out.closePath();
      for(let k=0;k+1<cut.length;k+=2){const A=[i0+cut[k][0]/S,j0+cut[k][1]/S],B=[i0+cut[k+1][0]/S,j0+cut[k+1][1]/S];if(!SEG)continue;const gu=q[1]+q[2]-q[0]-q[3],gw=q[2]+q[3]-q[0]-q[1];SEG.push([A,B,gu+gw,gu-gw])}}
    flush(W-1);if(y%24===23)yield 0}
  }
  const out=new Path2D(),SEG=[];yield* march(gv,out,SEG);
  yield 1;

  /* ---- floor: earth and moss in the field's own textures, then the slabs one by one ---- */
  /* rooms keep the look they had: paving where the map says stone, and a good part of the rest */
  const st=(u,v)=>{let m=9;for(const[a,b]of stairs)m=Math.min(m,Math.hypot(u-a,v-b));return m};
  const PV=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),c=i>=0&&j>=0&&i<N&&j<N&&T[j*N+i]===STONE?1:0;return vn(u/6.5,v/6.5,11)*.62+vn(u/2.4,v/2.4,12)*.38+c*.13+Math.max(0,3.4-st(u,v))*.3};
  const wet=(u,v)=>vn(u/5,v/5,21)*.6+vn(u/1.9,v/1.9,22)*.4+(F(u,v)<.99?.1:0);
  /* bare earth, then moss ground with a ragged, crisp border in the damp places. The field's own textures, laid the way the field lays them */
  g.fillStyle='#3a322b';g.fillRect(bx,by,bw,bh);const tx=E.fx.GTX,FF=window.FIELDFX;
  const lay=k=>{const[t,tl]=FF.tile(k,tx),m=window.CLARITY&&CLARITY.hard?CLARITY.tex(t,tl*HW*1.414*GS,null):t,q=g.createPattern(m,'repeat'),z=tl/m.width;q.setTransform(new DOMMatrix([HW*z,HH*z,-HW*z,HH*z,OX,0]));return q};
  if(FF){g.fillStyle=lay(3);g.fillRect(bx,by,bw,bh);yield 1}
  /* underground light: the same ground, cooler and a step darker */
  g.globalCompositeOperation='multiply';g.fillStyle='#9a9694';g.fillRect(bx,by,bw,bh);g.globalCompositeOperation='source-over';
  if(FF){const mv=new Float32Array(W*L).fill(-1);for(let y=0;y<L;y++){for(let x=0;x<W;x++)if(gv[y*W+x]>-.12){const u=i0+x/S,v=j0+y/S;mv[y*W+x]=wet(u,v)-.6+(vn(u*2.7,v*2.7,25)-.5)*.16+(H2(x+i0*S,y+j0*S,26)-.5)*.07}if(y%30===29)yield 0}
    const A=new Path2D(),MS=lay(1);yield* march(mv,A,null,true);g.save();g.translate(0,1.2);g.fillStyle='rgba(12,11,9,.6)';g.fill(A);g.restore();g.fillStyle=MS;g.fill(A);g.globalCompositeOperation='multiply';g.fillStyle='#a9bb9a';g.fill(A);g.globalCompositeOperation='source-over';yield 1}
  /* small stones lying in the earth */
  for(let j=D.j0;j<D.j1;j++){for(let i=D.i0;i<D.i1;i++){if(!fl(i,j)||!seen(sx(i,j),sy(i,j),50))continue;for(let z=0;z<5;z++){const r=H2(i,j,150+z);if(r>.62)continue;const u=i+H2(i,j,160+z),v=j+H2(i,j,170+z),x=sx(u,v),y=sy(u,v),w=1+r*r*5.5,c=88+H2(i,j,180+z)*34|0;g.fillStyle='rgba(8,7,8,.6)';g.fillRect(x-w*.9,y-w*.1,w*2.1,w*.95);g.fillStyle=`rgb(${c*.86|0},${c*.82|0},${c*.76|0})`;g.beginPath();g.ellipse(x,y,w,w*.62,0,0,6.283);g.fill();g.fillStyle='rgba(225,214,190,.28)';g.fillRect(x-w*.5,y-w*.45,w*.8,w*.3)}}if(j%8===7)yield 1}
  g.imageSmoothingQuality='high';
  const slab=(im,a,b,k,x0,x1,u,v,dx,dy,rot)=>{const y0=SEAM[k]*K,h=(SEAM[k+1]-SEAM[k])*K,w=x1-x0,s=TL/K;g.save();g.transform(HW*s,HH*s,-HW*s,HH*s,sx(u,v)+dx,sy(u,v)+dy);if(rot)g.rotate(rot);g.drawImage(im,x0,y0,w,h,-w/2,-h/2,w,h);g.restore()};
  let n=0;const A0=Math.floor((D.i0-3)/8)-1,A1=Math.ceil((D.i1+3)/8),B0=Math.floor((D.j0-3)/8),B1=Math.ceil((D.j1+3)/8);
  for(let B=B0;B<=B1;B++)for(let k=0;k<8;k++){const v=B*8+(SEAM[k]+SEAM[k+1])/2*TL;if(v<D.j0-2||v>D.j1+2)continue;
    for(let A=A0;A<=A1;A++)for(let m=0;m<JOINT[k].length;m++){const a=JOINT[k][m],b=m+1<JOINT[k].length?JOINT[k][m+1]:JOINT[k][0]+SM,u=A*8+(a+b)/2*TL,x=sx(u,v),y=sy(u,v);
      if(!seen(x,y,70)||F(u,v)<.3)continue;const p=PV(u,v),r=H2(A*61+m,B*13+k,31);if(p<.47+(r-.5)*.1||r>.965&&st(u,v)>3)continue;
      const loose=p<.56&&st(u,v)>2.5,ro=loose?(H2(m,k+A*7,33)-.5)*.13:0,ox=loose?(H2(k,m+B*5,34)-.5)*4:0;
      slab(under,a,b,k,a*K,b*K,u,v,ox+1,2.2,ro);slab(SL[(q=>q<.42?0:q<.74?1:2)(vn(u/7,v/7,36)*.55+H2(A*61+m,B*13+k,37)*.5)],a,b,k,a*K,b*K,u,v,ox,loose?.8:0,ro);if(++n%26===0)yield 1}}
  yield 1;
  /* moss that has crept over the joints: small crisp tufts, thick in the damp places and along the walls */
  for(let j=D.j0;j<D.j1;j++){for(let i=D.i0;i<D.i1;i++){if(!fl(i,j)||!seen(sx(i,j),sy(i,j),60))continue;const w=wet(i+.5,j+.5);if(w<.5)continue;
      if(!IM.moss.ok)continue;const q=Math.min(3,Math.round((w-.5)*15));for(let z=0;z<q;z++){const u=i+H2(i,j,40+z),v=j+H2(i,j,60+z),z2=14+H2(i,j,80+z)*26,f=H2(i,j,84+z)<.5?-1:1;g.save();g.translate(sx(u,v),sy(u,v));g.scale(f,1);g.drawImage(IM.moss,((H2(i,j,88+z)*6)|0)*128,0,128,96,-z2/2,-z2*.2,z2,z2*.42);g.restore()}}if(j%6===5)yield 1}
  /* what is left lying about: bones of those who stayed, and iron drains between the slabs */
  for(let j=D.j0;j<D.j1;j++){for(let i=D.i0;i<D.i1;i++){if(!fl(i,j)||O[j*N+i]||F(i+.5,j+.5)<.99||st(i,j)<3)continue;const r=H2(i,j,190),x=sx(i+.5,j+.5),y=sy(i+.5,j+.5);if(!seen(x,y,50))continue;
      if(r<.019){const n=2+(H2(i,j,191)*4|0);for(let z=0;z<n;z++){const a=H2(i,j,192+z)*3.14,X=x+(H2(i,j,197+z)-.5)*30,Y=y+(H2(i,j,202+z)-.5)*14,l=4+H2(i,j,207+z)*3,c=Math.cos(a)*l,d=Math.sin(a)*l*.55;for(const[col,w,o]of[['rgba(6,6,8,.65)',2.8,1.2],['#b5aa8a',1.8,0]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(X-c,Y-d+o);g.lineTo(X+c,Y+d+o);g.stroke()}g.fillStyle='#d6cbab';for(const e of[-1,1]){g.beginPath();g.arc(X+c*e,Y+d*e-.4,1.35,0,6.283);g.fill()}}
        if(r<.011){g.fillStyle='rgba(6,6,8,.6)';g.beginPath();g.ellipse(x+1,y+1.4,5,2.2,0,0,6.283);g.fill();skull(g,x,y+1,H2(i,j,212)<.5?-1:1)}}
      else if(r>.991){g.save();g.transform(HW/32,HH/32,-HW/32,HH/32,x,y);g.fillStyle='#141317';g.fillRect(-15,-15,30,30);g.fillStyle='#6d675a';g.fillRect(-14,-14,28,28);g.fillStyle='#08080b';g.fillRect(-10.5,-10.5,21,21);g.fillStyle='#55565c';for(let z=-8.5;z<10;z+=4.2)g.fillRect(z-.9,-10.5,1.8,21);g.fillStyle='#8b8d94';for(let z=-8.5;z<10;z+=4.2)g.fillRect(z-.9,-10.5,.6,21);g.fillStyle='#4a4b50';g.fillRect(-10.5,-1,21,2);g.restore()}}if(j%8===7)yield 1}
  /* broad pools of light and shade, so no pattern reads across a room */
  for(let j=Math.floor((D.j0-6)/5)*5;j<D.j1+6;j+=5)for(let i=Math.floor((D.i0-6)/5)*5;i<D.i1+6;i+=5){const u=i+H2(i,j,91)*5,v=j+H2(i,j,92)*5,x=sx(u,v),y=sy(u,v),r=90+H2(i,j,93)*90,dk=H2(i,j,94)<.6;if(!seen(x,y,r))continue;
    g.save();g.translate(x,y);g.scale(1,.5);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,dk?'rgba(8,8,14,.2)':'rgba(222,204,166,.08)');q.addColorStop(1,dk?'rgba(8,8,14,0)':'rgba(214,196,160,0)');g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore()}
  yield 1;

  /* ---- everything past the floor's edge ---- */
  const back=[],front=[],LT=[],mine=(x,y)=>x>=bx&&x<bx+GCH&&y>=by&&y<by+GCH/* each fire belongs to the one piece of ground it stands on */;/* LT: lights of this place, x, y, reach, colour */
  /* which edges carry a wall: those with the floor toward the viewer. A stretch under two steps long goes with what stands on both sides of it, so a wall does not stop at every bend */
  {const id=p=>Math.round(p[0]*64)*65536+Math.round(p[1]*64),at=new Map();for(const s of SEG){s[4]=s[2]>.07*Math.abs(s[3]);for(const p of[s[0],s[1]]){const k=id(p);at.has(k)?at.get(k).push(s):at.set(k,[s])}}
  for(const kind of[false,true]){const done=new Set();for(const s of SEG){if(s[4]!==kind||done.has(s))continue;const run=[s],stop=new Set();let len=0,open=false;done.add(s);
    for(let i=0;i<run.length;i++){const e=run[i];len+=Math.hypot(e[0][0]-e[1][0],e[0][1]-e[1][1]);for(const p of[e[0],e[1]]){const L=at.get(id(p));if(L.length<2)open=true;for(const m of L){if(m===e)continue;if(m[4]!==kind)stop.add(m);else if(!done.has(m)){done.add(m);run.push(m)}}}}
    if(!open&&stop.size>1&&len<(kind?3.4:2.2))for(const e of run)e[4]=!kind}}}
  yield 1;
  for(const[A,B,way,wx,wall]of SEG){let a=A,b=B;if(sx(...a)>sx(...b)){a=B;b=A}const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;(wall?back:front).push([sx(...a),sy(...a),sx(...b),sy(...b),u,v,a,b,way,wx])}
  /* where a wall meets the open edge: it ends in a pillar */
  const ends=[],EK=new Set();for(const e of front)for(const p of[e[6],e[7]])EK.add(Math.round(p[0]*64)*65536+Math.round(p[1]*64));for(const e of back)for(const p of[e[6],e[7]])if(EK.has(Math.round(p[0]*64)*65536+Math.round(p[1]*64)))ends.push(p);
  /* wall height: about a hero's height, lower and broken where a room lies close behind it */
  const hc=new Map(),hAt=(u,v)=>{const key=Math.round(u*8)*8192+Math.round(v*8);let h=hc.get(key);if(h!==undefined)return h;h=47+(vn(u*.6,v*.6,51)-.5)*9;for(let d=.3;d<2;d+=.05)if(F(u-d,v-d)>.1){h=Math.min(h,Math.max(9,d*32-13));break}hc.set(key,h);return h};
  const kerbs=front.concat(back.filter(e=>hAt(e[4],e[5])<13));back.sort((p,q)=>p[1]+p[3]-q[1]-q[3]);kerbs.sort((p,q)=>p[1]+p[3]-q[1]-q[3]);
  /* shade on the floor at the foot of the walls and along the open edge */
  for(const d of[4,8,12,17,23]){g.beginPath();for(const[x0,y0,x1,y1]of back){if(x1-x0<.05)continue;g.moveTo(x0,y0-6);g.lineTo(x1,y1-6);g.lineTo(x1,y1+d);g.lineTo(x0,y0+d);g.closePath()}g.fillStyle='rgba(4,4,9,.2)';g.fill()}
  yield 1;
  g.fillStyle='#0a0a0e';g.fill(out);yield 1;
  /* the near edge: a course of cut stone going down into the dark */
  const pat=IM.wall.ok?g.createPattern(IM.wall,'repeat'):null,SP=768;
  /* one piece of wall: ty = which line of wall.webp (world px) lies on y0; steep pieces are seen edge on and stay plain */
  const face=(x0,y0,x1,y1,t0,t1,bot,ty,plain)=>{const w=x1-x0;if(w<.05)return;const s=(y1-y0)/w,m=((x0%SP)+SP)%SP;if(pat&&Math.abs(s)<2.2){pat.setTransform(new DOMMatrix([.5,.5*s,0,.5,x0-m,y0-s*m-ty]));g.fillStyle=pat}else g.fillStyle=plain;
    g.beginPath();g.moveTo(x0-.35,y0+t0-.35*s);g.lineTo(x1+.35,y1+t1+.35*s);g.lineTo(x1+.35,y1+bot+.35*s);g.lineTo(x0-.35,y0+bot-.35*s);g.closePath();g.fill()};
  /* rocks: sharp beside the walls, darker with every step away, gone after three tiles */
  const RK=[];
  if(dim)for(let j=D.j0-4;j<D.j1+4;j++)for(let i=D.i0-4;i<D.i1+4;i++)for(let z=0;z<3;z++){const u=i+.15+.7*H2(i,j,101+z),v=j+.15+.7*H2(i,j,103+z);let x=sx(u,v),y=sy(u,v);if(!seen(x,y,130)||F(u,v)>.02)continue;
      let bd=9,fd=9;for(let d=.3;d<3.4;d+=.3){if(bd>8&&F(u+d,v+d)>.25)bd=d;if(fd>8&&F(u-d,v-d)>.25)fd=d}
      let nd=9;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(fl(i+a,j+b))nd=Math.min(nd,Math.hypot(Math.max(0,Math.abs(i+a+.5-u)-.5),Math.max(0,Math.abs(j+b+.5-v)-.5)));
      if(nd>2.9||fd<.75&&bd>8)continue;const up=bd<9&&bd<=fd;let h=0;if(up){h=hAt(u+bd,v+bd);if(fd<1.9)continue}else if(fd>8&&bd>8&&nd<.5)continue;
      const size=(up?30:30)+H2(i,j,105+z)*26-nd*2,lv=Math.min(3,Math.floor(nd*1.25+H2(i,j,107+z)*.6)+1);y-=up?h-7:-17;RK.push([x,y,size,lv,(H2(i,j,109+z)*6)|0,H2(i,j,111+z)<.5?-1:1])}
  RK.sort((a,b)=>a[1]-b[1]);n=0;
  for(const[x,y,z,lv,k,f]of RK){const c=ROCK[k],h=z*c[3]/c[2];g.save();g.translate(x,y);g.scale(f,1);g.drawImage(dim[lv],...c,-z/2,-h*.62,z,h*.86);g.restore();if(++n%40===0)yield 1}
  yield 1;
  n=0;for(const[x0,y0,x1,y1]of kerbs){face(x0,y0,x1,y1,0,0,17.5,WALL,'#24221f');if(++n%40===0)yield 1}
  /* its kerb: a row of cut blocks seen from above, so the edge has a thickness on every side */
  const q=.62,strip=(list,up,o,dy,c,w)=>{g.save();g.scale(1,q);g.lineCap='round';g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const e of list){const[nx,ny]=nrm(e),a=up?hAt(...e[6]):0,b=up?hAt(...e[7]):0;g.moveTo(e[0]+nx*o,(e[1]+dy-a)/q+ny*o);g.lineTo(e[2]+nx*o,(e[3]+dy-b)/q+ny*o)}g.stroke();g.restore()},
    nrm=e=>{let a=(e[3]-e[1])/q,b=e[0]-e[2];const l=Math.hypot(a,b)||1;a/=l;b/=l;/* away from the floor */if(a*e[9]*HW+b*e[8]*HH>0){a=-a;b=-b}return[a,b]},
    /* the joints between the blocks */
    joints=(list,up,w)=>{g.strokeStyle='rgba(12,12,15,.85)';g.lineWidth=1.1;g.beginPath();for(const e of list){const[A,B]=[e[6],e[7]],flat=e[2]-e[0]>Math.abs(e[3]-e[1])*1.2,k=p=>(flat?p[0]-p[1]:p[0]+p[1])/.86+.13,a=k(A),b=k(B),m=Math.floor(Math.max(a,b));if(Math.floor(Math.min(a,b))===m||a===b)continue;const t=(m-a)/(b-a),x=e[0]+(e[2]-e[0])*t,y=e[1]+(e[3]-e[1])*t-(up?hAt(...A):0),[nx,ny]=nrm(e);g.moveTo(x-nx*.6,y-ny*.6*q);g.lineTo(x+nx*w,y+ny*w*q)}g.stroke()};
  KB.set(Math.round(bx/GCH)+','+Math.round(by/GCH),front.filter(e=>e[0]<bx+bw+30&&e[2]>bx-30&&Math.max(e[1],e[3])>by-60&&Math.min(e[1],e[3])<by+bh+30).map(e=>[e[0],e[1],e[2],e[3],...nrm(e)]));
  strip(kerbs,0,4,.8,'#0c0c10',12.5);yield 1;strip(kerbs,0,4,0,'#5b554b',10);yield 1;strip(kerbs,0,6.2,0,'#494439',4.5);strip(kerbs,0,.4,0,'#958c78',1.5);yield 1;joints(kerbs,0,9);yield 1;
  /* the walls, far ones first, each with its lit top */
  n=0;for(const e of back){const[x0,y0,x1,y1,,,a,b]=e,ha=hAt(...a),hb=hAt(...b);if(x1-x0<.05)continue;
    face(x0,y0,x1,y1,-ha,-hb,0,WALL-(WALL-(ha+hb)/2),'#3a3732');
    if(++n%16===0)yield 1}
  /* the coping: as thick as the wall, and seen from above, so a wall that turns end on still has its width */
  strip(back,1,4,.6,'#0c0c10',11.5);yield 1;strip(back,1,4,0,'#5d574c',9.2);yield 1;strip(back,1,6,0,'#494439',4.2);strip(back,1,.3,0,'#a89e88',1.5);yield 1;joints(back,1,8.4);yield 1;
  /* half pillars bound into the wall, about every five steps, each a little higher than the coping */
  if(pat)for(const e of back){const[x0,y0,x1,y1,u,v]=e,c=Math.floor(x1/PIT);if(Math.floor(x0/PIT)===c||x1-x0<.05)continue;const s=(y1-y0)/(x1-x0),X=c*PIT,Y=y0+s*(X-x0),h=hAt(u,v);if(Math.abs(s)>1.1||h<38)continue;pier(g,X,Y,s,h+8,pat);if(H2(c,Math.round(Y/200),145)<.34)web(g,X+12,Y-h+2+s*12,s,22);if(((c%2)+2)%2===0||H2(c,Math.round(Y/200),146)<.3){torch(g,X,Y-h*.62);mine(X,Y-h*.62-9)&&fire(X,Y-h*.62-9,0);LT.push([X,Y+10,175,'255,186,112'])}}
  yield 1;
  if(pat){const got=[];ends.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);for(const p of ends){const X=sx(...p),Y=sy(...p);if(got.some(q=>Math.hypot(q[0]-X,q[1]-Y)<26))continue;got.push([X,Y]);pier(g,X,Y+2,0,Math.max(30,hAt(...p))+9,pat);const h=Math.max(30,hAt(...p))+9;bowl(g,X,Y+2-h);mine(X,Y-h-7)&&fire(X,Y-h-7,1);LT.push([X,Y+6,112,'255,186,112'])}}
  yield 1;
  /* what the builders let into the wall in the bays between the pillars: graves, bone shelves, candles, a barred vent, a carved stone */
  for(const e of back){const[x0,y0,x1,y1,u,v]=e,c=Math.floor((x1+PIT/2)/PIT);if(Math.floor((x0+PIT/2)/PIT)===c||x1-x0<.05||H2(c,Math.round(y0/200),141)<.2)continue;const s=(y1-y0)/(x1-x0),X=c*PIT-PIT/2;if(Math.abs(s)>.75||hAt(u,v)<41)continue;const Y=y0+s*(X-x0),k=H2(c,Math.round(y0/200),144);const f=k<.2?niche:k<.45?bones:k<.6?candles:k<.72?vent:k<.88?chains:carved;f(g,X,Y,s,H2(c,7,143));if(f===candles)LT.push([X,Y-4,80,'255,176,96'])}
  /* creepers hanging over the coping */
  if(IM.moss.ok)for(const e of back){const[x0,y0,x1,y1,u,v]=e,c=Math.floor(x1/37);if(Math.floor(x0/37)===c||x1-x0<.05||H2(c,Math.round(y0/90),151)<.66||hAt(u,v)<38)continue;const s=(y1-y0)/(x1-x0),h=hAt(u,v);if(Math.abs(s)>1)continue;for(let z=0;z<3;z++){const w=18-z*4+H2(c,z,152)*8,l=9+H2(c,z,153)*8;g.save();g.transform(1,s,0,1,c*37+(H2(c,z,154)-.5)*8,y0-h+z*9-3);g.drawImage(IM.moss,((H2(c,z,155)*6)|0)*128,0,128,96,-w/2,-2,w,l);g.restore()}}
  yield 1;
  /* fallen stones at the foot of the walls, on the strip outside the walkable tiles */
  if(dim)for(const[,,,,u,v]of back){const c=Math.round(u*4),d=Math.round(v*4),r=H2(c,d,121);if(r>.2||F(u+.06,v+.06)>.42)continue;const z=7+H2(c,d,122)*11,k=(H2(c,d,123)*6)|0,q=ROCK[k],h=z*q[3]/q[2],x=sx(u,v),y=sy(u,v)+3;
    g.fillStyle='rgba(4,4,8,.5)';g.beginPath();g.ellipse(x+1,y,z*.55,z*.2,0,0,6.283);g.fill();g.drawImage(dim[0],...q,x-z/2,y-h*.9,z,h)}
  yield 1;
  /* pillars, graves and boulders stand in a little shade of their own */
  for(let j=D.j0;j<D.j1;j++)for(let i=D.i0;i<D.i1;i++){const o=O[j*N+i];if(!fl(i,j)||o!==2&&o!==3&&o!==21)continue;const x=sx(i,j),y=sy(i,j)+HH;if(!seen(x,y,40))continue;
    g.save();g.translate(x+4,y+1);g.scale(1,.42);const q=g.createRadialGradient(0,0,0,0,0,24);q.addColorStop(0,'rgba(4,4,8,.62)');q.addColorStop(1,'rgba(4,4,8,0)');g.fillStyle=q;g.fillRect(-24,-24,48,48);g.restore()}
  yield 1;
  /* the dark of the place and the fires in it: one small light picture laid over the painting. It only dims, so every line stays as sharp as it was drawn */
  for(const[a,b]of stairs)LT.push([sx(a,b),sy(a,b),a===stairs[0][0]?190:120,a===stairs[0][0]?'232,226,206':'255,190,120']);
  {const q=8,c=mk(bw/q+2,bh/q+2),l=c.getContext('2d');l.fillStyle='#9698a4';l.fillRect(0,0,c.width,c.height);l.globalCompositeOperation='lighter';l.scale(1/q,1/q);l.translate(-bx,-by);
    for(const[x,y,R,col]of LT){if(!seen(x,y,R))continue;l.save();l.translate(x,y);l.scale(1,.72);const z=l.createRadialGradient(0,0,0,0,0,R);z.addColorStop(0,`rgba(${col},.62)`);z.addColorStop(.45,`rgba(${col},.32)`);z.addColorStop(1,`rgba(${col},0)`);l.fillStyle=z;l.fillRect(-R,-R,R*2,R*2);l.restore()}
    g.globalCompositeOperation='multiply';g.imageSmoothingEnabled=true;g.drawImage(c,bx,by,c.width*q,c.height*q);g.globalCompositeOperation='source-over'}
  g.restore();yield 1}
/* a half pillar: base, shaft of three stones, capital. X, Y = the foot of the wall; s = its slope */
function pier(g,X,Y,s,h,pat){const w=11,bar=(a,b,x,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(X-x,Y-a-s*x*.6);g.lineTo(X,Y-a+3);g.lineTo(X+x,Y-a+s*x*.6);g.lineTo(X+x,Y-b+s*x*.6);g.lineTo(X,Y-b+3);g.lineTo(X-x,Y-b-s*x*.6);g.closePath();g.fill()};
  const side=(d,x,a,b,ty,sh)=>{/* one of its two faces, d -1 left, 1 right */const k=d<0?(3+s*x*.6)/x:(s*x*.6-3)/x,L=d<0?X-x:X,Y0=d<0?Y-s*x*.6:Y+3;pat.setTransform(new DOMMatrix([.5,.5*k,0,.5,L-((X*7)%600+600)%600,Y0-k*(((X*7)%600+600)%600)-b-ty]));g.fillStyle=pat;g.beginPath();g.moveTo(L,Y0-a);g.lineTo(L+x,Y0+k*x-a);g.lineTo(L+x,Y0+k*x-b);g.lineTo(L,Y0-b);g.closePath();g.fill();if(sh){g.fillStyle=sh;g.fill()}};
  bar(0,h-2,w+.8,'#141317');
  for(const[d,sh]of[[-1,'rgba(222,208,178,.16)'],[1,'rgba(6,6,12,.4)']]){side(d,w,0,h-5,6,sh);side(d,w+3,0,7,54,sh);side(d,w+3,h-7,h,0,sh)}
  g.fillStyle='#6a6458';g.beginPath();g.moveTo(X-w-3,Y-h-s*(w+3)*.6);g.lineTo(X,Y-h+3);g.lineTo(X+w+3,Y-h+s*(w+3)*.6);g.lineTo(X,Y-h-5);g.closePath();g.fill();g.strokeStyle='#a79d87';g.lineWidth=1.1;g.beginPath();g.moveTo(X-w-3,Y-h-s*(w+3)*.6);g.lineTo(X,Y-h+3);g.lineTo(X+w+3,Y-h+s*(w+3)*.6);g.stroke()}

/* fires: their flames are drawn live (fires), on the brackets and bowls painted here */
const FL=[],fire=(x,y,k)=>{if(!FL.some(f=>Math.abs(f[0]-x)<10&&Math.abs(f[1]-y)<10))FL.push([x,y,k])};
function torch(g,X,Y){g.strokeStyle='#0e0d10';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(X,Y+7);g.lineTo(X,Y-6);g.stroke();g.strokeStyle='#6b4a2a';g.lineWidth=2.8;g.stroke();g.strokeStyle='#a87a48';g.lineWidth=.8;g.beginPath();g.moveTo(X-.8,Y+6);g.lineTo(X-.8,Y-5);g.stroke();g.fillStyle='#0e0d10';g.fillRect(X-4.6,Y-8.4,9.2,5);g.fillStyle='#565960';g.fillRect(X-3.8,Y-7.6,7.6,3.4);g.fillStyle='#a3a7af';g.fillRect(X-3.8,Y-7.6,7.6,.9);g.fillStyle='#3c3e44';g.fillRect(X-2.6,Y+1,5.2,2)}
function bowl(g,X,Y){g.fillStyle='#0e0d10';g.beginPath();g.moveTo(X-9,Y-7);g.lineTo(X+9,Y-7);g.lineTo(X+5,Y+2);g.lineTo(X-5,Y+2);g.closePath();g.fill();g.fillStyle='#4a4c53';g.beginPath();g.moveTo(X-8,Y-6.2);g.lineTo(X+8,Y-6.2);g.lineTo(X+4.4,Y+1);g.lineTo(X-4.4,Y+1);g.closePath();g.fill();g.fillStyle='#a3a7af';g.fillRect(X-8,Y-6.6,16,1.1);g.fillStyle='#2b1a10';g.beginPath();g.ellipse(X,Y-6.6,6.6,1.7,0,0,6.283);g.fill()}
function web(g,X,Y,s,R){g.save();g.transform(1,s,0,1,X,Y);g.strokeStyle='rgba(206,208,214,.42)';g.lineWidth=.6;g.beginPath();for(let k=0;k<5;k++){const a=k/4*1.571;g.moveTo(0,0);g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}for(const q of[.35,.6,.85])for(let k=0;k<4;k++){const a=k/4*1.571,b=(k+1)/4*1.571,m=(a+b)/2;g.moveTo(Math.cos(a)*R*q,Math.sin(a)*R*q);g.quadraticCurveTo(Math.cos(m)*R*q*.86,Math.sin(m)*R*q*.86,Math.cos(b)*R*q,Math.sin(b)*R*q)}g.stroke();g.restore()}
/* the other things in the bays; all stand on the wall's slope like niche */
const inWall=(g,X,Y,s,f)=>{g.save();g.transform(1,s,0,1,X,Y);f();g.restore()};
const box=(g,x,y,w,h)=>{g.fillStyle='#17161a';g.fillRect(x-4,y-4,w+8,h+8);g.fillStyle='#857c6b';g.fillRect(x-3.2,y-3.2,w+6.4,h+6.4);g.fillStyle='#b9ae95';g.fillRect(x-3.2,y-3.2,w+6.4,1);g.fillStyle='#4b463d';g.fillRect(x-3.2,y+h+2,w+6.4,1.2);g.fillStyle='#0b0b0f';g.fillRect(x,y,w,h)};
const skull=(g,x,y,k)=>{g.fillStyle='#cfc4a6';g.beginPath();g.ellipse(x,y-3.4,3.1,3,0,0,6.283);g.fill();g.fillRect(x-1.8,y-1.6,3.6,1.8);g.fillStyle='#8f866c';g.fillRect(x+1.4,y-5,1.4,3.4);g.fillStyle='#14110f';g.fillRect(x-2+k*.5,y-3.8,1.5,1.6);g.fillRect(x+.5+k*.5,y-3.8,1.5,1.6);g.fillRect(x-.8,y-.6,.6,.8);g.fillRect(x+.5,y-.6,.6,.8)};
function bones(g,X,Y,s,k){inWall(g,X,Y,s,()=>{for(const[y,n]of[[-36,0],[-20,1]]){box(g,-17,y,34,9);g.save();g.beginPath();g.rect(-17,y,34,9);g.clip();for(let i=0;i<4;i++){const x=-13+i*8.6+(H2(i,n,161+k*9|0)-.5)*2;if(H2(i,n+3,162+k*9|0)<.68)skull(g,x,y+8.6,k);else{g.strokeStyle='#b9ae90';g.lineWidth=1.5;g.beginPath();g.moveTo(x-3.4,y+7.6);g.lineTo(x+3.4,y+5.8);g.moveTo(x-3,y+5.6);g.lineTo(x+3,y+8);g.stroke()}}g.restore()}})}
function vent(g,X,Y,s){inWall(g,X,Y,s,()=>{box(g,-10,-36,20,21);g.strokeStyle='#5b5a5e';g.lineWidth=1.7;g.beginPath();for(const x of[-6,-2,2,6]){g.moveTo(x,-36);g.lineTo(x,-15)}g.moveTo(-10,-29);g.lineTo(10,-29);g.moveTo(-10,-21);g.lineTo(10,-21);g.stroke();g.strokeStyle='#9a9a9e';g.lineWidth=.6;g.beginPath();for(const x of[-6.5,-2.5,1.5,5.5]){g.moveTo(x,-36);g.lineTo(x,-15)}g.stroke();g.fillStyle='rgba(120,70,34,.5)';g.fillRect(-7,-15,1.6,6);g.fillRect(1.4,-15,1.4,4.5)})}
function chains(g,X,Y,s,k){inWall(g,X,Y,s,()=>{for(const[x,n]of[[-8,7],[8,k<.5?5:8]]){g.fillStyle='#17161a';g.beginPath();g.arc(x,-37,3.6,0,6.283);g.fill();g.fillStyle='#777a82';g.beginPath();g.arc(x,-37,2.6,0,6.283);g.fill();g.fillStyle='#b9bcc4';g.fillRect(x-1.6,-38.8,1.8,1.2);
    for(let i=0;i<n;i++){const y=-33+i*3.3,o=i%2;for(const[c,w]of[['#121115',2.4],['#8a8d95',1.1]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,o?.7:1.7,2.1,0,0,6.283);g.stroke()}}
    const y=-31+n*3.3;for(const[c,w]of[['#121115',4],['#6b6e76',2.2],['#b4b7bf',.7]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y+2,3.6,0,6.283);g.stroke()}}
  g.fillStyle='rgba(70,24,16,.42)';for(let i=0;i<6;i++)g.fillRect(-12+H2(i,k*9|0,171)*24,-26+H2(i,k*9|0,172)*14,1+H2(i,2,173)*1.4,3+H2(i,3,174)*8)})}
function carved(g,X,Y,s){inWall(g,X,Y,s,()=>{g.fillStyle='#17161a';g.fillRect(-14,-39,28,29);g.fillStyle='#7b7363';g.fillRect(-13,-38,26,27);g.fillStyle='#b9ae95';g.fillRect(-13,-38,26,1.1);g.fillRect(-13,-38,1.1,27);g.fillStyle='#4a453c';g.fillRect(-13,-12,26,1.2);g.fillRect(12,-38,1.1,27);
  /* a round shield over two swords */for(const[c,o]of[['#38342d',.9],['#b3a88f',0]]){g.strokeStyle=c;g.lineWidth=1.8;g.beginPath();g.moveTo(-9+o,-34+o);g.lineTo(9+o,-15+o);g.moveTo(9+o,-34+o);g.lineTo(-9+o,-15+o);g.stroke()}g.fillStyle='#38342d';g.beginPath();g.arc(.8,-23.7,6.6,0,6.283);g.fill();g.fillStyle='#958b76';g.beginPath();g.arc(0,-24.5,6.2,0,6.283);g.fill();g.strokeStyle='#c9bea4';g.lineWidth=.9;g.beginPath();g.arc(0,-24.5,5.6,2.6,5.4);g.stroke();g.strokeStyle='#4a453c';g.beginPath();g.arc(0,-24.5,3.2,0,6.283);g.stroke();g.fillStyle='#c9bea4';g.fillRect(-.9,-25.4,1.8,1.8)})}
function candles(g,X,Y,s){niche(g,X,Y,s,-1);inWall(g,X,Y,s,()=>{const q=g.createRadialGradient(0,-20,1,0,-20,15);q.addColorStop(0,'rgba(255,170,74,.62)');q.addColorStop(1,'rgba(255,150,60,0)');g.save();g.beginPath();g.moveTo(-11,-9);g.lineTo(-11,-24);g.arc(0,-24,11,Math.PI,0);g.lineTo(11,-9);g.closePath();g.clip();g.fillStyle=q;g.fillRect(-12,-37,24,30);g.restore();
  for(const[x,h]of[[-6,7],[0,11],[5.5,5]]){g.fillStyle='#e6dcc0';g.fillRect(x-1.5,-9-h,3,h);g.fillStyle='#a89a78';g.fillRect(x+.6,-9-h,.9,h);g.fillStyle='#ff9a32';g.beginPath();g.ellipse(x,-11.6-h,1.4,2.8,0,0,6.283);g.fill();g.fillStyle='#fff0b8';g.beginPath();g.ellipse(x,-11-h,.7,1.6,0,0,6.283);g.fill()}})}
/* an arched recess with a headstone in it. X, Y = the foot of the wall; the whole follows the wall's slope s */
function niche(g,X,Y,s,k){g.save();g.transform(1,s,0,1,X,Y);const w=11,y0=-9,y1=-24,arch=(e,f)=>{g.beginPath();g.moveTo(-w-e,y0);g.lineTo(-w-e,y1);g.arc(0,y1,w+e,Math.PI,0);g.lineTo(w+e,y0);g.closePath();g.fillStyle=f;g.fill()};
  arch(4.6,'#17161a');arch(3.8,'#716a5d');
  g.strokeStyle='rgba(16,15,18,.85)';g.lineWidth=.9;g.beginPath();for(let q=0;q<=7;q++){const a=Math.PI+q/7*Math.PI;g.moveTo(Math.cos(a)*w,y1+Math.sin(a)*w);g.lineTo(Math.cos(a)*(w+3.8),y1+Math.sin(a)*(w+3.8))}for(const y of[-16.5]){g.moveTo(-w-3.8,y);g.lineTo(-w,y);g.moveTo(w,y);g.lineTo(w+3.8,y)}g.stroke();
  g.strokeStyle='rgba(196,184,156,.6)';g.lineWidth=.8;g.beginPath();g.arc(0,y1,w+3.6,Math.PI*1.04,Math.PI*1.8);g.stroke();
  arch(0,'#0b0b0f');
  const T=window.FIELDART&&FIELDART.cells&&FIELDART.cells.tomb;if(k>=0&&T&&T.length){const p=T[Math.floor(k*T.length)],h=25,wd=p.w*h/p.h;g.save();g.beginPath();g.rect(-w,-50,w*2,41);g.clip();g.transform(1,-s*.4,0,1,0,0);g.drawImage(p.c,-wd/2+1,y0-h+2,wd,h);g.fillStyle='rgba(11,11,15,.34)';g.fillRect(-w,-50,w*2,42);g.restore()}
  g.fillStyle='#837b6b';g.fillRect(-w-6,y0,w*2+12,3);g.fillStyle='#b0a68e';g.fillRect(-w-6,y0,w*2+12,.9);g.fillStyle='#17161a';g.fillRect(-w-6,y0+3,w*2+12,1.1);g.restore()}

/* ---------- stairs ---------- */
/* where the two lamps at the foot stand, from the middle of the stair tile */
const LAMP=[[-47.7,-22],[-3.7,.6]];
const flame=(c,fx,fy,t,k)=>{const fl=1+Math.sin(t*13+k*2.1)*.13+Math.sin(t*7.3+k)*.07,ln=Math.sin(t*5+k)*1.1;
  for(const[col,w,h]of[['#a8300e',3.6,13],['#ef6f1c',2.9,10.6],['#ffb23e',2,7.6],['#fff0b4',1.05,4.4]]){c.fillStyle=col;c.beginPath();c.moveTo(fx-w*.55,fy+.6);c.bezierCurveTo(fx-w*1.25,fy-h*.32,fx-w*.5+ln*.2,fy-h*.6,fx+ln*h/13,fy-h*fl);c.bezierCurveTo(fx+w*.55+ln*.3,fy-h*.62,fx+w*1.25,fy-h*.3,fx+w*.55,fy+.6);c.closePath();c.fill()}return fl};
const img=(c,k,X,Y)=>c.drawImage(IM[k],X-96,Y-159,192,212);
/* the live flames of the wall fires. x0, y0: ground point at the screen's corner */
function fires(c,x0,y0,W,H,t,lights){let n=0;for(const[a,b,k]of FL){const x=a-x0,y=b-y0;if(x<-20||y<-30||x>W+20||y>H+30)continue;const p=(a*7+b*3)%19;c.save();c.translate(x,y);const z=k?1.5:1.15;c.scale(z,z);flame(c,0,0,t,p);if(k){flame(c,-2.6,.6,t*.9+2,p+1);flame(c,2.8,.6,t*1.1+4,p+2)}c.restore();
  for(let q=0;q<2;q++){const u=(t*.7+q*.5+p*.13)%1;c.fillStyle=`rgba(255,176,84,${(1-u)*.8})`;c.fillRect(x+Math.sin(t*2+q*3+p)*(1+u*4),y-10-u*20,1.2,1.2)}if(++n<7)lights.push([x,y-4,46,'255,160,72',.2])}}
window.DK1={on:ON,quarry:()=>({SL,under,SEAM,JOINT}),fires,ready:()=>ok,paint,open,line,veil,patch,H:window.STAIRS&&STAIRS.UP.H||49.6,/* the picture keeps the shape of the old stair, so feet, sides and railing fit as before */
  up:()=>!!(ON&&IM.up.ok&&IM.uprail.ok),down:()=>!!(ON&&IM.down.ok&&IM.downl.ok&&IM.downr.ok),
  drawUp(c,X,Y,t,lights){img(c,'up',X,Y);LAMP.forEach(([a,b],k)=>{const f=flame(c,X+a,Y+b,t,k);lights.push([X+a,Y+b-5,58,'255,170,80',.26*f])});lights.push([X+20,Y-82,70,'236,232,206',.26]);return Y-136},
  rail(c,X,Y,t){img(c,'uprail',X,Y);flame(c,X+LAMP[1][0],Y+LAMP[1][1],t,1)},
  pushDown(list,X,Y,d,lights){list.push({k:9,d:d-4,f:c=>img(c,'down',X,Y)},{k:9,d:d-1.78,f:c=>img(c,'downl',X,Y)},{k:9,d:d+.12,f:c=>img(c,'downr',X,Y)});lights.push([X,Y-14,80,'255,176,96',.2])}}
})();
