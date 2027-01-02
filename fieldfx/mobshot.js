/* B-136 몬스터 마법 투사체와 저주 마법진: the round light that every casting monster threw becomes its own painted magic.
   ?mshot=0 is the old look, MSHOT.set(0|1) switches while running (for comparisons). Pictures only: damage, reach, speed, the moment of the hit and the size of the
   cursed ground stay the game's own (index.html stepEProj, mobSkill), nothing here uses the game's random numbers or goes over the network.
   cast    the magic twists together at the caster's hand for .16 s
   flight  leaves that hand, settles on the shot's real path within .2 s; three painted frames, torn scraps left behind
   hit     a short burst on the hero, turned the way the shot came
   curse   낙인: a ring of thorns and shadow whose rim is the real rim of the cursed ground, drawn tighter as the moment nears; thorns shoot up when it closes
   One sheet per kind of magic (art/field/ms_*.webp, tools/build_mobshot.py), loaded when a monster that needs it is first on screen; until then the old look stands in.
   Every piece is one drawImage: no gradients, blurs or filters per frame. */
(()=>{'use strict';
  const T={soul:{f0:[0,0,172,72],f1:[176,0,172,72],f2:[352,0,172,72],h0:[0,76,147,112],h1:[151,76,186,107],h2:[341,76,169,88],g:[0,192,87,94],t0:[91,192,158,33],t1:[253,192,151,20]},void:{f0:[0,0,185,75],f1:[189,0,185,75],f2:[0,79,185,75],h0:[189,79,125,108],h1:[318,79,182,120],h2:[0,203,173,96],g:[177,203,88,109],t0:[269,203,173,31],t1:[0,316,158,32]},hex:{f0:[0,0,190,64],f1:[194,0,190,64],f2:[0,68,190,64],h0:[194,68,136,103],h1:[334,68,179,120],h2:[0,192,172,101],g:[176,192,117,115],t0:[297,192,184,36],t1:[0,311,180,27]},sand:{f0:[0,0,182,62],f1:[186,0,182,62],f2:[372,0,182,62],h0:[0,66,132,109],h1:[136,66,176,109],h2:[316,66,173,98],g:[0,179,99,108],t0:[103,179,167,35],t1:[274,179,162,23]},fire:{f0:[0,0,183,59],f1:[187,0,183,59],f2:[374,0,183,59],h0:[0,63,133,99],h1:[137,63,188,108],h2:[329,63,162,93],g:[0,175,81,98],t0:[85,175,171,31],t1:[260,175,170,21]},ember:{f0:[0,0,188,60],f1:[192,0,188,60],f2:[0,64,188,60],h0:[192,64,133,116],h1:[329,64,171,117],h2:[0,185,160,88],g:[164,185,86,111],t0:[254,185,155,42],t1:[0,300,152,29]},storm:{f0:[0,0,187,71],f1:[191,0,187,71],f2:[0,75,187,71],h0:[191,75,137,107],h1:[332,75,186,114],h2:[0,193,187,99],g:[191,193,81,116],t0:[276,193,174,36],t1:[0,313,181,27]},crystal:{f0:[0,0,177,55],f1:[181,0,177,55],f2:[362,0,177,55],h0:[0,59,127,101],h1:[131,59,167,108],h2:[302,59,160,89],g:[0,171,97,85],t0:[101,171,162,31],t1:[267,171,167,22]},ice:{f0:[0,0,184,50],f1:[188,0,184,50],f2:[376,0,184,50],h0:[0,54,126,107],h1:[130,54,173,115],h2:[307,54,170,91],g:[481,54,66,104],t0:[0,173,160,27],t1:[164,173,159,19]}},
    C={ring:[0,0,400,383],s0:[404,0,63,150],s1:[471,0,54,149],s2:[0,387,61,149],s3:[65,387,57,149],c:[196.4,186.8,188.2]};
  /* which magic each caster throws; w = size, c = the faint light it lends the ground */
  const OF={banshee:'soul',banshee2:'void',orcs:'hex',djinn:'sand',fimp:'fire',fspirit:'fire',ashm:'ember',gsham:'storm',cgolem:'crystal',sboss:'crystal',iwitch:'ice',iqueen:'ice',fcsham:'ice',fcpriest:'ice'},
    LIT={soul:'190,190,220',void:'130,90,200',hex:'90,170,70',sand:'190,150,90',fire:'255,140,50',ember:'230,120,50',storm:'110,170,230',crystal:'120,120,220',ice:'130,190,230'},
    /* their splash stands on the ground, so it is not turned with the shot */UP={storm:1};
  const X=window.MSHOT={on:!/[?&]mshot=0\b/.test(location.search)},IM={},cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u),K=.29,FX=[],MAX=90;
  X.set=v=>{X.on=!!v;FX.length=0};
  const get=n=>{let i=IM[n];if(!i){i=IM[n]=new Image();i.onload=()=>{i.ok=1;/* unpacked before it is needed, so the first shot costs nothing */if(i.decode)i.decode().catch(()=>{})};i.src='art/field/ms_'+n+'.webp?v=1'}return i.ok?i:null};
  const kind=m=>OF[m.type]||(m.t.fire?'fire':m.t.frost?'ice':m.t.abyss?'void':'soul');
  /* a casting monster is on screen: have its sheet ready */
  const SEEN=new Set();X.warm=(m,sk)=>{if(!X.on||SEEN.has(m.type))return;SEEN.add(m.type);if(m.t.bolt)get(kind(m));if(sk&&sk.includes('mark'))get('curse')};
  function put(c,i,t,x,y,w,a,an,ax,ay,fy){if(a<=.01||w<.5)return;const h=w*t[3]/t[2];c.globalAlpha=a>1?1:a;if(!an&&!fy){c.drawImage(i,t[0],t[1],t[2],t[3],x-w*ax,y-h*ay,w,h);return}
    c.save();c.translate(x,y);if(an)c.rotate(an);if(fy)c.scale(1,-1);c.drawImage(i,t[0],t[1],t[2],t[3],-w*ax,-h*ay,w,h);c.restore()}
  /* turned to the angle an without ever standing on its head */
  const turn=(c,i,t,x,y,w,a,an,ax,ay)=>put(c,i,t,x,y,w,a,an,ax,ay,Math.cos(an)<0);
  const add=o=>{if(FX.length>=MAX)FX.shift();FX.push(o)};
  /* one shot in flight; o: time, lq, lights, a = opacity, cx,cy = the camera. X0,Y0 = the ground under it, z = height of its path, sx,sy = its speed on screen (px/s), h = how tall the caster stands. false: not ready, draw the old one */
  X.fly=(c,q,X0,Y0,sx,sy,o)=>{if(!X.on)return false;const k=kind(q.m),i=get(k);if(!i)return false;const S=T[k],L=Math.hypot(sx,sy);if(!L)return true;const big=q.m.t.boss?1.45:cl(.92,1.25,o.h/54);
    // Keep every bolt visible along its path. Give the weapon and contact
    // flash more space as a volley converges around the hero.
    const dense=q.m.t.boss?0:o.dense42||0;
    const near=dense?cl(0,1,(108-Math.hypot(X0-o.px,Y0-o.py))/76):0;
    const f=K*big*(q.fx!=null?.88:1)*(1-dense*(.16+.21*near));
    if(!q.ms){q.ms={ux:sx/L,uy:sy/L,h:cl(18,64,o.h*.58),t:o.time,n:0,s:(q.m.ph*7|0)%3};const s=q.ms;s.r=cl(8,30,o.h*.34);add({k,p:'g',t:o.time,l:.18,x:X0+s.ux*s.r+o.cx,y:Y0-s.h+o.cy,f,a:s.ux<0})}
    const s=q.ms,u=cl(0,1,q.t/.2),e=1-out(u),de=-(2*(1-u))/.2*(u<1?1:0),x=X0+s.ux*s.r*e,y=Y0-o.z-(s.h-o.z)*e,an=Math.atan2(sy-(s.h-o.z)*de,sx+s.ux*s.r*de),fr=S['f'+(((q.t*15|0)+s.s)%3)],w=fr[2]*f*(.55+.45*cl(0,1,q.t/.1));
    s.an=an;s.f=f;
    s.dense=dense;
    if(o.lq<2&&near*dense<.6&&o.time-s.t>.05+.055*dense){s.t=o.time;s.n++;add({k,p:'t'+(s.n&1),t:o.time,l:.26-.12*dense,x:x-Math.cos(an)*w*.55+o.cx,y:y-Math.sin(an)*w*.55+(s.n%3-1)*3+o.cy,f,an})}
    if(o.lights)o.lights.push([x,y,30,LIT[k],.16]);turn(c,i,fr,x,y,w,o.a*(1-dense*(.14+.52*near)),an,.62,.5);return true};
  /* it struck the hero (P) or, soft, something let the blow pass */
  X.hit=(q,time,soft)=>{const s=q.ms;if(!X.on||!s)return;const k=kind(q.m);
    // Coalesce only the matching bursts already being drawn at the hero.
    if(s.dense>.5)for(let j=FX.length-1;j>=0;j--){
      const e=FX[j];if(time-e.t>=.06)break;
      if(e.hero&&e.k===k&&time>=e.t){e.f=Math.max(e.f,s.f*(soft?.6:1));return}
    }
    add({k,p:'h',t:time,l:.3,hero:1,an:s.an,f:s.f*(soft?.6:1)})};
  /* what is left in the air: gathers, scraps, bursts. hx,hy = the hero's middle on screen, ox,oy = the camera, so a scrap stays where it was left */
  X.after=(c,time,hx,hy,ox,oy)=>{if(!FX.length)return;c.save();for(let j=FX.length-1;j>=0;j--){const e=FX[j],u=(time-e.t)/e.l;if(!(u>=0&&u<1)){FX.splice(j,1);continue}const i=IM[e.k],S=T[e.k];if(!i||!i.ok)continue;
      if(e.p=='h'){const n=u<.24?0:u<.6?1:2,t=S['h'+n],up=UP[e.k],g=e.f*(up?.8:1)*(n?.72+.26*u:.62+u),a=n==0?1:n<2?.92:.85*(1-(u-.6)/.4);if(up)put(c,i,t,hx,hy+16,t[2]*g*(Math.cos(e.an)<0?1:1),a,0,.5,.92);else turn(c,i,t,hx,hy,t[2]*g,a,e.an,n?.44:.5,.5)}
      else if(e.p=='g'){const t=S.g;put(c,i,t,e.x-ox,e.y-oy,t[2]*e.f*(.45+.6*out(u)),u<.5?1:2-2*u,(e.a?-1:1)*u*.9,.5,.5)}
      else{const t=S[e.p];turn(c,i,t,e.x-ox,e.y-oy+u*4,t[2]*e.f*(.62-.2*u),.75*(1-u),e.an,.5,.5)}}c.restore()};
  /* the cursed ground: x,y its middle on screen, rx = the real half width of the circle (its height is half of that), u 0..1 until it strikes */
  X.curse=(c,q,x,y,rx,u,t,time)=>{if(!X.on)return false;const i=get('curse');
    if(!i){
      if(!window.SPACE?.combat42?.())return false;
      // Show the real danger boundary immediately, even on a cache miss.
      // Use the same closing radius as the painted ring while it decodes.
      c.save();c.translate(x,y);c.scale(1,.5);
      c.globalAlpha=Math.min(1,.28+t/.16);
      c.fillStyle='rgba(70,28,110,.26)';c.strokeStyle='rgba(211,164,255,.8)';c.lineWidth=2;
      c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();c.stroke();
      c.globalAlpha*=.5;c.beginPath();c.arc(0,0,rx*(1-.72*u*u),0,Math.PI*2);c.stroke();
      c.restore();return true;
    }
    const[cx,cy,cr]=C.c,r=C.ring,k=rx/cr,fa=cl(0,1,t/.16),late=cl(0,1,(u-.8)/.2);
    const ring=(z,a,an)=>{c.save();c.translate(x,y);c.scale(z*k,z*k*.5);c.rotate(an);c.globalAlpha=a;c.drawImage(i,r[0],r[1],r[2],r[3],-cx,-cy,r[2],r[3]);c.restore()};
    c.save();/* the ground inside darkens */c.fillStyle='rgb(22,12,34)';c.globalAlpha=fa*(.16+.2*u);c.beginPath();c.ellipse(x,y,rx*.95,rx*.475,0,0,6.283);c.fill();
    /* the shadow is drawn inwards, faster and faster: how far it has come tells how much time is left */ring(1-.72*u*u,fa*(.3+.25*u),-time*1.5-q.sd);
    ring(1,fa*(.82+.18*late),time*.7+q.sd);if(late){c.globalCompositeOperation='lighter';ring(1,.5*late,time*.7+q.sd)}c.restore();return true};
  X.thorns=(x,y,r,time)=>{if(!X.on||!IM.curse||!IM.curse.ok)return false;
    const last=TH[TH.length-1];
    if(last&&last.t===time&&last.x===x&&last.y===y&&last.r===r&&window.SPACE?.combat42?.())return true;
    TH.push({x,y,r,t:time});return true};
  const TH=[];
  /* the thorns that shoot up round the rim when the curse closes; back to front, on the ground, under every body */
  X.ground=(c,time,iso)=>{for(let j=TH.length-1;j>=0;j--){const e=TH[j],u=(time-e.t)/.5;if(!(u>=0&&u<1)){TH.splice(j,1);continue}const i=IM.curse,[X0,Y0]=iso(e.x,e.y),rx=e.r*45.25,g=u<.18?out(u/.18):1-.35*cl(0,1,(u-.45)/.55),a=u<.45?1:1-(u-.45)/.55;c.save();
      for(const n of[6,5,7,4,0,3,1,2]){const an=n/8*6.283+.08,s=C['s'+(n*3&3)],w=s[2]*.24*(n&1?.85:1.05),h=w*s[3]/s[2]*g,px=X0+Math.cos(an)*rx*.8,py=Y0+Math.sin(an)*rx*.4;c.globalAlpha=a;c.save();c.translate(px,py+2);if(Math.cos(an)>0)c.scale(-1,1);c.drawImage(i,s[0],s[1],s[2],s[3],-w/2,-h,w,h);c.restore()}c.restore()}};
  X.kind=kind;X.info=()=>({fx:FX.length,sheets:Object.keys(IM).filter(k=>IM[k].ok)})})();
