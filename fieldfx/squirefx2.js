/* 견습 기본 스킬의 새 그림 (시안): 일격필살(단검, 한손검, 양손검), 질풍의 화살, 에너지 볼트. 남녀가 같이 쓴다.
   ?sqfx=1 로 켠다 (승인 전 기본은 옛 모습). SQFX2.set(true | false) 로 켠 채 바꿔 본다.
   스킬 아이콘 다섯 개도 함께 바뀐다.
   붓으로 그린 조각 art/field/sqfx.webp (tools/build_sqfx.py) 를 찍기만 한다: 프레임마다 그라데이션, 번짐, 빛을 새로 만들지 않는다.
   그림만 바꾼다: 맞는 때, 피해, 사거리, 속도, 재사용 시간, MP는 게임 값 그대로이고 게임의 난수를 쓰지 않으며 서버로 아무것도 보내지 않는다.
   일격필살: 단검은 꿰뚫는 한 줄기, 한손검은 초승달 한 번, 양손검은 두꺼운 초승달과 흙 파편. 베는 쪽은 바라보는 8방향을 따른다. */
(()=>{'use strict';
  const O=window.SQUIREFX;if(!O)return;
  const T={great0:[0,0,190,200],great1:[194,0,190,200],great2:[388,0,190,200],great3:[582,0,190,200],great4:[776,0,190,200],cut0:[0,204,150,195],cut1:[154,204,150,195],cut2:[308,204,150,195],cut3:[462,204,150,195],cut4:[616,204,150,195],gale0:[770,204,150,195],swirl:[0,403,170,164],cage:[174,403,110,163],hit:[288,403,190,143],shatter:[482,403,200,135],dirt:[686,403,220,101],arc1:[0,571,170,79],arc0:[174,571,170,68],bolt:[348,571,160,60],wind0:[512,571,230,59],wind1:[746,571,230,59],stab:[0,654,230,51],s1:[234,654,40,37],g0:[278,654,60,37],s3:[342,654,35,32],e1:[381,654,35,31],s0:[420,654,33,29],e0:[457,654,49,28],e4:[510,654,23,28],s6:[537,654,16,27],g2:[557,654,50,26],s2:[611,654,32,25],e3:[647,654,27,25],g3:[678,654,46,22],g1:[728,654,63,21],s5:[795,654,28,19],g4:[827,654,35,18],g5:[866,654,33,17],e5:[903,654,14,17],s7:[921,654,22,14],e6:[947,654,20,14],s4:[971,654,40,12],g7:[0,709,26,12],e7:[30,709,22,12],e2:[56,709,49,11],g6:[109,709,31,10]};
  const im=new Image(),FX=[],MAX=10;let ok=false,want=/[?&]sqfx=1\b/.test(location.search),G=null;
  const load=()=>{if(!im.src){im.onload=()=>{ok=true};im.src='art/field/sqfx.webp?v=1'}};if(want)load();
  const on=()=>want&&ok,cl=(a,b,v)=>v<a?a:v>b?b:v,out=u=>1-(1-u)*(1-u);
  const dim=()=>1-.06*(window.DAYNIGHT&&+DAYNIGHT.k||0);
  /* 조각 n을 너비 w로, 그림의 (ax, ay) 자리를 원점에 */
  const put=(c,n,w,ax=.5,ay=.5)=>{const t=T[n],h=w*t[3]/t[2];c.drawImage(im,t[0],t[1],t[2],t[3],-w*ax,-h*ay,w,h)};
  const at=(c,x,y,an,f)=>{c.save();c.translate(x,y);c.rotate(an);if(Math.cos(an)<-.01)c.scale(1,-1);/* 왼쪽을 볼 때도 빛은 위에서 온다 */f();c.restore()};
  /* 낱개 조각 n개가 앞으로 흩어진다. k: s 쇳조각, g 바람 줄기, e 결정 */
  const bits=(c,k,N,an,r0,r1,u,sc,drop,sp=1)=>{const e=out(u);for(let j=0;j<N;j++){const a=an+(((j*2.4)%2)-1)*sp,r=r0+(r1-r0)*(.6+.4*((j*.37)%1))*e,n=k+j%8,w=T[n][2]*sc*(1-u*.45);c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r+drop*u*u);c.rotate(a+(k=='g'?.2:.5));c.drawImage(im,...T[n],-w/2,-w/2*T[n][3]/T[n][2],w,w*T[n][3]/T[n][2]);c.restore()}};
  const push=f=>{if(FX.length>=MAX)FX.shift();f.t=0;FX.push(f)},hOf=m=>cl(24,80,((m.t&&m.t.h)||50));
  const X=window.SQFX2={on,set(v){want=!!v;if(want)load()},
    /* 스킬 단추와 스킬 창의 아이콘: 든 무기마다 하나 (art/field/sqicon.webp, tools/build_sqicon.py). 꺼져 있으면 옛 아이콘 o */
    icon:(w,o)=>{if(!on()||!w)return o;const i=w.kind=='bow'?3:w.kind=='staff'?4:w.hands==2?2:w.dagger?0:1;return`<svg viewBox="0 0 64 64"><image href="art/field/sqicon.webp?v=1" x="${-64*i}" width="320" height="64"/></svg>`},
    /* 일격필살이 닿은 순간. w: dagger | sword | two, A 견습의 화면 자리, B 몬스터의 화면 자리 */
    strike(m,w,A,B){const h=hOf(m);push({k:w,x:m.x,y:m.y,h:h*.5,an:Math.atan2(B[1]-h*.5-A[1]+32,B[0]-A[0]),sc:cl(.9,1.25,h/50),life:w=='two'?.34:w=='dagger'?.24:.28})}};
  const old={...O};
  O.gather=(P,dur)=>{if(!on())return old.gather(P,dur);G={P,dur,t:0}};
  O.arrow=(c,q,x,y,a)=>{if(!on())return old.arrow(c,q,x,y,a);const pa=c.globalAlpha,L=Math.min(80,(q.bo?q.bo.far:80)+16),t=T[Math.floor(q.t*18)&1?'wind1':'wind0'],k=76/t[2],s=L/k;
    c.globalAlpha=pa*dim();at(c,x,y,a,()=>{/* 활보다 뒤로 나가지 않게 앞쪽만 */c.drawImage(im,t[0]+t[2]-s,t[1],s,t[3],24-L,-t[3]*k/2,L,t[3]*k);if(window.ARROWFX)c.drawImage(ARROWFX.sprites().elf,-34,-7.5,57,15)});c.globalAlpha=pa};
  O.gust=(q,m)=>{if(!on())return old.gust(q,m);push({k:'gust',x:m.x,y:m.y,h:Math.min(34,hOf(m)*.5),an:q.bo?q.bo.an:Math.atan2(q.vx+q.vy,(q.vx-q.vy)*2),life:.36})};
  O.bolt=(c,q,x,y,a,iso)=>{if(!on())return old.bolt(c,q,x,y,a,iso);const pa=c.globalAlpha,k=Math.floor(q.t*22)%4,t=T[k&1?'arc1':'arc0'],w=q.mw;let L=54,A=null;if(w&&w.l&&iso){A=iso(w.x,w.y);L=Math.min(54,Math.hypot(x-A[0]-w.l[0],y-A[1]-w.l[1]))}
    c.globalAlpha=pa*dim();
    at(c,x,y,a,()=>{if(L>6){const z=54/t[2],s=L/z;c.save();if(k>1)c.scale(1,-1);c.drawImage(im,t[0]+t[2]-s,t[1],s,t[3],-L+2,-t[3]*z*.5,L,t[3]*z);c.restore()}put(c,'bolt',44,.62)});
    /* 지팡이 수정에서 떠나는 순간의 짧은 결정 */if(A&&q.t<.09)at(c,A[0]+w.l[0],A[1]+w.l[1],a,()=>put(c,'shatter',16+q.t*130,.3));c.globalAlpha=pa};
  O.pop=(q,m)=>{if(!on())return old.pop(q,m);push({k:'pop',x:m.x,y:m.y,h:Math.min(36,hOf(m)*.48),H:hOf(m),an:q.mw&&q.mw.o?q.mw.o[2]:0,life:.32})};
  O.draw=(c,dt,P,iso,hand)=>{old.draw(c,dt,P,iso,hand);
    if(G){const g=G;g.t+=dt;const u=g.t/g.dur;if(u>=1||P.dead||!hand)G=null;else{const A=iso(P.x,P.y);c.save();c.globalAlpha=cl(0,1,u*6)*cl(0,1,(1-u)*6)*dim();c.translate(A[0]+hand[0],A[1]+hand[1]);c.scale(1,.85);c.rotate(u*3.6);put(c,'swirl',50-36*u);c.restore()}}
    const A=FX.length&&iso(P.x,P.y);for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;if(f.t>=f.life){FX.splice(i,1);continue}
      const B=iso(f.x,f.y);f.bk=B[1]<A[1]-4&&Math.abs(B[0]-A[0])<40;if(!f.bk)one(c,f,iso)}};
  /* 견습 뒤(화면 위쪽)에서 맞은 몬스터의 그림은 견습 몸 뒤에 그린다 (index.html의 behindHero) */
  X.behind=()=>FX.some(f=>f.bk);X.back=(c,iso)=>{for(const f of FX)if(f.bk)one(c,f,iso)};
  function one(c,f,iso){const t=f.t,u=t/f.life,[x,y]=iso(f.x,f.y),s=f.sc||1,Y=y-f.h,fade=cl(0,1,(1-u)*3.2),dm=dim();c.save();c.globalAlpha=dm;
      if(f.k=='dagger'){const e=out(cl(0,1,t/.07));c.globalAlpha=dm*fade;at(c,x,Y,f.an,()=>{c.translate(-14+40*e+u*6,0);c.scale(1,1.15-u*.7);put(c,'stab',72*s,.72)});if(t<.12)at(c,x,Y,f.an,()=>put(c,'hit',(24+90*t)*s,.34));c.translate(x,Y);bits(c,'s',4,f.an,8,30*s,u,.3,14)}
      else if(f.k=='sword'||f.k=='two'){const G2=f.k=='two',w=(G2?64:50)*s,q=G2?.045:.035,k=t<q?0:t<q*2?1:t<(G2?.17:.14)?2:t<(G2?.23:.19)?3:4;
        /* 위에서 아래로 그어지고, 같은 길로 위부터 걷힌다 (다섯 장면) */
        c.globalAlpha=dm*(k<4?1:cl(0,1,(f.life-t)*(G2?12:14)));at(c,x,Y,f.an,()=>{c.translate((G2?10:6)*s+u*4,0);c.rotate((G2?-.25:-.35)+.35*out(cl(0,1,t/.1)));put(c,(G2?'great':'cut')+k,w,.6)});
        c.globalAlpha=dm;if(t>.03&&t<.15)at(c,x,Y,f.an,()=>put(c,'hit',((G2?34:26)+150*(t-.03))*s,.34));
        if(G2&&t>.05){const v=(t-.05)/(f.life-.05);c.save();c.globalAlpha=dm*Math.min(1,(1-v)*2.5);c.translate(x,y+4);if(Math.cos(f.an)<0)c.scale(-1,1);put(c,'dirt',(44+26*out(v))*s,.5,.94);c.restore()}
        c.globalAlpha=dm*fade;c.translate(x,Y);bits(c,'s',G2?7:5,f.an,10,(G2?46:36)*s,u,G2?.36:.3,18,1.2)}
      else if(f.k=='gust'){const e=out(u);c.globalAlpha=dm*fade;at(c,x,Y,f.an,()=>{/* 맞은 몸을 지나 앞으로 잇달아 나가는 바람 칼날 둘 */for(const[d,w,k]of[[0,34,1],[.07,24,.85]]){const v=cl(0,1,(t-d)/(f.life-d));if(t<d)continue;c.save();c.globalAlpha=dm*cl(0,1,(1-v)*3)*k;c.translate(-4+(d?26:44)*out(v),0);put(c,'gale0',w*(.7+.5*out(v)),.6);c.restore()}});c.globalAlpha=dm*fade;c.translate(x,Y);bits(c,'g',3,f.an,24,52,u,.24,4,.5)}
      else{const e=out(u);if(t<.24){c.globalAlpha=dm*cl(0,1,(.24-t)*12);at(c,x,Y,f.an,()=>put(c,'shatter',36+30*out(t/.24),.34))}
        /* 몸을 타고 흐르는 전류: 세 번 바뀐다 */if(t>.05){const k=Math.floor(t*20);c.save();c.globalAlpha=dm*fade;c.translate(x,Y);c.scale(k&1?-1:1,k%3==2?-1:1);put(c,'cage',f.H*.62);c.restore()}
        c.globalAlpha=dm*fade;c.translate(x,Y);bits(c,'e',5,f.an,8,38,u,.27,16,1.3)}
      c.restore()}
})();
