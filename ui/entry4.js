/* 캐릭터 선택창 5차의 자리 계산 (ui/entry4.css 와 한 쌍, ?entry4=1). 화면 배치만 다루고 로그인, 선택, 만들기, 삭제, 저장은 건드리지 않음.
   배경 그림에서 바위 윗면의 높이를 화면 좌표로 바꿔 세 캐릭터의 발을 거기에 놓고, 망토와 무기까지 잰 폭으로 화면 안에 나란히 세움. */
(function(){
  if(!document.documentElement.classList.contains('e4'))return;
  const $=id=>document.getElementById(id);
  /* tools/build_select5.py 가 만드는 틀: 1200x1680, 앞발 바닥 y=1525, 머리끝에서 발끝 1464 */
  const NEW={w:1200,h:1680,gy:1525,fig:1464},OLD={w:760,h:1200,gy:1193,fig:1040},seen=new WeakMap();
  /* 새 원화 (틀 좌표): g = 앞발과 뒷발의 바닥, lit = 고르지 않았을 때 덜 어둡게 할 곳 [x, y, 반지름] (얼굴, 무기), wl = 무기를 화면 왼쪽에 듦 */
  const ART={elf_m:{g:[457,1525,743,1494],lit:[[708,166,190],[1040,330,210],[930,830,170]]},mage_f:{g:[473,1525,727,1500],lit:[[732,173,190],[899,124,170],[850,560,150]]},knight_m:{g:[474,1525,725,1500],lit:[[638,152,190],[435,740,200],[908,942,220]]},
    elf_f:{g:[479,1525,721,1497],lit:[[676,159,190],[971,333,210],[907,768,170]]},mage_m:{wl:1,g:[458,1525,742,1504],lit:[[619,174,190],[356,154,170],[530,691,150]]},knight_f:{g:[436,1525,764,1494],lit:[[622,166,190],[455,883,200],[853,691,220]]},
    squire_m:{g:[453,1525,747,1493],lit:[[657,174,190],[477,973,170],[879,717,190]]},squire_f:{g:[467,1525,734,1501],lit:[[694,174,190],[489,1011,170],[906,730,190]]}};
  const LOOK=document.documentElement.classList.contains('lk');
  const DPR=()=>devicePixelRatio||1,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  /* 그림의 실제 경계 (투명한 곳과 그림자는 뺌): 높이마다 발 가운데에서 왼쪽, 오른쪽 끝까지의 거리 (키 = 1) */
  function reach(cv){let r=seen.get(cv);if(r)return r;const F=cv.width==NEW.w?NEW:OLD,w=200,h=Math.round(w*F.h/F.w),t=mk(w,h);
    const g=t.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,0,0,w,h);const n=Math.floor(h*(F.gy-90)/F.h),d=g.getImageData(0,0,w,n).data,u=F.w/w/F.fig,L=new Float32Array(100).fill(-9),R=new Float32Array(100).fill(-9);
    for(let y=0;y<n;y++){const q=Math.min(99,Math.max(0,Math.floor((F.gy-(y+.5)*F.h/h)/F.fig*100)));for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){L[q]=Math.max(L[q],(w/2-x)*u);R[q]=Math.max(R[q],(x+1-w/2)*u)}}
    r={F,L,R,l:Math.max(...L),r:Math.max(...R),art:cv.width==NEW.w&&ART[cv.dataset.k]||null,v:{}};cv.classList.add('e4src');seen.set(cv,r);return r}
  /* 두 그림이 서로 닿기 시작하는 발 사이 거리: 같은 높이끼리만 견줌 */
  function touch(a,ka,b,kb){let m=0;for(let q=0;q<100;q++){const y=q/100,A=a.R[Math.min(99,Math.floor(y/ka*100))]??-9,B=b.L[Math.min(99,Math.floor(y/kb*100))]??-9;if(y<=Math.min(ka,kb)&&A>-9&&B>-9)m=Math.max(m,A*ka+B*kb)}return m}
  /* 원본(1680px)을 화면 픽셀 크기에 딱 맞춰 한 번만 곱게 줄임. 고른 모습과 고르지 않은 모습을 하나씩 만들어 두고, 고를 때는 보이는 쪽만 바꿈 (원본은 숨겨 둠) */
  function fit(cv,r,on,h){const F=r.F,ph=Math.min(F.h,Math.round(F.h*h/F.fig*DPR())),k=on?'on':'off';let v=r.v[k];if(v&&v.height==ph)return v;
    if(!v){v=r.v[k]=mk(1,1);v.className='pt2d e4v e4'+k+(r.art?'':' e4o');cv.after(v)}v.width=Math.round(ph*F.w/F.h);v.height=ph;const g=v.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,v.width,ph);
    if(!on&&r.art){const s=.25,o=mk(F.w*s,F.h*s),q=o.getContext('2d');q.fillStyle='rgba(8,6,10,.27)';q.fillRect(0,0,o.width,o.height);q.globalCompositeOperation='destination-out';for(const[x,y,R]of r.art.lit){const e=q.createRadialGradient(x*s,y*s,0,x*s,y*s,R*s);e.addColorStop(0,'rgba(0,0,0,.24)');e.addColorStop(.6,'rgba(0,0,0,.2)');e.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=e;q.fillRect(0,0,o.width,o.height)}
      g.globalCompositeOperation='source-atop';g.drawImage(o,0,0,v.width,ph)}
    return v}
  /* 바닥에 눕는 그림자: 해가 뒤에 있으니 앞으로 눕고, 해보다 왼쪽에 선 사람은 왼쪽 아래로, 오른쪽에 선 사람은 오른쪽 아래로 감. 발이 바닥선(앞발과 뒷발을 이은 선)에 붙어 있어 발과 함께 움직임 */
  const SH={x:-200,y:1380,w:1600,h:330,s:.3,k:.25,len:150};
  function cast(cv,r,dir){let c=r.sh;if(!c){c=r.sh=mk(SH.w*SH.s,SH.h*SH.s);c.className='e4s';cv.before(c);const t=r.sil=mk(300,420),q=t.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(cv,0,0,300,420);q.globalCompositeOperation='source-in';q.fillStyle='#060405';q.fillRect(0,0,300,420)}
    dir=Math.max(-1.1,Math.min(1.1,dir));if(r.dir!=null&&Math.abs(r.dir-dir)<.02)return;r.dir=dir;const[ax,ay,bx,by]=r.art.g,m=(by-ay)/(bx-ax),g0=ay-m*ax,k=SH.k,s=SH.s,g=c.getContext('2d'),base=(a,b,cc,d,e,f)=>g.setTransform(a*s,b*s,cc*s,d*s,(e-SH.x)*s,(f-SH.y)*s);
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);g.save();base(1,m,dir,1,0,g0);g.beginPath();g.rect(-900,-4,3000,SH.len+4);g.clip();
    base(1+dir*k*m,m*(1+k),-dir*k,-k,dir*k*g0,g0*(1+k));g.drawImage(r.sil,0,0,NEW.w,NEW.h);g.restore();
    base(1,m,dir,1,0,g0);g.globalCompositeOperation='destination-in';const e=g.createLinearGradient(0,-4,0,SH.len);e.addColorStop(0,'rgba(0,0,0,.8)');e.addColorStop(.35,'rgba(0,0,0,.52)');e.addColorStop(.7,'rgba(0,0,0,.2)');e.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=e;g.fillRect(-2000,-400,6000,1200)}
  function lay(){const ov=$('slotOv');if(!ov||ov.hidden)return;const box=ov.querySelector(':scope>.box'),cols=[...ov.querySelectorAll('.csSlot')];const n=cols.length;if(!box||n<2)return;
    const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;const land=innerWidth>innerHeight,set=(e,o)=>{for(const k in o){const v=typeof o[k]=='number'?o[k].toFixed(3)+'px':o[k];if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v)}};
    let bw,bh,bx,by,foot,sun,sx,x0,x1,back,sc,lap;const head=ov.querySelector('#slotWho').getBoundingClientRect().bottom-box.getBoundingClientRect().top;
    if(land){bw=Math.max(W/H>1.9?W*.84:W/H>1.6?W*.94:W,H*1.5);bh=bw/1.5;bx=0;by=H-bh+(H<440?5:0);foot=by+bh*.865;sun=by+bh*.31;x0=Math.max(W*.025,parseFloat(getComputedStyle(box).paddingLeft)*.8);x1=Math.min(W*.65,bw*.66);back=bh*.03;sc=.87;lap=.05;sx=bx+bw*.499}
    else{bh=Math.max(H,W*1.5);bw=bh/1.5;bx=-(bw-W)*.5;by=0;foot=bh*.595;sun=bh*.205;x0=5;x1=W-5;back=bh*.02;sc=.76;lap=.17;sx=bx+bw*.427;
      /* 짧은 폰: 정보 칸이 이름표를 덮지 않게 바위째 위로 올림 */
      const inf=ov.querySelector('.csInfo'),it=inf?inf.getBoundingClientRect().bottom-box.getBoundingClientRect().top-inf.scrollHeight:H,ft=Math.min(foot,it-62-(ov.querySelector('.plate b.two')?14:0)-(LOOK?22:0));by=ft-foot;foot=ft;sun+=by}
    const shade=land?`radial-gradient(ellipse 44% 64% at 100% 86%,#0a090bf0 46%,#0a090b90 72%,transparent),linear-gradient(#0a090bb0,transparent 12%),linear-gradient(90deg,${bw<W?[['00',.74],['1c',.8],['58',.86],['a8',.92],['e4',.96],['ff',.997]].map(q=>`#0d0b10${q[0]} ${(bw*q[1]).toFixed(0)}px`):`transparent ${(W*.6).toFixed(0)}px,#0d0b10b0 ${W}px`})`:`linear-gradient(#0a090bc0,#0a090b60 11%,transparent 18%,transparent ${(foot+46).toFixed(0)}px,#0a090bd8 ${(foot+78).toFixed(0)}px)`;
    set(box,{'--bg':`url("${new URL(`portrait/sel5/bg-${land?'wide':'tall'}.webp?v=2`,document.baseURI)}")`,'--bw':bw,'--bh':bh,'--bx':bx,'--by':by,'--shade':shade});
    const P=cols.map(c=>{const cv=c.querySelector('.fig canvas:not(.e4v):not(.e4s)'),r=cv?reach(cv):{F:NEW,l:.2,r:.2,L:new Float32Array(100).fill(.2),R:new Float32Array(100).fill(.2)};return{c,cv,r,on:c.classList.contains('on'),k:c.classList.contains('on')?1:sc}});
    /* 누구를 골라도 같은 키: 가장 넓은 경우에 맞춤 (고를 때마다 그림을 다시 줄이지 않음) */const wd=P.map(p=>p.r.l+p.r.r),need=wd.reduce((a,b)=>a+b)*sc+Math.max(...wd)*(1-sc),top=Math.max(sun,head+4),h=Math.min(foot-top,(land?1:.975)*(x1-x0)/(need*(1-lap)),land?H*.66:1e4);
    /* 자리: 양 끝은 그림의 실제 경계에 맞추고, 모자란 폭만큼만 겹침. 망토는 왼쪽, 무기는 오른쪽에 있으므로 왼쪽 사람을 앞에 세워 무기를 살리고,
       고른 사람이 왼쪽 이웃의 무기를 덮게 되는 사이는 덜 겹치게 함. 무기를 왼쪽에 든 사람(wl, 별술사 남성)은 왼쪽 이웃과 거의 겹치지 않게 함 */
    const on=P.findIndex(p=>p.on),J=n>2?[0,1]:[0],E=P[n-1],D=J.map(i=>touch(P[i].r,P[i].k,P[i+1].r,P[i+1].k)*h),free=x1-x0-(P[0].r.l*P[0].k+E.r.r*E.k)*h-D.reduce((a,b)=>a+b),wt=J.map(i=>P[i+1].r.art?.wl?.12:i+1==on&&!P[i].r.art?.wl?.3:1),ws=wt.reduce((a,b)=>a+b);
    const gap=free>0?J.map(()=>Math.min(free/J.length,h*(n>2?.07:land?.3:.16))):wt.map(w=>free*w/ws);let x=x0+Math.max(0,free-gap.reduce((a,b)=>a+b))/2+P[0].r.l*P[0].k*h;
    P.forEach((p,i)=>{if(i)x+=D[i-1]+gap[i-1];p.x=x;p.h=h*p.k;p.f=p.on?foot:foot-back;if(p.cv){const v=fit(p.cv,p.r,p.on,p.h);p.w=v.width/DPR();p.H=v.height/DPR();if(p.r.art)cast(p.cv,p.r,(x-sx)/(foot-sun))}});
    /* 이름표끼리 닿지 않게 최소 간격을 지킴 */
    /* 긴 이름은 이름표만 작게 (아래 정보 칸에는 그대로 크게 나옴) */
    const cap=(land?x1-x0:W-16)/n-8;for(const p of P){const b=p.c.querySelector('.plate b'),key=b.textContent+W+'x'+H;if(b.dataset.fit==key)continue;b.dataset.fit=key;b.style.removeProperty('font-size');b.classList.remove('two');b.style.removeProperty('width');const w=b.offsetWidth;if(w>cap*1.35&&!land&&!/\s/.test(b.textContent)){b.classList.add('two');b.style.setProperty('font-size','14px','important');b.style.setProperty('width',Math.ceil(b.textContent.length/2)+.3+'em');ask()}else if(w>cap)b.style.setProperty('font-size',Math.max(10,parseFloat(getComputedStyle(b).fontSize)*cap/w).toFixed(1)+'px','important')}
    {const t=ov.querySelector('.csInfo h3');if(t&&t.dataset.fit!=W+'x'+H){t.dataset.fit=W+'x'+H;t.style.removeProperty('font-size');if(t.scrollWidth>t.clientWidth)t.style.setProperty('font-size',Math.floor(parseFloat(getComputedStyle(t).fontSize)*t.clientWidth/t.scrollWidth*.98)+'px','important')}}
    const pw=P.map(p=>p.c.querySelector('.plate').offsetWidth/2),q=P.map(p=>p.x),pg=land?14:11;for(let u=0;u<12;u++){for(let i=0;i<n-1;i++){const m=pw[i]+pw[i+1]+pg-(q[i+1]-q[i]);if(m>0){q[i]-=m/2;q[i+1]+=m/2}}q[0]=Math.max(q[0],pw[0]+8);q[n-1]=Math.min(q[n-1],(land?W*(LOOK?.665:.69):W)-pw[n-1]-8)}
    const py=foot+(land?Math.max(12,h*.045):Math.max(14,h*.05));
    const dp=DPR(),rd=v=>Math.round(v*dp)/dp,still=lay.key!=W+'x'+H||matchMedia('(prefers-reduced-motion:reduce)').matches;lay.key=W+'x'+H;
    P.forEach((p,i)=>{const a=rd(i?(P[i-1].x+p.x)/2:Math.max(0,x0)),b=i<n-1?(p.x+P[i+1].x)/2:x1,t=rd(foot-h-4),F=p.r.F,s=p.h/F.fig,o={'--sl':a,'--sw':b-a,'--st':t,'--sh':py+44-t,'--cx':p.x-a,'--px':q[i]-a,'--py':py-t,'--z':String(p.on?5:4-i)};
      if(p.cv)Object.assign(o,{'--cl':rd(p.x-p.w/2)-a,'--ct':rd(p.f-F.gy*s)-t,'--cw':p.w,'--ch':p.H,'--ul':p.x-a+(SH.x-F.w/2)*s,'--ut':p.f-t+(SH.y-F.gy)*s,'--uw':SH.w*s,'--uh':SH.h*s});set(p.c,o);
      /* 고를 때 0.2초 동안 발을 기준으로 자리와 크기가 이어짐. 그림자도 같은 묶음이라 발에 붙어 움직임 */
      const z=p.r.at,fig=p.c.querySelector('.fig');p.r.at={x:p.x,f:p.f,h:p.h};if(p.cv&&z&&!still&&fig.animate&&(Math.abs(z.x-p.x)>.5||Math.abs(z.h-p.h)>.5)){fig.style.transformOrigin=`${p.x-a}px ${p.f-t}px`;fig.animate([{transform:`translate(${z.x-p.x}px,${z.f-p.f}px) scale(${z.h/p.h})`},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.7,.3,1)'})}});
    /* 다음에 고를 때 쓸 크기를 한가할 때 미리 만들어 둠 */
    clearTimeout(lay.t);lay.t=setTimeout(()=>{for(const p of P)if(p.cv&&p.cv.isConnected){fit(p.cv,p.r,!p.on,p.h/p.k*(p.on?sc:1))}},260)}
  /* 사냥한 시간이 남은 장비: 그 캐릭터가 실제로 입고 있는 장비와 무기 이름, 강화 수치 (저장된 값을 읽기만 함) */
  function gear(){if(!LOOK)return;const inf=document.querySelector('#slotOv .csInfo'),bt=inf&&inf.querySelector('.csBtns');if(!bt||!inf.querySelector('.csDel'))return;const eq=inf.querySelector('.csEq'),w=eq&&eq.firstElementChild,t=w&&w.dataset.n||(eq&&!w?'':'아직 빈손');
    let d=inf.querySelector('.e4Wpn');if(!d){d=document.createElement('p');d.className='e4Wpn';const a=document.createElement('span');a.textContent='손에 익은 무기';d.append(a,document.createElement('b'));(eq||bt).before(d)}const b=d.lastChild;if(b.textContent!=t)b.textContent=t}
  let raf=0;const ask=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{try{gear();lay()}catch(e){console.warn('entry4',e)}})};
  /* 오조작 방지: 삭제를 빠르게 두 번 눌러도 바로 지워지지 않게, '정말 삭제?'로 바뀐 뒤 0.6초 동안은 누름을 받지 않음 */
  let arm=0;document.addEventListener('click',e=>{const d=e.target.closest&&e.target.closest('#slotOv .csDel');if(!d)return;const n=performance.now();if(d.classList.contains('arm')&&n-arm<600){e.stopImmediatePropagation();e.preventDefault();return}arm=n},true);
  /* 화면이 열릴 때 첫 캐릭터에 저절로 가는 초점에는 밑줄을 긋지 않고, Tab 으로 옮길 때만 보임 */
  addEventListener('keydown',e=>{if(e.key=='Tab')document.documentElement.classList.add('e4kb')});
  function go(){const L=$('slotL'),ov=$('slotOv');if(!L||!ov)return;new MutationObserver(ask).observe(L,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    new MutationObserver(ask).observe(ov,{attributes:true,attributeFilter:['hidden']});addEventListener('resize',ask);addEventListener('orientationchange',ask);document.fonts&&document.fonts.ready.then(ask);ask()}
  document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
})();
