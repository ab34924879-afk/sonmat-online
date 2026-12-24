/* B-125 기사 방패치기 이펙트 (?knightfx=1, off by default until the owner approves it). Pictures only: the push, damage, reach and the moment of the blow stay the game's own
   (SK40 bash in index.html), nothing here uses the game's random numbers, adds a light or goes over the network.
   drive   the drawn shield leaves a faint after-image of its worn rim, and a thin front of pushed air runs from it to the struck body
   blow    a short lopsided smear of light where the shield meets the body, one broken shock behind it, three small bits of steel
   push    low dust under the struck monster and along the ground it is driven over
   Every piece is one painted sprite of art/field/bashfx.webp (tools/build_bashfx.py). */
(()=>{
  if(!/[?&]knightfx=1\b/.test(location.search))return;
  const T={w0:[0,0,56,97],w1:[60,0,56,98],rim:[120,0,64,105],hit:[188,0,112,95],d0:[304,0,128,67],d1:[0,109,128,62],d2:[132,109,128,61],d3:[264,109,128,55],s0:[396,109,40,34],s1:[440,109,40,31],s2:[0,175,36,22],s3:[40,175,36,21]};
  const im=new Image();let ok=false;im.onload=()=>{ok=true};im.src='art/field/bashfx.webp?v=1';
  const cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u);
  /* the middle of the drawn shield (frame 0 of knight_*_w1h_attack8.webp), px from the feet; rows S,SW,W,NW,N,NE,E,SE */
  const SH={m:[[10,-28],[7,-28],[2,-26],[-5,-29],[-11,-28],[-8,-41],[9,-35],[10,-35]],f:[[9,-31],[6,-35],[2,-33],[-8,-37],[-9,-31],[-7,-45],[9,-41],[12,-36]]};
  /* one sprite, w px wide in the game, its middle on x, y, turned by an (its top stays up when it flies to the left) */
  function put(ctx,n,x,y,w,a,an=0,sy=1){if(a<=.01)return;const t=T[n],h=w*t[3]/t[2];ctx.save();ctx.translate(x,y);if(an)ctx.rotate(an);if(Math.cos(an)<-.01)sy=-sy;if(sy!==1)ctx.scale(1,sy);ctx.globalAlpha=a;ctx.drawImage(im,t[0],t[1],t[2],t[3],-w/2,-h/2,w,h);ctx.restore()}
  const flat=(ctx,n,x,y,w,a,flip)=>{if(a<=.01)return;const t=T[n],h=w*t[3]/t[2];ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.globalAlpha=a;ctx.drawImage(im,t[0],t[1],t[2],t[3],-w/2,-h*.86,w,h);ctx.restore()};
  window.BASHFX={ready:()=>ok,
    /* t seconds since the press (the blow lands at .15); X,Y the knight's feet, dx,dy the way of the blow on screen, dist px to the struck body, to: where the blow shows when that body is hidden (px from the feet), k size */
    drive(ctx,t,X,Y,dx,dy,g,d,dist,k,to){const s=SH[g=='f'?'f':'m'][((d%8)+14)%8],p=out(cl(0,1,t/.15)),bx=X+s[0],by=Y+s[1],an=Math.atan2(dy,dx),L=Math.max(8,dist-6);
      if(t<.19)put(ctx,'rim',bx+dx*7*p,by+dy*7*p,17*k,.5*cl(0,1,t/.05)*(t<.13?1:1-(t-.13)/.06),0,dx<-.05?1:1.0001);
      /* the front stands on the shield's face for the first 50 ms, so the eye takes the shield and not the sword as its source, then runs to the middle of the body */
      const fx=bx+dx*4,fy=by+dy*4,u=Math.pow(cl(0,1,(t-.05)/.105),1.4);if(t<.21){const x=fx+(X+(to?to[0]:dx*L)-fx)*u,y=fy+(Y+(to?to[1]:dy*L-24)-fy)*u;put(ctx,'w0',x,y,(13+4*u)*k,.85*cl(.35,1,t/.03)*(t<.16?1:1-(t-.16)/.05),an,.95)}},
    /* t seconds since the blow; X,Y the struck body's feet */
    blow(ctx,t,X,Y,dx,dy,k){const an=Math.atan2(dy,dx),x=X-dx*5,y=Y-24-dy*5;
      if(t<.12){const e=out(t/.12);put(ctx,'hit',x+dx*4*e,y+dy*4*e,(30+9*e)*k,t<.06?1:1-(t-.05)/.07,an)}
      if(t>.02&&t<.2){const u=(t-.02)/.18,e=out(u);put(ctx,'w1',x+dx*(3+11*e),y+dy*(3+11*e),(14+6*e)*k,.75*(1-u),an)}
      if(t<.34)for(let i=0;i<3;i++){const v=t/.34,q=an+[-.75,.55,-.15][i],r=(6+[17,14,21][i]*out(v)),px=x+Math.cos(q)*r,py=y+Math.sin(q)*r*.8-7*v+30*v*v;put(ctx,'s'+(i+(X&1)),px,py,[8,7,6][i]*k,v<.6?1:1-(v-.6)/.4,q+(i&1?4:-3.4)*v)}},
    /* dust under the push: t since the blow, A..B the ground the monster is driven over */
    dust(ctx,t,ax,ay,bx,by,k){const f=bx<ax;for(let i=0;i<3;i++){const s=t-i*.045;if(s<0||s>.42)continue;const u=s/.42,q=i/2;flat(ctx,'d'+[0,3,2][i],ax+(bx-ax)*q+(f?-3:3)*u,ay+(by-ay)*q+3-2*u,([19,17,23][i]+9*out(u))*k,.62*cl(0,1,s/.04)*(1-u),f)}}
  }})();
