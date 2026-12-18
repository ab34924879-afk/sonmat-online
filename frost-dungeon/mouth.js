/* 서리 던전 입구 (surface): a cave mouth in a mass of snow-capped slate behind the stair, painted once into a sprite.
   Origin of the sprite is the back corner of the stair shaft; its lower edges follow the shaft's two back edges, so the stair sits in the mouth.
   Every frame only the cold breath from the dark is added on top. */
let FMS=null;
function mkFrostMouth(){const S=2.5,W0=340,H0=230,OX=170,OY=170,c=document.createElement('canvas');c.width=W0*S;c.height=H0*S;const g=c.getContext('2d');g.scale(S,S);g.translate(OX,OY);g.lineJoin='round';
  let sd=9173;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const ln=(x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((s,k)=>q.addColorStop(k/(st.length-1),s));return q};
  const rg=(x,y,r0,r1,st)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);st.forEach((s,k)=>q.addColorStop(k/(st.length-1),s));return q};
  const path=pts=>{g.beginPath();pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
  /* jagged edge: subdivide each side and push the points about a little, so outlines read as broken rock rather than curves */
  const rough=(pts,amp)=>{const o=[];for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/9));
      for(let q=0;q<n;q++){const u=q/n;o.push([a[0]+(b[0]-a[0])*u+(q?(r()-.5)*amp:0),a[1]+(b[1]-a[1])*u+(q?(r()-.5)*amp:0)])}}return o};
  /* the upper edge of a polygon: the run of points facing the sky (between its leftmost and rightmost points, over the top) */
  const topEdge=pts=>{let L=0,R=0;pts.forEach((p,k)=>{if(p[0]<pts[L][0])L=k;if(p[0]>pts[R][0])R=k});const a=[],b=[];for(let k=L;;k=(k+1)%pts.length){a.push(pts[k]);if(k==R)break}for(let k=R;;k=(k+1)%pts.length){b.push(pts[k]);if(k==L)break}
    const my=q=>q.reduce((s,p)=>s+p[1],0)/q.length;return my(a)<my(b)?a:b.slice().reverse()};
  /* snow lying on an upper edge: thick on flat runs, thin or gone where the edge is steep */
  const snowOn=(edge,th,clip)=>{if(edge.length<2)return;const lo=[];for(let k=edge.length-1;k>=0;k--){const p=edge[k],q=edge[Math.min(edge.length-1,k+1)],o=edge[Math.max(0,k-1)],sl=Math.abs((q[1]-o[1])/((q[0]-o[0])||1));
      lo.push([p[0]+(r()-.5)*1.5,p[1]+th*(.35+r()*.65)*Math.max(0,1-sl*.9)])}
    g.save();if(clip){path(clip);g.clip()}const up=edge.map(p=>[p[0],p[1]-.8]);path(up.concat(lo));const y0=Math.min(...edge.map(p=>p[1]));g.fillStyle=ln(0,y0,0,y0+th*1.2,['#f1f4f6','#dfe5ea','#bcc7cf']);g.fill();
    g.strokeStyle='rgba(120,134,148,.35)';g.lineWidth=.6;g.beginPath();lo.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore()};
  /* one block of rock: a broken polygon, lit from the upper left, a darker flank to the lower right, a few fractures, snow on top */
  const TONE=[[118,121,126],[104,107,113],[92,95,101],[128,128,126]];
  const slab=(cx,cy,w,h,seed,tn,snow)=>{sd=seed;const n=6+Math.floor(r()*2),pts=[];for(let k=0;k<n;k++){const a=k/n*6.283-1.9+(r()-.5)*.5,j=.78+r()*.3;pts.push([cx+Math.cos(a)*w*j,cy+Math.sin(a)*h*j*(Math.sin(a)>0?.8:1)])}
    const P=rough(pts,2.2),[R,G,B]=TONE[tn],cs=(m,a)=>`rgba(${Math.round(R*m)},${Math.round(G*m)},${Math.round(B*m)},${a==null?1:a})`;
    path(P);g.fillStyle=ln(cx-w,cy-h,cx+w*.7,cy+h,[cs(1.05),cs(.78),cs(.42)]);g.fill();
    g.save();path(P);g.clip();
    /* a second plane: the right-hand flank turned away from the light */
    g.beginPath();g.moveTo(cx+w*(.05+r()*.2),cy-h*1.2);g.lineTo(cx+w*(-.1+r()*.2),cy+h*1.2);g.lineTo(cx+w*1.3,cy+h*1.2);g.lineTo(cx+w*1.3,cy-h*1.2);g.closePath();g.fillStyle='rgba(16,18,24,.28)';g.fill();
    /* the face of grain: speckle and a couple of weathered streaks */
    for(let k=0;k<w*h*.09;k++){g.fillStyle=r()<.6?'rgba(10,12,16,.2)':'rgba(205,208,212,.13)';g.fillRect(cx+(r()-.5)*w*2,cy+(r()-.5)*h*2,.6+r()*1.3,.6+r()*1.1)}
    for(let k=0;k<2;k++){const x=cx+(r()-.5)*w;g.strokeStyle='rgba(20,22,28,.18)';g.lineWidth=2+r()*3;g.beginPath();g.moveTo(x,cy-h*.3);g.lineTo(x+(r()-.5)*4,cy+h);g.stroke()}
    g.strokeStyle='rgba(8,10,14,.6)';g.lineWidth=.8;for(let k=0;k<2;k++){let x=cx+(r()-.5)*w*.9,y=cy-h*(.6-r()*.3);g.beginPath();g.moveTo(x,y);for(let q=0;q<4;q++){x+=(r()-.5)*w*.3;y+=h*(.15+r()*.15);g.lineTo(x,y)}g.stroke()}
    g.restore();path(P);g.strokeStyle='rgba(12,14,18,.55)';g.lineWidth=.8;g.stroke();
    if(snow)snowOn(topEdge(P),snow,P);return P};
  /* ground shadow under the whole mass */
  g.fillStyle=rg(0,8,10,170,['rgba(12,16,22,.38)','rgba(12,16,22,.16)','rgba(12,16,22,0)']);g.beginPath();g.ellipse(0,10,170,62,0,0,6.283);g.fill();
  /* back of the outcrop: blocks stacked up behind the face */
  slab(-64,-104,56,40,11,1,7);slab(34,-128,62,44,23,0,8);slab(112,-80,46,40,37,2,6);slab(-122,-58,40,36,41,3,6);slab(-10,-142,34,24,57,3,5);
  /* the face that holds the mouth: a broad tilted slab with bedding planes across it */
  const face=rough([[-104,26],[-121,-8],[-110,-46],[-88,-60],[-74,-94],[-36,-100],[-10,-118],[26,-106],[62,-114],[90,-84],[98,-60],[118,-34],[115,2],[104,26],[60,22],[0,-6],[-60,22]],3);
  path(face);g.fillStyle=ln(-100,-110,90,30,['#76797e','#505359','#2a2d32']);g.fill();
  g.save();path(face);g.clip();
  g.beginPath();g.moveTo(30,-120);g.lineTo(12,30);g.lineTo(130,30);g.lineTo(130,-120);g.closePath();g.fillStyle='rgba(14,16,22,.22)';g.fill();
  for(let k=0;k<900;k++){const x=-118+r()*236,y=-114+r()*140;g.fillStyle=r()<.6?'rgba(10,12,16,.2)':'rgba(205,208,212,.12)';g.fillRect(x,y,.6+r()*1.3,.6+r()*1.1)}
  /* bedding planes: each a dark crack with a faint lit lip just above it, dipping gently to the right */
  for(let k=0;k<4;k++){const y=-84+k*26+r()*6;let x=-122+r()*70,yy=y+8;const xe=x+70+r()*120;const L=[[x,yy]];while(x<xe){x+=8+r()*10;yy+=(r()-.42)*3.2;L.push([x,yy])}
    g.strokeStyle='rgba(8,10,14,.55)';g.lineWidth=1.1;g.beginPath();L.forEach((p,q)=>q?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.strokeStyle='rgba(190,196,204,.16)';g.lineWidth=.8;g.beginPath();L.forEach((p,q)=>q?g.lineTo(p[0],p[1]-1.4):g.moveTo(p[0],p[1]-1.4));g.stroke();
    /* a little snow caught on the wider ledges */
    if(k<4)for(let q=1;q<L.length-1;q++)if(r()<.28){const a=L[q],b=L[q+1];g.fillStyle='rgba(226,232,236,.75)';g.beginPath();g.moveTo(a[0],a[1]-1.2);g.lineTo(b[0],b[1]-1.2);g.lineTo(b[0]-1,b[1]-2.6-r()*1.4);g.lineTo(a[0]+1,a[1]-2.4-r()*1.4);g.closePath();g.fill()}}
  /* vertical joints */
  g.strokeStyle='rgba(8,10,14,.45)';g.lineWidth=.9;for(let k=0;k<3;k++){let x=-80+k*70+r()*20,y=-90+r()*40;g.beginPath();g.moveTo(x,y);for(let q=0;q<2+Math.floor(r()*3);q++){x+=(r()-.5)*6;y+=12+r()*10;g.lineTo(x,y)}g.stroke()}
  g.restore();path(face);g.strokeStyle='rgba(12,14,18,.6)';g.lineWidth=.9;g.stroke();
  snowOn(topEdge(face).filter(p=>p[1]<-30),8,face);
  /* the opening: a broken arch, deep and dark, only a faint cold light far in */
  const arch=rough([[-50,18],[-55,-12],[-46,-42],[-26,-62],[2,-69],[28,-60],[47,-36],[54,-6],[50,18],[0,-4]],2.6);
  path(arch);g.fillStyle=ln(0,-70,0,20,['#040506','#07090c','#0b1218']);g.fill();
  g.save();path(arch);g.clip();g.fillStyle=rg(2,0,2,52,['rgba(80,130,170,.16)','rgba(40,80,120,.05)','rgba(10,30,60,0)']);g.fillRect(-60,-80,120,110);
  /* the inner wall: a sliver of rock lit from outside on the left of the throat */
  g.fillStyle=ln(-56,0,-30,0,['rgba(80,84,90,.55)','rgba(40,44,50,0)']);g.beginPath();g.moveTo(-58,20);g.lineTo(-58,-20);g.lineTo(-40,-50);g.lineTo(-30,-30);g.lineTo(-34,20);g.closePath();g.fill();g.restore();
  /* thickness of the lip: a darker band of rock inside the edge, and a lit rim along the top */
  path(arch);g.strokeStyle='rgba(14,16,20,.95)';g.lineWidth=3.4;g.stroke();
  g.strokeStyle='rgba(176,182,190,.45)';g.lineWidth=1;g.beginPath();arch.filter(p=>p[1]<-20).forEach((p,k)=>k?g.lineTo(p[0],p[1]-2):g.moveTo(p[0],p[1]-2));g.stroke();
  /* frost breathed out of the cave: a pale bloom of rime on the rock just over the crown */
  g.save();path(face);g.clip();g.fillStyle=rg(2,-74,2,26,['rgba(214,224,232,.35)','rgba(214,224,232,0)']);g.beginPath();g.ellipse(2,-74,30,12,0,0,6.283);g.fill();g.restore();
  /* flanking blocks fallen in front of the face, and snow drifted against the foot */
  slab(-104,4,30,24,53,2,6);slab(110,-2,34,28,61,0,7);slab(-80,20,16,12,67,1,4);slab(84,16,14,10,71,3,3);
  sd=83;for(const[x,y,rx,ry]of[[-92,24,26,7],[-66,27,16,5],[88,22,28,8],[64,27,14,5],[-118,10,14,6],[118,8,12,6]]){const P=[];for(let k=0;k<=12;k++){const a=Math.PI+k/12*Math.PI;P.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry*(.8+r()*.35)])}P.push([x+rx*.9,y+ry*.25],[x-rx*.9,y+ry*.25]);
    path(P);g.fillStyle=ln(0,y-ry,0,y+ry*.3,['#eef2f4','#d6dde2','#aab5bd']);g.fill()}
  /* two small, dull ice growths in a crack of the right-hand block */
  const xt=(x,y,h,w,tl)=>{const tx=x+Math.sin(tl)*h,ty=y-Math.cos(tl)*h,px=Math.cos(tl)*w,py=Math.sin(tl)*w;g.fillStyle=ln(x-px,y-py,x+px,y+py,['#93a9b6','#cfdbe1','#6b8696']);
    g.beginPath();g.moveTo(x-px,y-py);g.lineTo(tx-px*.5,ty-py*.5);g.lineTo(tx,ty);g.lineTo(tx+px*.5,ty+py*.5);g.lineTo(x+px,y+py);g.closePath();g.fill();g.strokeStyle='rgba(30,44,54,.45)';g.lineWidth=.6;g.stroke()};
  g.globalAlpha=.8;xt(118,-14,15,3,.35);xt(126,-10,10,2.2,.8);g.globalAlpha=1;
  return{c,W:W0,H:H0,OX,OY}}
function drawFrostMouth(P3,t){if(!FMS)FMS=mkFrostMouth();const b=P3(-.86,-.86,0);ctx.drawImage(FMS.c,b[0]-FMS.OX,b[1]-FMS.OY,FMS.W,FMS.H);
  /* cold breath from the dark */
  const c=P3(-.86,-.86,0);ctx.save();ctx.globalCompositeOperation='lighter';const a=.1+.04*Math.sin(t*1.6);ctx.fillStyle=rad(ctx,c[0],c[1]-22,0,46,[`rgba(120,215,255,${a})`,'rgba(60,140,210,.04)','rgba(20,70,130,0)']);ctx.beginPath();ctx.ellipse(c[0],c[1]-22,46,34,0,0,6.283);ctx.fill();
  for(let k=0;k<6;k++){const ph=(t*.35+k/6)%1,x=c[0]+Math.sin(k*2.3+t*.6)*18*(1-ph),y=c[1]-10-ph*70;ctx.fillStyle=`rgba(225,245,255,${(1-ph)*(ph*4<1?ph*4:1)*.28})`;ctx.beginPath();ctx.arc(x,y,1.2+ph*1.4,0,6.283);ctx.fill()}ctx.restore();
  lights.push([c[0],c[1]-20,90,'140,200,240',.2]);}
/* 서리 던전 boss hall columns: old slate drums under a skin of rime, no ivy this deep under the ice. Painted once, two variants (whole and broken). */
let FIPL=null;
function mkIcePillars(){const out=[];for(let v=0;v<2;v++){const S=2,W0=44,H0=128,AX=22,AY=118,c=document.createElement('canvas');c.width=W0*S;c.height=H0*S;const g=c.getContext('2d');g.scale(S,S);g.translate(AX,AY);
  let sd=431+v*97;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const ln=(x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((s,k)=>q.addColorStop(k/(st.length-1),s));return q};
  const shade=ln(-9,0,9,0,['#4c5056','#7e8288','#5e6268','#2c2f34']),top=v?-74-r()*10:-96;
  /* shadow and plinth */
  g.fillStyle='rgba(6,10,16,.35)';g.beginPath();g.ellipse(4,1,17,6,0,0,6.283);g.fill();
  g.fillStyle=ln(-14,0,14,0,['#5a5e64','#44484e','#2a2d32']);g.beginPath();g.moveTo(-14,-4);g.lineTo(0,-10);g.lineTo(14,-4);g.lineTo(14,0);g.lineTo(0,6);g.lineTo(-14,0);g.closePath();g.fill();
  g.fillStyle='#6e7278';g.beginPath();g.moveTo(-14,-4);g.lineTo(0,-10);g.lineTo(14,-4);g.lineTo(0,2);g.closePath();g.fill();
  /* shaft */
  g.fillStyle=shade;g.beginPath();g.moveTo(-9,-5);g.lineTo(-9,top);if(v){for(let k=0;k<=6;k++)g.lineTo(-9+k*3,top-(r()*9)+(k==3?6:0))}else g.lineTo(9,top);g.lineTo(9,-5);g.quadraticCurveTo(0,0,-9,-5);g.fill();
  /* drum joints and chips */
  for(let y=-20;y>top+4;y-=17+r()*4){g.strokeStyle='rgba(14,16,20,.6)';g.lineWidth=.9;g.beginPath();g.moveTo(-9,y);g.quadraticCurveTo(0,y+3.5,9,y);g.stroke();g.strokeStyle='rgba(190,196,204,.2)';g.lineWidth=.6;g.beginPath();g.moveTo(-9,y-1.2);g.quadraticCurveTo(0,y+2.3,9,y-1.2);g.stroke()}
  for(let k=0;k<70;k++){g.fillStyle=r()<.6?'rgba(10,12,16,.22)':'rgba(210,214,218,.14)';g.fillRect(-9+r()*18,top+r()*(-5-top),.6+r(),.6+r())}
  /* rime: a pale crust down the side the cold air comes from, thickest low down */
  g.fillStyle=ln(-9,0,-2,0,['rgba(226,234,240,.7)','rgba(226,234,240,0)']);g.beginPath();g.moveTo(-9,-6);g.lineTo(-9,top+8);for(let y=top+8;y<-6;y+=6)g.lineTo(-6+r()*3.5,y);g.closePath();g.fill();
  if(!v){/* capital and a frost cap on it */
    g.fillStyle=ln(-12,0,12,0,['#5c6066','#888c92','#3a3d42']);g.fillRect(-12,top-7,24,7);g.fillStyle='#74787e';g.beginPath();g.moveTo(-12,top-7);g.lineTo(0,top-12);g.lineTo(12,top-7);g.lineTo(0,top-2);g.closePath();g.fill();
    g.fillStyle='rgba(236,240,244,.85)';g.beginPath();g.moveTo(-11,top-7.5);g.lineTo(0,top-12);g.lineTo(11,top-7.5);g.lineTo(2,top-5);g.lineTo(-4,top-6.5);g.closePath();g.fill();
    for(let k=0;k<5;k++){const x=-10+k*4.6+r()*2,L=2+r()*5;g.fillStyle='rgba(214,226,234,.6)';g.beginPath();g.moveTo(x-.7,top);g.lineTo(x,top+L);g.lineTo(x+.7,top);g.fill()}}
  else{g.fillStyle='rgba(236,240,244,.8)';g.beginPath();g.ellipse(-1,top-2,7,2,0,0,6.283);g.fill();
    /* a fallen drum at its foot */g.fillStyle=ln(0,-8,0,2,['#6a6e74','#3a3d42']);g.beginPath();g.ellipse(13,-2,6,4,0,0,6.283);g.fill();g.strokeStyle='rgba(14,16,20,.5)';g.lineWidth=.7;g.stroke()}
  out.push({c,w:W0,h:H0,ax:AX,ay:AY})}return out}
function drawIcePillar(X,Y,h){if(!FIPL)FIPL=mkIcePillars();const s=FIPL[h<.3?1:0];ctx.drawImage(s.c,X-s.ax,Y-s.ay,s.w,s.h)}
