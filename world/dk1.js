/* 어둠의 지하던전 1층 바닥과 벽, 계단 그림 (DK1). 그리기만 합니다: 길, 충돌, 계단 이동, 몬스터는 읽지도 바꾸지도 않습니다.
   - 타일 계단 모양 대신, 갈 수 있는 칸을 모두 감싸는 부드러운 곡선 하나로 바닥 가장자리와 벽을 세웁니다.
   - 석판은 한 장씩 깔리고 군데군데 빠져 흙과 이끼가 드러납니다. 벽 너머는 바위가 어둠으로 묻힙니다.
   그림은 art/dk1 (tools/build_dk1.py). 네 장을 한꺼번에 받고, 벽이나 바위를 못 받아도 단색 돌벽으로 막힙니다. 끄기 ?dk1=0 */
(()=>{
'use strict';
const ON=!/[?&]dk1=0\b/.test(location.search),V='?v=1',IM={},SM=896,K=1,TL=8/896,WALL=122/2;
const SEAM=[0,111,224,337,451,561,670,781,895],JOINT=[[201,458,697,895],[65,317,568,860],[0,232,495,677],[148,405,713],[0,231,572,781],[113,356,632],[0,217,451,732],[285,615,853]];
const ROCK=[[0,0,73,69],[76,0,95,53],[173,0,71,77],[247,0,95,73],[345,0,58,45],[406,0,70,80]];
let left=4,ok=false,under=null,dim=null;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tint=(im,col)=>{const c=mk(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c};
function settled(){if(--left)return;if(!IM.slab.ok)return;
  under=tint(IM.slab,'#0b0a0c');/* what a slab throws on the earth beside it */
  if(IM.rock.ok)dim=['rgba(20,20,28,.34)','rgba(16,16,24,.56)','rgba(13,13,20,.74)','rgba(11,11,17,.87)'].map(c=>tint(IM.rock,c));
  ok=true}
function load(k,src,base,w){const im=IM[k]=new Image();let again=1;im.fetchPriority='high';im.decoding='async';
  im.onload=()=>{im.ok=!w||im.naturalWidth===w;if(base)settled()};
  im.onerror=()=>{if(again-->0){setTimeout(()=>{im.src=src+(src.includes('?')?'&':'?')+'r=1'},400);return}if(base)settled()};im.src=src}
if(ON){load('slab','art/dk1/slab.webp'+V,1,1316);load('wall','art/dk1/wall.webp'+V,1,1536);load('rock','art/field/rock.webp',1,477);
  load('moss','art/dk1/moss.webp'+V,1,768);load('door','art/dk1/door.webp'+V);load('down','art/dk1/down.webp'+V);load('downl','art/dk1/downl.webp'+V);load('downr','art/dk1/downr.webp'+V)}

const PIT=168;
const H2=(i,j,k)=>{let h=Math.imul(i+31,73856093)^Math.imul(j+92,19349663)^Math.imul(k+7,83492791);h=Math.imul(h^(h>>>16),0x45d9f3b);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return((h^(h>>>15))>>>0)/4294967296};
const vn=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const p=H2(i,j,k),q=H2(i+1,j,k),r=H2(i,j+1,k),s=H2(i+1,j+1,k);return p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b};

/* E: D, T, O, DUN, N, HW, HH, OX, CAVE, STONE, end (first row of the floor below), GS, stairs [[x,y]..], fx.GTX (the field's ground pictures) */
function* paint(g,E){
  const{D,T,O,DUN,N,HW,HH,OX,CAVE,STONE,end,GS,stairs}=E,bx=D.bx,by=D.by,bw=D.c.width/GS,bh=D.c.height/GS;
  const fl=(i,j)=>i>=0&&j>=0&&i<N&&j<end&&DUN[j*N+i]&&T[j*N+i]!==CAVE?1:0;
  /* G > 0 on the painted floor. Cells mix smoothly; the level stays under .25, the value at an outer corner, so every walkable cell lies inside */
  const F=(u,v)=>{const x=u-.5,y=v-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;return(fl(i,j)*(1-a)+fl(i+1,j)*a)*(1-b)+(fl(i,j+1)*(1-a)+fl(i+1,j+1)*a)*b};
  const LV=(u,v)=>.15+.07*vn(u*.3,v*.3,3);
  const sx=(u,v)=>(u-v)*HW+OX,sy=(u,v)=>(u+v)*HH,seen=(x,y,m)=>x>bx-m&&x<bx+bw+m&&y>by-m&&y<by+bh+m;
  g.save();g.fillStyle='#0a0a0e';g.fillRect(bx,by,bw,bh);

  /* ---- marching squares, four steps a tile ---- */
  const S=4,i0=D.i0-3,j0=D.j0-3,W=(D.i1+3-i0)*S+1,L=(D.j1+3-j0)*S+1,M=64;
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
  g.globalCompositeOperation='multiply';g.fillStyle='#8a8480';g.fillRect(bx,by,bw,bh);g.globalCompositeOperation='source-over';
  if(FF){const mv=new Float32Array(W*L).fill(-1);for(let y=0;y<L;y++){for(let x=0;x<W;x++)if(gv[y*W+x]>-.12){const u=i0+x/S,v=j0+y/S;mv[y*W+x]=wet(u,v)-.6+(vn(u*2.7,v*2.7,25)-.5)*.16+(H2(x+i0*S,y+j0*S,26)-.5)*.07}if(y%30===29)yield 0}
    const A=new Path2D(),MS=lay(1);yield* march(mv,A,null,true);g.save();g.translate(0,1.2);g.fillStyle='rgba(12,11,9,.6)';g.fill(A);g.restore();g.fillStyle=MS;g.fill(A);g.globalCompositeOperation='multiply';g.fillStyle='#b9b8a4';g.fill(A);g.globalCompositeOperation='source-over';yield 1}
  /* small stones lying in the earth */
  for(let j=D.j0;j<D.j1;j++){for(let i=D.i0;i<D.i1;i++){if(!fl(i,j)||!seen(sx(i,j),sy(i,j),50))continue;for(let z=0;z<5;z++){const r=H2(i,j,150+z);if(r>.62)continue;const u=i+H2(i,j,160+z),v=j+H2(i,j,170+z),x=sx(u,v),y=sy(u,v),w=1+r*r*5.5,c=88+H2(i,j,180+z)*34|0;g.fillStyle='rgba(8,7,8,.6)';g.fillRect(x-w*.9,y-w*.1,w*2.1,w*.95);g.fillStyle=`rgb(${c*.86|0},${c*.82|0},${c*.76|0})`;g.beginPath();g.ellipse(x,y,w,w*.62,0,0,6.283);g.fill();g.fillStyle='rgba(225,214,190,.28)';g.fillRect(x-w*.5,y-w*.45,w*.8,w*.3)}}if(j%8===7)yield 1}
  g.imageSmoothingQuality='high';
  const slab=(im,a,b,k,x0,x1,u,v,dx,dy,rot)=>{const y0=SEAM[k]*K,h=(SEAM[k+1]-SEAM[k])*K,w=x1-x0,s=TL/K;g.save();g.transform(HW*s,HH*s,-HW*s,HH*s,sx(u,v)+dx,sy(u,v)+dy);if(rot)g.rotate(rot);g.drawImage(im,x0,y0,w,h,-w/2,-h/2,w,h);g.restore()};
  let n=0;const A0=Math.floor((D.i0-3)/8)-1,A1=Math.ceil((D.i1+3)/8),B0=Math.floor((D.j0-3)/8),B1=Math.ceil((D.j1+3)/8);
  for(let B=B0;B<=B1;B++)for(let k=0;k<8;k++){const v=B*8+(SEAM[k]+SEAM[k+1])/2*TL;if(v<D.j0-2||v>D.j1+2)continue;
    for(let A=A0;A<=A1;A++)for(let m=0;m<JOINT[k].length;m++){const a=JOINT[k][m],b=m+1<JOINT[k].length?JOINT[k][m+1]:JOINT[k][0]+SM,u=A*8+(a+b)/2*TL,x=sx(u,v),y=sy(u,v);
      if(!seen(x,y,70)||F(u,v)<.3)continue;const p=PV(u,v),r=H2(A*61+m,B*13+k,31);if(p<.47+(r-.5)*.1||r>.965&&st(u,v)>3)continue;
      const loose=p<.56&&st(u,v)>2.5,ro=loose?(H2(m,k+A*7,33)-.5)*.13:0,ox=loose?(H2(k,m+B*5,34)-.5)*4:0;
      slab(under,a,b,k,a*K,b*K,u,v,ox+1,2.2,ro);slab(IM.slab,a,b,k,a*K,b*K,u,v,ox,loose?.8:0,ro);if(++n%26===0)yield 1}}
  yield 1;
  /* moss that has crept over the joints: small crisp tufts, thick in the damp places and along the walls */
  for(let j=D.j0;j<D.j1;j++){for(let i=D.i0;i<D.i1;i++){if(!fl(i,j)||!seen(sx(i,j),sy(i,j),60))continue;const w=wet(i+.5,j+.5);if(w<.5)continue;
      if(!IM.moss.ok)continue;const q=Math.min(3,Math.round((w-.5)*15));for(let z=0;z<q;z++){const u=i+H2(i,j,40+z),v=j+H2(i,j,60+z),z2=14+H2(i,j,80+z)*26,f=H2(i,j,84+z)<.5?-1:1;g.save();g.translate(sx(u,v),sy(u,v));g.scale(f,1);g.drawImage(IM.moss,((H2(i,j,88+z)*6)|0)*128,0,128,96,-z2/2,-z2*.2,z2,z2*.42);g.restore()}}if(j%6===5)yield 1}
  /* broad pools of light and shade, so no pattern reads across a room */
  for(let j=Math.floor((D.j0-6)/5)*5;j<D.j1+6;j+=5)for(let i=Math.floor((D.i0-6)/5)*5;i<D.i1+6;i+=5){const u=i+H2(i,j,91)*5,v=j+H2(i,j,92)*5,x=sx(u,v),y=sy(u,v),r=90+H2(i,j,93)*90,dk=H2(i,j,94)<.6;if(!seen(x,y,r))continue;
    g.save();g.translate(x,y);g.scale(1,.5);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,dk?'rgba(8,8,14,.3)':'rgba(214,196,160,.09)');q.addColorStop(1,dk?'rgba(8,8,14,0)':'rgba(214,196,160,0)');g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore()}
  yield 1;

  /* ---- everything past the floor's edge ---- */
  const back=[],front=[];
  /* which edges carry a wall: those with the floor toward the viewer. A stretch under two steps long goes with what stands on both sides of it, so a wall does not stop at every bend */
  {const id=p=>Math.round(p[0]*64)*65536+Math.round(p[1]*64),at=new Map();for(const s of SEG){s[4]=s[2]>.07*Math.abs(s[3]);for(const p of[s[0],s[1]]){const k=id(p);at.has(k)?at.get(k).push(s):at.set(k,[s])}}
  for(const kind of[false,true]){const done=new Set();for(const s of SEG){if(s[4]!==kind||done.has(s))continue;const run=[s],stop=new Set();let len=0,open=false;done.add(s);
    for(let i=0;i<run.length;i++){const e=run[i];len+=Math.hypot(e[0][0]-e[1][0],e[0][1]-e[1][1]);for(const p of[e[0],e[1]]){const L=at.get(id(p));if(L.length<2)open=true;for(const m of L){if(m===e)continue;if(m[4]!==kind)stop.add(m);else if(!done.has(m)){done.add(m);run.push(m)}}}}
    if(!open&&stop.size>1&&len<(kind?3.4:2.2))for(const e of run)e[4]=!kind}}}
  yield 1;
  for(const[A,B,way,wx,wall]of SEG){let a=A,b=B;if(sx(...a)>sx(...b)){a=B;b=A}const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;(wall?back:front).push([sx(...a),sy(...a),sx(...b),sy(...b),u,v,a,b,way,wx])}
  /* where a wall meets the open edge it comes down to the kerb over a step or two */
  const ends=[],EK=new Set();for(const e of front)for(const p of[e[6],e[7]])EK.add(Math.round(p[0]*64)*65536+Math.round(p[1]*64));for(const e of back)for(const p of[e[6],e[7]])if(EK.has(Math.round(p[0]*64)*65536+Math.round(p[1]*64)))ends.push(p);
  /* wall height: about a hero's height, lower and broken where a room lies close behind it */
  const hc=new Map(),hAt=(u,v)=>{const key=Math.round(u*8)*8192+Math.round(v*8);let h=hc.get(key);if(h!==undefined)return h;h=47+(vn(u*.6,v*.6,51)-.5)*9;for(let d=.3;d<2;d+=.05)if(F(u-d,v-d)>.1){h=Math.min(h,Math.max(9,d*32-13));break}for(const p of ends){const d=Math.hypot(p[0]-u,p[1]-v);if(d<2.1)h=Math.min(h,5+Math.max(0,d-.2)*24)}hc.set(key,h);return h};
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
  strip(kerbs,0,4,.8,'#0c0c10',12.5);yield 1;strip(kerbs,0,4,0,'#5b554b',10);yield 1;strip(kerbs,0,6.2,0,'#494439',4.5);strip(kerbs,0,.4,0,'#958c78',1.5);yield 1;joints(kerbs,0,9);yield 1;
  /* the walls, far ones first, each with its lit top */
  n=0;for(const e of back){const[x0,y0,x1,y1,,,a,b]=e,ha=hAt(...a),hb=hAt(...b);if(x1-x0<.05)continue;
    face(x0,y0,x1,y1,-ha,-hb,0,WALL-(WALL-(ha+hb)/2),'#3a3732');
    if(++n%16===0)yield 1}
  /* the coping: as thick as the wall, and seen from above, so a wall that turns end on still has its width */
  strip(back,1,4,.6,'#0c0c10',11.5);yield 1;strip(back,1,4,0,'#5d574c',9.2);yield 1;strip(back,1,6,0,'#494439',4.2);strip(back,1,.3,0,'#a89e88',1.5);yield 1;joints(back,1,8.4);yield 1;
  /* half pillars bound into the wall, about every five steps, each a little higher than the coping */
  if(pat)for(const e of back){const[x0,y0,x1,y1,u,v]=e,c=Math.floor(x1/PIT);if(Math.floor(x0/PIT)===c||x1-x0<.05)continue;const s=(y1-y0)/(x1-x0),X=c*PIT,Y=y0+s*(X-x0),h=hAt(u,v);if(Math.abs(s)>1.1||h<38)continue;pier(g,X,Y,s,h+8,pat)}
  yield 1;
  /* graves let into the wall, in some of the bays between the pillars */
  for(const e of back){const[x0,y0,x1,y1,u,v]=e,c=Math.floor((x1+PIT/2)/PIT);if(Math.floor((x0+PIT/2)/PIT)===c||x1-x0<.05||H2(c,Math.round(y0/200),141)<.38)continue;const s=(y1-y0)/(x1-x0),X=c*PIT-PIT/2;if(Math.abs(s)>.75||hAt(u,v)<41)continue;niche(g,X,y0+s*(X-x0),s,H2(c,7,143))}
  yield 1;
  /* fallen stones at the foot of the walls, on the strip outside the walkable tiles */
  if(dim)for(const[,,,,u,v]of back){const c=Math.round(u*4),d=Math.round(v*4),r=H2(c,d,121);if(r>.2||F(u+.06,v+.06)>.42)continue;const z=7+H2(c,d,122)*11,k=(H2(c,d,123)*6)|0,q=ROCK[k],h=z*q[3]/q[2],x=sx(u,v),y=sy(u,v)+3;
    g.fillStyle='rgba(4,4,8,.5)';g.beginPath();g.ellipse(x+1,y,z*.55,z*.2,0,0,6.283);g.fill();g.drawImage(dim[0],...q,x-z/2,y-h*.9,z,h)}
  yield 1;
  /* pillars, graves and boulders stand in a little shade of their own */
  for(let j=D.j0;j<D.j1;j++)for(let i=D.i0;i<D.i1;i++){const o=O[j*N+i];if(!fl(i,j)||o!==2&&o!==3&&o!==21)continue;const x=sx(i,j),y=sy(i,j)+HH;if(!seen(x,y,40))continue;
    g.save();g.translate(x+4,y+1);g.scale(1,.42);const q=g.createRadialGradient(0,0,0,0,0,24);q.addColorStop(0,'rgba(4,4,8,.62)');q.addColorStop(1,'rgba(4,4,8,0)');g.fillStyle=q;g.fillRect(-24,-24,48,48);g.restore()}
  g.restore();yield 1}
/* a half pillar: base, shaft of three stones, capital. X, Y = the foot of the wall; s = its slope */
function pier(g,X,Y,s,h,pat){const w=11,bar=(a,b,x,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(X-x,Y-a-s*x*.6);g.lineTo(X,Y-a+3);g.lineTo(X+x,Y-a+s*x*.6);g.lineTo(X+x,Y-b+s*x*.6);g.lineTo(X,Y-b+3);g.lineTo(X-x,Y-b-s*x*.6);g.closePath();g.fill()};
  const side=(d,x,a,b,ty,sh)=>{/* one of its two faces, d -1 left, 1 right */const k=d<0?(3+s*x*.6)/x:(s*x*.6-3)/x,L=d<0?X-x:X,Y0=d<0?Y-s*x*.6:Y+3;pat.setTransform(new DOMMatrix([.5,.5*k,0,.5,L-((X*7)%600+600)%600,Y0-k*(((X*7)%600+600)%600)-b-ty]));g.fillStyle=pat;g.beginPath();g.moveTo(L,Y0-a);g.lineTo(L+x,Y0+k*x-a);g.lineTo(L+x,Y0+k*x-b);g.lineTo(L,Y0-b);g.closePath();g.fill();if(sh){g.fillStyle=sh;g.fill()}};
  bar(0,h-2,w+.8,'#141317');
  for(const[d,sh]of[[-1,'rgba(222,208,178,.16)'],[1,'rgba(6,6,12,.4)']]){side(d,w,0,h-5,6,sh);side(d,w+3,0,7,54,sh);side(d,w+3,h-7,h,0,sh)}
  g.fillStyle='#6a6458';g.beginPath();g.moveTo(X-w-3,Y-h-s*(w+3)*.6);g.lineTo(X,Y-h+3);g.lineTo(X+w+3,Y-h+s*(w+3)*.6);g.lineTo(X,Y-h-5);g.closePath();g.fill();g.strokeStyle='#a79d87';g.lineWidth=1.1;g.beginPath();g.moveTo(X-w-3,Y-h-s*(w+3)*.6);g.lineTo(X,Y-h+3);g.lineTo(X+w+3,Y-h+s*(w+3)*.6);g.stroke()}

/* an arched recess with a headstone in it. X, Y = the foot of the wall; the whole follows the wall's slope s */
function niche(g,X,Y,s,k){g.save();g.transform(1,s,0,1,X,Y);const w=11,y0=-9,y1=-24,arch=(e,f)=>{g.beginPath();g.moveTo(-w-e,y0);g.lineTo(-w-e,y1);g.arc(0,y1,w+e,Math.PI,0);g.lineTo(w+e,y0);g.closePath();g.fillStyle=f;g.fill()};
  arch(4.6,'#17161a');arch(3.8,'#716a5d');
  g.strokeStyle='rgba(16,15,18,.85)';g.lineWidth=.9;g.beginPath();for(let q=0;q<=7;q++){const a=Math.PI+q/7*Math.PI;g.moveTo(Math.cos(a)*w,y1+Math.sin(a)*w);g.lineTo(Math.cos(a)*(w+3.8),y1+Math.sin(a)*(w+3.8))}for(const y of[-16.5]){g.moveTo(-w-3.8,y);g.lineTo(-w,y);g.moveTo(w,y);g.lineTo(w+3.8,y)}g.stroke();
  g.strokeStyle='rgba(196,184,156,.6)';g.lineWidth=.8;g.beginPath();g.arc(0,y1,w+3.6,Math.PI*1.04,Math.PI*1.8);g.stroke();
  arch(0,'#0b0b0f');
  const T=window.FIELDART&&FIELDART.cells&&FIELDART.cells.tomb;if(T&&T.length){const p=T[Math.floor(k*T.length)],h=25,wd=p.w*h/p.h;g.save();g.beginPath();g.rect(-w,-50,w*2,41);g.clip();g.transform(1,-s*.4,0,1,0,0);g.drawImage(p.c,-wd/2+1,y0-h+2,wd,h);g.fillStyle='rgba(11,11,15,.34)';g.fillRect(-w,-50,w*2,42);g.restore()}
  g.fillStyle='#837b6b';g.fillRect(-w-6,y0,w*2+12,3);g.fillStyle='#b0a68e';g.fillRect(-w-6,y0,w*2+12,.9);g.fillStyle='#17161a';g.fillRect(-w-6,y0+3,w*2+12,1.1);g.restore()}

/* ---------- stairs ---------- */
/* door.webp in world px round the middle of the stair tile. H: how far the feet rise on the way to the arch */
const DR={x:-71.4,y:-99.3,w:152.4,h:140.4,H:24,F:[[-15,-57],[36,-34.6]]};
/* the near side of the door (right post, right wall, right pier and arch), shown again before someone on the steps */
const NEAR=[[430,772],[482,742],[534,762],[690,655],[690,425],[682,372],[700,345],[690,300],[660,260],[612,232],[560,208],[512,214],[540,90],[1024,0],[1024,1024],[430,1024]].map(([x,y])=>[x*.155-75.9,y*.155-107.4]);
const flame=(c,fx,fy,t,k)=>{const fl=1+Math.sin(t*13+k*2.1)*.13+Math.sin(t*7.3+k)*.07;
  c.fillStyle='#e8661c';c.beginPath();c.moveTo(fx-3,fy);c.quadraticCurveTo(fx-3,fy-6*fl,fx+Math.sin(t*5+k)*.8,fy-11*fl);c.quadraticCurveTo(fx+3,fy-6*fl,fx+3,fy);c.closePath();c.fill();
  c.fillStyle='#ffc45a';c.beginPath();c.moveTo(fx-1.6,fy);c.quadraticCurveTo(fx-1.4,fy-4*fl,fx,fy-7*fl);c.quadraticCurveTo(fx+1.4,fy-4*fl,fx+1.6,fy);c.closePath();c.fill();return fl};
const img=(c,k,X,Y)=>c.drawImage(IM[k],X-96,Y-159,192,212);
window.DK1={on:ON,ready:()=>ok,paint,H:DR.H,
  up:()=>!!(ON&&IM.door.ok),down:()=>!!(ON&&IM.down.ok&&IM.downl.ok&&IM.downr.ok),
  drawUp(c,X,Y,t,lights){c.drawImage(IM.door,X+DR.x,Y+DR.y,DR.w,DR.h);/* a little daylight comes down the steps from outside */{c.save();c.beginPath();c.moveTo(X-6,Y-30);c.lineTo(X-6,Y-60);c.quadraticCurveTo(X+2,Y-80,X+16,Y-76);c.quadraticCurveTo(X+27,Y-70,X+27,Y-50);c.lineTo(X+27,Y-20);c.closePath();c.clip();const q=c.createRadialGradient(X+14,Y-60,2,X+12,Y-52,30);q.addColorStop(0,'rgba(196,214,226,.5)');q.addColorStop(1,'rgba(196,214,226,0)');c.fillStyle=q;c.fillRect(X-8,Y-84,38,66);c.restore()}DR.F.forEach(([a,b],k)=>{const f=flame(c,X+a,Y+b,t,k);lights.push([X+a,Y+b-5,64,'255,170,80',.3*f])});return Y-106},
  rail(c,X,Y,t){c.save();c.beginPath();for(const[a,b]of NEAR)c.lineTo(X+a,Y+b);c.closePath();c.clip();c.drawImage(IM.door,X+DR.x,Y+DR.y,DR.w,DR.h);c.restore();flame(c,X+DR.F[1][0],Y+DR.F[1][1],t,1)},
  pushDown(list,X,Y,d,lights){list.push({k:9,d:d-4,f:c=>img(c,'down',X,Y)},{k:9,d:d-1.78,f:c=>img(c,'downl',X,Y)},{k:9,d:d+.12,f:c=>img(c,'downr',X,Y)});lights.push([X,Y-14,80,'255,176,96',.2])}}
})();
