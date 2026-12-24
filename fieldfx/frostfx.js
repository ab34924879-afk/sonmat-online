/* B-127 서리 화살 이펙트 (?frostfx=1, off by default until the owner approves it). Pictures only: damage, reach, flight, the moment of the hit and the 3-second slow
   stay the game's own (SK40 in index.html), nothing here uses the game's random numbers, adds a light or goes over the network.
   cast    a small cold light on the staff's crystal (fieldfx/magefx.js gather)
   flight  one clear sliver of ice, two short faint after-images and a thin wisp of cold
   hit     a few small splinters thrown on along the shot, a short puff of cold
   slow    for exactly as long as the monster is slowed: thin rime on the ground under it and a few small crystals round its feet, never over its legs
   end     the crystals sink and the rime fades during the last half second
   Every piece is one painted sprite of art/field/frostfx.webp (tools/build_frostfx.py), so a frame only stamps a few pictures per slowed monster. */
(()=>{
  if(!/[?&]frostfx=1\b/.test(location.search))return;
  const T={c0:[0,0,104,73],c1:[108,0,112,40],c2:[224,0,84,92],c3:[312,0,96,48],r0:[0,96,216,93],r1:[220,96,216,106],arrow:[0,206,152,37],mist:[156,206,128,60],s0:[288,206,44,33],s1:[336,206,44,31],s2:[384,206,44,36],s3:[432,206,36,36]};
  const im=new Image();let ok=false;im.onload=()=>{ok=true};im.src='art/field/frostfx.webp?v=1';
  let VH=()=>40;const ON=new WeakMap(),SLOW=3,cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u);
  /* one sprite, w px wide in the game; ax, ay = the point of the picture that lies on x, y (0..1) */
  function put(ctx,n,x,y,w,a,ax=.5,ay=.5,flip){if(a<=.01)return;const t=T[n],h=w*t[3]/t[2];ctx.globalAlpha=a;if(flip){ctx.save();ctx.translate(x,0);ctx.scale(-1,1);ctx.drawImage(im,t[0],t[1],t[2],t[3],-w*ax,y-h*ay,w,h);ctx.restore()}else ctx.drawImage(im,t[0],t[1],t[2],t[3],x-w*ax,y-h*ay,w,h)}
  const seed=m=>{let s=ON.get(m);return s?s.n:0};
  /* how the frost on a monster stands now: k grown 0..1, a how much is left 0..1; null when it is not slowed */
  function state(m,time){const left=(m.slowU||0)-time;let s=ON.get(m);if(!(left>0)){if(s)ON.delete(m);return null}
    if(!s)ON.set(m,s={t0:time,n:Math.abs(Math.round((m.hx||m.x)*7+(m.hy||m.y)*13))%4});
    if(m.dead&&!s.d)s.d=time;const k=out(cl(0,1,(time-s.t0)/.22)),a=Math.min(cl(0,1,left/.5),s.d?cl(0,1,1-(time-s.d)/.35):1);return a>0?{k,a,s:cl(.75,1.5,VH(m)/52)*(m.t&&m.t.boss?1.1:1),n:s.n}:null}
  /* the crystals round the feet: picture, place, width; the first two stand behind the body, the others low at its sides */
  const C=[[['c0',-13,-5,13],['c3',12,-6,12],['c1',-19,3,16],['c2',20,2,10]],[['c3',-12,-6,13],['c2',14,-5,10],['c0',19,3,13],['c1',-17,5,14]],[['c2',-14,-5,10],['c1',10,-7,15],['c3',-20,2,13],['c0',18,4,12]],[['c1',-9,-7,15],['c0',14,-5,12],['c2',-20,2,10],['c3',17,5,14]]];
  const crystals=(ctx,X,Y,s,from)=>{for(let i=from;i<from+2;i++){const[n,x,y,w]=C[s.n][i],g=s.k*(.55+.45*s.a);put(ctx,n,X+x*s.s,Y+y*s.s,w*1.35*s.s*g,Math.min(1,s.a*1.3),.5,.9,(s.n+i)&1)}};
  window.ICEFX={
    ready:()=>ok,vh(f){VH=f},
    /* under and over one monster, called around its own picture */
    under(ctx,m,X,Y,time){if(!ok||!(m.slowU>0))return;const s=state(m,time);if(!s)return;ctx.save();const w=(46+8*s.k)*s.s*(.5+.5*s.k);put(ctx,s.n&1?'r1':'r0',X,Y+1,w,.8*s.a*s.k,.5,.5,s.n>1);crystals(ctx,X,Y,s,0);ctx.restore()},
    over(ctx,m,X,Y,time){if(!ok||!ON.has(m))return;const s=state(m,time);if(!s)return;ctx.save();crystals(ctx,X,Y,s,2);ctx.restore()},
    fly(ctx,q,X,Y,an){ctx.save();ctx.translate(X,Y);ctx.rotate(an);const f=cl(0,1,q.t/.12);put(ctx,'mist',-22,0,30*f,.3*f,.5,.5,Math.floor(q.t*14)&1);put(ctx,'arrow',-15*f,.6,27,.16*f);put(ctx,'arrow',-7*f,0,30,.32*f);put(ctx,'arrow',0,0,32,1);ctx.restore()},
    /* u 0..1 of the .6 s the game keeps the hit; dx, dy the way of the shot on screen */
    hit(ctx,f,u,X,Y,dx,dy){const t=u*.6;if(t>.42)return;const y0=Y-24;ctx.save();
      if(t<.3){const e=out(t/.3);ctx.globalCompositeOperation='screen';/* so the puff only ever lightens the body */put(ctx,'mist',X+dx*4,y0+3,20+26*e,.55*(1-t/.3));put(ctx,'mist',X-dx*2,y0-3,14+20*e,.35*(1-t/.3),.5,.5,1);ctx.globalCompositeOperation='source-over'}
      const v=t/.42,an=Math.atan2(dy,dx),e=out(v);for(let i=0;i<7;i++){const q=an+(i-3)*.42+((i*37)%5-2)*.06,r=5+(15+(i*53)%11)*e,w=[7.5,5,6.5,4.5,7,5,5.5][i],x=X+Math.cos(q)*r,y=y0+Math.sin(q)*r*.8+34*v*v;ctx.save();ctx.translate(x,y);ctx.rotate(q+(i&1?1:-1)*v*3.2);put(ctx,'s'+(i&3),0,0,w*(1-.35*v),v<.55?1:1-(v-.55)/.45);ctx.restore()}
      ctx.restore()}}})();
