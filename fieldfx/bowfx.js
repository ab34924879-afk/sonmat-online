/* B-113 요정 활 공격, 운영자 최종 승인 2026-12-24 (?bowfx=0 turns it off). Pictures only: the arrow's real path, speed, reach, hit time and damage stay
   the game's own (shoot / stepProj in index.html), and nothing here uses the game's random numbers or goes over the network.
   1. The arrow leaves from the drawn bow hand (it used to start at the waist, below the bow) and flies in one straight line to the spot where the hit shows.
   2. Between two shots on a held target the archer takes, nocks and draws the next arrow (frames 1..3 of the approved sheet, which plain shots never showed).
   3. A long thin streak and one fine curl of wind follow the arrow; skill arrows keep their own brighter wind.
   4. On the hit the arrow stays in the body for a moment and two short lines of wind part around it.
   5. The man's south-west row was drawn with the bow on his far side, aiming to the lower right and away from the target, so the arrow had to cross his
      body. When he shoots that way his south-east frames are shown mirrored (side, stance, mirror), for skills too; the sheet itself is untouched, and the woman's row is right.
   6. Skill arrows leave from the same bow hand; their shape, colours, speed and hit effects are the ones they had.
   Everything is painted once into small sprites and only stamped afterwards. */
(()=>{
  if(/[?&]bowfx=0\b/.test(location.search))return;
  /* the bow hand at the release (frame 5 of elf_*_attack8_claude.webp), px in the 300 px cell; rows S,SW,W,NW,N,NE,E,SE */
  const HAND={m:[[186,130],[105,122]/* the south-east picture mirrored, see side() */,[100,132],[102,113],[107,113],[180,106],[200,118],[203,122]],
              f:[[187,137],[116,140],[100,125],[100,114],[103,118],[180,112],[202,118],[200,136]]};
  const FOOTX=[153,152,152,149,146,141,149,156],FOOTY=280,PX=54/194;/* the feet in the cell and the sheet's scale in the game (sprite/hero-sprites.js) */
  const HOLD=.035,/* the sheet's own arrow is still on the string this long */STUCK=.17,S=4,WIND='190,240,205',CORE='255,255,248',DARK='22,30,22';
  let VH=()=>40;const FX=[],MAXFX=14;
  const cl=(a,b,v)=>v<a?a:v>b?b:v,dim=()=>1-.08*(window.DAYNIGHT&&+DAYNIGHT.k||0);
  const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const x=c.getContext('2d');x.scale(S,S);x.lineCap='round';f(x);return c};
  const MIR=new WeakMap();
  let C=null;const get=()=>C||(C={
    /* 60 x 6, the arrow's end on the right: a dark underside so it reads on bright ground, a pale green body, a white core */
    tail:mk(60,6,x=>{const g=(c,a,p)=>{const q=x.createLinearGradient(0,0,60,0);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(p,`rgba(${c},${a*.45})`);q.addColorStop(1,`rgba(${c},${a})`);return q},
      wedge=(y,h,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(0,y);x.lineTo(60,y-h);x.lineTo(60,y+h);x.closePath();x.fill()};
      wedge(3.5,1.7,g(DARK,.4,.5));wedge(3,1.5,g(WIND,.85,.5));wedge(3,.65,g(CORE,1,.6))}),
    /* 34 x 14: one curl of wind that winds once around the path */
    curl:mk(34,14,x=>{for(const[w,c,a,dy]of[[1.9,DARK,.28,.5],[1,WIND,.95,0]]){for(let i=0;i<24;i++){const u=i/24,v=(i+1)/24,f=q=>[1+q*32,7+dy+Math.sin(q*6.283*1.15)*(3.7-2.3*q)];
      x.strokeStyle=`rgba(${c},${a*Math.sin(Math.PI*Math.min(1,.08+u))})`;x.lineWidth=w;x.beginPath();x.moveTo(...f(u));x.lineTo(...f(v));x.stroke()}}})});
  /* the spot the hit is shown at (same rule as fieldfx/hitfeel.js) */
  function spot(m,iso,A){const[X,Y]=iso(m.x,m.y);let dx=X-A[0],dy=Y-A[1];const l=Math.hypot(dx,dy)||1,h=cl(16,120,VH(m)),r=cl(6,30,h*.3)*.6;dx/=l;dy/=l;return[X-dx*r,Y-h*.5-dy*r*.45]}
  /* the bow hand of a figure facing game direction d, in game px from its feet */
  function hand(g,d){const row=((d%8)+14)%8,/* g 's..': 견습의 활 (sprite/squirewpn2.js) */H=(g[0]=='s'&&window.SQWPN&&SQWPN.hand||HAND)[g.slice(-1)=='f'?'f':'m'][row];return[(H[0]-FOOTX[row])*PX,(H[1]-FOOTY)*PX]}
  /* where the arrow is shown (q.bo: offset from the game's own path, angle, way flown): bow hand → hit spot. Returns the bow hand's spot, null while it is held on the string */
  function path(q,X,Y,o){if(q.t<HOLD&&!q.bo)return null;const w=q.bw,iso=o.iso;if(!q.bo){w.l=hand(o.g,o.d);w.p0=null;if(o.p){/* he may already be leaping back: start at the bow as it is now */w.x=o.p.x;w.y=o.p.y}}
    const A=iso(w.x,w.y),s=[A[0]+w.l[0],A[1]+w.l[1]];
    if(q.m){const e=spot(q.m,iso,A),d=Math.hypot(q.m.x-q.x,q.m.y-q.y);let p=cl(0,1,1-(d-w.r)/Math.max(.05,w.d-w.r));if(w.p0==null)w.p0=Math.min(.9,p);p=(p-w.p0)/(1-w.p0);
      const an=Math.atan2(e[1]-s[1],e[0]-s[0]),c=Math.cos(an),n=Math.sin(an),x=s[0]+c*4+(e[0]-c*10-s[0]-c*4)*p,y=s[1]+n*4+(e[1]-n*10-s[1]-n*4)*p;
      q.bo={ox:x-X,oy:y-Y,an,far:Math.hypot(x-s[0],y-s[1])}}
    else if(!q.bo)q.bo={ox:s[0]-X,oy:s[1]-Y,an:o.an,far:0};
    else if(!w.d)q.bo.far+=9;
    return s}
  function push(f){if(FX.length>=MAXFX)FX.shift();f.t=0;FX.push(f)}
  const B={thin:0,/* 1 while a plain shot is being dealt, read by the hit effect */
    vh(f){VH=f},
    /* one flying arrow; o.g gender, o.d game direction (0 E .. 7 NE). X,Y,Yg: the game's own path and the ground under it */
    fly(ctx,q,X,Y,Yg,o){if(!q.bw)return false;const s=path(q,X,Y,o);if(!s)return true;const w=q.bw;
      if(!w.out){w.out=1;push({k:'gust',x:s[0],y:s[1],an:q.bo.an,life:.15})}
      const b=q.bo;B.arrow(ctx,X+b.ox,Y+b.oy,b.an,b.far,q.t,o.lq);
      if(o.lq<2)window.ARROWFX.sprites&&(ctx.save(),ctx.globalAlpha*=.3,ctx.translate(X,Yg),ctx.rotate(Math.atan2(Math.sin(b.an)*.5,Math.cos(b.an))),ctx.drawImage(ARROWFX.sprites().sh,-13,-2,26,4),ctx.restore());
      return true},
    /* a skill arrow keeps its own picture (f draws it at x, y, angle; its 4th argument is how much of its light to show). It leaves the bow just as a plain
       arrow does: same hand, same snap of the string, and behind the bow hand only the plain wooden arrow shows. Its bright wind and light start at the bow, never on the arm or body */
    skill(ctx,q,X,Y,o,f){if(!path(q,X,Y,o))return;const b=q.bo,w=q.bw,x=X+b.ox,y=Y+b.oy,c=Math.cos(b.an),n=Math.sin(b.an),L=-b.far,cut=b.far<90;
      if(!w.out){w.out=1;const A=o.iso(w.x,w.y);push({k:'gust',x:A[0]+w.l[0],y:A[1]+w.l[1],an:b.an,life:.15})}
      const box=(u0,u1)=>{const P=(u,v)=>[x+c*u-n*v,y+n*u+c*v];ctx.beginPath();ctx.moveTo(...P(u0,-60));ctx.lineTo(...P(u1,-60));ctx.lineTo(...P(u1,60));ctx.lineTo(...P(u0,60));ctx.clip()};
      if(b.far<20){ctx.save();box(-60,L);ctx.translate(x,y);ctx.rotate(b.an);ctx.drawImage(ARROWFX.sprites().elf,-20,-4.5,34,9);ctx.restore()}
      if(cut){ctx.save();box(L,120)}
      f(x,y,b.an,cl(0,1,b.far/40));if(cut)ctx.restore()},
    hand,
    arrow(ctx,x,y,an,far,t,lq){const c=get(),L=Math.min(56,far+4),a=dim();ctx.save();ctx.translate(x,y);ctx.rotate(an);const pa=ctx.globalAlpha;ctx.globalAlpha=pa*a;
      if(L>8){ctx.drawImage(c.tail,-14-L,-3,L,6);if(lq<2&&far>44){ctx.save();if(Math.floor(t*22)&1)ctx.scale(1,-1);ctx.globalAlpha*=.8;ctx.drawImage(c.curl,-50,-7,34,14);ctx.restore()}}
      ctx.globalAlpha=pa;ctx.drawImage(ARROWFX.sprites().elf,-20,-4.5,34,9);ctx.restore()},
    /* a shot was loosed: remember where from and how far the target was; sk 1 for a skill arrow */
    loose(q,P,r,sk){q.bw={sk,x:P.x,y:P.y,r,d:q.m?Math.hypot(q.m.x-q.x,q.m.y-q.y):0}},
    /* the arrow met its target */
    land(q,m,iso){const A=iso(q.bw.x,q.bw.y),e=spot(m,iso,A),M=iso(m.x,m.y);let an=q.bo&&q.bo.an;if(an==null)an=Math.atan2(e[1]-A[1]+38,e[0]-A[0]);
      push({k:'stick',m,ox:e[0]-M[0],oy:e[1]-M[1],an,far:q.bo?q.bo.far:30,life:STUCK})},
    draw(ctx,dt,iso,off){if(!FX.length)return;const c=get(),dm=dim();ctx.save();ctx.lineCap='round';
      for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;const u=f.t/f.life;if(u>=1){FX.splice(i,1);continue}
        ctx.save();
        if(f.k=='gust'){/* the string's snap: two thin lines of air thrown open just ahead of the bow */
          ctx.translate(f.x,f.y);ctx.rotate(f.an);const e=1-(1-u)*(1-u);for(const g of[-1,1])for(const[w,col,a]of[[2.4,DARK,.3],[1.2,WIND,.95]]){ctx.globalAlpha=a*(1-u)*dm;ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(6+8*e,g*(2.5+1.5*e));ctx.quadraticCurveTo(2+7*e,g*(4+2.5*e),-4+4*e,g*(5+3*e));ctx.stroke()}}
        else{const m=f.m,M=iso(m.x,m.y),k=off&&off(m)||[0,0];ctx.translate(M[0]+f.ox+k[0],M[1]+f.oy+k[1]);
          /* streak: gone in 70 ms, so the eye sees the line the arrow came in on */
          const L=Math.min(56,f.far+4);if(f.t<.07&&L>8){ctx.save();ctx.rotate(f.an);ctx.globalAlpha=(1-f.t/.07)*dm;ctx.drawImage(c.tail,-22-L,-3,L,6);ctx.restore()}
          ctx.save();ctx.rotate(f.an);const e=1-(1-Math.min(1,u*1.3))**2;if(u<.77)for(const g of[-1,1])for(const[w,col,a]of[[2.6,DARK,.35],[1.3,WIND,1]]){ctx.globalAlpha=a*(1-u*1.3)*dm;ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(2-4*e,g*(4+3*e));ctx.quadraticCurveTo(-4-6*e,g*(7+6*e),-12-9*e,g*(8+8*e));ctx.stroke()}ctx.restore();
          /* the arrow itself, its head inside the body, shaking out */
          ctx.rotate(f.an+Math.sin(f.t*95)*.09*(1-u));ctx.globalAlpha=u<.65?1:(1-u)/.35;const A=ARROWFX.sprites().elf,q=A.width/34;ctx.drawImage(A,0,0,26*q,A.height,-24,-4.5,26,9)}
        ctx.restore()}
      ctx.restore()},
    /* the next arrow: cd seconds until the bow is ready again → sheet frame 1 (reach back), 2 (nock), 3 (draw), or 0 */
    ready(cd){return cd<=0||cd>.25?0:cd>.17?1:cd>.08?2:3},
    /* true for the one row that is shown mirrored: the man facing south-west (d 3) */
    side(g,d){return g!='f'&&d==3},
    /* mirrored from his first shot that way until he walks, turns or puts the bow away: shots, the pause between them, being hit and standing afterwards.
       Swapping back while he stands still would show the bow jump from hand to hand; the first step of the walk hides it */
    stance(P,on){if(!on)P.bside=0;else if(P.shotT>0)P.bside=1;else if(P.moving)P.bside=0;return!!P.bside},
    /* a sprite strip with every cell turned left to right about the feet (fx0), made once per strip */
    mirror(f,fx0){const s=f.s;let m=MIR.get(s);if(!m){const n=Math.round(s.c.width/s.w),c=document.createElement('canvas');c.width=s.c.width;c.height=s.c.height;const x=c.getContext('2d');
        for(let k=0;k<n;k++){x.setTransform(-1,0,0,1,k*s.w+s.w,0);x.drawImage(s.c,k*s.w,0,s.w,s.h,0,0,s.w,s.h)}
        const b=s.c.box;if(b)c.box={ox:b.s-b.ox-s.w,oy:b.oy,s:b.s};m={c,w:s.w,h:s.h,ox:2*fx0-s.ox-s.w,oy:s.oy};MIR.set(s,m)}
      return{s:m,sx:f.sx}}
  };
  window.BOWFX=B;
})();
