/* B-128, B-132 법사 지팡이 (owner approved, on by default). Off for the one-handed staff with ?magefx=0; the two-handed one also needs ?staff2=0.
   Pictures only: a spell's real path, speed, reach, hit time and damage stay
   the game's own (shoot / stepProj, farrow, doAttack in index.html), and nothing here uses the game's random numbers or goes over the network.
   1. Fireball and frost arrow gather at the staff's crystal while the staff is held out, leave from it and fly straight to the spot where the hit shows.
      They used to start at the waist, before the staff had moved.
   2. The three fire arrows rise from the crystal too, not from above the head.
   3. The plain blow: the light gathers in the crystal, a short thin spark runs from it to the struck body and arrives exactly when the damage does, so the
      blow reads as the staff's also when the drawn staff points sideways (south, north). The sword-like arcs and the big ring are left out.
   The sheets are untouched: TIP says where the crystal is in each drawn frame. */
(()=>{
  const ALL=!/[?&]magefx=0\b/.test(location.search),TWO=!/[?&]staff2=0\b/.test(location.search);if(!ALL&&!TWO)return;
  /* the crystal in mage_{m,f}_{s1h,s2h}_attack8.webp, px in the 300 px cell: x,y of frames 0..7; rows S,SW,W,NW,N,NE,E,SE */
  const TIP={m1:[[130,102,117,105,213,117,220,116,209,117,204,117,132,102,130,102],[111,122,80,112,87,116,88,117,91,107,80,122,117,124,115,124],[119,111,89,115,60,115,61,119,68,108,74,118,120,113,122,113],[104,105,92,118,75,116,58,119,59,108,87,109,100,111,100,108],[189,106,202,109,226,106,223,104,224,104,202,104,192,106,189,106],[189,112,183,112,224,113,258,116,227,112,225,115,187,112,189,116],[199,115,116,114,228,119,233,124,228,115,191,113,201,116,201,116],[133,111,106,122,225,122,250,125,221,121,227,120,142,128,135,110]],
    m2:[[135,93,144,72,136,94,135,121,136,125,134,124,131,89,130,92],[126,90,134,72,114,92,106,132,114,139,109,106,123,88,124,88],[124,92,130,73,102,95,78,108,89,110,95,109,102,97,118,87],[115,89,116,62,103,78,93,90,92,92,102,90,109,84,113,90],[172,88,163,66,187,85,192,89,191,91,185,90,175,87,173,88],[170,88,159,75,190,89,203,98,198,98,191,99,178,88,168,88],[175,88,166,70,203,88,224,117,220,116,217,114,205,98,176,88],[137,89,146,79,197,103,202,151,199,151,197,149,192,94,134,89]],
    f1:[[119,121,121,104,213,116,234,123,210,119,204,123,119,122,119,123],[120,101,123,103,119,111,117,111,115,99,117,104,111,102,115,102],[112,107,97,115,84,121,81,121,87,126,94,119,112,108,118,98],[185,110,211,111,72,121,60,129,67,103,85,106,101,104,109,109],[186,123,208,120,234,113,242,111,241,110,219,120,183,124,185,124],[187,108,203,111,228,111,232,107,228,107,206,114,188,107,185,108],[182,106,200,118,224,106,222,117,227,109,207,114,184,105,187,108],[196,135,109,121,233,117,240,117,229,116,236,119,191,135,197,134]],
    f2:[[131,93,134,66,126,93,142,128,140,127,132,111,129,99,132,94],[124,95,125,72,109,100,107,130,111,127,111,127,116,94,122,90],[122,94,136,69,90,99,90,126,97,126,95,124,95,108,119,95],[169,91,135,66,100,89,88,98,94,95,99,97,100,90,168,90],[171,90,154,67,184,81,195,92,194,92,190,92,175,88,171,91],[164,91,160,70,183,82,204,93,192,92,182,89,174,81,161,87],[167,91,174,75,205,90,212,110,207,108,199,103,191,91,167,90],[133,94,131,74,190,92,193,116,195,119,193,121,189,114,134,92]]};
  const PX=54/194,HOLD=.13,/* the staff is out by then */RUN=.06,/* the spark's way from the crystal to the body */
    COL={hit:['110,226,236','235,255,255'],fire:['255,140,50','255,240,190'],frost:['110,205,255','240,252,255'],star:['140,160,255','242,244,255']},DARK='14,22,34';if(!/[?&]frostfx=0\b/.test(location.search))COL.frost=['176,204,222','244,249,252'];
  let VH=()=>40,sw=null,now=null,nowT=-1,nowV='';const FX=[];
  const cl=(a,b,v)=>v<a?a:v>b?b:v,dim=()=>1-.08*(window.DAYNIGHT&&+DAYNIGHT.k||0);
  /* the spot the hit is shown at (same rule as fieldfx/hitfeel.js); g .25 for the plain blow, well inside the body */
  function spot(m,iso,A,g=1){const[X,Y]=iso(m.x,m.y);let dx=X-A[0],dy=Y-A[1];const l=Math.hypot(dx,dy)||1,h=cl(16,120,VH(m)),r=cl(6,30,h*.3)*g;dx/=l;dy/=l;return[X-dx*r,Y-h*.5-dy*r*.45]}
  /* light drawn together: short lines closing in on the crystal and a core that grows; k 0..1 */
  function gather(ctx,x,y,k,c,big){const a=dim(),r=(big?15:11)*(1-k*.75);ctx.save();ctx.translate(x,y);ctx.lineCap='round';
    for(let i=0;i<5;i++){const n=i*1.2566+.4+k*1.1,C=Math.cos(n),S=Math.sin(n),l=2.5+4*(1-k);for(const[w,col,al]of[[2.4,DARK,.35],[1.1,c[0],1]]){ctx.globalAlpha=al*a*Math.min(1,k*3);ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(C*r,S*r);ctx.lineTo(C*(r+l),S*(r+l));ctx.stroke()}}
    const R=(big?4.6:3)*(.35+.65*k);for(const[m,col,al]of[[1.5,c[0],.55],[1,c[1],1]]){ctx.globalAlpha=al*a;ctx.fillStyle=`rgb(${col})`;ctx.beginPath();ctx.arc(0,0,R*m,0,6.283);ctx.fill()}ctx.restore()}
  /* a tapered streak from a to b, its point at b */
  function spark(ctx,a,b,w,c,al){const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(d[0],d[1]);if(l<2)return;const nx=-d[1]/l,ny=d[0]/l;ctx.save();
    for(const[k,col,o]of[[w+1.6,DARK,.4],[w,c[0],.95],[w*.45,c[1],1]]){ctx.globalAlpha=o*al*dim();ctx.fillStyle=`rgb(${col})`;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]-d[0]/l*3+nx*k/2,b[1]-d[1]/l*3+ny*k/2);ctx.lineTo(b[0]+d[0]/l*3,b[1]+d[1]/l*3);ctx.lineTo(b[0]-d[0]/l*3-nx*k/2,b[1]-d[1]/l*3-ny*k/2);ctx.closePath();ctx.fill()}ctx.restore()}
  const M={
    vh(f){VH=f},
    /* the look has a drawn staff set whose crystal is known */
    on(P,eq){if(P.cls=='squire')/* 견습의 한손 지팡이 */return window.SQWPN&&SQWPN.tip&&window.KSPR&&KSPR.has({g:P.gender,cls:P.cls,eq})&&KSPR.wvar({g:P.gender,cls:P.cls,eq})=='staff'?'staff':'';const v=P.cls=='mage'&&window.KSPR&&KSPR.has({g:P.gender,cls:P.cls,eq})&&KSPR.wvar({g:P.gender,cls:P.cls,eq});return v=='s2h'||ALL&&v=='s1h'?v:''},
    /* told by drawPlayer each frame: which frame of the attack sheet is up (row, f), the foot in the cell and the lean of the body → crystal in px from the hero's feet */
    pose(P,v,an,row,f,fx,fy,lx,ly,t){now=null;nowV=v;const id=v&&(P.gender=='f'?'f':'m')+v[1],s=v&&(v=='staff'?SQWPN.tip[P.gender=='f'?'f':'m']:window.STAFF2&&STAFF2.tip[id]/* B-132 the two-handed sheets have their own table (sprite/staff2.js) */||TIP[id]);if(!s||!/^(s[ABCE]|shot|c[BCD])$/.test(an))return;const r=s[row];if(!r)return;now=[r[f*2]*PX-fx+lx,r[f*2+1]*PX-fy+ly];nowT=t},
    tip(t){return now&&t-nowT<.12?now:null},
    /* the two-handed staff is up */
    two(){return !!window.STAFF2&&nowV=='s2h'},
    /* a spell was loosed */
    loose(q,P,r){const d=q.m?Math.hypot(q.m.x-q.x,q.m.y-q.y):4;q.mw={x:P.x,y:P.y,r,d,hold:Math.min(M.two()?.125:q.k=='fire'||q.k=='eb'?HOLD:.165/* the frost cast lifts the short staff a little longer */,Math.max(0,d-r)/q.sp*.6)/* until the staff is out */,c:q.k=='fire'?'fire':q.spd&&q.spd.hk=='frost'?'frost':'star'}},
    /* one flying spell: f(x,y,angle,X offset,Y offset) draws the game's own picture of it at its shown place */
    fly(ctx,q,X,Y,P,o,f){const w=q.mw,iso=o.iso;
      if(q.t<w.hold&&!w.l){const s=M.tip(o.time);if(s){const A=iso(P.x,P.y);w.s=s;gather(ctx,A[0]+s[0],A[1]+s[1],cl(0,1,q.t/w.hold),COL[w.c],1)}return}
      if(!w.l){const s=M.tip(o.time)||w.s;if(!s){q.mw=null;f(X,Y,o.an,0,0);return}w.l=s;w.x=P.x;w.y=P.y}
      const A=iso(w.x,w.y),s=[A[0]+w.l[0],A[1]+w.l[1]];
      if(q.m){const e=spot(q.m,iso,A),d=Math.hypot(q.m.x-q.x,q.m.y-q.y);let p=cl(0,1,1-(d-w.r)/Math.max(.05,w.d-w.r));if(w.p0==null)w.p0=Math.min(.9,p);p=(p-w.p0)/(1-w.p0);
        const x=s[0]+(e[0]-s[0])*p,y=s[1]+(e[1]-s[1])*p;w.o=[x-X,y-Y,Math.atan2(e[1]-s[1],e[0]-s[0])]}
      else if(!w.o)w.o=[s[0]-X,s[1]-Y,o.an];
      f(X+w.o[0],Y+w.o[1],w.o[2],w.o[0],w.o[1])},
    /* the shown place as an offset on the map, and how long a trail spark lives there (0 while the spell is still in the crystal) */
    at(q,W,H){const o=q.mw.o;return o?[(o[0]/W+o[1]/H)/2,(o[1]/H-o[0]/W)/2,.3]:[0,0,0]},
    /* the plain blow: th seconds until the damage */
    swing(m,th){sw={m,th,t:0}},
    /* the damage really landed (a miss leaves no burst): the look of the hit in fieldfx/hitfeel.js */
    land(m){if(sw&&sw.m===m)sw.hit=1;return'staff'},
    /* where the plain blow shows when the body stands behind the mage (fieldfx/hitfeel.js H.seen), so the hit look sits on the same spot */
    seen(m,X,Y,A,t){const s=M.tip(t)||sw&&sw.s;return window.HITFEEL&&HITFEEL.seen&&s?HITFEEL.seen(m,X,Y,A,[A[0]+s[0],A[1]+s[1]]):null},
    /* the light gathering on the staff is the mage's own and goes in front; the streak and the burst belong to the struck body and go through back() when it stands behind the mage */
    draw(ctx,dt,P,iso,time,back){
      if(sw){const w=sw;w.t+=dt;const s=M.tip(time),A=iso(P.x,P.y);if(s){w.s=s;w.a=[A[0]+s[0],A[1]+s[1]]}
        const left=w.th-w.t;if(!(P.swingT>0)&&left>0||left<-.09||P.dead)sw=null;
        else if(w.a){if(left>RUN){if(left<RUN+.16&&s)gather(ctx,w.a[0],w.a[1],1-(left-RUN)/.16,COL.hit,0)}
          else if(w.m&&(!w.m.dead||left<=0)){if(!w.m.dead||!w.e){const q=iso(w.m.x,w.m.y),v=w.v=M.seen(w.m,q[0],q[1],A,time);w.e=v?[v.x,v.y]:spot(w.m,iso,A,.25)}const h=cl(0,1,1-left/RUN),b=cl(0,1,-left/.09),at=u=>[w.a[0]+(w.e[0]-w.a[0])*u,w.a[1]+(w.e[1]-w.a[1])*u],bk=!!w.v;
            if(b<1){const f=g=>spark(g,at(b*.85),at(h),3.4*(1-b*.6),COL.hit,1-b*b);bk&&back?back(f):f(ctx)}
            if(w.hit&&!w.b){w.b=1;FX.push({x:w.e[0],y:w.e[1],an:Math.atan2(w.e[1]-w.a[1],w.e[0]-w.a[0]),t:0,bk})}}}}
      for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;if(f.t>=.16)FX.splice(i,1);else if(f.bk&&back)back(g=>burst(g,f));else burst(ctx,f)}}};
  /* the burst: seven short rays thrown open, longest straight on */
  function burst(ctx,f){const u=f.t/.16,e=1-(1-u)*(1-u);ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.an);ctx.lineCap='round';for(let k=0;k<7;k++){const n=k*.8976,L=(k==0?10:k==1||k==6?8:6)*(1-u*.7),r=3+7*e;for(const[w,col,a]of[[3,DARK,.4],[1.7,COL.hit[0],1],[.8,COL.hit[1],1]]){ctx.globalAlpha=a*(1-u)*dim();ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(Math.cos(n)*r,Math.sin(n)*r);ctx.lineTo(Math.cos(n)*(r+L),Math.sin(n)*(r+L));ctx.stroke()}}ctx.restore()}
  window.MAGEFX=M})();
