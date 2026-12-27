/* 캐릭터 선택창 5차의 자리 계산 (ui/entry4.css 와 한 쌍, ?entry4=1). 화면 배치만 다루고 로그인, 선택, 만들기, 삭제, 저장은 건드리지 않음.
   배경 그림에서 바위 윗면의 높이를 화면 좌표로 바꿔 세 캐릭터의 발을 거기에 놓고, 망토와 무기까지 잰 폭으로 화면 안에 나란히 세움. */
(function(){
  if(!document.documentElement.classList.contains('e4'))return;
  const $=id=>document.getElementById(id);
  /* tools/build_select5.py 가 만드는 틀: 1200x1680, 앞발 바닥 y=1525, 머리끝에서 발끝 1464 */
  const NEW={w:1200,h:1680,gy:1525,fig:1464},OLD={w:760,h:1200,gy:1193,fig:1040},seen=new WeakMap();
  /* 발 가운데에서 왼쪽, 오른쪽 끝까지의 거리 (키 = 1). 그림자는 빼고 잼 */
  function reach(cv){let r=seen.get(cv);if(r)return r;const F=cv.width==NEW.w?NEW:OLD,w=150,h=Math.round(w*F.h/F.w),t=document.createElement('canvas');t.width=w;t.height=h;
    const g=t.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,0,0,w,h);const d=g.getImageData(0,0,w,Math.floor(h*(F.gy-90)/F.h)).data;let a=w,b=0;
    for(let i=3,n=0;i<d.length;i+=4,n++)if(d[i]>60){const x=n%w;if(x<a)a=x;if(x>b)b=x}
    const u=F.w/w/F.fig;r={F,l:(w/2-a)*u,r:(b+1-w/2)*u};seen.set(cv,r);return r}
  /* 원본(1680px)을 화면에 보일 가장 큰 크기로 한 번만 곱게 줄여 둠: 고를 때마다 큰 그림을 다시 줄이지 않아 폰에서 가벼움 */
  function fit(cv,r,h){const F=r.F,ph=Math.min(F.h,Math.ceil(1.06*F.h*h/F.fig*(devicePixelRatio||1)));if(r.ph&&ph<=r.ph*1.02&&ph>r.ph*.7)return;
    if(!r.src){r.src=document.createElement('canvas');r.src.width=cv.width;r.src.height=cv.height;r.src.getContext('2d').drawImage(cv,0,0)}
    r.ph=ph;cv.width=Math.round(ph*F.w/F.h);cv.height=ph;const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(r.src,0,0,cv.width,ph)}
  function lay(){const ov=$('slotOv');if(!ov||ov.hidden)return;const box=ov.querySelector(':scope>.box'),cols=[...ov.querySelectorAll('.csSlot')];if(!box||cols.length<3)return;
    const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;const land=innerWidth>innerHeight,set=(e,o)=>{for(const k in o){const v=typeof o[k]=='number'?o[k].toFixed(1)+'px':o[k];if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v)}};
    let bw,bh,bx,by,foot,sun,x0,x1,back,sc,lap;const head=ov.querySelector('#slotWho').getBoundingClientRect().bottom-box.getBoundingClientRect().top;
    if(land){bw=Math.max(W/H>1.9?W*.9:W,H*1.5);bh=bw/1.5;bx=0;by=H-bh;foot=by+bh*.865;sun=by+bh*.31;x0=Math.max(W*.025,parseFloat(getComputedStyle(box).paddingLeft)*.8);x1=Math.min(W*.655,bw*.675);back=bh*.024;sc=.9;lap=.05}
    else{bh=Math.max(H,W*1.5);bw=bh/1.5;bx=-(bw-W)*.3;by=0;foot=bh*.595;sun=bh*.205;x0=8;x1=W-8;back=bh*.02;sc=.76;lap=.17;
      /* 짧은 폰: 정보 칸이 이름표를 덮지 않게 바위째 위로 올림 */
      const inf=ov.querySelector('.csInfo'),it=inf?inf.getBoundingClientRect().bottom-box.getBoundingClientRect().top-inf.scrollHeight:H,ft=Math.min(foot,it-62);by=ft-foot;foot=ft;sun+=by}
    const shade=land?`radial-gradient(ellipse 44% 64% at 100% 86%,#0a090bf0 46%,#0a090b90 72%,transparent),linear-gradient(#0a090bb0,transparent 12%),linear-gradient(90deg,transparent ${(bw<W?bw*.8:W*.6).toFixed(0)}px,#0a090b${bw<W?'':'c0'} ${(bw<W?bw-1:W).toFixed(0)}px)`:`linear-gradient(#0a090bb0,transparent 16%,transparent ${(foot+46).toFixed(0)}px,#0a090bd8 ${(foot+78).toFixed(0)}px)`;
    set(box,{'--bg':`url("${new URL(`portrait/sel5/bg-${land?'wide':'tall'}.webp?v=1`,document.baseURI)}")`,'--bw':bw,'--bh':bh,'--bx':bx,'--by':by,'--shade':shade});
    const P=cols.map(c=>{const cv=c.querySelector('.fig canvas'),r=cv?reach(cv):{F:NEW,l:.2,r:.2};return{c,cv,r,on:c.classList.contains('on'),k:c.classList.contains('on')?1:sc}});
    const need=P.reduce((s,p)=>s+(p.r.l+p.r.r)*p.k,0),top=Math.max(sun,head+4),h=Math.min(foot-top,(x1-x0)/(need*(1-lap)),land?H*.66:1e4);
    let tot=need*h,gap=Math.min((x1-x0-tot)/2,h*.05),x=x0+Math.max(0,(x1-x0-tot-2*gap)/2);
    for(const p of P){p.x=x+p.r.l*p.k*h;p.h=h*p.k;p.f=p.on?foot:foot-back;x+=(p.r.l+p.r.r)*p.k*h+gap;if(p.cv)fit(p.cv,p.r,h)}
    /* 이름표끼리 닿지 않게 최소 간격을 지킴 */
    /* 긴 이름은 이름표만 작게 (아래 정보 칸에는 그대로 크게 나옴) */
    const cap=(land?x1-x0:W-16)/3-8;for(const p of P){const b=p.c.querySelector('.plate b'),key=b.textContent+W+'x'+H;if(b.dataset.fit==key)continue;b.dataset.fit=key;b.style.removeProperty('font-size');const w=b.offsetWidth;if(w>cap)b.style.setProperty('font-size',Math.max(10,parseFloat(getComputedStyle(b).fontSize)*cap/w).toFixed(1)+'px','important')}
    const pw=P.map(p=>p.c.querySelector('.plate').offsetWidth/2),q=P.map(p=>p.x);for(let n=0;n<12;n++){for(let i=0;i<2;i++){const m=pw[i]+pw[i+1]+8-(q[i+1]-q[i]);if(m>0){q[i]-=m/2;q[i+1]+=m/2}}q[0]=Math.max(q[0],pw[0]+8);q[2]=Math.min(q[2],(land?W*.69:W)-pw[2]-8)}
    const py=foot+(land?Math.max(12,h*.045):Math.max(14,h*.05));
    P.forEach((p,i)=>{const a=i?(P[i-1].x+p.x)/2:Math.max(0,x0),b=i<2?(p.x+P[i+1].x)/2:x1,t=foot-h-4,F=p.r.F,s=p.h/F.fig;
      set(p.c,{'--sl':a,'--sw':b-a,'--st':t,'--sh':py+44-t,'--cx':p.x-a,'--cy':p.f-F.gy*s-t,'--ch':F.h*s,'--px':q[i]-a,'--py':py-t})});}
  let raf=0;const ask=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{try{lay()}catch(e){console.warn('entry4',e)}})};
  function go(){const L=$('slotL'),ov=$('slotOv');if(!L||!ov)return;new MutationObserver(ask).observe(L,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    new MutationObserver(ask).observe(ov,{attributes:true,attributeFilter:['hidden']});addEventListener('resize',ask);addEventListener('orientationchange',ask);document.fonts&&document.fonts.ready.then(ask);ask()}
  document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
})();
