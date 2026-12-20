/* b419 화살 그림: the flying arrow, painted once into small sprites and then only stamped and rotated each frame.
   Thin and long like the bows the heroes carry: a walnut shaft, a slim steel leaf head on a gold binding,
   ivory feathers with olive bars (the elf's colours), and a soft air streak behind it.
   Monster arrows get their own crude look (dark shaft, crow feathers, rough iron head).
   Cost per arrow: a shadow, a streak and the arrow itself = 3 drawImage calls, no gradients built per frame. */
(()=>{
  const S=4;/* sprites are painted at 4x so they stay sharp on phones (DPR 2) and when zoomed in */
  /* arrow sprite frame in screen px: tip at +13, nock at -19, 0 = middle (the old arrow's centre) */
  const X0=-20,X1=14,Y0=-4.5,Y1=4.5;
  const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*S);c.height=Math.ceil(h*S);const x=c.getContext('2d');x.scale(S,S);f(x);return c};
  const PAL={
    elf:{sh:['#e2bd86','#a8743f','#5b3519'],line:'rgba(28,16,8,.85)',wrap:'#d8b45a',wrapD:'#7a5a1c',fe:['#f3eed8','#c9cf9c'],feD:['#b9b893','#87905e'],bar:'rgba(104,118,56,.75)',feEdge:'rgba(60,62,30,.8)',
      hd:['#ffffff','#c8d2da'],hdD:['#86919b','#4e5660'],hdLine:'rgba(18,22,28,.9)',nock:'#3b2a1a'},
    mob:{sh:['#a88c68','#6c5539','#3a2b1c'],line:'rgba(14,10,6,.9)',wrap:'#6a5a44',wrapD:'#3a2e22',fe:['#4c4741','#2f2b27'],feD:['#2c2824','#1a1715'],bar:'rgba(120,40,30,.6)',feEdge:'rgba(8,6,4,.9)',
      hd:['#d2c1a6','#9a8670'],hdD:['#6e5a46','#46382a'],hdLine:'rgba(10,8,6,.95)',nock:'#1e1712'}
  };
  function paint(k){const p=PAL[k];
    return mk(X1-X0,Y1-Y0,x=>{x.translate(-X0,-Y0);x.lineJoin='round';x.lineCap='round';const rr=(a,b,w,h,r)=>{x.beginPath();if(x.roundRect)x.roundRect(a,b,w,h,r);else x.rect(a,b,w,h)};
      const feather=(sgn,cols)=>{/* one vane in profile: rooted on the shaft, tallest at the back, swept toward the head */
        x.beginPath();x.moveTo(-9.4,0);x.quadraticCurveTo(-12.6,sgn*.85,-15.6,sgn*2.5);x.quadraticCurveTo(-17.2,sgn*2.95,-17.9,sgn*2.4);x.lineTo(-17.2,sgn*.45);x.lineTo(-17,0);x.closePath();
        const g=x.createLinearGradient(-9.4,0,-17.6,0);g.addColorStop(0,cols[0]);g.addColorStop(1,cols[1]);x.fillStyle=g;x.fill();
        x.save();x.clip();/* barred pattern and fine barbs: the painted look */
        x.fillStyle=p.bar;for(const bx of[-12.4,-14.5,-16.5]){x.beginPath();x.moveTo(bx,0);x.lineTo(bx-.55,0);x.lineTo(bx-1.75,sgn*3.2);x.lineTo(bx-1.2,sgn*3.2);x.closePath();x.fill()}
        x.strokeStyle=sgn<0?(k=='mob'?'rgba(210,190,168,.42)':'rgba(255,255,255,.35)'):'rgba(0,0,0,.18)';x.lineWidth=.12;x.beginPath();for(let bx=-9.8;bx>-17.8;bx-=.42){x.moveTo(bx,0);x.lineTo(bx-1.5,sgn*3.2)}x.stroke();x.restore();
        x.strokeStyle=p.feEdge;x.lineWidth=.32;x.beginPath();x.moveTo(-9.4,0);x.quadraticCurveTo(-12.6,sgn*.85,-15.6,sgn*2.5);x.quadraticCurveTo(-17.2,sgn*2.95,-17.9,sgn*2.4);x.lineTo(-17.2,sgn*.45);x.stroke()};
      feather(1,p.feD);
      /* shaft: thin, lit from above */
      x.fillStyle=p.line;rr(-18.6,-.95,25.4,1.9,.8);x.fill();
      {const g=x.createLinearGradient(0,-.62,0,.62);g.addColorStop(0,p.sh[0]);g.addColorStop(.45,p.sh[1]);g.addColorStop(1,p.sh[2]);x.fillStyle=g;x.fillRect(-18.2,-.62,24.6,1.24)}
      x.strokeStyle=k=='mob'?'rgba(238,214,180,.62)':'rgba(255,240,210,.35)';x.lineWidth=k=='mob'?.26:.16;x.beginPath();x.moveTo(-9,-.38);x.lineTo(5.6,-.38);x.stroke();/* grain glint (b420: a little stronger on the dark monster shaft so it reads on dark ground) */
      feather(-1,p.fe);
      /* nock: a darker cap with the string notch */
      x.fillStyle=p.nock;rr(-19.3,-1.05,1.6,2.1,.5);x.fill();x.fillStyle='rgba(255,255,255,.18)';x.fillRect(-19.1,-.85,1.1,.35);
      /* thread bindings behind the feathers and behind the head */
      const wrap=(a,b)=>{x.fillStyle=p.wrapD;x.fillRect(a,-.95,b-a,1.9);x.fillStyle=p.wrap;for(let q=a+.1;q<b;q+=.45)x.fillRect(q,-.9,.26,1.1)};
      wrap(-9.6,-8.5);wrap(4.9,6.3);
      /* head: slim steel leaf, a lit upper face and a shaded lower face with a raised ridge */
      const leaf=()=>{x.beginPath();x.moveTo(6.1,-.62);x.quadraticCurveTo(7.6,-1.75,9.4,-1.45);x.quadraticCurveTo(11.6,-.9,13.6,0);x.quadraticCurveTo(11.6,.9,9.4,1.45);x.quadraticCurveTo(7.6,1.75,6.1,.62);x.closePath()};
      const crude=()=>{x.beginPath();x.moveTo(6.1,-.8);x.lineTo(7.4,-2);x.lineTo(13.4,0);x.lineTo(7.4,2);x.lineTo(6.1,.8);x.closePath()};
      const head=k=='mob'?crude:leaf;
      head();x.strokeStyle=p.hdLine;x.lineWidth=.7;x.stroke();
      x.save();head();x.clip();
      {const g=x.createLinearGradient(6,0,13.4,0);g.addColorStop(0,p.hd[1]);g.addColorStop(.6,p.hd[0]);g.addColorStop(1,p.hd[1]);x.fillStyle=g;x.fillRect(6,-3,8,3)}
      {const g=x.createLinearGradient(6,0,13.4,0);g.addColorStop(0,p.hdD[1]);g.addColorStop(1,p.hdD[0]);x.fillStyle=g;x.fillRect(6,0,8,3)}
      x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=.22;x.beginPath();x.moveTo(7,-.08);x.lineTo(13,-.02);x.stroke();/* ridge */
      x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=.2;x.beginPath();x.moveTo(7.4,-1.2);x.quadraticCurveTo(9.8,-1.25,12.8,-.35);x.stroke();/* edge bevel */
      if(k=='mob'){x.fillStyle='rgba(110,52,24,.35)';for(const[a,b,r]of[[8.2,.9,.6],[9.6,-1,.45],[7.4,-.6,.4]]){x.beginPath();x.arc(a,b,r,0,6.283);x.fill()}}
      x.restore();
      x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(9.6,-.7,.28,0,6.283);x.fill();/* specular spark */
    })}
  /* tapered air streak, head end at the right edge of the sprite (white for plain arrows, mint-cyan for skill arrows) */
  function streak(c,a0,core){return mk(64,6,x=>{const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(.7,`rgba(${c},${a0*.6})`);g.addColorStop(1,`rgba(${c},${a0})`);
    x.fillStyle=g;x.beginPath();x.moveTo(0,3);x.quadraticCurveTo(40,1.2,64,.9);x.lineTo(64,5.1);x.quadraticCurveTo(40,4.8,0,3);x.fill();
    if(core){const g2=x.createLinearGradient(16,0,64,0);g2.addColorStop(0,`rgba(${core},0)`);g2.addColorStop(1,`rgba(${core},.9)`);x.strokeStyle=g2;x.lineWidth=.7;x.beginPath();x.moveTo(16,3);x.lineTo(64,3);x.stroke()}})}
  const shadowSpr=()=>mk(32,8,x=>{const g=x.createRadialGradient(16,4,0,16,4,16);g.addColorStop(0,'rgba(10,8,6,.55)');g.addColorStop(1,'rgba(10,8,6,0)');x.fillStyle=g;x.save();x.scale(1,.25);x.beginPath();x.arc(16,16,16,0,6.283);x.fill();x.restore()});
  let C=null;const get=()=>C||(C={elf:paint('elf'),mob:paint('mob'),air:streak('255,252,240',.42,'255,255,255'),wind:streak('120,225,255',.75,'230,255,255'),sh:shadowSpr()});
  const W=X1-X0,H=Y1-Y0;
  const AF={
    /* X,Y: screen spot of the arrow's middle; an: screen angle; Y0g: the ground under it (for the shadow);
       o.k 'elf' or 'mob', o.sk skill arrow (wind wrapped), o.t seconds since loosed, o.lq quality (0 high .. 2 low), o.time clock */
    fly(ctx,X,Y,an,Yg,o){const c=get(),t=o.t||0,lq=o.lq||0,sk=o.sk;
      if(lq<2&&Yg!=null){const pa=ctx.globalAlpha;ctx.globalAlpha=pa*.34;ctx.save();ctx.translate(X,Yg);ctx.rotate(Math.atan2(Math.sin(an)*.5,Math.cos(an)));ctx.drawImage(c.sh,-13,-2.2,26,4.4);/* b420 a lighter, slimmer shadow so it never reads as a separate floating blob */ctx.restore();ctx.globalAlpha=pa}
      ctx.save();ctx.translate(X,Y);ctx.rotate(an);
      /* the streak grows over the first few frames, so it never shows ahead of the bow */
      const tl=Math.min(1,t/.09)*(sk?34:24);
      if(tl>1){if(sk){ctx.globalCompositeOperation='lighter';ctx.drawImage(c.wind,-18-tl,-3.2,tl+6,6.4);
          if(lq<2){const ph=(o.time||0)*26;ctx.strokeStyle='rgba(150,238,255,.55)';ctx.lineWidth=.9;for(let j=0;j<2;j++){ctx.beginPath();for(let u=0;u<=6;u++){const xx=-14-u*3.2,yy=Math.sin(ph+j*3.14+u*.9)*(.7+u*.28);u?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}}
          ctx.globalCompositeOperation='source-over'}
        else ctx.drawImage(c.air,-17-tl,-1.6,tl+4,3.2)}
      ctx.drawImage(o.k=='mob'?c.mob:c.elf,X0,Y0,W,H);
      if(sk){ctx.globalCompositeOperation='lighter';const pa=ctx.globalAlpha;ctx.globalAlpha=pa*.8;ctx.drawImage(c.wind,2,-2.4,14,4.8);ctx.globalAlpha=pa;ctx.globalCompositeOperation='source-over'}
      ctx.restore()},
    /* arrow rain: the same arrow falling, tip at hx,hy, pointing along an */
    fall(ctx,hx,hy,an,sc){const c=get();ctx.save();ctx.translate(hx,hy);ctx.rotate(an);ctx.scale(sc,sc);ctx.translate(-13.4,0);ctx.drawImage(c.elf,X0,Y0,W,H);ctx.restore()},
    sprites:get
  };
  window.ARROWFX=AF;
})();
