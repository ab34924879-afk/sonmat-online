/* 견습 모험가의 무기별 스킬 그림: 질풍의 화살(활)과 에너지 볼트(지팡이). 그림만 그린다. 날아가는 길, 속도, 사거리, 맞는 때, 피해는 게임 값 그대로이고
   게임의 난수를 쓰지 않으며 서버로 아무것도 보내지 않는다. 선명한 선과 짙은 밑선으로 그리고 번지는 빛은 쓰지 않는다.
   질풍의 화살: 시위를 당기는 동안 바람 줄기가 활로 모여들고(gather), 바람 한 줄기를 두른 굵은 화살 한 발이 날아가(arrow) 맞은 곳에서 앞으로 터진다(gust).
   에너지 볼트: 지팡이 수정에서 나간 푸른 결정 화살이 전기 줄기를 끌고 날아가(bolt) 맞은 몸통에서 짧게 깨진다(pop). 평타의 청록빛 짧은 불꽃과 색, 크기, 모양이 다르다. */
(()=>{
  const S=4,WIND='172,240,196',WCORE='250,255,246',WDARK='16,34,24',EN='120,140,255',ECORE='244,246,255',EDARK='18,16,52',ELITE='190,200,255';
  const FX=[],MAXFX=10;let G=null;
  const dim=()=>1-.08*(window.DAYNIGHT&&+DAYNIGHT.k||0);
  const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const x=c.getContext('2d');x.scale(S,S);x.lineCap='round';x.lineJoin='round';f(x);return c};
  let C=null;const get=()=>C||(C={
    /* 74 x 18: 화살대를 한 번만 감는 바람 한 줄기. 화살보다 어둡고 가늘어 화살이 먼저 보인다. 두 장을 번갈아 찍는다 */
    wind:[0,1].map(p=>mk(74,18,x=>{for(const[w,c,a]of[[2.4,WDARK,.35],[1.4,WIND,.8]])for(let i=0;i<34;i++){const f=q=>[2+q*62,9+Math.sin(q*6.283*1.05+p*3.14)*(6.4-3*q)],u=i/34;
      x.strokeStyle=`rgba(${c},${a*Math.min(1,u*1.6)})`;x.lineWidth=w*(.3+.7*u);x.beginPath();x.moveTo(...f(u));x.lineTo(...f((i+1)/34));x.stroke()}})),
    /* 60 x 8: 화살 뒤로 곧게 남는 바람 자국 */
    tail:mk(60,8,x=>{const w=(h,c,a)=>{const g=x.createLinearGradient(0,0,60,0);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(.55,`rgba(${c},${a*.5})`);g.addColorStop(1,`rgba(${c},${a})`);x.fillStyle=g;x.beginPath();x.moveTo(0,4);x.lineTo(60,4-h);x.lineTo(60,4+h);x.closePath();x.fill()};w(2.6,WDARK,.4);w(1.8,WIND,.8);w(.7,WCORE,.8)}),
    /* 34 x 18: 길쭉한 결정 모양의 에너지 화살 */
    bolt:mk(34,18,x=>{const P=(f,p)=>{x.fillStyle=f;x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill()};
      P(`rgba(${EDARK},.7)`,[[34,9],[24,2.6],[0,9],[24,15.4]]);P('#7a88ff',[[32.6,9],[24,3.8],[3,9]]);P('#4c56e0',[[32.6,9],[24,14.2],[3,9]]);P('#ccd6ff',[[31.6,9],[24,5],[10,8.6]]);P('#98a6ff',[[31.6,9],[24,12.4],[12,9.2]]);P(`rgb(${ECORE})`,[[31,9],[24.5,6.4],[11,9],[24.5,11.4]]);
      x.strokeStyle='#fff';x.lineWidth=.6;x.beginPath();x.moveTo(8,8.2);x.lineTo(24,4.2);x.lineTo(31.6,8.6);x.stroke()}),
    /* 40 x 18: 뒤로 끌리는 번개 줄기, 두 장 */
    arc:[0,1].map(p=>mk(40,18,x=>{const Z=p?[[39,9],[31,4],[25,11],[16,5],[9,9],[1,7]]:[[39,9],[32,14],[24,6],[17,13],[8,8],[1,11]];for(const[w,c,a]of[[3.4,EDARK,.5],[1.9,EN,1],[.8,ECORE,1]])for(let i=1;i<Z.length;i++){x.strokeStyle=`rgba(${c},${a*(1-(i-1)/6)})`;x.lineWidth=w*(1-(i-1)/8);x.beginPath();x.moveTo(...Z[i-1]);x.lineTo(...Z[i]);x.stroke()}}))});
  const push=f=>{if(FX.length>=MAXFX)FX.shift();f.t=0;FX.push(f)};
  /* 짙은 밑선 + 색 + 흰 심의 세 겹 선 */
  const line=(x,P,w,c,k,d,al)=>{for(const[m,col,a]of[[w+1.7,d,.45],[w,c,1],[w*.42,k,1]]){x.globalAlpha=a*al*dim();x.strokeStyle=`rgb(${col})`;x.lineWidth=m;x.beginPath();x.moveTo(P[0],P[1]);P.length>4?x.quadraticCurveTo(P[2],P[3],P[4],P[5]):x.lineTo(P[2],P[3]);x.stroke()}};
  window.SQUIREFX={
    gather(P,dur){G={P,dur,t:0}},
    arrow(ctx,q,x,y,a){const c=get(),pa=ctx.globalAlpha,k=Math.floor(q.t*16)&1,L=Math.min(46,(q.bo?q.bo.far:60)+4);ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=pa*dim();
      if(L>8)ctx.drawImage(c.tail,-12-L,-4,L,8);ctx.drawImage(c.wind[k],-60,-9,74,18);if(window.ARROWFX)ctx.drawImage(ARROWFX.sprites().elf,-34,-7.5,57,15);ctx.restore()},
    gust(q,m){push({k:'gust',m,x:m.x,y:m.y,an:q.bo?q.bo.an:Math.atan2(q.vx+q.vy,(q.vx-q.vy)*2),life:.34})},
    bolt(ctx,q,x,y,a,iso){const c=get(),pa=ctx.globalAlpha,k=Math.floor(q.t*24)&1;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=pa*dim();const w=q.mw;let L=40;if(w&&w.l&&iso){const A=iso(w.x,w.y);L=Math.min(40,Math.hypot(x-A[0]-w.l[0],y-A[1]-w.l[1])-6)}/* 줄기는 수정 뒤로 나가지 않는다 */if(L>6)ctx.drawImage(c.arc[k],-8-L,-7,L,14);ctx.drawImage(c.bolt,-18,-6.5,32,13);ctx.restore()},
    pop(q,m){push({k:'pop',x:m.x,y:m.y,h:Math.min(34,((m.t&&m.t.h)||50)*.42),an:q.mw&&q.mw.o?q.mw.o[2]:0,life:.24})},
    /* hand: 활 쥔 손 (발에서 잰 화면 px) */
    draw(ctx,dt,P,iso,hand){
      if(G){const g=G;g.t+=dt;const u=g.t/g.dur;if(u>=1||P.dead||!hand)G=null;else if(g.t>.03){const A=iso(P.x,P.y),x=A[0]+hand[0],y=A[1]+hand[1];ctx.save();ctx.translate(x,y);ctx.lineCap='round';
        for(let i=0;i<4;i++){const v=(u*1.25-i*.09);if(v<=0||v>=1)continue;const n=i*1.571+v*2.2,r=26*(1-v)+3,s=.75,p=(b,q)=>[Math.cos(n+b)*q,Math.sin(n+b)*q*s];line(ctx,[...p(-.75,r+7),...p(-.35,r+5),...p(0,r)],1.7,WIND,WCORE,WDARK,Math.min(1,v*5)*Math.min(1,(1-v)*4))}
        ctx.restore()}}
      for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;const u=f.t/f.life;if(u>=1){FX.splice(i,1);continue}const e=1-(1-u)*(1-u),[X,Y]=iso(f.x,f.y);ctx.save();ctx.translate(X,Y-(f.h||26));ctx.rotate(f.an);ctx.lineCap='round';const al=Math.min(1,(1-u)*1.9);
        if(f.k=='gust'){/* 앞으로 터져 갈라지는 바람 두 겹과 뒤로 튀는 짧은 줄기 */
          for(let j=0;j<2;j++){const d=-4+(12+j*9)*e,h=(10+j*3.5)*(.55+.45*e);line(ctx,[d-6,-h,d+8-j,0,d-6,h],2.6-j*.5,WIND,WCORE,WDARK,al*(1-j*.18))}
          for(const g of[-1,1])for(const[b,l]of[[.75,16],[1.6,12]]){const r=7+16*e,c=Math.cos(b*g),s=Math.sin(b*g);line(ctx,[c*r,s*r,c*(r+l*.5)-s*3*g,s*(r+l*.5)+c*3*g,c*(r+l*(1-u*.6)),s*(r+l*(1-u*.6))],1.7,WIND,WCORE,WDARK,al)}}
        else{/* 몸통에서 짧게: 번지는 고리 한 겹과 앞쪽으로 튀는 결정 조각 다섯. 흰빛과 긴 별은 쓰지 않는다 */
          const R=5+10*e;for(const[m,col,a]of[[3.4,EDARK,.4],[1.7,EN,.95]]){ctx.globalAlpha=a*al*dim();ctx.strokeStyle=`rgb(${col})`;ctx.lineWidth=m*(1-u*.6);ctx.beginPath();ctx.ellipse(0,0,R*.8,R,0,0,6.283);ctx.stroke()}
          for(let j=0;j<5;j++){const n=[0,.75,-.75,1.75,-1.75][j],r=4+[15,13,13,10,10][j]*e,L=[5.4,4.4,4.4,3.4,3.4][j]*(1-u*.5),w=1.9*(1-u*.5);ctx.save();ctx.rotate(n);ctx.translate(r,0);for(const[g,col,a]of[[1,EDARK,.6],[0,EN,1],[-.8,ELITE,1]]){ctx.globalAlpha=a*al*dim();ctx.fillStyle=`rgb(${col})`;ctx.beginPath();ctx.moveTo(L+g,0);ctx.lineTo(0,-Math.max(.2,w+g));ctx.lineTo(-L*.6-g,0);ctx.lineTo(0,Math.max(.2,w+g));ctx.closePath();ctx.fill()}ctx.restore()}}
        ctx.restore()}}
  };
})();
