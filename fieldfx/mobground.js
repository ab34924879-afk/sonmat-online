/* B-136 몬스터 스킬 바닥: every ground attack used the same drawn circle. Now the ground itself breaks, in the way of the monster that breaks it.
   ?mground=0 is the old look, MGRND.set(0|1) switches while running (for comparisons). Pictures only: where it strikes, how far, when, and how hard stay the game's own
   (index.html mobSkill), nothing here uses the game's random numbers or goes over the network.
   zone    slam, leap, nova, rock: the ground tears open from the middle and reaches the rim exactly when the blow lands; the rim is the real rim of the danger
   burst   the blow: pieces shoot up round the rim, on the ground, under every body
   call    summon: the ground stirs under the boss, without a rim since it cannot hurt
   One sheet per nature (art/field/mg_*.webp, tools/build_mobground.py), loaded when a monster that needs it first gives chase; until then the old look stands in.
   Every piece is one drawImage: no gradients, blurs or filters per frame. */
(()=>{'use strict';
  const T={stone:{ring:[0,0,560,563],g:[0,567,480,473],u0:[0,1044,91,189],u1:[95,1044,107,190],u2:[206,1044,111,190],u3:[321,1044,109,189],c:[277.7,284.4,274.8]},sand:{ring:[0,0,560,579],g:[0,583,480,479],u0:[0,1066,79,191],u1:[83,1066,90,190],u2:[177,1066,80,190],u3:[261,1066,87,191],c:[280.9,289.4,280.3]},lava:{ring:[0,0,560,558],g:[0,562,480,465],u0:[0,1031,105,191],u1:[109,1031,108,190],u2:[221,1031,119,190],u3:[344,1031,108,190],c:[276.7,285.1,272.3]},grave:{ring:[0,0,560,567],g:[0,571,480,498],u0:[0,1073,103,190],u1:[107,1073,125,190],u2:[236,1073,111,191],u3:[351,1073,118,190],c:[279.5,285.8,278.3]},frost:{ring:[0,0,560,562],g:[0,566,480,443],u0:[0,1013,104,190],u1:[108,1013,109,190],u2:[221,1013,111,191],u3:[336,1013,117,191],c:[276.9,284.7,258.0]},root:{ring:[0,0,560,558],g:[0,562,480,476],u0:[0,1042,93,191],u1:[97,1042,102,189],u2:[203,1042,110,190],u3:[317,1042,93,189],c:[277.8,279.8,270.3]},beast:{ring:[0,0,560,563],g:[0,567,480,483],u0:[0,1054,109,191],u1:[113,1054,104,191],u2:[221,1054,108,190],u3:[333,1054,116,191],c:[278.9,282.9,274.4]},war:{ring:[0,0,560,547],g:[0,551,480,481],u0:[0,1036,81,191],u1:[85,1036,95,190],u2:[184,1036,90,191],u3:[278,1036,102,190],c:[280.4,276.6,264.9]},spirit:{ring:[0,0,560,547],g:[0,551,480,481],u0:[484,551,76,191],u1:[0,1036,77,191],u2:[81,1036,87,190],u3:[172,1036,89,189],c:[278.7,274.6,273.1]},crystal:{ring:[0,0,560,550],g:[0,554,480,483],u0:[0,1041,113,190],u1:[117,1041,112,190],u2:[233,1041,122,190],u3:[359,1041,109,190],c:[275.2,278.0,254.7]}};
  const OF={igolem:'stone',sgolem:'stone',tgolem:'stone',gtroll:'stone',sworm:'sand',mummy:'sand',kscorp:'sand',mgolem:'lava',lslime:'lava',ogolem:'crystal',flord:'lava',skull2:'lava',gskel:'grave',
      wwalpha:'beast',wwolf:'beast',wwaxe:'beast',wwspear:'beast',dwolf:'beast',dbear:'beast',orc:'war',orcw:'war',orcl:'war',bogel:'root',bogm:'root',ggrd:'spirit',gking:'spirit',rgolem:'spirit',sboss:'crystal',fcminer:'crystal'},
    /* sand goes on turning, everything else stays where it broke */TURN={sand:1.6},USE=['slam','leap','nova','rock','summon'];
  const X=window.MGRND={on:!/[?&]mground=0\b/.test(location.search)},IM={},SEEN=new Set(),B=[];let at=0,busy=0,now=0;const CALL=new Map(),cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u),hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  X.set=v=>{X.on=!!v;B.length=0;CALL.clear()};
  const kind=m=>OF[m.type]||(m.t.frost?'frost':m.t.abyss?'grave':'stone');
  /* kept as a decoded bitmap, so no frame ever waits for the picture to be unpacked again */
  const get=n=>{let i=IM[n];if(!i){i=IM[n]={ok:0,p:null};const g=new Image();g.onload=()=>{const done=p=>{i.p=p;i.ok=1};if(window.createImageBitmap)createImageBitmap(g).then(done,()=>done(g));else done(g)};g.src='art/field/mg_'+n+'.webp?v=1'}return i.ok?i.p:null};
  X.warm=(m,sk)=>{if(!X.on||SEEN.has(m.type))return;SEEN.add(m.type);if(sk&&sk.some(k=>USE.includes(k)))get(kind(m));if(sk&&sk.includes('rock'))get('rock')};
  /* a flat picture on the ground, its point cx,cy on x,y, k = scale, turned by an before it is laid down */
  const flat=(c,i,s,cx,cy,x,y,k,an,a)=>{if(a<=.01)return;c.save();c.translate(x,y);c.scale(k,k*.5);c.rotate(an);c.globalAlpha=a>1?1:a;c.drawImage(i,s[0],s[1],s[2],s[3],-cx,-cy,s[2],s[3]);c.restore()};
  /* rx = the real half width of the danger on screen, u 0..1 until it strikes, t seconds since it opened */
  X.zone=(c,q,x,y,rx,u,t,time)=>{if(!X.on)return false;const n=kind(q.m),i=get(n);if(!i)return false;const S=T[n],r=S.c[2],fa=cl(0,1,t/.14),late=cl(0,1,(u-.8)/.2),w=time*(TURN[n]||0),g=S.g,gs=.3+.7*u,ro=q.sd+w,gk=rx*2/Math.max(g[2],g[3]);
    /* off the screen: nothing to draw */const V=c.canvas,tf=c.getTransform();if(x+rx<0||y+rx*.5<0||(x-rx)*tf.a+tf.e>V.width||(y-rx*.5)*tf.d+tf.f>V.height)return true;
    if(time!==at){at=time;busy=now;now=0}now++;
    c.save();flat(c,i,g,g[2]/2,g[3]/2,x,y,gk*gs,ro*1.1,fa*(.7+.3*u));flat(c,i,S.ring,S.c[0],S.c[1],x,y,rx/r,ro,fa*(.62+.38*u));
    /* the last flash only while few strike at once */if(late&&busy<5){c.globalCompositeOperation='lighter';flat(c,i,S.ring,S.c[0],S.c[1],x,y,rx/r,ro,.45*late)}c.restore();return true};
  /* the blow lands: x,y,r in tiles */
  X.burst=(m,x,y,r,time,sm)=>{if(!X.on)return false;const n=kind(m);if(!IM[n]||!IM[n].ok)return false;if(B.length>11)B.shift();B.push({n,x,y,r,t:time,sm,s:(x*7.3+y*3.1)%50});return true};
  X.call=(m,u,time)=>{if(!X.on||!IM[kind(m)]||!IM[kind(m)].ok)return false;CALL.set(m,{t:time,u});return true};
  X.ground=(c,time,iso)=>{
    for(const[m,o]of CALL){if(time-o.t>.12||m.dead){CALL.delete(m);continue}const n=kind(m),g=T[n].g,[x,y]=iso(m.x,m.y);c.save();flat(c,IM[n].p,g,g[2]/2,g[3]/2,x,y,150/g[2]*(.3+.7*out(o.u)),time*(TURN[n]||0)+m.ph,.85*cl(0,1,o.u*5));c.restore()}
    for(let j=B.length-1;j>=0;j--){const e=B[j],t=time-e.t,L=.62;if(!(t>=0&&t<L)){B.splice(j,1);continue}const i=IM[e.n].p,S=T[e.n],g=S.g,[x,y]=iso(e.x,e.y),rx=e.r*45.25,a=1-cl(0,1,(t-.2)/(L-.2));c.save();
      flat(c,i,g,g[2]/2,g[3]/2,x,y,rx*2/Math.max(g[2],g[3]),e.s,a);
      /* rows from the middle to the rim, the outer one a moment later; far ones first */const rows=e.sm?[[3,.45,0]]:B.length>6?[[6,.84,0]]:e.r>3?[[6,.4,0],[9,.66,.05],[13,.9,.1]]:[[4,.4,0],[8,.84,.04]],h0=e.sm?26:cl(34,58,20+e.r*13),P=[];
      for(const[k,d,w]of rows){const v=t-w;if(v<=0)continue;const up=v<.1?out(v/.1):1-.4*cl(0,1,(v-.24)/.32),al=1-cl(0,1,(v-.24)/.3);if(al<=0)continue;for(let q=0;q<k;q++){const z=hash(e.s+q*3.7+k),an=(q+z*.5)/k*6.283+k;P.push([y+Math.sin(an)*rx*d*.5,x+Math.cos(an)*rx*d,'u'+(q*3+k&3),h0*(.7+.5*z)*(d<.5?.75:1)*up,al,z>.5])}}
      P.sort((p,q)=>p[0]-q[0]);for(const[py,px,n,h,al,f]of P){const s=S[n],w=h*s[2]/s[3];c.globalAlpha=al;if(f){c.save();c.translate(px,0);c.scale(-1,1);c.drawImage(i,s[0],s[1],s[2],s[3],-w/2,py-h+3,w,h);c.restore()}else c.drawImage(i,s[0],s[1],s[2],s[3],px-w/2,py-h+3,w,h)}c.restore()}};
  /* the stones a golem lifts and hurls: r = the old stone's half width. art/field/mg_rock.webp, tools/build_mobrock.py */
  const RK={tgolem:1,mgolem:2,ogolem:3,rgolem:4,iglem:4,igolem:5};
  X.rock=(c,m,i,x,y,r,t)=>{const im=X.on&&get('rock');if(!im)return false;const w=r*2.7;c.save();c.translate(x,y);c.rotate((i%2?-1:1)*t*(.8+i*.3)+i);c.drawImage(im,(RK[m.type]||0)*96,(i%2)*96,96,96,-w/2,-w/2,w,w);c.restore();return true};
  X.info=()=>({b:B.length,sheets:Object.keys(IM).filter(k=>IM[k].ok)})})();
