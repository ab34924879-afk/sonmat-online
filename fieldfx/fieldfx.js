/* FIELDFX — field quality pass for 손맛 온라인 (all art procedural, made for this game; photo ground uses the game's own CC0 tex/ files)
   1) ground(g,E)  : called inside buildGround right after the per-tile loop. Repaints natural ground with organic,
                     noise-warped blends between ground types (no tile stair-steps or per-tile checkerboard), adds worn bare
                     patches, forest-floor litter, pebbles, twigs and cracks. Paved / water / cave tiles keep their own art and
                     only get a ragged fringe where natural ground meets them.
   2) lava(ctx,E)  : called at the top of drawLavaFx. Lava pools as organic molten pools: flowing two-layer lava, dark cracked
                     crust rim with glowing seams, pulsing glow, bubbles, heat shimmer and rising embers.
   Returns true from each function when it handled the work, so the caller can skip its old code. */
(function(){'use strict';
const R8=!/[?&]r8perf=0\b/.test(location.search);
const H32=(i,j,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function vn(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),u0=x-xi,v0=y-yi,u=u0*u0*(3-2*u0),v=v0*v0*(3-2*v0);const a=H32(xi,yi,s),b=H32(xi+1,yi,s),c=H32(xi,yi+1,s),d=H32(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
/* R8: each mask row repeatedly samples the same lattice. Cache only the four
   corner hashes per seed within this ground job. Interpolation order is untouched. */
function latticeNoise(){const cells=[];return (x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),u0=x-xi,v0=y-yi,u=u0*u0*(3-2*u0),v=v0*v0*(3-2*v0);
  let q=cells[s];if(!q||q.x!==xi||q.y!==yi){const a=H32(xi,yi,s),b=H32(xi+1,yi,s),c=H32(xi,yi+1,s),d=H32(xi+1,yi+1,s);if(!q)q=cells[s]={};q.x=xi;q.y=yi;q.a=a;q.b=b-a;q.c=c-a;q.d=a-b-c+d}
  return q.a+q.b*u+q.c*v+q.d*u*v}}
const fbm=(x,y,s)=>vn(x,y,s)*.57+vn(x*2.03,y*2.03,s+7)*.29+vn(x*4.1,y*4.1,s+13)*.14;
const sst=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
const FTN=!/[?&]fieldtone=0/.test(location.search);
/* b503→b510 필드 가독성 개선 (B-041~B-047, 승인: A 93, G④ 89, F 92, B 88, C 92, D 92): 운영자 실기기 확인 후 기본 ON.
   ?fr=0 이면 모두 끔(빌드 502와 같음), ?fr=A,C 처럼 적으면 적은 것만 켬. 각 효과는 해당 지역에만 걸림 (E.darkW, E.desert, E.orcPlain, E.campW) */
const FR=(()=>{const m=location.search.match(/[?&]fr=([^&]*)/);const v=m?decodeURIComponent(m[1]):'';return new Set(!v||v=='on'||v=='1'?['A','B','C','D','G2','G3','F']:v=='0'||v=='off'?[]:v.split(','))})();/* b472: calmer grass (see the blade clumps) */

const FRC=FR.has('C'),FRD=FR.has('D');
/* ---------------- ground ---------------- */
/* natural ground classes. Each has a world-space texture: base colour + the game's CC0 photo + a multiply grade */
const CL=[
 /*0 grass      */{ph:'grass', tl:2.4,a:1,  base:'hsl(92,38%,31%)', mul:'hsl(84,24%,86%)'},/* b395: painted ground (tex/gd_*.jpg) needs a lighter grade */
 /*1 forest flr */{ph:'forest',tl:2.8,a:1,  base:'hsl(80,30%,24%)', mul:'hsl(64,22%,80%)'},
 /*2 worn earth */{ph:'dirt',  tl:2.2,a:1,  base:'hsl(33,26%,34%)', mul:'hsl(36,26%,84%)'},
 /*3 dirt       */{ph:'dirt',  tl:2.6,a:1,  base:'hsl(30,32%,39%)', mul:'hsl(34,30%,92%)'},
 /*4 sand       */{ph:'sand',  tl:3.2,a:1,  base:'hsl(44,46%,65%)', mul:'hsl(42,40%,96%)'},
 /*5 dry grass  */{ph:'dry',   tl:3.4,a:1,  base:'hsl(47,36%,42%)', mul:'hsl(44,34%,90%)'},
 /*6 ash/scorch */{ph:'ash',   tl:2.4,a:1,  base:'hsl(16,8%,17%)',  mul:'hsl(14,10%,78%)'},
 /*7 dark ground*/{ph:'forest',tl:2.6,a:.8, base:'hsl(266,11%,20%)',mul:'hsl(262,14%,40%)'},
 /*8 snow       */{ph:'snow',  tl:3.2,a:1, base:'hsl(210,30%,94%)',mul:'hsl(210,20%,97%)'},
 /*9 frost      */{ph:'snow',  tl:3.2,a:1, base:'hsl(211,20%,88%)',mul:'hsl(212,18%,94%)',ph2:'snow2',a2:.35},
 /*10 ice       */{ph:'ice',   tl:4,  a:1,  base:'hsl(203,47%,67%)',mul:'hsl(200,25%,96%)'},
 /* proxies: what natural ground looks like where it frays into paving, water or cave (painted on the natural side only) */
 /*11 gravel    */{ph:'dirt',  tl:1.8,a:.8, base:'hsl(34,8%,42%)',  mul:'hsl(30,10%,70%)'},
 /*12 wet mud   */{ph:'dirt',  tl:2.2,a:.85,base:'hsl(28,24%,24%)', mul:'hsl(30,26%,48%)'},
 /*13 cave rock */{ph:'dirt',  tl:2.0,a:.6, base:'hsl(255,8%,10%)', mul:'hsl(255,8%,22%)'},
 /* 서리 왕국 (b382): bare rock and town paving are natural ground there too, so they blend into the snow instead of stepping tile by tile */
 /*14 snow scree*/{ph:'snow',  tl:3.0,a:.5,base:'hsl(214,8%,62%)', mul:'hsl(214,10%,88%)'},
 /*15 snow paving*/{ph:'snow', tl:2.4,a:.45,base:'hsl(212,12%,78%)',mul:'hsl(212,14%,92%)'},
 /* b382 화염의 섬 (picked by E.islCls, never by tile type): */
 /*16 basalt    */{ph:'ash',   tl:2.6,a:1,  base:'hsl(12,9%,13%)',  mul:'hsl(10,8%,72%)'},
 /*17 red scorch*/{ph:'ash',   tl:2.8,a:1,  base:'hsl(10,30%,19%)', mul:'hsl(12,34%,82%)'},
 /*18 cinder way*/{ph:'ash',   tl:2.0,a:.9, base:'hsl(18,7%,25%)',  mul:'hsl(20,6%,96%)'},
 /* b493 G2 (오크 정찰 야영지 풀밭만, E.campW): grass and forest floor with a little less yellow and colour, same photo texture and brightness */
 /*19 camp grass */{ph:'grass', tl:2.4,a:1,  base:'hsl(110,26%,31%)',mul:'hsl(118,13%,88%)'},
 /*20 camp floor */{ph:'forest',tl:2.8,a:1,  base:'hsl(100,22%,24%)', mul:'hsl(112,12%,82%)'},
 /* b493 A (검은 바닥, E.darkW 지역만): the same dark ground a little lighter, same hue and photo texture */
 /*21 dark lifted*/{ph:'forest',tl:2.6,a:.8, base:'hsl(266,10%,27%)',mul:'hsl(262,12%,62%)'}];
const NC=CL.length;
/* b684 (B-255): a class painted before its photo had arrived kept its plain colour for the whole session; it is made again once the photo is in */
function texOf(k,GTX){const c=CL[k],got=(GTX[c.ph]?1:0)+(c.ph2&&GTX[c.ph2]?1:0);if(got<(c.ph2?2:1))GTX.lack=(GTX.lack||0)+1;if(c.cv&&c.got===got)return c.cv;c.got=got;const im=GTX[c.ph],S=im&&im.width||256,cv=mk(S,S),x=cv.getContext('2d');
  x.fillStyle=c.base;x.fillRect(0,0,S,S);if(im){x.globalAlpha=c.a;x.drawImage(im,0,0,S,S);x.globalAlpha=1;
    if(c.ph2&&GTX[c.ph2]){x.globalAlpha=c.a2;x.drawImage(GTX[c.ph2],0,0,S,S);x.globalAlpha=1}
    x.globalCompositeOperation='multiply';x.fillStyle=c.mul;x.fillRect(0,0,S,S);x.globalCompositeOperation='source-over'}
  texDetail(x,S,k);return c.cv=cv}
/* detail painted in ground-plane (texture) space: it lies flat on the iso ground. Everything wraps so the tile repeats cleanly */
function texDetail(x,S,k){let s=1000+k*77;const Z=S/512*2.6/CL[k].tl*2.4*1.25;/* texture px per 'detail unit' */const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const wrap=(px,py,f)=>{for(const ox of[-S,0,S])for(const oy of[-S,0,S]){const a=px+ox,b=py+oy;if(a>-40&&b>-40&&a<S+40&&b<S+40)f(a,b)}};
  const spk=(n,dark,lite,sz)=>{for(let i=0;i<n;i++){const px=r()*S,py=r()*S,w=sz*Z*(.5+r()),d=r()<.72;x.fillStyle=d?`rgba(${dark},${.15+r()*.3})`:`rgba(${lite},${.1+r()*.22})`;wrap(px,py,(a,b)=>{x.beginPath();x.ellipse(a,b,w,w*(.6+r()*.4),r()*3,0,6.283);x.fill()})}};
  const peb=(n,h,sat,L,sz)=>{for(let i=0;i<n;i++){const px=r()*S,py=r()*S,w=sz*Z*(.6+r()*.8),l=L+(r()-.5)*16;wrap(px,py,(a,b)=>{x.fillStyle='rgba(10,6,2,.38)';x.beginPath();x.ellipse(a+w*.25,b+w*.3,w,w*.8,0,0,6.283);x.fill();
      const q=x.createRadialGradient(a-w*.3,b-w*.35,0,a,b,w);q.addColorStop(0,`hsl(${h},${sat}%,${l+18}%)`);q.addColorStop(1,`hsl(${h},${sat}%,${l-14}%)`);x.fillStyle=q;x.beginPath();x.ellipse(a,b,w,w*.8,r()*3,0,6.283);x.fill()})}};
  const crk=(n,col,w)=>{x.lineJoin='round';for(let i=0;i<n;i++){let px=r()*S,py=r()*S;const pts=[[px,py]],a0=r()*6.28;for(let k2=0;k2<6;k2++){px+=Math.cos(a0+(r()-.5)*1.6)*(8+r()*14)*Z;py+=Math.sin(a0+(r()-.5)*1.6)*(8+r()*14)*Z;pts.push([px,py])}
      wrap(0,0,(ox,oy)=>{x.strokeStyle='rgba(255,240,210,.12)';x.lineWidth=w*Z*1.8;x.beginPath();pts.forEach((p,j)=>x[j?'lineTo':'moveTo'](p[0]+ox+1,p[1]+oy+1));x.stroke();x.strokeStyle=col;x.lineWidth=w*Z;x.beginPath();pts.forEach((p,j)=>x[j?'lineTo':'moveTo'](p[0]+ox,p[1]+oy));x.stroke()})}};
  const rip=(n)=>{for(let i=0;i<n;i++){const px=r()*S,py=r()*S,L=(30+r()*50)*Z,a=-.5+r()*.3;wrap(px,py,(a0,b0)=>{x.save();x.translate(a0,b0);x.rotate(a);x.scale(1,Z);x.strokeStyle='rgba(255,248,225,.28)';x.lineWidth=2;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(0,-5,L/2,0);x.stroke();x.strokeStyle='rgba(120,90,45,.2)';x.lineWidth=2;x.beginPath();x.moveTo(-L/2,3);x.quadraticCurveTo(0,-2,L/2,3);x.stroke();x.restore()})}};
  if(k==0){spk(220,'20,40,10','200,230,140',1.4)}
  else if(k==1){spk(240,'18,22,8','220,200,140',1.6);for(let i=0;i<160;i++){const px=r()*S,py=r()*S,a=r()*6.28,LC=[[28,60,34],[18,55,28],[42,50,32],[60,28,30],[8,45,26]][r()*5|0];wrap(px,py,(a0,b0)=>{x.save();x.translate(a0,b0);x.rotate(a);x.scale(Z*.8,Z*.8);x.fillStyle='rgba(10,8,2,.3)';x.beginPath();x.ellipse(1,1.5,6,3,0,0,6.283);x.fill();x.fillStyle=`hsl(${LC[0]},${LC[1]}%,${LC[2]}%)`;x.beginPath();x.moveTo(-6,0);x.quadraticCurveTo(0,-4,6,0);x.quadraticCurveTo(0,4,-6,0);x.fill();x.restore()})}}
  else if(k==2){spk(320,'40,24,10','235,215,170',1.3);peb(40,32,12,46,3.2)}
  else if(k==3){spk(320,'40,24,10','235,215,170',1.3);peb(70,30,12,48,3.4);crk(4,'rgba(40,24,10,.35)',1.4)}
  else if(k==4){rip(8);spk(260,'110,80,40','255,250,230',1.1);peb(8,36,18,62,2.6)}
  else if(k==5){spk(1000,'80,55,20','245,225,160',1.3);crk(8,'rgba(70,45,15,.45)',1.4);peb(16,40,14,52,2.8)}
  else if(k==6){spk(1300,'0,0,0','120,100,92',1.3);crk(10,'rgba(0,0,0,.55)',1.6);peb(60,18,6,26,3.2);
    for(let i=0;i<10;i++){let px=r()*S,py=r()*S;const pts=[[px,py]];for(let k2=0;k2<5;k2++){px+=(r()-.5)*30*Z;py+=(r()-.5)*30*Z;pts.push([px,py])}wrap(0,0,(ox,oy)=>{x.strokeStyle='rgba(255,110,30,.35)';x.lineWidth=1.3*Z;x.beginPath();pts.forEach((p,j)=>x[j?'lineTo':'moveTo'](p[0]+ox,p[1]+oy));x.stroke()})}}
  else if(k==7){spk(1200,'10,5,15','140,120,170',1.4);peb(30,262,8,30,3)}
  else if(k==8||k==9){/* powder: soft blue hollows and bright crusts, wind-carved ridges, a few glints; frost (trodden) gets faint grit */
    for(let i=0;i<46;i++){const px=r()*S,py=r()*S,w=(14+r()*30)*Z,hh=w*(.3+r()*.25),a=-.35+r()*.2,blue=r()<.55;wrap(px,py,(a0,b0)=>{x.save();x.translate(a0,b0);x.rotate(a);const q=x.createRadialGradient(0,0,0,0,0,w);
      q.addColorStop(0,blue?'rgba(120,150,200,.08)':'rgba(255,255,255,.2)');q.addColorStop(1,blue?'rgba(120,150,200,0)':'rgba(255,255,255,0)');x.scale(1,hh/w);x.fillStyle=q;x.beginPath();x.arc(0,0,w,0,6.283);x.fill();x.restore()})}
    for(let i=0;i<12;i++){const px=r()*S,py=r()*S,L=(18+r()*40)*Z,a=-.42+r()*.16;wrap(px,py,(a0,b0)=>{x.save();x.translate(a0,b0);x.rotate(a);x.lineCap='round';
      x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=1.1*Z;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(0,-3*Z,L/2,0);x.stroke();
      x.strokeStyle='rgba(96,124,170,.08)';x.lineWidth=1.6*Z;x.beginPath();x.moveTo(-L/2,2.2*Z);x.quadraticCurveTo(0,-.6*Z,L/2,2.2*Z);x.stroke();x.restore()})}
    spk(k==9?260:200,k==9?'110,122,142':'120,150,200','255,255,255',k==9?1:1.1);
    for(let i=0;i<140;i++){const px=r()*S,py=r()*S;wrap(px,py,(a,b)=>{x.fillStyle='rgba(255,255,255,.95)';x.fillRect(a,b,Z*.9,Z*.9)})}}
  else if(k==14){/* scree: flat slabs of blue-grey slate showing through the snow, snow lodged between them and on their upper faces */
    spk(700,'40,46,56','230,236,245',1.3);
    for(let i=0;i<70;i++){const px=r()*S,py=r()*S,w=(5+r()*12)*Z,n=5+(r()*3|0),a0=r()*6.283,L=34+r()*20,pts=[];for(let v=0;v<n;v++){const a=a0+v/n*6.283,rr=w*(.6+r()*.5);pts.push([Math.cos(a)*rr,Math.sin(a)*rr])}
      wrap(px,py,(a,b)=>{x.fillStyle='rgba(20,26,36,.45)';x.beginPath();pts.forEach((p,j)=>x[j?'lineTo':'moveTo'](a+p[0]+1.2*Z,b+p[1]+1.6*Z));x.fill();
        const q=x.createLinearGradient(a-w,b-w,a+w,b+w);q.addColorStop(0,`hsl(214,9%,${L+16}%)`);q.addColorStop(1,`hsl(216,10%,${L-8}%)`);x.fillStyle=q;x.beginPath();pts.forEach((p,j)=>x[j?'lineTo':'moveTo'](a+p[0],b+p[1]));x.fill();
        if(r()<.7){x.fillStyle='rgba(248,251,255,.92)';x.beginPath();x.ellipse(a-w*.2,b-w*.25,w*(.35+r()*.3),w*(.2+r()*.2),r()*3,0,6.283);x.fill()}})}
    for(let i=0;i<60;i++){const px=r()*S,py=r()*S,w=(10+r()*22)*Z;wrap(px,py,(a,b)=>{const q=x.createRadialGradient(a,b,0,a,b,w);q.addColorStop(0,'rgba(246,250,255,.9)');q.addColorStop(1,'rgba(246,250,255,0)');x.fillStyle=q;x.fillRect(a-w,b-w,w*2,w*2)})}
    crk(4,'rgba(40,48,62,.35)',1)}
  else if(k==15){/* town paving: rounded setts of mixed grey, swept but with snow packed in the joints and drifted over the edges */
    const cw=13*Z;for(let row=0;row*cw*.8<S;row++)for(let col=0;col*cw<S+cw;col++){const px=col*cw+(row%2?cw/2:0)+(r()-.5)*2*Z,py=row*cw*.8+(r()-.5)*2*Z,w=cw*(.4+r()*.08),hh=cw*(.34+r()*.06),L=48+r()*18,hu=206+r()*14;
      wrap(px,py,(a,b)=>{x.fillStyle='rgba(30,36,48,.35)';x.beginPath();x.ellipse(a+.8*Z,b+1.1*Z,w,hh,0,0,6.283);x.fill();const q=x.createRadialGradient(a-w*.35,b-hh*.4,0,a,b,w*1.1);
        q.addColorStop(0,`hsl(${hu},8%,${L+16}%)`);q.addColorStop(1,`hsl(${hu},9%,${L-10}%)`);x.fillStyle=q;x.beginPath();x.ellipse(a,b,w,hh,r()*.4-.2,0,6.283);x.fill()})}
    for(let i=0;i<60;i++){const px=r()*S,py=r()*S,w=(8+r()*26)*Z;wrap(px,py,(a,b)=>{const q=x.createRadialGradient(a,b,0,a,b,w);q.addColorStop(0,'rgba(248,251,255,.9)');q.addColorStop(.6,'rgba(244,248,255,.55)');q.addColorStop(1,'rgba(244,248,255,0)');x.fillStyle=q;x.fillRect(a-w,b-w,w*2,w*2)})}
    spk(400,'60,66,80','255,255,255',1)}
  else if(k==10){/* ice: long pale fractures, trapped bubbles, wind-polished streaks */
    crk(14,'rgba(235,250,255,.55)',1);crk(8,'rgba(30,70,110,.3)',.9);
    for(let i=0;i<90;i++){const px=r()*S,py=r()*S,w=(.8+r()*1.8)*Z;wrap(px,py,(a,b)=>{x.strokeStyle='rgba(240,252,255,.55)';x.lineWidth=.6*Z;x.beginPath();x.arc(a,b,w,0,6.283);x.stroke()})}
    for(let i=0;i<16;i++){const px=r()*S,py=r()*S,L=(40+r()*60)*Z;wrap(px,py,(a,b)=>{x.save();x.translate(a,b);x.rotate(-.4);const q=x.createLinearGradient(-L/2,0,L/2,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(-L/2,-2*Z,L,4*Z);x.restore()})}}
  else if(k==16){/* cooled basalt: ropy flow folds, glassy vesicles, hairline cracks */
    for(let i=0;i<46;i++){const px=r()*S,py=r()*S,L=(18+r()*34)*Z,a=r()*6.28,n=3+(r()*3|0);wrap(px,py,(a0,b0)=>{x.save();x.translate(a0,b0);x.rotate(a);for(let k2=0;k2<n;k2++){const o=k2*3.2*Z;
      x.strokeStyle='rgba(0,0,0,.42)';x.lineWidth=1.6*Z;x.beginPath();x.moveTo(-L/2,o+1);x.quadraticCurveTo(0,o-L*.28+1,L/2,o+1);x.stroke();
      x.strokeStyle='rgba(150,120,110,.16)';x.lineWidth=.9*Z;x.beginPath();x.moveTo(-L/2,o);x.quadraticCurveTo(0,o-L*.28,L/2,o);x.stroke()}x.restore()})}
    spk(1500,'0,0,0','170,140,130',1.1);crk(12,'rgba(0,0,0,.6)',1.3);peb(34,14,8,20,2.6);
    for(let i=0;i<220;i++){const px=r()*S,py=r()*S;wrap(px,py,(a,b)=>{x.fillStyle='rgba(255,235,220,.22)';x.fillRect(a,b,Z*.9,Z*.9)})}}
  else if(k==17){spk(1400,'30,6,0','230,150,110',1.3);crk(16,'rgba(25,6,2,.6)',1.5);peb(46,12,26,30,3);
    for(let i=0;i<14;i++){const px=r()*S,py=r()*S,w=(14+r()*22)*Z;wrap(px,py,(a,b)=>{const q=x.createRadialGradient(a,b,0,a,b,w);q.addColorStop(0,'rgba(10,2,0,.28)');q.addColorStop(1,'rgba(10,2,0,0)');x.fillStyle=q;x.fillRect(a-w,b-w,w*2,w*2)})}}
  else if(k==18){spk(1700,'20,12,8','200,185,170',1.1);peb(90,20,6,34,2.4);
    for(let i=0;i<10;i++){const px=r()*S,py=r()*S,w=(18+r()*20)*Z;wrap(px,py,(a,b)=>{const q=x.createRadialGradient(a,b,0,a,b,w);q.addColorStop(0,'rgba(210,195,180,.1)');q.addColorStop(1,'rgba(210,195,180,0)');x.fillStyle=q;x.fillRect(a-w,b-w,w*2,w*2)})}}
}

/* chosen by the operator on 2026-12-27. Off: ?bladenew=0. The thin stroked blades of the fields are made from the painted short grass (art/field/new/tuft.webp) instead.
   Same places, same number of clumps, same colours from dark root to calm tip (cols below are those of STAMPS), only the shape is painted */
const BLN=!/[?&](bladenew|fieldnew|crisp)=0\b/.test(location.search);let BLS=null;
function newBlades(){if(!BLN||BLS)return BLS;const T=window.FIELDART&&FIELDART.ready&&FIELDART.cells.tuft;if(!T)return null;const SQ=window.CLARITY&&CLARITY.hard?3:2;let s=57;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),tone=(t,cols)=>{const c=mk(t.c.width,t.c.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(t.c,0,0);const I=g.getImageData(0,0,c.width,c.height),d=I.data,L=[];
    for(let k=0;k<d.length;k+=4)if(d[k+3]>200)L.push(d[k]*.3+d[k+1]*.59+d[k+2]*.11);L.sort((a,b)=>a-b);const lo=L[L.length*.04|0],hi=L[L.length*.97|0],C=cols.map(rgb);
    for(let k=0;k<d.length;k+=4)if(d[k+3]){const u=Math.max(0,Math.min(.999,((d[k]*.3+d[k+1]*.59+d[k+2]*.11)-lo)/(hi-lo)))*(C.length-1),q=u|0,f=u-q;for(let m=0;m<3;m++)d[k+m]=C[q][m]+(C[q+1][m]-C[q][m])*f}
    g.putImageData(I,0,0);return c};
  const clump=(cols,n,h0,h1)=>{const c=mk(32*SQ,20*SQ),g=c.getContext('2d');c.q=SQ;g.scale(SQ,SQ);g.imageSmoothingQuality='high';
    const q=g.createRadialGradient(16,16,0,16,16,13);q.addColorStop(0,'rgba(10,18,4,.32)');q.addColorStop(1,'rgba(10,18,4,0)');g.fillStyle=q;g.save();g.translate(16,16);g.scale(1,.4);g.translate(-16,-16);g.fillRect(0,0,32,32);g.restore();
    const P=[];for(let k=0;k<n;k++)P.push([16+(n<2?0:(k/(n-1)-.5)*(n<3?9:13))+(r()-.5)*3,15.5+r()*2.5,h0+r()*(h1-h0),r()*T.length|0,r()<.5]);P.sort((a,b)=>a[1]-b[1]);
    for(const[x,y,h,v,f]of P){const t=T[v],k=h/t.h;g.save();g.translate(x,y);if(f)g.scale(-1,1);g.drawImage(tone(t,cols),-t.fx*k,-t.fy*k,t.w*k,h);g.restore()}return c};
  const G=[['#1f3d14','#2f5a1e','#4a7c2c','#5f8a3c','#7c9e50'],['#24401a','#36602a','#557f35','#6c8f45','#8ea660']],D=['#5a4a22','#7a6530','#a08a48','#c8b46a','#e0d08c'],B={blade:[],dblade:[]};
  for(let v=0;v<6;v++)B.blade.push(clump(G[v<3?0:1],v%3==0?1:2,7,11));for(let v=0;v<20;v++)B.dblade.push(clump(D,v%4==0?3:2,6,10.5));return BLS=B}
/* small hand-drawn stamps (2x), drawn once: pebbles, twigs, leaf litter, cracks, root tangles */
let STAMPS=null;
function stamps(){if(STAMPS)return STAMPS;STAMPS={peb:[],twig:[],leaf:[],crack:[],grit:[],blade:[],dblade:[]};/* the crisp look (CLARITY.hard): drawn at 3 pixels a game pixel instead of 2, so the screen does not stretch them. q = pixels a game pixel */const SQ=window.CLARITY&&CLARITY.hard?3:2,mkq=(w,h)=>{const c=mk(w*SQ/2,h*SQ/2);c.q=SQ;return c};let s=91;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let v=0;v<10;v++){const c=mkq(36,22),g=c.getContext('2d');g.scale(SQ,SQ);const n=2+(r()*4|0),warm=v%3;
    for(let k=0;k<n;k++){const x=4+r()*10,y=4+r()*4,rx=1.2+r()*(k?2:3.2),ry=rx*(.55+r()*.2),L=40+r()*28;
      g.fillStyle='rgba(15,10,5,.42)';g.beginPath();g.ellipse(x+.9,y+.8,rx*1.05,ry*.95,0,0,6.283);g.fill();
      const q=g.createRadialGradient(x-rx*.35,y-ry*.5,0,x,y,rx*1.1);const h=warm==0?30:warm==1?40:210,S=warm==2?6:14;
      q.addColorStop(0,`hsl(${h},${S}%,${L+22}%)`);q.addColorStop(.55,`hsl(${h},${S}%,${L}%)`);q.addColorStop(1,`hsl(${h},${S}%,${L-22}%)`);g.fillStyle=q;g.beginPath();g.ellipse(x,y,rx,ry,r()*.6-.3,0,6.283);g.fill()}
    STAMPS.peb.push(c)}
  for(let v=0;v<6;v++){const c=mkq(40,20),g=c.getContext('2d');g.scale(SQ,SQ);g.lineCap='round';const n=1+(r()*2|0);
    for(let k=0;k<n;k++){let x=2+r()*4,y=3+r()*12;const a=-.25+r()*.5,L=8+r()*9,ex=x+Math.cos(a)*L,ey=y+Math.sin(a)*L*.5;
      g.strokeStyle='rgba(10,6,2,.45)';g.lineWidth=1.6;g.beginPath();g.moveTo(x+.6,y+.8);g.lineTo(ex+.6,ey+.8);g.stroke();
      g.strokeStyle=`hsl(${26+r()*10},${28+r()*12}%,${24+r()*12}%)`;g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
      g.strokeStyle='rgba(220,190,140,.35)';g.lineWidth=.45;g.beginPath();g.moveTo(x,y-.4);g.lineTo(ex,ey-.4);g.stroke();
      const bx=x+(ex-x)*.55,by=y+(ey-y)*.55;g.strokeStyle='hsl(28,30%,28%)';g.lineWidth=.7;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+2+r()*2,by-1.5-r()*1.5);g.stroke()}
    STAMPS.twig.push(c)}
  const LC=[[28,62,38],[18,58,30],[44,52,34],[62,30,30],[36,40,22],[8,48,28]];
  for(let v=0;v<6;v++){const c=mkq(44,24),g=c.getContext('2d');g.scale(SQ,SQ);const n=5+(r()*6|0);
    for(let k=0;k<n;k++){const x=3+r()*16,y=3+r()*6,a=r()*6.28,[h,S,L]=LC[(r()*LC.length)|0];
      g.save();g.translate(x,y);g.rotate(a);g.scale(1,.55);g.fillStyle='rgba(10,8,2,.35)';g.beginPath();g.ellipse(.6,.9,2.3,1.2,0,0,6.283);g.fill();
      g.fillStyle=`hsl(${h},${S}%,${L}%)`;g.beginPath();g.moveTo(-2.4,0);g.quadraticCurveTo(0,-1.6,2.4,0);g.quadraticCurveTo(0,1.6,-2.4,0);g.fill();
      g.strokeStyle=`hsla(${h},${S}%,${L-12}%,.8)`;g.lineWidth=.35;g.beginPath();g.moveTo(-2.2,0);g.lineTo(2.2,0);g.stroke();g.restore()}
    STAMPS.leaf.push(c)}
  for(let v=0;v<6;v++){const c=mkq(56,24),g=c.getContext('2d');g.scale(SQ,SQ);let x=3,y=5+r()*14;g.lineJoin='round';
    const pts=[[x,y]];while(x<24){x+=2+r()*4;y+=(r()-.5)*4;y=Math.max(2,Math.min(10,y));pts.push([x,y])}
    for(const [w,col,o] of [[1.6,'rgba(255,236,200,.16)',.5],[1,'rgba(20,12,6,.6)',0]]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]+o));g.stroke()}
    for(let k=0;k<2;k++){const p=pts[1+(r()*(pts.length-2)|0)];g.strokeStyle='rgba(20,12,6,.5)';g.lineWidth=.6;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+2+r()*4,p[1]+(r()-.5)*5);g.stroke()}
    STAMPS.crack.push(c)}
  for(let v=0;v<4;v++){const c=mk(64,32),g=c.getContext('2d');for(let k=0;k<70;k++){const x=r()*64,y=r()*32,d=Math.abs(x-32)/32+Math.abs(y-16)/16;if(d>1)continue;
      g.fillStyle=r()<.6?`rgba(18,12,6,${.25+r()*.3})`:`rgba(255,240,205,${.12+r()*.18})`;g.fillRect(x,y,r()<.8?1:2,1)}STAMPS.grit.push(c)}
  /* upright blade clumps (screen-upright, so they are stamps rather than texture): a soft shadow, dark blades behind, lit blades in front */
  const clump=(cols,n,hmin,hmax,w)=>{const c=mkq(64,40),g=c.getContext('2d');g.scale(SQ,SQ);g.lineCap='round';
    const q=g.createRadialGradient(16,16,0,16,16,13);q.addColorStop(0,'rgba(10,18,4,.32)');q.addColorStop(1,'rgba(10,18,4,0)');g.fillStyle=q;g.save();g.translate(16,16);g.scale(1,.4);g.translate(-16,-16);g.fillRect(0,0,32,32);g.restore();
    for(let k=0;k<n;k++){const u=k/n,x=6+r()*20,y=15+r()*3,h=hmin+r()*(hmax-hmin),lean=(r()-.5)*5+(x-16)*.18;g.strokeStyle=cols[Math.min(cols.length-1,(u*cols.length+r()*.8)|0)];g.lineWidth=w*(.7+r()*.6);
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.3,y-h*.6,x+lean,y-h);g.stroke()}return c};
  /* b472 사냥터 바닥 명도: the grass is background, so its lit blade tips sit a step below the heroes and monsters (they were the brightest thing on
     the field). Same clumps, calmer tips; ?fieldtone=0 brings back the old colours */
  const FT=!/[?&]fieldtone=0/.test(location.search);
  for(let v=0;v<6;v++)STAMPS.blade.push(clump(v<3?['#1f3d14','#2f5a1e','#4a7c2c',FT?'#5f8a3c':'#6fa042',FT?'#7c9e50':'#9cc864']:['#24401a','#36602a','#557f35',FT?'#6c8f45':'#7ea84d',FT?'#8ea660':'#b5d47a'],14+(r()*8|0),4,10,.9));
  for(let v=0;v<4;v++)STAMPS.dblade.push(clump(['#5a4a22','#7a6530','#a08a48','#c8b46a','#e0d08c'],12+(r()*8|0),4,9,.8));
  /* b493 D (오크 벌판만): more dry clumps of different heights and spread, plus mirrored copies (the blades lean the other way) */
  if(FRD){for(let v=0;v<6;v++){const sp=v%3;STAMPS.dblade.push(clump(['#5a4a22','#7a6530','#a08a48','#c8b46a','#e0d08c'],(sp==0?6:sp==1?10:16)+(r()*6|0),sp==2?3:5,sp==0?11:sp==1?8:6,.8))}
    for(let v=0,n=STAMPS.dblade.length;v<n;v++){const a=STAMPS.dblade[v],c=mk(a.width,a.height),g=c.getContext('2d');c.q=a.q;g.translate(a.width,0);g.scale(-1,1);g.drawImage(a,0,0);STAMPS.dblade.push(c)}}
  /* snow stamps: straw-coloured grass and dark heather sticking out of a little snow mound; stones with a snow cap */
  STAMPS.stuft=[];STAMPS.speb=[];
  for(let v=0;v<(FRC?10:6);v++){const c=mkq(64,44),g=c.getContext('2d');g.scale(SQ,SQ);g.lineCap='round';const q=g.createRadialGradient(16,18,0,16,18,12);q.addColorStop(0,'rgba(90,115,160,.28)');q.addColorStop(1,'rgba(90,115,160,0)');
    g.save();g.translate(16,18);g.scale(1,.38);g.fillStyle=q;g.beginPath();g.arc(0,0,12,0,6.283);g.fill();g.restore();
    const cols=v<(FRC?7:4)?['#6a5a3a','#8a7448','#a8925c','#c8b27a','#ddd0a0']:['#3a3028','#4a3a2e','#5e4a3a','#6e5a48','#8a7a66'],n=9+(r()*8|0);
    for(let k=0;k<n;k++){const x=8+r()*16,y=17+r()*2,h=3+r()*(v<(FRC?7:4)?8:5),lean=(r()-.5)*4+(x-16)*.2;g.strokeStyle=cols[(r()*cols.length)|0];g.lineWidth=.55+r()*.4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.3,y-h*.6,x+lean,y-h);g.stroke()}
    if(!FRC){g.fillStyle='rgba(250,252,255,.96)';g.beginPath();g.ellipse(16,18.6,8.5,2.4,0,0,6.283);g.fill();g.fillStyle='rgba(200,214,236,.6)';g.beginPath();g.ellipse(17,19.6,7,1.2,0,0,6.283);g.fill()}
    else{/* b493 C: the drift around the roots is snow-coloured, of its own size and brightness, and fades into the snow (no flat white disc) */
      const rx=6.5+r()*4,ry=rx*(.26+r()*.08),L=76+r()*14,ox=16+(r()-.5)*2,q2=g.createRadialGradient(0,0,0,0,0,1);
      q2.addColorStop(0,`hsla(212,22%,${L}%,.95)`);q2.addColorStop(.6,`hsla(212,20%,${L-2}%,.7)`);q2.addColorStop(1,`hsla(212,18%,${L-6}%,0)`);
      g.save();g.translate(ox,18.7);g.scale(rx,ry);g.fillStyle=q2;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore();
      g.fillStyle=`hsla(214,26%,${L-22}%,.28)`;g.beginPath();g.ellipse(ox+1,19.4,rx*.7,ry*.45,0,0,6.283);g.fill()}
    STAMPS.stuft.push(c)}
  for(let v=0;v<6;v++){const c=mkq(44,30),g=c.getContext('2d');g.scale(SQ,SQ);const n=1+(r()*3|0);
    for(let k=0;k<n;k++){const x=7+r()*8,y=8+r()*3,rx=2+r()*(k?2:3.5),ry=rx*(.55+r()*.15),L=34+r()*16;g.fillStyle='rgba(30,40,60,.35)';g.beginPath();g.ellipse(x+.8,y+.9,rx*1.1,ry,0,0,6.283);g.fill();
      const q=g.createLinearGradient(x-rx,y-ry,x+rx,y+ry);q.addColorStop(0,`hsl(214,8%,${L+14}%)`);q.addColorStop(1,`hsl(216,10%,${L-10}%)`);g.fillStyle=q;g.beginPath();g.ellipse(x,y,rx,ry,r()*.6-.3,0,6.283);g.fill();
      g.fillStyle='rgba(250,252,255,.95)';g.beginPath();g.ellipse(x-rx*.15,y-ry*.45,rx*.75,ry*.45,0,0,6.283);g.fill()}
    STAMPS.speb.push(c)}
  return STAMPS}

function ground(g,E){const it=groundGen(g,E);let x;do x=it.next();while(!x.done);return x.value}
/* the same pass in steps: it yields after each block, so a chunk can be painted across several frames */
const PEA=1.0,PEB=.5;/* b474 path-edge warp: broad wander, fine fray (tiles) */
function* groundGen(g,E){
  const{T,N,HW,HH,OX,GTX,TY}=E;if(!GTX||!GTX.grass)return false;const T0=performance.now();let Tm=0,Tc=0;
  const DKW=FR.has('A')&&E.darkW||null,DES=FR.has('B')&&E.desert||null,CAMP=FR.has('G2')&&E.campW||null;
  const SL=+E.slice||0;/* b512: when painting ahead, the long per-pixel loops also pause once they pass this many ms, so one step never stalls a frame */
  const MOB=!!E.MOBILE,i0b=E.BI0|0,i1b=E.BI1==null?N:E.BI1,j0b=E.BJ0|0,j1b=E.BJ1==null?N:E.BJ1;
  /* tile type -> natural class (-1 = keep the tile's own art: water, paving, ruins, caves, piers) */
  const map=new Int8Array(32).fill(-1);map[TY.GR]=0;map[TY.DIRT]=3;map[TY.SAND]=4;map[TY.DRY]=5;map[TY.ASH]=6;map[TY.LAVA]=6;map[TY.DARK]=7;
  if(TY.SNOW!=null)map[TY.SNOW]=8;if(TY.FROST!=null)map[TY.FROST]=9;if(TY.ICE!=null)map[TY.ICE]=10;
  const PM=E.PIERM,NX=E.nx,IC=E.islCls,clsAt=(i,j)=>{if(i<0||j<0||i>=N||j>=N)return -1;const q=j*N+i;if(PM&&PM[q])return -1;if(NX){const c=NX(q);if(c>=0)return c}if(IC){const c=IC(q);if(c>=0)return c}return map[T[q]]};
  /* classes are worked out only around the area being painted: the world is far bigger than one chunk */
  const ci0c=Math.max(0,i0b-6),ci1c=Math.min(N,i1b+6),cj0c=Math.max(0,j0b-6),cj1c=Math.min(N,j1b+6),cw=ci1c-ci0c,clsB=new Int8Array(cw*(cj1c-cj0c));
  for(let j=cj0c;j<cj1c;j++)for(let i=ci0c;i<ci1c;i++){const q=j*N+i;let c=clsAt(i,j);
    /* keep tiles carry a proxy class, encoded as -(proxy+2): it is painted only where it frays onto natural tiles */
    if(c<0){const t=T[q];c=-((t==TY.WATER||PM&&PM[q])?12:t==TY.CAVE?13:11)-2}clsB[(j-cj0c)*cw+i-ci0c]=c}
  const cls={get:(q)=>{const j=(q/N)|0,i=q-j*N;return i<ci0c||j<cj0c||i>=ci1c||j>=cj1c?-13:clsB[(j-cj0c)*cw+i-ci0c]}};
  /* b474 path edges: E.pathEdge(i,j) gives 0..1 per tile (1 = a dirt path or paving meets grass here, away from any water).
     It is read smoothly between tile centres and adds a finer, stronger warp there, so path and plaza borders wander
     like worn ground instead of following the tile staircase. Where it is 0 (and with no E.pathEdge) nothing changes. */
  let pfB=null;if(E.pathEdge){pfB=new Float32Array(cw*(cj1c-cj0c));let anyP=false;for(let j=cj0c;j<cj1c;j++)for(let i=ci0c;i<ci1c;i++){const f=E.pathEdge(i,j);if(f>0){pfB[(j-cj0c)*cw+i-ci0c]=f;anyP=true}}if(!anyP)pfB=null}
  const pfT=(i,j)=>i<ci0c||j<cj0c||i>=ci1c||j>=cj1c?0:pfB[(j-cj0c)*cw+i-ci0c];
  const pfAt=(u,v)=>{const x=u-.5,y=v-.5,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;return pfT(i,j)*(1-fx)*(1-fy)+pfT(i+1,j)*fx*(1-fy)+pfT(i,j+1)*(1-fx)*fy+pfT(i+1,j+1)*fx*fy};
  const CW=g.canvas.width,CHh=g.canvas.height;
  const C=k=>(k>=0?k:-1);
  const HARD=!!(window.CLARITY&&CLARITY.hard);/* the crisp look: where two grounds meet, the fade is about a third narrower */const R=E.maskRes||(MOB?HARD?6:5:8),CH=E.chunk||20,PAD=1;const M0=g.getTransform();
  const tex=[];for(let k=0;k<NC;k++)tex[k]=null;
  const pat=(x,k)=>{const cv=E.cl||window.CLARITY&&CLARITY.hard?CLARITY.tex(texOf(k,GTX),CL[k].tl*HW*1.414*M0.a,E.cl):texOf(k,GTX),kk=CL[k].tl/cv.width,p=x.createPattern(cv,'repeat');p.setTransform(new DOMMatrix([HW*kk,HH*kk,-HW*kk,HH*kk,OX,0]));return p};
  const scratch=mk(8,8),sx=scratch.getContext('2d');
  const wv=new Float32Array(NC+1);
  const V=R8?latticeNoise():vn,FB=(x,y,s)=>V(x,y,s)*.57+V(x*2.03,y*2.03,s+7)*.29+V(x*4.1,y*4.1,s+13)*.14;
  /* classes this pixel touched, as bits (NC+1 must stay within 31: there are 22 classes now) */
  let wvM=0,ownP=false;if(NC>30)throw new Error('fieldfx: too many ground classes for the bit set');
  const add=(i,j,w)=>{if(w<=0)return;i=i<0?0:i>=N?N-1:i;j=j<0?0:j>=N?N-1:j;const c=cls.get(j*N+i),k=c>=0?c:c==-1||!ownP?NC:-c-2;wv[k]+=w;wvM|=1<<k};
  for(let cj0=j0b;cj0<j1b;cj0+=CH)for(let ci0=i0b;ci0<i1b;ci0+=CH){const ci1=Math.min(i1b,ci0+CH),cj1=Math.min(j1b,cj0+CH);
    /* skip chunks with no natural ground */
    let any=false;for(let j=cj0;j<cj1&&!any;j++)for(let i=ci0;i<ci1;i++)if(cls.get(j*N+i)>=0){any=true;break}
    if(!any)continue;
    {/* blocks that land outside this canvas are not painted at all */const bx=(ci0-cj1)*HW+OX,by=(ci0+cj0)*HH,bw=(ci1-ci0+cj1-cj0)*HW,bh=(ci1-ci0+cj1-cj0)*HH,x0=M0.a*bx+M0.c*by+M0.e,y0=M0.b*bx+M0.d*by+M0.f;
      if(x0>CW+4||y0>CHh+4||x0+bw*M0.a<-4||y0+bh*M0.d<-4)continue}
    const t1=performance.now();
    const u0=ci0-PAD,v0=cj0-PAD,mw=(ci1-ci0+2*PAD)*R,mh=(cj1-cj0+2*PAD)*R,n=mw*mh;
    const A=[];const used=new Uint8Array(NC);const al=[];for(let k=0;k<NC;k++)al[k]=null;
    const keepW=new Float32Array(n);
    let tq=t1;for(let my=0;my<mh;my++){if(SL&&my&&performance.now()-tq>SL){Tm+=performance.now()-tq;yield 0;tq=performance.now()}const v=v0+(my+.5)/R;for(let mx=0;mx<mw;mx++){const u=u0+(mx+.5)/R,p=my*mw+mx;
      /* domain-warped bilinear blend between the four nearest tile centres, then sharpened: ragged organic borders */
      let wu=u+(FB(u*.33,v*.33,11)-.5)*1.25+(V(u*1.9,v*1.9,23)-.5)*.5,wvv=v+(FB(u*.33,v*.33,12)-.5)*1.25+(V(u*1.9,v*1.9,24)-.5)*.5;
      let pf=0;if(pfB){const f=pf=pfAt(u,v);if(f>0){wu+=((V(u*.8,v*.8,71)-.5)*PEA+(V(u*2.3,v*2.3,73)-.5)*PEB)*f;wvv+=((V(u*.8,v*.8,72)-.5)*PEA+(V(u*2.3,v*2.3,74)-.5)*PEB)*f}}
      const oi=Math.floor(u),oj=Math.floor(v),oc=(oi<0||oj<0||oi>=N||oj>=N)?-1:cls.get(oj*N+oi),own=oc>=0;/* real tile under this pixel natural? */
      const pu=wu-.5,pv=wvv-.5,ti=Math.floor(pu),tj=Math.floor(pv),fx=pu-ti,fy=pv-tj;ownP=own;
      add(ti,tj,(1-fx)*(1-fy));add(ti+1,tj,fx*(1-fy));add(ti,tj+1,(1-fx)*fy);add(ti+1,tj+1,fx*fy);
      /* b389 speed: only the few classes this pixel touched are visited (wvM holds them as bits, lowest first), never all twenty;
         every other entry is zero, so the sums, the order and the stored values are exactly what the full loops gave */
      const dkw=DKW&&(wvM&128)?DKW(u,v):0;
      const soft=(dkw>0&&(wvM&~(128|1<<NC)))||(DES&&(wvM&16)&&(wvM&39)&&DES(u,v));
      let s=0;for(let b=wvM;b;b&=b-1){const k=31-Math.clz32(b&-b),w=wv[k];if(w>0){let w4=soft?(DES&&(wvM&16)?w*Math.sqrt(w):w*w*Math.sqrt(w)):HARD?w*w*w*w*w*w:w*w*w*w;if(pf>0)w4+=(w4*w4-w4)*pf;/* b474: a crisper edge on paths */wv[k]=w4;s+=w4}}
      for(let b=wvM;b;b&=b-1){const k=31-Math.clz32(b&-b);wv[k]/=s}
      if(wv[0]>0){/* grass splits into lush grass, darker forest floor and worn bare earth */
        const f=sst(.5,.64,FB(u/8,v/8,31)),w=sst(.64,.72,FB(u/5.5,v/5.5,47))*(1-f)*.95,g0=wv[0];wv[1]+=g0*f;wv[2]+=g0*w;wv[0]=g0*(1-f-w);wvM|=6}
      if(dkw>0&&wv[7]>0){wv[21]+=wv[7]*dkw;wv[7]*=1-dkw;wvM|=1<<21}
      if(CAMP&&(wv[0]>0||wv[1]>0)){const cw2=CAMP(u,v);if(cw2>0){wv[19]+=wv[0]*cw2;wv[20]+=wv[1]*cw2;wv[0]*=1-cw2;wv[1]*=1-cw2;wvM|=1<<19|1<<20}}
      if(wv[3]>0){/* paths get grass growing back along their middle in places */
        const gg=sst(.7,.8,V(u/3,v/3,59))*.6,d0=wv[3];wv[0]+=d0*gg;wv[3]=d0*(1-gg);wvM|=1}
      keepW[p]=wv[NC];let cum=0;
      for(let b=wvM&~(1<<NC);b;b&=b-1){const k=31-Math.clz32(b&-b),w=wv[k];if(w<=.004)continue;cum+=w;if(!al[k]){al[k]=new Uint8ClampedArray(n);used[k]=1}al[k][p]=w/cum*255+.5}
      for(let b=wvM;b;b&=b-1)wv[31-Math.clz32(b&-b)]=0;wvM=0}}
    Tm+=performance.now()-tq;yield 0;const t2=performance.now();
    /* draw each class through its mask, in the order used for the running alphas */
    const bx=(ci0-cj1)*HW+OX,by=(ci0+cj0)*HH,bw=(ci1-ci0+cj1-cj0)*HW,bh=(ci1-ci0+cj1-cj0)*HH;
    const dx0=Math.floor(M0.a*bx+M0.c*by+M0.e)-2,dy0=Math.floor(M0.b*bx+M0.d*by+M0.f)-2,dw=Math.ceil(bw*M0.a)+5,dh=Math.ceil(bh*M0.d)+5;
    if(scratch.width<dw||scratch.height<dh){scratch.width=Math.max(scratch.width,dw);scratch.height=Math.max(scratch.height,dh)}
    const mc=mk(mw,mh),mx2=mc.getContext('2d'),im=mx2.createImageData(mw,mh);
    const L=.6;/* clip grown by a hair so neighbouring chunks overlap instead of leaving a seam */
    const clip=x=>{x.beginPath();x.moveTo((ci0-cj0)*HW+OX,(ci0+cj0)*HH-L);x.lineTo((ci1-cj0)*HW+OX+L*2,(ci1+cj0)*HH);x.lineTo((ci1-cj1)*HW+OX,(ci1+cj1)*HH+L);x.lineTo((ci0-cj1)*HW+OX-L*2,(ci0+cj1)*HH);x.closePath()};
    /* layer canvas: every natural class composited in turn (running alphas), then cut by the coverage (1 - keep) mask,
       so the chunk is laid on the ground in ONE draw and overlapping chunk edges hold identical pixels: no seams */
    const lay=mk(dw,dh),lx=lay.getContext('2d');lx.setTransform(M0.a,M0.b,M0.c,M0.d,M0.e-dx0,M0.f-dy0);
    const putMask=a=>{const d=im.data;for(let p=0,o=3;p<n;p++,o+=4){d[o-3]=d[o-2]=d[o-1]=255;d[o]=a[p]}mx2.putImageData(im,0,0)};
    const isoM=x=>{x.transform(HW/R,HH/R,-HW/R,HH/R,(u0-v0)*HW+OX,(u0+v0)*HH);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(mc,0,0)};
    let firstK=true;
    let tc=t2;for(let k=0;k<NC;k++){if(!used[k])continue;if(SL&&!firstK){Tc+=performance.now()-tc;yield lay;tc=performance.now()}/* b549: a layer at a time; handing over the canvas lets the caller have it painted now, or every layer lands in the last share */putMask(al[k]);
      sx.setTransform(1,0,0,1,0,0);sx.globalCompositeOperation='source-over';sx.clearRect(0,0,dw,dh);
      sx.setTransform(M0.a,M0.b,M0.c,M0.d,M0.e-dx0,M0.f-dy0);sx.fillStyle=pat(sx,k);sx.fillRect(bx-4,by-4,bw+8,bh+8);
      if(!firstK){sx.save();sx.globalCompositeOperation='destination-in';isoM(sx);sx.restore()}firstK=false;
      lx.save();lx.setTransform(1,0,0,1,0,0);lx.drawImage(scratch,0,0,dw,dh,0,0,dw,dh);lx.restore()}
    if(SL){Tc+=performance.now()-tc;yield lay;tc=performance.now()}
    {const cov=new Uint8ClampedArray(n);for(let p=0;p<n;p++)cov[p]=(1-keepW[p])*255+.5;putMask(cov);lx.save();lx.globalCompositeOperation='destination-in';isoM(lx);lx.restore()}
    if(SL){Tc+=performance.now()-tc;yield lay;tc=performance.now()}
    g.save();g.setTransform(M0.a,M0.b,M0.c,M0.d,M0.e,M0.f);clip(g);g.clip();g.setTransform(1,0,0,1,0,0);g.drawImage(lay,dx0,dy0);g.restore();lay.width=lay.height=0;Tc+=performance.now()-tc;yield 0;
  }
  /* scattered ground litter, placed by world hash so chunked rebuilds match */
  const S=stamps(),BL=newBlades()||S,O=E.O,ORP=E.orcPlain||null;g.save();let tl=performance.now();
  for(let j=j0b;j<j1b;j++){if(SL&&performance.now()-tl>SL){yield 0;tl=performance.now()}for(let i=i0b;i<i1b;i++){const c=cls.get(j*N+i);if(c<0||c>=8&&!(E.snowLitter&&(c==8||c==9||c==14)))continue;if(O&&O[j*N+i]&&O[j*N+i]!=5&&O[j*N+i]!=6)continue;
    const X=(i-j)*HW+OX,Y=(i+j)*HH+HH,h=H32(i,j,5),h2=H32(i,j,6),h3=H32(i,j,7);
    const at=(s,k,sc)=>{const u=(H32(i,j,30+k)-.5)*1.3,v=(H32(i,j,40+k)-.5)*1.3,px=X+(u-v)*HW*.5,py=Y+(u+v)*HH*.5,w=s.width/(s.q||2)*sc,hh=s.height/(s.q||2)*sc;g.drawImage(s,px-w/2,py-hh/2,w,hh)};
    const f=c==0?fbm(i/8,j/8,31):0;
    if(c==6){if(h<.35)at(S.peb[(h2*10|0)],0,.9);if(h3<.4)at(S.crack[(h*6|0)],1,1)}
    else if(c==7){if(h<.3)at(S.peb[(h2*10|0)],0,.8);if(h3<.18)at(S.twig[(h*6|0)],1,1)}
    else if(c==5){if(h<.3)at(S.crack[(h2*6|0)],0,.9);if(h3<.12)at(S.peb[(h*10|0)],1,.7)}
    else if(c==4){if(h<.12)at(S.peb[(h2*10|0)],0,.6)}
    else if(c>=8){/* snowfields: frozen grass and heather poking through, half-buried stones, a fallen twig (all tied to a slow noise so they gather in patches) */
      const f2=fbm(i/7,j/7,83);if(c==14){if(h<.4)at(S.speb[(h2*S.speb.length|0)],0,.9+h3*.4)}else{if(f2>.55&&h<.5)at(S.stuft[(h2*S.stuft.length|0)],0,.8+h3*.5);else if(h<.05)at(S.stuft[(h2*S.stuft.length|0)],0,.7);
        if(h3<.06)at(S.speb[(h*S.speb.length|0)],1,.8);if(f2>.62&&h3>.93)at(S.twig[(h*6|0)],2,.9)}continue}
    else if(c==3){if(h<.45)at(S.peb[(h2*10|0)],0,.8);if(h3<.15)at(S.twig[(h*6|0)],1,.9)}
    else if(c==0){if(f>.5){if(h<.55)at(S.leaf[(h2*6|0)],0,1);if(h3<.25)at(S.twig[(h*6|0)],1,1)}else{if(h<.07)at(S.peb[(h2*10|0)],0,.8);if(h3<.05)at(S.twig[(h*6|0)],1,.9)}}
    if(c==0||c==1){const nb=c==1?1:2;for(let b=0;b<nb;b++){const hb=H32(i,j,60+b);if(hb<(FTN&&b?.45:.75))at(BL.blade[(H32(i,j,70+b)*6|0)],3+b,.75+hb*.4)}}
    else if(c==5){if(!(FRD&&ORP&&ORP(i,j))){for(let b=0;b<2;b++){const hb=H32(i,j,60+b);if(hb<.7)at(BL.dblade[(H32(i,j,70+b)*4|0)],3+b,.75+hb*.4)}}
      else{/* b493 D: how many clumps a tile gets follows a slow noise (bare patches and thicker ones), each its own size */const dn=fbm(i/6,j/6,91),nb=dn<.38?0:dn<.5?1:dn<.62?2:3;
        for(let b=0;b<nb;b++){const hb=H32(i,j,60+b);if(hb<.8)at(BL.dblade[(H32(i,j,70+b)*BL.dblade.length|0)],3+b,.55+H32(i,j,80+b)*.75)}}}
    if(!MOB&&h2<.55)at(S.grit[(h3*4|0)],2,.6+h*.5)}}
  g.restore();FIELDFX.last={mask:Tm|0,comp:Tc|0,total:(performance.now()-T0)|0};
  return true}

/* ---------------- lava pools ---------------- */
let LV=null;
function lavaTex(){/* 128px tileable molten surface: bright channels between darker cooling plates */
  const S=128,c=mk(S,S),x=c.getContext('2d'),im=x.createImageData(S,S),d=im.data;
  const tn=(u,v,f,s)=>{/* tileable value noise */const xi=Math.floor(u),yi=Math.floor(v),fx=u-xi,fy=v-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),m=a=>((a%f)+f)%f;
    const a=H32(m(xi),m(yi),s),b=H32(m(xi+1),m(yi),s),cc=H32(m(xi),m(yi+1),s),dd=H32(m(xi+1),m(yi+1),s);return a+(b-a)*sx+(cc-a)*sy+(a-b-cc+dd)*sx*sy};
  for(let y=0;y<S;y++)for(let X=0;X<S;X++){const u=X/S,v=y/S;let n=tn(u*4,v*4,4,3)*.5+tn(u*8,v*8,8,5)*.3+tn(u*16,v*16,16,9)*.2;
    const ridge=1-Math.abs(n-.5)*2;/* bright where noise crosses the middle: molten veins */const t=Math.pow(ridge,3);
    const r=96+t*150,gg=14+t*150+Math.pow(t,4)*70,b=4+Math.pow(t,6)*110,o=(y*S+X)*4;d[o]=r;d[o+1]=Math.min(255,gg);d[o+2]=b;d[o+3]=255}
  x.putImageData(im,0,0);return c}
/* B-055: painted rim (art/field fcliff·frock): the outline wanders off the tile grid, cooled basalt plates ring the melt and small painted stones sit on the edge.
   Same tiles, same collision. Used once the art is in; ?fireart=0 keeps the old rim */
const lavaArt=()=>window.FIREART&&window.FIELDART&&FIELDART.n('fcliff')==2&&FIELDART.n('frock')?FIELDART.cells:null;
function lavaRimArt(A,OB,SS,toIso,mkA,fld,mw,mh,R,u0,v0,HW,HH){const cv=toIso(mkA(f=>[14,8,7,sst(.02,.2,f)*165])),x=cv.getContext('2d');
  /* plates: the painted ledge texture inside the crust band, over a dark outline */
  const band=(a,b,c)=>toIso(mkA(f=>[c,c*.75,c*.7,sst(a,b,f)*255]));
  x.setTransform(1,0,0,1,0,0);x.drawImage(band(.1,.125,16),0,0);
  const m=band(.135,.16,255),g=m.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';const pt=g.createPattern(A.fcliff[1].c,'repeat');pt.setTransform(new DOMMatrix([SS*.5,SS*.12,-SS*.35,SS*.5,0,0]));g.fillStyle=pt;g.fillRect(0,0,m.width,m.height);
  g.globalCompositeOperation='source-atop';g.fillStyle='rgba(24,14,13,.55)';g.fillRect(0,0,m.width,m.height);x.drawImage(m,0,0);
  /* the crust breaks off dark right at the melt */
  x.drawImage(band(.36,.42,24),0,0);
  /* stones along the edge, back to front */
  const st=[];for(let n=0;n<mw*mh*.12;n++){const a=(H32(n,3,5)*mw)|0,b=(H32(n,7,9)*mh)|0,f=fld[b*mw+a];if(f<.15||f>.36)continue;const u=u0+(a+.5)/R,v=v0+(b+.5)/R,X=(u-v)*HW-OB.ox,Y=(u+v)*HH-OB.oy,k=.2+H32(n,1,11)**2*.36;
    if(st.some(q=>Math.hypot(q[0]-X,(q[1]-Y)*1.6)<17*(k+q[2])))continue;st.push([X,Y,k,(H32(n,2,13)*4)|0])}
  st.sort((a,b)=>a[1]-b[1]);x.setTransform(SS,0,0,SS,0,0);x.imageSmoothingQuality='high';for(const[X,Y,k,t]of st){const c=A.frock[t];x.fillStyle='rgba(8,4,3,.45)';x.beginPath();x.ellipse(X+1,Y+1,c.w*k*.55,c.w*k*.24,0,0,6.283);x.fill();x.drawImage(c.c,X-c.fx*k,Y-c.fy*k,c.w*k,c.h*k)}
  return cv}
function lavaBuild(comp,E){const ART=lavaArt();const SSq=E.MOBILE?1:1.5;const{N,HW,HH}=E;
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of comp){const i=q%N,j=(q/N)|0;a0=Math.min(a0,i);a1=Math.max(a1,i);b0=Math.min(b0,j);b1=Math.max(b1,j)}
    const pad=1.3,u0=a0-pad,v0=b0-pad,tw=a1-a0+1+2*pad,th=b1-b0+1+2*pad,SS=SSq;/* sprite supersampling */
    /* signed field in tile space: distance to the pool's blobby outline */
    const R=E.MOBILE?18:24,mw=Math.ceil(tw*R),mh=Math.ceil(th*R),fld=new Float32Array(mw*mh),cs=comp.map(q=>[q%N+.5,((q/N)|0)+.5]),cset=new Set(comp);
    /* only the 3x3 tiles round a sample can reach it (the falloff is gone by 1.5 tiles) */
    for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){let u=u0+(x+.5)/R,v=v0+(y+.5)/R;if(ART){const wu=(fbm(u*.8,v*.8,177)-.5)*.75+(fbm(u*2.6,v*2.6,179)-.5)*.3,wv=(fbm(u*.8,v*.8,181)-.5)*.75+(fbm(u*2.6,v*2.6,183)-.5)*.3;u+=wu;v+=wv}const fi=Math.floor(u),fj=Math.floor(v);let s=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ti=fi+di,tj=fj+dj;if(ti<0||tj<0||ti>=N||tj>=N||!cset.has(tj*N+ti))continue;const cx=ti+.5,cy=tj+.5,dd=(u-cx)*(u-cx)+(v-cy)*(v-cy);s+=Math.exp(-dd/.3)}
      const nz=(fbm(u*2.2,v*2.2,77)-.5)*.5;let f=s*(1+nz);
      if(ART){/* the picture follows the blocked tiles: the melt wanders freely inside them and at most 0.08 tile past them (the hero stops 0.2 short), cooled rock covers the rest. sd: distance to the edge of the blocked tiles */
        const u1=u0+(x+.5)/R,v1=v0+(y+.5)/R,i1=Math.floor(u1),j1=Math.floor(v1),inn=cset.has(j1*N+i1);let sd=9;
        for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ti=i1+di,tj=j1+dj;if(cset.has(tj*N+ti)==inn)continue;sd=Math.min(sd,Math.hypot(Math.max(ti-u1,0,u1-ti-1),Math.max(tj-v1,0,v1-tj-1)))}
        f-=.08;if(inn)f=Math.max(f,.2+Math.min(.45,sd*.75));else f=Math.max(0,Math.min(f,.45-(sd-.08)*1.6))}
      fld[y*mw+x]=f}
    /* iso sprite bounds (world px) */
    const box=pd=>{const a=a0-pd,b=b0-pd,w=a1-a0+1+2*pd,h=b1-b0+1+2*pd;return{ox:(a-(b+h))*HW,oy:(a+b)*HH,W:(w+h)*HW,H:(w+h)*HH}};
    const OB=box(pad),IB=box(.45);/* outer box: crust and scorch; inner box: just the melt, so the per-frame work stays small */
    const ox=OB.ox,oy=OB.oy,W=OB.W,Hh=OB.H;
    const toIso=(c,B,SS=SSq)=>{/* draw a tile-space canvas through the iso transform into an iso sprite */B=B||OB;const cv=mk(B.W*SS,B.H*SS),x=cv.getContext('2d');x.setTransform(SS*HW/R,SS*HH/R,-SS*HW/R,SS*HH/R,(-B.ox+(u0-v0)*HW)*SS,(-B.oy+(u0+v0)*HH)*SS);x.imageSmoothingQuality='high';x.drawImage(c,0,0);return cv};
    const mkA=(fn)=>{const c=mk(mw,mh),x=c.getContext('2d'),im=x.createImageData(mw,mh),d=im.data;for(let p=0;p<mw*mh;p++){const[r,g,b,a]=fn(fld[p],p%mw,(p/mw)|0);d[p*4]=r;d[p*4+1]=g;d[p*4+2]=b;d[p*4+3]=a}x.putImageData(im,0,0);return c};
    const TH=.45;/* molten edge */
    const molten=toIso(mkA(f=>[255,255,255,sst(TH,TH+.08,f)*255]),IB);
    /* crust rim and scorched halo: dark basalt crust just outside the melt, glowing seams, then soot fading into the ground */
    const rim=ART?lavaRimArt(ART,OB,2,c=>toIso(c,OB,2),mkA,fld,mw,mh,R,u0,v0,HW,HH):toIso(mkA((f,x,y)=>{const u=u0+(x+.5)/R,v=v0+(y+.5)/R,crust=sst(.12,.24,f)*(1-sst(TH+.02,TH+.1,f)),halo=sst(.015,.14,f);
      const n=fbm(u*6,v*6,91),seam=crust>.3&&Math.abs(n-.5)<.03?1:0,hot=sst(TH-.14,TH,f),top=(y/mh<.5?1:.6);
      if(seam)return[255,120+hot*80,30,255*crust];
      if(crust>.02){const l=(16+n*40)*top,sp=H32(x,y,9)<.06?16:0;return[l*1.15+hot*hot*70+sp,l*.92+sp,l*.88+sp,255*Math.min(1,crust*1.4+halo*.5)]}
      return[20,12,9,halo*150]}));
    /* top-lit lip of the crust: a thin bright edge on the upper side of the melt */
    const lip=toIso(mkA(f=>{const e=sst(TH-.06,TH,f)*(1-sst(TH,TH+.07,f));return[255,200,120,e*200]}),IB);
    const area=comp.length,cxw=(cs.reduce((a,c)=>a+c[0],0)/cs.length),cyw=(cs.reduce((a,c)=>a+c[1],0)/cs.length);
    return {art:!!ART,drawn:0,ox,oy,W,H:Hh,ix:IB.ox,iy:IB.oy,iW:IB.W,iH:IB.H,SS,molten,rim,lip,area,ci:cxw,cj:cyw,cs,ph:H32(a0,b0,3)*6.28,sc:mk(IB.W*SS,IB.H*SS),bub:[]}}
function lavaInit(E){const T0=performance.now();const SSq=E.MOBILE?1:1.5;const{LAVAL,N,HW,HH}=E;LV={pools:[],tex:lavaTex(),emb:[],sig:LAVAL.length+':'+(LAVAL[0]||0)};
  const set=new Set(LAVAL),seen=new Set();
  for(const q0 of LAVAL){if(seen.has(q0))continue;const comp=[],st=[q0];seen.add(q0);
    while(st.length){const q=st.pop();comp.push(q);const i=q%N,j=(q/N)|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(x<0||y<0||x>=N||y>=N)continue;const k=y*N+x;if(set.has(k)&&!seen.has(k)){seen.add(k);st.push(k)}}}
    /* b382: pools are only outlined here; each one's sprites are made the first time it comes near the screen (one per frame), so a map with many pools never stalls at start */
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of comp){const i=q%N,j=(q/N)|0;a0=Math.min(a0,i);a1=Math.max(a1,i);b0=Math.min(b0,j);b1=Math.max(b1,j)}
    const pd=1.3,a=a0-pd,b=b0-pd,w=a1-a0+1+2*pd,h=b1-b0+1+2*pd;LV.pools.push({lazy:1,comp,ox:(a-(b+h))*HW,oy:(a+b)*HH,W:(w+h)*HW,H:(w+h)*HH})}
  LV.ms=performance.now()-T0;return LV}
/* b532 B-067 phones: three pools on one screen (화염의 섬 알 둥지) held the phone at 30-39 fps, whatever the screen resolution. Re-rendering a melt filled it
   twice with a slanted repeating pattern. Both layers only slide, and the slanted pattern repeats every (256*.9 k) x (256*.45 k) px, so each layer is laid out
   once on a sheet of whole repeats and the melt just copies the right window of it: same picture, same drift. A melt too big for the sheet uses the pattern.
   ?lavaold=1 = the old way, for a comparison */
const LOLD=/[?&]lavaold=1\b/.test(location.search);
function lavaSheet(k,n){const c=mk(230.4*k*n,115.2*k*n),x=c.getContext('2d'),p=x.createPattern(LV.tex,'repeat');p.setTransform(new DOMMatrix([.9*k,.45*k,-.9*k,.45*k,0,0]));x.fillStyle=p;x.fillRect(0,0,c.width,c.height);return{c,pw:230.4*k,ph:115.2*k}}
function lavaLayer(x,S,ox,oy,w,h){const sx=((-ox%S.pw)+S.pw)%S.pw,sy=((-oy%S.ph)+S.ph)%S.ph;if(sx+w>S.c.width||sy+h>S.c.height)return false;x.drawImage(S.c,sx,sy,w,h,0,0,w,h);return true}
function lava(ctx,E){const{LAVAL,iso,W,H,time,dt}=E;if(!LAVAL||!LAVAL.length)return false;
  if(!LV||LV.sig!=LAVAL.length+':'+(LAVAL[0]||0))lavaInit(E);
  const lq=E.LQ|0,R=E.R||Math.random,lights=E.lights;LV.fc=(LV.fc||0)+1;
  /* b382: on phones and in the lighter modes the molten surface is re-rendered every third frame per pool (staggered), the cached melt is drawn in between: the flow is slow, so it looks the same at a fraction of the cost */
  const thr=E.MOBILE||lq>=1,sheet=E.MOBILE&&!LOLD;let pi=0,redone=0;
  if(sheet&&!LV.s1){LV.s1=lavaSheet(1,5);LV.s2=lavaSheet(2/3,5)}
  ctx.save();
  let built=0;
  for(const p of LV.pools){pi++;const[X0,Y0]=iso(0,0),x=X0+p.ox,y=Y0+p.oy;
    if(!p.lazy&&!p.art&&!built&&lavaArt())p.lazy=1;
    if(p.lazy){const M=260;if(x>W+M||y>H+M||x+p.W<-M||y+p.H<-M||built)continue;Object.assign(p,lavaBuild(p.comp,E));p.lazy=0;built=1}
    if(x>W||y>H||x+p.W<0||y+p.H<0)continue;const xi=X0+p.ix,yi=Y0+p.iy;
    const s=p.sc,sx=s.getContext('2d'),SW=s.width,SH=s.height,SS=p.SS,t=time,pulse=.5+.5*Math.sin(t*1.7+p.ph);
    /* molten surface: two flowing layers of the lava texture, crossing slowly, so the veins crawl and merge */
    /* b532: with the sheets a melt is redone 20 times a second (what every third frame was at 60 fps), at most one pool a frame */
    if(!thr||!p.drawn||(sheet?!redone&&(t-p.at>=.049||t<p.at):(LV.fc+pi)%3==0)){p.drawn=1;p.at=t;redone=1;
    sx.globalCompositeOperation='source-over';sx.clearRect(0,0,SW,SH);
    if(!sheet||SS!=1||!lavaLayer(sx,LV.s1,t*7%256,t*3%128,SW,SH)){const pt=sx.createPattern(LV.tex,'repeat');pt.setTransform(new DOMMatrix([SS*.9,SS*.45,-SS*.9,SS*.45,(t*7%256)*SS,(t*3%128)*SS]));sx.fillStyle=pt;sx.fillRect(0,0,SW,SH)}
    sx.globalCompositeOperation='screen';sx.globalAlpha=.45;if(!sheet||SS!=1||!lavaLayer(sx,LV.s2,-t*5%256,t*4%128,SW,SH)){const p2=sx.createPattern(LV.tex,'repeat');p2.setTransform(new DOMMatrix([SS*.6,SS*.3,-SS*.6,SS*.3,(-t*5%256)*SS,(t*4%128)*SS]));sx.fillStyle=p2;sx.fillRect(0,0,SW,SH)}sx.globalAlpha=1;
    /* hot core: brighter towards the middle of each tile of melt, breathing */
    if(!LV.core){const c=mk(64,32),x=c.getContext('2d'),q=x.createRadialGradient(32,16,0,32,16,32);q.addColorStop(0,'rgba(255,200,90,1)');q.addColorStop(1,'rgba(255,120,30,0)');x.setTransform(1,0,0,.5,0,8);x.fillStyle=q;x.fillRect(0,0,64,64);LV.core=c}
    sx.globalAlpha=.16+.14*pulse;for(const[ci,cj]of p.cs){const cx=((ci-cj)*HWv(E)-p.ix)*SS,cy=((ci+cj)*HHv(E)-p.iy)*SS,r=HWv(E)*.7*SS;sx.drawImage(LV.core,cx-r,cy-r/2,r*2,r)}sx.globalAlpha=1;
    /* bubbles: dark ring that swells and pops */
    if(lq<2&&R()<dt*.9*p.cs.length){const c=p.cs[(R()*p.cs.length)|0],u=c[0]+(R()-.5)*.5,v=c[1]+(R()-.5)*.5;p.bub.push({x:((u-v)*HWv(E)-p.ix)*SS,y:((u+v)*HHv(E)-p.iy)*SS,t:0,l:.7+R()*.6,r:(2+R()*3)*SS})}
    sx.globalCompositeOperation='source-over';for(let k=p.bub.length-1;k>=0;k--){const b=p.bub[k];b.t+=dt;const u=b.t/b.l;if(u>=1){p.bub.splice(k,1);continue}const rr=b.r*(.4+u*.8);
      sx.strokeStyle=`rgba(60,10,0,${.7*(1-u)})`;sx.lineWidth=1.4*SS;sx.beginPath();sx.ellipse(b.x,b.y,rr,rr*.55,0,0,6.283);sx.stroke();sx.fillStyle=`rgba(255,240,170,${.5*(1-u)})`;sx.beginPath();sx.ellipse(b.x-rr*.2,b.y-rr*.2,rr*.35,rr*.2,0,0,6.283);sx.fill()}
    sx.globalCompositeOperation='destination-in';sx.drawImage(p.molten,0,0)}
    /* scorched ground and crust under, melt over it, lit lip on top */
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(p.rim,x,y,p.W,p.H);
    ctx.drawImage(s,xi,yi,p.iW,p.iH);
    ctx.globalAlpha=.18+.18*pulse;ctx.globalCompositeOperation='lighter';ctx.drawImage(p.lip,xi,yi,p.iW,p.iH);
    /* heat shimmer: the melt drawn again, faint and wavering upward, plus a warm glow over the pool */
    if(lq<2){ctx.globalAlpha=.16;const wob=Math.sin(t*6+p.ph)*1.2;ctx.drawImage(s,xi+wob,yi-2-Math.abs(wob),p.iW,p.iH)}
    ctx.globalAlpha=1;const[CX,CY]=iso(p.ci,p.cj),gr=HWv(E)*(1.1+Math.sqrt(p.area)*.6);
    const q=ctx.createRadialGradient(CX,CY,0,CX,CY,gr);q.addColorStop(0,`rgba(255,140,40,${(.22+.14*pulse)*(p.art?.5:1)})`);q.addColorStop(.5,`rgba(255,90,20,${(.08+.05*pulse)*(p.art?.5:1)})`);q.addColorStop(1,'rgba(255,60,0,0)');
    ctx.fillStyle=q;ctx.save();ctx.translate(CX,CY);ctx.scale(1,.55);ctx.translate(-CX,-CY);ctx.fillRect(CX-gr,CY-gr,gr*2,gr*2);ctx.restore();
    if(lq<2){/* heat haze columns: very faint warm bands rising and swaying */for(let k=0;k<3;k++){const u=((t*.35+k/3+p.ph)%1),hx=CX+Math.sin(t*1.3+k*2+p.ph)*8,hy=CY-u*46,a=Math.sin(u*Math.PI)*.07;
        const hq=ctx.createRadialGradient(hx,hy,0,hx,hy,18);hq.addColorStop(0,`rgba(255,200,150,${a})`);hq.addColorStop(1,'rgba(255,200,150,0)');ctx.fillStyle=hq;ctx.fillRect(hx-18,hy-18,36,36)}}
    if(lights)lights.push([CX,CY,70+30*Math.sqrt(p.area),'255,110,40',.18+.12*pulse]);
    /* embers */
    const rate=(lq?1.2:2.6)*Math.sqrt(p.area);if(R()<dt*rate){const c=p.cs[(R()*p.cs.length)|0],[ex,ey]=iso(c[0]+(R()-.5)*.6,c[1]+(R()-.5)*.6);
      LV.emb.push({p,dx:ex-X0,dy:ey-Y0,z:0,vz:18+R()*26,vx:(R()-.5)*8,t:0,l:1.2+R()*1.4,s:.8+R()*1.2,w:R()*6.28})}}
  /* ember particles rise, sway and cool from yellow to red */
  ctx.globalCompositeOperation='lighter';const[X0,Y0]=iso(0,0);
  for(let k=LV.emb.length-1;k>=0;k--){const e=LV.emb[k];e.t+=dt;if(e.t>e.l){LV.emb.splice(k,1);continue}e.z+=e.vz*dt;e.vz*=1-dt*.4;e.dx+=(e.vx+Math.sin(e.t*3+e.w)*6)*dt;
    const u=e.t/e.l,x=X0+e.dx,y=Y0+e.dy-e.z;if(x<-10||x>W+10||y<-10||y>H+10)continue;const a=(u<.15?u/.15:1-(u-.15)/.85);
    ctx.globalAlpha=a*.35;ctx.fillStyle='rgb(255,120,30)';ctx.beginPath();ctx.arc(x,y,e.s*2.6,0,6.283);ctx.fill();
    ctx.globalAlpha=a;ctx.fillStyle=u<.4?'rgb(255,236,160)':u<.75?'rgb(255,170,60)':'rgb(230,80,30)';ctx.fillRect(x-e.s*.6,y-e.s*.6,e.s*1.2,e.s*1.2)}
  ctx.restore();return true}
const HWv=E=>E.HW,HHv=E=>E.HH;


/* ---------------- screen-resolution ground detail ----------------
   On phones the baked ground is stored at ~0.43x, so up close it reads soft. This lays a fine world-anchored grit
   (specks of soil, tiny stones, light flecks) at device resolution over land, so the ground stays crisp at any zoom. */
let DT=null;
function detailTex(dpr){const S=384,k=Math.max(1,Math.min(3,dpr)),c=mk(S*k,S*k),g=c.getContext('2d');g.scale(k,k);let s=4242;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const tn=(x,y)=>{const f=6,u=x/S*f,v=y/S*f,xi=Math.floor(u),yi=Math.floor(v),fx=u-xi,fy=v-yi,m=a=>((a%f)+f)%f,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=H32(m(xi),m(yi),3),b=H32(m(xi+1),m(yi),3),cc=H32(m(xi),m(yi+1),3),d=H32(m(xi+1),m(yi+1),3);return a+(b-a)*sx+(cc-a)*sy+(a-b-cc+d)*sx*sy};
  const dot=(x,y,f)=>{for(const ox of[-S,0,S])for(const oy of[-S,0,S])f(x+ox,y+oy)};
  for(let n=0;n<5200;n++){const x=r()*S,y=r()*S,dens=tn(x,y);if(r()>.35+dens*.8)continue;const t=r();
    if(t<.62){const w=.5+r()*.9;g.fillStyle=`rgba(${20+r()*20|0},${14+r()*14|0},${8+r()*8|0},${.18+r()*.3})`;dot(x,y,(a,b)=>g.fillRect(a,b,w,w*.8))}
    else if(t<.8){const w=.5+r()*.6;g.fillStyle=`rgba(255,${232+r()*12|0},${196+r()*30|0},${.03+r()*.05})`;dot(x,y,(a,b)=>g.fillRect(a,b,w,w*.7))}
    else{/* a tiny pebble: dark shadow side, lit top */const w=.9+r()*1.4;dot(x,y,(a,b)=>{g.fillStyle='rgba(12,8,4,.35)';g.beginPath();g.ellipse(a+.4,b+.35,w,w*.55,0,0,6.283);g.fill();g.fillStyle=`rgba(${150+r()*60|0},${140+r()*50|0},${120+r()*40|0},.45)`;g.beginPath();g.ellipse(a,b,w*.8,w*.45,0,0,6.283);g.fill()})}}
  return{c,k}}
function detail(ctx,E){const{camX,camY,W,H,T,N,HW,HH,TY}=E;if((E.LQ|0)>=2)return false;const dpr=E.DPR||1;
  if(!DT||DT.dpr!=dpr){DT=detailTex(dpr);DT.dpr=dpr;DT.p=null}
  if(!DT.p)DT.p=ctx.createPattern(DT.c,'repeat');const k=DT.k;
  DT.p.setTransform(new DOMMatrix([1/k,0,0,1/k,-(camX%384)-(camX<0?384:0),-(camY%384)-(camY<0?384:0)]));
  /* land only: when water or caves are on screen, clip to the visible land tiles */
  const a0=camX/HW,a1=(camX+W)/HW,b0=camY/HH,b1=(camY+H)/HH,i0=Math.max(0,Math.floor((a0+b0)/2)-1),i1=Math.min(N-1,Math.ceil((a1+b1)/2)+1),j0=Math.max(0,Math.floor((b0-a1)/2)-1),j1=Math.min(N-1,Math.ceil((b1-a0)/2)+1);
  const skip=t=>t==TY.WATER||t==TY.CAVE||t==TY.LAVA||t==TY.ICE||t==TY.SNOW||t==TY.FROST;let wet=false;
  for(let j=j0;j<=j1&&!wet;j++)for(let i=i0;i<=i1;i++)if(skip(T[j*N+i])){wet=true;break}
  ctx.save();if(wet){ctx.beginPath();for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(skip(T[j*N+i])||E.PIERM&&E.PIERM[j*N+i])continue;const X=(i-j)*HW-camX,Y=(i+j)*HH-camY;if(X+HW<0||X-HW>W||Y+2*HH<0||Y>H)continue;
      ctx.moveTo(X,Y-.5);ctx.lineTo(X+HW+1,Y+HH);ctx.lineTo(X,Y+2*HH+.5);ctx.lineTo(X-HW-1,Y+HH);ctx.closePath()}ctx.clip()}
  ctx.globalAlpha=E.alpha==null?1:E.alpha;ctx.fillStyle=DT.p;ctx.fillRect(0,0,W,H);ctx.restore();return true}

/* which tile types ground() repaints completely: buildGround can skip its own per-tile paint for these (saves most of the bake time) */
function naturalTypes(TY){const o=new Uint8Array(32);for(const k of['GR','DIRT','SAND','DRY','ASH','LAVA','DARK','SNOW','FROST','ICE'])if(TY[k]!=null)o[TY[k]]=1;return o}

/* tile: one repeating picture of a ground class and how many tiles it covers (used by world/dk1.js) */
window.FIELDFX={ground,groundGen,tile:(k,GTX)=>[texOf(k,GTX),CL[k].tl],lava,detail,naturalTypes,version:1,lavaMs:()=>LV&&LV.ms,lavaPools:()=>LV&&LV.pools.length};
})();
