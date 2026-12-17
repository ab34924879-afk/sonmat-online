/* 손맛 온라인 · 필드 상점 실내 (SHOPW)
   마을 상점(대장간·약초상·현자·세공사)에 문으로 걸어 들어가면, 그 자리에서 지붕과 앞벽이 투명해지고 실내가 보입니다.
   안에는 카운터 뒤에 주인 NPC가 서 있고, NPC를 누르면 거래창이 열립니다.
   상점 건물은 뒤쪽으로 한 칸 커집니다(자리가 비어 있을 때만). 그림은 모두 이 파일의 코드로 그린 게임 고유 그림입니다.
   index.html은 SHOPW.init / solid / push / tick / isIn / enter 만 부릅니다. 이 파일이 없으면 예전 방식 그대로입니다. */
(function(){
'use strict';
const TAU=Math.PI*2,HW=32,HH=16,S2=2;/* offscreen art is drawn at 2x */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rng=s=>{s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const rgb=(c,k=1,a=1)=>`rgba(${clamp(c[0]*k|0,0,255)},${clamp(c[1]*k|0,0,255)},${clamp(c[2]*k|0,0,255)},${a})`;
function LG(g,x0,y0,x1,y1,st){const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q}
function RG(g,x,y,r,st){const q=g.createRadialGradient(x,y,0,x,y,Math.max(.01,r));st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));return q}
function poly(g,p,f,s,lw){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}}

/* interior looks by trade (building kind -> palette) */
const LOOK={
  smith:{floor:'stone',fl:[96,88,80],wall:[118,108,98],up:[150,128,100],beam:[64,42,26],light:[255,150,70],rug:null},
  potion:{floor:'wood',fl:[132,96,60],wall:[128,116,96],up:[226,208,170],beam:[74,48,28],light:[255,206,130],rug:[70,110,60]},
  sage:{floor:'wood',fl:[100,70,50],wall:[110,104,118],up:[120,92,72],beam:[52,34,22],light:[190,160,255],rug:[110,36,48]},
  jewel:{floor:'tile',fl:[214,204,184],fl2:[52,58,66],wall:[120,112,100],up:[56,104,108],beam:[64,40,24],light:[255,226,170],rug:[90,24,40]}};

let E=null;/* engine hooks from index.html */
const SH=[];/* shop buildings with interiors */
const byTile=new Map();
const key=(i,j)=>i*4096+j;

/* room space: a = depth from the back wall to the door face, b = along the door face */
function frame(bd){const g=bd.g|0,R=bd.dr=='R';
  const x0=bd.i+.25-g,x1=bd.i+2.75,y0=bd.j+.25-g,y1=bd.j+2.75;
  const a0=R?x0:y0,a1=R?x1:y1,b0=R?y0:x0,b1=R?y1:x1,bc=(b0+b1)/2;
  const W=(a,b)=>R?[a,b]:[b,a],A=(x,y)=>R?[x,y]:[y,x];
  return{g,R,x0,x1,y0,y1,a0,a1,b0,b1,bc,aC:a0+1.2,W,A,k:(x1-x0)/2.5}}

function init(o){E=o;SH.length=0;byTile.clear();
  for(const bd of o.BLD){const n=bd.npc;if(!n||!LOOK[bd.kind])continue;
    const d0=o.bldDoor(bd);bd.dr=d0.ox?'R':'L';
    /* grow one tile towards the back when those tiles hold nothing but grass or small props */
    let ok=true;const extra=[];for(let a=-1;a<3;a++){extra.push([bd.i-1,bd.j+a],[bd.i+a,bd.j-1])}
    for(const[i,j]of extra){const q=o.id(i,j),v=o.O[q];if(v&&!(o.SMALL||[]).includes(v)){ok=false;break}if(o.T&&o.WATER!=null&&o.T[q]===o.WATER){ok=false;break}}
    bd.g=ok?1:0;if(ok)for(const[i,j]of extra){const q=o.id(i,j);o.O[q]=10}
    const F=bd.F=frame(bd);
    /* the door sits in the middle of the (possibly longer) front face */
    bd.door=F.R?{x:F.x1+.75,y:F.bc,ox:1,oy:0}:{x:F.bc,y:F.y1+.75,ox:0,oy:1};
    /* keep the doorstep clear: a lamp post in the way moves two tiles along the wall, small clutter is taken away */
    for(let s=1;s<=2;s++)for(const t of[-1,0])for(const o2 of[0]){const[ti,tj]=F.R?[Math.floor(bd.door.x-.75)+s,Math.floor(bd.door.y+t*.99)]:[Math.floor(bd.door.x+t*.99),Math.floor(bd.door.y-.75)+s];const q=o.id(ti,tj),v=o.O[q];if(!v||v==10||v==9)continue;
      if(v==7){const[ui,uj]=F.R?[ti,tj+(t<0?-2:2)]:[ti+(t<0?-2:2),tj],q2=o.id(ui,uj);if(!o.O[q2])o.O[q2]=7}if(v==7||(o.SMALL||[]).includes(v)||v==16)o.O[q]=0}
    /* the keeper stands behind the counter, facing the door */
    const[nx,ny]=F.W(F.a0+.62,F.bc);n.x=nx;n.y=ny;n.dx=bd.door.x;n.dy=bd.door.y;
    bd.cut=0;bd.art=null;bd.props=[];
    for(let i=bd.i-1;i<bd.i+3;i++)for(let j=bd.j-1;j<bd.j+3;j++)byTile.set(key(i,j),bd);
    SH.push(bd)}
  for(const bd of SH)bd.props=props(bd)}

/* solid floor props on the customer side, as circles in room space (a,b,r) */
function props(bd){const F=bd.F,p=[];
  if(bd.kind=='smith')p.push([F.a1-.55,F.b0+.5,.38,'anvil'],[F.a1-.45,F.b1-.45,.3,'barrel']);
  else if(bd.kind=='potion')p.push([F.a1-.6,F.b0+.55,.42,'cauldron'],[F.a1-.4,F.b1-.4,.28,'sacks']);
  else if(bd.kind=='sage')p.push([F.a1-.6,F.b0+.5,.3,'orb'],[F.a1-.4,F.b1-.38,.26,'lectern']);
  else p.push([F.a1-.65,F.b0+.55,.36,'case'],[F.a1-.4,F.b1-.4,.24,'plant']);
  return p}

/* walkability for the building's tiles. -1: not a shop tile (let the game decide), 0 free, 1 blocked */
function solid(x,y){const bd=byTile.get(key(Math.floor(x),Math.floor(y)));if(!bd)return -1;const F=bd.F,[a,b]=F.A(x,y),wt=.12;
  /* the doorway: open only while the door is open */
  if(Math.abs(b-F.bc)<.44&&a>F.a1-.3)return bd.op?0:1;
  if(a<=F.a0+wt||a>=F.a1-wt||b<=F.b0+wt||b>=F.b1-wt)return 1;
  if(a<F.aC)return 1;/* counter and the keeper's side */
  for(const q of bd.props)if(Math.hypot(a-q[0],b-q[1])<q[2])return 1;
  return 0}

const inBox=(bd,x,y)=>{const F=bd.F,[a,b]=F.A(x,y);return a>F.a0&&a<F.a1+.05&&b>F.b0&&b<F.b1};
function isIn(bd){const P=E.P();return!!bd&&!!bd.F&&inBox(bd,P.x,P.y)}
function here(){const P=E.P();for(const bd of SH)if(inBox(bd,P.x,P.y))return bd;return null}

/* walk in: to the doorstep, then through the open door to the middle of the shop floor */
function enter(bd){const P=E.P();const d=bd.door;P.pend=null;P.talk=null;bd.goIn=1;P.mv={x:d.x+d.ox*.1,y:d.y+d.oy*.1};P._shopGo=bd}
function tick(dt){if(!E)return;const P=E.P();
  for(const bd of SH){const F=bd.F,inside=inBox(bd,P.x,P.y),dd=Math.hypot(P.x-bd.door.x,P.y-bd.door.y);
    const o=!P.dead&&(inside||dd<1.6||P._shopGo===bd&&dd<2.4);if(o&&!bd.op)E.sfx('door');bd.op=o;
    bd.cut=clamp(bd.cut+(inside?dt*3.2:-dt*3.2),0,1)}
  const bd=P._shopGo;if(bd){const dd=Math.hypot(P.x-bd.door.x,P.y-bd.door.y);
    if(isIn(bd)){if(!P.mv||Math.hypot(P.x-P.mv.x,P.y-P.mv.y)<.25)P._shopGo=null}
    else if(dd<.6&&bd.op){const F=bd.F,[pa,pb]=F.A(P.x,P.y);
      /* line up with the doorway first (a step onto the threshold), then walk in */
      if(Math.abs(pb-F.bc)>.06){const[x,y]=F.W(Math.max(F.a1+.45,Math.min(pa,F.a1+.75)),F.bc);P.mv={x,y}}else{const[x,y]=F.W(F.aC+(F.a1-F.aC)*.5,F.bc);P.mv={x,y}}}
    else if(!P.mv)P._shopGo=null}}

/* ---------------- art ---------------- */
/* offscreen canvas anchored at the building's front ground corner (x1,y1) */
function canvasFor(bd){const F=bd.F,k=F.k,w=Math.ceil(190*k),h=Math.ceil(150*k)+40;const c=mk(w*S2,h*S2),g=c.getContext('2d');g.scale(S2,S2);const OX=w/2,OY=h-8;
  const Q=(x,y,z=0)=>[OX+((x-y)-(F.x1-F.y1))*HW,OY+((x+y)-(F.x1+F.y1))*HH-z];return{c,g,w,h,OX,OY,Q}}
function speck(g,pts,n,r,cols,rr){g.save();poly(g,pts);g.clip();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  for(let k=0;k<n;k++){g.fillStyle=cols[rr()*cols.length|0];g.fillRect(x0+rr()*(x1-x0),y0+rr()*(y1-y0),r*(.5+rr()),r*(.4+rr()*.6))}g.restore()}

function buildArt(bd){const F=bd.F,L=LOOK[bd.kind],r=rng(bd.i*131+bd.j*7),k=F.k,H=Math.round(56*k);
  const B=canvasFor(bd),g=B.g,Q=B.Q,{x0,x1,y0,y1}=F;
  /* ---- floor ---- */
  const fl=[Q(x0,y0),Q(x1,y0),Q(x1,y1),Q(x0,y1)];poly(g,fl,rgb(L.fl,.8));
  g.save();poly(g,fl);g.clip();
  if(L.floor=='wood'){/* planks running along b */const n=Math.round((F.a1-F.a0)/.26);for(let s=0;s<n;s++){const a=lerp(F.a0,F.a1,s/n),a2=lerp(F.a0,F.a1,(s+1)/n),kk=.82+r()*.3;
      const p=[Q(...F.W(a,F.b0)),Q(...F.W(a2,F.b0)),Q(...F.W(a2,F.b1)),Q(...F.W(a,F.b1))];poly(g,p,rgb(L.fl,kk));
      let b=F.b0-r()*.8;while(b<F.b1){b+=.7+r()*.9;const q1=Q(...F.W(a,b)),q2=Q(...F.W(a2,b));g.strokeStyle='rgba(30,16,6,.55)';g.lineWidth=.8;g.beginPath();g.moveTo(...q1);g.lineTo(...q2);g.stroke()}
      for(let m=0;m<6;m++){const t=r(),q1=Q(...F.W(lerp(a,a2,.2+r()*.6),lerp(F.b0,F.b1,t))),q2=Q(...F.W(lerp(a,a2,.2+r()*.6),lerp(F.b0,F.b1,Math.min(1,t+.1+r()*.2))));g.strokeStyle=`rgba(40,20,8,${.12+r()*.12})`;g.lineWidth=.6;g.beginPath();g.moveTo(...q1);g.lineTo(...q2);g.stroke()}
      g.strokeStyle='rgba(20,10,4,.7)';g.lineWidth=.9;g.beginPath();g.moveTo(...p[0]);g.lineTo(...p[3]);g.stroke()}}
  else if(L.floor=='stone'){const n=Math.round((x1-x0)/.42),m=Math.round((y1-y0)/.42);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const ax=lerp(x0,x1,i/n),bx=lerp(x0,x1,(i+1)/n),ay=lerp(y0,y1,j/m),by=lerp(y0,y1,(j+1)/m),e=.025;
      const p=[Q(ax+e,ay+e),Q(bx-e,ay+e),Q(bx-e,by-e),Q(ax+e,by-e)];const kk=.75+r()*.4;poly(g,p,rgb(L.fl,kk));g.strokeStyle='rgba(255,240,220,.12)';g.lineWidth=.7;g.beginPath();g.moveTo(...p[3]);g.lineTo(...p[0]);g.lineTo(...p[1]);g.stroke()}
    g.fillStyle='rgba(16,10,6,.55)';}
  else{const n=Math.round((x1-x0)/.5),m=Math.round((y1-y0)/.5);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const ax=lerp(x0,x1,i/n),bx=lerp(x0,x1,(i+1)/n),ay=lerp(y0,y1,j/m),by=lerp(y0,y1,(j+1)/m);
      const p=[Q(ax,ay),Q(bx,ay),Q(bx,by),Q(ax,by)];poly(g,p,rgb((i+j)%2?L.fl:L.fl2,.9+r()*.12));g.strokeStyle=(i+j)%2?'rgba(120,110,100,.35)':'rgba(200,200,210,.18)';g.lineWidth=.5;g.beginPath();g.moveTo(...Q(lerp(ax,bx,r()),ay));g.lineTo(...Q(lerp(ax,bx,r()),by));g.stroke()}
    g.fillStyle='rgba(255,255,255,.06)';poly(g,fl);g.fill()}
  speck(g,fl,260,.9,['rgba(0,0,0,.18)','rgba(255,240,210,.1)','rgba(40,24,10,.2)'],r);
  /* rug on the customer side */
  if(L.rug){const ra=F.aC+.35,rb=F.a1-.45,c0=F.b0+.75,c1=F.b1-.75;if(rb>ra&&c1>c0){const p=[Q(...F.W(ra,c0)),Q(...F.W(rb,c0)),Q(...F.W(rb,c1)),Q(...F.W(ra,c1))];poly(g,p,rgb(L.rug),'rgba(230,190,110,.7)',1.2);
    const e=.12,p2=[Q(...F.W(ra+e,c0+e)),Q(...F.W(rb-e,c0+e)),Q(...F.W(rb-e,c1-e)),Q(...F.W(ra+e,c1-e))];poly(g,p2,null,'rgba(230,190,110,.45)',.8);const cc=Q(...F.W((ra+rb)/2,(c0+c1)/2));g.fillStyle='rgba(230,190,110,.35)';g.beginPath();g.ellipse(cc[0],cc[1],10*k,5*k,0,0,TAU);g.fill()}}
  /* shade towards the back walls */
  g.fillStyle=LG(g,0,Q(x0,y0)[1],0,Q(x1,y1)[1],['rgba(0,0,0,.45)','rgba(0,0,0,0)']);poly(g,fl);g.fill();
  g.restore();
  /* ---- back walls (inside faces) ---- */
  const wall=(p0,p1,shade,seed)=>{const rr=rng(seed),pts=[Q(...p0,0),Q(...p1,0),Q(...p1,H),Q(...p0,H)],at=(t,z)=>Q(lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t),z);
    poly(g,pts,rgb(L.up));const sb=H*.4;
    /* stone base */g.save();poly(g,[at(0,0),at(1,0),at(1,sb),at(0,sb)]);g.clip();poly(g,pts,rgb(L.wall,.8));
    for(let z=0,row=0;z<sb;z+=5.2*k,row++){let t=-(row%2)*.04;while(t<1){const tw=.07+rr()*.06,c=rgb(L.wall,.75+rr()*.35);const q=[at(t+.004,z+.6),at(t+tw-.004,z+.6),at(t+tw-.004,z+5.2*k-.6),at(t+.004,z+5.2*k-.6)];poly(g,q,c);g.strokeStyle='rgba(255,240,220,.15)';g.lineWidth=.5;g.beginPath();g.moveTo(...q[3]);g.lineTo(...q[2]);g.stroke();t+=tw}}g.restore();
    if(L.floor=='stone'){/* the smithy is stone all the way up */g.save();poly(g,[at(0,sb),at(1,sb),at(1,H),at(0,H)]);g.clip();for(let z=sb,row=1;z<H;z+=5.2*k,row++){let t=-(row%2)*.04;while(t<1){const tw=.07+rr()*.06;poly(g,[at(t+.004,z+.6),at(t+tw-.004,z+.6),at(t+tw-.004,z+5.2*k-.6),at(t+.004,z+5.2*k-.6)],rgb(L.wall,.7+rr()*.35));t+=tw}}g.restore()}
    else{speck(g,[at(0,sb),at(1,sb),at(1,H),at(0,H)],120,.8,['rgba(120,90,60,.18)','rgba(255,255,240,.15)'],rr);
      for(const t of[0,.33,.66,1]){poly(g,[at(Math.max(0,t-.015),sb),at(Math.min(1,t+.015),sb),at(Math.min(1,t+.015),H),at(Math.max(0,t-.015),H)],rgb(L.beam))}
      poly(g,[at(0,sb-1.5),at(1,sb-1.5),at(1,sb+2),at(0,sb+2)],rgb(L.beam))}
    if(shade)poly(g,pts,`rgba(10,8,20,${shade})`);
    /* cut top of the wall, showing its thickness */
    poly(g,[at(0,H),at(1,H),at(1,H+2.5),at(0,H+2.5)],rgb(L.beam,.7),'#1e140c',.6);
    g.fillStyle=LG(g,0,at(0,0)[1]-H*.25,0,at(0,0)[1],['rgba(0,0,0,0)','rgba(0,0,0,.3)']);poly(g,pts);g.fill();
    return at};
  const wX=wall([x0,y1],[x0,y0],.18,11),wY=wall([x0,y0],[x1,y0],0,12);/* wX: from front-left to the back corner; wY: back corner to the right */
  /* window with daylight on the lighter wall */
  {const at=wY,t0=.62,t1=.8,z0=H*.5,z1=H*.85;poly(g,[at(t0-.01,z0-1),at(t1+.01,z0-1),at(t1+.01,z1+1),at(t0-.01,z1+1)],rgb(L.beam,.6));const wq=[at(t0,z0),at(t1,z0),at(t1,z1),at(t0,z1)];poly(g,wq,LG(g,0,wq[2][1],0,wq[0][1],['#cfe6ff','#ffe6b0']));
    g.strokeStyle=rgb(L.beam,.6);g.lineWidth=1;g.beginPath();g.moveTo(...at((t0+t1)/2,z0));g.lineTo(...at((t0+t1)/2,z1));g.moveTo(...at(t0,(z0+z1)/2));g.lineTo(...at(t1,(z0+z1)/2));g.stroke();
    /* the patch of sunlight it throws on the floor */const fp=[Q(lerp(x0,x1,t0)+.2,y0+.5),Q(lerp(x0,x1,t1)+.35,y0+.5),Q(lerp(x0,x1,t1)+.55,y0+1.25),Q(lerp(x0,x1,t0)+.4,y0+1.25)];g.save();g.globalCompositeOperation='screen';poly(g,fp,'rgba(255,230,180,.22)');g.restore()}
  /* trade furnishing on the walls */
  const shelf=(at,t0,t1,z)=>{poly(g,[at(t0,z),at(t1,z),at(t1,z-1.8),at(t0,z-1.8)],rgb(L.beam,1.2),'rgba(0,0,0,.4)',.5)};
  const bottle=(x,y,s,c,sh)=>{const cc=hex(c);g.fillStyle=LG(g,x-s,0,x+s,0,[rgb(cc,1.25),rgb(cc,.8),rgb(cc,.45)]);if(sh){g.beginPath();g.arc(x,y-s,s,0,TAU);g.fill();g.fillRect(x-s*.35,y-s*2.6,s*.7,s*1.2)}else{g.fillRect(x-s*.7,y-s*2.4,s*1.4,s*2.4)}g.fillStyle='#8a6a44';g.fillRect(x-s*.35,y-s*(sh?3:2.9),s*.7,s*.6);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x-s*.5,y-s*(sh?1.6:2),s*.25,s*.8)};
  const kind=bd.kind;
  if(kind=='potion'||kind=='sage'||kind=='jewel'){for(const[at,ta,tb]of[[wX,.08,.92],[wY,.06,.56]])for(const z of(kind=='sage'?[H*.32,H*.55,H*.78]:[H*.5,H*.72])){
      if(kind=='sage'){/* bookcase rows */const p0=at(ta,z-H*.2),p1=at(tb,z);poly(g,[at(ta,z-H*.21),at(tb,z-H*.21),at(tb,z+1),at(ta,z+1)],'#120a06');let t=ta+.01;while(t<tb-.02){const tw=.018+r()*.02,bh=H*(.12+r()*.07),c=[[110,40,40],[40,70,110],[70,60,110],[60,90,60],[120,100,50]][r()*5|0];poly(g,[at(t,z-H*.2),at(t+tw,z-H*.2),at(t+tw,z-H*.2+bh),at(t,z-H*.2+bh)],rgb(c,.8+r()*.4));t+=tw+.003}shelf(at,ta,tb,z-H*.2)}
      else{shelf(at,ta,tb,z);let t=ta+.03;while(t<tb-.03){const p=at(t,z);if(kind=='potion')bottle(p[0],p[1],1.4+r()*.8,['#c83a3a','#3a6ad0','#3aa85a','#d0a030','#9a40c0'][r()*5|0],r()<.5);else{const c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a','#c07aff'][r()*5|0];g.fillStyle='#3a1420';g.fillRect(p[0]-3,p[1]-2.5,6,2.5);g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]-6);g.lineTo(p[0]+2.2,p[1]-3.5);g.lineTo(p[0],p[1]-1.5);g.lineTo(p[0]-2.2,p[1]-3.5);g.fill();(bd.sp=bd.sp||[]).push([p[0],p[1]-4])}t+=.06+r()*.03}}}}
  if(kind=='potion'){/* herb bundles hanging from the wall top */for(let t=.1;t<.95;t+=.16){const p=wY(t,H);g.strokeStyle='#5a4426';g.lineWidth=.8;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],p[1]+5);g.stroke();for(let m=0;m<7;m++){g.strokeStyle=rgb([[120,150,60],[170,150,70],[140,90,150]][(t*10|0)%3],.7+r()*.5);g.beginPath();g.moveTo(p[0],p[1]+5);g.lineTo(p[0]+(r()-.5)*6,p[1]+11+r()*5);g.stroke()}}}
  if(kind=='smith'){/* weapon rack on the right back wall */const ta=.1,tb=.55;poly(g,[wY(ta,H*.35),wY(tb,H*.35),wY(tb,H*.9),wY(ta,H*.9)],rgb([96,64,38]),'#2a1a0c',.8);
    for(let m=0;m<5;m++){const p=wY(ta+.04+m*.065,H*.4);g.fillStyle=LG(g,p[0]-1.5,0,p[0]+1.5,0,['#8a929a','#eef2f4','#8a929a']);g.beginPath();g.moveTo(p[0]-1.4,p[1]);g.lineTo(p[0]+1.4,p[1]);g.lineTo(p[0]+1.4,p[1]-H*.36);g.lineTo(p[0],p[1]-H*.42);g.lineTo(p[0]-1.4,p[1]-H*.36);g.closePath();g.fill();g.fillStyle='#8a6a2a';g.fillRect(p[0]-3.5,p[1]-1.5,7,2);g.fillStyle='#4a2c16';g.fillRect(p[0]-.8,p[1],1.6,5)}
    const sp=wY(tb-.08,H*.66);g.fillStyle=RG(g,sp[0]-2,sp[1]-2,9,['#b84a3a','#7a2a22','#3a120c']);g.beginPath();g.ellipse(sp[0],sp[1],7,8,0,0,TAU);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1.2;g.stroke();g.fillStyle='#d8dde2';g.beginPath();g.arc(sp[0],sp[1],2,0,TAU);g.fill()}
  if(kind=='jewel'){/* gilded mirror */const p=wY(.86,H*.55);g.fillStyle=LG(g,p[0]-6,0,p[0]+6,0,['#8a6418','#f0d07a','#8a6418']);g.beginPath();g.ellipse(p[0],p[1],6.5,10,0,0,TAU);g.fill();g.fillStyle=LG(g,p[0]-5,p[1]-9,p[0]+5,p[1]+9,['#b8c8d0','#4a5a64']);g.beginPath();g.ellipse(p[0],p[1],5,8.5,0,0,TAU);g.fill()}
  if(kind=='sage'){/* star chart */const p=wY(.8,H*.6);g.fillStyle='#1a1830';g.beginPath();g.ellipse(p[0],p[1],8,9,-.45,0,TAU);g.fill();g.strokeStyle='#c9a24a';g.lineWidth=1;g.stroke();g.fillStyle='#e8e0ff';for(let m=0;m<10;m++){g.fillRect(p[0]+(r()-.5)*10,p[1]+(r()-.5)*11,1,1)}}
  /* keeper's corner: the trade centrepiece by the back corner */
  if(kind=='smith'){/* forge in the back corner with a stone hood */const c=[F.x0+.1,F.y0+.1],p0=Q(c[0],c[1]+.9,0),p1=Q(c[0]+.9,c[1],0),top=Q(c[0]+.5,c[1]+.5,26*k),base=Q(c[0]+.5,c[1]+.5,0);
    const bx=(x,y,w,d,h,col)=>{const a=Q(x,y,h),b2=Q(x+w,y,h),c2=Q(x+w,y+d,h),d2=Q(x,y+d,h),e=Q(x+w,y+d,0),f=Q(x,y+d,0),gg=Q(x+w,y,0);poly(g,[d2,c2,e,f],rgb([110,96,84],.75),'#1e140c',.6);poly(g,[c2,b2,gg,e],rgb([110,96,84],.95),'#1e140c',.6);poly(g,[a,b2,c2,d2],rgb([130,116,104]),'#1e140c',.6)};
    bx(F.x0+.12,F.y0+.12,.85,.85,20*k);const m=Q(F.x0+.55,F.y0+.97,9*k),m2=Q(F.x0+.97,F.y0+.55,9*k);g.fillStyle='#120804';g.beginPath();g.ellipse(m[0],m[1],5*k,4*k,0,0,TAU);g.fill();g.beginPath();g.ellipse(m2[0],m2[1],5*k,4*k,0,0,TAU);g.fill();bd.fire=[[m[0],m[1]],[m2[0],m2[1]]];
    const hb=Q(F.x0+.55,F.y0+.55,20*k);poly(g,[[hb[0]-16*k,hb[1]-4],[hb[0]+16*k,hb[1]-4],[hb[0]+7*k,hb[1]-(H-20*k)],[hb[0]-7*k,hb[1]-(H-20*k)]],rgb([90,80,72]),'#1e140c',.6)}
  else if(kind=='potion'){/* drying table with jars */const p=Q(...F.W(F.a0+.35,F.b0+.4),0);g.fillStyle='#5a3a22';g.fillRect(p[0]-9,p[1]-12,18,4);g.fillRect(p[0]-8,p[1]-8,2,8);g.fillRect(p[0]+6,p[1]-8,2,8);for(let m=0;m<4;m++)bottle(p[0]-6+m*4,p[1]-12,1.3,['#c83a3a','#3a6ad0','#3aa85a','#d0a030'][m],m%2)}
  else if(kind=='sage'){/* tall candle stand */const p=Q(...F.W(F.a0+.35,F.b0+.35),0);g.fillStyle='#3a2a1a';g.fillRect(p[0]-1,p[1]-24,2,24);g.fillRect(p[0]-5,p[1]-2,10,2);g.fillStyle='#f2e8cc';g.fillRect(p[0]-1.4,p[1]-30,2.8,6);bd.flames=[[p[0],p[1]-32]]}
  else{/* small safe */const p=Q(...F.W(F.a0+.35,F.b0+.35),0);g.fillStyle='#3a3e44';g.fillRect(p[0]-7,p[1]-14,14,14);g.strokeStyle='#c9a24a';g.lineWidth=1;g.strokeRect(p[0]-5.5,p[1]-12.5,11,11);g.fillStyle='#c9a24a';g.beginPath();g.arc(p[0],p[1]-7,1.6,0,TAU);g.fill()}
  /* floor props on the customer side (solid) */
  for(const[a,b,rad,t]of bd.props){const p=Q(...F.W(a,b),0);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(p[0],p[1],rad*30,rad*15,0,0,TAU);g.fill();
    if(t=='anvil'){g.fillStyle=LG(g,p[0]-5,0,p[0]+5,0,['#3a2414','#6a4426','#2a180c']);g.fillRect(p[0]-5,p[1]-10,10,10);g.fillStyle=LG(g,0,p[1]-17,0,p[1]-10,['#8a9298','#3a3e42']);g.beginPath();g.moveTo(p[0]-4,p[1]-10);g.lineTo(p[0]+4,p[1]-10);g.lineTo(p[0]+3,p[1]-13);g.lineTo(p[0]+10,p[1]-15);g.lineTo(p[0]+9,p[1]-18);g.lineTo(p[0]-7,p[1]-18);g.quadraticCurveTo(p[0]-13,p[1]-17,p[0]-14,p[1]-15);g.lineTo(p[0]-3,p[1]-13);g.closePath();g.fill()}
    else if(t=='barrel'||t=='sacks'){const c=t=='barrel'?['#3a2412','#7a5030','#3a2412']:['#7a6040','#b8986a','#6a5034'];g.fillStyle=LG(g,p[0]-8,0,p[0]+8,0,c);g.beginPath();g.ellipse(p[0],p[1]-8,8,10,0,0,TAU);g.fill();if(t=='barrel'){g.fillStyle='#2a2a2a';g.fillRect(p[0]-8,p[1]-14,16,1.6);g.fillRect(p[0]-8,p[1]-4,16,1.6);g.fillStyle='#1a2a32';g.beginPath();g.ellipse(p[0],p[1]-17,6.5,2.6,0,0,TAU);g.fill()}else{g.fillStyle='#c84a3a';for(let m=0;m<5;m++){g.beginPath();g.arc(p[0]+(m-2)*2.2,p[1]-17,1.6,0,TAU);g.fill()}}}
    else if(t=='cauldron'){for(let m=0;m<3;m++){g.strokeStyle='#2a2420';g.lineWidth=1.2;g.beginPath();g.moveTo(p[0]+(m-1)*9,p[1]);g.lineTo(p[0]+(m-1)*3,p[1]-12);g.stroke()}g.fillStyle=RG(g,p[0]-3,p[1]-14,14,['#4a4640','#1e1c1a','#0a0908']);g.beginPath();g.ellipse(p[0],p[1]-11,11,9,0,0,TAU);g.fill();g.fillStyle=RG(g,p[0],p[1]-18,10,['#c8ff9a','#5ac85a','#2a6a2a']);g.beginPath();g.ellipse(p[0],p[1]-18,9.5,3,0,0,TAU);g.fill();bd.brew=[p[0],p[1]-18]}
    else if(t=='orb'){g.fillStyle=LG(g,p[0]-3,0,p[0]+3,0,['#3a3440','#7a7488','#2a2430']);g.fillRect(p[0]-2.5,p[1]-16,5,16);g.fillRect(p[0]-5,p[1]-3,10,3);bd.orb=[p[0],p[1]-21]}
    else if(t=='lectern'){g.fillStyle='#4a2e18';g.fillRect(p[0]-1.5,p[1]-14,3,14);poly(g,[[p[0]-8,p[1]-14],[p[0]+8,p[1]-18],[p[0]+8,p[1]-15],[p[0]-8,p[1]-11]],'#6a4426','#1e140c',.6);g.fillStyle='#efe4c8';g.fillRect(p[0]-6,p[1]-16,11,3)}
    else if(t=='case'){const top=p[1]-14;g.fillStyle=LG(g,0,top,0,p[1],['#5a3a22','#3a2414']);g.fillRect(p[0]-11,top+4,22,10);g.fillStyle='rgba(200,240,255,.25)';g.fillRect(p[0]-11,top-4,22,8);g.strokeStyle='rgba(230,250,255,.6)';g.lineWidth=.6;g.strokeRect(p[0]-11,top-4,22,8);g.fillStyle='#3a1420';g.fillRect(p[0]-10,top+2,20,2);for(let m=0;m<4;m++){const x=p[0]-7.5+m*5,c=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a'][m];g.fillStyle=c;g.beginPath();g.moveTo(x,top-2);g.lineTo(x+1.8,top);g.lineTo(x,top+2);g.lineTo(x-1.8,top);g.fill();(bd.sp=bd.sp||[]).push([x,top-1])}}
    else if(t=='plant'){g.fillStyle='#8a4a2a';g.fillRect(p[0]-5,p[1]-8,10,8);for(let m=0;m<9;m++){g.strokeStyle=rgb([60,130,60],.7+r()*.5);g.lineWidth=1.4;g.beginPath();g.moveTo(p[0],p[1]-8);g.quadraticCurveTo(p[0]+(r()-.5)*10,p[1]-16,p[0]+(r()-.5)*14,p[1]-14-r()*10);g.stroke()}}}
  /* wall sconces with warm light pools */
  g.save();g.globalCompositeOperation='screen';const lc=L.light;for(const[at,t]of[[wX,.5],[wY,.3]]){const p=at(t,H*.62);g.fillStyle=RG(g,p[0],p[1],38*k,[rgb(lc,1,.32),rgb(lc,1,0)]);g.fillRect(p[0]-40*k,p[1]-40*k,80*k,80*k);bd.lamps=(bd.lamps||[]).concat([[p[0],p[1]]])}
  const cf=Q(...F.W((F.aC+F.a1)/2,F.bc),0);g.fillStyle=RG(g,cf[0],cf[1],70*k,[rgb(lc,1,.2),rgb(lc,1,0)]);g.fillRect(cf[0]-80*k,cf[1]-80*k,160*k,160*k);g.restore();
  for(const[px,py]of bd.lamps){g.fillStyle='#2a1c10';g.fillRect(px-1.5,py-1,3,5);g.fillStyle='#ffe2a0';g.fillRect(px-1,py-4,2,3)}
  /* ---- counter (separate layer: drawn after the keeper) ---- */
  const C=canvasFor(bd),c=C.g,Qc=C.Q,ca0=F.aC-.32,ca1=F.aC,cb0=F.b0+.12,cb1=F.b1-.12,ch=15*k;
  const T=(a,b,z)=>Qc(...F.W(a,b),z);
  const top=[T(ca0,cb0,ch),T(ca1,cb0,ch),T(ca1,cb1,ch),T(ca0,cb1,ch)];
  /* front face (towards the customer) and the end face nearest the camera */
  poly(c,[T(ca1,cb0,ch),T(ca1,cb1,ch),T(ca1,cb1,0),T(ca1,cb0,0)],LG(c,0,top[1][1],0,top[1][1]+ch+20,[rgb([124,84,50]),rgb([70,44,24])]),'#1e140c',.7);
  poly(c,[T(ca0,cb1,ch),T(ca1,cb1,ch),T(ca1,cb1,0),T(ca0,cb1,0)],rgb([80,52,30]),'#1e140c',.7);
  for(let m=1;m<6;m++){const b=lerp(cb0,cb1,m/6);c.strokeStyle='rgba(30,16,6,.6)';c.lineWidth=1;c.beginPath();c.moveTo(...T(ca1,b,ch-1));c.lineTo(...T(ca1,b,1));c.stroke()}
  poly(c,top,LG(c,top[0][0],top[0][1],top[2][0],top[2][1],['#a07048','#7a5232']),'#1e140c',.8);
  c.strokeStyle='rgba(255,220,170,.25)';c.lineWidth=.8;c.beginPath();c.moveTo(...top[1]);c.lineTo(...top[2]);c.stroke();
  /* things on the counter */
  const on=(t,dz=0)=>T((ca0+ca1)/2,lerp(cb0,cb1,t),ch+dz);
  {const p=on(.78);for(let m=0;m<3;m++){c.fillStyle='#8a5a0e';c.beginPath();c.ellipse(p[0],p[1]-m*1.3+.6,3,1.2,0,0,TAU);c.fill();c.fillStyle='#ffd65a';c.beginPath();c.ellipse(p[0],p[1]-m*1.3,3,1.2,0,0,TAU);c.fill()}}
  if(kind=='smith'){const p=on(.25);c.fillStyle=RG(c,p[0]-1,p[1]-5,7,['#e6ecef','#8a949c','#3a3e42']);c.beginPath();c.ellipse(p[0],p[1]-2,5,5,0,Math.PI,TAU);c.fill();c.fillStyle='#2a2e32';c.fillRect(p[0]-5,p[1]-2.5,10,1.4)}
  else if(kind=='potion'){const p=on(.3);c.fillStyle='#c83a3a';c.beginPath();c.arc(p[0],p[1]-2,2,0,TAU);c.fill();c.fillStyle='#3a6ad0';c.fillRect(p[0]+4,p[1]-5,2.6,5);c.fillStyle='#efe4c8';c.fillRect(p[0]-9,p[1]-1.5,6,2)}
  else if(kind=='sage'){const p=on(.25);for(let m=0;m<3;m++){c.fillStyle='#f2e8cc';c.fillRect(p[0]-4+m*3.5,p[1]-5+m*.6,1.8,5-m*.8);(bd.flames=bd.flames||[]).push([p[0]-3.1+m*3.5,p[1]-6+m*.6])}const s=on(.5);c.fillStyle='#e6d8b0';c.fillRect(s[0]-5,s[1]-1.5,10,2.5)}
  else{const p=on(.3);c.fillStyle='#3a1420';c.fillRect(p[0]-7,p[1]-2,14,3);for(let m=0;m<4;m++){c.fillStyle=['#ff4a6a','#4ac0ff','#ffd24a','#6aff8a'][m];c.beginPath();c.arc(p[0]-5+m*3.3,p[1]-1.5,1.1,0,TAU);c.fill();(bd.sp=bd.sp||[]).push([p[0]-5+m*3.3,p[1]-2])}}
  /* ---- front walls cut down to a low stub, with the doorway; plus a faint outline of where they stood ---- */
  const Fr=canvasFor(bd),f=Fr.g,Qf=Fr.Q,stub=7*k;
  const face=(p0,p1,isDoor)=>{const at=(t,z)=>Qf(lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t),z),len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),g0=isDoor?.5-.44/len:2,g1=isDoor?.5+.44/len:2;
    const seg=(t0,t1)=>{if(t1<=t0)return;poly(f,[at(t0,0),at(t1,0),at(t1,stub),at(t0,stub)],LG(f,0,at(t0,stub)[1],0,at(t0,0)[1],[rgb(L.wall,1.05),rgb(L.wall,.7)]),'#1e140c',.7);poly(f,[at(t0,stub),at(t1,stub),at(t1,stub+2),at(t0,stub+2)],rgb(L.beam,.8))};
    seg(0,Math.min(1,g0));seg(Math.max(0,g1),1);
    f.save();f.globalAlpha=.16;poly(f,[at(0,0),at(1,0),at(1,H),at(0,H)],'rgba(255,240,220,.35)','rgba(255,240,220,.9)',1);f.restore();
    if(isDoor){poly(f,[at(g0,0),at(g1,0),at(g1,1),at(g0,1)],'#6a6660');for(const t of[g0,g1])poly(f,[at(t-.012,0),at(t+.012,0),at(t+.012,H*.6),at(t-.012,H*.6)],rgb(L.beam,.9),'#1e140c',.5)}};
  face([F.x0,F.y1],[F.x1,F.y1],!F.R);face([F.x1,F.y1],[F.x1,F.y0],F.R);
  bd.art={B,C,Fr,H};bd.sp=bd.sp||[];return bd.art}

function blit(ctx,L,bd,alpha){const F=bd.F,[X,Y]=E.iso(F.x1,F.y1);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(L.c,X-L.OX,Y-L.OY,L.w,L.h);ctx.restore()}

/* the house seen from outside, grown with the building: the original sprite scaled about the front corner */
function drawOutside(ctx,bd,alpha){const s=E.spr(bd),F=bd.F,k=F.k,[X,Y]=E.iso(F.x1,F.y1),P=E.P(),[PX,PY]=E.iso(P.x,P.y);
  let a=alpha;if(P.x+P.y<F.x1+F.y1&&Math.abs(X-PX)<110*k&&PY<Y-HH*2.5*k+8&&PY>Y-HH*2.5*k-180*k)a*=.45;
  ctx.save();ctx.globalAlpha=a;ctx.translate(X,Y);ctx.scale(k,k);ctx.drawImage(s.c,-s.ax,-s.ay-40,s.w,s.h);ctx.restore()}

function fx(ctx,bd,alpha){const F=bd.F,[X,Y]=E.iso(F.x1,F.y1),o=[X-bd.art.B.OX,Y-bd.art.B.OY],t=E.time();ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='lighter';
  const fl=.75+.15*Math.sin(t*9.1)+.1*Math.sin(t*23.7+1);
  if(bd.fire)for(const[x,y]of bd.fire){ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,14*F.k*fl,['rgba(255,170,60,.9)','rgba(255,90,20,.35)','rgba(255,60,10,0)']);ctx.beginPath();ctx.arc(o[0]+x,o[1]+y,14*F.k,0,TAU);ctx.fill();
    for(let m=0;m<3;m++){const ph=(t*1.7+m*.37+x*.01)%1;ctx.fillStyle=`rgba(255,${200-ph*120|0},80,${1-ph})`;ctx.fillRect(o[0]+x+Math.sin(m*7+t*3)*4,o[1]+y-4-ph*22,1.2,1.2)}}
  if(bd.brew){const[x,y]=bd.brew;ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,22,['rgba(150,255,140,.35)','rgba(150,255,140,0)']);ctx.beginPath();ctx.arc(o[0]+x,o[1]+y,22,0,TAU);ctx.fill();ctx.strokeStyle='rgba(220,255,190,.8)';ctx.lineWidth=.7;
    for(let m=0;m<4;m++){const ph=(t*1.3+m*.27)%1;ctx.globalAlpha=alpha*(1-ph);ctx.beginPath();ctx.arc(o[0]+x+(m-1.5)*3.5,o[1]+y-ph*4,1+ph*1.2,0,TAU);ctx.stroke()}ctx.globalAlpha=alpha;
    for(let m=0;m<3;m++){const ph=(t*.35+m*.33)%1;ctx.fillStyle=`rgba(200,255,200,${.18*Math.sin(ph*Math.PI)})`;ctx.beginPath();ctx.arc(o[0]+x+Math.sin(t+m)*4,o[1]+y-6-ph*28,4+ph*6,0,TAU);ctx.fill()}}
  if(bd.orb){const[x,y]=bd.orb,X2=o[0]+x,Y2=o[1]+y;ctx.globalCompositeOperation='source-over';ctx.fillStyle=RG(ctx,X2-1.5,Y2-1.5,6,['#fff','#c8b0ff','#5a2ac0']);ctx.beginPath();ctx.arc(X2,Y2,5,0,TAU);ctx.fill();ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=RG(ctx,X2,Y2,26,[`rgba(170,140,255,${.35+.1*Math.sin(t*2)})`,'rgba(170,140,255,0)']);ctx.beginPath();ctx.arc(X2,Y2,26,0,TAU);ctx.fill();ctx.strokeStyle='rgba(220,200,255,.6)';ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(X2,Y2,4,1.6,t*1.5,0,TAU);ctx.stroke()}
  if(bd.flames)for(const[x,y]of bd.flames){const s=1+.2*Math.sin(t*13+x);ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,3*s,['rgba(255,250,220,1)','rgba(255,170,60,.6)','rgba(255,120,30,0)']);ctx.beginPath();ctx.ellipse(o[0]+x,o[1]+y,1.2*s,2.6*s,0,0,TAU);ctx.fill();ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y,14,[`rgba(255,200,120,${.25*fl})`,'rgba(255,200,120,0)']);ctx.fillRect(o[0]+x-14,o[1]+y-14,28,28)}
  for(const[x,y]of bd.lamps||[]){ctx.fillStyle=RG(ctx,o[0]+x,o[1]+y-2,9,[`rgba(255,210,140,${.5*fl})`,'rgba(255,210,140,0)']);ctx.fillRect(o[0]+x-9,o[1]+y-11,18,18)}
  for(const[x,y]of bd.sp){const ph=(t*1.1+x*.07+y*.03)%3;if(ph>.5)continue;const s=Math.sin(ph/.5*Math.PI)*3;ctx.strokeStyle=`rgba(255,255,255,${.9*s/3})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(o[0]+x-s,o[1]+y);ctx.lineTo(o[0]+x+s,o[1]+y);ctx.moveTo(o[0]+x,o[1]+y-s);ctx.lineTo(o[0]+x,o[1]+y+s);ctx.stroke()}
  ctx.restore()}

/* add this shop's pieces to the frame's depth-sorted draw list. k:9 items carry their own draw function. */
function push(list,bd){const F=bd.F,c=bd.cut,base=F.x0+F.y0-.5;
  if(c<1)list.push({d:bd.i+bd.j+2.9+(F.g?0:0),k:9,f:ctx=>drawOutside(ctx,bd,1-c)});
  if(c>0){if(!bd.art)buildArt(bd);const A=bd.art;
    list.push({d:base,k:9,f:ctx=>{blit(ctx,A.B,bd,c)}});
    list.push({d:base+.05,k:4,e:bd.npc});
    list.push({d:base+.1,k:9,f:ctx=>{blit(ctx,A.C,bd,c);fx(ctx,bd,c)}});
    list.push({d:F.x1+F.y1+.6,k:9,f:ctx=>blit(ctx,A.Fr,bd,c)})}}
/* is this shop seen opened up (so its keeper is drawn by push) */
const shows=bd=>!!bd&&bd.cut>0;

window.SHOPW={init,solid,push,tick,isIn,enter,here,shows,get shops(){return SH}};
})();
